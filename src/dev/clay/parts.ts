// 很多商品共用的零件：盤子、碗、杯子、飯、配菜
import { Clay, shade, type P2, type V3 } from './kit'

export const CREAM = '#fff1de'
/** 盤子：有圈足、淺凹面和一圈細邊線 */
export const plate = (c: Clay, r = 1, color = CREAM, sz = 0.78) => {
  c.lathe([[0, 0], [r * 0.56, 0], [r * 0.58, 0.035], [r * 0.7, 0.045], [r * 0.93, 0.115], [r, 0.165], [r * 0.985, 0.19], [r * 0.95, 0.18], [r * 0.8, 0.115], [r * 0.66, 0.08], [0, 0.075]], color, [0, 0, 0], { s: [1, 1, sz], gloss: 0.35 })
  c.ring(r * 0.965, 0.012, shade(color, -0.22), [0, 0.186, 0], { r: [Math.PI / 2, 0, 0], s: [1, sz, 1], gloss: 0.3 })
  c.ring(r * 0.7, 0.007, shade(color, -0.12), [0, 0.092, 0], { r: [Math.PI / 2, 0, 0], s: [1, sz, 1] })
}
/** 碗：圈足、收口與兩道釉線；回傳湯面的高度 */
export function bowl(c: Clay, r: number, h: number, color: string, soup?: string, gloss = 0.35) {
  c.lathe([[0, 0], [r * 0.4, 0], [r * 0.43, 0.03], [r * 0.42, 0.1], [r * 0.5, 0.13], [r * 0.79, h * 0.42], [r * 0.95, h * 0.76], [r * 0.985, h * 0.95], [r * 0.975, h * 1.015], [r * 0.935, h * 1.01], [r * 0.9, h * 0.92], [r * 0.84, h * 0.72], [r * 0.6, h * 0.4], [0, h * 0.35]], color, [0, 0, 0], { gloss: 0.4 })
  c.ring(r * 0.952, 0.016, CREAM, [0, h * 1.018, 0], { r: [Math.PI / 2, 0, 0], gloss: 0.4 })
  for (const [k, q, w] of [[0.8, 0.966, 0.016], [0.71, 0.935, 0.009]]) c.ring(r * q, w, shade(color, 0.62), [0, h * k, 0], { r: [Math.PI / 2, 0, 0], gloss: 0.4 })
  if (soup) { c.puck(r * 0.9, h * 0.2, soup, [0, h * 0.66, 0], { gloss, rad: 0.03 }); c.ring(r * 0.885, 0.014, shade(soup, 0.25), [0, h * 0.862, 0], { r: [Math.PI / 2, 0, 0], gloss }) }
  return h * 0.86
}
export const tray = (c: Clay, w: number, d: number, color = CREAM, h = 0.14) => {
  c.box(w, h, d, color, [0, h / 2, 0], { rad: 0.07, gloss: 0.1 })
  for (const [x, z, a, b] of [[0, d / 2 - 0.05, w, 0.1], [0, -d / 2 + 0.05, w, 0.1], [w / 2 - 0.05, 0, 0.1, d], [-w / 2 + 0.05, 0, 0.1, d]]) c.box(a, 0.12, b, color, [x, h + 0.03, z], { rad: 0.05, gloss: 0.1 })
}
/** 一團東西鋪在圓裡 */
export function mound(_c: Clay, n: number, R: number, y: number, h: number, f: (p: V3, i: number) => void) {
  for (let i = 0; i < n; i++) {
    const t = Math.sqrt((i + 0.5) / n), a = i * 2.39996
    f([Math.cos(a) * R * t, y + h * (1 - t * t), Math.sin(a) * R * t], i)
  }
}
export function rice(c: Clay, p: V3, r: number, h = 0.8, color = '#fffaf0') {
  c.ball(r * 0.94, shade(color, -0.05), p, { s: [1, h, 1] })
  for (let i = 0; i < 240; i++) {
    const y = 1 - (i / 240) * 1.05, a = i * 2.39996, q = Math.sqrt(Math.max(0, 1 - y * y))
    c.cap(r * 0.046, r * 0.09, i % 5 ? color : '#ffffff', [p[0] + Math.cos(a) * q * r * 0.95, p[1] + y * r * h * 0.95, p[2] + Math.sin(a) * q * r * 0.95], { r: [a * 3, a, i], gloss: 0.3 })
  }
}
/** 平滑的白飯：柔柔隆起，不做飯粒 */
export const softRice = (c: Clay, p: V3, r: number, h = 0.8, soft = 0.018, low = 0.08) => c.turn((u, a) => { const t = (u * (1 + low) - low) * (Math.PI / 2), k = 1 + soft * Math.cos(t) * (Math.cos(a * 5 + t * 3) + 0.7 * Math.cos(a * 3 - t * 4)); return [Math.cos(t) * r * k, Math.sin(t) * r * h * (1 + soft * 0.5 * Math.cos(a * 2) * Math.cos(t))] }, '#fffaf0', p, { gloss: 0.18 }, 60, 180)
export function broccoli(c: Clay, p: V3, s = 1, color = '#5fa446') {
  c.at({ p, s }, (d) => {
    d.taper([[0, 0, 0], [0, 0.12, 0], [0, 0.24, 0]], 0.1, '#b5d98c', (t) => 0.9 + t * 0.4)
    for (let i = 0; i < 4; i++) { const a = i * 1.57 + 0.4; d.taper([[0, 0.08, 0], [Math.cos(a) * 0.1, 0.16, Math.sin(a) * 0.1], [Math.cos(a) * 0.17, 0.24, Math.sin(a) * 0.17]], 0.05, '#a8d07e', () => 1) }
    // 每一小朵再長滿小花蕾
    mound(d, 7, 0.2, 0.25, 0.12, (q, k) => { d.ball(0.115, shade(color, -0.08), q); for (let i = 0; i < 26; i++) { const y = 1 - (i / 26) * 1.15, a = i * 2.4 + k, w = Math.sqrt(1 - y * y); d.ball(0.027, i % 3 ? color : shade(color, 0.16), [q[0] + Math.cos(a) * w * 0.112, q[1] + y * 0.112, q[2] + Math.sin(a) * w * 0.112]) } })
  })
}
export const carrot = (c: Clay, p: V3, s = 1, r: V3 = [0, 0, 0]) => c.at({ p, s, r }, (d) => {
  const f = (q: number): P2[] => Array.from({ length: 72 }, (_, i): P2 => { const a = (i / 72) * Math.PI * 2, k = q * (1 + 0.2 * Math.cos(a * 5)); return [Math.cos(a) * k, Math.sin(a) * k] })
  d.slab(f(0.17), 0.12, '#f58a34', [0, 0, 0], { bevel: 0.035, gloss: 0.35 }); d.slab(f(0.075), 0.02, '#ffb469', [0, 0.112, 0], { bevel: 0.008, gloss: 0.3 })
  for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; d.tube([[Math.cos(a) * 0.09, 0.122, -Math.sin(a) * 0.09], [Math.cos(a) * 0.15, 0.121, -Math.sin(a) * 0.15]], 0.006, '#ffb469') }
})
export function lemon(c: Clay, p: V3, r = 0.2, rot: V3 = [0, 0, 0], col = '#ffd23c', flesh = '#ffe27a', half = false) {
  c.at({ p, r: rot }, (d) => {
    const arc = half ? Math.PI : Math.PI * 2, N = half ? 40 : 72
    const pts = (q: number): P2[] => Array.from({ length: half ? N + 1 : N }, (_, i) => [Math.cos((i / N) * arc) * q, Math.sin((i / N) * arc) * q])
    d.slab(pts(r), 0.085, col, [0, 0, 0], { up: true, curve: false, bevel: 0.03, gloss: 0.4 })
    d.slab(pts(r * 0.88), 0.09, '#fffbe6', [0, 0, 0], { up: true, curve: false, bevel: 0.015 })
    // 一瓣一瓣的果肉，圓角扇形
    const n = half ? 5 : 9
    for (let i = 0; i < n; i++) { const a0 = ((i + 0.09) / n) * arc, a1 = ((i + 0.91) / n) * arc, w: P2[] = [[Math.cos((a0 + a1) / 2) * r * 0.13, Math.sin((a0 + a1) / 2) * r * 0.13]]; for (let j = 0; j <= 6; j++) { const a = a0 + ((a1 - a0) * j) / 6; w.push([Math.cos(a) * r * 0.79, Math.sin(a) * r * 0.79]) } d.slab(w, 0.04, flesh, [0, 0, 0.068], { up: true, curve: false, bevel: r * 0.045, gloss: 0.8 }) }
  })
}
export function tomato(c: Clay, p: V3, r = 0.16, cap = true) {
  c.at({ p, s: r }, (d) => {
    // 淺淺的瓣和凹進去的蒂頭
    d.turn((u, a) => { const t = u * Math.PI, k = 1 + 0.035 * Math.cos(a * 6) * Math.sin(t); return [Math.sin(t) * 1.02 * k, -Math.cos(t) * 0.86 - 0.2 * Math.exp(-(((1 - u) * 7) ** 2))] }, '#ea5038', [0, 0, 0], { gloss: 0.75 })
    if (!cap) return
    for (let i = 0; i < 6; i++) d.at({ p: [0, 0.68, 0], r: [0, i * 1.047, 0] }, (e) => e.blade(0.66, 0.13, i % 2 ? '#64a850' : '#74b85e', [0.02, 0.03, 0], { bend: 0.06 - (i % 2) * 0.12, cup: 0.35, r: [0, 0, 0.1], th: 0.03 }))
    d.taper([[0, 0.66, 0], [0.02, 0.86, 0], [0.09, 1.0, 0]], 0.065, '#5c9a49', (t) => 1.1 - t * 0.3)
  })
}
export function egg(c: Clay, p: V3, r = 0.3, rot: V3 = [0, 0, 0]) {
  c.at({ p, r: rot }, (d) => {
    d.turn((u, a) => { const k = r * (1.02 + 0.07 * Math.sin(a * 3 + 1) + 0.04 * Math.sin(a * 5)); return u < 0.5 ? [k * u * 2, 0] : [k * Math.sin((1 - u) * Math.PI), 0.02 + 0.095 * Math.sin((u - 0.5) * Math.PI)] }, '#fffaf2', [0, 0, 0], { gloss: 0.45, s: [1.1, 1, 0.95] })
    d.ball(r * 0.46, '#ffae24', [0, 0.1, 0], { s: [1, 0.5, 1], gloss: 0.95 })
  })
}
/** 貓臉：貼在朝前（+z）的表面 */
export function face(c: Clay, p: V3, s = 1, col = '#5b3a28') {
  c.at({ p, s }, (d) => {
    for (const x of [-0.16, 0.16]) d.ball(0.035, col, [x, 0.04, 0], { gloss: 0.5, wob: 0 })
    d.tube([[-0.07, -0.03, 0.01], [-0.035, -0.055, 0.015], [0, -0.03, 0.02], [0.035, -0.055, 0.015], [0.07, -0.03, 0.01]], 0.011, col)
  })
}
/** 玻璃杯：厚底、漸層飲料、冰塊和一道反光 */
export function glass(c: Clay, r: number, h: number, liq: string | string[], o: { fill?: number; base?: number; ice?: boolean } = {}) {
  const b = o.base ?? 0.82, f = o.fill ?? 0.82
  const cols = Array.isArray(liq) ? liq : [liq]
  const n = 44, top = h * f, R = (y: number) => r * (b + (1 - b) * (y / h)) * 0.94
  for (let i = 0; i < n; i++) {
    const k = i / (n - 1), j = k * (cols.length - 1), a = Math.floor(Math.min(j, cols.length - 1)), e = Math.min(cols.length - 1, a + 1)
    const y0 = 0.1 + (top - 0.1) * (i / n), y1 = 0.1 + (top - 0.1) * ((i + 1) / n)
    c.lathe([[0, y0], [R(y0), y0], [R(y1), y1], [0, y1]], mix(cols[a], cols[e], j - a), [0, 0, 0], { smooth: false, gloss: 0.6 })
  }
  c.ring(R(top) - 0.012, 0.014, shade(cols[cols.length - 1], 0.35), [0, top, 0], { r: [Math.PI / 2, 0, 0], gloss: 0.6 })
  c.puck(r * b * 0.985, 0.09, '#e6f4fa', [0, 0.005, 0], { rad: 0.035, gloss: 1 })
  c.lathe([[0, 0], [r * b, 0], [r * b + 0.012, 0.04], [r + 0.012, h], [r * 0.985, h + 0.018], [r * 0.95, h]], '#eefaff', [0, 0, 0], { smooth: false, glass: 0.17 })
  c.ring(r * 0.985, 0.02, '#ffffff', [0, h, 0], { r: [Math.PI / 2, 0, 0], glass: 0.65 })
  for (const [a, w, y0, y1] of [[2.2, 0.022, 0.2, 0.72], [2.42, 0.012, 0.3, 0.6]]) c.taper(Array.from({ length: 5 }, (_, i): V3 => { const y = h * (y0 + ((y1 - y0) * i) / 4), q = R(y) + r * 0.075; return [Math.cos(a) * q, y, Math.sin(a) * q] }), w, '#ffffff', (t) => Math.sqrt(Math.sin(Math.PI * t)), { glass: 0.7 })
  if (o.ice) for (const [x, z, q] of [[-0.36, 0.2, 0.4], [0.3, 0.32, 1], [0.05, -0.38, 0.2]]) { c.box(r * 0.52, r * 0.52, r * 0.52, '#eefaff', [x * r, top + 0.01, z * r], { rad: 0.07, r: [q, q * 2, 0.3], gloss: 1 }) }
  return top
}
import { Color } from 'three'
export const mix = (a: string, b: string, k: number) => '#' + new Color(a).lerp(new Color(b), k).getHexString()
/** 吸管：糖果斜紋，上段可彎 */
export const straw = (c: Clay, p: V3, len: number, color: string, lean = 0.18) => {
  c.at({ p, r: [0, 0, -lean] }, (d) => {
    const L = len * 0.86, light = color === '#fff' ? '#f28a9c' : '#fffaf0'
    d.tube([[0, 0, 0], [0, L, 0], [0.05, L + 0.07, 0], [0.24, L + 0.15, 0]], 0.042, color, { gloss: 0.4 })
    d.tube(Array.from({ length: 60 }, (_, i): V3 => { const a = i * 0.52; return [Math.cos(a) * 0.034, (i / 59) * L, Math.sin(a) * 0.034] }), 0.0125, light, { gloss: 0.4 })
    for (let i = 0; i < 3; i++) d.ring(0.043, 0.009, shade(color === '#fff' ? '#ffffff' : color, -0.12), [0.004 + i * 0.012, L - 0.03 + i * 0.028, 0], { r: [Math.PI / 2, 0.25 * i, 0] })
  })
}
/** 馬克杯：圓潤的杯身、捲邊杯口、上寬下窄的把手 */
export function mug(c: Clay, r: number, h: number, color: string, liq: string) {
  c.lathe([[0, 0.02], [r * 0.6, 0], [r * 0.72, 0.015], [r * 0.88, 0.09], [r * 0.965, h * 0.32], [r * 0.985, h * 0.8], [r * 1.0, h * 0.95], [r * 0.975, h], [r * 0.92, h * 0.985], [r * 0.89, h * 0.9], [r * 0.85, h * 0.6], [0, h * 0.55]], color, [0, 0, 0], { gloss: 0.45 })
  c.taper([[r * 0.95, h * 0.8, 0], [r * 1.18, h * 0.86, 0], [r * 1.48, h * 0.72, 0], [r * 1.46, h * 0.42, 0], [r * 1.16, h * 0.22, 0], [r * 0.86, h * 0.24, 0]], r * 0.125, color, (t) => 1.12 - t * 0.3, { gloss: 0.45 })
  c.ring(r * 0.985, 0.012, shade(color, 0.5), [0, h * 0.12, 0], { r: [Math.PI / 2, 0, 0], s: [0.93, 0.93, 1] })
  c.puck(r * 0.9, h * 0.2, liq, [0, h * 0.7, 0], { gloss: 0.55, rad: 0.02 }); c.ring(r * 0.875, 0.014, shade(liq, 0.3), [0, h * 0.9, 0], { r: [Math.PI / 2, 0, 0], gloss: 0.5 })
  return h * 0.9
}
/** 擠花：一整條螺旋繞上去，頂端拉出尖尖的小勾 */
export function swirl(c: Clay, p: V3, r: number, h: number, color: string, turns = 3.2, o: { gloss?: number; ribs?: number } = {}) {
  c.turn((u, a) => {
    if (u < 0.04) return [r * 0.9 * (u / 0.04), 0]
    const k = (u - 0.04) / 0.96, ph = turns * k - a / (Math.PI * 2), w = Math.pow(Math.abs(Math.sin(Math.PI * ph)), 0.62)
    const R = r * Math.pow(1 - k, 0.72) * (0.9 + 0.1 * (1 - k)), rib = o.ribs === 0 ? 0 : 0.025 * Math.cos((o.ribs ?? 9) * (a + k * 5))
    return [Math.max(0, R * (0.76 + 0.24 * w + rib)), h * (k * 0.95 + 0.05 * k * k)]
  }, color, p, { gloss: o.gloss ?? 0.25, crease: 1.3 }, Math.round(turns * 34), 120)
}
/** 一球冰淇淋：挖球的裙邊與淺淺的刮痕 */
export function scoop(c: Clay, p: V3, r: number, color: string, bits?: string) {
  c.turn((u, a) => { const t = u * Math.PI, sk = Math.exp(-(((u - 0.3) / 0.075) ** 2)); return [r * (Math.sin(t) * (1 + 0.012 * Math.sin(t * 9 + a)) + sk * (0.17 + 0.05 * Math.sin(a * 7) + 0.035 * Math.sin(a * 11 + 1))), -Math.cos(t) * r - sk * r * (0.05 + 0.04 * Math.sin(a * 5))] }, color, p, { gloss: 0.15 }, 56, 140)
  if (bits) for (let i = 0; i < 20; i++) { const y = 0.92 - (i / 20) * 0.95, a = i * 2.4, q = Math.sqrt(1 - y * y); c.ball(r * (0.05 + (i % 3) * 0.017), bits, [p[0] + Math.cos(a) * q * r * 0.985, p[1] + y * r * 0.985, p[2] + Math.sin(a) * q * r * 0.985], { gloss: 0.6 }) }
}
export function strawberry(c: Clay, p: V3, r = 0.2, rot: V3 = [0, 0, 0], seeds = true) {
  c.at({ p, r: rot, s: r }, (d) => {
    const R = (y: number) => 0.9 * Math.pow(Math.max(0, 1 - ((y - 0.18) / (y < 0.18 ? 1.3 : 0.62)) ** 2), y < 0.18 ? 0.78 : 0.5)
    d.turn((u, a) => { const y = -1.12 + 1.92 * (0.5 - 0.5 * Math.cos(u * Math.PI)); return [R(y) * (1 + 0.015 * Math.cos(a * 5)), y - 0.16 * Math.exp(-(((1 - u) * 6) ** 2))] }, '#e93f45', [0, 0, 0], { gloss: 0.7 })
    if (seeds) for (let k = 0; k < 6; k++) { const y = -0.72 + k * 0.24, n = [5, 7, 9, 10, 10, 9][k], q = R(y); for (let i = 0; i < n; i++) { const a = ((i + (k % 2) / 2) / n) * Math.PI * 2; d.ball(0.048, '#ffd98a', [Math.cos(a) * q * 0.99, y, Math.sin(a) * q * 0.99], { s: [0.8, 1.35, 0.8], gloss: 0.4 }) } }
    for (let i = 0; i < 8; i++) d.at({ p: [0, 0.68, 0], r: [0, i * 0.785 + 0.2, 0] }, (e) => e.blade(0.74 - (i % 2) * 0.14, 0.16, i % 2 ? '#62a84e' : '#7cc063', [0.02, 0.02, 0], { bend: (i % 2) * 0.35 - 0.06, cup: 0.35, th: 0.03 }))
    d.taper([[0, 0.66, 0], [0.02, 0.9, 0], [0.08, 1.08, 0]], 0.06, '#74b45c', (t) => 1 + t * 0.2)
  })
}
/** 開口朝前上方的小魚（側躺） */
export function fishBody(c: Clay, p: V3, s: number, back: string, belly: string, o: { r?: V3 } = {}) {
  c.at({ p, s, r: o.r }, (d) => {
    const body = (k: number): P2[] => [[-1, 0.02], [-0.85, 0.17 * k], [-0.5, 0.27 * k], [0, 0.29 * k], [0.45, 0.2 * k], [0.78, 0.07], [0.78, -0.07], [0.45, -0.17 * k], [0, -0.26 * k], [-0.5, -0.24 * k], [-0.85, -0.13 * k]]
    d.slab(body(1), 0.3, belly, [0, 0, 0], { bevel: 0.14, gloss: 0.35 })
    d.slab([[-0.97, 0.05], [-0.85, 0.17], [-0.5, 0.27], [0, 0.29], [0.45, 0.2], [0.8, 0.07], [0.8, -0.03], [0.4, -0.03], [-0.1, 0.0], [-0.6, 0.0]], 0.33, back, [0, 0.005, -0.005], { bevel: 0.13, gloss: 0.35 })
    d.slab([[0.7, 0.06], [1.02, 0.3], [1.12, 0.28], [1.0, 0], [1.12, -0.28], [1.02, -0.3], [0.7, -0.06]], 0.14, back, [0, 0.08, 0], { bevel: 0.05 })
    d.ball(0.05, '#3a261c', [-0.76, 0.33, 0.0], { gloss: 0.8, wob: 0 })
    d.tube([[-0.6, 0.3, -0.14], [-0.54, 0.325, 0], [-0.6, 0.28, 0.14]], 0.016, shade(back, -0.2))
  })
}
import { heart } from './kit'
export const heart2 = (r: number) => heart(r)
