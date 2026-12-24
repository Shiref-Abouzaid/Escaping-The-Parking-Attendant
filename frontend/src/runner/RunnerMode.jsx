import { useEffect, useRef, useState } from 'react'
import Phaser from 'phaser'
import './RunnerMode.css'
import { RunnerScene } from './scenes/RunnerScene.js'
import { EventBus } from './EventBus.js'
import { RUNNER_CONFIG, CANVAS_WIDTH, CANVAS_HEIGHT } from './runnerConfig.js'
import { getBestScore, saveBestScore } from './bestScore.js'
import { RunnerHud } from './RunnerHud.jsx'
import { RunnerControls } from './RunnerControls.jsx'
import { RunnerLoseScreen, RunnerWinScreen } from './RunnerEndScreens.jsx'

const INITIAL_HUD = { wallet: RUNNER_CONFIG.wallet.start, knocked: 0, progress: 0 }

/** Lazy-loaded entry point for "اهرب من السايس" — everything Phaser-related lives below this. */
export default function RunnerMode({ onExit }) {
  const containerRef = useRef(null)
  const gameRef = useRef(null)
  const bannerTimerRef = useRef(null)
  const popupTimerRef = useRef(null)
  const [runId, setRunId] = useState(0)
  const [hud, setHud] = useState(INITIAL_HUD)
  const [banner, setBanner] = useState(null)
  const [popup, setPopup] = useState(false)
  const [status, setStatus] = useState('playing') // 'playing' | 'lost' | 'won'
  const [winStats, setWinStats] = useState(null)
  const [best, setBest] = useState(() => getBestScore())

  useEffect(() => {
    setStatus('playing')
    setHud(INITIAL_HUD)
    setBanner(null)
    setPopup(false)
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
    function handlePopup() {
      clearTimeout(popupTimerRef.current)
      setPopup(true)
      popupTimerRef.current = setTimeout(() => setPopup(false), RUNNER_CONFIG.catchPopupMs)
    }
    function handleLose() {
      setStatus('lost')
    }
    function handleWin(stats) {
      setWinStats(stats)
      setBest(saveBestScore(stats.money, stats.knocked))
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
    EventBus.on('lose', handleLose)
    EventBus.on('win', handleWin)
    document.addEventListener('visibilitychange', handleVisibility)

    return () => {
      document.removeEventListener('visibilitychange', handleVisibility)
      EventBus.off('hud', handleHud)
      EventBus.off('stage-banner', handleBanner)
      EventBus.off('catch-popup', handlePopup)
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
        banner={banner}
        popup={popup}
        onHome={onExit}
      />
      {status === 'playing' && <RunnerControls />}
      {status === 'lost' && <RunnerLoseScreen onRetry={handleRetry} onHome={onExit} />}
      {status === 'won' && winStats && (
        <RunnerWinScreen
          money={winStats.money}
          knocked={winStats.knocked}
          best={best}
          onRetry={handleRetry}
          onHome={onExit}
        />
      )}
    </div>
  )
}
