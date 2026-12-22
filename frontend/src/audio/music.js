import { isAudioUnlocked } from './audioManager.js'
import { startLofiMusic, stopLofiMusic } from './lofiMusic.js'

// All background music (levels 1/2/3) runs on the generative Tone.js engine
// in lofiMusic.js — the only music in the game. There is no music on the
// start screen, and no separate jingle anywhere (the final screen plays
// level 1's track). zzfx/zzfxG/zzfxP (zzfxCore.js) still power the sayes's
// talking blips (voice.js) and nothing else.
const LOFI_KEYS = new Set(['level1', 'level2', 'level3'])

// `current` is `{ key, lofi: true }` while a level's lofi track is playing, else null.
let current = null

export function playTrack(key) {
  if (!isAudioUnlocked()) return
  if (!LOFI_KEYS.has(key)) return
  if (current && current.key === key) return

  const previous = current
  current = null
  if (previous) stopLofiMusic()

  const levelNumber = Number(key.slice('level'.length))
  current = { key, lofi: true }
  startLofiMusic(levelNumber).catch((err) => console.error(`${key} lofi music failed to start`, err))
}

/**
 * Called when a result overlay (won_level / lost / won_game) appears: fades
 * out whichever level's lofi track is currently playing.
 */
export function duckForResult() {
  if (current) {
    stopLofiMusic()
    current = null
  }
}

export function stopMusic() {
  if (!current) return
  stopLofiMusic()
  current = null
}
