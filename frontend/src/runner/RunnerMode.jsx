import { useEffect, useRef, useState } from 'react'
import Phaser from 'phaser'
import './RunnerMode.css'
import { RunnerScene } from './scenes/RunnerScene.js'
import { EventBus } from './EventBus.js'
import { RUNNER_CONFIG, CANVAS_WIDTH, CANVAS_HEIGHT } from './runnerConfig.js'
import { getBestScore, saveBestScore } from './bestScore.js'
import { RunnerHud } from './RunnerHud.jsx'
import { RunnerJoystick } from './RunnerJoystick.jsx'
import { RunnerLoseScreen, RunnerWinScreen } from './RunnerEndScreens.jsx'

const INITIAL_HUD = { wallet: RUNNER_CONFIG.wallet.start, knocked: 0, progress: 0, kmh: 0 }

/** Lazy-loaded entry point for "اهرب من السايس" — everything Phaser-related lives below this. */
export default function RunnerMode({ onExit }) {
  const containerRef = useRef(null)
  const gameRef = useRef(null)
  const bannerTimerRef = useRef(null)
  const popupTimerRef = useRef(null)
  const [runId, setRunId] = useState(0)
  const [hud, setHud] = useState(INITIAL_HUD)
  const [banner, setBanner] = useState(null)
  const [popupText, setPopupText] = useState(null)
  const [floatingPopups, setFloatingPopups] = useState([])
  const [status, setStatus] = useState('playing') // 'playing' | 'lost' | 'won'
  const [winStats, setWinStats] = useState(null)
  const [best, setBest] = useState(() => getBestScore())
  const floatingIdRef = useRef(0)

  useEffect(() => {
    setStatus('playing')
    setHud(INITIAL_HUD)
    setBanner(null)
    setPopupText(null)
    setFloatingPopups([])
    setWinStats(null)

    const game = new Phaser.Game({
      type: Phaser.AUTO,
      parent: containerRef.current,
      backgroundColor: '#201930',
      pixelArt: true,
      scale: {
        mode: Phaser.Scale.FIT,
        autoCenter: Phaser.Scale.CENTER_BOTH,
        width: CANVAS_WIDTH,
        height: CANVAS_HEIGHT,
      },
      scene: [RunnerScene],
    })
    gameRef.current = game

    function handleHud(data) {
      setHud(data)
    }
    function handleBanner(text) {
      clearTimeout(bannerTimerRef.current)
      setBanner(text)
      bannerTimerRef.current = setTimeout(() => setBanner(null), RUNNER_CONFIG.stageBannerMs)
    }
    function handlePopup(text) {
      clearTimeout(popupTimerRef.current)
      setPopupText(text)
      popupTimerRef.current = setTimeout(() => setPopupText(null), RUNNER_CONFIG.catchPopupMs)
    }
    function handleKnockPopup({ text, xPct, yPct, variant }) {
      const id = floatingIdRef.current++
      setFloatingPopups((list) => [...list, { id, text, xPct, yPct, variant }])
      setTimeout(() => {
        setFloatingPopups((list) => list.filter((p) => p.id !== id))
      }, RUNNER_CONFIG.knockEffect.popupMs)
    }
    function handleLose() {
      setStatus('lost')
    }
    function handleWin(stats) {
      setWinStats(stats)
      setBest(saveBestScore(stats.money, stats.knocked, stats.timeMs))
      setStatus('won')
    }
    function handleVisibility() {
      if (!gameRef.current) return
      if (document.hidden) gameRef.current.scene.pause('Runner')
      else gameRef.current.scene.resume('Runner')
    }

    EventBus.on('hud', handleHud)
    EventBus.on('stage-banner', handleBanner)
    EventBus.on('catch-popup', handlePopup)
    EventBus.on('knock-popup', handleKnockPopup)
    EventBus.on('lose', handleLose)
    EventBus.on('win', handleWin)
    document.addEventListener('visibilitychange', handleVisibility)

    return () => {
      document.removeEventListener('visibilitychange', handleVisibility)
      EventBus.off('hud', handleHud)
      EventBus.off('stage-banner', handleBanner)
      EventBus.off('catch-popup', handlePopup)
      EventBus.off('knock-popup', handleKnockPopup)
      EventBus.off('lose', handleLose)
      EventBus.off('win', handleWin)
      clearTimeout(bannerTimerRef.current)
      clearTimeout(popupTimerRef.current)
      game.destroy(true)
      gameRef.current = null
    }
  }, [runId])

  function handleRetry() {
    setRunId((n) => n + 1)
  }

  return (
    <div className="runner-mode">
      <div ref={containerRef} className="runner-mode__canvas" />
      <RunnerHud
        wallet={hud.wallet}
        knocked={hud.knocked}
        progress={hud.progress}
        kmh={hud.kmh}
        banner={banner}
        popupText={popupText}
        floatingPopups={floatingPopups}
        onHome={onExit}
      />
      {status === 'playing' && <RunnerJoystick />}
      {status === 'lost' && <RunnerLoseScreen onRetry={handleRetry} onHome={onExit} />}
      {status === 'won' && winStats && (
        <RunnerWinScreen
          money={winStats.money}
          knocked={winStats.knocked}
          timeMs={winStats.timeMs}
          best={best}
          onRetry={handleRetry}
          onHome={onExit}
        />
      )}
    </div>
  )
}
