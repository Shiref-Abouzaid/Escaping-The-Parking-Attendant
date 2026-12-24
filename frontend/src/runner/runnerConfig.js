/**
 * Every tunable number for "اهرب من السايس" lives here. Nothing else in the
 * runner mode should hardcode a speed, size, color, timing or stage value —
 * change the game by editing this file.
 *
 * Canvas is a fixed 9:16 logical size; Phaser's Scale.FIT handles scaling it
 * to whatever the phone frame actually measures.
 */
export const CANVAS_WIDTH = 450
export const CANVAS_HEIGHT = 800

export const RUNNER_CONFIG = {
  canvas: { width: CANVAS_WIDTH, height: CANVAS_HEIGHT },

  wallet: {
    start: 60,
    penalty: 20,
  },

  invincibilityMs: 1500,
  invincibilityBlinkMs: 120,

  /** Every "animated" rectangle cycles through its shade list at this rate. */
  animFrameMs: 120,

  knockedSpinMs: 450,
  knockedFlashMs: 90,
  caughtFadeMs: 150,

  road: {
    widthPct: 0.6, // % of canvas width, centered
    color: 0x3a3a42,
    sidewalkColor: 0x8a8578,
    dashColor: 0xe8e4d8,
    dashWidth: 8,
    dashHeight: 34,
    dashGapHeight: 30,
    laneCount: 2, // dashed lines dividing the road into lanes (lines = laneCount - 1)
    baseScrollSpeed: 260, // px/sec at stage roadSpeedMult = 1
  },

  car: {
    y: 0.78, // car vertical center, fraction of canvas height
    width: 76,
    height: 108,
    steerAccel: 1600, // px/sec^2 while a direction is held
    friction: 2200, // px/sec^2 decel when nothing is held
    maxSteerSpeed: 430, // px/sec
    roadMarginPx: 6, // keeps the car fully on the road, not just its center
    colorShades: [0x3a6fd8, 0x4a82f0, 0x6f9bf5, 0x2d58b0],
    frontZoneHeightPct: 0.24, // % of car height, top edge
    sideZoneWidthPct: 0.24, // % of car width, left/right edges
    frontZoneColor: 0x5ad65a,
    sideZoneColor: 0xd13c3c,
  },

  sayes: {
    width: 36,
    height: 56,
    spawnYPct: 0.1, // fraction of canvas height, near the top (ahead of the car)
    sidewalkMarginPx: 18, // how far into the sidewalk a sayes spawns from the road edge
    poolSize: 12,
  },

  /** One entry per sayes type; colors are shade lists for the anim-frame cycle. */
  sayesTypes: {
    sayed: {
      name: 'سيد',
      colorShades: [0xe8d23b, 0xf2df6e, 0xcfae18, 0xfff1a0],
      speed: 170, // px/sec
    },
    moallemSayed: {
      name: 'المعلم سيد',
      colorShades: [0xe8822b, 0xf2a35e, 0xc46a17, 0xffc98a],
      speed: 240,
    },
    haggSayed: {
      name: 'الحاج سيد',
      colorShades: [0x8a2be2, 0xa863ec, 0x6f18c4, 0xd2a8f7],
      speed: 320,
    },
  },

  /** Time-based stages, played in order. `durationMs` excludes the intro banner. */
  stages: [
    {
      key: 'street1',
      name: 'شارع سيد',
      bannerText: 'شارع سيد',
      durationMs: 60000,
      sayesType: 'sayed',
      aimMode: 'lastKnown', // runs toward where the car WAS when he spawned
      spawnIntervalMs: 1800,
      roadSpeedMult: 1,
      doubleSpawnChance: 0,
    },
    {
      key: 'street2',
      name: 'شارع المعلم سيد',
      bannerText: 'شارع المعلم سيد',
      durationMs: 60000,
      sayesType: 'moallemSayed',
      aimMode: 'lead', // aims at the car's predicted position
      spawnIntervalMs: 1400,
      roadSpeedMult: 1.3,
      doubleSpawnChance: 0.15,
    },
    {
      key: 'street3',
      name: 'شارع الحاج سيد',
      bannerText: 'شارع الحاج سيد',
      durationMs: 60000,
      sayesType: 'haggSayed',
      aimMode: 'lead',
      spawnIntervalMs: 1100,
      roadSpeedMult: 1.6,
      doubleSpawnChance: 0.35,
    },
  ],

  stageBannerMs: 1600,
  catchPopupMs: 1500,

  bestScoreKey: 'sayes_runner_best',
}
