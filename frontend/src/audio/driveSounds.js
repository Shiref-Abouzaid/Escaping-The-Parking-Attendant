// Engine + whistle for the drive-scene transition. Plain native Web Audio
// nodes (same primitives zzfxCore.js already uses) rather than Tone.js or
// zzfx, since these are two simple one-shot effects that need to start the
// instant the drive scene mounts — no async import, no pattern data. Both
// route through the shared soundGain node, so the mute button covers them
// exactly like every other sound in the game.
import { getAudioContext, getSoundGain, isAudioUnlocked } from './audioManager.js'

const ENGINE_DURATION = 1.5
const WHISTLE_DURATION = 0.65

/** Soft rising rumble, like pressing the gas — not a harsh/bright sound. */
export function playEngineSound() {
  if (!isAudioUnlocked()) return
  const ctx = getAudioContext()
  const now = ctx.currentTime
  const end = now + ENGINE_DURATION

  const out = ctx.createGain()
  out.gain.setValueAtTime(0, now)
  out.connect(getSoundGain())

  // Low tone, rising gently in pitch for ~1.2s.
  const tone = ctx.createOscillator()
  tone.type = 'sine'
  tone.frequency.setValueAtTime(55, now)
  tone.frequency.linearRampToValueAtTime(85, now + 1.2)

  const toneFilter = ctx.createBiquadFilter()
  toneFilter.type = 'lowpass'
  toneFilter.frequency.value = 500
  tone.connect(toneFilter).connect(out)

  // Quiet rumble texture underneath, from filtered noise.
  const noiseBuffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * ENGINE_DURATION), ctx.sampleRate)
  const data = noiseBuffer.getChannelData(0)
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
  const noise = ctx.createBufferSource()
  noise.buffer = noiseBuffer

  const noiseFilter = ctx.createBiquadFilter()
  noiseFilter.type = 'lowpass'
  noiseFilter.frequency.value = 280
  const noiseGain = ctx.createGain()
  noiseGain.gain.value = 0.35
  noise.connect(noiseFilter).connect(noiseGain).connect(out)

  out.gain.linearRampToValueAtTime(0.12, now + 0.15)
  out.gain.setValueAtTime(0.12, now + 1.0)
  out.gain.linearRampToValueAtTime(0, now + 1.45)

  tone.start(now)
  noise.start(now)
  tone.stop(end)
  noise.stop(end)
}

/**
 * The classic two-blast Egyptian pea whistle: a fast pitch warble (the pea
 * rattling) through a lowpass filter so it stays recognizable but not
 * piercing, at the same loudness as the other sound effects.
 */
export function playDriveWhistle() {
  if (!isAudioUnlocked()) return
  const ctx = getAudioContext()
  const now = ctx.currentTime
  const end = now + WHISTLE_DURATION

  const out = ctx.createGain()
  out.connect(getSoundGain())

  const filter = ctx.createBiquadFilter()
  filter.type = 'lowpass'
  filter.frequency.value = 3200
  filter.connect(out)

  const osc = ctx.createOscillator()
  osc.type = 'sawtooth'
  osc.frequency.value = 2000
  osc.connect(filter)

  // Fast trill/warble from a second oscillator modulating pitch.
  const lfo = ctx.createOscillator()
  lfo.type = 'sine'
  lfo.frequency.value = 30
  const lfoGain = ctx.createGain()
  lfoGain.gain.value = 150
  lfo.connect(lfoGain).connect(osc.frequency)

  // Blast 1: ~150ms, gap, blast 2: ~350ms.
  out.gain.setValueAtTime(0, now)
  out.gain.linearRampToValueAtTime(0.18, now + 0.02)
  out.gain.setValueAtTime(0.18, now + 0.12)
  out.gain.linearRampToValueAtTime(0, now + 0.15)
  out.gain.setValueAtTime(0, now + 0.25)
  out.gain.linearRampToValueAtTime(0.18, now + 0.27)
  out.gain.setValueAtTime(0.18, now + 0.55)
  out.gain.linearRampToValueAtTime(0, now + 0.6)

  osc.start(now)
  lfo.start(now)
  osc.stop(end)
  lfo.stop(end)
}
