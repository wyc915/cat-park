// 依 public/icon.svg 的圖形（128 座標）點陣化成 PNG，背景填滿方形（手機會自己裁圓角）
import { writeFileSync } from 'node:fs'
import { deflateSync } from 'node:zlib'

const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]
const BG = hex('#f6ead7'), FUR = hex('#e8a05a'), EYE = hex('#3a2e2a'), NOSE = hex('#e57a8a')

const inTri = (x, y, [a, b, c]) => {
  const s = (p, q, r) => (p[0] - r[0]) * (q[1] - r[1]) - (q[0] - r[0]) * (p[1] - r[1])
  const P = [x, y], d1 = s(P, a, b), d2 = s(P, b, c), d3 = s(P, c, a)
  return !((d1 < 0 || d2 < 0 || d3 < 0) && (d1 > 0 || d2 > 0 || d3 > 0))
}
const inCircle = (x, y, cx, cy, r) => (x - cx) ** 2 + (y - cy) ** 2 <= r * r

// 由上往下疊，回傳最上層顏色
function colorAt(x, y) {
  if (inTri(x, y, [[60, 78], [68, 78], [64, 83]])) return NOSE
  if (inCircle(x, y, 50, 66, 5) || inCircle(x, y, 78, 66, 5)) return EYE
  if (inCircle(x, y, 64, 70, 38)) return FUR
  if (inTri(x, y, [[30, 52], [38, 20], [58, 42]]) || inTri(x, y, [[98, 52], [90, 20], [70, 42]])) return FUR
  return BG
}

// 縮放：scale<1 時圖案縮到中間（maskable 安全區）
function render(size, scale = 1) {
  const SS = 4, raw = Buffer.alloc(size * (size * 3 + 1))
  for (let py = 0; py < size; py++) {
    raw[py * (size * 3 + 1)] = 0
    for (let px = 0; px < size; px++) {
      let r = 0, g = 0, b = 0
      for (let sy = 0; sy < SS; sy++) for (let sx = 0; sx < SS; sx++) {
        const u = ((px + (sx + 0.5) / SS) / size) * 128, v = ((py + (sy + 0.5) / SS) / size) * 128
        const c = colorAt(64 + (u - 64) / scale, 64 + (v - 64) / scale)
        r += c[0]; g += c[1]; b += c[2]
      }
      const o = py * (size * 3 + 1) + 1 + px * 3, n = SS * SS
      raw[o] = Math.round(r / n); raw[o + 1] = Math.round(g / n); raw[o + 2] = Math.round(b / n)
    }
  }
  return png(size, raw)
}

const crcTable = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0 })
const crc = (buf) => { let c = 0xffffffff; for (const b of buf) c = crcTable[(c ^ b) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0 }
function chunk(type, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length)
  const td = Buffer.concat([Buffer.from(type), data]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td))
  return Buffer.concat([len, td, c])
}
function png(size, raw) {
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(size, 0); ihdr.writeUInt32BE(size, 4); ihdr[8] = 8; ihdr[9] = 2
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))])
}

const out = process.argv[2]
writeFileSync(`${out}/apple-touch-icon.png`, render(180, 0.9))
writeFileSync(`${out}/icon-192.png`, render(192, 0.9))
writeFileSync(`${out}/icon-512.png`, render(512, 0.9))
writeFileSync(`${out}/icon-maskable-512.png`, render(512, 0.72))
console.log('done')
