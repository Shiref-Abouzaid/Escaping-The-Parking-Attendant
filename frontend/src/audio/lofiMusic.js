// Generative Tone.js music engine, shared by all 3 levels — the only music in
// the game (the final screen plays level 1's track, not a separate jingle).
// Levels 2/3 reuse the exact same lifecycle/scheduling machinery that level 1
// was built and approved with; only MUSIC_LEVELS' per-level data (and, for
// level 3, a few genuinely different instruments: a sustained pad instead of
// chord stabs, sub bass that follows the kick, vibrato+delay on the melody)
// differs. Runs on the single shared AudioContext that Tone.js owns (see
// audioManager.js) — this module never creates or swaps a context of its own.
//
// Every tunable number lives in GLOBAL_VOLUME_SCALE / MUSIC_LEVELS below.

import * as Tone from 'tone'
import { getSoundGain } from './audioManager.js'

// "Lower ALL music by 25% from the current level": level 1's prior master
// gain (0.15) times 0.75. Levels 2/3 target the same linear master-bus gain
// so all three read as equally loud; see each level's instrument velocities
// for how their internal balance (not the master gain) accounts for level 3
// being heavier without being louder.
const GLOBAL_VOLUME_SCALE = 0.75
const BASE_MASTER_VOLUME = 0.15 * GLOBAL_VOLUME_SCALE // 0.1125

const SHARED = {
  fadeInSeconds: 3,
  fadeOutSeconds: 1.5,
  humanizeTimeSec: 0.01, // +-10ms
  humanizeVelocity: 0.15, // +-15%
}

// Shared 5-section, ~32-bar arrangement shape reused by every level (level 3
// only differs in turning its intro's bass on, per its own spec).
function lofiArrangement({ introBass }) {
  return {
    barsPerCycle: 32,
    sections: [
      { name: 'intro', bars: 4, bass: introBass, drums: false, melody: false },
      { name: 'A', bars: 8, bass: true, drums: true, melody: false },
      { name: 'B', bars: 8, bass: true, drums: true, melody: true },
      { name: 'breakdown', bars: 4, bass: true, drums: false, melody: true },
      { name: 'A2', bars: 8, bass: true, drums: true, melody: false },
    ],
  }
}

export const MUSIC_LEVELS = {
  // --- Level 1: "Lo-fi VGM" — approved, sound unchanged, only volume lowered ---
  1: {
    name: 'El-Sayed — Lo-fi VGM',
    bpm: 75,
    swing: 0.57,
    swingSubdivision: '16n',
    masterVolume: BASE_MASTER_VOLUME,
    chordBars: 1,
    chordNoteDuration: '1m',
    // Fmaj9 -> Em7 -> Dm9 -> Cmaj9, voiced C3-C5.
    chords: [
      ['F3', 'A3', 'C4', 'E4', 'G4'],
      ['E3', 'G3', 'B3', 'D4'],
      ['D3', 'F3', 'A3', 'C4', 'E4'],
      ['C3', 'E3', 'G3', 'B3', 'D4'],
    ],
    keys: {
      oscillator: { type: 'sine' },
      envelope: { attack: 0.02, decay: 0.3, sustain: 0.6, release: 1.8 },
      filterHz: 1500,
      filterQ: 0.7,
      velocity: 0.55,
    },
    chorus: { frequency: 1.4, delayTime: 3.5, depth: 0.5 },
    reverb: { decay: 2.6, wet: 0.25 },
    bass: {
      pattern: 'sustained',
      roots: ['F2', 'E2', 'D2', 'C2'],
      oscillator: { type: 'sine' },
      envelope: { attack: 0.02, decay: 0.2, sustain: 0.8, release: 0.3 },
      velocity: 0.6,
    },
    drums: {
      kickBeats: [0, 2.5],
      snareBeats: [1, 3],
      kickPitchDecay: 0.05,
      kickOctaves: 4,
      kickEnvelopeDecay: 0.3,
      hatStepsPerBar: 8,
      hatSkipChance: 0.22,
      hatHighpassHz: 6000,
      hatLowpassHz: 8500,
      hatGain: 0.5,
      hatVelocity: 0.3,
      ghostSnareChance: 0.12,
      ghostSnareVelocity: 0.25,
      kickVelocity: 0.85,
      snareVelocity: 0.7,
      snareBandpassHz: 1800,
      snareLowpassHz: 4000,
      fillEveryBars: 8,
    },
    melody: {
      // Same soft family as the keys (sine, slow attack, lowpass) — no 8-bit flavor.
      useChordTones: true,
      scale: ['C5', 'D5', 'E5', 'G5', 'A5'], // C major pentatonic
      oscillator: { type: 'sine' },
      envelope: { attack: 0.04, decay: 0.25, sustain: 0.4, release: 0.9 },
      filterHz: 1800,
      velocity: 0.4,
      phraseBars: 2,
      phraseSlots: 8,
      notesPerPhraseMin: 3,
      notesPerPhraseMax: 5,
    },
    texture: { hissFilterHz: 2200, hissVolume: 0.025 },
    arrangement: lofiArrangement({ introBass: false }),
  },

  // --- Level 2: "Dark Chillhop" — D minor/Dorian, more active bass, busier drums ---
  2: {
    name: 'El-Moallem Sayed — Dark Chillhop',
    bpm: 84,
    swing: 0.5,
    swingSubdivision: '16n',
    masterVolume: BASE_MASTER_VOLUME,
    chordBars: 1,
    chordNoteDuration: '1m',
    // Dm9 -> Bbmaj7 -> Gm9 -> A7(b9), voiced a register lower than level 1 for a darker color.
    chords: [
      ['D2', 'F3', 'A3', 'C4', 'E4'],
      ['Bb2', 'D3', 'F3', 'A3'],
      ['G2', 'Bb2', 'D3', 'F3', 'A3'],
      ['A2', 'C#3', 'E3', 'G3', 'Bb3'],
    ],
    keys: {
      oscillator: { type: 'sine' },
      envelope: { attack: 0.02, decay: 0.35, sustain: 0.55, release: 2.0 },
      filterHz: 1700,
      filterQ: 0.7,
      velocity: 0.5,
    },
    chorus: { frequency: 1.2, delayTime: 3.5, depth: 0.45 },
    reverb: { decay: 2.8, wet: 0.25 },
    bass: {
      pattern: 'walking', // simple walking line over the chord's own tones, not one sustained root
      oscillator: { type: 'sine' },
      envelope: { attack: 0.015, decay: 0.15, sustain: 0.6, release: 0.25 },
      velocity: 0.58,
      restChance: 0.15, // syncopation: occasionally skip a walking-bass step
    },
    drums: {
      kickBeats: [0, 2.5],
      snareBeats: [1, 3],
      kickPitchDecay: 0.04,
      kickOctaves: 3.5,
      kickEnvelopeDecay: 0.25, // tighter than level 1
      hatStepsPerBar: 8,
      hatSkipChance: 0.1, // busier / tighter than level 1
      hatHighpassHz: 5000, // a touch softer/lower, closer to a shaker
      hatLowpassHz: 8000,
      hatGain: 0.45,
      hatVelocity: 0.28,
      ghostSnareChance: 0.25,
      ghostSnareVelocity: 0.3,
      kickVelocity: 0.8,
      snareVelocity: 0.68,
      snareBandpassHz: 1700,
      snareLowpassHz: 3800,
      fillEveryBars: 8,
    },
    melody: {
      // Same soft family as the keys (sine, slow attack, lowpass) — no 8-bit
      // "muted pluck" flavor anymore.
      useChordTones: true,
      scale: ['D5', 'E5', 'F5', 'G5', 'A5', 'B5', 'C6'], // D Dorian
      oscillator: { type: 'sine' },
      envelope: { attack: 0.04, decay: 0.2, sustain: 0.35, release: 0.7 },
      filterHz: 1700,
      velocity: 0.38,
      phraseBars: 2,
      phraseSlots: 8,
      notesPerPhraseMin: 3,
      notesPerPhraseMax: 5,
    },
    texture: { hissFilterHz: 2000, hissVolume: 0.02 },
    arrangement: lofiArrangement({ introBass: false }),
  },

  // --- Level 3: "Dark Trip-Hop", D Hijaz — drone pad, sub bass follows the kick ---
  3: {
    name: 'El-Hagg Sayed — Dark Trip-Hop (Hijaz)',
    bpm: 88,
    swing: 0, // straight feel
    swingSubdivision: '16n',
    masterVolume: BASE_MASTER_VOLUME,
    chordBars: 2, // long chords, 2 bars each
    chordNoteDuration: '2m',
    // D Hijaz color: D(major) -> Eb -> Gm -> Cm, low pad/drone register.
    chords: [
      ['D2', 'D3', 'F#3', 'A3'],
      ['Eb2', 'Eb3', 'G3', 'Bb3'],
      ['G2', 'G3', 'Bb3', 'D4'],
      ['C2', 'C3', 'Eb3', 'G3'],
    ],
    keys: {
      // the drone/pad, held long rather than stabbed
      oscillator: { type: 'sine' },
      envelope: { attack: 1.5, decay: 0.5, sustain: 0.9, release: 3 },
      filterHz: 900,
      filterQ: 0.6,
      velocity: 0.45,
    },
    chorus: null, // kept still/plain on purpose, no chorus movement on the drone
    reverb: { decay: 4, wet: 0.3 },
    bass: {
      pattern: 'follow-kick', // deep sub bass, triggered alongside every kick hit
      oscillator: { type: 'sine' },
      envelope: { attack: 0.01, decay: 0.4, sustain: 0.3, release: 0.5 },
      velocity: 0.7, // heavier, but balanced by the mix overall being 25% quieter at the master bus
      octave: 1,
    },
    drums: {
      // heavy, slow, head-nodding: sparse half-time kick/snare, very few hats
      kickBeats: [0],
      snareBeats: [2],
      kickPitchDecay: 0.08, // big, soft kick: longer pitch sweep and decay than levels 1/2
      kickOctaves: 6,
      kickEnvelopeDecay: 0.5,
      hatStepsPerBar: 8,
      hatSkipChance: 0.75,
      hatHighpassHz: 7000,
      hatLowpassHz: 9000,
      hatGain: 0.3,
      hatVelocity: 0.2,
      ghostSnareChance: 0.05,
      ghostSnareVelocity: 0.2,
      kickVelocity: 0.9,
      snareVelocity: 0.6,
      snareBandpassHz: 1600,
      snareLowpassHz: 3200,
      snareReverb: { decay: 0.8, wet: 0.3 }, // "dry snare with short reverb"
      fillEveryBars: 8,
    },
    melody: {
      useChordTones: false, // only the Hijaz scale, not the low drone tones
      scale: ['D4', 'Eb4', 'F#4', 'G4', 'A4', 'Bb4', 'C5', 'D5'], // D Hijaz (Phrygian dominant)
      oscillator: { type: 'sine' },
      envelope: { attack: 0.08, decay: 0.3, sustain: 0.5, release: 1.4 }, // soft attack, ney-like
      filterHz: 2600,
      velocity: 0.32,
      vibrato: { frequency: 4.5, depth: 0.12 },
      delay: { delayTime: '8n', feedback: 0.25, wet: 0.22 },
      phraseBars: 4,
      phraseSlots: 32, // very sparse: 1-3 notes scattered across a wide 4-bar field
      notesPerPhraseMin: 1,
      notesPerPhraseMax: 3,
    },
    texture: { hissFilterHz: 1800, hissVolume: 0.018 },
    arrangement: lofiArrangement({ introBass: true }), // "4 bars of drone + sub bass only"
  },
}

function sectionForBar(arrangement, barInCycle) {
  let acc = 0
  for (const section of arrangement.sections) {
    if (barInCycle < acc + section.bars) return section
    acc += section.bars
  }
  return arrangement.sections[arrangement.sections.length - 1]
}

// Small seeded PRNG (mulberry32) so melody/drum variation never truly repeats
// across a long play session, without relying on Math.random directly.
function makePrng(seed) {
  let a = seed >>> 0
  return function rnd() {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

let generation = 0 // bumped on every start/stop so a stale async start aborts itself
let active = null // everything belonging to the currently-playing instance

export function isLofiPlaying() {
  return active !== null
}

export function currentLofiLevel() {
  return active ? active.level : null
}

// Chrome on Android can't sustain the full desktop graph for a long play
// session. Tone.Reverb's constructor (and its decay setter) always triggers
// an async OfflineContext render to regenerate its convolution impulse
// response — and the graph below rebuilds a fresh Tone.Reverb on every
// single level start/retry/continue, which is very likely what eventually
// starves the audio thread until sound drops out entirely. (Tone.Freeverb
// looks like the obvious swap, but in this Tone.js version it's built from
// 8 AudioWorkletNodes per instance — Tone's own docs warn it can be slower
// than Reverb, not faster — so it's not used here.) On phones only: reuse
// ONE Reverb per bus instead of rebuilding it every level (only its cheap
// `wet` mix is retuned per level; `decay` never changes after creation, so
// generate() only ever runs once per bus for the whole session), skip the
// chorus, and cap the keys' polyphony. Desktop keeps the exact graph it was
// approved with.
function isMobileDevice() {
  if (typeof navigator === 'undefined') return false
  if (navigator.userAgentData) return Boolean(navigator.userAgentData.mobile)
  return /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent)
}
const LITE_AUDIO = isMobileDevice()

// Fixed decay times for the two shared mobile reverbs: close to level 1/2's
// own ~2.6-2.8s for the keys/melody bus (levels 1-3 all share this one), and
// level 3's own 0.8s for the snare bus (only level 3 ever uses it, so no
// compromise needed there at all).
const SHARED_REVERB_DECAY = { keys: 3, snare: 0.8 }
const sharedReverbs = {} // mobile-only: { keys: Tone.Reverb, snare: Tone.Reverb }

function getSharedReverb(Tone, bus, wet) {
  let reverb = sharedReverbs[bus]
  if (!reverb) {
    reverb = new Tone.Reverb({ decay: SHARED_REVERB_DECAY[bus], wet })
    sharedReverbs[bus] = reverb
  } else {
    reverb.disconnect() // detach from whichever level's (now-disposed) masterGain it last fed
    reverb.wet.value = wet
  }
  return reverb
}

function buildGraph(Tone, config, masterGain) {
  const nodes = []
  const reverbs = [] // every Reverb instance in use this level — shared ones aren't in `nodes`
  const own = (node) => {
    nodes.push(node)
    return node
  }

  // --- keys / drone ---
  const keysFilter = own(
    new Tone.Filter({ type: 'lowpass', frequency: config.keys.filterHz, Q: config.keys.filterQ }),
  )
  const chorus = !LITE_AUDIO && config.chorus ? own(new Tone.Chorus(config.chorus).start()) : null
  const reverb = LITE_AUDIO
    ? getSharedReverb(Tone, 'keys', config.reverb.wet)
    : own(new Tone.Reverb({ decay: config.reverb.decay, wet: config.reverb.wet }))
  reverbs.push(reverb)
  if (chorus) {
    keysFilter.chain(chorus, reverb, masterGain)
  } else {
    keysFilter.chain(reverb, masterGain)
  }
  const keys = own(
    new Tone.PolySynth(Tone.Synth, {
      ...(LITE_AUDIO ? { maxPolyphony: 4 } : {}),
      oscillator: config.keys.oscillator,
      envelope: config.keys.envelope,
    }).connect(keysFilter),
  )

  // --- bass ---
  const bass = own(
    new Tone.Synth({ oscillator: config.bass.oscillator, envelope: config.bass.envelope }).connect(
      masterGain,
    ),
  )

  // --- melody ---
  const melodyFilter = own(new Tone.Filter({ type: 'lowpass', frequency: config.melody.filterHz }))
  let melodyChain = melodyFilter
  let vibrato = null
  let delay = null
  if (config.melody.vibrato) {
    vibrato = own(new Tone.Vibrato(config.melody.vibrato))
    melodyChain.connect(vibrato)
    melodyChain = vibrato
  }
  if (config.melody.delay) {
    delay = own(new Tone.FeedbackDelay(config.melody.delay))
    melodyChain.connect(delay)
    melodyChain = delay
  }
  melodyChain.connect(reverb)
  const melody = own(
    new Tone.Synth({ oscillator: config.melody.oscillator, envelope: config.melody.envelope }).connect(
      melodyFilter,
    ),
  )

  // --- drums ---
  const kick = own(
    new Tone.MembraneSynth({
      pitchDecay: config.drums.kickPitchDecay,
      octaves: config.drums.kickOctaves,
      envelope: { attack: 0.001, decay: config.drums.kickEnvelopeDecay, sustain: 0 },
    }).connect(masterGain),
  )

  const snareFilter = own(
    new Tone.Filter({ type: 'bandpass', frequency: config.drums.snareBandpassHz, Q: 0.8 }),
  )
  const snareLowpass = own(new Tone.Filter({ type: 'lowpass', frequency: config.drums.snareLowpassHz }))
  if (config.drums.snareReverb) {
    const snareReverb = LITE_AUDIO
      ? getSharedReverb(Tone, 'snare', config.drums.snareReverb.wet)
      : own(new Tone.Reverb(config.drums.snareReverb))
    reverbs.push(snareReverb)
    snareFilter.chain(snareLowpass, snareReverb, masterGain)
  } else {
    snareFilter.chain(snareLowpass, masterGain)
  }
  const snare = own(
    new Tone.NoiseSynth({
      noise: { type: 'white' },
      envelope: { attack: 0.001, decay: 0.15, sustain: 0 },
    }).connect(snareFilter),
  )

  const hatHighpass = own(new Tone.Filter({ type: 'highpass', frequency: config.drums.hatHighpassHz }))
  const hatLowpass = own(new Tone.Filter({ type: 'lowpass', frequency: config.drums.hatLowpassHz }))
  const hatGain = own(new Tone.Gain(config.drums.hatGain))
  hatHighpass.chain(hatLowpass, hatGain, masterGain)
  const hat = own(
    new Tone.NoiseSynth({
      noise: { type: 'white' },
      envelope: { attack: 0.001, decay: 0.03, sustain: 0 },
    }).connect(hatHighpass),
  )

  // --- texture: quiet filtered noise, vinyl crackle / tape hiss ---
  const hissFilter = own(new Tone.Filter({ type: 'lowpass', frequency: config.texture.hissFilterHz }))
  const hissGain = own(new Tone.Gain(config.texture.hissVolume))
  hissFilter.chain(hissGain, masterGain)
  const hiss = own(new Tone.Noise('pink').connect(hissFilter))
  hiss.start()

  return { nodes, reverbs, keysFilter, keys, bass, melody, kick, snare, hat, hiss }
}

function createScheduler(Tone, config, graph, rnd) {
  const { keys, bass, melody, kick, snare, hat } = graph
  const quarterSec = Tone.Time('4n').toSeconds()
  const eighthSec = Tone.Time('8n').toSeconds()
  const sixteenthSec = Tone.Time('16n').toSeconds()

  function ht(t) {
    return t + (rnd() - 0.5) * 2 * SHARED.humanizeTimeSec
  }
  function hv(v) {
    return v * (1 + (rnd() - 0.5) * 2 * SHARED.humanizeVelocity)
  }

  function scheduleDrumsForBar(time, isFillBar) {
    const d = config.drums
    for (const beat of d.kickBeats) {
      kick.triggerAttackRelease('C1', '8n', ht(time + beat * quarterSec), hv(d.kickVelocity))
    }
    for (const beat of d.snareBeats) {
      snare.triggerAttackRelease('8n', ht(time + beat * quarterSec), hv(d.snareVelocity))
    }
    for (let step = 0; step < d.hatStepsPerBar; step++) {
      if (rnd() < d.hatSkipChance) continue
      hat.triggerAttackRelease('16n', ht(time + step * eighthSec), hv(d.hatVelocity))
    }
    if (rnd() < d.ghostSnareChance) {
      const ghostStep = 1 + Math.floor(rnd() * (d.hatStepsPerBar - 2))
      snare.triggerAttackRelease(
        '16n',
        ht(time + ghostStep * eighthSec + sixteenthSec),
        hv(d.ghostSnareVelocity),
      )
    }
    if (isFillBar) {
      const fillStart = time + 3 * quarterSec
      snare.triggerAttackRelease('16n', ht(fillStart), hv(d.snareVelocity * 0.6))
      snare.triggerAttackRelease('16n', ht(fillStart + sixteenthSec), hv(d.snareVelocity * 0.7))
      snare.triggerAttackRelease('16n', ht(fillStart + 2 * sixteenthSec), hv(d.snareVelocity * 0.85))
      kick.triggerAttackRelease('C1', '16n', ht(fillStart + 3 * sixteenthSec), hv(d.kickVelocity))
    }
  }

  function scheduleMelodyPhrase(time, chordTones) {
    const m = config.melody
    const pool = m.useChordTones
      ? [...chordTones.map((n) => n.replace(/\d/, (d) => String(Number(d) + 1))), ...m.scale]
      : [...m.scale]
    const noteCount = m.notesPerPhraseMin + Math.floor(rnd() * (m.notesPerPhraseMax - m.notesPerPhraseMin + 1))
    const slots = m.phraseSlots
    const chosen = new Set()
    while (chosen.size < Math.min(noteCount, slots)) {
      chosen.add(Math.floor(rnd() * slots))
    }
    for (const slot of chosen) {
      const note = pool[Math.floor(rnd() * pool.length)]
      const dur = rnd() < 0.5 ? '8n' : '4n'
      melody.triggerAttackRelease(note, dur, ht(time + slot * eighthSec), hv(m.velocity))
    }
  }

  // bass behaviors: 'sustained' (one held root/bar, from its own low roots
  // array — not derived from however the keys are voiced), 'walking'
  // (quarter-note line over the chord's own tones), 'follow-kick' (sub bass
  // on every kick hit, rooted on the chord's own lowest/root tone)
  function scheduleBassForBar(time, chordIndex, chordTones, isDrumBar) {
    const b = config.bass
    if (b.pattern === 'sustained') {
      const root = b.roots[chordIndex % b.roots.length]
      bass.triggerAttackRelease(root, '2n', ht(time), hv(b.velocity))
      return
    }
    if (b.pattern === 'walking') {
      // Normalize every chord tone to a single low bass octave (ignoring however
      // the keys happen to be voiced) so the walking line sits in a clean, even register.
      const lineNotes = chordTones.map((n) => `${n.match(/^[A-G][#b]?/)[0]}2`)
      for (let beat = 0; beat < 4; beat++) {
        if (beat > 0 && rnd() < b.restChance) continue
        const note = lineNotes[beat % lineNotes.length]
        const beatTime = beat === 2 && rnd() < 0.5 ? beat * quarterSec - eighthSec : beat * quarterSec
        bass.triggerAttackRelease(note, '8n', ht(time + beatTime), hv(b.velocity))
      }
      return
    }
    if (b.pattern === 'follow-kick') {
      const root = chordTones[0].replace(/\d/, String(b.octave))
      if (isDrumBar) {
        for (const beat of config.drums.kickBeats) {
          bass.triggerAttackRelease(root, '2n', ht(time + beat * quarterSec), hv(b.velocity))
        }
      } else {
        // no kick yet (the "4 bars of drone + sub bass only" intro) — pulse the root on beat 1
        bass.triggerAttackRelease(root, '1m', ht(time), hv(b.velocity * 0.8))
      }
    }
  }

  let barCounter = 0

  return transportTime => {
    const barInCycle = barCounter % config.arrangement.barsPerCycle
    const section = sectionForBar(config.arrangement, barInCycle)
    const chordIndex = Math.floor(barInCycle / config.chordBars) % config.chords.length
    const chordTones = config.chords[chordIndex]
    const isChordStartBar = barInCycle % config.chordBars === 0

    if (isChordStartBar) {
      keys.triggerAttackRelease(chordTones, config.chordNoteDuration, ht(transportTime), hv(config.keys.velocity))
    }

    if (section.bass) {
      scheduleBassForBar(transportTime, chordIndex, chordTones, section.drums)
    }

    if (section.drums) {
      const blockPosition = barInCycle % 8
      scheduleDrumsForBar(transportTime, blockPosition === config.drums.fillEveryBars - 1)
    }

    if (section.melody && barInCycle % config.melody.phraseBars === 0) {
      scheduleMelodyPhrase(transportTime, chordTones)
    }

    barCounter++
  }
}

export async function startLofiMusic(levelNumber) {
  const myGeneration = ++generation
  const config = MUSIC_LEVELS[levelNumber]
  if (!config) return

  await Tone.start()
  if (myGeneration !== generation) return // superseded while starting

  if (active) disposeInstance(active)

  const rnd = makePrng(Date.now() & 0xffffffff)
  const transport = Tone.getTransport()
  transport.bpm.value = config.bpm
  transport.swing = config.swing
  transport.swingSubdivision = config.swingSubdivision
  transport.timeSignature = 4

  const masterGain = new Tone.Gain(0).connect(getSoundGain())
  const graph = buildGraph(Tone, config, masterGain)
  // Tone.Reverb generates its impulse response asynchronously; wait for every
  // reverb in use this level (level 3 has a second, short one on the snare)
  // so the first sounds aren't missing their reverb tail. On mobile these are
  // the shared instances (see getSharedReverb) — already-ready after their
  // first level, so this resolves immediately from then on.
  await Promise.all(graph.reverbs.map((n) => n.ready))
  if (myGeneration !== generation) {
    masterGain.dispose()
    graph.nodes.forEach((n) => {
      try {
        n.dispose()
      } catch {
        // already disposed
      }
    })
    return
  }

  const onBar = createScheduler(Tone, config, graph, rnd)
  const scheduleId = transport.scheduleRepeat(onBar, '1m')
  transport.start()

  masterGain.gain.value = 0
  masterGain.gain.rampTo(config.masterVolume, SHARED.fadeInSeconds)

  active = {
    generation: myGeneration,
    level: levelNumber,
    masterGain,
    keysFilter: graph.keysFilter,
    hiss: graph.hiss,
    nodes: graph.nodes,
    scheduleId,
  }
}

function disposeInstance(instance) {
  Tone.getTransport().clear(instance.scheduleId)
  try {
    instance.hiss.stop()
  } catch {
    // already stopped
  }
  for (const node of instance.nodes) {
    try {
      node.dispose()
    } catch {
      // already disposed
    }
  }
  try {
    instance.masterGain.dispose()
  } catch {
    // already disposed
  }
}

export function stopLofiMusic() {
  generation++ // aborts any in-flight startLofiMusic() call
  if (!active) return
  const instance = active
  active = null

  const now = Tone.now()
  instance.masterGain.gain.cancelScheduledValues(now)
  instance.masterGain.gain.setValueAtTime(instance.masterGain.gain.value, now)
  instance.masterGain.gain.rampTo(0, SHARED.fadeOutSeconds)

  setTimeout(() => disposeInstance(instance), SHARED.fadeOutSeconds * 1000 + 100)
}

/** Live-tweak the master volume (e.g. from the /music dev page); does not persist. */
export function setLofiVolume(linearGain) {
  if (active) {
    MUSIC_LEVELS[active.level].masterVolume = linearGain
    active.masterGain.gain.rampTo(linearGain, 0.05)
  }
}

/** Live-tweak the keys'/drone's lowpass cutoff (e.g. from the /music dev page). */
export function setLofiFilterCutoff(hz) {
  if (active) {
    MUSIC_LEVELS[active.level].keys.filterHz = hz
    active.keysFilter.frequency.rampTo(hz, 0.05)
  }
}
