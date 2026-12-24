import { circle, shade, type Clay, type P2, type V3 } from './kit'
import { CREAM, bowl, broccoli, carrot, egg, fishBody, glass, heart2, lemon, mound, mug, plate, scoop, straw, strawberry, swirl, tray } from './parts'

type M = (c: Clay) => { yaw?: number; pitch?: number } | void
const HP = Math.PI / 2
const LEAF = '#6fae5c'

/** 外帶紙杯（斜放蓋子在旁邊會太小，直接加杯蓋與杯套） */
function paper(c: Clay, body: string, sleeve: string, top: (c: Clay, y: number) => void, h = 1.4) {
  c.puck(0.46, h, body, [0, 0, 0], { top: 0.62, rad: 0.04 })
  c.puck(0.52, h * 0.42, sleeve, [0, h * 0.28, 0], { top: 0.6, rad: 0.03 })
  c.ring(0.62, 0.045, body, [0, h, 0], { r: [HP, 0, 0] })
  top(c, h)
}
/** 牛奶瓶 */
function bottle(c: Clay, liq: string, cap: string, badge: (c: Clay) => void) {
  c.lathe([[0, 0], [0.42, 0], [0.48, 0.06], [0.48, 0.85], [0.42, 1.06], [0.3, 1.24], [0.28, 1.4], [0.32, 1.44], [0.32, 1.54], [0, 1.55]], liq, [0, 0, 0], { gloss: 0.7 })
  c.puck(0.35, 0.16, cap, [0, 1.52, 0], { rad: 0.05 })
  c.at({ p: [0, 0.5, 0.45] }, badge)
}
const cow = (col: string) => (c: Clay) => { c.puck(0.27, 0.06, '#fffaf0', [0, 0, 0], { r: [HP, 0, 0] }); c.ball(0.1, col, [0, -0.03, 0.06], { s: [1.15, 0.9, 0.4] }); for (const [x, y] of [[-0.12, 0.05], [-0.045, 0.12], [0.045, 0.12], [0.12, 0.05]]) c.ball(0.042, col, [x, y, 0.06], { s: [1, 1.1, 0.5] }) }
/** 日式湯杯 */
function yunomi(c: Clay, col: string, tea: string, extra?: (c: Clay, y: number) => void) {
  c.lathe([[0, 0], [0.5, 0], [0.6, 0.05], [0.7, 0.4], [0.72, 0.92], [0.68, 0.96], [0.63, 0.9], [0.62, 0.5], [0, 0.45]], col, [0, 0, 0], { gloss: 0.3 })
  c.puck(0.635, 0.2, tea, [0, 0.62, 0], { gloss: 0.8, rad: 0.02 })
  c.ring(0.685, 0.02, shade(col, -0.15), [0, 0.3, 0], { r: [HP, 0, 0] })
  extra?.(c, 0.82)
  c.lathe([[0, 0], [0.6, 0], [0.92, 0.09], [0.9, 0.12], [0.55, 0.06], [0, 0.05]], shade(col, 0.25), [0, -0.08, 0])
}
const steam = (c: Clay, y: number, n = 3) => { for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * 0.3; c.tube([[x, y, 0], [x + 0.08, y + 0.14, 0], [x - 0.05, y + 0.28, 0], [x + 0.05, y + 0.42, 0]], 0.04, '#fffaf2') } }
const mint = (c: Clay, p: V3, s = 1) => { c.leaf(p, 0.4, LEAF, 0.6 * s, 0.6); c.leaf(p, 2.6, '#82c06c', 0.6 * s, 0.6); c.leaf(p, -1.4, '#82c06c', 0.5 * s, 0.4) }
/** 高腳杯 */
function stem(c: Clay, liq: string[], r = 0.62) {
  c.lathe([[0, 0], [0.42, 0], [0.42, 0.03], [0.08, 0.08], [0.05, 0.14], [0.05, 0.58], [0.1, 0.64]], '#e6f3fa', [0, 0, 0], { glass: 0.6, wob: 0 })
  c.at({ p: [0, 0.62, 0] }, (d) => {
    const n = 12
    const R = (k: number) => r * Math.sqrt(Math.min(1, 0.04 + k * 1.15))
    for (let i = 0; i < n; i++) { const a = i / n, b = (i + 1) / n; d.lathe([[0, a * 0.62], [R(a) * 0.93, a * 0.62], [R(b) * 0.93, b * 0.62], [0, b * 0.62]], mixAll(liq, a), [0, 0, 0], { smooth: false, gloss: 0.6, wob: 0, crease: 0.5 }) }
    d.lathe([[0.08, 0], [R(0.12), 0.09], [R(0.3), 0.22], [R(0.6), 0.44], [r * 1.0, 0.7], [r * 0.97, 0.86]], '#eefaff', [0, 0, 0], { glass: 0.15, wob: 0 })
    d.ring(r * 0.97, 0.02, '#fff', [0, 0.86, 0], { r: [HP, 0, 0], glass: 0.6, wob: 0 })
  })
  return 1.24
}
import { mix } from './parts'
const mixAll = (l: string[], k: number) => { const j = k * (l.length - 1), a = Math.floor(j); return mix(l[a], l[Math.min(l.length - 1, a + 1)], j - a) }
const berries = (c: Clay, p: V3, s = 1) => { ;[['#4f64a8', -0.09, 0.05], ['#e0435c', 0.08, 0.06], ['#4f64a8', 0.0, -0.09]].forEach(([k, x, z]) => c.ball(0.1 * s, k as string, [p[0] + (x as number) * s, p[1], p[2] + (z as number) * s], { gloss: 0.5 })) }
const latteArt = (c: Clay, y: number, r: number, col: string) => { c.slab(heart2(r), 0.03, col, [0, y, 0.02], { bevel: 0.012 }) }

/** 汽水泡泡：貼在杯裡的飲料表面，不會跑到杯外 */
const fizz = (c: Clay, r: number, h: number, col: string) => { for (let i = 0; i < 7; i++) { const a = 0.7 + ((i * 3) % 7) * 0.24, y = 0.24 + i * 0.13, q = r * (0.82 + (0.18 * y) / h) * 0.945; c.at({ p: [Math.cos(a) * q, y, Math.sin(a) * q], r: [0, HP - a, 0] }, (d) => d.ball(1, col, [0, 0, 0], { s: [0.03, 0.03, 0.012], gloss: 1 })) } }

export const DRINKS: Record<string, M> = {
  milk(c) {
    c.box(0.86, 1.05, 0.86, '#fffaf2', [0, 0.53, 0], { rad: 0.06 }); c.box(0.88, 0.42, 0.88, '#7cb8e0', [0, 0.3, 0], { rad: 0.06 })
    c.at({ p: [0, 1.03, 0] }, (d) => { d.slab([[-0.42, 0], [0.42, 0], [0.05, 0.38], [-0.05, 0.38]], 0.84, '#7cb8e0', [0, 0, -0.42], { up: true, curve: false, bevel: 0.03 }); d.box(0.09, 0.2, 0.84, '#a5d0ec', [0, 0.45, 0], { rad: 0.03 }) })
    c.at({ p: [0, 0.7, 0.43] }, cow('#f0a3a3')); return { yaw: 0.5, pitch: 0.3 }
  },
  latte(c) { paper(c, '#fffaf0', '#c98d5d', (d, y) => { d.puck(0.57, 0.06, '#c08552', [0, y - 0.04, 0], { gloss: 0.3 }); latteArt(d, y + 0.02, 0.36, '#fff4e0') }); c.at({ p: [0, 0.68, 0.55], r: [-0.07, 0, 0] }, (d) => d.slab(heart2(0.16), 0.05, '#fff4e0', [0, 0, 0], { up: true })); return { pitch: 0.62 } },
  americano(c) { paper(c, '#fffaf0', '#6d4a3a', (d, y) => { d.puck(0.67, 0.1, '#5a4038', [0, y - 0.02, 0], { rad: 0.04 }); d.puck(0.58, 0.1, '#5a4038', [0, y + 0.07, 0], { rad: 0.04 }); d.box(0.2, 0.05, 0.08, '#3c2a25', [0, y + 0.17, 0.36], { rad: 0.02 }) }); c.at({ p: [0, 0.68, 0.55], r: [HP - 0.07, 0, 0] }, (d) => { d.ball(0.15, '#f3d9b8', [0, 0, 0], { s: [0.8, 0.4, 1.1] }); d.tube([[0.02, 0.06, -0.14], [-0.03, 0.065, 0], [0.02, 0.06, 0.14]], 0.015, '#6d4a3a') }); return { pitch: 0.4 } },
  hotCocoa(c) { const y = mug(c, 0.72, 1.05, '#ec8f86', '#7a4a30'); mound(c, 7, 0.44, y, 0.12, (p, i) => c.box(0.25, 0.2, 0.25, i % 3 ? '#fffaf2' : '#ffd9dc', [p[0], p[1] + 0.03, p[2]], { rad: 0.08, r: [0.3 * i, i, 0.2] })); return { yaw: -0.5, pitch: 0.5 } },
  matchaLatte(c) { const y = mug(c, 0.72, 0.95, '#fff3e0', '#a9c971'); latteArt(c, y - 0.01, 0.36, '#fbfbe6'); c.leaf([0.75, 0.02, 0.5], 0.5, LEAF, 0.8, 0.2); return { yaw: -0.5, pitch: 0.65 } },
  lemonTea(c) { const y = glass(c, 0.52, 1.5, ['#c9661a', '#f09a2e'], { ice: true }); lemon(c, [0.42, y + 0.22, 0.16], 0.3, [0, 0.3, 0.2]); straw(c, [-0.12, 0.5, -0.1], 1.35, '#f08a7a', -0.12); mint(c, [-0.1, y + 0.12, 0.25]); return { pitch: 0.36 } },
  catnipSoda(c) { const y = glass(c, 0.5, 1.5, ['#38ae62', '#93dd86'], { ice: true }); straw(c, [0.1, 0.5, -0.1], 1.35, '#8f7fc4'); mint(c, [-0.18, y + 0.14, 0.14], 1.4); lemon(c, [-0.46, y + 0.2, 0], 0.26, [0, 0.3, 0], '#a8d86a', '#d6f0a8'); fizz(c, 0.5, 1.5, '#ecffe8'); return { pitch: 0.36 } },
  milkCocktail(c) { const y = stem(c, ['#ffe6ae', '#fffbf0', '#fffbf0']); c.at({ p: [0.42, y + 0.2, 0.1], r: [0, 0, 0.3] }, (d) => moon(d, 0.28)); c.star(0.13, 0.05, '#ffd45c', [-0.2, y + 0.005, 0.12], { gloss: 0.5 }); c.star(0.08, 0.04, '#ffe59a', [0.08, y + 0.005, 0.3], { r: [0, 0.6, 0], gloss: 0.5 }); return { pitch: 0.42 } },
  catnipTea(c) { const y = glass(c, 0.56, 1.3, ['#7da63a', '#b8cf5a'], { ice: true, base: 0.9 }); mint(c, [0, y + 0.16, 0.1], 1.7); straw(c, [0.2, 0.4, -0.1], 1.2, LEAF, 0.2); return { pitch: 0.42 } },
  berryFizz(c) { const y = glass(c, 0.5, 1.5, ['#c2224f', '#ee5a80', '#ffabbc'], { ice: true }); berries(c, [-0.1, y + 0.15, 0.2], 1.3); strawberry(c, [0.46, y + 0.2, 0.1], 0.2, [0, 0, 0.4]); straw(c, [0.05, 0.5, -0.15], 1.35, '#fff', 0.12); return { pitch: 0.36 } },
  starryDrink(c) { const y = stem(c, ['#7d4fb8', '#5a62cf', '#6fb6ee']); c.star(0.2, 0.08, '#ffd84f', [0.46, y + 0.16, 0.12], { up: true }); for (let i = 0; i < 9; i++) c.star(0.05, 0.03, i % 2 ? '#fff6c4' : '#ffd84f', [Math.cos(i * 2.4) * 0.09 * Math.sqrt(i + 1) * 1.6, y + 0.005, Math.sin(i * 2.4) * 0.09 * Math.sqrt(i + 1) * 1.6]); return { pitch: 0.42 } },
  midnightPurr(c) { stem(c, ['#6a2145', '#8e2f5c', '#a13c69'], 0.6); c.at({ p: [0.78, 0.09, 0.3] }, (d) => { for (let i = 0; i < 5; i++) d.ball(0.12, '#6f56a5', [(i % 3) * 0.19 - 0.16, i > 2 ? 0.17 : 0, i > 2 ? 0 : (i % 2) * 0.1], { gloss: 0.5 }) }); c.at({ p: [0, 1.0, 0.57], r: [-0.2, 0, 0] }, (d) => { d.ball(0.075, '#ffe1ea', [0, 0, 0], { s: [1.2, 0.9, 0.5] }); for (const [x, q] of [[-0.09, 0.07], [0, 0.11], [0.09, 0.07]]) d.ball(0.034, '#ffe1ea', [x, q, 0]) }); return { pitch: 0.36 } },
  honeyGinger(c) { const y = mug(c, 0.7, 1.05, '#8f9fd0', '#f0ad3e'); lemon(c, [0.1, y - 0.02, 0.14], 0.3, [-1.35, 0, 0]); c.ball(0.2, '#e3bd7c', [0.95, 0.13, 0.55], { s: [1.4, 0.7, 0.9], wob: 0.04 }); c.ball(0.13, '#e3bd7c', [1.12, 0.22, 0.5], { wob: 0.03 }); c.at({ p: [-0.1, y - 0.1, -0.2], r: [0.2, 0, 0.35] }, (d) => { d.puck(0.03, 0.8, '#b97c44', [0, 0, 0], { rad: 0.01 }); for (let i = 0; i < 4; i++) d.puck(0.1, 0.07, '#dd9c4c', [0, 0.72 + i * 0.09, 0], { rad: 0.03, gloss: 0.6 }) }); return { yaw: -0.4, pitch: 0.45 } },
  herbTea(c) { yunomi(c, '#9ccdb1', '#b8c968', (d, y) => { mint(d, [0.05, y + 0.02, 0.05], 1.3) }); return { pitch: 0.5 } },
  mintTea(c) { glass(c, 0.6, 1.05, ['#9cbd48', '#c3d86e'], { base: 0.85, fill: 0.78 }); mint(c, [0, 0.9, 0.05], 1.9); c.tube([[0.56, 0.86, 0], [0.88, 0.88, 0], [0.98, 0.56, 0], [0.84, 0.26, 0], [0.54, 0.28, 0]], 0.065, '#dff1f6', { glass: 0.55 }); return { yaw: -0.4, pitch: 0.5 } },
  gingerSoup(c) { yunomi(c, '#d98a63', '#6f3a1f', (d, y) => { for (const [x, z] of [[-0.18, 0.1], [0.2, 0.18], [0.05, -0.2]]) d.puck(0.17, 0.05, '#f0cf87', [x, y, z], { s: [1.1, 1, 0.85], wob: 0.02 }) }); steam(c, 1.02); return { pitch: 0.45 } },
  honeyLemon(c) { glass(c, 0.56, 1.35, ['#f0a014', '#ffd85a', '#ffe98c'], { fill: 0.84 }); lemon(c, [0.05, 1.16, 0.1], 0.36, [-1.3, 0.2, 0]); lemon(c, [0.5, 1.36, 0.1], 0.26, [0, 0.35, 0]); straw(c, [-0.2, 0.5, -0.12], 1.25, '#fff1c4', -0.1); return { pitch: 0.42 } },
  chickenSoup(c) { const y = bowl(c, 0.95, 0.74, '#f6e6cf', '#f2c766', 0.8); c.ball(0.3, '#f6d3a2', [-0.1, y + 0.02, 0.05], { s: [1.2, 0.7, 1], wob: 0.03 }); c.cap(0.07, 0.36, '#fff4e2', [0.32, y + 0.12, 0.12], { r: [0, 0, -1.2] }); for (const q of [-0.05, 0.05]) c.ball(0.075, '#fff4e2', [0.53, y + 0.2 + q, 0.12]); for (let i = 0; i < 7; i++) c.ball(0.055, '#e24a3c', [Math.cos(i * 0.9 + 0.4) * 0.62, y, Math.sin(i * 0.9 + 0.4) * 0.6], { s: [1.3, 0.8, 1], gloss: 0.6 }); mound(c, 5, 0.12, y + 0.24, 0.02, ([x, h, z]) => c.ring(0.05, 0.02, '#7fbd5c', [x - 0.12, h, z + 0.05], { r: [HP, 0, 0] })); return { pitch: 0.6 } },
  yogurt(c) { c.lathe([[0, 0], [0.5, 0], [0.56, 0.05], [0.7, 0.86], [0.74, 0.9], [0.7, 0.94], [0.64, 0.88], [0, 0.8]], '#8fc4e8', [0, 0, 0], { gloss: 0.2 }); c.puck(0.64, 0.12, '#fffdf6', [0, 0.76, 0], { gloss: 0.4 }); swirl(c, [0, 0.84, 0], 0.4, 0.3, '#fffdf6', 2, { gloss: 0.4 }); berries(c, [0.3, 0.98, 0.26], 1.3); berries(c, [-0.36, 0.95, 0.16], 1.1); mint(c, [0.02, 1.02, 0.3], 0.9); return { pitch: 0.55 } },
  galaxySoda(c) { const y = glass(c, 0.52, 1.5, ['#38248c', '#7446cc', '#e574cc'], { ice: true }); straw(c, [0.05, 0.5, -0.1], 1.35, '#ffd84f'); c.star(0.2, 0.08, '#ffd84f', [-0.44, y + 0.24, 0.12], { up: true, r: [0, 0.2, 0.2] }); for (let i = 0; i < 7; i++) { const a = (i - 3) * 0.3, y1 = 0.24 + ((i * 3) % 7) * 0.13, q = 0.52 * (0.82 + (0.18 * y1) / 1.5) * 0.93; c.star(0.055, 0.02, '#fff3b4', [Math.sin(a) * q, y1, Math.cos(a) * q], { up: true, r: [0, a, i] }) } return { pitch: 0.34 } },
  cola(c) { c.puck(0.45, 1.45, '#e5493f', [0, 0, 0], { top: 0.6, rad: 0.04 }); c.puck(0.535, 0.34, '#fffaf0', [0, 0.56, 0], { top: 0.572, rad: 0.02 }); c.at({ p: [0, 0.73, 0.56], r: [-0.1, 0, 0] }, (d) => d.slab(heart2(0.14), 0.05, '#e5493f', [0, 0, 0], { up: true })); c.puck(0.66, 0.1, '#fffaf0', [0, 1.42, 0], { rad: 0.04 }); c.puck(0.56, 0.07, '#fffaf0', [0, 1.5, 0]); straw(c, [0.08, 1.4, 0], 0.7, '#e5493f', 0.2); return { pitch: 0.36 } },
  bathMilk(c) { bottle(c, '#c99a6e', '#8a5a3c', cow('#8a5a3c')); return { yaw: 0.25, pitch: 0.28 } },
  fruitMilk(c) { bottle(c, '#ffd68c', '#f08f4a', (d) => { d.puck(0.27, 0.06, '#fffaf0', [0, 0, 0], { r: [HP, 0, 0] }); d.puck(0.17, 0.05, '#f79a3c', [0, 0, 0.04], { r: [HP, 0, 0] }); d.ball(1, LEAF, [0.08, 0.18, 0.08], { s: [0.09, 0.045, 0.03], r: [0, 0, 0.5] }) }); return { yaw: 0.25, pitch: 0.28 } },
  berryMilk(c) { bottle(c, '#ffb7c3', '#ea5f73', (d) => { d.puck(0.27, 0.06, '#fffaf0', [0, 0, 0], { r: [HP, 0, 0] }); d.at({ s: [1, 1, 0.5], p: [0, 0, 0.05] }, (e) => strawberry(e, [0, 0, 0], 0.18)) }); return { yaw: 0.25, pitch: 0.28 } },
  barleyTea(c) { glass(c, 0.62, 1.2, ['#9a4a0e', '#cf7f22'], { base: 0.92, fill: 0.8 }); mound(c, 16, 0.5, 1.0, 0.1, (p) => c.ball(0.15, '#fff6e2', p, { wob: 0.02 })); c.tube([[0.6, 0.98, 0], [0.98, 1.0, 0], [1.08, 0.6, 0], [0.96, 0.25, 0], [0.58, 0.28, 0]], 0.085, '#dff1f6', { glass: 0.6 }); c.at({ p: [-0.9, 0.06, 0.45] }, (d) => { for (let i = 0; i < 7; i++) for (const s of [-1, 1]) d.ball(1, '#e3b35a', [i * 0.1, 0.02, s * 0.06], { s: [0.08, 0.05, 0.045], r: [0, -s * 0.6, 0] }) }); return { yaw: -0.35, pitch: 0.4 } },
  ramune(c) { c.lathe([[0, 0], [0.34, 0], [0.4, 0.06], [0.4, 0.72], [0.36, 0.86], [0.23, 0.98], [0.3, 1.12], [0.3, 1.28], [0.2, 1.42], [0.2, 1.52]], '#6cc6e2', [0, 0, 0], { gloss: 1 }); c.ball(0.17, '#d9f6ff', [0, 1.18, 0.17], { gloss: 1 }); c.puck(0.25, 0.2, '#f08aa0', [0, 1.48, 0]); c.puck(0.415, 0.36, '#fffaf0', [0, 0.24, 0], { rad: 0.02 }); for (const [x, k] of [[-0.12, '#f08aa0'], [0.13, '#f5b84a']] as [number, string][]) c.ball(0.1, k, [x, 0.42, 0.39], { s: [1, 1, 0.4] }); return { yaw: 0.2, pitch: 0.28 } },
  iceSoda(c) { const y = glass(c, 0.54, 1.45, ['#2cb35c', '#7fdc82'], { fill: 0.86 }); scoop(c, [0, y + 0.3, 0], 0.4, '#fff4d6'); c.ball(0.12, '#e33f45', [0.12, y + 0.76, 0.05], { gloss: 0.9 }); c.tube([[0.12, y + 0.84, 0.05], [0.2, y + 1.0, 0.03], [0.34, y + 1.08, 0]], 0.02, LEAF); straw(c, [0.28, 0.5, -0.15], 1.3, '#f08a7a', 0.18); fizz(c, 0.54, 1.45, '#e8ffe4'); return { pitch: 0.32 } },
  iceCocoa(c) { const y = mug(c, 0.7, 1.05, '#8ec9b5', '#6d3f28'); swirl(c, [0, y - 0.04, 0], 0.52, 0.42, '#fffaf0', 2.4); for (let i = 0; i < 12; i++) { const q = 0.2 + (i % 3) * 0.07; c.box(0.07, 0.03, 0.03, '#7a4a30', [Math.cos(i * 2.4) * q, y - 0.03 + 0.42 * (1 - Math.pow(q / 0.47, 1.39)), Math.sin(i * 2.4) * q], { rad: 0.01, r: [0, i, 0.3] }) }; return { yaw: -0.5, pitch: 0.42 } },
}
export function moon(c: Clay, R: number, col = '#ffd45c') {
  const p: P2[] = []
  for (let i = 0; i <= 16; i++) { const a = -2.2 + (i / 16) * 4.4 + Math.PI; p.push([Math.cos(a) * R, Math.sin(a) * R]) }
  for (let i = 1; i < 12; i++) { const a = 1.9 - (i / 12) * 3.8 + Math.PI; p.push([Math.cos(a) * R * 0.72 + R * 0.42, Math.sin(a) * R * 0.72]) }
  return c.slab(p, R * 0.42, col, [0, 0, 0], { up: true, curve: false, bevel: R * 0.09 })
}
export { HP, LEAF, berries, broccoli, bowl, carrot, circle, CREAM, egg, fishBody, latteArt, mint, plate, steam, tray, type M }
