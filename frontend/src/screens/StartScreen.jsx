import { useState } from 'react'
import './StartScreen.css'
import { PixelButton } from '../components/PixelButton.jsx'
import { PixelPanel } from '../components/PixelPanel.jsx'
import { START_BG } from '../game/characters.js'
import { unlockAudio } from '../audio/audioManager.js'

export function StartScreen({ game }) {
  const [bgFailed, setBgFailed] = useState(false)
  const [lastAction, setLastAction] = useState(null)
  const hasSaved = Boolean(game.sessionId)
  const showRetry = game.errorKind === 'retryable'
  const showExpired = game.errorKind === 'expired'

  function unlock() {
    unlockAudio()
  }

  function handleStartNew() {
    if (game.driveLevel !== null) return
    unlock()
    setLastAction('start')
    game.beginDrive(1)
    game.startNew()
  }

  function handleContinue() {
    unlock()
    setLastAction('continue')
    game.continueSaved()
  }

  function handleRetry() {
    if (lastAction === 'continue') handleContinue()
    else handleStartNew()
  }

  return (
    <div className="start-screen">
      {!bgFailed && (
        <img
          src={START_BG}
          alt=""
          className="start-screen__bg"
          onError={() => setBgFailed(true)}
        />
      )}
      <div className="start-screen__content">
        <p className="start-screen__subtitle">حاول تعدّي من غير ما تدفع الـ20 جنيه</p>

        {(showRetry || showExpired) && (
          <PixelPanel className="start-screen__error" padded={false}>
            {game.errorMessage}
          </PixelPanel>
        )}

        <div className="start-screen__buttons">
          {showExpired ? (
            <PixelButton variant="pink" onClick={handleStartNew} disabled={game.loading}>
              ابدأ لعبة جديدة
            </PixelButton>
          ) : hasSaved ? (
            <>
              <PixelButton
                variant={showRetry ? 'pink' : 'sky'}
                onClick={showRetry ? handleRetry : handleContinue}
                disabled={game.loading}
              >
                {showRetry ? 'جرّب تاني' : 'كمّل'}
              </PixelButton>
              <PixelButton variant="pink" onClick={handleStartNew} disabled={game.loading}>
                لعبة جديدة
              </PixelButton>
            </>
          ) : (
            <PixelButton
              variant={showRetry ? 'pink' : 'peach'}
              onClick={showRetry ? handleRetry : handleStartNew}
              disabled={game.loading}
            >
              {showRetry ? 'جرّب تاني' : 'ابدأ اللعبة'}
            </PixelButton>
          )}
        </div>
      </div>
    </div>
  )
}
