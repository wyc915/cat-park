// 九家店的打工畫面：每家店的配色、招牌、六格材料、左右盒子和成品
import { archWindow, bigBox, LOW, succulent, twoBoxes, type F, type Job, type Look } from './counter'
import { heart, shade, type Clay, type V3 } from './kit'
import { bean, bloom, bow, catHead, comet, coupe, duck, emptyGlass, flask, FLOWER, heap, heartCard, HP, ice, LEAF, lavender, paw, planet, pool, SKY, starPlate, swirls, towel, tub, } from './jobProps'
import { moon } from './drinks'
import { broccoli, carrot, fishBody, lemon, mint2, rice, strawberry, swirl, tomato } from './jobParts'
import { SNACKS } from './snacks'
import { WEAR } from './wear'

const L = (wall: string, stripe: string, lip: string, band: string, bench: string, tray: string, box = '#fff1de', frame = '#fff1de', sky = '#a5d8f5', night = false): Look => ({ wall, stripe, lip, band, bench, tray, box, frame, sky, night })
const grid4 = (f: (p: V3, i: number) => void, dx = 0.56, dz = 0.56) => [[-dx, -dz], [dx, -dz], [-dx, dz], [dx, dz]].forEach(([x, z], i) => f([x, 0, z], i))
const nightSky: F = (c) => { c.at({ p: [0.55, 0.62, 0.26] }, (d) => moon(d, 0.24)); for (const [x, y, s] of [[-0.55, 0.75, 0.1], [-0.75, 0.38, 0.07], [0.5, -0.35, 0.09], [-0.5, -0.5, 0.1], [0.85, -0.7, 0.06], [-0.25, 0.42, 0.06]]) c.star(s, s * 0.4, '#fff0b0', [x, y, 0.25], { up: true }) }

/* ---------- 咖啡廳 ---------- */
const cafeLook = L('#f8cfac', '#a9cfae', '#ffecd6', '#8fbf9b', '#f7d6b8', '#8fc3a0')
export const COF = { caramel: '#e2983a', milk: '#fff6e6', espresso: '#6b4029', matcha: '#a3c56d', cocoa: '#96603e' }
const cafe: Job = {
  look: cafeLook,
  sign: (c) => {
    c.lathe([[0, -0.72], [0.42, -0.72], [0.62, -0.5], [0.76, 0], [0.8, 0.32], [0, 0.32]], '#fffaf0', [-0.1, 0, 0], { s: [1, 1, 0.34], gloss: 0.2 })
    c.ring(0.3, 0.1, '#fffaf0', [0.76, -0.12, 0], { s: [1, 1, 0.8] })
    c.box(1.5, 0.2, 0.44, '#8a5a3a', [-0.1, 0.32, 0], { rad: 0.1 })
    c.at({ p: [-0.1, -0.2, 0.26] }, (d) => d.slab(heart(0.24), 0.09, '#f39a5c', [0, 0, 0], { up: true }))
    c.box(2.0, 0.16, 0.36, '#f3a862', [0, -0.82, 0], { rad: 0.08 })
    for (const x of [-0.45, -0.05, 0.35]) c.tube([[x, 0.55, 0], [x + 0.1, 0.7, 0], [x - 0.06, 0.86, 0], [x + 0.05, 1.02, 0]], 0.055, '#fffaf0')
  },
  plant: (c) => succulent(c, '#f3a862'),
  tubs: [
    (c) => { pool(c, COF.espresso); ;[[1.0, 0.32, 0.4], [0.7, 0.42, 1.4], [1.12, 0.02, 2.3], [-1.12, 0.36, 0.9]].forEach(([x, z, a]) => bean(c, [x, 0.42, z], 1.15, [0.2, a, 0])) },
    (c) => { pool(c, COF.milk); c.at({ p: [0.0, 0.5, 0.1], r: [-HP + 0.1, 0, 0] }, (d) => paw(d, '#f3d3ae', 1.15)) },
    (c) => { pool(c, COF.matcha, { gloss: 0.4 }); c.leaf([0.85, 0.36, 0.3], 0.5, '#6fae5c', 1.1, 0.25); c.leaf([0.85, 0.36, 0.3], 2.3, '#7dbb66', 0.95, 0.3) },
    (c) => { pool(c, COF.cocoa); ;[[0.75, 0.3, 0.3], [1.1, 0.12, 0.9], [-1.05, 0.35, 0.5]].forEach(([x, z, a]) => c.box(0.34, 0.24, 0.34, '#6d3f28', [x, 0.44, z], { rad: 0.06, r: [0.1, a, 0.1], gloss: 0.5 })) },
    (c) => pool(c, COF.caramel, { gloss: 1 }),
    (c) => { c.box(2.9, 0.12, 1.46, '#cfeaf5', [0, 0.06, 0], { rad: 0.05 }); heap(c, 6, 3, 2.25, 0.86, 0.22, (p, i) => ice(c, [p[0], p[1] + 0.12, p[2]], 0.4, [i * 0.7, i * 1.3, i * 0.4])) },
  ],
  left: twoBoxes('#fff1de',
    (c) => { ;[[-0.52, 0.0, 0.46], [0.52, 0.0, 0.46]].forEach(([x, z, r]) => swirl(c, [x, 0.02, z], r, 0.86, '#fffaf0', 3)) },
    (c) => { heap(c, 6, 4, 1.7, 0.84, 0.34, (p, i) => c.box(0.34, 0.1, 0.13, i % 3 ? '#6b4029' : '#8a5638', [p[0], p[1], p[2]], { rad: 0.035, r: [0.3 * (i % 3), i * 1.1, 0.25 * (i % 2)], gloss: 0.4 })); heap(c, 4, 2, 1.2, 0.5, 0.2, (p, i) => c.box(0.3, 0.1, 0.12, '#7a4a30', [p[0], p[1] + 0.12, p[2]], { rad: 0.03, r: [0.4, i * 1.7, 0.4] })) }),
  right: bigBox('#fff1de', (c) => grid4((p) => emptyGlass(c, p, 0.5, 1.35))),
}

/* ---------- 食堂 ---------- */
export const flag = (c: Clay, p: V3, col: string, s = 1) => c.at({ p, s }, (d) => { d.puck(0.03, 0.95, '#d9a56c', [0, 0, 0], { rad: 0.01 }); d.slab([[0, 0], [0.55, 0.05], [0.5, 0.38], [0, 0.42]], 0.05, col, [0.02, 0.5, -0.02], { up: true, bevel: 0.02 }); d.at({ p: [0.27, 0.71, 0.05] }, (e) => paw(e, '#fffaf0', 0.55)) })
export const patty = (c: Clay, p: V3, s = 1) => c.at({ p, s }, (d) => { d.ball(0.46, '#9a5836', [0, 0.18, 0], { s: [1.1, 0.5, 0.9], wob: 0.02, gloss: 0.3 }); for (const x of [-0.2, 0, 0.2]) d.tube([[x + 0.08, 0.37, -0.2], [x, 0.41, 0], [x - 0.08, 0.36, 0.2]], 0.03, '#5f331f') })
const restaurant: Job = {
  look: L('#fbcfa4', '#f2b277', '#ffecd6', '#ee9f63', '#f8d5b0', '#e9a06a', '#fff1de', '#8ccdb8'),
  sign: (c) => {
    c.at({ p: [0, -0.7, 0], s: [1, 1, 0.45] }, (d) => { d.lathe([[0, 0], [0.4, 0], [0.45, 0.1], [0.78, 0.4], [0.9, 0.82], [0, 0.82]], '#e8854a', [0, 0, 0], { gloss: 0.25 }); rice(d, [0, 0.82, 0], 0.8, 0.62); d.ring(0.88, 0.06, '#f5a56e', [0, 0.8, 0], { r: [HP, 0, 0] }) })
    for (const x of [-0.35, 0, 0.35]) c.tube([[x, 0.72, 0.1], [x + 0.09, 0.84, 0.1], [x - 0.05, 0.98, 0.1], [x + 0.05, 1.1, 0.1]], 0.05, '#fffaf0')
  },
  plant: (c) => succulent(c, '#8ccdb8'),
  tubs: [
    (c) => { c.ball(1, '#fffaf0', [0, 0.06, 0], { s: [1.42, 0.62, 0.7], wob: 0.02 }); for (let i = 0; i < 420; i++) { const y = c.rnd() * 0.95, a = c.rnd() * Math.PI * 2, q = Math.sqrt(1 - y * y); c.cap(0.03, 0.06, i % 4 ? '#fffaf0' : '#fff3dc', [Math.cos(a) * q * 1.42, 0.06 + y * 0.62, Math.sin(a) * q * 0.7], { r: [a * 3, a, i], wob: 0 }) } },
    (c) => { pool(c, '#b06c32', { gloss: 0.8 }); heap(c, 5, 2, 2.4, 0.7, 0.02, (p, i) => c.box(0.26, 0.22, 0.26, ['#f58f3c', '#f7c75c', '#f7c75c', '#f58f3c', '#8fbf5a'][i % 5], [p[0], 0.4, p[2]], { rad: 0.07, r: [0.3, i, 0.2], gloss: 0.3 })) },
    (c) => { for (const [x, z] of [[-0.88, -0.3], [0, -0.32], [0.88, -0.3], [-0.46, 0.3], [0.46, 0.3]]) patty(c, [x, z > 0 ? 0.24 : 0.12, z], 1.05) },
    (c) => { for (const [z, y] of [[-0.42, 0.12], [0.0, 0.2], [0.42, 0.28]]) c.at({ p: [0, y, z], r: [0.18, 0, 0] }, (d) => { fishBody(d, [0, 0, 0], 1.18, '#6f86a6', '#f6e3cd'); for (const x of [-0.3, 0.05, 0.38]) d.tube([[x + 0.06, 0.375 - x * x * 0.12, -0.18], [x, 0.385 - x * x * 0.12, -0.05], [x - 0.06, 0.36 - x * x * 0.1, 0.1]], 0.026, '#6b4633') }) },
    (c) => { for (const [x, z, k] of [[-0.95, -0.28, 0], [-0.3, -0.3, 1], [0.35, -0.28, 2], [1.0, -0.3, 3], [-0.62, 0.3, 4], [0.05, 0.32, 5], [0.7, 0.3, 6]]) c.at({ p: [x, 0.1 + (z > 0 ? 0.06 : 0), z], r: [0, 0, k % 2 ? 0.12 : -0.1] }, (d) => { d.cap(0.27, 0.36, '#ffd45a', [0, 0.24, 0], { r: [0, 0, HP], gloss: 0.3 }); for (let i = 0; i < 1; i++) d.tube(Array.from({ length: 16 }, (_, j): V3 => { const a = j * 0.6, q = 0.2 - j * 0.011; return [0.38, 0.24 + Math.sin(a) * q, Math.cos(a) * q] }), 0.02, '#f0ab32'); d.tube([[-0.28, 0.44, 0.18], [0, 0.46, 0.2], [0.26, 0.44, 0.18]], 0.022, '#f7bd3f') }) },
    (c) => { for (const [x, z, s] of [[-0.93, -0.3, 1.6], [-0.3, -0.34, 1.5], [0.86, -0.32, 1.55], [-0.68, 0.26, 1.45]]) broccoli(c, [x, 0.04, z], s); for (const [x, y, z, a] of [[0.24, 0.3, -0.1, 0.4], [0.1, 0.28, 0.36, 1.6], [0.62, 0.34, 0.28, 0.9]]) carrot(c, [x, y, z], 1.5, [0.5, a, 0]); tomato(c, [1.08, 0.34, 0.32], 0.23); tomato(c, [0.4, 0.42, -0.45], 0.2) },
  ],
  left: twoBoxes('#fff1de',
    (c) => { ;[[-0.55, 0.3], [-0.1, -0.2], [0.35, 0.15]].forEach(([x, z], i) => flag(c, [x, 0.02, z * 0.6], ['#ef6f5e', '#6fb0dc', '#f5b84a'][i], 1.12)) },
    (c) => { for (const x of [-0.55, 0.02, 0.58]) c.at({ p: [x, 0, 0] }, (d) => { d.lathe([[0, 0], [0.24, 0], [0.27, 0.05], [0.27, 0.6], [0.2, 0.76], [0, 0.78]], '#e8503a', [0, 0, 0], { gloss: 0.5 }); d.puck(0.17, 0.1, '#fffaf0', [0, 0.74, 0], { rad: 0.03 }); d.cone(0.09, 0.26, '#fffaf0', [0, 0.82, 0]); d.at({ p: [0, 0.5, 0.25], s: 1.05 }, (e) => tomatoIcon(e)) }) }),
  right: bigBox('#fff1de', (c) => { for (let i = 0; i < 6; i++) c.at({ p: [0, 0.98, 0.82 - i * 0.34], r: [HP - 0.24, 0, 0] }, (d) => { d.lathe([[0, 0], [0.62, 0], [0.92, 0.12], [0.98, 0.18], [0.92, 0.2], [0.6, 0.09], [0, 0.08]], i % 2 ? '#fffaf0' : '#cfe8dd', [0, 0, 0], { gloss: 0.3, wob: 0 }); if (i === 0) d.at({ p: [0, 0.09, -0.02], r: [-HP, 0, 0] }, (e) => paw(e, '#f3a862', 1.6)) }) }),
}
function tomatoIcon(c: Clay) { c.puck(0.15, 0.03, '#fffaf0', [0, 0, 0], { r: [HP, 0, 0] }); c.ball(0.085, '#ef5a42', [0, -0.01, 0.04], { s: [1.1, 0.95, 0.4] }); c.ball(0.04, LEAF, [0, 0.075, 0.05], { s: [1.4, 0.5, 0.5] }) }

/* ---------- 酒吧 ---------- */
const barLook = L('#dccdf2', '#a893dc', '#f3e8ff', '#8f7bcb', '#e8dcf6', '#a08bd6', '#f6edff', '#f6edff', '#3f4a8c', true)
export const BAR = { berry: '#e8557f', catnip: '#74c77e', soda: '#a6e0f2', milk: '#fff6e6', honey: '#f2ab38', star: '#6a6fd6' }
const twoBottles = (liq: string, cap: string, badge: F, side: F): F => (c) => { flask(c, [-0.88, 0.02, -0.02], liq, cap, badge); c.at({ p: [0.46, 0, 0], s: 0.93 }, side) }
const bar: Job = {
  look: barLook,
  window: (c) => archWindow(c, barLook, nightSky),
  sign: (c) => { c.at({ p: [-0.1, 0.05, 0], r: [0, 0, -0.35], s: 1.25 }, (d) => moon(d, 0.72)); c.star(0.3, 0.18, '#fff0b0', [0.38, 0.16, 0.1], { up: true }); c.star(0.16, 0.07, '#fff0b0', [0.72, -0.4, 0.06], { up: true }) },
  plant: (c) => succulent(c, '#f0a6c4', '#8fc9a8'),
  tubs: [
    twoBottles(BAR.berry, '#fff1de', (d) => { d.ball(0.11, '#e0435c', [0, -0.02, 0], { s: [1, 1, 0.5] }); d.ball(0.05, LEAF, [0.03, 0.12, 0], { s: [1.5, 0.6, 0.5] }) }, (c) => heap(c, 5, 3, 1.42, 0.9, 0.24, (p, i) => c.ball(0.2, i % 3 ? '#e0435c' : '#5a68b4', [p[0], p[1] + 0.06, p[2]], { gloss: 0.6, wob: 0.015 }))),
    twoBottles(BAR.catnip, '#fff1de', (d) => { d.ball(1, LEAF, [-0.05, 0, 0], { s: [0.09, 0.13, 0.03], r: [0, 0, 0.5] }); d.ball(1, '#8fd07e', [0.06, 0.02, 0.01], { s: [0.08, 0.12, 0.03], r: [0, 0, -0.5] }) }, (c) => { heap(c, 4, 3, 1.5, 0.8, 0.2, (p, i) => { mint2(c, [p[0], p[1], p[2]], 1.5, i) }) }),
    twoBottles(BAR.soda, '#fff1de', (d) => { for (const [x, y, r] of [[-0.06, -0.05, 0.08], [0.07, 0.02, 0.06], [-0.02, 0.11, 0.045]]) d.ball(r, '#7fc8e4', [x, y, 0], { s: [1, 1, 0.5] }) }, (c) => heap(c, 4, 3, 1.5, 0.85, 0.2, (p, i) => ice(c, [p[0], p[1] + 0.12, p[2]], 0.38, [i, i * 1.3, i * 0.5]))),
    twoBottles(BAR.milk, '#f0a6c4', (d) => paw(d, '#f0a6c4', 0.72), (c) => { for (const [x, z, r] of [[-0.35, -0.3, 0.42], [0.45, -0.3, 0.42], [0.05, 0.28, 0.44]]) swirl(c, [x, 0.02, z], r, 0.62, '#fffaf0', 2.6) }),
    twoBottles(BAR.honey, '#fff1de', (d) => d.star(0.14, 0.05, '#f2ab38', [0, 0, 0], { up: true, n: 6, inner: 0.86 }), (c) => { for (let z = 0; z < 3; z++) for (let x = 0; x < 4; x++) c.at({ p: [-0.55 + x * 0.4 + (z % 2) * 0.2 - 0.1, 0.12 + (2 - z) * 0.05, -0.38 + z * 0.36], r: [0.35, 0, 0] }, (d) => { d.star(0.24, 0.2, '#eda22e', [0, 0, 0], { n: 6, inner: 0.87, bevel: 0.04, gloss: 0.5 }); d.puck(0.14, 0.03, '#ffd36a', [0, 0.19, 0], { gloss: 1, rad: 0.01 }) }) }),
    twoBottles(BAR.star, '#ffd84f', (d) => d.star(0.15, 0.06, '#ffd24a', [0, 0, 0], { up: true }), (c) => heap(c, 4, 3, 1.5, 0.85, 0.2, (p, i) => c.at({ p: [p[0], p[1] + 0.05, p[2]], r: [-HP * 0.55, i * 0.6, i * 0.5] }, (d) => bloom(d, 5, 0.26, i % 2 ? '#7f84e6' : '#6167cf', '#ffe08a', 0.08, 0.1)))),
  ],
  left: twoBoxes('#f6edff',
    (c) => heap(c, 5, 3, 1.55, 0.72, 0.3, (p, i) => c.star(0.25, 0.15, ['#ffd84f', '#ffe48a', '#ffb8cc'][i % 3], [p[0], p[1] + 0.02, p[2]], { r: [0.35, i, 0.2], inner: 0.62, gloss: 0.4 })),
    (c) => { ;[[-0.62, -0.12], [-0.2, 0.0], [0.22, 0.12], [0.62, 0.24]].forEach(([x, z], i) => lemon(c, [x, 0.42, z], 0.38, [-0.35, -0.35, 0.1 * i], i % 2 ? '#a8d86a' : '#ffd84a', i % 2 ? '#d6f0a8' : '#ffe98a')) }),
  right: bigBox('#f6edff', (c) => grid4((p, i) => c.at({ p, s: 0.98 }, (d) => void coupe(d, [], i % 2 ? '#c3b0f0' : '#e6b9dc')), 0.62, 0.55)),
}

/* ---------- 麵包店 ---------- */
const bun = (c: Clay, p: V3, s = 1, r: V3 = [0, 0, 0]) => c.at({ p, s, r }, (d) => { d.lathe([[0, 0], [0.5, 0], [0.62, 0.1], [0.62, 0.24], [0.46, 0.46], [0.2, 0.56], [0, 0.57]], '#e6a453', [0, 0, 0], { gloss: 0.35 }); d.ball(0.4, '#d38b38', [0, 0.31, 0], { s: [1.05, 0.68, 1.05], gloss: 0.35 }); for (let i = 0; i < 12; i++) d.ball(0.035, '#fff1cf', [Math.cos(i * 2.4) * 0.085 * Math.sqrt(i + 1), 0.585 - i * 0.012, Math.sin(i * 2.4) * 0.085 * Math.sqrt(i + 1)], { s: [1, 0.6, 1.4] }) })
export const JAM = { cream: '#fffaf0', custard: '#ffd35e', straw: '#ea4f5e', choco: '#7a4a30', matcha: '#a3c56d', blue: '#7b62b8' }
export const pawCookie = (c: Clay, p: V3, r: V3, s = 1) => c.at({ p, r, s }, (d) => { d.puck(0.34, 0.12, '#e8b265', [0, 0, -0.06], { r: [HP, 0, 0], rad: 0.05 }); d.at({ p: [0, -0.02, 0.07] }, (e) => paw(e, '#8a5638', 0.95)) })
const oven: F = (c) => {
  c.box(2.9, 2.5, 0.5, '#f4b9a8', [0, -0.05, 0.1], { rad: 0.22, wob: 0 }); c.box(2.4, 1.5, 0.12, '#fff1de', [0, -0.3, 0.36], { rad: 0.14, wob: 0 }); c.box(2.1, 1.2, 0.1, '#7a4a38', [0, -0.3, 0.41], { rad: 0.12, wob: 0 })
  c.box(2.0, 0.08, 0.06, '#d8a07a', [0, -0.66, 0.47], { rad: 0.03 }); for (const x of [-0.62, 0, 0.62]) c.at({ p: [x, -0.62, 0.48], s: [0.46, 0.5, 0.2] }, (d) => bun(d, [0, 0, 0]))
  c.box(1.9, 0.12, 0.14, '#ffd98f', [0, 0.52, 0.5], { rad: 0.06 }); for (const [x, k] of [[-0.9, '#fffaf0'], [-0.4, '#fffaf0'], [0.9, '#f7c75c']] as [number, string][]) c.puck(0.14, 0.12, k, [x, 0.88, 0.34], { r: [HP, 0, 0] })
}
const bakery: Job = {
  look: L('#fdd3b4', '#f6b8c4', '#fff0dc', '#f2a3b3', '#fadcbc', '#f3b0bd'),
  window: (c) => c.at({ p: [0.24, -0.08, 0], s: 0.92 }, oven),
  sign: (c) => c.at({ p: [0, -0.62, 0], s: 1.12, r: [0.9, 0, 0] }, (d) => void SNACKS.breadCroissant(d)),
  plant: (c) => succulent(c, '#f7cf6a'),
  tubs: [
    (c) => swirls(c, JAM.cream), (c) => { swirls(c, JAM.custard, 0.5) },
    (c) => { pool(c, JAM.straw, { gloss: 1 }); for (const [x, z, a] of [[-1.02, 0.3, 0.3], [-0.55, 0.38, -0.4], [0.55, 0.34, 0.2], [1.02, 0.22, -0.3]]) strawberry(c, [x, 0.56, z], 0.25, [0.35, 0, a]) },
    (c) => { pool(c, JAM.choco, { gloss: 0.9 }); for (const [x, z, a] of [[-1.0, 0.3, 0.3], [0.6, 0.36, 0.9], [1.02, 0.18, 0.2]]) c.box(0.38, 0.2, 0.38, '#5f3522', [x, 0.42, z], { rad: 0.05, r: [0.1, a, 0], gloss: 0.5 }) },
    (c) => swirls(c, JAM.matcha, 0.3),
    (c) => { pool(c, JAM.blue, { gloss: 1 }); for (const [x, z] of [[-1.08, 0.36], [-0.8, 0.16], [-0.66, 0.44], [0.62, 0.42], [0.9, 0.2], [1.12, 0.42]]) c.ball(0.17, '#5563ad', [x, 0.45, z], { gloss: 0.6 }) },
  ],
  left: twoBoxes('#fff6e2',
    (c) => { ;([[-0.6, 0.27, -0.2, 0.2], [-0.02, 0.27, -0.24, -0.2], [0.58, 0.27, -0.18, 0.1], [-0.32, 0.36, 0.24, -0.2], [0.3, 0.36, 0.24, 0.3]] as [number, number, number, number][]).forEach(([x, y, z, a]) => strawberry(c, [x, y + 0.1, z], 0.31, [0.3, 0, a])) },
    (c) => { ;[-0.55, 0.02, 0.58].forEach((x, i) => pawCookie(c, [x, 0.44, -0.22], [-0.35, 0, 0.1 * (i - 1)], 1.12)); ;[-0.28, 0.32].forEach((x) => pawCookie(c, [x, 0.36, 0.26], [-0.4, 0, 0.1], 1.12)) }),
  right: bigBox('#e2b27a', (c) => { grid4((p) => bun(c, p, 0.92), 0.58, 0.56); bun(c, [0, 0.5, 0.0], 0.95) }),
}

/* ---------- 花店 ---------- */
const flowersIn = (k: string, col = '#7fb868'): F => (c) => { c.box(2.9, 0.12, 1.46, shade(col, -0.1), [0, 0.06, 0], { rad: 0.05 }); for (let i = 0; i < 16; i++) c.leaf([-0.9 + (i % 8) * 0.26, 0.16, i < 8 ? -0.3 : 0.34], i * 1.9, i % 2 ? col : LEAF, 0.9, 0.4, false); heap(c, 4, 2, 2.0, 0.62, 0.1, (p) => c.at({ p: [p[0], 0.34 + p[1], p[2] * 1.05], r: [k === 'tulip' ? -0.25 : -0.7, 0, 0], s: k === 'lav' ? 0.92 : 0.88 }, FLOWER[k])) }
const florist: Job = {
  look: L('#fddcae', '#a8d29a', '#fff0dc', '#8cc285', '#f9debc', '#8fc788'),
  sign: (c) => { bloom(c, 12, 1.0, '#ffc93c', '#8a5a34', 0.46, 0.18); c.at({ p: [0, 0, 0.26], s: 1.5 }, (d) => { for (const x of [-0.1, 0.1]) d.ball(0.025, '#fff1de', [x, 0.03, 0]); d.tube([[-0.06, -0.04, 0], [-0.03, -0.065, 0], [0, -0.04, 0], [0.03, -0.065, 0], [0.06, -0.04, 0]], 0.012, '#fff1de') }) },
  plant: (c) => { c.lathe([[0, 0], [0.34, 0], [0.46, 0.6], [0.42, 0.62], [0, 0.5]], '#f7b7c6', [0, 0, 0]); for (const [x, z, k] of [[-0.25, 0.1, 'daisy'], [0.25, 0.1, 'tulip'], [0, -0.05, 'sun']] as [number, number, string][]) { c.leaf([x, 0.55, z], x * 4, LEAF, 0.9, 0.8, false); c.at({ p: [x, 0.85 + (x ? 0 : 0.28), z], r: [-0.3, x, 0], s: 0.72 }, FLOWER[k]) } },
  tubs: [flowersIn('rose'), flowersIn('tulip'), flowersIn('sun'), flowersIn('daisy'), flowersIn('lav', '#9cc68c'),
    (c) => { c.box(2.9, 0.12, 1.46, '#5f9a50', [0, 0.06, 0], { rad: 0.05 }); heap(c, 6, 4, 1.95, 0.8, 0.24, (p, i) => { for (const k of [0, 1]) c.leaf([p[0], p[1], p[2]], i * 1.7 + k * 2.6, ['#6fae5c', '#8cc06f', '#a9d48a'][(i + k) % 3], 1.25, 0.55) }) }],
  left: twoBoxes('#fff6e2',
    (c) => { ;['#f58fae', '#8fc4f0'].forEach((k, i) => c.at({ p: [-0.46 + i * 0.94, 0.42, 0], r: [-0.35, 0, 0], s: 1.12 }, (d) => bow(d, k, 1))) },
    (c) => { ;[[-0.55, -0.2, '#ef7d8f'], [0.1, -0.12, '#f5a95c'], [-0.2, 0.2, '#ef7d8f'], [0.55, 0.2, '#8fc4f0']].forEach(([x, z, k], i) => c.at({ p: [x as number, 0.12, z as number], r: [-0.3, 0, (i % 2 ? 1 : -1) * 0.08], s: 1.2 }, (d) => heartCard(d, k as string))) }),
  right: bigBox('#fff6e2', (c) => grid4((p, i) => c.at({ p, r: [0, 0, 0] }, (d) => { const k = ['#f9c9d4', '#cfe6c4', '#f3d3a4', '#cfd9f5'][i]; d.lathe([[0.1, 0], [0.12, 0.2], [0.34, 1.05], [0.48, 1.45], [0.45, 1.46], [0.28, 1.05], [0, 0.6]], k, [0, 0, 0], { wob: 0.015 }); d.ring(0.46, 0.03, shade(k, 0.4), [0, 1.45, 0], { r: [HP, 0, 0] }); d.slab([[-0.36, 0], [0.36, 0], [0, -0.62]], 0.04, shade(k, 0.35), [0, 1.2, 0.3], { up: true, r: [0.25, 0, 0] }) }))),
}

/* ---------- 便利商店 ---------- */
const row = (id: string, n: number, s: number, z = 0.02, yaw = 0, y = 0.02): F => (c) => { for (let i = 0; i < n; i++) c.at({ p: [(i - (n - 1) / 2) * (2.6 / n), y, z], s, r: [0, yaw, 0] }, (d) => void SNACKS[id](d)) }
export const milkBox = (c: Clay, p: V3, s = 1) => c.at({ p, s }, (d) => { d.box(0.72, 0.85, 0.72, '#fffaf2', [0, 0.43, 0], { rad: 0.05 }); d.box(0.74, 0.34, 0.74, '#7cb8e0', [0, 0.24, 0], { rad: 0.05 }); d.slab([[-0.35, 0], [0.35, 0], [0.05, 0.3], [-0.05, 0.3]], 0.7, '#7cb8e0', [0, 0.84, -0.35], { up: true, curve: false, bevel: 0.03 }); d.box(0.08, 0.16, 0.7, '#a5d0ec', [0, 1.18, 0], { rad: 0.03 }); d.at({ p: [0, 0.6, 0.38] }, (e) => paw(e, '#7cb8e0', 0.6)) })
export const juice = (c: Clay, p: V3, s = 1) => c.at({ p, s }, (d) => { d.puck(0.34, 1.0, '#f2944a', [0, 0, 0], { rad: 0.06, gloss: 0.5 }); d.puck(0.35, 0.44, '#fffaf0', [0, 0.3, 0], { rad: 0.02 }); d.puck(0.28, 0.06, '#dfe5ea', [0, 0.98, 0], { rad: 0.02, gloss: 0.8 }); d.ball(0.13, '#f59a34', [0, 0.5, 0.33], { s: [1, 1, 0.4] }); d.ball(0.06, LEAF, [0.05, 0.63, 0.35], { s: [1.4, 0.6, 0.4] }) })
export const chipBag = (c: Clay, p: V3, col: string, s = 1) => c.at({ p, s, r: [-0.2, 0, 0] }, (d) => { d.box(0.82, 1.0, 0.32, col, [0, 0.5, 0], { rad: 0.14, wob: 0.02 }); for (const y of [0.04, 0.98]) d.box(0.84, 0.1, 0.1, shade(col, 0.25), [0, y, 0], { rad: 0.03 }); d.puck(0.27, 0.04, '#fffaf0', [0, 0.5, 0.15], { r: [HP, 0, 0] }); for (const [x, y, a] of [[-0.07, 0.55, 0.5], [0.07, 0.45, -0.4]]) { d.ball(0.14, '#ffcf5a', [x, y, 0.2], { s: [1.15, 0.8, 0.25], r: [0, 0, a] }); for (const q of [-1, 0, 1]) d.ball(0.013, '#d9922e', [x + q * 0.055, y + q * 0.02, 0.24]) } })
const smallBag = (c: Clay, p: V3) => c.at({ p, s: 0.8 }, (d) => { d.box(1.25, 1.35, 0.5, '#e6bd8a', [0, 0.68, 0], { rad: 0.05, wob: 0.012 }); d.box(1.1, 0.06, 0.36, '#b98a58', [0, 1.35, 0], { rad: 0.02 }); d.tube([[-0.25, 1.3, 0.2], [-0.22, 1.62, 0.2], [0.22, 1.62, 0.2], [0.25, 1.3, 0.2]], 0.04, '#fff1de'); d.at({ p: [0, 0.66, 0.28] }, (e) => paw(e, '#f08a5a', 1.3)) })
const store: Job = {
  look: L('#e3f1ef', '#9fd3cf', '#fffaf0', '#6fbdb8', '#f5ecd9', '#7cc4bf'),
  sign: (c) => c.at({ p: [0, -0.86, 0], s: [1.25, 1.25, 0.8], r: [0.1, 0, 0] }, (d) => void SNACKS.onigiri(d)),
  plant: (c) => succulent(c, '#f7b25f'),
  tubs: [
    (c) => { for (const x of [-0.92, 0, 0.92]) c.at({ p: [x, 0.06, 0.05], s: 0.54, r: [-0.12, 0, 0] }, (d) => void SNACKS.onigiri(d)) }, (c) => { for (const x of [-0.68, 0.6]) c.at({ p: [x, 0.08, 0.08], s: 0.7 }, (d) => void SNACKS.sandwich(d)) },
    (c) => { for (const x of [-0.9, 0, 0.9]) milkBox(c, [x, 0.02, 0], 0.86) },
    row('cupNoodle', 3, 0.58, 0), (c) => { ;['#ef6f5e', '#f3c33f', '#7cbf6a'].forEach((k, i) => chipBag(c, [-0.93 + i * 0.93, 0.02, 0.02], k, 0.96)) },
    (c) => { for (const x of [-1.05, -0.35, 0.35, 1.05]) juice(c, [x, 0.02, 0], 0.92) },
  ],
  left: (c) => c.at({ p: [-6.3, LOW, 4.5], r: [0, 0.12, 0] }, (d) => { // 收銀機
    d.box(2.3, 0.55, 2.1, '#ef9a86', [0, 0.28, 0], { rad: 0.14, wob: 0 }); d.box(1.9, 0.3, 0.1, '#fff1de', [0, 0.28, 1.04], { rad: 0.05 }); d.box(0.5, 0.1, 0.12, '#f2c65a', [0, 0.3, 1.1], { rad: 0.04 })
    d.at({ p: [0, 0.5, 0.3], r: [0.4, 0, 0] }, (e) => { e.box(2.05, 0.4, 1.2, '#f7ab98', [0, 0.1, 0], { rad: 0.14, wob: 0 }); for (let z = 0; z < 3; z++) for (let x = 0; x < 4; x++) e.box(x === 3 ? 0.42 : 0.3, 0.14, 0.26, x === 3 ? ['#7cc4bf', '#f2c65a', '#8cc285'][z] : '#fffaf0', [-0.68 + x * 0.42 + (x === 3 ? 0.06 : 0), 0.34, -0.34 + z * 0.34], { rad: 0.06 }) })
    d.at({ p: [0, 0.72, -0.72], r: [-0.25, 0, 0] }, (e) => { e.box(1.8, 0.95, 0.4, '#ef9a86', [0, 0.45, 0], { rad: 0.14, wob: 0 }); e.box(1.45, 0.6, 0.08, '#4f7d78', [0, 0.47, 0.19], { rad: 0.08 }); e.at({ p: [0, 0.47, 0.25], s: 1.05 }, (f) => paw(f, '#c8f0d8')) })
  }),
  right: bigBox('#fff1de', (c) => { ;[-0.62, 0.02, 0.66].forEach((z) => { for (const x of [-0.58, 0.58]) smallBag(c, [x, 0, z]) }) }),
}

/* ---------- 照相館 ---------- */
const wear = (id: string, n: number, s: number, y = 0.05, r: V3 = [0, 0, 0]): F => (c) => { for (let i = 0; i < n; i++) c.at({ p: [(i - (n - 1) / 2) * (2.55 / n), y, 0], s, r }, (d) => void WEAR[id](d)) }
const roll = (c: Clay, x: number, z: number, col: string, deco: F) => c.at({ p: [x, 0, z] }, (d) => { d.puck(0.34, 1.5, col, [0, 0, 0], { rad: 0.05 }); d.puck(0.2, 0.08, '#fff1de', [0, 1.48, 0]); d.puck(0.1, 0.06, shade(col, -0.35), [0, 1.53, 0], { rad: 0.01 }); d.at({ p: [0, 0.95, 0.34] }, deco) })
const photo: Job = {
  look: L('#ece0f7', '#c3aee6', '#fffaf5', '#a994d8', '#f3e9f7', '#b9a3e0'),
  window: (c) => { // 攝影棚的背景布和柔光燈
    c.box(2.1, 2.5, 0.08, '#bfe3f5', [0.35, -0.02, 0.05], { rad: 0.04, wob: 0 }); c.puck(0.12, 2.4, '#fff1de', [-0.85, 1.24, 0.14], { r: [0, 0, -HP], rad: 0.05 }); for (const [x, y, s] of [[0.0, 0.5, 0.26], [0.75, 0.75, 0.2], [0.85, -0.1, 0.24]]) for (const q of [-1, 0, 1]) c.ball(s * (q ? 0.7 : 1), '#fffdf8', [x + q * s * 0.8, y - (q ? 0.05 : 0), 0.1], { s: [1, 0.8, 0.25] })
    c.at({ p: [-1.02, -0.35, 0.3], r: [0, 0.35, 0.1] }, (d) => { d.box(0.95, 0.95, 0.24, '#5b5470', [0, 0.3, 0], { rad: 0.08 }); d.box(0.8, 0.8, 0.1, '#fffbe8', [0, 0.3, 0.13], { rad: 0.06, gloss: 0.6 }); d.puck(0.05, 1.5, '#5b5470', [0, -1.4, -0.05], { rad: 0.02 }) })
  },
  sign: (c) => { c.box(1.7, 1.15, 0.4, '#8f7bcb', [0, -0.1, 0], { rad: 0.2, wob: 0 }); c.box(0.6, 0.3, 0.36, '#8f7bcb', [0, 0.5, 0], { rad: 0.1 }); c.box(1.72, 0.26, 0.42, '#fff1de', [0, 0.22, 0], { rad: 0.06 }); c.puck(0.5, 0.2, '#fff1de', [0, -0.14, 0.12], { r: [HP, 0, 0] }); c.puck(0.38, 0.22, '#7fc4f0', [0, -0.14, 0.16], { r: [HP, 0, 0], gloss: 1 }); c.ball(0.09, '#fff', [-0.12, 0.0, 0.4]); c.ball(0.1, '#f59ab0', [0.64, 0.5, 0.06]) },
  plant: (c) => succulent(c, '#f5b3c6'),
  tubs: [
    wear('hatCrown', 2, 0.62, 0.06, [0.1, 0, 0]), wear('hatBow', 2, 0.54, 0.06, [-0.3, 0, 0]), wear('hatStraw', 2, 0.52, 0.06),
    wear('hatParty', 2, 0.68, 0.04, [-0.15, 0, 0]), wear('faceHeart', 2, 0.5, 0.4, [-0.3, 0, 0]), wear('neckBowtie', 2, 0.54, 0.06, [-0.3, 0, 0]),
  ],
  left: (c) => c.at({ p: [-6.25, LOW, 4.7], r: [0, 0.3, 0] }, (d) => { // 三腳架相機
    for (const [x, z] of [[-0.75, 0.55], [0.75, 0.55], [0, -0.75]]) d.tube([[x, 0.06, z], [x * 0.15, 1.0, z * 0.15]], 0.075, '#c9935c')
    d.at({ p: [0, 1.42, 0] }, (e) => { e.box(1.7, 1.05, 0.8, '#8f7bcb', [0, 0, 0], { rad: 0.18, wob: 0 }); e.box(1.72, 0.24, 0.82, '#fff1de', [0, 0.24, 0], { rad: 0.06 }); e.box(0.6, 0.24, 0.5, '#8f7bcb', [0, 0.6, 0], { rad: 0.09 }); e.puck(0.42, 0.34, '#fff1de', [0, -0.06, 0.34], { r: [HP, 0, 0] }); e.puck(0.32, 0.36, '#7fc4f0', [0, -0.06, 0.36], { r: [HP, 0, 0], gloss: 1 }); e.ball(0.07, '#fff', [-0.1, 0.06, 0.72]); e.puck(0.16, 0.14, '#f2708c', [0.58, 0.5, 0.1], { rad: 0.05, gloss: 0.4 }); e.puck(0.1, 0.03, '#f2c65a', [0.62, 0.24, 0.42], { r: [HP, 0, 0] }) })
  }),
  right: bigBox('#fff1de', (c) => { roll(c, -0.58, -0.55, '#5b66b4', (d) => d.star(0.16, 0.05, '#ffe08a', [0, 0, 0], { up: true })); roll(c, 0.58, -0.55, '#f9b9cb', (d) => bloom(d, 5, 0.17, '#fff', '#f59ab0', 0.05, 0.07)); roll(c, -0.58, 0.55, '#a9dcf5', (d) => d.ball(0.15, '#fff', [0, 0, 0], { s: [1.4, 0.8, 0.3] })); roll(c, 0.58, 0.55, '#bfe3a8', (d) => d.at({ s: 0.9 }, (e) => paw(e, '#fffaf0'))) }),
  stand: (c) => { c.box(2.1, 0.16, 0.7, '#d9a56c', [0, 0.08, 0.05], { rad: 0.06 }); c.box(2.0, 0.12, 0.12, '#c08a55', [0, 0.2, 0.32], { rad: 0.05 }) },
}

/* ---------- 澡堂 ---------- */
export const petal = (c: Clay, p: V3, col: string, r: V3) => c.ball(0.2, col, p, { s: [1, 0.24, 0.8], r })
const bath: Job = {
  look: L('#f8cdb2', '#8fd0ca', '#ffecd6', '#e8a47c', '#f2cfa8', '#d9a06c', '#edc38f'),
  sign: (c) => { c.at({ p: [0, -0.85, 0], s: [1, 1, 0.4], r: [0.12, 0, 0] }, (d) => { tub(d, 0.88, 0.88); d.puck(0.84, 0.12, '#7fd6d0', [0, 0.8, 0], { rad: 0.05, gloss: 0.8 }) }); for (const [x, k] of [[-0.45, 0.8], [0, 1.05], [0.45, 0.8]]) c.tube([[x, 0.22, 0.05], [x + 0.13, 0.22 + 0.26 * k, 0.05], [x - 0.1, 0.22 + 0.52 * k, 0.05], [x + 0.06, 0.22 + 0.8 * k, 0.05]], 0.085, '#fffaf0') },
  plant: (c) => { c.lathe([[0, 0], [0.38, 0], [0.42, 0.4], [0.38, 0.42], [0, 0.34]], '#8fd0ca'); for (const [x, h, l] of [[-0.2, 1.1, 0], [0.02, 1.4, 1], [0.22, 0.95, 2]]) { c.puck(0.07, h, '#8cc06f', [x, 0.3, 0], { rad: 0.02 }); for (let y = 0.35; y < h; y += 0.3) c.puck(0.085, 0.04, '#6fae5c', [x, 0.3 + y, 0], { rad: 0.01 }); c.leaf([x, 0.2 + h * 0.8, 0.05], l * 2.2, LEAF, 0.9, 0.5, false); c.leaf([x, 0.2 + h, 0.05], l * 2.2 + 2.6, '#8cc06f', 0.9, 0.5, false) } },
  tubs: [
    (c) => { heap(c, 5, 2, 2.05, 0.64, 0.1, (p) => { c.ball(0.28, '#ffc93c', [p[0], 0.2 + p[1], p[2]], { s: [1, 0.88, 1], gloss: 0.3, wob: 0.015 }); c.ball(0.05, LEAF, [p[0], 0.46 + p[1], p[2]], { s: [1.4, 0.7, 1] }) }); lemon(c, [0.5, 0.62, 0.35], 0.3, [-0.7, 0, 0], '#ffc93c', '#ffe38a') },
    (c) => { c.box(2.9, 0.1, 1.46, '#9cc68c', [0, 0.05, 0], { rad: 0.04 }); for (let z = 0; z < 3; z++) for (let i = 0; i < 8; i++) c.at({ p: [-1.16 + i * 0.31 + (z % 2) * 0.14, 0.24 + (2 - z) * 0.03, -0.3 + z * 0.38], r: [-0.7, 0, (i % 3 - 1) * 0.2] }, (d) => lavender(d, 0.74, z % 2 ? '#a68be0' : '#b79ceb')) },
    (c) => heap(c, 8, 5, 2.2, 1.0, 0.36, (p, i) => petal(c, [p[0], p[1] + 0.02, p[2]], ['#f58ba3', '#ffb1c2', '#ee7590'][i % 3], [0.5 * Math.sin(i), i * 1.7, 0.4 * Math.cos(i * 2)])),
    (c) => { for (const x of [-0.95, 0, 0.95]) c.at({ p: [x, 0.02, 0], s: 0.86 }, (d) => { d.lathe([[0, 0], [0.4, 0], [0.45, 0.06], [0.45, 0.7], [0.38, 0.88], [0.24, 1.0], [0.27, 1.16], [0, 1.17]], '#fffaf2', [0, 0, 0], { gloss: 0.7 }); d.puck(0.3, 0.14, '#7cb8e0', [0, 1.12, 0], { rad: 0.05 }); d.at({ p: [0, 0.42, 0.44] }, (e) => paw(e, '#7cb8e0', 0.95)) }) },
    (c) => heap(c, 6, 4, 1.95, 0.75, 0.28, (p, i) => mint2(c, [p[0], p[1], p[2]], 1.5, i)),
    (c) => heap(c, 9, 5, 2.5, 1.1, 0.32, (p, i) => c.box(0.26, 0.24, 0.26, ['#fffaf5', '#ffd6df', '#d8f0f4'][i % 3], [p[0], p[1] + 0.02, p[2]], { rad: 0.06, r: [i, i * 1.7, i * 0.6], gloss: 0.8 })),
  ],
  left: twoBoxes('#edc38f',
    (c) => { ;[-0.48, 0.48].forEach((x, i) => c.at({ p: [x, 0, 0], r: [0, i ? -0.35 : 0.25, 0] }, (d) => duck(d, 1.08))) },
    (c) => { towel(c, '#6fc4bd', [-0.62, 0.32, 0]); towel(c, '#f58ba3', [0, 0.32, 0]); towel(c, '#f2b84b', [0.62, 0.32, 0]) }),
  right: (c) => { for (const [x, z, y] of [[5.72, 4.0, 0], [7.2, 4.0, 0], [6.46, 5.35, 0]]) c.at({ p: [x, LOW + y, z] }, (d) => { tub(d, 0.68, 0.82); d.box(0.3, 0.44, 0.13, '#e3b27c', [-0.5, 0.92, 0.46], { rad: 0.05, r: [0, -0.8, 0] }); d.box(0.3, 0.44, 0.13, '#e3b27c', [0.5, 0.92, -0.46], { rad: 0.05, r: [0, -0.8, 0] }) }) },
  stand: (c) => { for (const z of [-0.5, 0, 0.5]) c.box(2.3, 0.12, 0.4, '#d9a06c', [0, 0.06, z], { rad: 0.05 }) },
}

/* ---------- 天文台 ---------- */
const obsLook = L('#c9cdf0', '#7d86cc', '#eef0ff', '#5d67b4', '#dcdff6', '#7680c8', '#eef0ff', '#eef0ff', '#2f3a78', true)
const skyIn = (k: string, s: number, nx = 4, bed = '#5963b0'): F => (c) => { c.box(2.9, 0.12, 1.46, bed, [0, 0.06, 0], { rad: 0.05 }); heap(c, nx, 2, nx > 3 ? 2.02 : 1.75, 0.62, 0.06, (p, i) => c.at({ p: [p[0], 0.32 + p[1], p[2]], r: [-0.62, 0, ((i % 3) - 1) * 0.16], s }, SKY[k])) }
const observatory: Job = {
  look: obsLook,
  window: (c) => archWindow(c, obsLook, (d) => { nightSky(d); d.at({ p: [-0.62, -0.25, 0.27], s: 0.8 }, (e) => comet(e, 0.72, '#aebcf5')) }),
  sign: (c) => { c.at({ p: [0, 0, 0.1] }, (d) => planet(d, 0.68, '#f5a469', '#ffe0a8')); c.star(0.2, 0.12, '#ffd84f', [0.85, 0.75, 0], { up: true }); c.star(0.16, 0.07, '#fff3c4', [-0.85, 0.62, 0], { up: true }); c.star(0.14, 0.06, '#fff3c4', [0.72, -0.78, 0], { up: true }) },
  plant: (c) => { // 小望遠鏡
    for (const [x, z] of [[-0.32, 0.12], [0.32, 0.12], [0, -0.2]]) c.tube([[x, 0.04, z], [x * 0.1, 0.72, 0]], 0.05, '#c9935c'); c.at({ p: [0, 0.92, 0], r: [0, 0, 0.55] }, (d) => { d.puck(0.2, 0.8, '#f2c65a', [0.36, 0, 0], { r: [0, 0, HP], rad: 0.04 }); d.puck(0.26, 0.3, '#5d67b4', [0.6, 0, 0], { r: [0, 0, HP], rad: 0.05 }); d.puck(0.13, 0.25, '#5d67b4', [-0.4, 0, 0], { r: [0, 0, HP], rad: 0.04 }) })
  },
  tubs: [skyIn('gold', 1.15), skyIn('pink', 1.15), skyIn('blue', 1.15), skyIn('planet', 1.12), (c) => { c.box(2.9, 0.12, 1.46, '#5963b0', [0, 0.06, 0], { rad: 0.05 }); heap(c, 4, 2, 2.0, 0.62, 0.06, (p, i) => c.at({ p: [p[0], 0.34 + p[1], p[2]], r: [-0.6, 0, -0.3 + (i % 2) * 0.15] }, (d) => moon(d, 0.34))) }, skyIn('comet', 1.05, 3)],
  left: twoBoxes('#eef0ff',
    (c) => { ;[-0.5, 0.5].forEach((x, i) => c.at({ p: [x, 0, 0] }, (d) => { d.lathe([[0, 0], [0.32, 0], [0.4, 0.08], [0.4, 0.5], [0.24, 0.66], [0.24, 0.74], [0, 0.74]], i ? '#ffd9e6' : '#ffe08a', [0, 0, 0], { gloss: 0.9 }); d.puck(0.27, 0.16, '#c9935c', [0, 0.72, 0], { rad: 0.05 }); d.star(0.17, 0.06, '#fffaf0', [0, 0.47, 0.34], { up: true, r: [-0.4, 0, 0] }) })) },
    (c) => { ;[[-0.55, -0.16], [0.02, -0.2], [0.58, -0.16], [-0.27, 0.24], [0.3, 0.24]].forEach(([x, z], i) => c.at({ p: [x, 0.36 + (z > 0 ? 0.03 : 0.08), z], r: [-0.5, 0, 0.08 * (i - 2)], s: 1 }, (d) => catHead(d, i % 2 ? '#c9b8f2' : '#ffe08a'))) }),
  right: bigBox('#eef0ff', (c) => { for (let i = 0; i < 5; i++) c.at({ p: [0, 0.96, 0.8 - i * 0.4], r: [-0.24, 0, 0] }, (d) => starPlate(d, 0.96, i ? [] : [[-0.45, -0.1, 'gold'], [0, 0.35, 'gold'], [0.42, -0.15, 'gold']])) }),
  stand: (c) => { c.puck(0.85, 0.16, '#7680c8', [0, 0, 0], { rad: 0.06, wob: 0 }); c.box(1.2, 0.16, 0.16, '#f2c65a', [0, 0.2, 0.3], { rad: 0.06 }) },
}

export const JOBS: Record<string, Job> = { cafe, restaurant, bar, bakery, florist, store, photo, bath, observatory }
