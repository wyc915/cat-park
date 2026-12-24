// 九家店手上成品的分層零件：每樣材料在每個位置各算一張，遊戲裡再疊起來
// 圖名：b-容器、i-材料-位置、t-材料-位置（放最上面時的裝飾）、f-收尾-層數、x-連線、front（容器前緣）
import { broccoli, carrot, fishBody, lemon, softRice, strawberry, swirl, tomato } from './jobParts'
import { bloom, bow, catHead, duck, FLOWER, heartCard, HP, LEAF, lavender, paw, SKY, starPlate, tub } from './jobProps'
import { heart, shade, type Clay, type Opt, type P2, type V3 } from './kit'
import { moon } from './drinks'
import { BAR, chipBag, COF, flag, JAM, juice, milkBox, patty, pawCookie, petal } from './shopJobs'
import { SNACKS } from './snacks'

type F = (c: Clay) => void
export interface Part { f: F; under?: F; floor?: boolean }
export interface LayerSet {
  /** 放在底座上的位置（原點在底座頂面中央） */
  held?: Opt
  /** 泡泡裡從多高看下去 */
  pitch?: number
  parts: Record<string, Part>
  /** 用來決定泡泡裡的大小 */
  full: string[]
  /** 拍立得的窗：左下、右上角 */
  window?: [V3, V3]
}
const six = (o: Record<string, (slot: number) => F>, n: number, under?: (slot: number) => F) =>
  Object.fromEntries(Object.entries(o).flatMap(([id, f]) => Array.from({ length: n }, (_, k) => [`i-${id}-${k}`, { f: f(k), under: under?.(k) }] as [string, Part])))

/* ---------- 咖啡廳：玻璃杯三層 ---------- */
const GR = 0.62, GH = 1.42
const cupR = (y: number) => GR * (0.82 + 0.18 * (y / GH)) * 0.93
const cupY = (k: number) => 0.08 + (k * GH * 0.82) / 3
const band = (col: string, k: number): F => (c) => c.lathe([[0, cupY(k)], [cupR(cupY(k)), cupY(k)], [cupR(cupY(k + 1)), cupY(k + 1)], [0, cupY(k + 1)]], col, [0, 0, 0], { smooth: false, gloss: 0.6, wob: 0, crease: 0.5 })
const cubes = (y: number, r: number, n: number, s: number): F => (c) => { for (let i = 0; i < n; i++) { const a = i * 2.4 + 0.4, q = r * Math.sqrt((i + 0.4) / n); c.box(s, s, s, i % 2 ? '#e4f5fc' : '#f4fcff', [Math.cos(a) * q, y, Math.sin(a) * q], { rad: s * 0.2, r: [i, i * 1.3, i * 0.5], gloss: 1 }) } }
const iceBand = (k: number): F => (c) => { band('#c9e8f5', k)(c); for (let i = 0; i < 11; i++) { const a = (i / 11) * Math.PI * 2, y = cupY(k) + 0.2; c.box(0.24, 0.24, 0.1, '#eefaff', [Math.sin(a) * cupR(y) * 0.93, y, Math.cos(a) * cupR(y) * 0.93], { rad: 0.04, r: [0, a, (i % 3 - 1) * 0.35], gloss: 1 }) } }
const chocoBits = (y: number, cream: boolean): F => (c) => { for (let i = 0; i < 14; i++) { const q = cream ? 0.42 - i * 0.027 : 0.44 * Math.sqrt((i + 0.5) / 14), h = cream ? 0.2 + i * 0.03 : 0.03; c.box(0.13, 0.05, 0.055, i % 3 ? '#6b4029' : '#8a5638', [Math.cos(i * 2.4) * q, y + h, Math.sin(i * 2.4) * q + 0.02], { rad: 0.014, r: [cream ? 0.4 : 0, i, cream ? 0.4 : 0] }) } }
const cream = (n: number): F => (c) => swirl(c, [0, cupY(n), 0], 0.54, 0.62, '#fffaf0', 2.6)
const cafe: LayerSet = {
  parts: {
    'b-glass': { floor: true, f: (c) => { c.lathe([[0, 0], [GR * 0.82, 0], [GR * 0.82, 0.03], [GR, GH], [GR * 0.93, GH]], '#cfe9f2', [0, 0, 0], { smooth: false, glass: 0.16, wob: 0 }); c.puck(GR * 0.8, 0.09, '#e8f6fa', [0, 0, 0], { glass: 0.6, rad: 0.03 }); c.ring(GR * 0.965, 0.026, '#ffffff', [0, GH, 0], { r: [HP, 0, 0], glass: 0.75, wob: 0 }) } },
    ...six({ ...Object.fromEntries(Object.entries(COF).map(([id, col]) => [id, (k: number) => band(col, k)])), ice: iceBand }, 3, (k) => (k ? band('#fff', k - 1) : () => {})),
    ...Object.fromEntries([1, 2].map((k) => [`t-ice-${k}`, { f: cubes(cupY(k + 1) + 0.03, 0.4, 6, 0.27), under: band('#fff', k) }])),
    ...Object.fromEntries([2, 3].flatMap((n) => [
      [`f-cream-${n}`, { f: cream(n), under: band('#fff', n - 1) }], [`f-choco-${n}`, { f: chocoBits(cupY(n), false), under: band('#fff', n - 1) }], [`f-choco-${n}b`, { f: chocoBits(cupY(n), true), under: cream(n) }],
    ])),
    front: { f: (c) => { c.ring(GR * 0.965, 0.03, '#ffffff', [0, GH, 0], { r: [HP, 0, 0], glass: 0.85, wob: 0, arc: Math.PI }); c.tube([[-GR * 0.5, 0.3, GR * 0.72], [-GR * 0.56, 1.15, GR * 0.76]], 0.03, '#fff', { glass: 0.55 }) } },
  },
  full: ['b-glass', 'i-milk-2', 'f-cream-3'],
}

/* ---------- 食堂：盤子上四個位置，咖哩鋪底 ---------- */
const plate: F = (c) => { c.lathe([[0, 0], [0.7, 0], [0.78, 0.04], [1.12, 0.2], [1.2, 0.3], [1.15, 0.33], [0.9, 0.18], [0, 0.13]], '#fff6e6', [0, 0, 0], { gloss: 0.25 }) }
const curry: F = (c) => c.puck(0.98, 0.1, '#b06c32', [0, 0.16, 0], { gloss: 0.05, rad: 0.03 })
const SPOT: V3[] = [[-0.42, 0.22, 0.02], [0.46, 0.22, 0.12], [0.24, 0.2, -0.52], [0.0, 0.24, 0.6]]
const dish = (f: F, s = [1, 1, 1, 0.8]) => (k: number): F => (c) => c.at({ p: SPOT[k], s: s[k] }, f)
const restaurant: LayerSet = {
  held: { s: 0.86 },
  parts: {
    'b-plate': { floor: true, f: plate },
    'i-curry-0': { under: plate, f: (c) => { curry(c); ([[0.05, 0.84, '#f58f3c'], [-0.34, 0.78, '#f7c75c'], [0.44, 0.74, '#8fbf5a'], [-0.7, 0.52, '#f58f3c'], [0.8, 0.36, '#f7c75c']] as [number, number, string][]).forEach(([x, z, k], i) => c.box(0.18, 0.15, 0.18, k, [x, 0.31, z], { rad: 0.05, r: [0.3, i, 0.2], gloss: 0.3 })) } },
    ...six({
      rice: dish((c) => softRice(c, [0, 0.12, 0], 0.5, 0.7, 0.018, 0.35)),
      patty: dish((c) => patty(c, [0, 0.03, 0], 0.95)),
      // 放在後排時墊高、立起來一點，才不會被前面的菜擋住
      fish: (k) => dish((c) => c.at(k === 2 ? { p: [0.04, 0.27, 0.02], r: [0.75, 0.12, 0] } : { p: [0, 0.12, 0], r: [0.2, 0.18, 0] }, (d) => { fishBody(d, [0, 0, 0], 0.52, '#6f86a6', '#f6e3cd'); for (const x of [-0.13, 0.02, 0.17]) d.tube([[x + 0.03, 0.168, -0.08], [x, 0.172, -0.02], [x - 0.03, 0.16, 0.05]], 0.014, '#6b4633') }))(k),
      egg: (k) => dish((c) => { for (const [x, z, a] of [[-0.2, -0.08, 0.1], [0.2, 0.0, -0.08]]) c.at({ p: [x, k === 2 ? 0.13 : 0.02, z], r: [0, HP + a, 0] }, (d) => { d.cap(0.18, 0.26, '#ffd45a', [0, 0.17, 0], { r: [0, 0, HP], gloss: 0.3 }); d.tube([[-0.16, 0.33, 0], [0, 0.35, 0.01], [0.16, 0.33, 0]], 0.018, '#f0ab32') }) })(k),
      veg: dish((c) => { broccoli(c, [-0.12, 0, -0.06], 1.05); broccoli(c, [0.2, 0, 0.0], 0.85); tomato(c, [-0.34, 0.14, 0.12], 0.14); carrot(c, [0.02, 0.2, 0.24], 0.8, [0.6, 0.3, 0]) }),
    }, 4, () => (c) => curry(c)),
    'f-flag-0': { f: (c) => flag(c, [-0.42, 0.52, -0.1], '#ef6f5e') },
    'f-ketchup-0': { under: curry, f: (c) => c.tube([[-0.34, 0.36, 0.74], [-0.24, 0.38, 0.9], [-0.12, 0.38, 0.72], [0.0, 0.38, 0.92], [0.12, 0.38, 0.73], [0.24, 0.38, 0.9], [0.34, 0.36, 0.72]], 0.06, '#e8422e', { gloss: 1 }) },
  },
  full: ['b-plate', 'i-rice-0', 'i-veg-2', 'f-flag-0'],
}

/* ---------- 酒吧：高腳杯三層 ---------- */
const bowl = (y: number) => 0.7 * Math.sqrt(Math.min(1, 0.05 + (y / 0.86) * 1.05))
const barY = (k: number) => [0.02, 0.29, 0.51, 0.7][k]
const pour = (col: string, k: number): F => (c) => c.at({ p: [0, 0.6, 0] }, (d) => { const y = barY(k), y1 = barY(k + 1), m = (y + y1) / 2; d.lathe([[0, y], [bowl(y) * 0.93, y], [bowl(m) * 0.93, m], [bowl(y1) * 0.93, y1], [0, y1]], col, [0, 0, 0], { smooth: false, gloss: 0.7, wob: 0, crease: 0.5 }) })
const barTop = (n: number) => 0.6 + barY(n)
const bar: LayerSet = {
  parts: {
    'b-coupe': { floor: true, f: (c) => { c.lathe([[0, 0], [0.44, 0], [0.44, 0.04], [0.09, 0.09], [0.06, 0.14], [0.06, 0.55], [0.12, 0.62]], '#c9b8ee', [0, 0, 0], { glass: 0.75, wob: 0 }); c.at({ p: [0, 0.6, 0] }, (d) => { d.lathe([[0.1, 0], ...[0.1, 0.25, 0.4, 0.6, 0.86].map((q): P2 => [bowl(q), q])], '#d9cdf4', [0, 0, 0], { glass: 0.2, wob: 0 }); d.ring(bowl(0.86) * 0.98, 0.028, '#fff', [0, 0.86, 0], { r: [HP, 0, 0], glass: 0.85, wob: 0 }) }) } },
    ...six(Object.fromEntries(Object.entries(BAR).map(([id, col]) => [id, (k: number) => pour(col, k)])), 3, (k) => (k ? pour('#fff', k - 1) : () => {})),
    ...Object.fromEntries([0, 1, 2].map((k) => [`t-star-${k}`, { f: (c: Clay) => { const R = bowl(barY(k + 1)) * 0.8; for (let i = 0; i < 6; i++) { const q = R * Math.sqrt((i + 0.4) / 6); c.star(0.085, 0.03, '#fff3b4', [Math.cos(i * 2.4) * q, barTop(k + 1) + 0.01, Math.sin(i * 2.4) * q]) } } }])),
    ...Object.fromEntries([2, 3].flatMap((n) => [
      [`f-candy-${n}`, { f: (c: Clay) => c.star(0.25, 0.12, '#ffd84f', [0.46, 1.56, 0.16], { up: true, r: [0, 0, -0.2] }) }],
      [`f-lemon-${n}`, { f: (c: Clay) => lemon(c, [0.52, 1.52, 0.12], 0.28, [0, 0.35, 0.1], '#ffd84a', '#ffe98a') }],
    ])),
    front: { f: (c) => { c.ring(bowl(0.86) * 0.98, 0.032, '#fff', [0, 1.46, 0], { r: [HP, 0, 0], glass: 0.9, wob: 0, arc: Math.PI }); c.tube([[-0.4, 1.0, 0.38], [-0.5, 1.3, 0.42]], 0.028, '#fff', { glass: 0.6 }) } },
  },
  full: ['b-coupe', 'i-milk-2', 'f-candy-3'],
}

/* ---------- 麵包店：圓麵包夾餡 ---------- */
const wavy = (n: number): P2[] => Array.from({ length: 28 }, (_, i) => { const a = (i / 28) * Math.PI * 2, r = 0.7 + 0.045 * Math.sin(a * 7 + n); return [Math.cos(a) * r, Math.sin(a) * r] })
const bunBase: F = (c) => { c.puck(0.7, 0.34, '#e6a453', [0, 0, 0], { rad: 0.14 }); c.puck(0.66, 0.06, '#fbe3b0', [0, 0.31, 0], { rad: 0.02 }) }
const spread = (col: string, k: number, gloss = 0.3): F => (c) => { c.slab(wavy(k * 2), 0.21, col, [0, 0.36 + k * 0.19, 0], { bevel: 0.095, gloss }) }
const below = (k: number): F => (k ? spread('#fff', k - 1) : bunBase)
const SOFT = ['cream', 'custard', 'matcha']
const cakeTop = (n: number) => 0.36 + n * 0.19 + 0.02
const bakery: LayerSet = {
  parts: {
    'b-bun': { floor: true, f: bunBase },
    ...six(Object.fromEntries(Object.entries(JAM).map(([id, col]) => [id, (k: number) => spread(col, k, SOFT.includes(id) ? 0.3 : 0.8)])), 3, below),
    ...Object.fromEntries([0, 1, 2].flatMap((k) => SOFT.map((id) => [`t-${id}-${k}`, { f: (c: Clay) => swirl(c, [0, cakeTop(k + 1) - 0.06, 0], 0.5, 0.34, JAM[id as 'cream'], 2), under: spread('#fff', k) }]))),
    ...Object.fromEntries([1, 2, 3].flatMap((n) => [
      [`f-berry-${n}`, { f: (c: Clay) => strawberry(c, [0, cakeTop(n) + 0.38, 0.03], 0.27, [0.15, 0, 0.15]), under: spread('#fff', n - 1) }],
      [`f-cookie-${n}`, { f: (c: Clay) => pawCookie(c, [0, cakeTop(n) + 0.4, 0.02], [-0.25, 0, 0.12], 0.95), under: spread('#fff', n - 1) }],
    ])),
  },
  full: ['b-bun', 'i-cream-2', 'f-berry-3'],
}

/* ---------- 花店：四色包裝紙，花放四個位置 ---------- */
const wrap = (col: string): F => (c) => {
  c.lathe([[0.16, 0], [0.15, 0.08], [0.2, 0.4], [0.42, 0.88], [0.68, 1.32], [0.64, 1.34], [0.38, 0.96], [0, 0.6]], col, [0, 0, 0], { s: [1, 1, 0.8], wob: 0.02 })
  c.slab([[-0.62, 0.05], [0, -0.7], [0.62, 0.05], [0.36, 0.2], [0, 0.04], [-0.36, 0.2]], 0.05, shade(col, 0.5), [0, 1.14, 0.5], { up: true, r: [0.12, 0, 0] })
}
const HEAD: V3[] = [[-0.42, 1.46, 0.1], [0.42, 1.46, 0.1], [0, 1.52, 0.42], [0, 1.92, -0.1]]
const leafy: F = (c) => { for (let i = 0; i < 9; i++) c.at({ p: [0, -0.18, (i % 2) * 0.06], r: [0.1, 0, 0] }, (d) => d.leaf([0, 0, 0], 0, ['#6fae5c', '#8cc06f', '#a9d48a'][i % 3], 1.25, 0.35 + i * 0.3)); c.ball(0.12, LEAF, [0, -0.1, 0]) }
const florist: LayerSet = {
  parts: {
    ...Object.fromEntries([['pink', '#f9c9d4'], ['green', '#cfe6c4'], ['kraft', '#f3d3a4'], ['blue', '#cfd9f5']].map(([id, col]) => [`b-${id}`, { floor: true, f: wrap(col) }])),
    ...six(Object.fromEntries(['rose', 'tulip', 'sun', 'daisy', 'lav', 'leaf'].map((id) => [id, (k: number): F => (c) => c.at({ p: HEAD[k], r: [-0.5, HEAD[k][0] * 0.5, -HEAD[k][0] * 0.4], s: 1.05 }, FLOWER[id] ?? leafy)])), 4),
    'f-ribbon-0': { f: (c) => c.at({ p: [0, 0.42, 0.34], s: 1.05 }, (d) => bow(d, '#6fb0e8', 1)) },
    'f-card-0': { f: (c) => c.at({ p: [0.02, 0.42, 0.62], r: [-0.12, 0, 0.1], s: 0.92 }, (d) => heartCard(d, '#ef7d8f')) },
  },
  full: ['b-pink', 'i-sun-0', 'i-sun-1', 'i-sun-3'],
}

/* ---------- 便利商店：紙袋 ---------- */
const KR = '#e6bd8a'
const GOOD: V3[] = [[-0.36, 0.5, 0.06], [0.36, 0.5, 0.0], [0.0, 0.74, -0.24]]
const inBag = (f: F) => (k: number): F => (c) => c.at({ p: GOOD[k] }, f)
const store: LayerSet = {
  parts: {
    'b-bag': { floor: true, f: (c) => { c.box(1.5, 0.08, 0.85, KR, [0, 0.05, 0], { rad: 0.03 }); c.box(1.5, 1.05, 0.06, shade(KR, -0.12), [0, 0.55, -0.42], { rad: 0.028, wob: 0.012 }); for (const x of [-0.73, 0.73]) c.box(0.06, 1.05, 0.85, shade(KR, -0.06), [x, 0.55, 0], { rad: 0.028, wob: 0.012 }) } },
    ...six({
      onigiri: inBag((c) => c.at({ p: [0, 0.22, 0], s: 0.42 }, (d) => void SNACKS.onigiri(d))),
      sandwich: (k) => inBag((c) => c.at({ p: [[0.07, -0.12, 0][k], 0.3, 0], s: 0.36, r: [0, 0.3, 0] }, (d) => void SNACKS.sandwich(d)))(k),
      milk: inBag((c) => milkBox(c, [0, -0.06, 0], 0.84)),
      noodle: inBag((c) => c.at({ p: [0, 0.16, 0], s: 0.46 }, (d) => void SNACKS.cupNoodle(d))),
      chips: inBag((c) => chipBag(c, [0, -0.02, 0], '#f3c33f', 0.84)),
      juice: inBag((c) => juice(c, [0, 0.0, 0], 0.82)),
    }, 3),
    front: { f: (c) => { c.box(1.5, 1.05, 0.06, KR, [0, 0.55, 0.42], { rad: 0.028, wob: 0.012 }); c.at({ p: [0, 0.52, 0.47] }, (e) => paw(e, '#f08a5a', 1.5)) } },
  },
  full: ['b-bag', 'i-chips-2', 'i-milk-1'],
}

/* ---------- 照相館：四種背景的拍立得，貓由遊戲畫上去 ---------- */
const polaroid = (bg: string, deco: F): F => (c) => {
  c.box(1.78, 2.0, 0.09, '#fffdf8', [0, 1.0, 0], { rad: 0.04, wob: 0 }); c.box(1.52, 1.44, 0.04, bg, [0, 1.16, 0.04], { rad: 0.02, wob: 0 })
  deco(c); c.at({ p: [0, 0.2, 0.05] }, (d) => d.slab(heart(0.1), 0.03, '#f59ab0', [0, 0, 0], { up: true }))
}
const CORNER: [number, number, number][] = [[-0.58, 1.68, 0.09], [0.55, 1.72, 0.07], [0.64, 1.3, 0.05], [-0.64, 1.25, 0.05], [0.02, 1.8, 0.05]]
const photo: LayerSet = {
  held: { p: [0, -0.05, 0.12], r: [-0.42, 0, 0] }, pitch: 0,
  parts: {
    'b-star': { floor: true, f: polaroid('#5b66b4', (c) => { for (const [x, y, s] of CORNER) c.star(s, 0.03, '#ffe9a0', [x, y, 0.065], { up: true }) }) },
    'b-flower': { floor: true, f: polaroid('#f9c3d2', (c) => { for (const [x, y, s] of CORNER) c.at({ p: [x, y, 0.07] }, (d) => bloom(d, 5, s * 1.5, '#fffdf8', '#f7c75c', s * 0.5, s * 0.6)) }) },
    'b-cloud': { floor: true, f: polaroid('#a9dcf5', (c) => { for (const [x, y, s] of CORNER.slice(0, 4)) for (const q of [-1, 0, 1]) c.ball(s * (q ? 0.9 : 1.3), '#fffdf8', [x + q * s * 1.05, y - (q ? 0.02 : 0), 0.065], { s: [1, 0.8, 0.25] }) }) },
    'b-grass': { floor: true, f: polaroid('#bfe3a8', (c) => { for (const [x, y, s] of CORNER.slice(0, 4)) c.at({ p: [x, y, 0.07], s: s * 6 }, (d) => paw(d, '#fffdf8')) }) },
  },
  full: ['b-star'],
  window: [[-0.76, 0.44, 0.06], [0.76, 1.88, 0.06]],
}

/* ---------- 澡堂：木桶裡每種材料有自己的地方 ---------- */
const TY = 0.85 * 0.72 + 0.1
const water: F = (c) => { c.puck(0.9, 0.1, '#fff', [0, TY - 0.1, 0], { rad: 0.02, wob: 0 }) }
const ringAt = (a: number, q: number): [number, number] => [Math.cos(a) * q, Math.sin(a) * q]
const bath: LayerSet = {
  held: { p: [0, -0.09, 0] },
  parts: {
    'b-tub': { floor: true, f: (c) => void tub(c, 1.0, 0.85, '#8fdcd8') },
    'i-yuzu-0': { under: water, f: (c) => { lemon(c, [-0.42, TY + 0.03, 0.28], 0.26, [-HP + 0.1, 0, 0], '#ffc93c', '#ffe38a'); lemon(c, [0.3, TY + 0.03, -0.42], 0.24, [-HP + 0.1, 0, 0.6], '#ffc93c', '#ffe38a') } },
    'i-petal-0': { under: water, f: (c) => { [[0.45, 0.35, 0.3], [0.02, 0.62, 1.2], [-0.6, -0.25, 2], [0.68, -0.05, 0.9], [-0.1, -0.7, 0.2]].forEach(([x, z, a], i) => petal(c, [x, TY + 0.03, z], i % 2 ? '#ffb1c2' : '#f58ba3', [0.15, a, 0])) } },
    'i-lav-0': { under: water, f: (c) => { for (const [a, q] of [[1.05, 0.6], [2.95, 0.62], [5.3, 0.6]]) { const [x, z] = ringAt(a, q); c.at({ p: [x, TY + 0.08, z], r: [-HP + 0.2, 0, a * 2] }, (d) => lavender(d, 0.62, '#a68be0')) } } },
    'i-herb-0': { under: water, f: (c) => { for (const [a, q] of [[0.15, 0.62], [1.75, 0.5], [3.7, 0.66], [5.0, 0.6]]) { const [x, z] = ringAt(a, q); for (const k of [0, 1, 2]) c.leaf([x, TY + 0.02, z], a + k * 2.1, k % 2 ? '#8cc86c' : LEAF, 0.62, 0.15) } } },
    'i-salt-0': { under: water, f: (c) => { for (let i = 0; i < 16; i++) { const [x, z] = ringAt(i * 2.4 + 0.5, 0.36 + 0.44 * ((i * 0.618) % 1)); c.box(0.11, 0.1, 0.11, ['#fffaf5', '#ffd6df', '#f4fbff'][i % 3], [x, TY + 0.03, z], { rad: 0.03, r: [i, i * 1.7, 0], gloss: 0.8 }) } } },
    'i-milk-0': { under: water, f: (c) => { c.puck(0.87, 0.03, '#fdf6ea', [0, TY - 0.01, 0], { rad: 0.012, gloss: 0.9, wob: 0 }); for (const [x, z, q] of [[-0.3, 0.2, 0.24], [0.36, -0.26, 0.2]]) c.ring(q, 0.014, '#e6d8c4', [x, TY + 0.025, z], { r: [HP, 0, 0], s: [1.3, 0.8, 1] }) } },
    'f-duck-0': { under: water, f: (c) => c.at({ p: [0.02, TY - 0.04, 0.02], r: [0, -0.5, 0] }, (d) => duck(d, 0.86)) },
    'f-towel-0': { f: (c) => c.at({ p: [0.1, 0, 1.0] }, (d) => { d.box(0.62, 0.68, 0.1, '#fffdf8', [0, 0.56, 0.13], { rad: 0.045 }); d.box(0.62, 0.12, 0.34, '#fffdf8', [0, 0.9, 0.02], { rad: 0.055 }); for (const y of [0.34, 0.46]) d.box(0.63, 0.06, 0.11, '#6fc4bd', [0, y, 0.132], { rad: 0.025 }) }) },
  },
  full: ['b-tub', 'f-duck-0'],
}

/* ---------- 天文台：星盤上四個位置，用線連起來 ---------- */
const AT: P2[] = [[-0.55, 0.04], [-0.18, 0.46], [0.18, -0.1], [0.55, 0.3]]
const face: F = (c) => { c.puck(0.95 * 0.9, 0.05, '#fff', [0, 0, 0.055], { r: [HP, 0, 0], rad: 0.02, wob: 0 }) }
const sky = (id: string): F => (id === 'moon' ? (c) => moon(c, 0.26) : SKY[id])
const observatory: LayerSet = {
  held: { p: [0, 0.79, 0.12], r: [-0.42, 0, 0] }, pitch: 0,
  parts: {
    'b-plate': { floor: true, f: (c) => starPlate(c, 0.95, []) },
    ...six(Object.fromEntries(['gold', 'pink', 'blue', 'planet', 'moon', 'comet'].map((id) => [id, (k: number): F => (c) => c.at({ p: [AT[k][0] * 0.95, AT[k][1] * 0.95, 0.16], s: 0.78 }, sky(id))])), 4, () => face),
    ...Object.fromEntries([1, 2, 3].map((i) => [`x-${i}`, { f: (c: Clay) => { const [a, b] = [AT[i - 1], AT[i]]; c.tube([[a[0] * 0.95, a[1] * 0.95, 0.12], [b[0] * 0.95, b[1] * 0.95, 0.12]], 0.022, '#fff3c4') } }])),
    'f-dust-0': { f: (c) => { for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2; c.ball(0.05, i % 2 ? '#fff3c4' : '#ffd84f', [Math.cos(a) * 0.9, Math.sin(a) * 0.9, 0.1], { gloss: 0.6 }) } } },
    'f-cat-0': { under: face, f: (c) => c.at({ p: [-0.12, -0.55, 0.15], r: [0, 0, 0.08], s: 0.72 }, (d) => catHead(d, '#ffe08a')) },
  },
  full: ['b-plate'],
}
export const LAYERS: Record<string, LayerSet> = { cafe, restaurant, bar, bakery, florist, store, photo, bath, observatory }
