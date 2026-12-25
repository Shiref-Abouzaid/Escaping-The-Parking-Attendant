/**
 * Every tunable number for "اهرب من السايس" lives here. Nothing else in the
 * runner mode should hardcode a speed, size, color, timing or stage value —
 * change the game by editing this file.
 *
 * The canvas is a fixed, LOW internal resolution (classic pseudo-3D racer
 * trick): everything is drawn small and cheap, then Phaser's Scale.FIT +
 * pixelArt scale it up crisply to fill the phone frame.
 */
export const CANVAS_WIDTH = 240
export const CANVAS_HEIGHT = 427

export const RUNNER_CONFIG = {
  canvas: { width: CANVAS_WIDTH, height: CANVAS_HEIGHT },

  wallet: {
    start: 60,
    // No maximum: a knock reward can push it arbitrarily high. A penalty
    // never takes it below 0 (0 wallet = lose).
  },

  invincibilityMs: 1500,
  invincibilityBlinkMs: 120,

  /** Every "animated" rectangle cycles through its shade list at this rate. */
  animFrameMs: 120,

  knockedSpinMs: 450,
  knockedFlashMs: 90,
  /** How long a window-grab sayes visually stays stuck to the car before fading (the
   * penalty/popup/vibration/invincibility all fire immediately at the grab, not after this). */
  grabStickMs: 500,
  grabFadeMs: 150,
  vibrateMs: 60,

  /** Floating "+X جنيه" popup and coin-burst flourish shown on a knock. */
  knockEffect: {
    popupMs: 700,
    coinCount: 5,
    coinSizePx: 7,
    coinColor: 0xffd23b,
    coinSpreadPx: 46,
    coinRisePx: 54,
    coinDurationMs: 480,
  },

  /** Two-axis floating joystick: horizontal = lateral speed (steering),
   * vertical = throttle/brake (speed). Keyboard drives the same two axes. */
  joystick: {
    deadZoneX: 0.1, // fraction of maxRadiusPx before horizontal input registers at all
    deadZoneY: 0.15, // fraction of maxRadiusPx before vertical input registers at all
    maxRadiusPx: 42, // how far (CSS px) the knob can stray from the base before clamping
    baseRadiusPx: 56,
    knobRadiusPx: 24,
    visualOffsetPx: 56, // drawn this many px above the raw touch point, clear of the car
  },

  /** Horizontal axis: knob x sets the car's LATERAL SPEED directly
   * (maxSteerSpeed * stickX), ramped to that target within lateralResponseTime
   * seconds — no momentum, no drift: center the stick and it stops just as fast. */
  steering: {
    maxSteerSpeed: 1.4, // road units/sec of lateral speed at full stick deflection
    lateralResponseTime: 0.1, // seconds to reach the target lateral speed (both ways)
  },

  /** Vertical axis: push = accelerate, pull = brake, center = hold speed.
   * Stage roadSpeedMult still defines each stage's CRUISE reference speed,
   * used only to derive that stage's min/max speed band. */
  speed: {
    accelRate: 1800, // world-z units/sec^2 at full stick push
    brakeRate: 2600, // world-z units/sec^2 at full stick pull
    minSpeedFrac: 0.4, // of the stage's cruise speed — you can never fully stop
    maxSpeedMult: 1.6, // of the stage's cruise speed
    kmhScale: 0.027, // converts world-z units/sec into a displayed كم/س number
  },

  /**
   * The behind-the-car pseudo-3D road (OutRun / "javascript-racer" style
   * segment projection). World z grows with distance travelled; world x is
   * in normalized ROAD UNITS (-1 = left edge, +1 = right edge, beyond that
   * is sidewalk) and only converted to absolute world units (× roadWidth)
   * at projection time.
   */
  road3d: {
    horizonPct: 0.34, // horizon line, fraction of canvas height from the top
    fieldOfViewDeg: 100,
    cameraHeight: 1000,
    segmentLength: 200, // world-z length of one road segment
    rumbleLength: 3, // segments per rumble/sidewalk/dash color band
    roadWidth: 1400, // world half-width of the road, in absolute world units
    drawDistanceSegments: 160,
    laneCount: 3, // dashed dividers = laneCount - 1
    speed: 2200, // world-z units/sec travelled at a stage roadSpeedMult of 1
    curve: {
      segmentsPerCurve: 40, // length of each straight/curve stretch, in segments
      maxCurve: 2.4, // curve strength unit — small is a gentle bend
      // Applied directly to the car's x each frame (there's no steering
      // velocity left to push on). 0 by default: curves are visual only.
      pushStrength: 0,
    },
    colors: {
      sky: 0x241b35,
      sidewalkLight: 0x978f7d,
      sidewalkDark: 0x857c6b,
      roadLight: 0x3f3f48,
      roadDark: 0x38383f,
      rumbleLight: 0xe8e4d8,
      rumbleDark: 0xb6302a,
      laneLight: 0xe8e4d8,
    },
  },

  car3d: {
    widthUnits: 0.46, // car half-width, in the same -1..1 road units as its x
    lengthZ: 260, // world-z "slot" depth used for front/side collision checks
    screenWidthPx: 70,
    screenHeightPx: 96,
    screenBottomPct: 0.9, // car's fixed screen anchor, fraction of canvas height
    roadEdgeMargin: 0.1, // keeps the car body from fully leaving the road surface
    colorShades: [0x3a6fd8, 0x4a82f0, 0x6f9bf5, 0x2d58b0],
    frontZoneHeightFrac: 0.24, // % of the car's screen height, top edge
    sideZoneWidthFrac: 0.26, // % of the car's screen width, left/right edges
    frontZoneColor: 0x5ad65a,
    sideZoneColor: 0xd13c3c,
    // Only the center knockZoneWidth share of the car's front half-width
    // knocks a sayes out; contact outside that (the front corners), up to
    // the car's full half-width, is now a window grab too — sayes aim at
    // the window line on purpose, so standing still must not be safe.
    knockZoneWidth: 0.6,
    knockWobbleTime: 250, // ms the car shakes and steering is damped after a knock
    knockWobbleDamp: 0.35, // steering responsiveness multiplier during the wobble
    // A window grab only counts in the middle windowZoneLength share of the
    // car's side length (lengthZ) — not at the very front corner or the
    // trunk — so a sayes just clipping the front counts as a knock attempt,
    // not a grab, and one who's already past counts as a clean miss.
    windowZoneLength: 0.5,
    // Real car art (public/assets/*.png), drawn in place of the plain
    // rectangle; the rectangle remains as a fallback if a load fails.
    sprite: {
      straightKey: 'car-straight',
      leftKey: 'car-left',
      rightKey: 'car-right',
      straightUrl: '/assets/car-straight.png',
      leftUrl: '/assets/car-left.png',
      rightUrl: '/assets/car-right.png',
      frameThreshold: 0.2, // |stickX| to leave the straight frame
      frameHysteresis: 0.1, // extra margin required before switching back to straight (no flicker)
      shadow: {
        color: 0x000000,
        widthFrac: 0.78, // of the car's on-screen (hitbox) width
        heightFrac: 0.26,
        innerAlpha: 0.32,
        outerAlpha: 0.16,
      },
    },
  },

  sayes3d: {
    worldWidth: 320, // billboard world size (same absolute units as road3d.roadWidth)
    worldHeight: 640,
    maxScale: 2.6, // clamps projected size so a very close sayes doesn't blow up
    spawnZ: 9000, // world-z distance ahead of the camera at spawn (~4s approach at stage 1 speed)
    sidewalkX: 1.2, // spawn lateral position on the sidewalk, in road units
    grabReach: 0.00, // road units beyond the car's half-width that still counts as a grab — basically touching
    // Beyond grabReach, a sayes who passes within this much more and never
    // makes contact triggers a "قربت!" near-miss popup (no money change).
    nearMissDistance: 0.12,
    poolSize: 14,
    // A sayes aims at the car's WINDOW line on the side he's coming from
    // (car.x -/+ (carHalfWidth + windowOffset)), not the car's center.
    // Kept just under grabReach's outer edge: if he actually reaches this
    // spot (the car never moved away), that's real contact — a grab — not
    // just a near miss.
    windowOffset: 0.015,
    // haggSayed only: world-z remaining at which he recomputes his target
    // once more, shortly before arrival (his "late re-aim").
    lateReaimThresholdZ: 2500,
  },

  /** One entry per sayes type; colors are shade lists for the anim-frame cycle. */
  sayesTypes: {
    sayed: {
      name: 'سيد',
      colorShades: [0xe8d23b, 0xf2df6e, 0xcfae18, 0xfff1a0],
      lateralSpeed: 0.55,
      knockReward: 5,
      grabPenalty: 10,
      grabPopupText: 'هات العشرة جنيه!',
      // Real running-cycle GIFs (public/assets/*.gif), drawn in place of the
      // plain rectangle; falls back to the rectangle if any fails to load.
      sprite: {
        straightKey: 'sayes1-straight',
        leftKey: 'sayes1-left',
        rightKey: 'sayes1-right',
        straightUrl: '/assets/sayes-1-straight.gif',
        leftUrl: '/assets/sayes-1-left.gif',
        rightUrl: '/assets/sayes-1-right.gif',
        directionThreshold: 0.05, // |vx| (road units/sec) to leave the straight frame
        directionHysteresis: 0.02,
      },
    },
    moallemSayed: {
      name: 'المعلم سيد',
      colorShades: [0xe8822b, 0xf2a35e, 0xc46a17, 0xffc98a],
      lateralSpeed: 0.8,
      knockReward: 8,
      grabPenalty: 15,
      grabPopupText: 'هات الخمستاشر جنيه!',
    },
    haggSayed: {
      name: 'الحاج سيد',
      colorShades: [0x8a2be2, 0xa863ec, 0x6f18c4, 0xd2a8f7],
      lateralSpeed: 1.05,
      knockReward: 12,
      grabPenalty: 20,
      grabPopupText: 'هات العشرين جنيه!',
      lateReaim: true, // prediction, then one more re-aim shortly before arrival
    },
  },

  /** Distance-based stages, played in order (`distance` is in road3d world-z
   * units — a fixed finish line, not a timer, so driving faster ends it
   * sooner). Spawn cadences are distance-based too, for the same reason. */
  stages: [
    {
      key: 'street1',
      name: 'شارع سيد',
      bannerText: 'شارع سيد',
      distance: 132000,
      sayesType: 'sayed',
      aimMode: 'lastKnown', // steps toward where the car WAS when he spawned
      spawnIntervalDist: 3960,
      roadSpeedMult: 1, // defines this stage's cruise speed, for the min/max speed band
      doubleSpawnChance: 0,
      waitChance: 0,
      waitMsRange: [0, 0],
      trafficIntervalDist: 7040, // a few traffic cars
      microbusIntervalDist: 0, // microbus starts at stage 2
    },
    {
      key: 'street2',
      name: 'شارع المعلم سيد',
      bannerText: 'شارع المعلم سيد',
      distance: 171600,
      sayesType: 'moallemSayed',
      aimMode: 'lead', // aims at the car's predicted position
      spawnIntervalDist: 3146,
      roadSpeedMult: 1.3,
      doubleSpawnChance: 0.3, // pincers: "sometimes" — one from each side, each aiming at a different window
      waitChance: 0,
      waitMsRange: [0, 0],
      trafficIntervalDist: 5720, // more traffic
      microbusIntervalDist: 25740,
    },
    {
      key: 'street3',
      name: 'شارع الحاج سيد',
      bannerText: 'شارع الحاج سيد',
      distance: 211200,
      sayesType: 'haggSayed',
      aimMode: 'lead',
      spawnIntervalDist: 2816,
      roadSpeedMult: 1.6,
      doubleSpawnChance: 0.55, // pincers: "often"
      waitChance: 0.4, // sometimes waits at the curb, then dashes
      waitMsRange: [300, 800], // at most 0.8s at the curb
      trafficIntervalDist: 4576, // most traffic
      microbusIntervalDist: 22880,
    },
  ],

  /** Road-surface hazards: stage 1 only, for now. */
  hazards: {
    activeStages: [0],
    spawnRatio: 3, // roughly 1 hazard per N sayes spawns, on the active stage's own clock
    poolSize: 6,
    screenShakeMs: 220,
    screenShakeIntensity: 0.008,
    pothole: {
      worldWidth: 320, // flat on the road surface: wide, short
      worldHeight: 70,
      color: 0x16130f,
      depthZ: 220,
      penalty: 5,
      popupText: 'تصليح كاوتش -5',
      bounceMs: 300,
    },
    teaCart: {
      intrusion: 0.34, // road units the cart pokes in from the edge, narrowing the road
      bodyWorldWidth: 300,
      bodyWorldHeight: 230,
      steamWorldWidth: 90,
      steamWorldHeight: 90,
      bodyColor: 0x5b3a21,
      steamShades: [0xe8e4d8, 0xc9c3b2],
      depthZ: 260,
      penalty: 10,
      popupText: 'خبطت عربية الشاي! -10',
      bounceMs: 300,
      invincibilityMs: 1500,
    },
  },

  /** Innocent road users: never a reward, only a penalty on contact — the
   * player must get around them, not through them. */
  traffic: {
    // Fixed lane centers, in the same -1..1 road units as the car/sayes.
    // Also used by hazards/microbus spawn fairness to find a free lane.
    lanes: [-0.6, 0, 0.6],
    halfWidthUnits: 0.4, // collision half-width, road units (like car3d.widthUnits)
    worldWidth: 150, // visual size only — collision uses halfWidthUnits above
    worldHeight: 220,
    poolSize: 6,
    spawnZ: 9500,
    depthZ: 240,
    speedMult: 0.45, // fraction of the player's currentSpeed — always slower, so you catch up
    // Gray / white / brown / teal only: never blue (player), yellow/orange/purple (sayes), or red (danger zones).
    colorSets: [
      [0x9a9a9a, 0xb3b3b3, 0x7d7d7d, 0xc7c7c7],
      [0xeeeae0, 0xf8f5ee, 0xd6d0c0, 0xffffff],
      [0x6b4a2f, 0x82603f, 0x55391f, 0x97744f],
      [0x2f8a7a, 0x3fa690, 0x256a5d, 0x58c2ac],
    ],
    penalty: 15,
    popupText: 'خبطت عربية! -15',
    honkText: 'بيييب!',
    bounceMs: 300,
    invincibilityMs: 1500,
    laneChangeChancePerSec: 0.1, // while driving, chance per second of an unsignaled lane change
    wobbleMs: 400, // fairness warning before the car actually moves lanes
    laneChangeSpeed: 1.2, // road units/sec while crossing into the new lane
  },

  microbus: {
    halfWidthUnits: 0.55,
    worldWidth: 220,
    worldHeight: 260,
    poolSize: 2,
    spawnZ: 9500,
    depthZ: 280,
    speedMult: 0.4,
    bodyColor: 0xefeade,
    windowColor: 0x2a2730,
    brakeLightOnColor: 0xff4433,
    brakeLightOffColor: 0x7a2420,
    penalty: 20,
    popupText: 'خبطت الميكروباص! -20',
    bounceMs: 300,
    invincibilityMs: 1500,
    stopDelayRange: [1500, 5000], // ms of normal driving before it decides to stop
    brakeFlashMs: 500, // fairness warning before it actually halts
    doorOpenDelayMs: 200, // brief beat between stopping and the door opening
    stopDurationMs: 3000, // max time stopped, even if passengers haven't all cleared
    passengerCountRange: [1, 3],
  },

  /** Pedestrians the microbus drops off — innocent, never a sayes color. */
  passenger: {
    halfWidthUnits: 0.1,
    worldWidth: 55,
    worldHeight: 100,
    color: 0x36e0e0, // cyan — reserved for innocents, never used by a sayes or hazard
    poolSize: 6,
    depthZ: 220,
    walkSpeed: 0.26, // road units/sec, steady and readable
    dodgeSpeedMult: 2.4, // faster retreat after being hit
    penalty: 10,
    popupText: 'حاسب يا أسطى! -10',
  },

  stageBannerMs: 1600,
  catchPopupMs: 1500,

  bestScoreKey: 'sayes_runner_best',
}
