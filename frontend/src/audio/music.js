import { isAudioUnlocked } from './audioManager.js'
import { startLofiMusic, stopLofiMusic } from './lofiMusic.js'

// All background music (levels 1/2/3) now runs on the generative Tone.js
// engine in lofiMusic.js. There is no music on the start screen anymore —
// the old ZzFXM-based menu track, and the ZzFXM song engine itself, have
// been removed entirely (see zzfxCore.js's header comment: zzfx/zzfxP there
// still power the untouched sound effects in sfx.js/voice.js, but zzfxm.js —
// the pattern/song player — no longer exists anywhere in this codebase).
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
