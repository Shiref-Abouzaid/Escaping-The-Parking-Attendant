import { zzfx } from './zzfxCore.js'
import { routeToSound, isAudioUnlocked } from './audioManager.js'

function play(params) {
  if (!isAudioUnlocked()) return
  routeToSound(zzfx(...params))
}

function playSequence(notesParams, gapMs) {
  if (!isAudioUnlocked()) return
  notesParams.forEach((params, i) => {
    setTimeout(() => play(params), i * gapMs)
  })
}

// [volume, randomness, frequency, attack, sustain, release, shape, shapeCurve,
//  slide, deltaSlide, pitchJump, pitchJumpTime, repeatTime, noise, modulation,
//  bitCrush, delay, sustainVolume, decay, tremolo, filter]

export function playClick() {
  play([0.3, 0.02, 540, 0, 0.02, 0.05, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0])
}

export function playMessageSent() {
  play([0.35, 0.05, 380, 0, 0.03, 0.09, 1, 1, 0, 0, 90, 0.03, 0, 0, 0, 0, 0, 1, 0, 0, 0])
}

export function playLevelWon() {
  playSequence(
    [
      [0.35, 0.03, 523, 0, 0.06, 0.1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0],
      [0.35, 0.03, 659, 0, 0.06, 0.1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0],
      [0.4, 0.03, 784, 0, 0.08, 0.2, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0.05, 1, 0, 0, 0],
    ],
    90,
  )
}

export function playLost() {
  play([0.4, 0.05, 300, 0, 0.08, 0.35, 2, 1, -40, 0, 0, 0, 0, 0.05, 0, 0, 0, 1, 0, 0, 0])
}

export function playGameWon() {
  playSequence(
    [
      [0.35, 0.03, 523, 0, 0.07, 0.12, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0],
      [0.35, 0.03, 659, 0, 0.07, 0.12, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0],
      [0.35, 0.03, 784, 0, 0.07, 0.12, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0],
      [0.45, 0.04, 1047, 0, 0.12, 0.35, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0.08, 1, 0, 0, 0],
    ],
    110,
  )
}

export function playWhistle() {
  play([0.3, 0.02, 1200, 0.01, 0.12, 0.08, 0, 1, -60, 0, 0, 0, 0, 0, 10, 0, 0, 1, 0, 0.3, 0])
}
