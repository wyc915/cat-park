// 黏土大地圖的地面（1 單位 = 圖上 100）與房子、樹木的位置
import { BUILDINGS, footD } from '../../data/buildings'
import { mapX, mapY } from '../../data/clayMap'
import { AVENUES, BRIDGES, CANAL, FOUNTAIN, PLAYGROUND, ROAD_HALF, STREETS, TRACK } from '../../data/townMap'
import type { Clay, P2 } from './kit'

export type Sprite = [model: string, x: number, baseY: number, w: number]
export const GRASS = '#a9d470', PATH = '#f6e0bd', ROAD = '#9b929b', SAND = '#f7d9a8', SEA = '#5cbcec', RIVER = '#36b3d4'
const X = (x: number) => mapX(x) / 100
const Y = (z: number) => mapY(z) / 100

export function ground(c: Clay) {
  // 一塊塊草地，中間凹下去的縫就是馬路和運河
  const lawn = (x0: number, y0: number, x1: number, y1: number, rad = 0.13) => {
    const q: P2[] = []
    for (const [cx, cy, a0] of [[x1 - rad, y1 - rad, 0], [x0 + rad, y1 - rad, 1], [x0 + rad, y0 + rad, 2], [x1 - rad, y0 + rad, 3]]) for (let i = 0; i <= 8; i++) { const a = (a0 + i / 8) * Math.PI / 2; q.push([cx + Math.cos(a) * rad, -(cy + Math.sin(a) * rad)]) }
    c.slab(q, 0.3, GRASS, [0, -0.3, 0], { curve: false, bevel: 0.05 })
  }
  const [n, s] = AVENUES.map(([z]) => [Y(z - ROAD_HALF), Y(z + ROAD_HALF)])
  const [w, e] = STREETS.map(([x]) => [X(x - ROAD_HALF), X(x + ROAD_HALF)])
  const r0 = Y(CANAL.z - CANAL.half), r1 = Y(CANAL.z + CANAL.half)
  lawn(-0.5, -0.5, 10.5, n[0])
  lawn(-0.5, n[1], w[0], s[0]); lawn(w[1], n[1], e[0], s[0]); lawn(e[1], n[1], 10.5, s[0])
  lawn(-0.5, s[1], 10.5, r0, 0.08)
  c.box(12, 0.1, s[1] - n[0] + 0.3, ROAD, [5, -0.17, (n[0] + s[1]) / 2], { rad: 0.03 })
  c.box(12, 0.1, r1 - r0 + 0.3, RIVER, [5, -0.27, (r0 + r1) / 2], { rad: 0.03, gloss: 0.35 })
  // 南岸：草地 → 沙灘 → 海
  const coast = (y: number, a: number, f: number, k: number): P2[] => [[-0.5, -r1], ...Array.from({ length: 45 }, (_, i): P2 => { const x = -0.5 + i * 0.25; return [x, -(y + Math.sin(x * f + k) * a + Math.abs(x - 5) ** 3 * -0.0035)] }), [10.5, -r1]]
  c.slab(coast(13.42, 0.05, 1.1, 0.4), 0.3, GRASS, [0, -0.3, 0], { curve: false, bevel: 0.05 })
  c.slab(coast(13.98, 0.07, 1.4, 1.2), 0.24, SAND, [0, -0.34, 0], { curve: false, bevel: 0.06 })
  c.slab(coast(14.08, 0.07, 1.4, 1.2), 0.05, '#c9ecf6', [0, -0.35, 0], { curve: false, bevel: 0.02 })
  c.box(12, 0.1, 3, SEA, [5, -0.39, 14.3], { rad: 0.02, gloss: 0.35 })
  for (const [x, y, l, k] of [[1.1, 9.12, 0.2, 0], [2.6, 9.32, 0.24, 0], [4.55, 9.1, 0.2, 0], [5.3, 9.34, 0.24, 0], [7.4, 9.1, 0.22, 0], [8.9, 9.3, 0.24, 0], [0.7, 13.95, 0.2, 1], [2.3, 14.22, 0.24, 1], [6.3, 14.28, 0.22, 1], [7.7, 14.2, 0.2, 1], [9.4, 13.98, 0.2, 1], [4.2, 14.26, 0.18, 1]]) c.tube([[x - l / 2, 0, y], [x, 0, y - 0.022], [x + l / 2, 0, y]], 0.014, '#e8fbff', { p: [0, k ? -0.345 : -0.222, 0] })
  // 石板步道：微微凸起的一整條
  const path = (x0: number, y0: number, x1: number, y1: number, k = 0) => c.box(x1 - x0, 0.05, y1 - y0, PATH, [(x0 + x1) / 2, 0.004 + k * 0.003, (y0 + y1) / 2], { rad: 0.024 })
  const fx = X(FOUNTAIN.x), fy = Y(FOUNTAIN.z), [b0, b1] = BRIDGES.map(X)
  path(fx - 0.15, n[1] + 0.03, fx + 0.15, s[0] - 0.03)
  path(w[1] + 0.22, fy - 0.13, e[0] - 0.22, fy + 0.13, 1)
  for (const x of [w[1] + 0.22, e[0] - 0.42]) path(x, 5.5, x + 0.2, fy + 0.1, 2)
  c.puck(0.72, 0.06, PATH, [fx, 0.0, fy], { rad: 0.025 })
  const sy = Y(26.9)
  path(0.5, sy - 0.12, 9.55, sy + 0.12)
  for (const x of [b0, b1]) { path(x - 0.15, r1 + 0.03, x + 0.15, sy, 1); path(x - 0.15, s[1] + 0.03, x + 0.15, r0 - 0.03, 1) }
  path(fx - 0.15, sy, fx + 0.15, 13.36, 1)
  path(8.12, sy, 8.32, 13.12, 1); path(8.12, 12.92, 8.65, 13.12, 2)
  // 兩座木橋
  for (const x of [b0, b1]) {
    for (let i = 0; i < 9; i++) c.box(0.36, 0.09, 0.075, i % 2 ? '#e9ae66' : '#f0ba76', [x, 0.03, r0 - 0.02 + (i + 0.5) * ((r1 - r0 + 0.04) / 9)], { rad: 0.02 })
    for (const q of [-1, 1]) c.box(0.06, 0.16, r1 - r0, '#dc9c54', [x + q * 0.19, 0.06, (r0 + r1) / 2], { rad: 0.028 })
    for (const y of [r0 - 0.04, r1 + 0.04]) c.box(0.5, 0.2, 0.18, '#fdf0dc', [x, 0.06, y], { rad: 0.07 })
  }
  // 操場
  const tx = X(TRACK.x), ty = (Y(TRACK.z - TRACK.outer) + Y(TRACK.z + TRACK.outer)) / 2
  const oval = (hw: number, hh: number): P2[] => { const q: P2[] = []; for (const [q0, a0] of [[1, -0.5], [-1, 0.5]]) for (let i = 0; i <= 20; i++) { const a = (a0 + i / 20) * Math.PI; q.push([q0 * (hw - hh) + Math.cos(a) * hh, Math.sin(a) * hh]) } return q }
  const HW = 1.3, HH = 0.6
  for (const [d, col, y] of [[0, '#ec8d6c', 0.05], [0.09, '#fff0dc', 0.056], [0.105, '#ec8d6c', 0.062], [0.19, '#fff0dc', 0.068], [0.205, '#ec8d6c', 0.074], [0.29, '#fff0dc', 0.08], [0.305, GRASS, 0.086]] as [number, string, number][]) c.slab(oval(HW - d, HH - d), 0.05, col, [tx, y - 0.05, ty], { curve: false, bevel: 0.012 })
}

/** 房子寬度（圖上） */
const WIDE: Record<string, number> = { observatory: 158, cafe: 128, library: 136, store: 136, florist: 122, post: 122, boutique: 124, salon: 124, townhall: 172, museum: 138, greenhouse: 128, bath: 134, tackle: 122 }
/** 圖上的貼圖：[模型, x, 底邊 y, 寬] */
export const SPRITES: Sprite[] = [
  // 我的家會換房型，另外疊上去（public/map/home-*.webp）
  ...BUILDINGS.filter((b) => b.id !== 'home').map((b): [string, number, number, number] => [b.id, mapX(b.x), mapY(b.z + footD(b) / 2), WIDE[b.id] ?? 106]),
  ['fountain', mapX(FOUNTAIN.x), mapY(0) + 34, 118],
  ['playground', mapX(PLAYGROUND.x), 1088, 74],
  ...([[60, 170, 44], [150, 135, 50], [262, 160, 46], [365, 120, 48], [640, 128, 48], [742, 160, 46], [850, 132, 50], [945, 168, 44], [34, 545, 44], [34, 760, 40], [212, 520, 34], [215, 745, 36], [968, 540, 44], [790, 610, 36], [965, 742, 38], [800, 752, 34], [175, 1035, 40], [330, 1035, 34], [672, 1050, 34], [40, 1290, 46], [130, 1255, 50], [255, 1300, 48], [330, 1235, 44], [420, 1290, 46], [972, 1190, 34]] as [number, number, number][]).map(([x, y, w]): [string, number, number, number] => ['tree', x, y, w]),
  ...([[110, 185, 40], [430, 105, 36], [580, 100, 36], [800, 185, 36], [262, 1100, 0], [330, 745, 30], [672, 520, 30], [90, 1215, 36], [195, 1235, 34], [370, 1200, 34], [455, 1245, 30], [205, 1320, 34], [780, 1100, 0], [600, 1325, 30], [725, 1330, 32], [150, 885, 30], [290, 884, 28], [700, 884, 28], [880, 885, 30], [45, 884, 26], [800, 880, 0]] as [number, number, number][]).filter((q) => q[2]).map(([x, y, w]): [string, number, number, number] => ['bush', x, y, w]),
  ['palm', 90, 1368, 54], ['palm', 800, 1372, 50], ['palm', 420, 1376, 44], ['palm', 585, 1374, 46],
  ['parasol', 270, 1380, 52], ['parasol', 700, 1380, 52],
]
