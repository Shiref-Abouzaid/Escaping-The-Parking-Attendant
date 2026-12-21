import { useEffect, useState } from 'react'
import './GameScreen.css'
import { SceneImage } from '../components/SceneImage.jsx'
import { DialogueBox } from '../components/DialogueBox.jsx'
import { PixelInput } from '../components/PixelInput.jsx'
import { PixelButton } from '../components/PixelButton.jsx'
import { PixelPanel } from '../components/PixelPanel.jsx'
import { PixelBadge } from '../components/PixelBadge.jsx'
import { SoundMuteButton, VoiceMuteButton } from '../components/MuteButton.jsx'
import { LayoutDebugGrid } from '../components/LayoutDebugGrid.jsx'
import { ResultOverlay } from './ResultOverlay.jsx'
import { LevelIntroCard } from './LevelIntroCard.jsx'
import { getLayoutForLevel } from '../game/layout.js'
import { playTrack } from '../audio/music.js'
import { playMessageSent, playWhistle } from '../audio/sfx.js'

const INTRO_MS = 1500

function isDebugLayout() {
  return new URLSearchParams(window.location.search).get('layout') === 'debug'
}

export function GameScreen({ game }) {
  const [draft, setDraft] = useState('')
  const [imageState, setImageState] = useState('idle') // 'idle' | 'talk', while status === 'playing'
  const debug = isDebugLayout()
  const inputLayout = getLayoutForLevel(game.level).inputRow

  const showIntro = game.introLevel !== null
  const overlayActive = game.status !== 'playing'
  const sceneLevel = game.status === 'won_level' ? (game.completedLevel ?? game.level) : game.level
  // Only mid-conversation loading (an existing chat already has messages) shows
  // the talk pose — a level's own opening line is still arriving when the chat
  // log is empty, and that must show idle, not talk.
  const effectiveImageState = game.loading && game.chatLog.length > 0 ? 'talk' : imageState
  const sceneState = overlayActive ? (game.status === 'lost' ? 'lose' : 'leave') : effectiveImageState

  useEffect(() => {
    if (game.introLevel === null) return undefined
    setImageState('idle')
    const id = setTimeout(game.dismissIntro, INTRO_MS)
    return () => clearTimeout(id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [game.introLevel])

  // No music during a drive scene (per its spec) — these effects re-run once
  // driveLevel clears and start the level's music at that point instead.
  useEffect(() => {
    if (game.driveLevel !== null) return
    playTrack(`level${game.level}`)
    if (game.level === 2) playWhistle()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [game.level, game.driveLevel])

  // Retrying a loss (or advancing) can re-enter the SAME level, so the level-keyed
  // effect above won't refire on its own — but that level's lofi track was faded
  // out and disposed (duckForResult, in ResultOverlay) when the result screen
  // appeared, so it needs an explicit restart once play resumes.
  useEffect(() => {
    if (game.status !== 'playing' || game.driveLevel !== null) return
    playTrack(`level${game.level}`)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [game.status, game.driveLevel])

  function handleSend() {
    const text = draft.trim()
    if (!text || game.loading || game.status !== 'playing' || game.driveLevel !== null) return
    playMessageSent()
    setDraft('')
    setImageState('talk')
    game.sendMessage(text)
  }

  function handleKeyDown(event) {
    if (event.key === 'Enter') handleSend()
  }

  const inputDisabled = game.loading || game.errorKind === 'exhausted' || game.driveLevel !== null
  const showMessagesLeft = game.messagesLeft !== null && game.messagesLeft <= 5

  return (
    <div className="game-screen">
      <SceneImage level={sceneLevel} state={sceneState} />

      <div className="game-screen__top-bar">
        <PixelBadge className="game-screen__level-badge" variant="purple">
          المستوى {game.level} / 3
        </PixelBadge>
        <div className="game-screen__mute-buttons">
          <VoiceMuteButton />
          <SoundMuteButton />
        </div>
      </div>

      {!overlayActive && !showIntro && (
        <>
          <DialogueBox
            level={game.level}
            messages={game.chatLog}
            loading={game.loading && game.driveLevel === null}
            onTypingDone={() => setImageState('idle')}
          />

          <div
            className="game-screen__input-row"
            style={{
              bottom: `calc(${inputLayout.bottom} + var(--footer-h, 0px))`,
              left: inputLayout.left,
              right: inputLayout.right,
              height: inputLayout.height,
              gap: inputLayout.gap,
            }}
          >
            <PixelInput
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="اكتب للسايس..."
              disabled={inputDisabled}
            />
            <PixelButton onClick={handleSend} disabled={inputDisabled || !draft.trim()}>
              ابعت
            </PixelButton>
          </div>

          {showMessagesLeft && (
            <div
              className="game-screen__messages-left-wrap"
              style={{
                bottom: `calc(${inputLayout.bottom} + ${inputLayout.height} + 1% + var(--footer-h, 0px))`,
                left: inputLayout.left,
                right: inputLayout.right,
              }}
            >
              <PixelBadge className="game-screen__messages-left" variant="purple">
                فاضل {game.messagesLeft} رسايل
              </PixelBadge>
            </div>
          )}

          {game.errorKind === 'retryable' && (
            <PixelPanel className="game-screen__error">
              <span>{game.errorMessage}</span>
              <PixelButton variant="pink" onClick={game.retryAfterApiError}>
                جرّب تاني
              </PixelButton>
            </PixelPanel>
          )}

          {game.errorKind === 'exhausted' && (
            <PixelPanel className="game-screen__error">
              <span>{game.errorMessage}</span>
            </PixelPanel>
          )}
        </>
      )}

      {!overlayActive && showIntro && <LevelIntroCard level={game.level} />}

      {overlayActive && <ResultOverlay game={game} />}

      {debug && <LayoutDebugGrid level={game.level} />}
    </div>
  )
}
