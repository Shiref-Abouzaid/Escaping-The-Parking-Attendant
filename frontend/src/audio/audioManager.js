import { initZzfxAudio } from './zzfxCore.js'

const SOUND_MUTE_KEY = 'sayes_muted_sound'
const VOICE_MUTE_KEY = 'sayes_muted_voice'

let ctx = null
let soundGain = null // background music + sound effects
let voiceGain = null // sayes's gibberish talking blips, muted independently
let soundMuted = localStorage.getItem(SOUND_MUTE_KEY) === 'true'
let voiceMuted = localStorage.getItem(VOICE_MUTE_KEY) === 'true'
const soundListeners = new Set()
const voiceListeners = new Set()

/** Must be called from inside a real user gesture (e.g. the start button's onClick). */
export function unlockAudio() {
  if (ctx) return ctx
  ctx = initZzfxAudio()
  soundGain = ctx.createGain()
  soundGain.gain.value = soundMuted ? 0 : 1
  soundGain.connect(ctx.destination)
  voiceGain = ctx.createGain()
  voiceGain.gain.value = voiceMuted ? 0 : 1
  voiceGain.connect(ctx.destination)
  return ctx
}

export function isAudioUnlocked() {
  return ctx !== null
}

export function getAudioContext() {
  return ctx
}

export function getSoundGain() {
  return soundGain
}

/** Routes a just-created node (from zzfx/zzfxP) through the background-sound gain (music + sfx). */
export function routeToSound(node) {
  if (!soundGain) return node
  try {
    node.disconnect()
  } catch {
    // not connected yet on some browsers, ignore
  }
  node.connect(soundGain)
  return node
}

/** Routes a just-created node through sayes's own voice gain, independent of background sound. */
export function routeToVoice(node) {
  if (!voiceGain) return node
  try {
    node.disconnect()
  } catch {
    // not connected yet on some browsers, ignore
  }
  node.connect(voiceGain)
  return node
}

export function isSoundMuted() {
  return soundMuted
}

export function setSoundMuted(value) {
  soundMuted = value
  localStorage.setItem(SOUND_MUTE_KEY, String(value))
  if (soundGain && ctx) {
    soundGain.gain.setTargetAtTime(soundMuted ? 0 : 1, ctx.currentTime, 0.05)
  }
  soundListeners.forEach((fn) => fn(soundMuted))
}

export function toggleSoundMuted() {
  setSoundMuted(!soundMuted)
}

export function onSoundMuteChange(fn) {
  soundListeners.add(fn)
  return () => soundListeners.delete(fn)
}

export function isVoiceMuted() {
  return voiceMuted
}

export function setVoiceMuted(value) {
  voiceMuted = value
  localStorage.setItem(VOICE_MUTE_KEY, String(value))
  if (voiceGain && ctx) {
    voiceGain.gain.setTargetAtTime(voiceMuted ? 0 : 1, ctx.currentTime, 0.05)
  }
  voiceListeners.forEach((fn) => fn(voiceMuted))
}

export function toggleVoiceMuted() {
  setVoiceMuted(!voiceMuted)
}

export function onVoiceMuteChange(fn) {
  voiceListeners.add(fn)
  return () => voiceListeners.delete(fn)
}
