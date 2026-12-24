import { deflateSync } from "node:zlib"

function crc32(buf: Uint8Array): number {
  let crc = 0xffffffff
  for (const byte of buf) {
    crc ^= byte
    for (let i = 0; i < 8; i++) {
      crc = (crc >>> 1) ^ (0xedb88320 & -(crc & 1))
    }
  }
  return (crc ^ 0xffffffff) >>> 0
}

function chunk(type: string, data: Uint8Array): Uint8Array {
  const out = new Uint8Array(12 + data.length)
  const view = new DataView(out.buffer)
  view.setUint32(0, data.length)
  for (let i = 0; i < 4; i++) out[4 + i] = type.charCodeAt(i)
  out.set(data, 8)
  view.setUint32(8 + data.length, crc32(out.subarray(4, 8 + data.length)))
  return out
}

const GLYPH = [
  "11110",
  "10001",
  "10001",
  "11110",
  "10001",
  "10001",
  "11110",
]

export function makeIcon(size: number): Uint8Array {
  const raw = new Uint8Array(size * (1 + size * 4))
  const scale = size / 64
  const gx = Math.floor(16 * scale)
  const gy = Math.floor(12 * scale)
  const gw = Math.floor(5 * scale)
  const gh = Math.floor(7 * scale)

  for (let y = 0; y < size; y++) {
    const row = y * (1 + size * 4)
    raw[row] = 0
    for (let x = 0; x < size; x++) {
      const p = row + 1 + x * 4
      const inGlyph =
        x >= gx &&
        x < gx + gw &&
        y >= gy &&
        y < gy + gh &&
        GLYPH[Math.floor((y - gy) / (gh / 7))]?.[Math.floor((x - gx) / (gw / 5))] === "1"

      if (inGlyph) {
        raw[p] = 0x04
        raw[p + 1] = 0x14
        raw[p + 2] = 0x0a
        raw[p + 3] = 0xff
      } else if (x + y > size * 1.45) {
        raw[p] = 0x15
        raw[p + 1] = 0x74
        raw[p + 2] = 0xad
        raw[p + 3] = 0xff
      } else {
        raw[p] = 0x3e
        raw[p + 1] = 0xc7
        raw[p + 2] = 0x45
        raw[p + 3] = 0xff
      }
    }
  }

  const ihdr = new Uint8Array(13)
  const ihdrView = new DataView(ihdr.buffer)
  ihdrView.setUint32(0, size)
  ihdrView.setUint32(4, size)
  ihdr[8] = 8
  ihdr[9] = 6

  return new Uint8Array([
    137, 80, 78, 71, 13, 10, 26, 10,
    ...chunk("IHDR", ihdr),
    ...chunk("IDAT", deflateSync(raw)),
    ...chunk("IEND", new Uint8Array()),
  ])
}
