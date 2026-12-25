/**
 * Minimal GIF89a decoder: parses frames into RGBA pixel buffers with their
 * own delay, so an animated GIF can be driven by our own game clock instead
 * of relying on the browser's native <img> animation timer — which this
 * project found to silently freeze at frame 1 once a Phaser WebGL canvas is
 * also running on the page. No dependency, no DOM, just bytes in, frames out.
 */

class ByteReader {
  constructor(bytes) {
    this.bytes = bytes
    this.pos = 0
  }
  u8() {
    return this.bytes[this.pos++]
  }
  u16() {
    const v = this.bytes[this.pos] | (this.bytes[this.pos + 1] << 8)
    this.pos += 2
    return v
  }
  bytesN(n) {
    const v = this.bytes.subarray(this.pos, this.pos + n)
    this.pos += n
    return v
  }
  skipSubBlocks() {
    for (let size = this.u8(); size !== 0; size = this.u8()) this.pos += size
  }
  readSubBlocks() {
    const chunks = []
    for (let size = this.u8(); size !== 0; size = this.u8()) {
      chunks.push(this.bytesN(size))
    }
    let total = 0
    for (const c of chunks) total += c.length
    const out = new Uint8Array(total)
    let offset = 0
    for (const c of chunks) {
      out.set(c, offset)
      offset += c.length
    }
    return out
  }
}

function readColorTable(reader, count) {
  const table = new Uint8Array(count * 3)
  table.set(reader.bytesN(count * 3))
  return table
}

/** GIF-flavored LZW: codes start at minCodeSize+1 bits, clear/end codes
 * reserved, dictionary grows until it hits 12 bits then a clear resets it. */
function lzwDecode(minCodeSize, data, pixelCount) {
  const clearCode = 1 << minCodeSize
  const endCode = clearCode + 1
  const out = new Uint8Array(pixelCount)
  let outPos = 0

  let dict, codeSize, nextCode
  const resetDict = () => {
    dict = []
    for (let i = 0; i < clearCode; i++) dict.push([i])
    dict.push(null) // clear
    dict.push(null) // end
    codeSize = minCodeSize + 1
    nextCode = clearCode + 2
  }
  resetDict()

  let bitBuffer = 0
  let bitCount = 0
  let dataPos = 0
  let prevCode = null

  const nextCodeValue = () => {
    while (bitCount < codeSize) {
      if (dataPos >= data.length) return endCode
      bitBuffer |= data[dataPos++] << bitCount
      bitCount += 8
    }
    const code = bitBuffer & ((1 << codeSize) - 1)
    bitBuffer >>= codeSize
    bitCount -= codeSize
    return code
  }

  for (;;) {
    const code = nextCodeValue()
    if (code === clearCode) {
      resetDict()
      prevCode = null
      continue
    }
    if (code === endCode) break

    let entry
    if (code < dict.length && dict[code]) {
      entry = dict[code]
    } else if (code === nextCode && prevCode !== null) {
      entry = dict[prevCode].concat([dict[prevCode][0]])
    } else {
      break // corrupt stream — stop rather than throw
    }

    for (let i = 0; i < entry.length && outPos < pixelCount; i++) out[outPos++] = entry[i]

    if (prevCode !== null) {
      dict.push(dict[prevCode].concat([entry[0]]))
      nextCode++
      if (nextCode === 1 << codeSize && codeSize < 12) codeSize++
    }
    prevCode = code
    if (outPos >= pixelCount) break
  }

  return out
}

/** Decodes a GIF ArrayBuffer into { width, height, frames: [{ data, delayMs }] },
 * `data` a Uint8ClampedArray of RGBA bytes, width*height*4 long, representing the
 * fully-composited canvas state at that point (disposal methods already applied). */
export function decodeGif(arrayBuffer) {
  const reader = new ByteReader(new Uint8Array(arrayBuffer))
  const header = String.fromCharCode(...reader.bytesN(6))
  if (header !== 'GIF87a' && header !== 'GIF89a') throw new Error('not a GIF')

  const width = reader.u16()
  const height = reader.u16()
  const packed = reader.u8()
  const gctFlag = (packed & 0x80) !== 0
  const gctSize = 2 << (packed & 0x07)
  reader.u8() // background color index
  reader.u8() // pixel aspect ratio
  const globalColorTable = gctFlag ? readColorTable(reader, gctSize) : null

  const frames = []
  // Persistent canvas the frames composite onto, per the disposal rules.
  const canvas = new Uint8ClampedArray(width * height * 4)
  let savedRegion = null // { x, y, w, h, data } for "restore to previous"
  let pendingDelayMs = 100
  let pendingTransparentIndex = -1
  let pendingDisposal = 0

  for (;;) {
    const blockType = reader.u8()
    if (blockType === undefined || blockType === 0x3b) break // trailer / EOF

    if (blockType === 0x21) {
      const label = reader.u8()
      if (label === 0xf9) {
        reader.u8() // block size, always 4
        const gcePacked = reader.u8()
        pendingDisposal = (gcePacked >> 2) & 0x07
        const transparentFlag = (gcePacked & 0x01) !== 0
        const delayCs = reader.u16()
        pendingDelayMs = delayCs > 0 ? delayCs * 10 : 100
        const transparentIndex = reader.u8()
        pendingTransparentIndex = transparentFlag ? transparentIndex : -1
        reader.u8() // block terminator
      } else {
        reader.skipSubBlocks()
      }
      continue
    }

    if (blockType === 0x2c) {
      const left = reader.u16()
      const top = reader.u16()
      const w = reader.u16()
      const h = reader.u16()
      const imgPacked = reader.u8()
      const localCtFlag = (imgPacked & 0x80) !== 0
      const interlaced = (imgPacked & 0x40) !== 0
      const localCtSize = 2 << (imgPacked & 0x07)
      const colorTable = localCtFlag ? readColorTable(reader, localCtSize) : globalColorTable

      const minCodeSize = reader.u8()
      const lzwData = reader.readSubBlocks()
      const indices = lzwDecode(minCodeSize, lzwData, w * h)

      // "Restore to previous" needs the pre-draw state of the region a
      // disposal-3 frame is about to touch, saved before we draw onto it.
      if (pendingDisposal === 3) {
        savedRegion = { x: left, y: top, w, h, data: new Uint8ClampedArray(w * h * 4) }
        for (let row = 0; row < h; row++) {
          const srcOffset = ((top + row) * width + left) * 4
          const dstOffset = row * w * 4
          savedRegion.data.set(canvas.subarray(srcOffset, srcOffset + w * 4), dstOffset)
        }
      } else {
        savedRegion = null
      }

      const deinterlaceRow = (row) => {
        if (!interlaced) return row
        // Interlaced GIF row order: every 8th starting at 0, every 8th at 4,
        // every 4th at 2, every 2nd at 1 — the classic four-pass scheme.
        if (row < Math.ceil(h / 8)) return row * 8
        if (row < Math.ceil(h / 8) + Math.ceil((h - 4) / 8)) return (row - Math.ceil(h / 8)) * 8 + 4
        if (row < Math.ceil(h / 8) + Math.ceil((h - 4) / 8) + Math.ceil((h - 2) / 4)) {
          return (row - Math.ceil(h / 8) - Math.ceil((h - 4) / 8)) * 4 + 2
        }
        return (row - Math.ceil(h / 8) - Math.ceil((h - 4) / 8) - Math.ceil((h - 2) / 4)) * 2 + 1
      }

      for (let srcRow = 0; srcRow < h; srcRow++) {
        const destRow = deinterlaceRow(srcRow)
        for (let col = 0; col < w; col++) {
          const idx = indices[srcRow * w + col]
          if (idx === pendingTransparentIndex) continue // leaves the canvas pixel as-is
          const cx = left + col
          const cy = top + destRow
          if (cx >= width || cy >= height) continue
          const canvasOffset = (cy * width + cx) * 4
          const tableOffset = idx * 3
          canvas[canvasOffset] = colorTable[tableOffset]
          canvas[canvasOffset + 1] = colorTable[tableOffset + 1]
          canvas[canvasOffset + 2] = colorTable[tableOffset + 2]
          canvas[canvasOffset + 3] = 255
        }
      }

      frames.push({ data: canvas.slice(), delayMs: pendingDelayMs })

      if (pendingDisposal === 2) {
        // Restore to background (transparent) for next frame's compositing base.
        for (let row = 0; row < h; row++) {
          const offset = ((top + row) * width + left) * 4
          canvas.fill(0, offset, offset + w * 4)
        }
      } else if (pendingDisposal === 3 && savedRegion) {
        for (let row = 0; row < savedRegion.h; row++) {
          const dstOffset = ((savedRegion.y + row) * width + savedRegion.x) * 4
          const srcOffset = row * savedRegion.w * 4
          canvas.set(savedRegion.data.subarray(srcOffset, srcOffset + savedRegion.w * 4), dstOffset)
        }
      }

      pendingDisposal = 0
      pendingTransparentIndex = -1
      continue
    }

    // Unknown block type — bail rather than loop forever on a corrupt file.
    break
  }

  return { width, height, frames }
}
