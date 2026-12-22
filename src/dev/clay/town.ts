// 黏土大地圖用的小房子（成品合成在 public/map/town.webp）
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { shade, type Clay, type P2, type V3 } from './kit'
import { HP, type M } from './drinks'
import { mug, swirl } from './parts'

const WALL = '#fbe8cb', TRIM = '#fff4e2', WOOD = '#a86a3c', PANE = '#7cc0e4', GREEN = '#6cab3c', LEAF2 = '#7cba46'
const V = { yaw: 0, pitch: 0.42 }

/** 上面比下面窄的屋頂 */
export function roofBox(c: Clay, w: number, h: number, d: number, col: string, p: V3, kx = 0.86, kz = 0.55, rad = 0.1) {
  const g = new RoundedBoxGeometry(w, h, d, 8, Math.min(rad, h / 2.05))
  const a = g.attributes.position
  for (let i = 0; i < a.count; i++) { const t = a.getY(i) / h + 0.5; a.setX(i, a.getX(i) * (1 + (kx - 1) * t)); a.setZ(i, a.getZ(i) * (1 + (kz - 1) * t)) }
  c.geo(g, col, { p })
}
export const bush = (c: Clay, p: V3, s = 1) => c.at({ p, s }, (d) => { d.ball(0.26, GREEN, [0, 0.2, 0], { wob: 0.02 }); d.ball(0.2, LEAF2, [0.22, 0.16, 0.08], { wob: 0.02 }); d.ball(0.19, LEAF2, [-0.2, 0.15, 0.1], { wob: 0.02 }) })
const pane = (c: Clay, x: number, y: number, z: number, w = 0.34, h = 0.32) => {
  c.box(w + 0.1, h + 0.1, 0.08, TRIM, [x, y, z], { rad: 0.035 }); c.box(w, h, 0.09, PANE, [x, y, z + 0.015], { rad: 0.03, gloss: 0.5 })
  c.box(0.035, h, 0.1, TRIM, [x, y, z + 0.02], { rad: 0.012 }); c.box(w, 0.035, 0.1, TRIM, [x, y, z + 0.02], { rad: 0.012 })
}
const door = (c: Clay, x: number, z: number, col = WOOD, h = 0.62) => { c.box(0.44, h + 0.06, 0.08, TRIM, [x, h / 2 + 0.03, z], { rad: 0.04 }); c.box(0.35, h, 0.1, col, [x, h / 2, z + 0.02], { rad: 0.04 }); c.ball(0.032, '#f5c84f', [x + 0.11, h / 2, z + 0.08]) }

interface House { roof: string; wall?: string; stripe?: string; w?: number; h?: number; d?: number; door?: string; kx?: number; kz?: number; icon?: (c: Clay) => void; iy?: number; is?: number; plain?: boolean }
function house(c: Clay, o: House) {
  const w = o.w ?? 1.75, h = o.h ?? 1.02, d = o.d ?? 1.3, z = d / 2
  c.box(w, h, d, o.wall ?? WALL, [0, h / 2, 0], { rad: 0.09 })
  c.box(w + 0.08, 0.1, d + 0.08, TRIM, [0, 0.05, 0], { rad: 0.04 })
  roofBox(c, w + 0.3, 0.52, d + 0.36, o.roof, [0, h + 0.22, 0], o.kx, o.kz)
  if (o.stripe) {
    const n = 9, k = (w + 0.28) / n
    for (let i = 0; i < n; i++) c.at({ p: [(i - (n - 1) / 2) * k, h + 0.02, z + 0.17], r: [-0.95, 0, 0] }, (e) => e.cap(k * 0.5, 0.26, i % 2 ? '#fff6e8' : o.stripe!, [0, -0.1, 0], { s: [1, 1, 0.5], wob: 0 }))
  }
  if (!o.plain) { door(c, 0, z, o.door); pane(c, -w * 0.33, 0.46, z); pane(c, w * 0.33, 0.46, z) }
  bush(c, [-w / 2 - 0.2, 0, z - 0.1], 0.95); bush(c, [w / 2 + 0.2, 0, z - 0.1], 0.95)
  if (o.icon) c.at({ p: [0, h + (o.iy ?? 0.36), z * 0.66], s: (o.is ?? 1) * 1.1 }, o.icon)
  return V
}
/** 圓角招牌板 */
const board = (c: Clay, w: number, h: number, col: string, f: (c: Clay) => void, edge = TRIM) => { c.box(w + 0.1, h + 0.1, 0.13, edge, [0, h / 2, 0], { rad: 0.06 }); c.box(w, h, 0.14, col, [0, h / 2, 0.02], { rad: 0.05 }); c.at({ p: [0, h / 2, 0.1] }, f) }
const paw = (c: Clay, s: number, col: string) => c.at({ s }, (d) => { d.ball(1, col, [0, -0.1, 0], { s: [0.3, 0.23, 0.08] }); for (const [x, y] of [[-0.33, 0.12], [-0.12, 0.27], [0.12, 0.27], [0.33, 0.12]]) d.ball(1, col, [x, y, 0], { s: [0.1, 0.13, 0.07] }) })

export const TOWN: Record<string, M> = {
  photo: (c) => house(c, { roof: '#ef9aa6', stripe: '#ef8794', icon: (d) => { d.box(0.95, 0.6, 0.4, '#f3a0ac', [0, 0.32, 0], { rad: 0.12 }); d.box(0.36, 0.2, 0.3, '#e88594', [0, 0.66, 0], { rad: 0.07 }); d.puck(0.25, 0.2, TRIM, [0, 0.32, 0.14], { r: [HP, 0, 0] }); d.puck(0.19, 0.22, '#54536a', [0, 0.32, 0.15], { r: [HP, 0, 0], gloss: 0.8 }); d.ball(0.05, '#fff', [-0.06, 0.4, 0.37]); d.ball(0.06, '#ffd35c', [0.35, 0.54, 0.18]) } }),
  furniture: (c) => house(c, { roof: '#7fc4a5', icon: (d) => { const k = '#eab650'; d.box(0.84, 0.62, 0.24, k, [0, 0.42, -0.14], { rad: 0.12 }); d.box(0.72, 0.24, 0.5, shade(k, 0.12), [0, 0.2, 0.08], { rad: 0.09 }); for (const s of [-1, 1]) d.box(0.22, 0.4, 0.56, shade(k, -0.05), [s * 0.42, 0.24, 0.06], { rad: 0.1 }) } }),
  bakery: (c) => house(c, { roof: '#ec7d5e', stripe: '#e9674c', icon: (d) => { d.ball(1, '#e2993f', [0, 0.28, 0.05], { s: [0.72, 0.34, 0.34], r: [0, 0, 0.14], gloss: 0.2 }); for (const x of [-0.36, -0.05, 0.27]) d.ball(1, '#fbd992', [x, 0.52 + x * 0.12, 0.2], { s: [0.055, 0.17, 0.09], r: [-0.4, 0, -0.5] }) } }),
  restaurant: (c) => house(c, { roof: '#ec845c', icon: (d) => {
    const k = '#fff6e6'
    d.cap(0.065, 0.42, k, [-0.24, 0.28, 0]); d.box(0.32, 0.12, 0.12, k, [-0.24, 0.52, 0], { rad: 0.05 }); for (const x of [-0.12, 0, 0.12]) d.cap(0.042, 0.24, k, [-0.24 + x, 0.68, 0])
    d.cap(0.065, 0.42, k, [0.24, 0.28, 0]); d.slab([[-0.09, 0], [0.09, 0], [0.15, 0.24], [0.06, 0.5], [-0.09, 0.5]], 0.12, k, [0.24, 0.38, -0.06], { up: true })
  } }),
  observatory(c) {
    c.lathe([[0, 0], [1.12, 0], [1.14, 0.1], [1.04, 0.14], [1.0, 0.8], [1.12, 0.86], [1.12, 1], [0, 1]], '#fbe8cf', [0, 0, 0], { smooth: false })
    c.lathe([[0.98, 0], [0.96, 0.3], [0.72, 0.72], [0.36, 0.94], [0, 1]], '#7079c9', [0, 0.98, 0])
    c.tube(Array.from({ length: 11 }, (_, i): V3 => { const a = (i / 10) * Math.PI; return [Math.cos(a) * 0.99, 0.98 + Math.sin(a) * 1.01, 0.28] }), 0.07, '#fbe8cf')
    c.at({ p: [0.2, 1.52, 0.5], r: [0, 0.2, -0.95] }, (d) => { d.puck(0.2, 0.62, '#f3d58c', [0, 0, 0]); d.puck(0.25, 0.36, '#f0c968', [0, 0.52, 0]); d.puck(0.19, 0.4, '#5c5a78', [0, 0.52, 0], { gloss: 0.7 }) })
    door(c, 0, 1.02); for (const s of [-1, 1]) c.at({ r: [0, s * 0.72, 0] }, (d) => pane(d, 0, 0.5, 1.0, 0.26, 0.3))
    bush(c, [-1.3, 0, 0.3], 1.2); bush(c, [1.3, 0, 0.3], 1.2); bush(c, [-1.65, 0, 0.0], 0.9); bush(c, [1.65, 0, 0], 0.9)
    return V
  },
  supermarket: (c) => house(c, { roof: '#58ad7c', stripe: '#4ea673', icon: (d) => {
    const k = '#fff6e6'
    d.slab([[-0.38, 0.62], [0.5, 0.62], [0.36, 0.22], [-0.28, 0.22]], 0.3, '#cdeadb', [0, 0, -0.15], { up: true, curve: false }); for (const x of [-0.2, 0.04, 0.28]) d.box(0.05, 0.4, 0.06, k, [x, 0.42, 0.16], { rad: 0.02 }); for (const y of [0.24, 0.42, 0.6]) d.box(0.82 - (0.6 - y) * 0.5, 0.06, 0.06, k, [0.05, y, 0.16], { rad: 0.02 })
    d.tube([[-0.62, 0.78, 0], [-0.44, 0.76, 0.05], [-0.28, 0.16, 0.05], [0.4, 0.14, 0.05]], 0.045, k); for (const x of [-0.2, 0.32]) d.ball(0.085, '#5c5a78', [x, 0.03, 0.1])
  } }),
  sweets: (c) => house(c, { roof: '#6cc5bd', stripe: '#5cbdb4', is: 0.62, iy: 0.32, icon: (d) => { d.cone(0.42, 0.8, '#e9b05c', [0, 0.8, 0], { r: [Math.PI, 0, 0] }); d.ring(0.4, 0.09, '#dc9c46', [0, 0.8, 0], { r: [HP, 0, 0] }); swirl(d, [0, 0.8, 0], 0.62, 0.95, '#fff0e4', 2.6) } }),
  bar: (c) => house(c, { roof: '#4a6bb8', door: '#5c5a78', is: 0.72, icon: (d) => { mug(d, 0.42, 0.85, '#ffc53d', '#fff'); for (const x of [-0.18, 0.02, 0.2]) d.box(0.07, 0.5, 0.06, '#ffe28e', [x, 0.4, 0.4 - Math.abs(x) * 0.3], { rad: 0.02 }); for (let i = 0; i < 9; i++) d.ball(0.19, '#fffaf0', [Math.cos(i * 0.7) * 0.3, 0.9 + (i % 2) * 0.05, Math.sin(i * 0.7) * 0.3]); d.ball(0.28, '#fffaf0', [0, 1.02, 0]) } }),
  clinic: (c) => house(c, { roof: '#f6b8b8', wall: '#fff2e4', door: '#6fb0dc', icon: (d) => board(d, 0.76, 0.62, '#fffdf8', (e) => { e.box(0.42, 0.15, 0.08, '#ec6a68', [0, 0, 0], { rad: 0.04 }); e.box(0.15, 0.42, 0.08, '#ec6a68', [0, 0, 0], { rad: 0.04 }) }) }),
  cafe(c) {
    c.puck(0.98, 1.0, WALL, [0, 0, 0]); c.puck(1.03, 0.1, TRIM, [0, 0, 0])
    c.lathe([[1.3, 0], [1.32, 0.06], [1.02, 0.36], [0.7, 0.5], [0, 0.55]], '#5d9d66', [0, 1.0, 0])
    for (let i = 0; i < 26; i++) { const a = (i / 26) * Math.PI * 2; c.at({ p: [Math.sin(a) * 1.18, 1.04, Math.cos(a) * 1.18], r: [0, a, 0] }, (d) => d.cap(0.145, 0.24, i % 2 ? '#fff6e8' : '#5d9d66', [0, 0, 0], { r: [-0.65, 0, 0], s: [1, 1, 0.5], wob: 0 })) }
    door(c, 0, 0.98); for (const s of [-1, 1]) c.at({ r: [0, s * 0.68, 0] }, (d) => pane(d, 0, 0.48, 0.96, 0.36, 0.32))
    c.at({ p: [0, 1.5, 0.15], s: 0.8 }, (d) => { d.lathe([[0, 0], [0.5, 0], [0.86, 0.1], [0.84, 0.15], [0, 0.1]], TRIM); d.at({ p: [0, 0.1, 0] }, (e) => { mug(e, 0.52, 0.58, '#fffaf0', '#9a6238') }) })
    bush(c, [-1.25, 0, 0.45]); bush(c, [1.25, 0, 0.45]); return V
  },
  library: (c) => house(c, { roof: '#4a78c4', w: 2.35, h: 1.05, icon: (d) => { for (const s of [-1, 1]) { d.box(0.52, 0.62, 0.1, '#e8b85a', [s * 0.27, 0.32, -0.04], { r: [0, -s * 0.25, 0], rad: 0.04 }); d.box(0.47, 0.56, 0.16, '#fffaf0', [s * 0.25, 0.34, 0.03], { r: [0, -s * 0.25, 0], rad: 0.06 }); for (const y of [0.24, 0.36, 0.48]) d.box(0.3, 0.035, 0.03, '#d5bfa4', [s * 0.26, y, 0.13], { r: [0, -s * 0.25, 0], rad: 0.012 }) } } }),
  store: (c) => house(c, { roof: '#5bb08a', stripe: '#4ea67e', w: 2.35, icon: (d) => board(d, 0.98, 0.52, '#3f9a70', (e) => {
    const t = (pts: P2[]) => e.tube(pts.map(([x, y]): V3 => [x, y, 0]), 0.042, '#fffaf0')
    t([[-0.33, 0.09], [-0.27, 0.16], [-0.17, 0.15], [-0.13, 0.06], [-0.22, -0.05], [-0.34, -0.15]]); e.box(0.27, 0.075, 0.08, '#fffaf0', [-0.22, -0.155, 0], { rad: 0.03 })
    e.box(0.075, 0.36, 0.08, '#fffaf0', [0.28, 0, 0], { rad: 0.03 }); e.box(0.34, 0.075, 0.08, '#fffaf0', [0.21, -0.07, 0], { rad: 0.03 }); e.box(0.075, 0.27, 0.08, '#fffaf0', [0.14, 0.055, 0], { r: [0, 0, -0.45], rad: 0.03 })
  }) }),
  boutique: (c) => house(c, { roof: '#a48ad6', icon: (d) => { d.slab([[-0.2, 0.66], [-0.1, 0.6], [0.1, 0.6], [0.2, 0.66], [0.52, 0.48], [0.4, 0.26], [0.27, 0.32], [0.27, -0.04], [-0.27, -0.04], [-0.27, 0.32], [-0.4, 0.26], [-0.52, 0.48]], 0.2, '#ffd27a', [0, 0.06, -0.1], { up: true, curve: false, bevel: 0.07 }); d.at({ p: [0, 0.3, 0.12] }, (e) => paw(e, 0.42, '#fffaf0')) } }),
  home(c) {
    c.box(1.9, 1.0, 1.3, WALL, [0, 0.5, 0], { rad: 0.09 }); c.box(1.98, 0.1, 1.38, TRIM, [0, 0.05, 0], { rad: 0.04 })
    c.slab([[-0.96, 0], [0.96, 0], [0, 0.86]], 1.28, WALL, [0, 0.94, -0.64], { up: true, curve: false })
    for (const s of [-1, 1]) c.box(1.55, 0.17, 1.62, '#ec7b58', [s * 0.61, 1.38, 0], { r: [0, 0, -s * 0.73], rad: 0.08 })
    c.cap(0.1, 1.42, '#ec7b58', [0, 1.9, 0], { r: [HP, 0, 0] })
    c.box(0.3, 0.62, 0.3, '#fbe0c0', [0.62, 1.75, -0.1], { rad: 0.05 }); c.box(0.38, 0.13, 0.38, TRIM, [0.62, 2.06, -0.1], { rad: 0.05 })
    door(c, 0, 0.65); pane(c, -0.6, 0.5, 0.65); pane(c, 0.6, 0.5, 0.65); c.at({ p: [0, 1.25, 0.69] }, (d) => { d.puck(0.17, 0.08, TRIM, [0, 0, -0.03], { r: [HP, 0, 0] }); d.puck(0.12, 0.1, PANE, [0, 0, -0.03], { r: [HP, 0, 0], gloss: 0.5 }) })
    bush(c, [-1.2, 0, 0.5]); bush(c, [1.2, 0, 0.5]); return V
  },
  florist: (c) => { house(c, { roof: '#f4a8b4', stripe: '#f08fa0', icon: (d) => { d.puck(0.4, 0.12, '#fffaf0', [0, 0.4, -0.04], { r: [HP, 0, 0] }); for (let i = 0; i < 6; i++) { const a = i * 1.047; d.ball(0.12, '#f0836c', [Math.cos(a) * 0.17, 0.4 + Math.sin(a) * 0.17, 0.12], { s: [1, 1, 0.5] }) } d.ball(0.095, '#ffd35c', [0, 0.4, 0.16]) } }); for (let i = 0; i < 8; i++) c.ball(0.085, ['#f58fa4', '#ffd35c', '#fffaf0', '#c9a4e8'][i % 4], [(i < 4 ? -0.88 : 0.45) + (i % 4) * 0.14, 0.16 + (i % 2) * 0.09, 0.85]); for (const x of [-0.67, 0.66]) c.box(0.68, 0.16, 0.22, '#c98a55', [x, 0.08, 0.84], { rad: 0.05 }); return V },
  post: (c) => house(c, { roof: '#ea7d5f', icon: (d) => { d.box(0.92, 0.62, 0.15, '#fffaf0', [0, 0.32, 0], { rad: 0.06 }); d.tube([[-0.4, 0.55, 0.09], [0, 0.26, 0.11], [0.4, 0.55, 0.09]], 0.03, '#dcc0a2'); d.ball(0.075, '#ec6a68', [0, 0.28, 0.12]) } }),
  salon: (c) => { house(c, { roof: '#a98fd8', iy: 0.55, is: 1.1, icon: (d) => { const k = '#fffaf0'; for (const s of [-1, 1]) { d.cap(0.06, 0.52, k, [s * 0.1, 0.55, 0.02 * s], { r: [0, 0, s * 0.45] }); d.ring(0.14, 0.05, '#ef8794', [-s * 0.21, 0.13, 0.1], {}) } d.ball(0.055, '#ffd35c', [0, 0.36, 0.08]) } }); c.at({ p: [1.0, 0.12, 0.74] }, (d) => { d.puck(0.13, 0.85, '#fffaf0', [0, 0, 0]); for (let i = 0; i < 4; i++) d.ring(0.125, 0.035, i % 2 ? '#6fa8dc' : '#ec6a68', [0, 0.15 + i * 0.19, 0], { r: [HP + 0.4, 0, 0] }); d.puck(0.17, 0.09, '#f0b0b0', [0, -0.04, 0]); d.ball(0.15, '#f0b0b0', [0, 0.9, 0], { s: [1, 0.7, 1] }) }); return V },
  greenhouse(c) {
    c.box(2.2, 0.22, 1.35, '#fbe8cf', [0, 0.11, 0], { rad: 0.06 })
    for (let i = 0; i < 12; i++) { const x = -0.88 + (i % 6) * 0.35; c.ball(0.2, i % 2 ? GREEN : '#5fa848', [x, 0.38 + (i % 3) * 0.08, i < 6 ? 0.3 : -0.25], { wob: 0.03 }); if (i % 3 === 0) c.ball(0.07, '#f58fa4', [x, 0.58, 0.42]) }
    const arch = (z: number): V3[] => Array.from({ length: 9 }, (_, i) => { const a = (i / 8) * Math.PI; return [Math.cos(a) * 1.02, 0.45 + Math.sin(a) ** 0.8 * 0.75, z] })
    for (const z of [-0.6, 0, 0.6]) { c.tube([[1.02, 0.2, z], ...arch(z), [-1.02, 0.2, z]], 0.05, '#fdfaf0') }
    for (const i of [1, 3, 5, 7]) { const [x, y] = arch(0)[i]; c.box(0.07, 0.07, 1.25, '#fdfaf0', [x, y, 0], { rad: 0.03 }) }
    for (const x of [-0.5, 0, 0.5]) c.box(0.06, 0.85 + (x ? 0 : 0.1), 0.06, '#fdfaf0', [x, 0.65, 0.6], { rad: 0.025 }); c.box(2.0, 0.06, 0.06, '#fdfaf0', [0, 0.66, 0.6], { rad: 0.025 })
    c.slab([[-1, 0], [1, 0], [0.97, 0.4], [0.7, 0.86], [0, 1.0], [-0.7, 0.86], [-0.97, 0.4]], 1.15, '#d4f1ea', [0, 0.2, -0.57], { up: true, glass: 0.3 })
    bush(c, [-1.25, 0, 0.45]); bush(c, [1.25, 0, 0.45]); return V
  },
  museum(c) {
    c.box(2.5, 0.12, 1.75, '#f3e0c6', [0, 0.06, 0.08], { rad: 0.05 }); c.box(2.3, 0.12, 1.6, '#fbe8cf', [0, 0.17, 0.05], { rad: 0.05 })
    c.box(1.95, 1.0, 1.0, '#f3dcbc', [0, 0.72, -0.12], { rad: 0.06 }); door(c, 0, 0.4, '#5a90c4', 0.86)
    for (const x of [-0.88, -0.46, 0.46, 0.88]) { c.puck(0.115, 0.95, '#fff6e8', [x, 0.22, 0.62]); c.box(0.31, 0.09, 0.31, '#fff6e8', [x, 1.16, 0.62], { rad: 0.03 }) }
    c.box(2.25, 0.16, 1.6, '#fbe8cf', [0, 1.28, 0.02], { rad: 0.05 }); c.slab([[-1.1, 0], [1.1, 0], [0, 0.6]], 1.45, '#fbe8cf', [0, 1.34, -0.7], { up: true, curve: false })
    for (const s of [-1, 1]) c.box(1.36, 0.13, 1.66, '#5a90d2', [s * 0.58, 1.69, 0], { r: [0, 0, -s * 0.5], rad: 0.05 })
    c.at({ p: [0, 1.55, 0.79] }, (d) => paw(d, 0.46, '#a86a3c')); bush(c, [-1.4, 0, 0.4]); bush(c, [1.4, 0, 0.4]); return V
  },
  townhall(c) {
    for (const s of [-1, 1]) { c.box(1.1, 0.78, 1.0, WALL, [s * 1.05, 0.39, -0.1], { rad: 0.08 }); roofBox(c, 1.3, 0.42, 1.25, '#4f86d6', [s * 1.05, 0.95, -0.1], 0.88, 0.45); pane(c, s * 0.85, 0.42, 0.4, 0.26); pane(c, s * 1.3, 0.42, 0.4, 0.26) }
    c.box(1.1, 1.35, 1.2, '#fdeed6', [0, 0.67, 0], { rad: 0.08 }); c.slab([[-0.52, 0], [0.52, 0], [0, 0.5]], 1.15, '#fdeed6', [0, 1.3, -0.57], { up: true, curve: false })
    for (const s of [-1, 1]) c.box(0.92, 0.13, 1.42, '#4f86d6', [s * 0.35, 1.6, 0], { r: [0, 0, -s * 0.76], rad: 0.05 })
    c.at({ p: [0, 1.22, 0.62] }, (d) => { d.puck(0.27, 0.09, '#c98a55', [0, 0, -0.03], { r: [HP, 0, 0] }); d.puck(0.21, 0.11, '#fffdf6', [0, 0, -0.03], { r: [HP, 0, 0] }); d.tube([[0, 0.12, 0.1], [0, 0, 0.1], [0.09, -0.04, 0.1]], 0.02, '#5b3a28') })
    door(c, 0, 0.62, WOOD, 0.72); c.box(1.2, 0.1, 0.5, TRIM, [0, 0.05, 0.85], { rad: 0.04 }); c.box(0.95, 0.18, 0.3, TRIM, [0, 0.09, 0.75], { rad: 0.04 })
    c.puck(0.035, 0.62, TRIM, [0, 1.85, 0]); c.slab([[0, 0], [0.42, -0.04], [0.34, 0.12], [0.42, 0.26], [0, 0.26]], 0.06, '#ec6a68', [0.02, 2.17, 0], { up: true, curve: false })
    bush(c, [-1.75, 0, 0.35]); bush(c, [1.75, 0, 0.35]); return V
  },
  bath: (c) => { house(c, { roof: '#8f6a54', wall: '#f0d3ac', plain: true, w: 2.3, icon: (d) => { d.puck(0.42, 0.14, '#ec7f66', [0, 0.42, -0.05], { r: [HP, 0, 0] }); for (const x of [-0.15, 0, 0.15]) d.tube([[x, 0.32, 0.12], [x + 0.045, 0.42, 0.12], [x - 0.03, 0.5, 0.12], [x + 0.02, 0.6 + (x ? 0 : 0.05), 0.12]], 0.028, '#fffaf0'); d.tube([[-0.24, 0.32, 0.12], [-0.14, 0.23, 0.12], [0.14, 0.23, 0.12], [0.24, 0.32, 0.12]], 0.028, '#fffaf0') } }); c.box(0.78, 0.66, 0.1, '#6d4a3a', [0, 0.33, 0.65], { rad: 0.04 }); for (const x of [-0.26, 0, 0.26]) c.box(0.24, 0.3, 0.08, '#5a80b8', [x, 0.6, 0.73], { rad: 0.03 }); for (const x of [-0.78, 0.78]) c.at({ p: [x, 0.45, 0.66] }, (d) => { d.box(0.5, 0.5, 0.08, '#8f6a54', [0, 0, 0], { rad: 0.03 }); d.box(0.42, 0.42, 0.09, '#fff2d2', [0, 0, 0.01], { rad: 0.03 }); d.box(0.03, 0.42, 0.1, '#8f6a54', [0, 0, 0.015], { rad: 0.01 }); d.box(0.42, 0.03, 0.1, '#8f6a54', [0, 0, 0.015], { rad: 0.01 }) }); return V },
  tackle: (c) => house(c, { roof: '#5fa394', stripe: '#5b9ed0', icon: (d) => { d.at({ p: [0, 0.32, 0.02], r: [HP, 0, 0] }, (e) => { e.ball(0.4, '#6db4ec', [-0.08, 0, 0], { s: [1.3, 0.5, 0.8], gloss: 0.4 }); e.slab([[0.32, 0], [0.66, 0.3], [0.62, 0], [0.66, -0.3]], 0.16, '#5aa3e0', [0, -0.08, 0], { bevel: 0.06 }); e.ball(0.06, '#4a3b36', [-0.36, 0.16, -0.06], { gloss: 0.9 }) }) } }),
  playground(c) {
    c.box(0.6, 0.12, 0.6, '#ffd27a', [-0.45, 0.85, 0], { rad: 0.05 }); for (const [x, z] of [[-0.7, 0.25], [-0.2, 0.25], [-0.7, -0.25], [-0.2, -0.25]]) c.cap(0.055, 1.2, '#ef8794', [x, 0.65, z])
    roofBox(c, 0.82, 0.34, 0.82, '#6fb0dc', [-0.45, 1.42, 0], 0.2, 0.2); c.at({ p: [0.32, 0.46, 0], r: [0, 0, -0.72] }, (d) => { d.box(1.25, 0.09, 0.42, '#8fd08a', [0, 0, 0], { rad: 0.04 }); for (const s of [-1, 1]) d.box(1.25, 0.2, 0.08, '#76bd72', [0, 0.06, s * 0.21], { rad: 0.035 }) })
    c.at({ p: [-0.95, 0.42, 0], r: [0, 0, -0.25] }, (d) => { for (const s of [-1, 1]) d.cap(0.035, 0.85, TRIM, [0, 0, s * 0.18]); for (let i = 0; i < 4; i++) d.box(0.05, 0.05, 0.36, TRIM, [0, -0.32 + i * 0.21, 0], { rad: 0.02 }) }); return { yaw: 0.25, pitch: 0.42 }
  },
  fountain(c) {
    c.lathe([[0, 0], [1.2, 0], [1.24, 0.08], [1.2, 0.3], [1.12, 0.36], [1.0, 0.32], [0.98, 0.18], [0, 0.16]], '#f3dcbc', [0, 0, 0]); c.puck(1.0, 0.1, '#58bde2', [0, 0.17, 0], { gloss: 0.8 }); c.puck(0.42, 0.3, '#f3dcbc', [0, 0.2, 0], { top: 0.34 })
    // 招財貓噴水池
    const g = '#f6c445'; c.at({ p: [0, 0.48, 0], s: 0.95 }, (d) => { d.ball(0.36, g, [0, 0.3, 0], { s: [1, 1, 0.9], gloss: 0.5 }); d.ball(0.36, g, [0, 0.82, 0.03], { s: [1.12, 0.9, 0.95], gloss: 0.5 }); for (const s of [-1, 1]) { d.cone(0.15, 0.24, g, [s * 0.24, 1.04, 0], { r: [0, 0, -s * 0.25], gloss: 0.5 }); d.ball(0.035, '#5b3a28', [s * 0.13, 0.84, 0.36]) } d.cap(0.1, 0.34, g, [0.42, 0.78, 0.08], { gloss: 0.5, r: [0, 0, -0.2] }); d.ball(0.13, g, [0.48, 1.05, 0.1], { gloss: 0.5 }); d.ring(0.27, 0.05, '#e0584e', [0, 0.56, 0.02], { r: [HP, 0, 0] }); d.tube([[-0.06, 0.74, 0.39], [-0.03, 0.72, 0.395], [0, 0.74, 0.4], [0.03, 0.72, 0.395], [0.06, 0.74, 0.39]], 0.012, '#5b3a28') })
    return { pitch: 0.55 }
  },
  tree(c) { c.puck(0.13, 0.55, '#a8744a', [0, 0, 0], { top: 0.1 }); c.ball(0.5, GREEN, [0, 0.85, 0], { wob: 0.02, s: [1, 1.05, 1] }); c.ball(0.25, LEAF2, [0.28, 1.05, 0.22], { wob: 0.02 }); c.ball(0.22, LEAF2, [-0.3, 0.8, 0.3], { wob: 0.02 }); return V },
  bush(c) { bush(c, [0, 0, 0], 1); return V },
  palm(c) { c.tube([[0, 0, 0], [0.05, 0.5, 0], [0.18, 1.05, 0]], 0.08, '#b98a5a'); for (let i = 0; i < 7; i++) c.at({ p: [0.18, 1.08, 0], r: [0, i * 0.9, 0] }, (d) => d.ball(1, i % 2 ? GREEN : LEAF2, [0.33, -0.03, 0], { s: [0.38, 0.06, 0.13], r: [0, 0, -0.3] })); return V },
  parasol(c) { c.puck(0.04, 0.9, TRIM, [0, 0, 0]); c.lathe([[0.62, 0], [0.45, 0.2], [0, 0.34]], '#f08f78', [0, 0.72, 0]); c.ball(0.08, '#fff6e8', [0, 1.08, 0]); c.box(0.72, 0.1, 0.34, '#8fd0ea', [0.5, 0.07, 0.4], { rad: 0.04, r: [0, 0.3, 0] }); return V },
  pin(c) { c.slab(Array.from({ length: 40 }, (_, i): P2 => { const a = -HP + 0.62 + (i / 39) * (Math.PI * 2 - 1.24); return [Math.cos(a) * 0.62, 1.2 + Math.sin(a) * 0.62] }).concat([[-0.13, 0.1], [-0.06, 0.02], [0.06, 0.02], [0.13, 0.1]]), 0.42, '#ec7f7a', [0, 0, -0.21], { up: true, curve: false, bevel: 0.18, gloss: 0.3 }); c.at({ p: [0, 1.2, 0.2] }, (d) => paw(d, 1.0, '#fffaf0')); return { yaw: 0, pitch: 0.08 } },
}

