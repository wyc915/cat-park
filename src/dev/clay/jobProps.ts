import { PlaneGeometry } from 'three'
// 打工畫面的食材與小物
import { circle, heart, shade, type Clay, type P2, type V3 } from './kit'
import { swirl } from './parts'

export const HP = Math.PI / 2
export const LEAF = '#6fae5c'
/** 在格子裡堆成小丘：一排一排放，中間高、旁邊低 */
export function heap(c: Clay, nx: number, nz: number, w: number, d: number, dome: number, f: (p: V3, i: number) => void, y = 0.1) {
  let i = 0
  for (let z = 0; z < nz; z++) for (let x = 0; x < nx; x++) {
    const u = nx > 1 ? (x + (z % 2 ? 0.25 : -0.25)) / (nx - 1) - 0.5 : 0, v = nz > 1 ? z / (nz - 1) - 0.5 : 0
    f([u * w * 0.92 + (c.rnd() - 0.5) * 0.06, y + dome * (1 - 4 * u * u * 0.8) * (1 - 4 * v * v * 0.55), v * d + (c.rnd() - 0.5) * 0.05], i++)
  }
}
/** 一格濃稠的醬或飲料：表面是推開的柔軟摺痕，中間微微鼓起 */
export function pool(c: Clay, col: string, o: { gloss?: number; h?: number; fold?: number } = {}) {
  const h = o.h ?? 0.3, W = 2.96, D = 1.52
  const g = new PlaneGeometry(W, D, 150, 80)
  g.rotateX(-HP)
  const a = g.attributes.position
  for (let i = 0; i < a.count; i++) {
    const x = a.getX(i), z = a.getZ(i), u = (2 * x) / W, v = (2 * z) / D
    const w = Math.sin(x * 1.9 + z * 2.3 + 0.6) + 0.6 * Math.sin(z * 3.4 - x * 1.3)
    const edge = Math.min(1, (1 - Math.abs(u)) * 9, (1 - Math.abs(v)) * 5)
    a.setY(i, h + (0.14 * (1 - u * u) * (1 - v * v) + (o.fold ?? 0.07) * Math.abs(Math.sin(z * 6.5 + w * 1.25 + x * 0.7))) * edge)
  }
  c.geo(g, col, { gloss: o.gloss ?? 0.6, wob: 0 })
  c.box(W, h, D, col, [0, h / 2 - 0.004, 0], { rad: 0.02, wob: 0 })
}
export const swirls = (c: Clay, col: string, gloss = 0.15) => { c.box(2.9, 0.2, 1.46, col, [0, 0.12, 0], { rad: 0.1, gloss }); for (const [x, z, r] of [[-0.95, -0.28, 0.42], [0, -0.3, 0.44], [0.95, -0.28, 0.42], [-0.5, 0.3, 0.42], [0.5, 0.3, 0.42]]) swirl(c, [x, 0.18, z], r, 0.5, col, 2.6, { gloss }) }
export const bean = (c: Clay, p: V3, s = 1, r: V3 = [0, 0, 0]) => c.at({ p, s, r }, (d) => { d.ball(0.16, '#5f3a24', [0, 0, 0], { s: [0.8, 0.55, 1.15], gloss: 0.4 }); d.tube([[0.02, 0.085, -0.15], [-0.03, 0.095, 0], [0.02, 0.085, 0.15]], 0.016, '#3a2115') })
export const ice = (c: Clay, p: V3, s: number, r: V3, col = '#e4f5fc') => { c.box(s, s, s, col, p, { rad: s * 0.2, r, gloss: 1 }); }
/** 一層一層分明的玻璃杯：由下往上 */
export function tumbler(c: Clay, r: number, h: number, layers: [string, number][], b = 0.82) {
  const R = (y: number) => r * (b + (1 - b) * (y / h)) * 0.93
  const all = layers.reduce((a, [, k]) => a + k, 0)
  let y = 0.08
  for (const [col, k] of layers) { const y1 = y + (k / Math.max(all, 1)) * h * 0.82; c.lathe([[0, y], [R(y), y], [R(y1), y1], [0, y1]], col, [0, 0, 0], { smooth: false, gloss: 0.6, wob: 0, crease: 0.5 }); y = y1 }
  c.lathe([[0, 0], [r * b, 0], [r * b, 0.03], [r, h], [r * 0.96, h + 0.015], [r * 0.93, h]], '#eefaff', [0, 0, 0], { smooth: false, glass: 0.07, wob: 0 })
  c.ring(r * 0.965, 0.026, '#ffffff', [0, h, 0], { r: [HP, 0, 0], glass: 0.75, wob: 0 })
  return y
}
/** 空的玻璃杯（放在杯盒裡） */
export function emptyGlass(c: Clay, p: V3, r = 0.42, h = 1.15, col = '#c9e6ee') {
  c.at({ p }, (d) => { d.lathe([[0, 0], [r * 0.8, 0], [r * 0.82, 0.05], [r, h], [r * 0.95, h + 0.015], [r * 0.9, h], [r * 0.74, 0.12], [0, 0.12]], col, [0, 0, 0], { smooth: false, glass: 0.42, wob: 0 }); d.puck(r * 0.8, 0.1, '#e8f6fa', [0, 0, 0], { glass: 0.7, rad: 0.03 }); d.ring(r * 0.95, 0.035, '#ffffff', [0, h, 0], { r: [HP, 0, 0], glass: 0.9, wob: 0 }); d.tube([[-r * 0.62, h * 0.25, r * 0.62], [-r * 0.68, h * 0.85, r * 0.68]], 0.035, '#fff', { glass: 0.8 }) })
}
/** 高腳杯 */
export function coupe(c: Clay, liq: [string, number][], tint = '#c9b8ee') {
  c.lathe([[0, 0], [0.44, 0], [0.44, 0.04], [0.09, 0.09], [0.06, 0.14], [0.06, 0.55], [0.12, 0.62]], tint, [0, 0, 0], { glass: 0.75, wob: 0 })
  const R = (y: number) => 0.7 * Math.sqrt(Math.min(1, 0.05 + (y / 0.86) * 1.05))
  c.at({ p: [0, 0.6, 0] }, (d) => {
    const all = liq.reduce((a, [, k]) => a + k, 0)
    let y = 0.02
    for (const [col, k] of liq) { const y1 = y + (k / all) * 0.68, m = (y + y1) / 2; d.lathe([[0, y], [R(y) * 0.93, y], [R(m) * 0.93, m], [R(y1) * 0.93, y1], [0, y1]], col, [0, 0, 0], { smooth: false, gloss: 0.7, wob: 0, crease: 0.5 }); y = y1 }
    d.lathe([[0.1, 0], ...[0.1, 0.25, 0.4, 0.6, 0.86].map((q): P2 => [R(q), q])], liq.length ? '#eefaff' : tint, [0, 0, 0], { glass: liq.length ? 0.08 : 0.42, wob: 0 })
    d.ring(R(0.86) * 0.98, 0.028, '#fff', [0, 0.86, 0], { r: [HP, 0, 0], glass: 0.85, wob: 0 })
  })
  return 1.32
}
/** 酒吧的小圓瓶，前面貼一張圓標 */
export function flask(c: Clay, p: V3, liq: string, cap: string, badge: (c: Clay) => void) {
  c.at({ p, s: 0.9 }, (d) => {
    d.lathe([[0, 0], [0.4, 0], [0.5, 0.08], [0.52, 0.42], [0.44, 0.74], [0.2, 0.9], [0.17, 1.1], [0.23, 1.14], [0, 1.15]], liq, [0, 0, 0], { gloss: 0.9 })
    d.puck(0.2, 0.2, cap, [0, 1.12, 0], { rad: 0.06 })
    d.at({ p: [0, 0.58, 0.47], r: [-0.3, 0, 0] }, (e) => { e.puck(0.27, 0.05, '#fffaf0', [0, 0, 0], { r: [HP, 0, 0], wob: 0 }); e.at({ p: [0, 0, 0.06] }, badge) })
  })
}
export const paw = (c: Clay, col: string, s = 1) => c.at({ s }, (d) => { d.ball(0.15, col, [0, -0.05, 0], { s: [1.2, 0.95, 0.35] }); for (const [x, y] of [[-0.19, 0.08], [-0.07, 0.18], [0.07, 0.18], [0.19, 0.08]]) d.ball(0.064, col, [x, y, 0], { s: [1, 1.15, 0.5] }) })
/** 面向 +z 的花 */
export function bloom(c: Clay, n: number, R: number, col: string, mid: string, midR: number, w: number) {
  for (const k of [0, 1]) for (let i = 0; i < n; i++) { const a = ((i + k * 0.5) / n) * Math.PI * 2; c.ball(1, k ? col : shade(col, -0.08), [Math.cos(a) * R * 0.62, Math.sin(a) * R * 0.62, k * 0.03], { s: [R * 0.42, w, 0.035], r: [0, 0, a] }) }
  c.ball(midR, mid, [0, 0, 0.05], { s: [1, 1, 0.45] })
}
export function roseHead(c: Clay, r: number, col: string) {
  c.ball(r * 0.8, shade(col, -0.12), [0, 0, -r * 0.25], { s: [1, 1, 0.8] })
  for (let k = 0; k < 3; k++) for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2 + k * 0.6, q = r * (0.72 - k * 0.24); c.ball(1, shade(col, k * 0.1 - 0.04), [Math.cos(a) * q, Math.sin(a) * q, r * (0.05 + k * 0.17)], { s: [r * 0.2, r * (0.55 - k * 0.11), r * 0.4], r: [0, 0, a] }) }
  c.ball(r * 0.24, shade(col, 0.18), [0, 0, r * 0.45])
}
export const tulipHead = (c: Clay, r: number, col: string) => { for (const [x, z, k] of [[-0.5, 0, 0], [0.5, 0, 0], [0, -0.35, -0.08], [0, 0.35, 0.18]]) c.ball(r, shade(col, k), [x * r, 0, z * r], { s: [0.66, 1.1, 0.5], r: [0, 0, -x * 0.35] }) }
export const lavender = (c: Clay, s = 1, col = '#a68be0') => c.at({ s }, (d) => { d.puck(0.03, 0.5, LEAF, [0, -0.45, 0], { rad: 0.01 }); for (let k = 0; k < 6; k++) for (let i = 0; i < 4; i++) { const a = i * HP + k * 0.7, r = 0.1 - k * 0.011; d.ball(0.075 - k * 0.006, i % 2 ? col : shade(col, 0.15), [Math.cos(a) * r, k * 0.105, Math.sin(a) * r]) } })
export const FLOWER: Record<string, (c: Clay) => void> = {
  rose: (c) => roseHead(c, 0.36, '#ef6d7f'), tulip: (c) => tulipHead(c, 0.3, '#ffa0c0'),
  sun: (c) => bloom(c, 11, 0.44, '#ffc93c', '#8a5a34', 0.2, 0.08), daisy: (c) => bloom(c, 9, 0.38, '#fffdf6', '#ffc94a', 0.13, 0.085),
  lav: (c) => { for (const x of [-0.18, 0, 0.18]) c.at({ p: [x, -0.15 + (x ? 0 : 0.12), x ? 0 : 0.08], r: [0, 0, -x * 1.2] }, (d) => lavender(d, 0.85)) },
}
/** 包好的花束：朝斜上方 */
export function bouquet(c: Clay, wrap: string, heads: string[], ribbon?: string, leaf = true) {
  c.lathe([[0.16, 0], [0.15, 0.08], [0.2, 0.4], [0.42, 0.88], [0.68, 1.32], [0.64, 1.34], [0.38, 0.96], [0, 0.6]], wrap, [0, 0, 0], { s: [1, 1, 0.8], wob: 0.02 })
  c.slab([[-0.62, 0.05], [0, -0.7], [0.62, 0.05], [0.36, 0.2], [0, 0.04], [-0.36, 0.2]], 0.05, shade(wrap, 0.5), [0, 1.14, 0.5], { up: true, r: [0.12, 0, 0] })
  if (ribbon) { for (const s of [-1, 1]) { c.ring(0.17, 0.07, ribbon, [s * 0.2, 0.44, 0.28], { s: [1.1, 0.8, 1] }); c.box(0.11, 0.38, 0.05, ribbon, [s * 0.13, 0.2, 0.32], { r: [0, 0, s * 0.35], rad: 0.02 }) } c.ball(0.11, ribbon, [0, 0.44, 0.32]) }
  if (leaf) for (let i = 0; i < 12; i++) { const a = i * 0.524; if (Math.sin(a) < 0.3) c.leaf([Math.cos(a) * 0.4, 1.24, Math.sin(a) * 0.3], -a, i % 2 ? '#8cc06f' : LEAF, 1, 0.75, false) }
  const at: V3[] = heads.length === 3 ? [[-0.4, 1.5, 0.08], [0.4, 1.5, 0.08], [0, 1.86, -0.12]] : heads.length === 4 ? [[-0.42, 1.46, 0.1], [0.42, 1.46, 0.1], [0, 1.52, 0.42], [0, 1.92, -0.1]] : [[-0.42, 1.44, 0.12], [0.42, 1.44, 0.12], [0, 1.4, 0.36], [-0.28, 1.86, -0.1], [0.3, 1.86, -0.1]]
  heads.forEach((k, i) => c.at({ p: at[i], r: [-0.5, at[i][0] * 0.5, -at[i][0] * 0.4], s: 1.05 }, FLOWER[k]))
}
/** 木桶 */
export function tub(c: Clay, r: number, h: number, water?: string) {
  const n = 22
  for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; c.at({ r: [0, a, 0] }, (d) => d.box(((2 * Math.PI * r) / n) * 1.04, h, 0.13, i % 2 ? '#e3b27c' : '#edc38f', [0, h / 2, r], { rad: 0.045 })) }
  c.puck(r, 0.1, '#c9935c', [0, 0.02, 0])
  for (const y of [0.22, 0.72]) c.ring(r + 0.065, 0.045, '#c08048', [0, h * y, 0], { r: [HP, 0, 0] })
  if (water) { c.puck(r * 0.97, 0.1, water, [0, h * 0.72, 0], { gloss: 1, rad: 0.02, wob: 0 }); for (const [x, z, q] of [[-0.35, 0.3, 0.2], [0.4, -0.3, 0.24]]) c.ring(q * r, 0.014, shade(water, 0.5), [x * r, h * 0.72 + 0.1, z * r], { r: [HP, 0, 0], s: [1.3, 0.8, 1] }) }
  return h * 0.72 + 0.1
}
export const duck = (c: Clay, s = 1) => c.at({ s }, (d) => { d.ball(0.36, '#ffd84f', [0, 0.27, -0.04], { s: [1, 0.76, 1.2] }); d.ball(0.26, '#ffd84f', [0, 0.62, 0.18]); d.ball(0.1, '#f59a34', [0, 0.58, 0.44], { s: [1.3, 0.5, 1] }); d.cone(0.13, 0.24, '#ffd84f', [0, 0.36, -0.36], { r: [-1, 0, 0] }); for (const q of [-1, 1]) { d.ball(0.036, '#4a3b36', [q * 0.11, 0.69, 0.4], { gloss: 0.8 }); d.ball(0.17, '#f7c638', [q * 0.33, 0.3, -0.06], { s: [0.35, 0.7, 1.15] }) } })
/** 捲起來的毛巾：捲口朝前 */
export const towel = (c: Clay, col: string, p: V3) => c.at({ p, r: [HP, 0, 0] }, (d) => { d.puck(0.3, 0.98, '#fffdf8', [0, -0.49, 0], { rad: 0.1, wob: 0.012 }); for (const y of [-0.16, 0.16]) d.puck(0.309, 0.12, col, [0, y, 0], { rad: 0.03 }); d.tube(Array.from({ length: 20 }, (_, i): V3 => { const a = i * 0.62, r = 0.03 + i * 0.0115; return [Math.cos(a) * r, 0.49, Math.sin(a) * r] }), 0.024, col) })
export const planet = (c: Clay, r: number, col: string, ring: string) => c.at({ r: [0.35, 0, -0.35] }, (d) => { d.ball(r, col); d.ring(r * 1.45, r * 0.13, ring, [0, 0, 0], { r: [HP, 0, 0], s: [1, 1, 0.6] }); d.ring(r * 0.93, r * 0.07, shade(col, 0.25), [0, r * 0.35, 0], { r: [HP, 0, 0] }) })
export const comet = (c: Clay, s: number, col = '#8fd0ea') => c.at({ s }, (d) => { d.star(0.3, 0.16, '#fff0b0', [0.18, 0.14, 0], { up: true, inner: 0.6 }); for (const [x, y, l] of [[-0.18, 0.02, 0.5], [-0.06, -0.16, 0.42], [-0.3, 0.2, 0.36]]) d.cap(0.06, l, col, [x, y, 0.02], { r: [0, 0, -0.95] }) })
export const catHead = (c: Clay, col: string, s = 1) => c.at({ s }, (d) => { d.ball(0.3, col, [0, 0, 0], { s: [1.12, 0.92, 0.45] }); for (const q of [-1, 1]) { d.cone(0.13, 0.26, col, [q * 0.2, 0.16, 0], { r: [0, 0, -q * 0.3], s: [1, 1, 0.6] }); d.ball(0.03, '#5b3a28', [q * 0.11, 0.02, 0.135]) } d.tube([[-0.06, -0.06, 0.14], [-0.03, -0.085, 0.145], [0, -0.06, 0.15], [0.03, -0.085, 0.145], [0.06, -0.06, 0.14]], 0.012, '#5b3a28') })
/** 星盤：立著面向前方，stars 用線連起來 */
export function starPlate(c: Clay, R: number, items: [number, number, string][]) {
  c.puck(R, 0.14, '#f2c65a', [0, 0, -0.07], { r: [HP, 0, 0], rad: 0.06, gloss: 0.4, wob: 0 }); c.puck(R * 0.9, 0.05, '#3c4a86', [0, 0, 0.055], { r: [HP, 0, 0], rad: 0.02, wob: 0 })
  for (let i = 0; i < 16; i++) { const a = i * 2.4, q = R * 0.8 * Math.sqrt((i + 0.5) / 16); c.ball(0.018, '#aab8ee', [Math.cos(a) * q, Math.sin(a) * q, 0.11]) }
  for (let i = 1; i < items.length; i++) c.tube([[items[i - 1][0] * R, items[i - 1][1] * R, 0.12], [items[i][0] * R, items[i][1] * R, 0.12]], 0.02, '#fff3c4')
  for (const [x, y, k] of items) c.at({ p: [x * R, y * R, 0.16], s: R * 0.8 }, SKY[k])
}
export const SKY: Record<string, (c: Clay) => void> = {
  gold: (c) => c.star(0.3, 0.15, '#ffd24a', [0, 0, 0], { up: true, inner: 0.6, gloss: 0.4 }), pink: (c) => c.star(0.3, 0.15, '#ff9fbc', [0, 0, 0], { up: true, inner: 0.6, gloss: 0.4 }), blue: (c) => c.star(0.3, 0.15, '#7fc4f0', [0, 0, 0], { up: true, inner: 0.6, gloss: 0.4 }),
  planet: (c) => planet(c, 0.2, '#f5a469', '#ffe0a8'), cat: (c) => catHead(c, '#ffe9b8', 0.85), comet: (c) => comet(c, 0.75),
}
export const spool = (c: Clay, col: string) => { c.puck(0.34, 0.3, col, [0, 0.06, 0], { rad: 0.04 }); for (const y of [0, 0.34]) c.puck(0.4, 0.07, '#fff1de', [0, y, 0], { rad: 0.03 }); c.puck(0.12, 0.03, '#d9a56c', [0, 0.4, 0], { rad: 0.01 }) }
export const bow = (c: Clay, col: string, s = 1) => c.at({ s }, (d) => { for (const q of [-1, 1]) { d.ball(0.2, col, [q * 0.22, 0.03, 0], { s: [1.15, 0.85, 0.5], r: [0, 0, q * 0.3] }); d.ball(0.1, shade(col, -0.15), [q * 0.22, 0.03, 0.06], { s: [1, 0.55, 0.5] }); d.box(0.13, 0.32, 0.06, col, [q * 0.1, -0.2, -0.02], { r: [0, 0, q * 0.4], rad: 0.03 }) } d.ball(0.1, shade(col, 0.12), [0, 0.02, 0.06]) })
export const heartCard = (c: Clay, col: string) => { c.box(0.62, 0.5, 0.06, '#fffaf0', [0, 0.25, 0], { rad: 0.03 }); c.at({ p: [0, 0.25, 0.03] }, (d) => d.slab(heart(0.15), 0.05, col, [0, 0, 0], { up: true })) }
export { circle }
