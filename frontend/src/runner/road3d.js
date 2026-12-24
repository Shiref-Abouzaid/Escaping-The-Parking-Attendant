/**
 * Pure helpers for the OutRun-style segment road — the projection math and
 * polygon fills from Jake Gordon's "javascript-racer", ported to Phaser
 * Graphics. No Phaser Scene state lives here; RunnerScene owns the camera.
 */

/** One straight/curve stretch repeated into a seamless, looped track. */
export function buildSegments(cfg) {
  const segments = []
  let index = 0

  function addSegment(curve) {
    segments.push({
      index,
      p1: { world: { x: 0, y: 0, z: index * cfg.segmentLength }, camera: {}, screen: {} },
      p2: { world: { x: 0, y: 0, z: (index + 1) * cfg.segmentLength }, camera: {}, screen: {} },
      curve,
      colorSet: Math.floor(index / cfg.rumbleLength) % 2 ? 'light' : 'dark',
      curveOffset: 0, // cached each render pass, read back when projecting sayes
    })
    index += 1
  }

  const n = cfg.curve.segmentsPerCurve
  const c = cfg.curve.maxCurve
  const pattern = [0, c, 0, -c, 0, c * 0.6, 0, -c * 0.6]
  for (const curveAmt of pattern) {
    for (let i = 0; i < n; i++) addSegment(curveAmt)
  }

  return segments
}

function polygon(g, x1, y1, x2, y2, x3, y3, x4, y4, color) {
  g.fillStyle(color, 1)
  g.beginPath()
  g.moveTo(x1, y1)
  g.lineTo(x2, y2)
  g.lineTo(x3, y3)
  g.lineTo(x4, y4)
  g.closePath()
  g.fillPath()
}

function rumbleWidth(projectedWidth, laneCount) {
  return projectedWidth / Math.max(6, 2 * laneCount)
}

function laneMarkerWidth(projectedWidth, laneCount) {
  return projectedWidth / Math.max(32, 8 * laneCount)
}

/** Draws one trapezoid road segment (sidewalk + rumble + road + lane dividers). */
export function drawSegment(g, canvasWidth, laneCount, p1, p2, colors) {
  const r1 = rumbleWidth(p1.screen.w, laneCount)
  const r2 = rumbleWidth(p2.screen.w, laneCount)

  g.fillStyle(colors.sidewalk, 1)
  g.fillRect(0, p2.screen.y, canvasWidth, Math.max(1, p1.screen.y - p2.screen.y))

  polygon(
    g,
    p1.screen.x - p1.screen.w - r1,
    p1.screen.y,
    p1.screen.x - p1.screen.w,
    p1.screen.y,
    p2.screen.x - p2.screen.w,
    p2.screen.y,
    p2.screen.x - p2.screen.w - r2,
    p2.screen.y,
    colors.rumble,
  )
  polygon(
    g,
    p1.screen.x + p1.screen.w + r1,
    p1.screen.y,
    p1.screen.x + p1.screen.w,
    p1.screen.y,
    p2.screen.x + p2.screen.w,
    p2.screen.y,
    p2.screen.x + p2.screen.w + r2,
    p2.screen.y,
    colors.rumble,
  )
  polygon(
    g,
    p1.screen.x - p1.screen.w,
    p1.screen.y,
    p1.screen.x + p1.screen.w,
    p1.screen.y,
    p2.screen.x + p2.screen.w,
    p2.screen.y,
    p2.screen.x - p2.screen.w,
    p2.screen.y,
    colors.road,
  )

  if (colors.lane) {
    const lanew1 = (p1.screen.w * 2) / laneCount
    const lanew2 = (p2.screen.w * 2) / laneCount
    const l1 = laneMarkerWidth(p1.screen.w, laneCount)
    const l2 = laneMarkerWidth(p2.screen.w, laneCount)
    let lanex1 = p1.screen.x - p1.screen.w + lanew1
    let lanex2 = p2.screen.x - p2.screen.w + lanew2
    for (let lane = 1; lane < laneCount; lane++) {
      polygon(
        g,
        lanex1 - l1 / 2,
        p1.screen.y,
        lanex1 + l1 / 2,
        p1.screen.y,
        lanex2 + l2 / 2,
        p2.screen.y,
        lanex2 - l2 / 2,
        p2.screen.y,
        colors.lane,
      )
      lanex1 += lanew1
      lanex2 += lanew2
    }
  }
}

export function colorPalette(colors) {
  return {
    dark: { road: colors.roadDark, sidewalk: colors.sidewalkDark, rumble: colors.rumbleDark, lane: null },
    light: { road: colors.roadLight, sidewalk: colors.sidewalkLight, rumble: colors.rumbleLight, lane: colors.laneLight },
  }
}
