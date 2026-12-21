import { useState } from 'react'
import './MusicPage.css'
import { unlockAudio } from '../audio/audioManager.js'
import {
  startLofiMusic,
  stopLofiMusic,
  setLofiVolume,
  setLofiFilterCutoff,
  isLofiPlaying,
  currentLofiLevel,
  MUSIC_LEVELS,
} from '../audio/lofiMusic.js'

/**
 * Dev-only page (?music=1 or /music): Play/Stop for each level, a "switch
 * live" button to test the level-up fade-out/fade-in, and live volume /
 * filter-cutoff sliders.
 */
export function MusicPage() {
  const [playingLevel, setPlayingLevel] = useState(null)
  const [volume, setVolume] = useState(MUSIC_LEVELS[1].masterVolume)
  const [cutoff, setCutoff] = useState(MUSIC_LEVELS[1].keys.filterHz)

  async function play(levelNumber) {
    unlockAudio()
    try {
      await startLofiMusic(levelNumber)
      setPlayingLevel(levelNumber)
      setVolume(MUSIC_LEVELS[levelNumber].masterVolume)
      setCutoff(MUSIC_LEVELS[levelNumber].keys.filterHz)
    } catch (err) {
      console.error(`level${levelNumber} lofi music failed to start`, err)
    }
  }

  function stop() {
    stopLofiMusic()
    setPlayingLevel(null)
  }

  function handleVolume(event) {
    const v = Number(event.target.value)
    setVolume(v)
    setLofiVolume(v)
  }

  function handleCutoff(event) {
    const hz = Number(event.target.value)
    setCutoff(hz)
    setLofiFilterCutoff(hz)
  }

  return (
    <div className="music-page">
      <h1>Level music — /music</h1>
      <p className="music-page__note">
        Dev-only test page. "Switch to" crossfades (1.5s fade-out / 3s fade-in) straight to
        another level, same as a level-up in the real game. isLofiPlaying(): {String(isLofiPlaying())},
        currentLofiLevel(): {String(currentLofiLevel())}.
      </p>

      <div className="music-page__row">
        {[1, 2, 3].map((n) => (
          <button key={n} onClick={() => play(n)} disabled={playingLevel === n}>
            {playingLevel === n ? `Playing level ${n}` : `Switch to level ${n}`}
          </button>
        ))}
        <button onClick={stop} disabled={playingLevel === null}>
          Stop
        </button>
      </div>

      <p className="music-page__note">
        Test: play level 1, then "Switch to" level 2, then level 3, then Stop, then play level 1
        again — each switch should crossfade, never stack two levels on top of each other.
      </p>

      <label className="music-page__row">
        <span>Volume (linear gain): {volume.toFixed(3)}</span>
        <input type="range" min="0" max="0.3" step="0.005" value={volume} onChange={handleVolume} />
      </label>

      <label className="music-page__row">
        <span>Keys / drone filter cutoff: {cutoff} Hz</span>
        <input type="range" min="300" max="4000" step="10" value={cutoff} onChange={handleCutoff} />
      </label>

      <pre className="music-page__config">
        {playingLevel ? JSON.stringify(MUSIC_LEVELS[playingLevel], null, 2) : 'Play a level to see its config.'}
      </pre>
    </div>
  )
}
