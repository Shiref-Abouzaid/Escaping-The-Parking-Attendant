import Phaser from 'phaser'
import { RUNNER_CONFIG, CANVAS_WIDTH, CANVAS_HEIGHT } from '../runnerConfig.js'
import { EventBus } from '../EventBus.js'
import { buildSegments, drawSegment, colorPalette } from '../road3d.js'
import { decodeGif } from '../gifDecoder.js'

const DEBUG = new URLSearchParams(window.location.search).get('debug') === '1'

export class RunnerScene extends Phaser.Scene {
  constructor() {
    super('Runner')
  }

  preload() {
    const sprite = RUNNER_CONFIG.car3d.sprite
    this.spriteLoadFailed = { straight: false, left: false, right: false }
    this.load.on('loaderror', (file) => {
      if (file.key === sprite.straightKey) this.spriteLoadFailed.straight = true
      else if (file.key === sprite.leftKey) this.spriteLoadFailed.left = true
      else if (file.key === sprite.rightKey) this.spriteLoadFailed.right = true
    })
    this.load.image(sprite.straightKey, sprite.straightUrl)
    this.load.image(sprite.leftKey, sprite.leftUrl)
    this.load.image(sprite.rightKey, sprite.rightUrl)
  }

  create() {
    const cfg = RUNNER_CONFIG
    this.cfg = cfg
    this.segments = buildSegments(cfg.road3d)
    this.palette = colorPalette(cfg.road3d.colors)

    const fovRad = ((cfg.road3d.fieldOfViewDeg / 2) * Math.PI) / 180
    this.cameraDepth = 1 / Math.tan(fovRad)
    this.horizonShift = CANVAS_HEIGHT * cfg.road3d.horizonPct - CANVAS_HEIGHT / 2

    this.position = 0
    this.currentSpeed = cfg.road3d.speed
    this.wallet = cfg.wallet.start
    this.knocked = 0
    this.stageIndex = 0
    this.stageDistance = 0
    this.totalElapsedMs = 0
    this.spawnTimer = 880
    this.hazardSpawnTimer = 4400
    this.trafficSpawnTimer = 3300
    this.microbusSpawnTimer = 8800
    this.carX = 0
    this.carVX = 0
    this.pointerStickX = 0
    this.pointerStickY = 0
    this.invincibleUntil = 0
    this.wobbleUntil = 0
    this.gameOver = false
    this.animClock = 0
    this.animIndex = 0
    this.hudEmitClock = 0

    this.roadGraphics = this.add.graphics().setDepth(0)
    this.buildCar()
    this.buildSayesGifTextures()
    this.buildPool()
    this.buildHazardPool()
    this.buildTrafficPool()
    this.buildMicrobusPool()
    this.buildPassengerPool()
    this.setupInput()
    this.setupEventBusListeners()

    if (DEBUG) {
      // Anchored bottom-left but origin (0,1): a growing list of per-sayes
      // lines (state/target/current x/speed) extends UPWARD from this fixed
      // baseline, instead of running off the bottom of the canvas.
      this.debugText = this.add
        .text(4, CANVAS_HEIGHT - 4, '', {
          fontSize: '9px',
          color: '#ffffff',
          backgroundColor: 'rgba(0,0,0,0.5)',
          padding: { x: 2, y: 1 },
        })
        .setOrigin(0, 1)
        .setDepth(2000)
      // Dev-only hook so a test can jump `position` far ahead to simulate a
      // long run without actually waiting for it (see the road-wrap bug fix
      // in renderRoad()).
      window.__runnerScene = this
    }

    this.startStage(0)
    this.emitHud()

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, this.handleShutdown, this)
  }

  buildCar() {
    const cfg = this.cfg.car3d
    const sprite = cfg.sprite
    this.carScreenX = CANVAS_WIDTH / 2
    this.carScreenY = CANVAS_HEIGHT * cfg.screenBottomPct
    this.carGroundY = this.carScreenY + cfg.screenHeightPx / 2 // bottom edge of the hitbox — the sprite stands here

    const frontH = cfg.screenHeightPx * cfg.frontZoneHeightFrac
    const sideW = cfg.screenWidthPx * cfg.sideZoneWidthFrac
    this.carFrontZoneScreenY = this.carScreenY - cfg.screenHeightPx / 2 + frontH / 2
    this.carFrontZoneH = frontH
    this.carSideZoneW = sideW
    this.carSideZoneH = cfg.screenHeightPx - frontH
    this.carSideZoneScreenY = this.carScreenY + frontH / 2

    // Soft shadow on the ground line, below the car — two concentric
    // semi-transparent ellipses stand in for a blurred falloff.
    const shadowCfg = sprite.shadow
    const shadowW = cfg.screenWidthPx * shadowCfg.widthFrac
    const shadowH = cfg.screenWidthPx * shadowCfg.heightFrac
    this.add
      .ellipse(this.carScreenX, this.carGroundY, shadowW * 1.3, shadowH * 1.3, shadowCfg.color, shadowCfg.outerAlpha)
      .setDepth(398)
    this.add.ellipse(this.carScreenX, this.carGroundY, shadowW, shadowH, shadowCfg.color, shadowCfg.innerAlpha).setDepth(399)

    // Fallback rectangle — used instead of the sprite if any frame failed to load.
    this.useSprite = !this.spriteLoadFailed.straight && !this.spriteLoadFailed.left && !this.spriteLoadFailed.right
    this.carBody = this.add
      .rectangle(this.carScreenX, this.carScreenY, cfg.screenWidthPx, cfg.screenHeightPx, cfg.colorShades[0])
      .setDepth(400)
      .setVisible(!this.useSprite)

    // Real car art, bottom-anchored on the ground line, scaled to the
    // hitbox's on-screen width while keeping the source image's own aspect ratio.
    this.carFrame = 'straight'
    this.carSprite = this.add.image(this.carScreenX, this.carGroundY, sprite.straightKey).setOrigin(0.5, 1).setDepth(400)
    if (this.useSprite) {
      const scale = cfg.screenWidthPx / this.textures.get(sprite.straightKey).getSourceImage().width
      this.carSprite.setScale(scale)
    } else {
      this.carSprite.setVisible(false)
    }

    // Front/window zones: invisible in normal play, outline-only in ?debug=1
    // (so they can be compared against the sprite's own window/bumper).
    this.frontZoneRect = this.add
      .rectangle(this.carScreenX, this.carFrontZoneScreenY, cfg.screenWidthPx, frontH, cfg.frontZoneColor, 0)
      .setDepth(401)
    this.leftZoneRect = this.add
      .rectangle(this.carScreenX - cfg.screenWidthPx / 2 + sideW / 2, this.carSideZoneScreenY, sideW, this.carSideZoneH, cfg.sideZoneColor, 0)
      .setDepth(401)
    this.rightZoneRect = this.add
      .rectangle(this.carScreenX + cfg.screenWidthPx / 2 - sideW / 2, this.carSideZoneScreenY, sideW, this.carSideZoneH, cfg.sideZoneColor, 0)
      .setDepth(401)

    if (DEBUG) {
      this.frontZoneRect.setStrokeStyle(1, cfg.frontZoneColor, 1)
      this.leftZoneRect.setStrokeStyle(1, cfg.sideZoneColor, 1)
      this.rightZoneRect.setStrokeStyle(1, cfg.sideZoneColor, 1)
      if (!this.useSprite) this.carBody.setStrokeStyle(1, 0xffffff, 0.9)
    }
  }

  /** Phaser can't decode animated GIFs itself, and the obvious trick — a
   * hidden <img> the browser animates natively, copied onto a CanvasTexture
   * each tick — turned out to silently freeze on frame 1 once a Phaser WebGL
   * canvas is also active on the page. So each GIF is decoded ourselves
   * (gifDecoder.js) into plain RGBA frames with their own delay, and played
   * back on our own clock in updateSayesGifAnim. Any sayesType without a
   * `sprite` config (or whose GIFs fail to fetch/decode) keeps its rectangle. */
  buildSayesGifTextures() {
    this.gifSprites = {} // typeKey -> { straight/left/right: { texture, frames, frameIndex, frameElapsedMs, loaded, failed } }
    this.gifSpritesReady = {} // typeKey -> bool, true once all 3 of its frames resolved (loaded or failed) and none failed

    for (const [typeKey, typeDef] of Object.entries(this.cfg.sayesTypes)) {
      const spriteCfg = typeDef.sprite
      if (!spriteCfg) continue
      const dirs = ['straight', 'left', 'right']
      const entries = {}
      let pending = dirs.length
      const checkDone = () => {
        pending -= 1
        if (pending > 0) return
        this.gifSpritesReady[typeKey] = dirs.every((d) => entries[d].loaded && !entries[d].failed)
      }
      for (const dir of dirs) {
        const key = spriteCfg[`${dir}Key`]
        const entry = { texture: null, frames: null, frameIndex: 0, frameElapsedMs: 0, loaded: false, failed: false }
        entries[dir] = entry
        fetch(spriteCfg[`${dir}Url`])
          .then((res) => {
            if (!res.ok) throw new Error(`fetch failed: ${res.status}`)
            return res.arrayBuffer()
          })
          .then((buf) => {
            const decoded = decodeGif(buf)
            entry.texture = this.textures.createCanvas(key, decoded.width, decoded.height)
            entry.frames = decoded.frames.map((f) => ({
              imageData: new ImageData(f.data, decoded.width, decoded.height),
              delayMs: f.delayMs,
            }))
            entry.loaded = true
            entry.texture.context.putImageData(entry.frames[0].imageData, 0, 0)
            entry.texture.refresh()
            checkDone()
          })
          .catch(() => {
            entry.failed = true
            checkDone()
          })
      }
      this.gifSprites[typeKey] = entries
      this.gifSpritesReady[typeKey] = false
    }
  }

  buildPool() {
    const cfg = this.cfg.sayes3d
    this.sayesPool = []
    for (let i = 0; i < cfg.poolSize; i++) {
      const rect = this.add.rectangle(-999, -999, cfg.worldWidth, cfg.worldHeight, 0xffffff)
      rect.setVisible(false)
      rect.setDepth(1)
      if (DEBUG) rect.setStrokeStyle(1, 0xffffff, 0.9)
      // Shown instead of `rect` for a type with a ready GIF sprite (see
      // buildSayesGifTextures); texture is set for real once a type is chosen.
      const spriteImg = this.add.image(-999, -999, '__DEFAULT').setVisible(false).setDepth(1)
      this.sayesPool.push({
        rect,
        spriteImg,
        spriteFrame: 'straight',
        point: { world: { x: 0, y: 0, z: 0 }, camera: {}, screen: {} },
        active: false,
        state: 'idle', // 'idle' | 'waiting' | 'running' | 'knocked' | 'grabbed'
        type: null,
        x: 0,
        targetX: 0,
        worldZ: 0,
        vx: 0,
        waitUntil: 0,
        lastSide: null,
        reaimed: false,
      })
    }
  }

  buildHazardPool() {
    const cfg = this.cfg.hazards
    this.hazardPool = []
    for (let i = 0; i < cfg.poolSize; i++) {
      const rectBody = this.add.rectangle(-999, -999, 10, 10, 0xffffff).setDepth(1).setVisible(false)
      const rectSteam = this.add.rectangle(-999, -999, 10, 10, 0xffffff).setDepth(2).setVisible(false)
      if (DEBUG) {
        rectBody.setStrokeStyle(1, 0xffffff, 0.9)
        rectSteam.setStrokeStyle(1, 0xffffff, 0.9)
      }
      this.hazardPool.push({
        kind: null, // 'pothole' | 'teaCart'
        active: false,
        state: 'idle', // 'idle' | 'running' | 'resolved'
        x: 0,
        side: null, // teaCart only
        worldZ: 0,
        point: { world: { x: 0, y: 0, z: 0 }, camera: {}, screen: {} },
        rectBody,
        rectSteam,
      })
    }
  }

  buildTrafficPool() {
    const cfg = this.cfg.traffic
    this.trafficPool = []
    for (let i = 0; i < cfg.poolSize; i++) {
      const rect = this.add.rectangle(-999, -999, cfg.worldWidth, cfg.worldHeight, 0xffffff).setDepth(1).setVisible(false)
      if (DEBUG) rect.setStrokeStyle(1, 0xffffff, 0.9)
      this.trafficPool.push({
        rect,
        point: { world: { x: 0, y: 0, z: 0 }, camera: {}, screen: {} },
        active: false,
        state: 'idle', // 'idle' | 'driving' | 'wobbling' | 'changingLane'
        x: 0,
        laneIndex: 0,
        targetLaneIndex: 0,
        worldZ: 0,
        colorSet: 0,
        wobbleUntil: 0,
        hit: false,
      })
    }
  }

  buildMicrobusPool() {
    const cfg = this.cfg.microbus
    this.microbusPool = []
    for (let i = 0; i < cfg.poolSize; i++) {
      const rectBody = this.add.rectangle(-999, -999, cfg.worldWidth, cfg.worldHeight, cfg.bodyColor).setDepth(1).setVisible(false)
      const rectWindow = this.add.rectangle(-999, -999, 10, 10, cfg.windowColor).setDepth(2).setVisible(false)
      const rectBrake = this.add.rectangle(-999, -999, 10, 10, cfg.brakeLightOffColor).setDepth(2).setVisible(false)
      if (DEBUG) rectBody.setStrokeStyle(1, 0xffffff, 0.9)
      this.microbusPool.push({
        rectBody,
        rectWindow,
        rectBrake,
        point: { world: { x: 0, y: 0, z: 0 }, camera: {}, screen: {} },
        active: false,
        state: 'idle', // 'idle' | 'driving' | 'braking' | 'stopped' | 'unloading' | 'resuming'
        x: 0,
        laneIndex: 0,
        worldZ: 0,
        doorSide: 'left',
        elapsedMs: 0,
        stopDelayMs: 0,
        brakeUntil: 0,
        stoppedAt: 0,
        stoppedUntil: 0,
        passengersToSpawn: 0,
        passengerSpawnTimer: 0,
        spawnedPassengers: [],
        hit: false,
      })
    }
  }

  buildPassengerPool() {
    const cfg = this.cfg.passenger
    this.passengerPool = []
    for (let i = 0; i < cfg.poolSize; i++) {
      const rect = this.add.rectangle(-999, -999, cfg.worldWidth, cfg.worldHeight, cfg.color).setDepth(1).setVisible(false)
      if (DEBUG) rect.setStrokeStyle(1, 0xffffff, 0.9)
      this.passengerPool.push({
        rect,
        point: { world: { x: 0, y: 0, z: 0 }, camera: {}, screen: {} },
        active: false,
        state: 'idle', // 'idle' | 'walking' | 'dodging'
        x: 0,
        targetX: 0,
        vx: 0,
        worldZ: 0,
        hit: false,
      })
    }
  }

  setupInput() {
    this.keys = this.input.keyboard.addKeys('LEFT,RIGHT,A,D,UP,DOWN,W,S')
  }

  setupEventBusListeners() {
    // The floating joystick reports its knob offset as normalized stickX/stickY
    // (-1..1 each), already dead-zoned and clamped on the React side.
    this.onJoystickMove = ({ x, y }) => {
      this.pointerStickX = x
      this.pointerStickY = y
    }
    this.onJoystickEnd = () => {
      this.pointerStickX = 0
      this.pointerStickY = 0
    }
    EventBus.on('joystick-move', this.onJoystickMove)
    EventBus.on('joystick-end', this.onJoystickEnd)
  }

  handleShutdown() {
    EventBus.off('joystick-move', this.onJoystickMove)
    EventBus.off('joystick-end', this.onJoystickEnd)
  }

  startStage(index) {
    this.stageIndex = index
    this.stageDistance = 0
    this.spawnTimer = 880
    if (index === 0) this.hazardSpawnTimer = 4400
    const stage = this.cfg.stages[index]
    // Reset to this stage's cruise speed; the player steers it from there.
    this.currentSpeed = this.cfg.road3d.speed * stage.roadSpeedMult
    EventBus.emit('stage-banner', stage.bannerText)
    this.emitHud()
  }

  emitHud() {
    const stages = this.cfg.stages
    const totalDistance = stages.reduce((sum, s) => sum + s.distance, 0)
    const completedDistance = stages.slice(0, this.stageIndex).reduce((sum, s) => sum + s.distance, 0)
    const progress = Math.min(1, (completedDistance + this.stageDistance) / totalDistance)
    EventBus.emit('hud', {
      wallet: this.wallet,
      knocked: this.knocked,
      stageIndex: this.stageIndex,
      stageName: stages[this.stageIndex].name,
      progress,
      kmh: Math.round(this.currentSpeed * this.cfg.speed.kmhScale),
    })
  }

  /** Standard pseudo-3D projection (Jake Gordon's "javascript-racer" formula). */
  project(p, camX, camY, camZ) {
    const dz = (p.world.z || 0) - camZ
    const safeDz = dz <= 0.001 ? 0.001 : dz
    p.camera.x = (p.world.x || 0) - camX
    p.camera.y = (p.world.y || 0) - camY
    p.camera.z = dz
    const scale = this.cameraDepth / safeDz
    p.screen.scale = scale
    p.screen.x = CANVAS_WIDTH / 2 + (scale * p.camera.x * CANVAS_WIDTH) / 2
    p.screen.y = CANVAS_HEIGHT / 2 - (scale * p.camera.y * CANVAS_HEIGHT) / 2 + this.horizonShift
    p.screen.w = (scale * this.cfg.road3d.roadWidth * CANVAS_WIDTH) / 2
    return p
  }

  renderRoad() {
    const cfg = this.cfg.road3d
    const g = this.roadGraphics
    g.clear()
    g.fillStyle(cfg.colors.sky, 1)
    g.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT)

    const segLen = cfg.segmentLength
    const totalSeg = this.segments.length
    const trackLength = totalSeg * segLen
    // `this.position` grows forever (sayes/hazards rely on that — see
    // updateSayes/updateHazards), but segment world-z values only ever span
    // one lap's worth. Wrap it into that range HERE, for rendering only, so
    // camZ stays small no matter how many laps have gone by. Using the raw
    // (ever-growing) position with just a single trackLength subtracted on
    // "looped" segments was the road-disappears bug: after enough laps dz
    // for every segment went deeply negative, so every segment got culled
    // and nothing drew at all.
    const renderPos = ((this.position % trackLength) + trackLength) % trackLength
    const baseIndex = Math.floor(renderPos / segLen) % totalSeg
    const basePercent = (renderPos % segLen) / segLen
    const camX = this.carX * cfg.roadWidth
    const camY = cfg.cameraHeight

    let x = 0
    let dx = -(this.segments[baseIndex].curve * basePercent)
    let maxY = CANVAS_HEIGHT

    for (let n = 0; n < cfg.drawDistanceSegments; n++) {
      const idx = (baseIndex + n) % totalSeg
      if (DEBUG && (idx < 0 || idx >= totalSeg)) {
        console.error('[RunnerScene] segment index out of range', { idx, totalSeg, position: this.position })
        continue
      }
      const segment = this.segments[idx]
      const looped = idx < baseIndex
      const camZ = renderPos - (looped ? trackLength : 0)

      this.project(segment.p1, camX - x, camY, camZ)
      this.project(segment.p2, camX - x - dx, camY, camZ)
      segment.curveOffset = x

      x += dx
      dx += segment.curve

      if (
        segment.p1.camera.z <= this.cameraDepth ||
        segment.p2.screen.y >= segment.p1.screen.y ||
        segment.p2.screen.y >= maxY
      ) {
        continue
      }

      drawSegment(g, CANVAS_WIDTH, cfg.laneCount, segment.p1, segment.p2, this.palette[segment.colorSet])
      maxY = segment.p1.screen.y
    }
  }

  acquireSayes() {
    return this.sayesPool.find((s) => !s.active) || null
  }

  releaseSayes(slot) {
    slot.active = false
    slot.state = 'idle'
    slot.rect.setVisible(false)
    slot.rect.setAlpha(1)
    slot.rect.setAngle(0)
    slot.spriteImg.setVisible(false)
    slot.spriteImg.setAlpha(1)
    slot.spriteImg.setAngle(0)
  }

  /** A sayes aims at the car's WINDOW line on the side he's coming from —
   * car.x -/+ (carHalfWidth + windowOffset) — not the car's center, so
   * standing still puts you right in his path instead of safely in front. */
  computeWindowTargetX(slot) {
    const stage = this.cfg.stages[this.stageIndex]
    const side = slot.x < 0 ? -1 : 1
    const windowDelta = this.cfg.car3d.widthUnits + this.cfg.sayes3d.windowOffset
    let carRef = this.carX
    if (stage.aimMode === 'lead') {
      const relZ = slot.worldZ - this.position
      const travelTime = relZ / this.currentSpeed
      carRef = this.carX + this.carVX * travelTime
    }
    return Phaser.Math.Clamp(carRef + side * windowDelta, -1.3, 1.3)
  }

  /** Picks the window-line target, then paces the lateral step so he's still
   * visibly closing the gap for the whole approach (capped at the stage's
   * max speed) instead of snapping there in the first second and standing
   * frozen for the rest of it. */
  aimSayes(slot) {
    const typeDef = this.cfg.sayesTypes[this.cfg.stages[this.stageIndex].sayesType]
    const targetX = this.computeWindowTargetX(slot)
    slot.targetX = targetX
    const relZ = slot.worldZ - this.position
    const travelTime = Math.max(0.05, relZ / this.currentSpeed)
    const distance = targetX - slot.x
    const pacedSpeed = Math.min(Math.abs(distance) / travelTime, typeDef.lateralSpeed)
    slot.vx = Math.sign(distance) * pacedSpeed
  }

  beginRunning(slot) {
    slot.state = 'running'
    slot.reaimed = false
    this.aimSayes(slot)
  }

  /** haggSayed only: one re-aim shortly before arrival, using the car's
   * position/heading at that later moment instead of his original guess. */
  reAimSayes(slot) {
    slot.reaimed = true
    this.aimSayes(slot)
  }

  spawnSayes(forceSide) {
    const stage = this.cfg.stages[this.stageIndex]
    const typeDef = this.cfg.sayesTypes[stage.sayesType]
    const slot = this.acquireSayes()
    if (!slot) return

    const side = forceSide || (Math.random() < 0.5 ? 'left' : 'right')
    slot.active = true
    slot.type = stage.sayesType
    slot.x = side === 'left' ? -this.cfg.sayes3d.sidewalkX : this.cfg.sayes3d.sidewalkX
    slot.worldZ = this.position + this.cfg.sayes3d.spawnZ
    slot.lastSide = null
    slot.rect.setFillStyle(typeDef.colorShades[0])
    slot.rect.setAlpha(1)
    slot.rect.setAngle(0)
    slot.rect.setVisible(true)
    slot.spriteFrame = 'straight'
    slot.spriteImg.setAlpha(1)
    slot.spriteImg.setAngle(0)
    if (typeDef.sprite && this.gifSpritesReady[slot.type]) {
      slot.spriteImg.setTexture(typeDef.sprite.straightKey)
    }

    if (Math.random() < stage.waitChance) {
      slot.state = 'waiting'
      const [minMs, maxMs] = stage.waitMsRange
      slot.waitUntil = this.time.now + minMs + Math.random() * (maxMs - minMs)
    } else {
      this.beginRunning(slot)
    }
  }

  updateSpawning(distanceDelta) {
    if (this.gameOver) return
    this.spawnTimer -= distanceDelta
    if (this.spawnTimer > 0) return
    const stage = this.cfg.stages[this.stageIndex]
    this.spawnTimer = stage.spawnIntervalDist
    const firstSide = Math.random() < 0.5 ? 'left' : 'right'
    this.spawnSayes(firstSide)
    if (Math.random() < stage.doubleSpawnChance) {
      this.spawnSayes(firstSide === 'left' ? 'right' : 'left')
    }
  }

  /** Which half of the road already has a sayes, hazard, traffic car or
   * microbus heading into it, so a newly spawned hazard never compounds with
   * one to block both sides. */
  scanLaneOccupancy() {
    let leftBusy = false
    let rightBusy = false
    const consider = (x) => {
      if (x < -0.15) leftBusy = true
      else if (x > 0.15) rightBusy = true
      else {
        leftBusy = true
        rightBusy = true
      }
    }
    for (const s of this.sayesPool) {
      if (!s.active) continue
      consider(s.vx !== 0 || s.state === 'waiting' ? s.targetX : s.x)
    }
    for (const h of this.hazardPool) {
      if (!h.active) continue
      if (h.kind === 'teaCart') {
        if (h.side === 'left') leftBusy = true
        else rightBusy = true
      } else {
        consider(h.x)
      }
    }
    for (const t of this.trafficPool) {
      if (!t.active) continue
      consider(t.state === 'wobbling' || t.state === 'changingLane' ? this.cfg.traffic.lanes[t.targetLaneIndex] : t.x)
    }
    for (const m of this.microbusPool) {
      if (!m.active) continue
      consider(m.x)
    }
    return { leftFree: !leftBusy, rightFree: !rightBusy }
  }

  /** Per-lane (not just per-half) occupancy, used so a newly spawned traffic
   * car or microbus never lands in a lane that's already genuinely blocked.
   * Only counts things that actually SIT in a lane for a while: hazards and
   * a stopped/unloading microbus. Sayes and ordinary moving traffic are
   * deliberately excluded — they're mobile, the player must dodge them
   * regardless, and counting them too made every lane "busy" almost
   * constantly once a few were active (stage 3 can have several sayes and
   * cars at once), starving out traffic/microbus spawns entirely. */
  laneBusyFlags() {
    const lanes = this.cfg.traffic.lanes
    const laneSpacing = lanes.length > 1 ? Math.abs(lanes[1] - lanes[0]) : 1.2
    const threshold = laneSpacing * 0.6
    const busy = lanes.map(() => false)
    const markNear = (x) => {
      for (let i = 0; i < lanes.length; i++) {
        if (Math.abs(x - lanes[i]) < threshold) busy[i] = true
      }
    }
    for (const h of this.hazardPool) {
      if (!h.active) continue
      markNear(h.kind === 'teaCart' ? (h.side === 'left' ? -1 : 1) : h.x)
    }
    for (const m of this.microbusPool) {
      if (!m.active || (m.state !== 'stopped' && m.state !== 'unloading')) continue
      markNear(m.x)
    }
    return busy
  }

  spawnHazard() {
    const slot = this.hazardPool.find((s) => !s.active)
    if (!slot) return
    const { leftFree, rightFree } = this.scanLaneOccupancy()
    const kind = Math.random() < 0.5 ? 'pothole' : 'teaCart'

    if (kind === 'teaCart') {
      let side
      if (leftFree && rightFree) side = Math.random() < 0.5 ? 'left' : 'right'
      else if (leftFree) side = 'left'
      else if (rightFree) side = 'right'
      else return // neither half is safe this cycle — skip rather than force an unfair spawn
      const c = this.cfg.hazards.teaCart
      slot.kind = 'teaCart'
      slot.side = side
      slot.x = side === 'left' ? -1 + c.intrusion / 2 : 1 - c.intrusion / 2
    } else {
      let xMin
      let xMax
      if (leftFree && rightFree) {
        xMin = -0.6
        xMax = 0.6
      } else if (leftFree) {
        xMin = -0.6
        xMax = -0.1
      } else if (rightFree) {
        xMin = 0.1
        xMax = 0.6
      } else {
        return
      }
      slot.kind = 'pothole'
      slot.side = null
      slot.x = xMin + Math.random() * (xMax - xMin)
    }

    slot.active = true
    slot.state = 'running'
    slot.worldZ = this.position + this.cfg.sayes3d.spawnZ
    slot.rectBody.setVisible(true)
    slot.rectBody.setAlpha(1)
    slot.rectSteam.setVisible(slot.kind === 'teaCart')
    slot.rectSteam.setAlpha(1)
    if (slot.kind === 'pothole') {
      slot.rectBody.setFillStyle(this.cfg.hazards.pothole.color)
    } else {
      slot.rectBody.setFillStyle(this.cfg.hazards.teaCart.bodyColor)
      slot.rectSteam.setFillStyle(this.cfg.hazards.teaCart.steamShades[0])
    }
  }

  updateHazardSpawning(distanceDelta) {
    if (this.gameOver) return
    if (!this.cfg.hazards.activeStages.includes(this.stageIndex)) return
    this.hazardSpawnTimer -= distanceDelta
    if (this.hazardSpawnTimer > 0) return
    const stage = this.cfg.stages[this.stageIndex]
    this.hazardSpawnTimer = stage.spawnIntervalDist * this.cfg.hazards.spawnRatio
    this.spawnHazard()
  }

  spawnTraffic() {
    const cfg = this.cfg.traffic
    const slot = this.trafficPool.find((s) => !s.active)
    if (!slot) return
    const busy = this.laneBusyFlags()
    const freeLanes = cfg.lanes.map((_, i) => i).filter((i) => !busy[i])
    if (!freeLanes.length) return // no safe lane this cycle — skip rather than force an unfair spawn
    const laneIndex = freeLanes[Math.floor(Math.random() * freeLanes.length)]

    slot.active = true
    slot.state = 'driving'
    slot.laneIndex = laneIndex
    slot.targetLaneIndex = laneIndex
    slot.x = cfg.lanes[laneIndex]
    slot.worldZ = this.position + cfg.spawnZ
    slot.colorSet = Math.floor(Math.random() * cfg.colorSets.length)
    slot.wobbleUntil = 0
    slot.hit = false
    slot.rect.setFillStyle(cfg.colorSets[slot.colorSet][0])
    slot.rect.setAlpha(1)
    slot.rect.setVisible(true)
  }

  updateTrafficSpawning(distanceDelta) {
    if (this.gameOver) return
    const stage = this.cfg.stages[this.stageIndex]
    if (!stage.trafficIntervalDist) return
    this.trafficSpawnTimer -= distanceDelta
    if (this.trafficSpawnTimer > 0) return
    this.trafficSpawnTimer = stage.trafficIntervalDist
    this.spawnTraffic()
  }

  spawnMicrobus() {
    const cfg = this.cfg.microbus
    const slot = this.microbusPool.find((s) => !s.active)
    if (!slot) return
    const busy = this.laneBusyFlags()
    const freeLanes = this.cfg.traffic.lanes.map((_, i) => i).filter((i) => !busy[i])
    if (!freeLanes.length) return
    const laneIndex = freeLanes[Math.floor(Math.random() * freeLanes.length)]
    const x = this.cfg.traffic.lanes[laneIndex]

    slot.active = true
    slot.state = 'driving'
    slot.laneIndex = laneIndex
    slot.x = x
    slot.worldZ = this.position + cfg.spawnZ
    slot.doorSide = x < 0 ? 'left' : x > 0 ? 'right' : Math.random() < 0.5 ? 'left' : 'right'
    const [minD, maxD] = cfg.stopDelayRange
    slot.stopDelayMs = minD + Math.random() * (maxD - minD)
    slot.elapsedMs = 0
    slot.brakeUntil = 0
    slot.stoppedAt = 0
    slot.stoppedUntil = 0
    slot.passengersToSpawn = 0
    slot.passengerSpawnTimer = 0
    slot.spawnedPassengers = []
    slot.hit = false
    slot.rectBody.setVisible(true)
    slot.rectBody.setAlpha(1)
    slot.rectWindow.setVisible(true)
    slot.rectWindow.setAlpha(1)
    slot.rectBrake.setVisible(true)
    slot.rectBrake.setAlpha(1)
    slot.rectBrake.setFillStyle(cfg.brakeLightOffColor)
  }

  updateMicrobusSpawning(distanceDelta) {
    if (this.gameOver) return
    const stage = this.cfg.stages[this.stageIndex]
    if (!stage.microbusIntervalDist) return
    this.microbusSpawnTimer -= distanceDelta
    if (this.microbusSpawnTimer > 0) return
    this.microbusSpawnTimer = stage.microbusIntervalDist
    this.spawnMicrobus()
  }

  spawnPassenger(microbusSlot) {
    const cfg = this.cfg.passenger
    const slot = this.passengerPool.find((s) => !s.active)
    if (!slot) return null
    const side = microbusSlot.doorSide
    slot.active = true
    slot.state = 'walking'
    slot.hit = false
    slot.x = microbusSlot.x
    slot.worldZ = microbusSlot.worldZ
    slot.targetX = side === 'left' ? -this.cfg.sayes3d.sidewalkX : this.cfg.sayes3d.sidewalkX
    slot.vx = Math.sign(slot.targetX - slot.x) * cfg.walkSpeed || cfg.walkSpeed
    slot.rect.setAlpha(1)
    slot.rect.setVisible(true)
    return slot
  }

  releaseHazard(slot) {
    slot.active = false
    slot.state = 'idle'
    slot.kind = null
    slot.side = null
    slot.rectBody.setVisible(false)
    slot.rectBody.setAlpha(1)
    slot.rectSteam.setVisible(false)
    slot.rectSteam.setAlpha(1)
  }

  fadeOutHazard(slot) {
    this.tweens.add({
      targets: [slot.rectBody, slot.rectSteam],
      alpha: 0,
      duration: 200,
      onComplete: () => this.releaseHazard(slot),
    })
  }

  bounceCar(durationMs) {
    this.tweens.add({
      targets: [this.carBody, this.carSprite, this.frontZoneRect, this.leftZoneRect, this.rightZoneRect],
      y: '+=6',
      duration: durationMs / 2,
      yoyo: true,
      ease: 'Sine.easeInOut',
    })
  }

  /** Quick horizontal rattle on a knock, distinct from a hazard's vertical
   * bounce — reinforces that steering is damped right now (knockWobbleTime). */
  shakeCarWobble() {
    this.tweens.add({
      targets: [this.carBody, this.carSprite, this.frontZoneRect, this.leftZoneRect, this.rightZoneRect],
      x: '+=5',
      duration: 45,
      yoyo: true,
      repeat: 3,
      ease: 'Sine.easeInOut',
    })
  }

  shakeScreen() {
    const cfg = this.cfg.hazards
    this.cameras.main.shake(cfg.screenShakeMs, cfg.screenShakeIntensity)
  }

  hitPothole(slot) {
    slot.state = 'resolved'
    const cfg = this.cfg.hazards.pothole
    this.wallet = Math.max(0, this.wallet - cfg.penalty)
    this.emitHud()
    EventBus.emit('catch-popup', cfg.popupText)
    this.bounceCar(cfg.bounceMs)
    this.shakeScreen()
    if (this.wallet <= 0) this.triggerLose()
    this.fadeOutHazard(slot)
  }

  hitTeaCart(slot) {
    slot.state = 'resolved'
    const cfg = this.cfg.hazards.teaCart
    this.wallet = Math.max(0, this.wallet - cfg.penalty)
    this.invincibleUntil = this.time.now + cfg.invincibilityMs
    this.emitHud()
    EventBus.emit('catch-popup', cfg.popupText)
    this.bounceCar(cfg.bounceMs)
    this.shakeScreen()
    if (this.wallet <= 0) this.triggerLose()
    this.fadeOutHazard(slot)
  }

  updateHazards() {
    const cfg = this.cfg
    const carHalf = cfg.car3d.widthUnits
    const segLen = cfg.road3d.segmentLength
    const totalSeg = this.segments.length

    for (const slot of this.hazardPool) {
      if (!slot.active || slot.state !== 'running') continue

      const relZ = slot.worldZ - this.position
      if (relZ < 0) {
        this.releaseHazard(slot) // passed without a hit
        continue
      }

      const depthZ = slot.kind === 'pothole' ? cfg.hazards.pothole.depthZ : cfg.hazards.teaCart.depthZ
      if (relZ <= depthZ) {
        let hit
        if (slot.kind === 'pothole') {
          hit = Math.abs(slot.x - this.carX) <= carHalf
        } else {
          const c = cfg.hazards.teaCart
          const [lo, hi] = slot.side === 'left' ? [-1, -1 + c.intrusion] : [1 - c.intrusion, 1]
          hit = this.carX - carHalf < hi && this.carX + carHalf > lo
        }
        if (hit) {
          if (slot.kind === 'pothole') this.hitPothole(slot)
          else this.hitTeaCart(slot)
          continue
        }
      }

      const idx = Math.floor(slot.worldZ / segLen) % totalSeg
      const curveOffset = this.segments[idx] ? this.segments[idx].curveOffset : 0
      slot.point.world.x = slot.x * cfg.road3d.roadWidth
      slot.point.world.z = slot.worldZ
      this.project(slot.point, this.carX * cfg.road3d.roadWidth - curveOffset, cfg.road3d.cameraHeight, this.position)

      const sizeScale = Math.min(slot.point.screen.scale, cfg.sayes3d.maxScale)
      if (slot.kind === 'pothole') {
        const p = cfg.hazards.pothole
        const w = Math.max(2, (sizeScale * p.worldWidth * CANVAS_WIDTH) / 2)
        const h = Math.max(2, (sizeScale * p.worldHeight * CANVAS_WIDTH) / 2)
        slot.rectBody.setPosition(slot.point.screen.x, slot.point.screen.y)
        slot.rectBody.setSize(w, h)
        slot.rectBody.setDepth(100000 / (slot.point.camera.z + 1))
      } else {
        const c = cfg.hazards.teaCart
        const bw = Math.max(2, (sizeScale * c.bodyWorldWidth * CANVAS_WIDTH) / 2)
        const bh = Math.max(2, (sizeScale * c.bodyWorldHeight * CANVAS_WIDTH) / 2)
        const sw = Math.max(2, (sizeScale * c.steamWorldWidth * CANVAS_WIDTH) / 2)
        const sh = Math.max(2, (sizeScale * c.steamWorldHeight * CANVAS_WIDTH) / 2)
        const depth = 100000 / (slot.point.camera.z + 1)
        slot.rectBody.setPosition(slot.point.screen.x, slot.point.screen.y)
        slot.rectBody.setSize(bw, bh)
        slot.rectBody.setDepth(depth)
        slot.rectSteam.setPosition(slot.point.screen.x, slot.point.screen.y - bh / 2 - sh / 2)
        slot.rectSteam.setSize(sw, sh)
        slot.rectSteam.setDepth(depth + 0.5)
      }
    }
  }

  releaseTraffic(slot) {
    slot.active = false
    slot.state = 'idle'
    slot.hit = false
    slot.rect.setVisible(false)
    slot.rect.setAlpha(1)
  }

  hitTraffic() {
    const cfg = this.cfg.traffic
    this.wallet = Math.max(0, this.wallet - cfg.penalty)
    this.invincibleUntil = this.time.now + cfg.invincibilityMs
    this.emitHud()
    EventBus.emit('catch-popup', cfg.popupText)
    EventBus.emit('knock-popup', {
      text: cfg.honkText,
      xPct: this.carScreenX / CANVAS_WIDTH,
      yPct: this.carFrontZoneScreenY / CANVAS_HEIGHT,
      variant: 'honk',
    })
    this.bounceCar(cfg.bounceMs)
    if (this.wallet <= 0) this.triggerLose()
  }

  /** Ordinary traffic: slower than the player (so you catch up and must
   * overtake), occasionally changing lanes unsignaled after a fairness wobble.
   * Innocent — a hit only ever costs money, never knocks it out of play. */
  updateTraffic(dt) {
    const cfg = this.cfg.traffic
    const carHalf = this.cfg.car3d.widthUnits
    const segLen = this.cfg.road3d.segmentLength
    const totalSeg = this.segments.length
    const forwardSpeed = this.currentSpeed * cfg.speedMult

    for (const slot of this.trafficPool) {
      if (!slot.active) continue

      slot.worldZ += forwardSpeed * dt
      const relZ = slot.worldZ - this.position
      if (relZ < 0) {
        this.releaseTraffic(slot) // overtaken cleanly, or passed with no contact
        continue
      }

      if (slot.state === 'driving') {
        if (cfg.lanes.length > 1 && Math.random() < cfg.laneChangeChancePerSec * dt) {
          const options = cfg.lanes.map((_, i) => i).filter((i) => i !== slot.laneIndex)
          slot.targetLaneIndex = options[Math.floor(Math.random() * options.length)]
          slot.state = 'wobbling'
          slot.wobbleUntil = this.time.now + cfg.wobbleMs
        }
      } else if (slot.state === 'wobbling') {
        if (this.time.now >= slot.wobbleUntil) slot.state = 'changingLane'
      } else if (slot.state === 'changingLane') {
        const targetX = cfg.lanes[slot.targetLaneIndex]
        const diff = targetX - slot.x
        const step = cfg.laneChangeSpeed * dt
        if (Math.abs(diff) <= step) {
          slot.x = targetX
          slot.laneIndex = slot.targetLaneIndex
          slot.state = 'driving'
        } else {
          slot.x += Math.sign(diff) * step
        }
      }

      if (!slot.hit && relZ <= cfg.depthZ) {
        const lateral = Math.abs(slot.x - this.carX)
        if (lateral <= carHalf + cfg.halfWidthUnits) {
          if (this.time.now >= this.invincibleUntil) this.hitTraffic()
          slot.hit = true
        }
      }

      const idx = Math.floor(slot.worldZ / segLen) % totalSeg
      const curveOffset = this.segments[idx] ? this.segments[idx].curveOffset : 0
      slot.point.world.x = slot.x * this.cfg.road3d.roadWidth
      slot.point.world.z = slot.worldZ
      this.project(slot.point, this.carX * this.cfg.road3d.roadWidth - curveOffset, this.cfg.road3d.cameraHeight, this.position)

      const sizeScale = Math.min(slot.point.screen.scale, this.cfg.sayes3d.maxScale)
      const w = Math.max(2, (sizeScale * cfg.worldWidth * CANVAS_WIDTH) / 2)
      const h = Math.max(2, (sizeScale * cfg.worldHeight * CANVAS_WIDTH) / 2)
      slot.rect.setPosition(slot.point.screen.x, slot.point.screen.y)
      slot.rect.setSize(w, h)
      slot.rect.setDepth(100000 / (slot.point.camera.z + 1))
    }
  }

  releaseMicrobus(slot) {
    slot.active = false
    slot.state = 'idle'
    slot.hit = false
    slot.rectBody.setVisible(false)
    slot.rectBody.setAlpha(1)
    slot.rectWindow.setVisible(false)
    slot.rectWindow.setAlpha(1)
    slot.rectBrake.setVisible(false)
    slot.rectBrake.setAlpha(1)
  }

  hitMicrobus() {
    const cfg = this.cfg.microbus
    this.wallet = Math.max(0, this.wallet - cfg.penalty)
    this.invincibleUntil = this.time.now + cfg.invincibilityMs
    this.emitHud()
    EventBus.emit('catch-popup', cfg.popupText)
    this.bounceCar(cfg.bounceMs)
    if (this.wallet <= 0) this.triggerLose()
  }

  /** The microbus: drives slower than the player, then at a random moment
   * flashes its brake lights (fairness warning) before stopping hard and
   * dropping 1-3 passengers who cross to the nearest sidewalk. */
  updateMicrobus(dt) {
    const cfg = this.cfg.microbus
    const carHalf = this.cfg.car3d.widthUnits
    const segLen = this.cfg.road3d.segmentLength
    const totalSeg = this.segments.length

    for (const slot of this.microbusPool) {
      if (!slot.active) continue

      const stationary = slot.state === 'stopped' || slot.state === 'unloading'
      const forwardSpeed = stationary ? 0 : this.currentSpeed * cfg.speedMult
      slot.worldZ += forwardSpeed * dt
      const relZ = slot.worldZ - this.position
      if (relZ < 0) {
        this.releaseMicrobus(slot)
        continue
      }

      if (slot.state === 'driving') {
        slot.elapsedMs += dt * 1000
        if (slot.elapsedMs >= slot.stopDelayMs) {
          slot.state = 'braking'
          slot.brakeUntil = this.time.now + cfg.brakeFlashMs
        }
      } else if (slot.state === 'braking') {
        if (this.time.now >= slot.brakeUntil) {
          slot.state = 'stopped'
          slot.stoppedAt = this.time.now
        }
      } else if (slot.state === 'stopped') {
        if (this.time.now >= slot.stoppedAt + cfg.doorOpenDelayMs) {
          slot.state = 'unloading'
          slot.stoppedUntil = this.time.now + cfg.stopDurationMs
          const [minP, maxP] = cfg.passengerCountRange
          slot.passengersToSpawn = Math.round(minP + Math.random() * (maxP - minP))
          slot.passengerSpawnTimer = 0
          slot.spawnedPassengers = []
        }
      } else if (slot.state === 'unloading') {
        if (slot.passengersToSpawn > 0) {
          slot.passengerSpawnTimer -= dt * 1000
          if (slot.passengerSpawnTimer <= 0) {
            const p = this.spawnPassenger(slot)
            if (p) slot.spawnedPassengers.push(p)
            slot.passengersToSpawn -= 1
            slot.passengerSpawnTimer = 450
          }
        }
        const allClear = slot.passengersToSpawn <= 0 && slot.spawnedPassengers.every((p) => !p.active)
        if (allClear || this.time.now >= slot.stoppedUntil) {
          slot.state = 'resuming'
        }
      } else if (slot.state === 'resuming') {
        slot.state = 'driving'
      }

      if (!slot.hit && relZ <= cfg.depthZ) {
        const lateral = Math.abs(slot.x - this.carX)
        if (lateral <= carHalf + cfg.halfWidthUnits) {
          if (this.time.now >= this.invincibleUntil) this.hitMicrobus()
          slot.hit = true
        }
      }

      const idx = Math.floor(slot.worldZ / segLen) % totalSeg
      const curveOffset = this.segments[idx] ? this.segments[idx].curveOffset : 0
      slot.point.world.x = slot.x * this.cfg.road3d.roadWidth
      slot.point.world.z = slot.worldZ
      this.project(slot.point, this.carX * this.cfg.road3d.roadWidth - curveOffset, this.cfg.road3d.cameraHeight, this.position)

      const sizeScale = Math.min(slot.point.screen.scale, this.cfg.sayes3d.maxScale)
      const w = Math.max(2, (sizeScale * cfg.worldWidth * CANVAS_WIDTH) / 2)
      const h = Math.max(2, (sizeScale * cfg.worldHeight * CANVAS_WIDTH) / 2)
      const depth = 100000 / (slot.point.camera.z + 1)
      slot.rectBody.setPosition(slot.point.screen.x, slot.point.screen.y)
      slot.rectBody.setSize(w, h)
      slot.rectBody.setDepth(depth)

      slot.rectWindow.setPosition(slot.point.screen.x, slot.point.screen.y - h * 0.18)
      slot.rectWindow.setSize(w * 0.82, h * 0.22)
      slot.rectWindow.setDepth(depth + 0.3)

      const brakeOn =
        slot.state === 'braking' ? Math.floor(this.time.now / 120) % 2 === 0 : slot.state === 'stopped' || slot.state === 'unloading'
      slot.rectBrake.setFillStyle(brakeOn ? cfg.brakeLightOnColor : cfg.brakeLightOffColor)
      slot.rectBrake.setPosition(slot.point.screen.x, slot.point.screen.y + h * 0.42)
      slot.rectBrake.setSize(w * 0.7, Math.max(2, h * 0.08))
      slot.rectBrake.setDepth(depth + 0.3)
    }
  }

  releasePassenger(slot) {
    slot.active = false
    slot.state = 'idle'
    slot.vx = 0
    slot.rect.setVisible(false)
    slot.rect.setAlpha(1)
  }

  hitPassenger() {
    const cfg = this.cfg.passenger
    this.wallet = Math.max(0, this.wallet - cfg.penalty)
    this.emitHud()
    EventBus.emit('catch-popup', cfg.popupText)
    if (this.wallet <= 0) this.triggerLose()
  }

  /** Innocent pedestrians dropped off by the microbus: they walk a steady
   * line to the nearest sidewalk. A hit never grabs or pays out — it just
   * costs money and sends them jogging the rest of the way, no drama. */
  updatePassengers(dt) {
    const cfg = this.cfg.passenger
    const carHalf = this.cfg.car3d.widthUnits
    const segLen = this.cfg.road3d.segmentLength
    const totalSeg = this.segments.length

    for (const slot of this.passengerPool) {
      if (!slot.active) continue

      if (slot.vx !== 0) {
        slot.x += slot.vx * dt
        if ((slot.vx > 0 && slot.x >= slot.targetX) || (slot.vx < 0 && slot.x <= slot.targetX)) {
          slot.x = slot.targetX
          slot.vx = 0
        }
      }

      const relZ = slot.worldZ - this.position
      if (relZ < 0 || slot.vx === 0) {
        this.releasePassenger(slot) // reached the sidewalk, or passed with no contact
        continue
      }

      if (!slot.hit && relZ <= cfg.depthZ) {
        const lateral = Math.abs(slot.x - this.carX)
        if (lateral <= carHalf + cfg.halfWidthUnits) {
          if (this.time.now >= this.invincibleUntil) this.hitPassenger()
          slot.hit = true
          slot.state = 'dodging'
          const back = slot.x < 0 ? -this.cfg.sayes3d.sidewalkX : this.cfg.sayes3d.sidewalkX
          slot.targetX = back
          slot.vx = Math.sign(back - slot.x) * cfg.walkSpeed * cfg.dodgeSpeedMult
        }
      }

      const idx = Math.floor(slot.worldZ / segLen) % totalSeg
      const curveOffset = this.segments[idx] ? this.segments[idx].curveOffset : 0
      slot.point.world.x = slot.x * this.cfg.road3d.roadWidth
      slot.point.world.z = slot.worldZ
      this.project(slot.point, this.carX * this.cfg.road3d.roadWidth - curveOffset, this.cfg.road3d.cameraHeight, this.position)

      const sizeScale = Math.min(slot.point.screen.scale, this.cfg.sayes3d.maxScale)
      const w = Math.max(2, (sizeScale * cfg.worldWidth * CANVAS_WIDTH) / 2)
      const h = Math.max(2, (sizeScale * cfg.worldHeight * CANVAS_WIDTH) / 2)
      slot.rect.setPosition(slot.point.screen.x, slot.point.screen.y)
      slot.rect.setSize(w, h)
      slot.rect.setDepth(100000 / (slot.point.camera.z + 1))
    }
  }

  spawnCoinBurst(x, y) {
    const cfg = this.cfg.knockEffect
    for (let i = 0; i < cfg.coinCount; i++) {
      const coin = this.add.rectangle(x, y, cfg.coinSizePx, cfg.coinSizePx, cfg.coinColor).setDepth(1500)
      const angle = (i / cfg.coinCount) * Math.PI * 2 + Math.random() * 0.6
      const dist = cfg.coinSpreadPx * (0.6 + Math.random() * 0.6)
      this.tweens.add({
        targets: coin,
        x: x + Math.cos(angle) * dist,
        y: y - cfg.coinRisePx * (0.6 + Math.random() * 0.6) + Math.sin(angle) * dist * 0.2,
        alpha: 0,
        duration: cfg.coinDurationMs,
        ease: 'Cubic.easeOut',
        onComplete: () => coin.destroy(),
      })
    }
  }

  knockSayes(slot) {
    slot.state = 'knocked'
    this.knocked += 1
    const typeDef = this.cfg.sayesTypes[slot.type]
    this.wallet += typeDef.knockReward
    this.wobbleUntil = this.time.now + this.cfg.car3d.knockWobbleTime
    this.shakeCarWobble()
    this.emitHud()
    // Anchored to the car's own fixed screen position, not slot.point.screen:
    // that's never re-projected on the frame a collision resolves (we return
    // before reaching the projection code below), and even when it was, the
    // ground-plane y grows huge as dz shrinks and would place this far off
    // the bottom of the frame.
    const sideOffsetPx = Phaser.Math.Clamp((slot.x - this.carX) * 40, -40, 40)
    EventBus.emit('knock-popup', {
      text: `+${typeDef.knockReward} جنيه`,
      xPct: (this.carScreenX + sideOffsetPx) / CANVAS_WIDTH,
      yPct: this.carFrontZoneScreenY / CANVAS_HEIGHT,
    })
    this.spawnCoinBurst(slot.rect.x, slot.rect.y)
    slot.rect.setDepth(1000)
    slot.rect.setFillStyle(0xffffff)
    slot.spriteImg.setDepth(1000)
    this.time.delayedCall(this.cfg.knockedFlashMs, () => {
      if (!slot.active) return
      const dir = slot.rect.x < this.carScreenX ? -1 : 1
      this.tweens.add({
        targets: [slot.rect, slot.spriteImg],
        x: slot.rect.x + dir * 90,
        y: slot.rect.y - 110,
        angle: 540,
        alpha: 0,
        duration: this.cfg.knockedSpinMs,
        onComplete: () => this.releaseSayes(slot),
      })
    })
  }

  /** Penalty/popup/vibration/invincibility all fire immediately at the grab; the
   * stick-to-window pose is purely visual, resolved after grabStickMs. */
  grabPlayer(slot) {
    const now = this.time.now
    const typeDef = this.cfg.sayesTypes[slot.type]
    if (now >= this.invincibleUntil) {
      this.wallet = Math.max(0, this.wallet - typeDef.grabPenalty)
      this.invincibleUntil = now + this.cfg.invincibilityMs
      EventBus.emit('catch-popup', typeDef.grabPopupText)
      if (navigator.vibrate) navigator.vibrate(this.cfg.vibrateMs)
      this.emitHud()
      if (this.wallet <= 0) this.triggerLose()
    }

    slot.state = 'grabbed'
    slot.rect.setDepth(1000)
    slot.spriteImg.setDepth(1000)
    const cfg = this.cfg.car3d
    const sideX = this.carScreenX + (slot.lastSide === 'left' ? -1 : 1) * (cfg.screenWidthPx / 2)
    slot.rect.setPosition(sideX, this.carSideZoneScreenY)
    slot.rect.setSize(cfg.screenWidthPx * 0.5, this.carSideZoneH)
    slot.spriteImg.setPosition(sideX, this.carSideZoneScreenY)
    slot.spriteImg.setDisplaySize(cfg.screenWidthPx * 0.5, this.carSideZoneH)

    this.time.delayedCall(this.cfg.grabStickMs, () => {
      if (!slot.active) return
      this.tweens.add({
        targets: [slot.rect, slot.spriteImg],
        alpha: 0,
        duration: this.cfg.grabFadeMs,
        onComplete: () => this.releaseSayes(slot),
      })
    })
  }

  updateSayes(dt) {
    const cfg = this.cfg
    const carHalf = cfg.car3d.widthUnits
    const grabReach = cfg.sayes3d.grabReach
    const segLen = cfg.road3d.segmentLength
    const totalSeg = this.segments.length

    for (const slot of this.sayesPool) {
      if (!slot.active) continue
      if (slot.state !== 'running' && slot.state !== 'waiting') continue

      if (slot.state === 'waiting') {
        if (this.time.now >= slot.waitUntil) this.beginRunning(slot)
      } else {
        const typeDef = cfg.sayesTypes[slot.type]
        if (typeDef.lateReaim && !slot.reaimed && slot.worldZ - this.position <= cfg.sayes3d.lateReaimThresholdZ) {
          this.reAimSayes(slot)
        }
        if (slot.vx !== 0) {
          slot.x += slot.vx * dt
          // Steps into the road to cut the car off, then holds that spot — he
          // does not sprint across and off the far side before the car arrives.
          if ((slot.vx > 0 && slot.x >= slot.targetX) || (slot.vx < 0 && slot.x <= slot.targetX)) {
            slot.x = slot.targetX
            slot.vx = 0
          }
        }
      }

      const relZ = slot.worldZ - this.position
      const grabOuter = carHalf + grabReach
      if (relZ < 0) {
        // Passed without any contact — a clean dodge. If he was genuinely
        // close (but never touching), that's a near miss, worth a callout.
        if (slot.state === 'running') {
          const lateral = Math.abs(slot.x - this.carX)
          if (lateral > grabOuter && lateral <= grabOuter + cfg.sayes3d.nearMissDistance) {
            EventBus.emit('knock-popup', {
              text: 'قربت!',
              xPct: this.carScreenX / CANVAS_WIDTH,
              yPct: this.carFrontZoneScreenY / CANVAS_HEIGHT,
              variant: 'nearMiss',
            })
          }
        }
        this.releaseSayes(slot)
        continue
      }

      // Only a sayes actively running toward the car can knock or grab — one
      // still waiting at the curb never reaches across, however the car is steered.
      if (slot.state === 'running' && relZ <= cfg.car3d.lengthZ) {
        const lateral = Math.abs(slot.x - this.carX)
        const knockHalf = carHalf * cfg.car3d.knockZoneWidth
        if (lateral <= knockHalf) {
          this.knockSayes(slot)
          continue
        }
        // A grab needs REAL contact (grabReach is tiny) and only counts in
        // the middle windowZoneLength share of the car's side length — not
        // right at the front corner, not past the back of the car.
        const windowZoneLength = cfg.car3d.windowZoneLength
        const windowZMin = (cfg.car3d.lengthZ * (1 - windowZoneLength)) / 2
        const windowZMax = (cfg.car3d.lengthZ * (1 + windowZoneLength)) / 2
        const inWindowZone = relZ >= windowZMin && relZ <= windowZMax
        if (inWindowZone && lateral <= grabOuter) {
          slot.lastSide = slot.x < this.carX ? 'left' : 'right'
          this.grabPlayer(slot)
          continue
        }
      }

      const idx = Math.floor(slot.worldZ / segLen) % totalSeg
      const curveOffset = this.segments[idx] ? this.segments[idx].curveOffset : 0
      slot.point.world.x = slot.x * cfg.road3d.roadWidth
      slot.point.world.z = slot.worldZ
      this.project(slot.point, this.carX * cfg.road3d.roadWidth - curveOffset, cfg.road3d.cameraHeight, this.position)

      const sizeScale = Math.min(slot.point.screen.scale, cfg.sayes3d.maxScale)
      const w = Math.max(2, (sizeScale * cfg.sayes3d.worldWidth * CANVAS_WIDTH) / 2)
      const h = Math.max(2, (sizeScale * cfg.sayes3d.worldHeight * CANVAS_WIDTH) / 2)
      const depth = 100000 / (slot.point.camera.z + 1)
      slot.rect.setPosition(slot.point.screen.x, slot.point.screen.y)
      slot.rect.setSize(w, h)
      slot.rect.setDepth(depth)

      const typeSpriteCfg = cfg.sayesTypes[slot.type].sprite
      const useGifSprite = typeSpriteCfg && this.gifSpritesReady[slot.type]
      if (useGifSprite) {
        // Direction frame from his OWN lateral movement (vx), with the same
        // hysteresis trick as the car's steering frame — avoids flicker right
        // at the threshold (though vx barely changes mid-run for this type).
        // Only evaluated while actually running — vx is meaningless pre-aim.
        if (slot.state === 'running') {
          const enter = typeSpriteCfg.directionThreshold
          const exit = typeSpriteCfg.directionThreshold - typeSpriteCfg.directionHysteresis
          let frame = slot.spriteFrame
          if (frame === 'straight') {
            if (slot.vx < -enter) frame = 'left'
            else if (slot.vx > enter) frame = 'right'
          } else if (frame === 'left') {
            if (slot.vx > enter) frame = 'right'
            else if (slot.vx > -exit) frame = 'straight'
          } else if (frame === 'right') {
            if (slot.vx < -enter) frame = 'left'
            else if (slot.vx < exit) frame = 'straight'
          }
          if (frame !== slot.spriteFrame) {
            slot.spriteFrame = frame
            const key = frame === 'left' ? typeSpriteCfg.leftKey : frame === 'right' ? typeSpriteCfg.rightKey : typeSpriteCfg.straightKey
            slot.spriteImg.setTexture(key)
          }
        }
        slot.spriteImg.setPosition(slot.point.screen.x, slot.point.screen.y)
        slot.spriteImg.setDisplaySize(w, h)
        slot.spriteImg.setDepth(depth)
        slot.spriteImg.setVisible(true)
        slot.rect.setVisible(false)
      } else {
        slot.spriteImg.setVisible(false)
        slot.rect.setVisible(true)
      }
      // No screen-bounds cleanup here: the ground-plane projection's y grows
      // without bound as dz -> 0 (correctly — it's "below" the visible frame),
      // so a naive y-bounds check would release a sayes before he ever reaches
      // the relZ <= lengthZ collision band above. relZ < 0 (clean dodge) and
      // the collision band are the only legitimate exits from 'running'.
    }
  }

  updateCar(dt) {
    const cfg = this.cfg.car3d
    const steerCfg = this.cfg.steering
    const speedCfg = this.cfg.speed
    const joyCfg = this.cfg.joystick

    // Keyboard drives the same two virtual-stick axes as the joystick; a held
    // key overrides that axis at full deflection, otherwise the joystick's
    // (possibly zero) reading is used — so touch and keys never fight.
    const left = this.keys.LEFT.isDown || this.keys.A.isDown
    const right = this.keys.RIGHT.isDown || this.keys.D.isDown
    const up = this.keys.UP.isDown || this.keys.W.isDown
    const down = this.keys.DOWN.isDown || this.keys.S.isDown
    const kbX = (right ? 1 : 0) - (left ? 1 : 0)
    const kbY = (down ? 1 : 0) - (up ? 1 : 0) // +1 = pull down (brake), -1 = push up (accelerate)
    const stickX = kbX !== 0 ? kbX : this.pointerStickX
    const stickY = kbY !== 0 ? kbY : this.pointerStickY

    // Right after a knock the car shakes and steering is damped briefly —
    // chaining knocks is risky, since you're sluggish right when the next
    // sayes might already be closing in.
    const damp = this.time.now < this.wobbleUntil ? cfg.knockWobbleDamp : 1

    // --- Horizontal axis: lateral SPEED (no momentum/drift) ---
    const dzX = joyCfg.deadZoneX
    const xMagRaw = Math.abs(stickX) <= dzX ? 0 : (Math.abs(stickX) - dzX) / (1 - dzX)
    const xMag = Math.min(1, xMagRaw) * Math.sign(stickX)
    const targetVX = steerCfg.maxSteerSpeed * xMag
    const maxLateralAccel = steerCfg.maxSteerSpeed / steerCfg.lateralResponseTime
    const vxDiff = targetVX - this.carVX
    const vxStep = maxLateralAccel * damp * dt
    if (Math.abs(vxDiff) <= vxStep) this.carVX = targetVX
    else this.carVX += Math.sign(vxDiff) * vxStep

    const limit = 1 - cfg.roadEdgeMargin
    this.carX += this.carVX * dt

    // Centrifugal nudge from whatever segment the car is on right now — a
    // direct position offset. Visual-only by default: road3d.curve.pushStrength is 0.
    const road3d = this.cfg.road3d
    const segLen = road3d.segmentLength
    const totalSeg = this.segments.length
    const curSeg = this.segments[Math.floor(this.position / segLen) % totalSeg]
    const speedFrac = this.currentSpeed / road3d.speed
    this.carX += (curSeg.curve / road3d.curve.maxCurve) * road3d.curve.pushStrength * speedFrac * dt

    if (this.carX <= -limit || this.carX >= limit) this.carVX = 0 // stop pressing into the edge
    this.carX = Phaser.Math.Clamp(this.carX, -limit, limit)

    // --- Sprite frame from the steering input, with hysteresis so it
    // doesn't flicker between frames right at the threshold. ---
    if (this.useSprite) {
      const sprite = cfg.sprite
      const enter = sprite.frameThreshold
      const exit = sprite.frameThreshold - sprite.frameHysteresis
      let frame = this.carFrame
      if (frame === 'straight') {
        if (stickX < -enter) frame = 'left'
        else if (stickX > enter) frame = 'right'
      } else if (frame === 'left') {
        if (stickX > enter) frame = 'right'
        else if (stickX > -exit) frame = 'straight'
      } else if (frame === 'right') {
        if (stickX < -enter) frame = 'left'
        else if (stickX < exit) frame = 'straight'
      }
      if (frame !== this.carFrame) {
        this.carFrame = frame
        const key = frame === 'left' ? sprite.leftKey : frame === 'right' ? sprite.rightKey : sprite.straightKey
        this.carSprite.setTexture(key)
      }
    }

    // --- Vertical axis: SPEED (push accelerates, pull brakes, center holds) ---
    const stage = this.cfg.stages[this.stageIndex]
    const cruiseSpeed = road3d.speed * stage.roadSpeedMult
    const minSpeed = cruiseSpeed * speedCfg.minSpeedFrac
    const maxSpeed = cruiseSpeed * speedCfg.maxSpeedMult
    const dzY = joyCfg.deadZoneY
    if (stickY < -dzY) {
      const mag = (Math.abs(stickY) - dzY) / (1 - dzY)
      this.currentSpeed += speedCfg.accelRate * mag * dt
    } else if (stickY > dzY) {
      const mag = (stickY - dzY) / (1 - dzY)
      this.currentSpeed -= speedCfg.brakeRate * mag * dt
    }
    this.currentSpeed = Phaser.Math.Clamp(this.currentSpeed, minSpeed, maxSpeed)

    const blinking = this.time.now < this.invincibleUntil
    const visible = !blinking || Math.floor(this.time.now / this.cfg.invincibilityBlinkMs) % 2 === 0
    this.carBody.setVisible(!this.useSprite && visible)
    this.carSprite.setVisible(this.useSprite && visible)
    this.frontZoneRect.setVisible(visible)
    this.leftZoneRect.setVisible(visible)
    this.rightZoneRect.setVisible(visible)
  }

  updateAnim(dt) {
    this.updateSayesGifAnim(dt)
    this.animClock += dt * 1000
    if (this.animClock < this.cfg.animFrameMs) return
    this.animClock = 0
    this.animIndex += 1
    if (!this.useSprite) {
      const carShades = this.cfg.car3d.colorShades
      this.carBody.setFillStyle(carShades[this.animIndex % carShades.length])
    }
    for (const slot of this.sayesPool) {
      if (!slot.active || (slot.state !== 'running' && slot.state !== 'waiting')) continue
      const shades = this.cfg.sayesTypes[slot.type].colorShades
      slot.rect.setFillStyle(shades[this.animIndex % shades.length])
    }
    const steamShades = this.cfg.hazards.teaCart.steamShades
    for (const slot of this.hazardPool) {
      if (!slot.active || slot.kind !== 'teaCart' || slot.state !== 'running') continue
      slot.rectSteam.setFillStyle(steamShades[this.animIndex % steamShades.length])
    }
    for (const slot of this.trafficPool) {
      if (!slot.active) continue
      const shades = this.cfg.traffic.colorSets[slot.colorSet]
      slot.rect.setFillStyle(shades[this.animIndex % shades.length])
    }
  }

  /** Advances each loaded GIF's own decoded frame on its own delay (from the
   * file itself), independent of the animFrameMs throttle above — driven
   * entirely by our own clock rather than the browser's native <img> GIF
   * timer, which this project found goes silently stuck on frame 1 once a
   * Phaser WebGL canvas is also active on the page. Every pooled sayes slot
   * using that texture key updates together, same as the color-cycle sayes. */
  updateSayesGifAnim(dt) {
    for (const entries of Object.values(this.gifSprites)) {
      for (const entry of Object.values(entries)) {
        if (!entry.loaded || entry.frames.length <= 1) continue
        entry.frameElapsedMs += dt * 1000
        const current = entry.frames[entry.frameIndex]
        if (entry.frameElapsedMs < current.delayMs) continue
        entry.frameElapsedMs -= current.delayMs
        entry.frameIndex = (entry.frameIndex + 1) % entry.frames.length
        entry.texture.context.putImageData(entry.frames[entry.frameIndex].imageData, 0, 0)
        entry.texture.refresh()
      }
    }
  }

  triggerLose() {
    if (this.gameOver) return
    this.gameOver = true
    EventBus.emit('lose')
  }

  triggerWin() {
    if (this.gameOver) return
    this.gameOver = true
    EventBus.emit('win', { money: this.wallet, knocked: this.knocked, timeMs: this.totalElapsedMs })
  }

  update(time, delta) {
    if (this.gameOver) return
    const dt = Math.min(delta, 50) / 1000 // clamp a huge delta (e.g. tab just became visible again)

    const stage = this.cfg.stages[this.stageIndex]

    this.updateCar(dt) // also manages currentSpeed (throttle/brake) and carX/carVX (steering)
    const distThisFrame = this.currentSpeed * dt
    this.position += distThisFrame
    this.renderRoad()
    this.updateSpawning(distThisFrame)
    this.updateHazardSpawning(distThisFrame)
    this.updateTrafficSpawning(distThisFrame)
    this.updateMicrobusSpawning(distThisFrame)
    this.updateSayes(dt)
    this.updateHazards()
    this.updateTraffic(dt)
    this.updateMicrobus(dt)
    this.updatePassengers(dt)
    this.updateAnim(dt)

    this.stageDistance += distThisFrame
    this.totalElapsedMs += delta
    if (this.stageDistance >= stage.distance) {
      if (this.stageIndex < this.cfg.stages.length - 1) {
        this.startStage(this.stageIndex + 1)
      } else {
        this.triggerWin()
        return
      }
    }

    this.hudEmitClock += delta
    if (this.hudEmitClock >= 150) {
      this.hudEmitClock = 0
      this.emitHud()
    }

    if (DEBUG && this.debugText) {
      const fps = Math.round(this.game.loop.actualFps)
      const kmh = Math.round(this.currentSpeed * this.cfg.speed.kmhScale)
      let text = `FPS ${fps}  stickX ${this.pointerStickX.toFixed(2)}  stickY ${this.pointerStickY.toFixed(2)}  carX ${this.carX.toFixed(2)}  kmh ${kmh}  dist ${Math.round(this.stageDistance)}/${stage.distance}`
      for (const slot of this.sayesPool) {
        if (!slot.active) continue
        text += `\n${slot.type ?? '?'} ${slot.state} x${slot.x.toFixed(2)}->${slot.targetX.toFixed(2)} vx${slot.vx.toFixed(2)}`
      }
      for (const slot of this.trafficPool) {
        if (!slot.active) continue
        text += `\ntraffic ${slot.state} x${slot.x.toFixed(2)} lane${slot.laneIndex}`
      }
      for (const slot of this.microbusPool) {
        if (!slot.active) continue
        text += `\nmicrobus ${slot.state} x${slot.x.toFixed(2)}`
      }
      for (const slot of this.passengerPool) {
        if (!slot.active) continue
        text += `\npassenger ${slot.state} x${slot.x.toFixed(2)}->${slot.targetX.toFixed(2)}`
      }
      this.debugText.setText(text)
    }
  }
}
