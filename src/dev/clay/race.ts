// 賽車島大地圖：地面、設施模型與擺放位置（成品是 public/map/race.webp）
import { raceX, raceY } from '../../data/clayMap'
import { PIER_GAP, PLAZA_GATE, RACE_CENTER, RACE_EXIT, RACE_KIOSK, RACE_LAWN, RACE_PLAZA, RACE_PODIUM, raceShoreDist } from '../../data/raceway'
import { shoreLine } from '../../scenes/common/Island'
import { PATH_LINE } from '../../scenes/raceway/FunGames'
import { CAROUSEL, CART, FUN_PLAZA, PHOTO_BOARD, RINGTOSS, WHEEL } from '../../scenes/raceway/layout'
import { HP, type M } from './drinks'
import { GRASS, PATH, SAND, SEA, type Sprite } from './ground'
import { shade, type Clay, type P2, type V3 } from './kit'
import { bush, roofBox } from './town'

const CREAM = '#fff4e2', PINK = '#f29bb0', RED = '#ef7f78', GOLD = '#ffcf6a', BLUE = '#8fc0ea', MINT = '#8fd6bd', LILAC = '#b9a2e6', DARK = '#54505f'
const PASTEL = [PINK, GOLD, BLUE, LILAC, MINT]
const V = { yaw: 0, pitch: 0.42 }
const X = (x: number) => raceX(x) / 100
const Y = (z: number) => raceY(z) / 100

export function raceGround(c: Clay) {
  const blob = (level: number): P2[] => shoreLine(150, raceShoreDist, level, RACE_CENTER).map((p): P2 => [X(p.x), -Y(p.z)]).reverse()
  c.box(12, 0.1, 16, SEA, [5, -0.45, 7], { rad: 0.02, gloss: 0.35 })
  c.slab(blob(1), 0.06, '#c9ecf6', [0, -0.41, 0], { curve: false, bevel: 0.02 })
  c.slab(blob(0), 0.26, SAND, [0, -0.38, 0], { curve: false, bevel: 0.07 })
  c.slab(blob(RACE_LAWN), 0.3, GRASS, [0, -0.3, 0], { curve: false, bevel: 0.06 })
  for (const [x, y, l] of [[0.6, 0.45, 0.22], [2.3, 0.3, 0.2], [8.2, 0.4, 0.24], [9.5, 1.3, 0.2], [0.2, 3.4, 0.18], [0.2, 8.9, 0.18], [9.75, 10.2, 0.16], [0.6, 13.6, 0.22], [2.6, 14.05, 0.24], [5.4, 14.1, 0.2], [8.4, 13.9, 0.24], [9.6, 4.4, 0.18]]) c.tube([[x - l / 2, 0, y], [x, 0, y - 0.022], [x + l / 2, 0, y]], 0.014, '#e8fbff', { p: [0, -0.4, 0] })

  // 小樂園的圓形石板廣場
  const { x0, x1, z0, z1 } = RACE_PLAZA
  c.slab(Array.from({ length: 72 }, (_, i): P2 => { const a = (i / 72) * Math.PI * 2; return [X(FUN_PLAZA.x + Math.cos(a) * FUN_PLAZA.r), -Y(FUN_PLAZA.z - Math.sin(a) * FUN_PLAZA.r)] }), 0.06, PATH, [0, -0.005, 0], { curve: false, bevel: 0.024 })
  // 花圃步道
  const way = PATH_LINE.split(' ').map((s): P2 => { const [x, z] = s.split(',').map(Number); return [X(x), Y(z)] })
  const side = (q: number): P2[] => way.map(([x, y], i) => { const a = way[Math.max(0, i - 1)], b = way[Math.min(way.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [x + ((b[1] - a[1]) / l) * q, -(y - ((b[0] - a[0]) / l) * q)] })
  c.slab([...side(-0.19), ...side(0.19).reverse()], 0.05, PATH, [0, -0.002, 0], { curve: false, bevel: 0.02 })
  way.forEach(([x, y], i) => { if (i % 3 === 1) c.puck(0.1, 0.03, '#fff3dc', [x, 0.04, y], { rad: 0.012, s: [1.25, 1, 0.8] }) })
  for (const q of [-0.32, 0.32]) side(q).forEach(([x, y], i) => { if (i % 3 !== 0 || i > way.length - 3) return; for (const [u, v] of [[-0.05, 0.02], [0.05, 0.03], [0, -0.05]]) c.ball(0.075, '#6cab3c', [x + u, 0.05, -y + v]); c.ball(0.055, PASTEL[(i / 3 + (q > 0 ? 2 : 0)) % 5], [x, 0.14, -y]) })

  // 等候區：石板地和奶油色柵欄
  const [ax, bx, ay, by] = [X(x0), X(x1), Y(z0), Y(z1)]
  c.box(bx - ax, 0.06, by - ay, PATH, [(ax + bx) / 2, 0.012, (ay + by) / 2], { rad: 0.028, wob: 0.003 })
  const fence = (p: P2, q: P2) => {
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.max(1, Math.round(l / 0.26))
    c.tube([[p[0], 0.13, p[1]], [q[0], 0.13, q[1]]], 0.022, CREAM, { wob: 0 })
    for (let i = 0; i <= n; i++) c.cap(0.034, 0.13, CREAM, [p[0] + ((q[0] - p[0]) * i) / n, 0.09, p[1] + ((q[1] - p[1]) * i) / n])
  }
  fence([ax, ay], [bx, ay]); fence([ax, by], [bx, by])
  fence([ax, ay], [ax, Y(PLAZA_GATE.z0) - 0.04]); fence([ax, Y(PLAZA_GATE.z1) + 0.04], [ax, by])
  fence([bx, ay], [bx, Y(PIER_GAP.z0)]); fence([bx, Y(PIER_GAP.z1)], [bx, by])

  // 回小鎮的棧橋
  const py = Y(RACE_EXIT.z)
  for (let i = 0; i < 16; i++) c.box(0.082, 0.09, 0.5, i % 2 ? '#e9ae66' : '#f0ba76', [bx - 0.02 + i * 0.09, 0.05, py], { rad: 0.02 })
  for (const s of [-1, 1]) { c.box(1.5, 0.12, 0.05, '#dc9c54', [bx + 0.68, 0.08, py + s * 0.26], { rad: 0.022 }); for (let i = 0; i < 4; i++) c.ball(0.055, CREAM, [bx + 0.02 + i * 0.4, 0.17, py + s * 0.26]) }
}

const stripes = (c: Clay, w: number, n: number, d: number, col: string, p: V3, tilt: number) => c.at({ p, r: [tilt, 0, 0] }, (e) => { for (let i = 0; i < n; i++) e.box(w / n + 0.01, 0.12, d, i % 2 ? '#fffaf0' : col, [(i - (n - 1) / 2) * (w / n), 0, 0], { rad: 0.05 }); for (let i = 0; i < n; i++) e.ball(w / n / 2, i % 2 ? '#fffaf0' : col, [(i - (n - 1) / 2) * (w / n), -0.06, d / 2 - 0.03], { s: [1, 0.8, 0.45] }) })
const checker = (c: Clay, nx: number, ny: number, k: number, p: V3) => { for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) if ((i + j) % 2 === 0) c.box(k, k, 0.05, DARK, [p[0] + (i - (nx - 1) / 2) * k, p[1] + (j - (ny - 1) / 2) * k, p[2]], { rad: 0.012, wob: 0 }) }
const wheelOf = (c: Clay, r: number, p: V3) => { c.puck(r, 0.16, DARK, p, { r: [HP, 0, 0] }); c.puck(r * 0.48, 0.19, CREAM, p, { r: [HP, 0, 0] }) }

export const RACE_MODELS: Record<string, M> = {
  kiosk(c) {
    c.box(1.9, 0.72, 0.8, PINK, [0, 0.36, 0], { rad: 0.12 }); c.box(2.1, 0.14, 1.0, CREAM, [0, 0.78, 0], { rad: 0.06 })
    for (const s of [-1, 1]) c.cap(0.055, 1.1, CREAM, [s * 0.9, 1.2, -0.25])
    stripes(c, 2.35, 7, 1.15, RED, [0, 1.8, 0.05], 0.42)
    c.box(1.34, 0.76, 0.14, RED, [0, 2.3, -0.1], { rad: 0.07 }); c.box(1.16, 0.6, 0.15, '#fffaf0', [0, 2.3, -0.08], { rad: 0.03 }); checker(c, 6, 3, 0.18, [0, 2.3, 0])
    return V
  },
  podium(c) {
    c.box(2.7, 0.14, 1.25, PINK, [0, 0.07, 0], { rad: 0.06 })
    const step = (x: number, h: number, col: string, n: number) => {
      c.box(0.84, h, 0.95, col, [x, 0.12 + h / 2, 0], { rad: 0.09 })
      const y = 0.12 + h / 2, z = 0.5, t = (q: P2[]) => c.tube(q.map(([a, b]): V3 => [x + a, y + b, z]), 0.036, '#fffaf0', { wob: 0 })
      if (n === 1) t([[-0.07, 0.1], [0.02, 0.17], [0.02, -0.17]])
      if (n === 2) { t([[-0.1, 0.09], [-0.03, 0.16], [0.08, 0.13], [0.07, 0.02], [-0.1, -0.15]]); t([[-0.1, -0.15], [0.11, -0.15]]) }
      if (n === 3) { t([[-0.09, 0.14], [0.02, 0.16], [0.08, 0.08], [-0.01, 0.01]]); t([[-0.01, 0.01], [0.1, -0.06], [0.02, -0.16], [-0.1, -0.13]]) }
    }
    step(0, 0.95, '#f6bd4e', 1); step(-0.86, 0.66, '#a9c4e6', 2); step(0.86, 0.48, '#e8a06c', 3)
    c.at({ p: [0, 1.07, 0] }, (d) => { d.puck(0.17, 0.09, '#a86a3c', [0, 0, 0]); d.lathe([[0, 0.08], [0.06, 0.1], [0.05, 0.22], [0.2, 0.36], [0.26, 0.62], [0.2, 0.62], [0, 0.4]], GOLD, [0, 0, 0], { gloss: 0.6 }); for (const s of [-1, 1]) d.ring(0.1, 0.03, GOLD, [s * 0.27, 0.48, 0], { gloss: 0.6 }) })
    return V
  },
  kart(c) {
    c.at({ r: [0, -0.5, 0] }, (d) => {
      d.box(1.5, 0.28, 0.62, PINK, [0, 0.3, 0], { rad: 0.13 }); d.ball(1, PINK, [-0.62, 0.36, 0], { s: [0.42, 0.24, 0.34] }); d.box(0.2, 0.5, 0.52, CREAM, [0.36, 0.62, 0], { rad: 0.08, r: [0, 0, -0.2] }); d.box(0.4, 0.3, 0.44, '#a9b4cc', [0.68, 0.48, 0], { rad: 0.08 })
      d.ring(0.14, 0.035, DARK, [-0.18, 0.66, 0], { r: [0, HP, 0] }); for (const x of [-0.55, 0.6]) for (const z of [-0.42, 0.42]) wheelOf(d, x < 0 ? 0.23 : 0.28, [x, x < 0 ? 0.23 : 0.28, z - 0.08])
    })
    return { yaw: 0.1, pitch: 0.5 }
  },
  wheel(c) {
    const R = 1.45, cy = 1.95
    c.box(2.1, 0.2, 1.1, CREAM, [0, 0.1, 0], { rad: 0.08 }); c.box(0.9, 0.24, 0.5, PINK, [0, 0.13, 0.5], { rad: 0.08 })
    for (const s of [-1, 1]) for (const z of [-0.32, 0.32]) c.tube([[s * 0.85, 0.15, z], [0, cy, z]], 0.075, CREAM, { wob: 0 })
    for (const z of [-0.16, 0.16]) c.ring(R, 0.07, PINK, [0, cy, z])
    c.ring(R * 0.55, 0.035, '#ffd9e0', [0, cy, 0.1])
    for (let i = 0; i < 4; i++) c.cap(0.035, R * 2 - 0.1, '#ffe3e8', [0, cy, 0], { r: [0, 0, (i * Math.PI) / 4 + 0.39] })
    c.puck(0.27, 0.6, RED, [0, cy, -0.3], { r: [HP, 0, 0] }); c.star(0.16, 0.07, '#fff3c8', [0, cy, 0.3], { up: true })
    for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2 + 0.39, x = Math.cos(a) * R, y = cy + Math.sin(a) * R, col = PASTEL[i % 5]; c.box(0.48, 0.24, 0.44, col, [x, y - 0.27, 0.06], { rad: 0.1 }); for (const s of [-1, 1]) c.cap(0.022, 0.2, CREAM, [x + s * 0.18, y - 0.08, 0.2]); c.lathe([[0.34, 0], [0.24, 0.11], [0, 0.19]], shade(col, 0.35), [x, y + 0.02, 0.06]) }
    bush(c, [-1.25, 0, 0.35], 0.95); bush(c, [1.25, 0, 0.35], 0.95)
    return { yaw: 0.22, pitch: 0.3 }
  },
  booth(c) {
    c.box(1.1, 1.15, 1.0, '#ffd9e0', [0, 0.58, 0], { rad: 0.14 }); c.puck(0.29, 0.06, '#fffaf0', [0, 0.78, 0.48], { r: [HP, 0, 0] }); c.puck(0.22, 0.08, BLUE, [0, 0.78, 0.48], { r: [HP, 0, 0], gloss: 0.4 }); c.box(0.8, 0.09, 0.3, CREAM, [0, 0.44, 0.55], { rad: 0.04 })
    roofBox(c, 1.4, 0.55, 1.3, RED, [0, 1.4, 0], 0.2, 0.2, 0.12); c.ring(0.17, 0.045, GOLD, [0, 1.84, 0]); return V
  },
  carousel(c) {
    c.puck(1.5, 0.16, CREAM, [0, 0, 0]); c.puck(1.38, 0.14, '#ffd3dd', [0, 0.13, 0]); c.puck(0.26, 1.2, CREAM, [0, 0.2, 0])
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + 0.52, x = Math.cos(a) * 1.02, z = Math.sin(a) * 1.02, col = PASTEL[(i + 1) % 5]
      c.cap(0.035, 1.1, GOLD, [x, 0.8, z]); if (z < -0.6) continue
      c.at({ p: [x, 0.62 + (i % 2) * 0.12, z], r: [0, i % 2 ? 0.3 : -0.3, 0] }, (d) => { d.ball(1, col, [0, 0, 0], { s: [0.32, 0.19, 0.17] }); d.ball(0.15, col, [-0.27, 0.17, 0]); for (const s of [-1, 1]) d.cone(0.05, 0.1, col, [-0.27, 0.27, s * 0.07]); d.tube([[0.28, 0.04, 0], [0.4, 0.16, 0], [0.36, 0.28, 0]], 0.035, col); d.ball(0.022, DARK, [-0.36, 0.2, 0.09]) })
    }
    // 條紋帳篷頂
    const n = 12, r = 1.72
    for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2, b = ((i + 1) / n) * Math.PI * 2; for (const q of [0]) c.at({ p: [0, 1.5 + q, 0], r: [0, -a, 0] }, (d) => { const t = b - a, pts: P2[] = [[0, 0], [r, 0], [r * Math.cos(t), r * Math.sin(t)]]; const m = d.slab(pts, 0.1, i % 2 ? '#fffaf0' : PINK, [0, 0, 0], { curve: false, bevel: 0.02, wob: 0 }); const g = m.geometry.attributes.position; for (let j = 0; j < g.count; j++) g.setY(j, g.getY(j) + 0.72 * Math.pow(Math.max(0, 1 - Math.hypot(g.getX(j), g.getZ(j)) / r), 1)); m.geometry.computeVertexNormals() }) }
    for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2; c.ball(0.2, i % 2 ? '#fffaf0' : PINK, [Math.cos(a) * 1.62, 1.47, Math.sin(a) * 1.62], { s: [1, 0.85, 1] }) }
    for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2 + 0.13; c.ball(0.075, i % 2 ? GOLD : BLUE, [Math.cos(a) * 1.76, 1.6, Math.sin(a) * 1.76]) }
    c.ball(0.15, GOLD, [0, 2.34, 0], { gloss: 0.5 })
    return { yaw: 0, pitch: 0.3 }
  },
  ringtoss(c) {
    c.box(2.1, 1.35, 0.34, CREAM, [0, 0.68, -0.4], { rad: 0.09 }); for (const y of [0.62, 1.04]) c.box(1.94, 0.06, 0.36, '#e7b779', [0, y, -0.14], { rad: 0.025 })
    ;[-0.7, -0.23, 0.24, 0.7].forEach((x, i) => { c.ball(0.15, PASTEL[(i + 1) % 5], [x, 1.2, -0.1]); c.ball(1, PASTEL[(i + 3) % 5], [x, 0.76, -0.08], { s: [0.17, 0.11, 0.1] }) })
    c.box(2.1, 0.46, 0.56, PINK, [0, 0.23, 0.32], { rad: 0.1 }); ;[-0.75, -0.38, 0, 0.38, 0.75].forEach((x, i) => c.cap(0.04, 0.24, PASTEL[i], [x, 0.58, 0.32])); c.ring(0.13, 0.035, RED, [-0.38, 0.52, 0.32], { r: [HP, 0, 0] }); c.ring(0.13, 0.035, GOLD, [0.38, 0.52, 0.32], { r: [HP, 0, 0] })
    for (const s of [-1, 1]) c.cap(0.045, 1.7, CREAM, [s * 1.0, 0.95, 0.5])
    stripes(c, 2.4, 7, 1.1, BLUE, [0, 1.85, 0.1], 0.32); c.cap(0.045, 0.5, '#e7b779', [0, 2.15, 0.1]); c.ring(0.27, 0.07, RED, [0, 2.3, 0.1], { r: [0.25, 0, 0] }); return V
  },
  cart(c) {
    c.box(1.8, 0.66, 0.78, MINT, [0, 0.62, 0], { rad: 0.13 }); c.box(1.94, 0.1, 0.9, '#fffaf0', [0, 0.98, 0], { rad: 0.045 }); for (const x of [-0.6, 0.6]) { c.ring(0.19, 0.075, RED, [x, 0.26, 0.42]); c.puck(0.09, 0.1, CREAM, [x, 0.26, 0.37], { r: [HP, 0, 0] }) }
    for (const s of [-1, 1]) for (const z of [-0.32, 0.32]) c.cap(0.04, 0.8, CREAM, [s * 0.83, 1.4, z]); stripes(c, 2.1, 7, 1.05, PINK, [0, 1.86, 0], 0.24)
    ;[-0.6, -0.36, -0.12].forEach((x, i) => { c.cap(0.02, 0.2, CREAM, [x, 1.12, 0.2]); c.ball(0.13, [LILAC, GOLD, BLUE][i], [x, 1.32, 0.2]) }); c.puck(0.15, 0.28, RED, [0.42, 1.02, 0.16], { top: 0.2 }); for (let i = 0; i < 7; i++) c.ball(0.08, '#fff3c8', [0.42 + Math.cos(i) * 0.12, 1.34 + (i % 3) * 0.05, 0.16 + Math.sin(i) * 0.1]); return V
  },
  photo(c) {
    for (const x of [-0.72, 0.72]) c.cap(0.08, 1.7, '#e7b779', [x, 0.92, -0.1])
    c.box(1.9, 1.5, 0.14, BLUE, [0, 1.02, 0], { rad: 0.07 }); c.puck(0.34, 0.06, GOLD, [-0.05, 1.22, 0.05], { r: [HP, 0, 0] }); c.puck(0.26, 0.08, '#fff3dc', [-0.05, 1.22, 0.05], { r: [HP, 0, 0] })
    for (const x of [-0.17, 0, 0.17]) c.cone(0.07, x ? 0.17 : 0.23, GOLD, [x - 0.05, 1.54, 0.1]); c.box(1.4, 0.32, 0.12, RED, [0, 0.68, 0.1], { rad: 0.06 }); for (const x of [-0.45, 0.45]) wheelOf(c, 0.17, [x, 0.5, 0.1]); c.puck(0.12, 0.05, '#fffaf0', [0.3, 0.72, 0.14], { r: [HP, 0, 0] })
    c.cap(0.025, 0.55, CREAM, [0.52, 1.35, 0.1]); c.box(0.36, 0.27, 0.05, '#fffaf0', [0.7, 1.5, 0.1], { rad: 0.02 }); checker(c, 4, 3, 0.088, [0.7, 1.5, 0.12]); return { yaw: 0.2, pitch: 0.3 }
  },
  lamp(c) { c.puck(0.2, 0.16, DARK, [0, 0, 0]); c.cap(0.06, 1.1, DARK, [0, 0.7, 0]); c.box(0.32, 0.36, 0.32, '#ffe49a', [0, 1.42, 0], { rad: 0.05 }); roofBox(c, 0.5, 0.2, 0.5, DARK, [0, 1.68, 0], 0.3, 0.3, 0.06); return V },
  bench(c) { for (const y of [0.38, 0.62, 0.8]) c.box(1.3, 0.12, y < 0.5 ? 0.4 : 0.1, '#d98f4a', [0, y, y < 0.5 ? 0.1 : -0.14], { rad: 0.04 }); for (const s of [-1, 1]) c.box(0.1, 0.5, 0.4, DARK, [s * 0.52, 0.22, 0.04], { rad: 0.04 }); return V },
  rocks(c) { c.ball(1, '#c6bfb4', [0, 0.2, 0], { s: [0.5, 0.34, 0.4], wob: 0.04 }); c.ball(1, '#aaa398', [0.48, 0.13, 0.15], { s: [0.32, 0.22, 0.28], wob: 0.04 }); c.ball(1, '#b9b2a8', [-0.4, 0.1, 0.24], { s: [0.24, 0.17, 0.22], wob: 0.03 }); return V },
  // 海釣：插在沙灘上的釣竿和水桶
  fishing(c) { c.puck(0.24, 0.4, BLUE, [0.3, 0, 0], { top: 0.3 }); c.puck(0.26, 0.03, '#5cbcec', [0.3, 0.38, 0], { gloss: 0.6 }); c.ball(1, '#f6a45c', [0.3, 0.5, 0], { s: [0.12, 0.17, 0.07], r: [0, 0, 0.3] }); c.tube([[-0.25, 0, 0], [-0.4, 0.75, 0], [-0.8, 1.35, 0]], 0.045, '#a86a3c'); c.tube([[-0.8, 1.35, 0], [-1.0, 0.9, 0], [-1.02, 0.42, 0]], 0.012, '#fffaf0'); c.ball(0.09, RED, [-1.02, 0.36, 0]); return V },
  flowers(c) { bush(c, [0, 0, 0], 1.1); for (let i = 0; i < 7; i++) c.ball(0.08, PASTEL[i % 5], [Math.cos(i * 2.4) * 0.28, 0.32 + (i % 3) * 0.07, 0.18 + Math.sin(i * 1.7) * 0.12]); return V },
}

const at = (id: string, p: { x: number; z: number }, w: number, dx = 0, dy = 0): Sprite => [id, raceX(p.x) + dx, raceY(p.z) + dy, w]
export const RACE_SPRITES: Sprite[] = [
  at('kiosk', RACE_KIOSK, 132, 0, 12), at('kart', { x: RACE_KIOSK.x + 3.8, z: RACE_KIOSK.z }, 80, 8, 108), at('podium', RACE_PODIUM, 126, -28, 14),
  at('wheel', WHEEL, 196, -6, 18), at('booth', WHEEL, 58, 98, 82), at('carousel', CAROUSEL, 172, 0, 42), at('ringtoss', RINGTOSS, 132, 2, 12), at('cart', CART, 124, 4, 18), at('photo', PHOTO_BOARD, 104, -16, 8),
  ['lamp', 716, 808, 20], ['lamp', 716, 350, 20], ['bench', 735, 728, 48], ['flowers', 862, 806, 40], ['flowers', 822, 810, 34],
  ['fishing', 290, 134, 50], ['fishing', 290, 1354, 50],
  ...([[330, 262, 50], [430, 240, 46], [545, 256, 52], [650, 240, 46], [232, 292, 48], [385, 320, 50], [505, 345, 48], [620, 320, 50], [215, 430, 50], [330, 455, 46], [455, 480, 50], [575, 455, 48], [205, 575, 48], [310, 600, 46], [205, 745, 46], [200, 905, 46], [235, 1040, 48], [262, 1165, 46], [770, 850, 46], [765, 1030, 46], [788, 1130, 44], [700, 1190, 46], [560, 1212, 44]] as [number, number, number][]).map(([x, y, w]): Sprite => ['tree', x, y + (y > 300 ? 62 : 0), w]),
  ...([[282, 268, 32], [490, 268, 32], [600, 280, 32], [280, 380, 34], [560, 380, 30], [400, 410, 32], [250, 510, 32], [390, 555, 34], [640, 420, 30], [235, 660, 32], [205, 820, 30], [215, 980, 32], [320, 1190, 32], [630, 1204, 34], [770, 1172, 30], [800, 960, 30], [765, 930, 28]] as [number, number, number][]).map(([x, y, w], i): Sprite => [i % 3 ? 'bush' : 'flowers', x, y + (y > 300 ? 62 : 0), w]),
  ...([[120, 330, 54], [105, 690, 50], [118, 1130, 54], [440, 1362, 50], [660, 1360, 54], [845, 1292, 50], [905, 980, 50], [560, 132, 50], [928, 470, 46], [720, 130, 46]] as [number, number, number][]).map(([x, y, w]): Sprite => ['palm', x, y, w]),
  ['parasol', 105, 520, 54], ['parasol', 108, 910, 54], ['parasol', 550, 1362, 50], ['rocks', 110, 190, 56], ['rocks', 120, 1312, 56], ['rocks', 892, 1200, 48], ['rocks', 880, 168, 46],
]
