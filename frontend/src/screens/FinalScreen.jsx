import { useEffect, useState } from 'react'
import './FinalScreen.css'
import { WIN_FINAL_BG } from '../game/characters.js'
import { PixelButton } from '../components/PixelButton.jsx'
import { playEngineSound } from '../audio/driveSounds.js'
import { playWinJingle } from '../audio/lofiMusic.js'
import { playTrack } from '../audio/music.js'

const JINGLE_DELAY_MS = 1500 // roughly when the engine sound has faded out
const MUSIC_DELAY_MS = JINGLE_DELAY_MS + 2500 // roughly when the jingle has finished

function formatRecord(messagesSent, startedAt, finishedAt) {
  const elapsedMs = startedAt && finishedAt ? Math.max(0, finishedAt - startedAt) : 0
  const totalSeconds = Math.round(elapsedMs / 1000)
  const minutes = Math.floor(totalSeconds / 60)
  const seconds = totalSeconds % 60
  const timeStr = `${minutes}:${String(seconds).padStart(2, '0')}`
  return `هربت من التلاتة في ${messagesSent} رسالة و ${timeStr} دقيقة`
}

export function FinalScreen({ game }) {
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    playEngineSound()
    const jingleTimer = setTimeout(playWinJingle, JINGLE_DELAY_MS)
    const musicTimer = setTimeout(() => playTrack('level1'), MUSIC_DELAY_MS)
    return () => {
      clearTimeout(jingleTimer)
      clearTimeout(musicTimer)
    }
  }, [])

  function handlePlayAgain() {
    if (game.driveLevel !== null) return
    game.beginDrive(1)
    game.startNew()
  }

  async function handleShare() {
    const record = formatRecord(game.messagesSent, game.startedAt, game.finishedAt)
    const shareText = `${record}\n${window.location.origin}`
    if (navigator.share) {
      try {
        await navigator.share({ text: shareText })
      } catch {
        // user cancelled the share sheet, nothing to do
      }
      return
    }
    try {
      await navigator.clipboard.writeText(shareText)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      // clipboard blocked, nothing more we can do
    }
  }

  return (
    <div className="final-screen">
      <img src={WIN_FINAL_BG} alt="" className="final-screen__bg" />
      <div className="final-screen__content">
        <p className="final-screen__record">
          {formatRecord(game.messagesSent, game.startedAt, game.finishedAt)}
        </p>
        <div className="final-screen__buttons">
          <PixelButton variant="sky" onClick={handleShare}>
            {copied ? 'اتنسخ!' : 'شارك اللعبة'}
          </PixelButton>
          <PixelButton variant="peach" onClick={handlePlayAgain} disabled={game.driveLevel !== null}>
            العب تاني
          </PixelButton>
        </div>
      </div>
    </div>
  )
}
