const asset = (name) => `/assets/${name}`

export const START_BG = asset('start-bg.webp')

/** The street scene shown for ~2s while driving to each sayes, before his level begins. */
export const DRIVE_SCENES = {
  1: asset('drive-1.webp'),
  2: asset('drive-2.webp'),
  3: asset('drive-3.webp'),
}

/** Final win screen, shown after beating level 3 — already has its own title drawn in. */
export const WIN_FINAL_BG = asset('win-final.webp')

/**
 * One entry per level. Adding a level later means adding one object here
 * (and in LEVEL_ORDER) — nothing else should need to change.
 */
export const LEVELS = {
  1: {
    level: 1,
    name: 'سيد',
    openingLine: 'أهلًا يا باشا! الركنة بعشرين جنيه بس.',
    images: {
      idle: asset('sayes1-idle.webp'),
      talk: asset('sayes1-talk.webp'),
      leave: asset('sayes1-leave.webp'),
      lose: asset('sayes1-lose.webp'),
    },
    accentColor: '#5a9e4a',
    music: 'level1',
    voice: {
      shape: 1, // triangle — bright, friendly
      basePitch: 1000,
      attack: 0.001,
      release: 0.035,
      shapeCurve: 1,
      msPerLetter: 30,
      randomness: 0.12,
    },
  },
  2: {
    level: 2,
    name: 'المعلم سيد',
    openingLine: 'ركنت يا باشا؟ هات العشرين جنيه.',
    images: {
      idle: asset('sayes2-idle.webp'),
      talk: asset('sayes2-talk.webp'),
      leave: asset('sayes2-leave.webp'),
      lose: asset('sayes2-lose.webp'),
    },
    accentColor: '#e0a438',
    music: 'level2',
    voice: {
      shape: 2, // sawtooth — reedy, a bit oriental
      basePitch: 560,
      attack: 0.001,
      release: 0.045,
      shapeCurve: 1,
      msPerLetter: 40,
      randomness: 0.1,
    },
  },
  3: {
    level: 3,
    name: 'الحاج سيد',
    openingLine: 'العشرين جنيه الأول، وبعدين نتكلم.',
    images: {
      idle: asset('sayes3-idle.webp'),
      talk: asset('sayes3-talk.webp'),
      leave: asset('sayes3-leave.webp'),
      lose: asset('sayes3-lose.webp'),
    },
    accentColor: '#c13b3b',
    music: 'level3',
    voice: {
      shape: 3, // tan — low and slightly gritty
      basePitch: 220,
      attack: 0.002,
      release: 0.06,
      shapeCurve: 1,
      msPerLetter: 55,
      randomness: 0.1,
    },
  },
}

export const LEVEL_ORDER = [1, 2, 3]

export function getCharacter(level) {
  return LEVELS[level] || LEVELS[1]
}

export function allSceneImages() {
  const urls = [START_BG, WIN_FINAL_BG, ...Object.values(DRIVE_SCENES)]
  for (const level of LEVEL_ORDER) {
    const c = LEVELS[level]
    urls.push(c.images.idle, c.images.talk, c.images.leave, c.images.lose)
  }
  return urls
}
