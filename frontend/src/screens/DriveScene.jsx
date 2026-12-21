import { useEffect, useRef, useState } from 'react'
import './DriveScene.css'
import { DRIVE_SCENES } from '../game/characters.js'
import { playEngineSound, playDriveWhistle } from '../audio/driveSounds.js'
import { stopMusic } from '../audio/music.js'

const WHISTLE_AT_MS = 1200
const MIN_SCENE_MS = 2000
const CROSSFADE_MS = 300

/**
 * Full-screen, non-interactive ~2s transition: drive image + engine sound,
 * a whistle around 1.2s, then a 300ms crossfade into whatever is already
 * rendered underneath (the next level's scene). This timing is fixed and
 * never waits on the API — a slow response only delays the sayes's opening
 * line itself (gated separately in useGame's sceneReadyRef), never the scene
 * reveal. Blocks every click/keystroke simply by covering the whole screen
 * for its entire lifetime.
 */
export function DriveScene({ level, onDone }) {
  const [visible, setVisible] = useState(false)
  const [fading, setFading] = useState(false)
  const onDoneRef = useRef(onDone)
  useEffect(() => {
    onDoneRef.current = onDone
  })

  useEffect(() => {
    const frameId = requestAnimationFrame(() => setVisible(true))
    stopMusic() // no music plays during a drive scene, whatever was playing before it
    playEngineSound()
    const whistleTimer = setTimeout(playDriveWhistle, WHISTLE_AT_MS)
    const minTimer = setTimeout(() => setFading(true), MIN_SCENE_MS)
    return () => {
      cancelAnimationFrame(frameId)
      clearTimeout(whistleTimer)
      clearTimeout(minTimer)
    }
  }, [])

  useEffect(() => {
    if (!fading) return undefined
    const doneTimer = setTimeout(() => onDoneRef.current(), CROSSFADE_MS)
    return () => clearTimeout(doneTimer)
  }, [fading])

  return (
    <div className={`drive-scene ${visible ? 'drive-scene--visible' : ''} ${fading ? 'drive-scene--fading' : ''}`}>
      <img src={DRIVE_SCENES[level]} alt="" className="drive-scene__img drive-scene__img--shake" />
    </div>
  )
}
