import { zzfx } from './zzfxCore.js'
import { routeToVoice, isAudioUnlocked, getAudioContext } from './audioManager.js'
import { getCharacter } from '../game/characters.js'

const SKIP_CHARS = /[\s.,!?؟،؛:؛"'()\-–—]/

export function shouldVoiceChar(char, index) {
  if (!char || SKIP_CHARS.test(char)) return false
  return index % 2 === 0
}

export function playVoiceBlip(level) {
  if (!isAudioUnlocked()) return
  const { voice } = getCharacter(level)
  routeToVoice(
    zzfx(
      getAudioContext(),
      0.22, // volume
      voice.randomness,
      voice.basePitch,
      voice.attack,
      0, // sustain
      voice.release,
      voice.shape,
      voice.shapeCurve,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      1,
      0,
      0,
      0,
    ),
  )
}
