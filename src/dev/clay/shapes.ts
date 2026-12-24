// 進階造型：花、蝴蝶結、可頌、淋醬、紙袋……很多商品共用
import { shade, type Clay, type P2, type V3 } from './kit'

export const HP = Math.PI / 2
/** 蝴蝶結：左右兩片鼓鼓的緞帶，靠近結的地方有抓皺 */
export function bow(c: Clay, col: string, knot: string, k = 1, tails = true) {
  c.at({ p: [0, 0.6 * k, 0], s: k }, (g) => {
    for (const s of [-1, 1]) {
      if (tails) g.at({ r: [0, 0, s * 0.42] }, (d) => { d.slab([[-0.1, 0], [0.1, 0], [0.2, -0.78], [0, -0.64], [-0.2, -0.78]], 0.08, shade(col, -0.08), [0, 0, -0.14], { up: true, curve: false, bevel: 0.03 }); d.box(0.02, 0.5, 0.02, shade(col, -0.2), [0, -0.3, -0.06], { rad: 0.008 }) })
      g.at({ r: [HP, 0, 0] }, (d) => d.skin((u, v) => {
        const w = 0.44 * Math.pow(Math.sin(Math.PI * Math.pow(u, 1.55)), 0.62) + 0.1 * (1 - u) * Math.min(1, u * 12), a = v * Math.PI * 2, f = 1 + 0.2 * Math.cos(a * 9) * Math.pow(1 - u, 2.2) * Math.min(1, u * 8)
        return [s * (0.04 + u * 1.02), Math.sin(a) * w * 0.42 * f, -Math.cos(a) * w - 0.07 * u]
      }, col, { gloss: 0.25 }, 48, 96))
      // 緞帶開口的暗面與縫線
      g.ball(1, shade(col, -0.26), [s * 0.79, 0.07, 0.125], { s: [0.17, 0.2, 0.075] })
      for (const y of [-0.1, 0.03, 0.16]) g.taper([[s * 0.13, y * 0.35, 0.13], [s * 0.28, y * 0.8, 0.165], [s * 0.45, y * 1.2, 0.19]], 0.013, shade(col, -0.18), (t) => Math.sin(Math.PI * Math.min(1, t * 0.9 + 0.1)))
    }
    g.puff(0.34, 0.42, 0.34, knot, [0, 0, 0.05], { gloss: 0.25 })
    for (const x of [-0.06, 0.06]) g.taper([[x, 0.15, 0.17], [x * 1.3, 0, 0.215], [x, -0.15, 0.17]], 0.011, shade(knot, -0.18), (t) => Math.sin(Math.PI * t))
  })
}
/** 花瓣一圈，面向 +z */
export const petals = (c: Clay, n: number, R: number, col: string, mid: string, o: { w?: number; l?: number; z?: number; tilt?: number; bend?: number; dots?: boolean } = {}) => c.at({ r: [HP, 0, 0], p: [0, 0, o.z ?? 0] }, (d) => {
  for (let i = 0; i < n; i++) d.at({ r: [0, (i / n) * Math.PI * 2, 0], p: [0, (i % 2) * 0.012, 0] }, (e) => e.blade(R + (o.l ?? R * 0.75), (o.w ?? R * 0.5) * 1.12, i % 2 ? col : shade(col, 0.07), [0, 0, 0], { r: [0, 0, o.tilt ?? 0.22], bend: o.bend ?? -0.12, cup: 0.3, th: 0.014, mid: 0.62, blunt: 0.62 }))
  d.ball(R * 0.42, mid, [0, 0.03, 0], { s: [1, 0.55, 1] })
  if (o.dots !== false) for (let i = 0; i < 14; i++) { const a = i * 2.4, q = R * 0.1 * Math.sqrt(i); d.ball(R * 0.055, shade(mid, i % 2 ? 0.35 : -0.18), [Math.cos(a) * q, 0.03 + R * 0.22 - q * q * 1.2, Math.sin(a) * q]) }
})
/** 玫瑰：一層層往內包，花瓣外緣外翻 */
export function rose(c: Clay, r: number, col: string, gloss = 0.12) {
  c.at({ r: [HP, 0, 0], s: r }, (d) => {
    for (const [n, tilt, len, w, off] of [[5, 0.32, 1.05, 0.62, 0], [5, 0.72, 0.92, 0.55, 0.6], [4, 1.08, 0.8, 0.46, 0.2], [3, 1.34, 0.72, 0.36, 0.9]] as number[][]) for (let i = 0; i < n; i++) d.at({ r: [0, (i / n) * Math.PI * 2 + off, 0] }, (e) => e.blade(len, w, shade(col, tilt * 0.13 - 0.06), [0.1, 0, 0], { r: [0, 0, tilt], bend: -0.22, cup: 0.55, th: 0.05, mid: 0.66, blunt: 0.5, gloss }))
    d.turn((u, a) => { const s = a / (Math.PI * 2); return [0.19 * Math.sin(Math.PI * Math.min(1, u + 0.12)) * (0.86 + 0.16 * ((u * 2 + s) % 1)), u * 0.72] }, shade(col, 0.2), [0, 0, 0], { gloss })
  })
}
/** 鬱金香花苞：直立，外面三瓣包著裡面三瓣 */
export const tulip = (c: Clay, col: string) => {
  c.turn((u, a) => [0.15 * Math.sin(Math.PI * (0.06 + u * 0.8)) * (1 + 0.05 * Math.cos(a * 3)), -0.15 + u * 0.36], shade(col, -0.06))
  for (let k = 0; k < 2; k++) for (let i = 0; i < 3; i++) c.at({ r: [0, i * 2.094 + k * 1.047 + 0.52, 0], p: [0, -0.16, 0] }, (d) => d.blade(0.42, 0.155, k ? col : shade(col, 0.16), [0.045, 0, 0], { r: [0, 0, 1.12 + k * 0.05], bend: 0.4, cup: 0.45, th: 0.02, mid: 0.48, blunt: 0.7 }))
}
/** 波浪邊的生菜或肉片 */
export const frill = (c: Clay, p: V3, w: number, d: number, col: string, o: { h?: number; n?: number; r?: V3; gloss?: number } = {}) =>
  c.turn((u, a) => { const q = u < 0.5 ? u * 2 : 2 - u * 2, e = Math.pow(q, 2.5), h = o.h ?? 0.08, n = o.n ?? 9; return [q * (1 + 0.05 * Math.sin(a * n * 0.6 + 1)), (u < 0.5 ? -1 : 1) * 0.022 + e * h * Math.sin(a * n) - e * h * 0.4] }, col, p, { s: [w, 1, d], r: o.r, gloss: o.gloss ?? 0.25 }, 30, 160)
/** 淋醬：頂面平滑，邊緣往下流 */
export const drip = (c: Clay, col: string, y: number, r: number, h: number, n: number, o: { slope?: number; gloss?: number; min?: number; dome?: number; s?: V3 } = {}) => c.turn((u, a) => {
  const m = o.min ?? 0.25, D = h * (m + (1 - m) * Math.pow(Math.abs(Math.sin((a * n) / 2 + 0.45 * Math.sin(a * 2 + 1))), 2.6) * (0.75 + 0.25 * Math.sin(a * 3)))
  if (u < 0.45) { const k = u / 0.45; return [r * k, y + (o.dome ?? 0.05) * (1 - k ** 4)] }
  const k = (u - 0.45) / 0.55, f = Math.min(1, k * 1.08)
  return [r + (o.slope ?? 0) * D * f + (k > 0.94 ? -0.05 : 0.05 * Math.sin(Math.min(1, k * 5) * HP) + 0.012 * Math.sin(k * Math.PI)), y - D * f]
}, col, [0, 0, 0], { gloss: o.gloss ?? 0.9, s: o.s }, 44, 200)
/** 皺褶紙杯 */
export const pleats = (c: Clay, col: string, r: number, top: number, h: number, n = 26, p: V3 = [0, 0, 0]) => c.turn((u, a) => { if (u < 0.1) return [r * (u / 0.1), 0]; if (u > 0.9) return [top * (1 - (u - 0.9) / 0.1), h * 0.92]; const k = (u - 0.1) / 0.8; return [(r + (top - r) * k) * (1 + (0.018 + 0.02 * k) * Math.cos(a * n)), h * k] }, col, p, {}, 30, n * 10)
/** 可頌的一節一節：中間胖、兩端尖 */
export const croissant = (c: Clay, pts: V3[], r: number, col: string, o: { layers?: number; s?: V3; p?: V3; thin?: number } = {}) => {
  const L = o.layers ?? 4, env = (t: number) => { const s = Math.abs(2 * t - 1); return 1 - (o.thin ?? 0.66) * Math.pow(s, 1.7) - 0.3 * Math.pow(s, 16) }
  const seg = (t: number) => Math.abs(2 * t - 1) * L + 0.5
  c.at({ p: o.p, s: o.s }, (d) => {
    d.taper(pts, r, col, (t) => env(t) * (0.84 + 0.18 * Math.pow(Math.abs(Math.sin(Math.PI * seg(t))), 0.55)), { gloss: 0.4 })
    d.taper(pts, r, shade(col, -0.3), (t) => env(t) * 0.875, { gloss: 0.3 })
  })
}
/** 鼓鼓的紙袋：四邊收、中間胖 */
export const sack = (c: Clay, w: number, h: number, d: number, col: string, p: V3 = [0, 0, 0]) => c.skin((u, v) => {
  const a = v * Math.PI * 2, C = Math.cos(a), S = Math.sin(a), k = Math.pow(Math.abs(C) ** 5 + Math.abs(S) ** 5, -0.2)
  if (u < 0.12) { const q = u / 0.12; return [C * k * q * w * 0.44, 0.02 * (1 - q), S * k * q * d * 0.42] }
  const t = (u - 0.12) / 0.88, b = 0.88 + 0.14 * Math.sin(Math.PI * Math.min(1, t * 1.05 + 0.03)), fl = 1 - 0.75 * Math.pow(t, 5)
  if (t > 0.985) return [C * k * w * 0.45 * 0.2, h, S * k * d * 0.05]
  return [(C * k * b * w) / 2, t * h, (S * k * b * fl * d) / 2 + 0.012 * Math.sin(C * 9) * Math.sin(t * 7)]
}, col, { p }, 60, 140)
export const paw = (c: Clay, col: string, s = 1, p: V3 = [0, 0, 0]) => c.at({ p, s }, (d) => {
  const o = { gloss: 0.3 }
  d.ball(1, col, [0, -0.045, 0], { s: [0.095, 0.078, 0.034], ...o }); for (const x of [-0.055, 0.055]) d.ball(1, col, [x, -0.078, 0], { s: [0.068, 0.056, 0.033], ...o })
  for (const [x, y, r] of [[-0.155, 0.03, 0.4], [-0.058, 0.108, 0.12], [0.058, 0.108, -0.12], [0.155, 0.03, -0.4]]) d.ball(1, col, [x, y, 0], { s: [0.04, 0.054, 0.03], r: [0, 0, r], ...o })
})
export const steam = (c: Clay, y: number, n = 3) => { for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * 0.32; c.taper(Array.from({ length: 9 }, (_, k): V3 => [x + 0.075 * Math.sin(k * 0.95 + i), y + k * 0.06, 0]), 0.045, '#fffaf2', (t) => Math.sin(Math.PI * (0.12 + t * 0.86))) } }
export const ngon = (n: number, f: (a: number) => number): P2[] => Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2; return [Math.cos(a) * f(a), Math.sin(a) * f(a)] })

/** 包住球體的一片葉子（高麗菜、萵苣）：下面貼著球、上緣外翻 */
export const wrapLeaf = (c: Clay, R: number, yaw: number, w: number, top: number, flare: number, col: string) => {
  const P = (t: number, k: number, d: number): V3 => { const th = Math.PI * 0.96 - t * (Math.PI * 0.96 - top) + 0.12 * k * k, e = Math.max(t ** 5, Math.abs(k) ** 4 * t), r = R + d + flare * e + 0.022 * Math.sin(k * 11 + yaw) * e, ph = yaw + w * k * Math.pow(Math.sin(Math.PI * Math.min(0.9, 0.12 + t * 0.62)), 0.6); return [Math.sin(th) * Math.cos(ph) * r, Math.cos(th) * r * 0.92, Math.sin(th) * Math.sin(ph) * r] }
  c.skin((u, v) => { const k = v < 0.5 ? v * 4 - 1 : 3 - v * 4; return P(u, k, (v < 0.5 ? 1 : -1) * 0.016 * (1 - k ** 6)) }, col, { gloss: 0.25 }, 44, 64)
  c.taper([0.25, 0.4, 0.55, 0.7, 0.85, 0.95].map((t) => P(t, 0, 0.012)), 0.024, shade(col, 0.45), (t) => 1.1 - t * 0.8)
  for (const t of [0.45, 0.62, 0.78]) for (const s of [-1, 1]) c.taper([P(t, 0, 0.016), P(t + 0.07, s * 0.3, 0.018), P(t + 0.12, s * 0.6, 0.016)], 0.01, shade(col, 0.35), (q) => 1.1 - q * 0.8)
}
