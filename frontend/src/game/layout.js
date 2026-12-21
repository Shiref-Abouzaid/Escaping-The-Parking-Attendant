/**
 * Every value here is a percentage of the scene frame (the box the scene image
 * fills), not a pixel value, so it scales on any phone. Tweak these and the
 * dialogue box / input move or resize everywhere.
 *
 * The scene art puts the car door's dark interior in roughly the bottom 30%
 * of the image — that's why the box starts around 68%.
 */
export const LAYOUT_DEFAULTS = {
  dialogueBox: {
    top: '68%',
    bottom: '15%',
    left: '4%',
    right: '4%',
    padding: '3%',
  },
  inputRow: {
    bottom: '3%',
    left: '4%',
    right: '4%',
    height: '10%',
    gap: '2%',
  },
  topBar: {
    top: '0%',
    left: '0%',
    right: '0%',
    padding: '2.5%',
  },
}

/** Per-level overrides, merged on top of LAYOUT_DEFAULTS. Empty = use defaults. */
export const LAYOUT_OVERRIDES = {
  1: {},
  2: {},
  3: {},
}

function mergeLayout(base, override) {
  return {
    dialogueBox: { ...base.dialogueBox, ...(override.dialogueBox || {}) },
    inputRow: { ...base.inputRow, ...(override.inputRow || {}) },
    topBar: { ...base.topBar, ...(override.topBar || {}) },
  }
}

export function getLayoutForLevel(level) {
  return mergeLayout(LAYOUT_DEFAULTS, LAYOUT_OVERRIDES[level] || {})
}
