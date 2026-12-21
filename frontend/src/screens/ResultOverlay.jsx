import { useEffect } from 'react'
import './ResultOverlay.css'
import { PixelPanel } from '../components/PixelPanel.jsx'
import { PixelButton } from '../components/PixelButton.jsx'
import { playLevelWon, playLost, playGameWon } from '../audio/sfx.js'
import { duckForResult } from '../audio/music.js'

export function ResultOverlay({ game }) {
  useEffect(() => {
    if (game.status === 'won_level') playLevelWon()
    else if (game.status === 'lost') playLost()
    else if (game.status === 'won_game') playGameWon()
    duckForResult()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  function handleNextLevel() {
    if (game.driveLevel !== null) return
    game.beginDrive(game.level) // game.level is already the upcoming level once won_level is set
    game.advanceToNextLevel()
  }

  function handleRetry() {
    if (game.driveLevel !== null) return
    game.beginDrive(1)
    game.retryAfterLoss()
  }

  return (
    <div className="result-overlay">
      <PixelPanel className="result-overlay__panel">
        {game.status === 'won_level' && (
          <>
            <p className="result-overlay__title pixel-text-title">
              عدّيت المستوى {game.completedLevel}! 🎉
            </p>
            <PixelButton variant="peach" onClick={handleNextLevel} disabled={game.driveLevel !== null}>
              المستوى اللي بعده
            </PixelButton>
          </>
        )}

        {game.status === 'lost' && (
          <>
            <p className="result-overlay__title pixel-text-title">دفعت الـ20 جنيه... خسرت</p>
            <PixelButton
              variant="pink"
              onClick={handleRetry}
              disabled={game.loading || game.driveLevel !== null}
            >
              جرّب تاني
            </PixelButton>
          </>
        )}

        {game.status === 'won_game' && (
          <>
            <p className="result-overlay__title pixel-text-title">مبروك! عدّيت التلات مستويات</p>
            <PixelButton variant="sky" onClick={game.enterFinalScreen}>
              شوف نتيجتك
            </PixelButton>
          </>
        )}
      </PixelPanel>
    </div>
  )
}
