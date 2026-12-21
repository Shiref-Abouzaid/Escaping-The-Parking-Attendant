// Builds the 9-slice pixel-art border sprite described in the restyle brief:
// a 5x5 stepped corner per corner (K outline, F fill, W shine, D depth, . transparent),
// with the straight edge strips derived from the steady-state column/row of each
// corner so they tile seamlessly. One shared pixel map drives every color variant,
// so there is exactly one place that encodes the actual shape.
//
// K K K . .      (top-right corner, for reference)
// F F F K .
// F F F F K
// F F F F K
// F F F F K

const TOP_LEFT = [
  ['.', '.', 'K', 'K', 'K'],
  ['.', 'K', 'F', 'F', 'F'],
  ['K', 'F', 'W', 'W', 'F'],
  ['K', 'F', 'W', 'F', 'F'],
  ['K', 'F', 'F', 'F', 'F'],
]

const TOP_RIGHT = [
  ['K', 'K', 'K', '.', '.'],
  ['F', 'F', 'F', 'K', '.'],
  ['F', 'F', 'F', 'F', 'K'],
  ['F', 'F', 'F', 'F', 'K'],
  ['F', 'F', 'F', 'F', 'K'],
]

const BOTTOM_LEFT = [
  ['K', 'F', 'F', 'F', 'F'],
  ['K', 'F', 'F', 'F', 'F'],
  ['K', 'D', 'D', 'D', 'D'],
  ['.', 'K', 'D', 'D', 'D'],
  ['.', '.', 'K', 'K', 'K'],
]

const BOTTOM_RIGHT = [
  ['F', 'F', 'F', 'F', 'K'],
  ['F', 'F', 'F', 'W', 'K'],
  ['D', 'D', 'D', 'D', 'K'],
  ['D', 'D', 'D', 'K', '.'],
  ['K', 'K', 'K', '.', '.'],
]

// One strip each, taken from the steady-state column/row deep inside the
// matching corner (i.e. far from the staircase), so corner and edge line up.
const TOP_EDGE = ['K', 'F', 'F', 'F', 'F'] // one column, top -> bottom
const BOTTOM_EDGE = ['F', 'F', 'D', 'D', 'K'] // one column, top -> bottom
const LEFT_EDGE = ['K', 'F', 'F', 'F', 'F'] // one row, left -> right
const RIGHT_EDGE = ['F', 'F', 'F', 'F', 'K'] // one row, left -> right

const CORNER = 5
const GAP = 2 // width/height of the plain repeating strip between corners
const SIZE = CORNER * 2 + GAP // 12, the sprite's full intrinsic width/height

function cell(x, y, role, colors) {
  if (role === '.') return ''
  return `<rect x="${x}" y="${y}" width="1" height="1" fill="${colors[role]}"/>`
}

function paintGrid(grid, offsetX, offsetY, colors) {
  let out = ''
  for (let row = 0; row < grid.length; row++) {
    for (let col = 0; col < grid[row].length; col++) {
      out += cell(offsetX + col, offsetY + row, grid[row][col], colors)
    }
  }
  return out
}

function paintColumn(pattern, x, yOffset, colors) {
  let out = ''
  pattern.forEach((role, i) => {
    out += cell(x, yOffset + i, role, colors)
  })
  return out
}

function paintRow(pattern, y, xOffset, colors) {
  let out = ''
  pattern.forEach((role, i) => {
    out += cell(xOffset + i, y, role, colors)
  })
  return out
}

/**
 * Renders the 12x12 border-only sprite (corners + edges; the center is left
 * empty on purpose so the element's own `background` provides the flat fill)
 * as a `url("data:image/svg+xml,...")` ready for `border-image-source`.
 */
export function buildPixelFrame({ outline, fill, fillDark, shine }) {
  const colors = { K: outline, F: fill, D: fillDark, W: shine }
  let body = ''
  body += paintGrid(TOP_LEFT, 0, 0, colors)
  body += paintGrid(TOP_RIGHT, SIZE - CORNER, 0, colors)
  body += paintGrid(BOTTOM_LEFT, 0, SIZE - CORNER, colors)
  body += paintGrid(BOTTOM_RIGHT, SIZE - CORNER, SIZE - CORNER, colors)
  for (let x = CORNER; x < SIZE - CORNER; x++) {
    body += paintColumn(TOP_EDGE, x, 0, colors)
    body += paintColumn(BOTTOM_EDGE, x, SIZE - CORNER, colors)
  }
  for (let y = CORNER; y < SIZE - CORNER; y++) {
    body += paintRow(LEFT_EDGE, y, 0, colors)
    body += paintRow(RIGHT_EDGE, y, SIZE - CORNER, colors)
  }
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" width="${SIZE}" height="${SIZE}" ` +
    `viewBox="0 0 ${SIZE} ${SIZE}" shape-rendering="crispEdges">${body}</svg>`
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`
}

export const PIXEL_FRAME_SLICE = CORNER

export const PIXEL_FRAME_COLORS = {
  peach: { outline: '#1b1626', fill: '#ffc56e', fillDark: '#bf9453', shine: '#ffffff' },
  sky: { outline: '#1b1626', fill: '#6cc8f2', fillDark: '#5196b6', shine: '#ffffff' },
  pink: { outline: '#1b1626', fill: '#f27faf', fillDark: '#b65f83', shine: '#ffffff' },
  purple: { outline: '#1b1626', fill: '#b07be8', fillDark: '#845cae', shine: '#ffffff' },
  panel: { outline: '#1b1626', fill: '#2a2140', fillDark: '#201930', shine: '#ffffff' },
  disabled: { outline: '#1b1626', fill: '#b9b4c7', fillDark: '#8b8795', shine: '#ffffff' },
  // Not one of the brief's 4 action colors; used only for the pre-existing
  // dev/error banners, which were already red before this restyle.
  red: { outline: '#1b1626', fill: '#c13b3b', fillDark: '#912c2c', shine: '#ffffff' },
}

/** Injects one --pk-frame-<name> custom property per variant onto :root, once. */
export function installPixelFrames() {
  if (typeof document === 'undefined') return
  const root = document.documentElement
  for (const [name, colors] of Object.entries(PIXEL_FRAME_COLORS)) {
    root.style.setProperty(`--pk-frame-${name}`, buildPixelFrame(colors))
  }
}
