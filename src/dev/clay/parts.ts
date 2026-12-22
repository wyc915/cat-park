// 很多商品共用的零件：盤子、碗、杯子、飯、配菜
import { Clay, shade, type P2, type V3 } from './kit'

export const CREAM = '#fff1de'
export const plate = (c: Clay, r = 1, color = CREAM, sz = 0.78) =>
  c.lathe([[0, 0], [r * 0.6, 0], [r * 0.68, 0.03], [r * 0.95, 0.13], [r, 0.17], [r * 0.96, 0.19], [r * 0.72, 0.1], [r * 0.6, 0.075], [0, 0.07]], color, [0, 0, 0], { s: [1, 1, sz], gloss: 0.15 })
/** 碗：回傳湯面的高度 */
export function bowl(c: Clay, r: number, h: number, color: string, soup?: string, gloss = 0.35) {
  c.lathe([[0, 0], [r * 0.42, 0], [r * 0.46, 0.05], [r * 0.45, 0.1], [r * 0.78, h * 0.42], [r * 0.95, h * 0.78], [r, h * 0.97], [r * 0.965, h * 1.02], [r * 0.91, h * 0.97], [r * 0.84, h * 0.72], [r * 0.6, h * 0.4], [0, h * 0.35]], color, [0, 0, 0], { gloss: 0.15 })
  if (soup) c.puck(r * 0.9, h * 0.2, soup, [0, h * 0.66, 0], { gloss, rad: 0.03 })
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
  c.ball(r * 0.95, color, p, { s: [1, h, 1], wob: 0.02 })
  for (let i = 0; i < 130; i++) {
    const y = 1 - (i / 130) * 1.05, a = i * 2.39996, q = Math.sqrt(Math.max(0, 1 - y * y))
    c.cap(r * 0.065, r * 0.1, color, [p[0] + Math.cos(a) * q * r * 0.96, p[1] + y * r * h * 0.96, p[2] + Math.sin(a) * q * r * 0.96], { r: [a * 3, a, i], wob: 0 })
  }
}
export function broccoli(c: Clay, p: V3, s = 1, color = '#6bab4e') {
  c.at({ p, s }, (d) => {
    d.puck(0.09, 0.2, '#a9cf7c', [0, 0, 0], { top: 0.12 })
    mound(d, 9, 0.19, 0.2, 0.14, (q) => d.ball(0.12, color, q, { wob: 0.02 }))
    mound(d, 46, 0.27, 0.22, 0.2, (q, i) => d.ball(0.048, i % 3 ? color : shade(color, 0.12), q))
  })
}
export const carrot = (c: Clay, p: V3, s = 1, r: V3 = [0, 0, 0]) => c.slab(Array.from({ length: 20 }, (_, i): P2 => { const a = (i / 20) * Math.PI * 2, q = 0.16 + 0.035 * Math.cos(a * 5); return [Math.cos(a) * q, Math.sin(a) * q] }), 0.13, '#f58f3c', p, { s, r, bevel: 0.045 })
export function lemon(c: Clay, p: V3, r = 0.2, rot: V3 = [0, 0, 0], col = '#ffd84a', flesh = '#ffe98a', half = false) {
  c.at({ p, r: rot }, (d) => {
    const arc = half ? Math.PI : Math.PI * 2
    const pts = (q: number): P2[] => Array.from({ length: 25 }, (_, i) => [Math.cos((i / (half ? 24 : 25)) * arc) * q, Math.sin((i / (half ? 24 : 25)) * arc) * q])
    d.slab(pts(r), 0.08, col, [0, 0, 0], { up: true, curve: false, bevel: 0.025 })
    d.slab(pts(r * 0.87), 0.09, '#fffbe6', [0, 0, 0], { up: true, curve: false, bevel: 0.02 })
    const n = half ? 4 : 8
    for (let i = 0; i < n; i++) { const a = ((i + 0.5) / n) * arc; d.ball(1, flesh, [Math.cos(a) * r * 0.47, Math.sin(a) * r * 0.47, 0.08], { s: [r * 0.3, r * (half ? 0.2 : 0.15), 0.025], r: [0, 0, a], gloss: 0.5 }) }
  })
}
export function tomato(c: Clay, p: V3, r = 0.16, cap = true) {
  c.ball(r, '#ec5a42', p, { s: [1, 0.9, 1], gloss: 0.6 })
  if (cap) for (let i = 0; i < 5; i++) c.ball(1, '#6fae5c', [p[0] + Math.cos(i * 1.257) * r * 0.3, p[1] + r * 0.88, p[2] + Math.sin(i * 1.257) * r * 0.3], { s: [r * 0.38, r * 0.08, r * 0.13], r: [0, -i * 1.257, -0.2] })
}
export function egg(c: Clay, p: V3, r = 0.3, rot: V3 = [0, 0, 0]) {
  c.at({ p, r: rot }, (d) => { d.puck(r, 0.12, '#fffaf0', [0, 0, 0], { s: [1.12, 1, 0.95], rad: 0.055 }); d.ball(r * 0.52, '#ffb52e', [0, 0.1, 0], { s: [1, 0.35, 1], gloss: 0.7 }) })
}
/** 貓臉：貼在朝前（+z）的表面 */
export function face(c: Clay, p: V3, s = 1, col = '#5b3a28') {
  c.at({ p, s }, (d) => {
    for (const x of [-0.16, 0.16]) d.ball(0.035, col, [x, 0.04, 0], { gloss: 0.5, wob: 0 })
    d.tube([[-0.07, -0.03, 0.01], [-0.035, -0.055, 0.015], [0, -0.03, 0.02], [0.035, -0.055, 0.015], [0.07, -0.03, 0.01]], 0.011, col)
  })
}
/** 玻璃杯：液體是實心的，杯壁透明 */
export function glass(c: Clay, r: number, h: number, liq: string | string[], o: { fill?: number; base?: number; ice?: boolean } = {}) {
  const b = o.base ?? 0.82, f = o.fill ?? 0.82
  const cols = Array.isArray(liq) ? liq : [liq]
  const n = 14, top = h * f
  // 由下往上一段一段，可以做漸層
  for (let i = 0; i < n; i++) {
    const k = i / (n - 1), j = k * (cols.length - 1), a = Math.floor(Math.min(j, cols.length - 1)), e = Math.min(cols.length - 1, a + 1)
    const col = mix(cols[a], cols[e], j - a)
    const y0 = 0.07 + (top - 0.07) * (i / n), y1 = 0.07 + (top - 0.07) * ((i + 1) / n)
    const R = (y: number) => r * (b + (1 - b) * (y / h)) * 0.93
    c.lathe([[0, y0], [R(y0), y0], [R(y1), y1], [0, y1]], col, [0, 0, 0], { smooth: false, gloss: 0.6, wob: 0 })
  }
  c.lathe([[0, 0], [r * b, 0], [r * b, 0.03], [r, h], [r * 0.96, h + 0.015], [r * 0.93, h]], '#eefaff', [0, 0, 0], { smooth: false, glass: 0.16, wob: 0 })
  c.ring(r * 0.965, 0.022, '#ffffff', [0, h, 0], { r: [Math.PI / 2, 0, 0], glass: 0.6, wob: 0 })
  if (o.ice) for (const [x, z, q] of [[-0.3, 0.2, 0.4], [0.3, 0.3, 1], [0.05, -0.35, 0.2]]) c.box(r * 0.55, r * 0.55, r * 0.55, '#f4fcff', [x * r, top + 0.01, z * r], { rad: 0.05, r: [q, q * 2, 0.3], gloss: 1 })
  return top
}
import { Color } from 'three'
export const mix = (a: string, b: string, k: number) => '#' + new Color(a).lerp(new Color(b), k).getHexString()
export const straw = (c: Clay, p: V3, len: number, color: string, lean = 0.18) => {
  c.at({ p, r: [0, 0, -lean] }, (d) => { d.puck(0.045, len, color, [0, 0, 0], { rad: 0.01 }); for (let i = 1; i < 6; i++) d.puck(0.048, len / 14, '#fffaf0', [0, (len * i) / 6, 0], { rad: 0.005 }) })
}
/** 馬克杯 */
export function mug(c: Clay, r: number, h: number, color: string, liq: string) {
  c.lathe([[0, 0], [r * 0.7, 0], [r * 0.86, 0.05], [r * 0.95, h * 0.3], [r, h * 0.95], [r * 0.95, h], [r * 0.88, h * 0.95], [r * 0.85, h * 0.6], [0, h * 0.55]], color, [0, 0, 0], { gloss: 0.2 })
  c.tube([[r * 0.9, h * 0.78, 0], [r * 1.35, h * 0.8, 0], [r * 1.5, h * 0.5, 0], [r * 1.3, h * 0.24, 0], [r * 0.85, h * 0.25, 0]], r * 0.12, color, { gloss: 0.2 })
  c.puck(r * 0.9, h * 0.2, liq, [0, h * 0.7, 0], { gloss: 0.5, rad: 0.02 })
  return h * 0.9
}
/** 擠花：一圈一圈往上縮的奶油 */
export function swirl(c: Clay, p: V3, r: number, h: number, color: string, turns = 3.2, o: { gloss?: number } = {}) {
  const pts: V3[] = []
  for (let i = 0; i <= turns * 14; i++) { const k = i / (turns * 14), a = (i / 14) * Math.PI * 2, q = r * (1 - k) * 0.72; pts.push([Math.cos(a) * q, h * k * 0.86, Math.sin(a) * q]) }
  c.at({ p }, (d) => {
    d.lathe([[0, 0], [r * 0.75, 0], [r * 0.4, h * 0.5], [0, h * 0.85]], color)
    for (let i = 0; i < pts.length - 1; i++) { const k = i / pts.length; d.ball(r * (0.33 - 0.2 * k), color, pts[i], { gloss: o.gloss ?? 0.1, wob: 0, s: [1, 0.85, 1] }) }
    d.cone(r * 0.16, h * 0.22, color, [0, h * 0.84, 0])
  })
}
/** 一球冰淇淋，下緣有融開的裙邊 */
export function scoop(c: Clay, p: V3, r: number, color: string, bits?: string) {
  c.ball(r, color, p, { wob: 0.02 })
  for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; c.ball(r * 0.25, color, [p[0] + Math.cos(a) * r * 0.88, p[1] - r * 0.42 + Math.sin(i * 5) * r * 0.05, p[2] + Math.sin(a) * r * 0.88], { wob: 0.01 }) }
  if (bits) for (let i = 0; i < 16; i++) { const y = 0.9 - (i / 16) * 0.9, a = i * 2.4, q = Math.sqrt(1 - y * y); c.ball(r * 0.075, bits, [p[0] + Math.cos(a) * q * r, p[1] + y * r, p[2] + Math.sin(a) * q * r], { gloss: 0.5 }) }
}
export function strawberry(c: Clay, p: V3, r = 0.2, rot: V3 = [0, 0, 0], seeds = true) {
  c.at({ p, r: rot, s: r }, (d) => {
    d.lathe([[0, -1.1], [0.35, -0.92], [0.78, -0.2], [0.86, 0.3], [0.6, 0.66], [0, 0.72]], '#ee4b4b', [0, 0, 0], { gloss: 0.5, wob: 0 })
    if (seeds) for (let i = 0; i < 26; i++) { const y = -0.75 + (i / 26) * 1.2, a = i * 2.4, q = y < 0.2 ? 0.3 + (y + 0.92) * 0.52 : 0.88 - (y - 0.2) * 0.3; d.ball(0.055, '#ffd98a', [Math.cos(a) * q, y, Math.sin(a) * q], { s: [1, 1.4, 1], wob: 0 }) }
    for (let i = 0; i < 6; i++) d.ball(1, '#6fae5c', [Math.cos(i * 1.047) * 0.36, 0.72, Math.sin(i * 1.047) * 0.36], { s: [0.42, 0.08, 0.17], r: [0, -i * 1.047, -0.15], wob: 0 })
    d.puck(0.07, 0.25, '#6fae5c', [0, 0.7, 0])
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
