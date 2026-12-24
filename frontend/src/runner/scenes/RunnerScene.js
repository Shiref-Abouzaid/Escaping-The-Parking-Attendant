import Phaser from 'phaser'
import { RUNNER_CONFIG, CANVAS_WIDTH, CANVAS_HEIGHT } from '../runnerConfig.js'
import { EventBus } from '../EventBus.js'

const DEBUG = new URLSearchParams(window.location.search).get('debug') === '1'

/** Simple center/size AABB overlap test — every hitbox here is an axis-aligned rectangle. */
function overlaps(ax, ay, aw, ah, bx, by, bw, bh) {
  return Math.abs(ax - bx) < (aw + bw) / 2 && Math.abs(ay - by) < (ah + bh) / 2
}

export class RunnerScene extends Phaser.Scene {
  constructor() {
    super('Runner')
  }

  create() {
    const cfg = RUNNER_CONFIG
    this.cfg = cfg

    this.roadWidth = CANVAS_WIDTH * cfg.road.widthPct
    this.roadLeft = (CANVAS_WIDTH - this.roadWidth) / 2
    this.roadRight = CANVAS_WIDTH - this.roadLeft

    this.wallet = cfg.wallet.start
    this.knocked = 0
    this.stageIndex = 0
    this.stageElapsed = 0
    this.spawnTimer = 400
    this.carX = CANVAS_WIDTH / 2
    this.carVX = 0
    this.carY = CANVAS_HEIGHT * cfg.car.y
    this.leftHeld = false
    this.rightHeld = false
    this.invincibleUntil = 0
    this.gameOver = false
    this.animClock = 0
    this.animIndex = 0
    this.hudEmitClock = 0

    this.carFrontZoneY = this.carY - cfg.car.height / 2 + cfg.car.frontZoneHeightPct * cfg.car.height / 2
    this.carFrontZoneH = cfg.car.frontZoneHeightPct * cfg.car.height
    this.sideZoneW = cfg.car.sideZoneWidthPct * cfg.car.width
    this.sideZoneH = cfg.car.height - this.carFrontZoneH

    this.buildBackground()
    this.buildCar()
    this.buildPool()
    this.setupInput()
    this.setupEventBusListeners()

    this.startStage(0)
    this.emitHud()

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, this.handleShutdown, this)
  }

  buildBackground() {
    const cfg = this.cfg.road
    const g = (x, w, color) => this.add.rectangle(x, CANVAS_HEIGHT / 2, w, CANVAS_HEIGHT, color).setOrigin(0.5)

    g(this.roadLeft / 2, this.roadLeft, cfg.sidewalkColor)
    g(this.roadRight + (CANVAS_WIDTH - this.roadRight) / 2, CANVAS_WIDTH - this.roadRight, cfg.sidewalkColor)
    g(CANVAS_WIDTH / 2, this.roadWidth, cfg.color)

    if (DEBUG) {
      this.add
        .rectangle(CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2, this.roadWidth, CANVAS_HEIGHT)
        .setStrokeStyle(2, 0xffffff, 0.5)
    }

    const lineCount = Math.max(0, cfg.laneCount - 1)
    const step = (cfg.dashHeight + cfg.dashGapHeight) || 1
    const perLine = Math.ceil(CANVAS_HEIGHT / step) + 2
    this.dashCycleHeight = perLine * step
    this.dashes = []
    for (let line = 0; line < lineCount; line++) {
      const lineX = this.roadLeft + (this.roadWidth * (line + 1)) / cfg.laneCount
      for (let i = 0; i < perLine; i++) {
        const y = i * step - step
        const rect = this.add.rectangle(lineX, y, cfg.dashWidth, cfg.dashHeight, cfg.dashColor)
        this.dashes.push({ rect, x: lineX, y })
      }
    }
  }

  buildCar() {
    const cfg = this.cfg.car
    this.carBody = this.add.rectangle(this.carX, this.carY, cfg.width, cfg.height, cfg.colorShades[0])
    this.frontZoneRect = this.add.rectangle(this.carX, this.carFrontZoneY, cfg.width, this.carFrontZoneH, cfg.frontZoneColor)
    this.leftZoneRect = this.add.rectangle(
      this.carX - cfg.width / 2 + this.sideZoneW / 2,
      this.carY + this.carFrontZoneH / 2,
      this.sideZoneW,
      this.sideZoneH,
      cfg.sideZoneColor,
    )
    this.rightZoneRect = this.add.rectangle(
      this.carX + cfg.width / 2 - this.sideZoneW / 2,
      this.carY + this.carFrontZoneH / 2,
      this.sideZoneW,
      this.sideZoneH,
      cfg.sideZoneColor,
    )
    if (DEBUG) {
      for (const r of [this.carBody, this.frontZoneRect, this.leftZoneRect, this.rightZoneRect]) {
        r.setStrokeStyle(2, 0xffffff, 0.9)
      }
    }
  }

  buildPool() {
    const cfg = this.cfg.sayes
    this.sayesPool = []
    for (let i = 0; i < cfg.poolSize; i++) {
      const rect = this.add.rectangle(-999, -999, cfg.width, cfg.height, 0xffffff)
      rect.setVisible(false)
      if (DEBUG) rect.setStrokeStyle(2, 0xffffff, 0.9)
      this.sayesPool.push({ rect, active: false, state: 'idle', type: null, x: 0, y: 0, vx: 0, vy: 0 })
    }
  }

  setupInput() {
    this.keys = this.input.keyboard.addKeys('LEFT,RIGHT,A,D')
  }

  setupEventBusListeners() {
    this.onSteer = ({ dir, held }) => {
      if (dir === 'left') this.leftHeld = held
      if (dir === 'right') this.rightHeld = held
    }
    EventBus.on('steer', this.onSteer)
  }

  handleShutdown() {
    EventBus.off('steer', this.onSteer)
  }

  startStage(index) {
    this.stageIndex = index
    this.stageElapsed = 0
    this.spawnTimer = 400
    const stage = this.cfg.stages[index]
    EventBus.emit('stage-banner', stage.bannerText)
    this.emitHud()
  }

  emitHud() {
    const stages = this.cfg.stages
    const totalDuration = stages.reduce((sum, s) => sum + s.durationMs, 0)
    const completedDuration = stages.slice(0, this.stageIndex).reduce((sum, s) => sum + s.durationMs, 0)
    const progress = Math.min(1, (completedDuration + this.stageElapsed) / totalDuration)
    EventBus.emit('hud', {
      wallet: this.wallet,
      knocked: this.knocked,
      stageIndex: this.stageIndex,
      stageName: stages[this.stageIndex].name,
      progress,
    })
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
  }

  spawnSayes(forceSide) {
    const stage = this.cfg.stages[this.stageIndex]
    const typeDef = this.cfg.sayesTypes[stage.sayesType]
    const slot = this.acquireSayes()
    if (!slot) return

    const side = forceSide || (Math.random() < 0.5 ? 'left' : 'right')
    const spawnY = CANVAS_HEIGHT * this.cfg.sayes.spawnYPct
    const spawnX =
      side === 'left'
        ? this.roadLeft - this.cfg.sayes.sidewalkMarginPx
        : this.roadRight + this.cfg.sayes.sidewalkMarginPx

    const targetY = this.carFrontZoneY
    let targetX = this.carX
    if (stage.aimMode === 'lead') {
      const travelTime = Math.abs(targetY - spawnY) / typeDef.speed
      targetX = Phaser.Math.Clamp(this.carX + this.carVX * travelTime, this.roadLeft + 10, this.roadRight - 10)
    }

    const dx = targetX - spawnX
    const dy = targetY - spawnY
    const dist = Math.hypot(dx, dy) || 1

    slot.active = true
    slot.state = 'running'
    slot.type = stage.sayesType
    slot.x = spawnX
    slot.y = spawnY
    slot.vx = (dx / dist) * typeDef.speed
    slot.vy = (dy / dist) * typeDef.speed
    slot.rect.setPosition(spawnX, spawnY)
    slot.rect.setFillStyle(typeDef.colorShades[0])
    slot.rect.setAlpha(1)
    slot.rect.setAngle(0)
    slot.rect.setVisible(true)
  }

  updateSpawning(delta) {
    if (this.gameOver) return
    this.spawnTimer -= delta
    if (this.spawnTimer > 0) return
    const stage = this.cfg.stages[this.stageIndex]
    this.spawnTimer = stage.spawnIntervalMs
    const firstSide = Math.random() < 0.5 ? 'left' : 'right'
    this.spawnSayes(firstSide)
    if (Math.random() < stage.doubleSpawnChance) {
      this.spawnSayes(firstSide === 'left' ? 'right' : 'left')
    }
  }

  knockSayes(slot) {
    slot.state = 'knocked'
    this.knocked += 1
    this.emitHud()
    slot.rect.setFillStyle(0xffffff)
    this.time.delayedCall(this.cfg.knockedFlashMs, () => {
      if (!slot.active) return
      const dir = slot.x < this.carX ? -1 : 1
      this.tweens.add({
        targets: slot.rect,
        x: slot.rect.x + dir * 260,
        y: slot.rect.y - 90,
        angle: 540,
        alpha: 0,
        duration: this.cfg.knockedSpinMs,
        onComplete: () => this.releaseSayes(slot),
      })
    })
  }

  catchPlayer(slot) {
    const now = this.time.now
    if (now >= this.invincibleUntil) {
      this.wallet = Math.max(0, this.wallet - this.cfg.wallet.penalty)
      this.invincibleUntil = now + this.cfg.invincibilityMs
      EventBus.emit('catch-popup')
      this.emitHud()
      if (this.wallet <= 0) {
        this.triggerLose()
      }
    }
    slot.state = 'caught'
    this.tweens.add({
      targets: slot.rect,
      alpha: 0,
      duration: this.cfg.caughtFadeMs,
      onComplete: () => this.releaseSayes(slot),
    })
  }

  updateSayes(dt) {
    const sw = this.cfg.sayes.width
    const sh = this.cfg.sayes.height
    const carHalfW = this.cfg.car.width / 2

    for (const slot of this.sayesPool) {
      if (!slot.active || slot.state !== 'running') continue
      slot.x += slot.vx * dt
      slot.y += slot.vy * dt
      slot.rect.setPosition(slot.x, slot.y)

      if (overlaps(slot.x, slot.y, sw, sh, this.carX, this.carFrontZoneY, this.cfg.car.width, this.carFrontZoneH)) {
        this.knockSayes(slot)
        continue
      }
      const leftZoneX = this.carX - carHalfW + this.sideZoneW / 2
      const rightZoneX = this.carX + carHalfW - this.sideZoneW / 2
      const zoneY = this.carY + this.carFrontZoneH / 2
      if (
        overlaps(slot.x, slot.y, sw, sh, leftZoneX, zoneY, this.sideZoneW, this.sideZoneH) ||
        overlaps(slot.x, slot.y, sw, sh, rightZoneX, zoneY, this.sideZoneW, this.sideZoneH)
      ) {
        this.catchPlayer(slot)
        continue
      }
      if (slot.y > CANVAS_HEIGHT + sh || slot.x < -sw * 2 || slot.x > CANVAS_WIDTH + sw * 2) {
        this.releaseSayes(slot)
      }
    }
  }

  updateCar(dt) {
    const cfg = this.cfg.car
    const left = this.leftHeld || this.keys.LEFT.isDown || this.keys.A.isDown
    const right = this.rightHeld || this.keys.RIGHT.isDown || this.keys.D.isDown

    if (left && !right) this.carVX -= cfg.steerAccel * dt
    else if (right && !left) this.carVX += cfg.steerAccel * dt
    else if (this.carVX > 0) this.carVX = Math.max(0, this.carVX - cfg.friction * dt)
    else if (this.carVX < 0) this.carVX = Math.min(0, this.carVX + cfg.friction * dt)

    this.carVX = Phaser.Math.Clamp(this.carVX, -cfg.maxSteerSpeed, cfg.maxSteerSpeed)
    this.carX += this.carVX * dt

    const halfW = cfg.width / 2
    const minX = this.roadLeft + halfW + cfg.roadMarginPx
    const maxX = this.roadRight - halfW - cfg.roadMarginPx
    if (this.carX < minX) {
      this.carX = minX
      this.carVX = 0
    } else if (this.carX > maxX) {
      this.carX = maxX
      this.carVX = 0
    }

    this.carBody.setPosition(this.carX, this.carY)
    this.frontZoneRect.setPosition(this.carX, this.carFrontZoneY)
    this.leftZoneRect.setPosition(this.carX - halfW + this.sideZoneW / 2, this.carY + this.carFrontZoneH / 2)
    this.rightZoneRect.setPosition(this.carX + halfW - this.sideZoneW / 2, this.carY + this.carFrontZoneH / 2)

    const blinking = this.time.now < this.invincibleUntil
    const visible = !blinking || Math.floor(this.time.now / this.cfg.invincibilityBlinkMs) % 2 === 0
    this.carBody.setVisible(visible)
    this.frontZoneRect.setVisible(visible)
    this.leftZoneRect.setVisible(visible)
    this.rightZoneRect.setVisible(visible)
  }

  updateRoad(dt) {
    const stage = this.cfg.stages[this.stageIndex]
    const speed = this.cfg.road.baseScrollSpeed * stage.roadSpeedMult
    for (const d of this.dashes) {
      d.y += speed * dt
      if (d.y - this.cfg.road.dashHeight / 2 > CANVAS_HEIGHT) {
        d.y -= this.dashCycleHeight
      }
      d.rect.setPosition(d.x, d.y)
    }
  }

  updateAnim(dt) {
    this.animClock += dt * 1000
    if (this.animClock < this.cfg.animFrameMs) return
    this.animClock = 0
    this.animIndex += 1
    const carShades = this.cfg.car.colorShades
    this.carBody.setFillStyle(carShades[this.animIndex % carShades.length])
    for (const slot of this.sayesPool) {
      if (!slot.active || slot.state !== 'running') continue
      const shades = this.cfg.sayesTypes[slot.type].colorShades
      slot.rect.setFillStyle(shades[this.animIndex % shades.length])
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
    EventBus.emit('win', { money: this.wallet, knocked: this.knocked })
  }

  update(time, delta) {
    if (this.gameOver) return
    const dt = Math.min(delta, 50) / 1000 // clamp a huge delta (e.g. tab just became visible again)

    this.updateCar(dt)
    this.updateRoad(dt)
    this.updateAnim(dt)
    this.updateSpawning(delta)
    this.updateSayes(dt)

    this.stageElapsed += delta
    const stage = this.cfg.stages[this.stageIndex]
    if (this.stageElapsed >= stage.durationMs) {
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
  }
}
