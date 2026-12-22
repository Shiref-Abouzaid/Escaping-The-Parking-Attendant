import { useRef, useState } from 'react'
import * as api from '../api/index.js'
import { ApiError, isExpiredSession, isEndpointMissing } from '../api/types.js'
import { getCharacter } from './characters.js'

const SESSION_KEY = 'sayes_session_id'

const RETRYABLE_MESSAGE = 'السايس مشغول، جرّب تاني كمان شوية'
const EXHAUSTED_MESSAGE = 'خلصت محاولاتك'
const EXPIRED_MESSAGE = 'اللعبة اتعملها ريستارت'
const WAKE_UP_MESSAGE = 'السايس صاحي من النوم... استنى ثواني'
const WAKE_UP_DELAY_MS = 3000
const START_RETRY_DELAY_MS = 2000

let idCounter = 0
const makeId = () => `m${++idCounter}`

export function useGame() {
  const [screen, setScreen] = useState('start') // 'start' | 'game'
  const [sessionId, setSessionId] = useState(() => localStorage.getItem(SESSION_KEY))
  const [level, setLevel] = useState(1)
  const [completedLevel, setCompletedLevel] = useState(null)
  const [status, setStatus] = useState('playing')
  const [chatLog, setChatLog] = useState([]) // [{ id, role: 'player'|'sayes', text, instant? }]
  const [introLevel, setIntroLevel] = useState(null) // level number while its intro card shows
  const [messagesLeft, setMessagesLeft] = useState(null)
  const [loading, setLoading] = useState(false)
  const [errorKind, setErrorKind] = useState(null) // null | 'retryable' | 'exhausted' | 'expired'
  const [errorMessage, setErrorMessage] = useState('')
  const [wakingUp, setWakingUp] = useState(false)

  // Client-only, not persisted: the ~2s drive-scene overlay, and the final
  // win screen's record. Never replayed/reset by continueSaved() (page reload).
  const [driveLevel, setDriveLevel] = useState(null) // 1 | 2 | 3 | null
  const [showFinalScreen, setShowFinalScreen] = useState(false)
  const [messagesSent, setMessagesSent] = useState(0)
  const [startedAt, setStartedAt] = useState(null)
  const [finishedAt, setFinishedAt] = useState(null)

  const pendingRef = useRef('')

  // "Is it OK to reveal the opening line yet" — false for the whole duration of
  // a drive scene, flipped true the instant its crossfade finishes (endDrive).
  // A ref, not state: beginLevel/beginDrive run in the same synchronous handler,
  // so a state value here would still read last render's stale value.
  const sceneReadyRef = useRef(true)
  const pendingOpeningLineRef = useRef(null)

  function clearSession() {
    localStorage.removeItem(SESSION_KEY)
    setSessionId(null)
  }

  function handleError(err) {
    setLoading(false)
    if (isExpiredSession(err)) {
      clearSession()
      setScreen('start')
      setErrorKind('expired')
      setErrorMessage(EXPIRED_MESSAGE)
      return
    }
    if (isEndpointMissing(err)) {
      // the dev banner (api/devBanner.js) already surfaced this; keep game state as-is
      return
    }
    if (err instanceof ApiError && err.status === 429) {
      setErrorKind('exhausted')
      setErrorMessage(EXHAUSTED_MESSAGE)
      return
    }
    setErrorKind('retryable')
    setErrorMessage(RETRYABLE_MESSAGE)
  }

  /**
   * Enters a level fresh: empty chat log and a ~1.5s intro card, but no
   * opening line yet — safe to call before a drive scene finishes revealing
   * the scene, since it shows nothing but the idle pose until the line is
   * actually delivered (deliverOpeningLine).
   */
  function enterLevel(newLevel) {
    setLevel(newLevel)
    setCompletedLevel(null)
    setStatus('playing')
    setChatLog([])
    setMessagesLeft(null)
    setErrorKind(null)
    setIntroLevel(newLevel)
  }

  /**
   * Puts the opening/reply line into the chat log — immediately if the scene
   * is already visible, or held back until endDrive() flushes it the instant
   * the drive scene's crossfade finishes. Never both early and overlapping.
   */
  function deliverOpeningLine(text) {
    if (sceneReadyRef.current) {
      setChatLog([{ id: makeId(), role: 'sayes', text }])
    } else {
      pendingOpeningLineRef.current = text
    }
  }

  function beginLevel(newLevel, serverReply) {
    enterLevel(newLevel)
    deliverOpeningLine(serverReply || getCharacter(newLevel).openingLine)
  }

  function dismissIntro() {
    setIntroLevel(null)
  }

  async function startNew() {
    setLoading(true)
    setErrorKind(null)
    setWakingUp(false)
    // Show the level-1 idle scene right away — behind the drive scene, whose
    // own fixed timing never waits on this API call — so a slow response only
    // delays the opening line itself, never the scene reveal.
    setScreen('game')
    enterLevel(1)
    setShowFinalScreen(false)
    setMessagesSent(0)
    setStartedAt(Date.now())
    setFinishedAt(null)

    // The backend may be asleep (free-tier cold start) and take well over 3s to
    // answer /start. Tell the player it's just waking up, and keep retrying —
    // rather than surfacing a dead end — until it actually responds.
    const wakeTimer = setTimeout(() => setWakingUp(true), WAKE_UP_DELAY_MS)

    let data
    for (;;) {
      try {
        data = await api.start()
        break
      } catch (err) {
        if (isEndpointMissing(err)) {
          clearTimeout(wakeTimer)
          setWakingUp(false)
          setScreen('start')
          handleError(err)
          return
        }
        await new Promise((resolve) => setTimeout(resolve, START_RETRY_DELAY_MS))
      }
    }

    clearTimeout(wakeTimer)
    setWakingUp(false)
    localStorage.setItem(SESSION_KEY, data.session_id)
    setSessionId(data.session_id)
    setLoading(false)
    setLevel(data.level)
    deliverOpeningLine(data.reply || getCharacter(data.level).openingLine)
  }

  async function continueSaved() {
    const savedId = localStorage.getItem(SESSION_KEY)
    if (!savedId) {
      setScreen('start')
      return
    }
    setLoading(true)
    setErrorKind(null)
    try {
      const data = await api.getState(savedId)
      setLevel(data.level)
      setCompletedLevel(data.status === 'won_level' ? Math.max(1, data.level - 1) : null)
      setStatus(data.status)
      setChatLog(
        data.history.map((message) => ({
          id: makeId(),
          role: message.role,
          text: message.text,
          instant: true,
        })),
      )
      setMessagesLeft(null)
      setIntroLevel(null)
      setLoading(false)
      setScreen('game')
    } catch (err) {
      handleError(err)
    }
  }

  async function performChatRequest(text) {
    setLoading(true)
    setErrorKind(null)
    try {
      const data = await api.chat(sessionId, text)
      setLoading(false)
      pendingRef.current = ''
      setMessagesLeft(data.messages_left)
      setChatLog((log) => [...log, { id: makeId(), role: 'sayes', text: data.reply }])
      if (data.status === 'won_level') {
        setCompletedLevel(level)
      } else if (data.status === 'won_game') {
        setFinishedAt(Date.now())
      }
      setLevel(data.level)
      setStatus(data.status)
    } catch (err) {
      handleError(err)
    }
  }

  function sendMessage(text) {
    const trimmed = text.trim()
    if (!sessionId || loading || status !== 'playing' || !trimmed) return
    pendingRef.current = trimmed
    setChatLog((log) => [...log, { id: makeId(), role: 'player', text: trimmed }])
    setMessagesSent((n) => n + 1)
    performChatRequest(trimmed)
  }

  function retryAfterApiError() {
    if (pendingRef.current) performChatRequest(pendingRef.current)
  }

  async function retryAfterLoss() {
    if (!sessionId) return
    setLoading(true)
    setErrorKind(null)
    // Same reasoning as startNew(): show level 1's idle scene right away, behind
    // the drive scene, instead of waiting on the API to know it's safe to.
    enterLevel(1)
    try {
      const data = await api.retry(sessionId)
      setLoading(false)
      setLevel(data.level)
      deliverOpeningLine(data.reply || getCharacter(data.level).openingLine)
    } catch (err) {
      handleError(err)
    }
  }

  function advanceToNextLevel() {
    beginLevel(level, null)
  }

  /** Starts the ~2s drive-scene overlay for the given level; a no-op while one is already showing. */
  function beginDrive(driveFor) {
    if (driveLevel !== null) return
    sceneReadyRef.current = false
    pendingOpeningLineRef.current = null
    setDriveLevel(driveFor)
  }

  /** The drive scene's crossfade just finished — flush whatever opening line was waiting. */
  function endDrive() {
    setDriveLevel(null)
    sceneReadyRef.current = true
    if (pendingOpeningLineRef.current !== null) {
      const text = pendingOpeningLineRef.current
      pendingOpeningLineRef.current = null
      setChatLog([{ id: makeId(), role: 'sayes', text }])
    }
  }

  function enterFinalScreen() {
    setShowFinalScreen(true)
  }

  return {
    screen,
    sessionId,
    level,
    completedLevel,
    status,
    chatLog,
    introLevel,
    messagesLeft,
    loading,
    errorKind,
    errorMessage,
    wakingUp,
    wakeUpMessage: WAKE_UP_MESSAGE,
    driveLevel,
    showFinalScreen,
    messagesSent,
    startedAt,
    finishedAt,
    beginDrive,
    endDrive,
    enterFinalScreen,
    startNew,
    continueSaved,
    sendMessage,
    retryAfterApiError,
    retryAfterLoss,
    advanceToNextLevel,
    dismissIntro,
  }
}
