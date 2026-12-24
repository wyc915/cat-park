// 十二貓星座的黏土造型：P 是那個星座的星星位置（畫面 ±5、y 往上），零件都照著星星擺
import * as THREE from 'three'
import { buildCat } from '../../cat/buildCat'
import type { CatLook } from '../../data/cat'
import type { Zodiac, ZodiacId } from '../../data/zodiac'
import { Clay, shade, type P2, type V3 } from './kit'
import { reclay } from './reclay'

type Pts = P2[]
const GOLD = '#f6c860'

/** 小鎮裡的麻糬貓：at = 身體中心，yaw 轉身，tilt 前傾 */
export function cat(c: Clay, look: Partial<CatLook>, at: V3, s: number, yaw: number, o: { tilt?: number; pitch?: number; tail?: boolean } = {}) {
  const rig = buildCat({ breed: 'mix', pattern: 'solid', color1: '#f4e8d4', color2: '#f4e8d4', eye: '#3a2420', ...look })
  rig.tail.visible = !!o.tail
  const g = new THREE.Group()
  g.position.set(...at)
  g.rotation.set(0, 0, o.tilt ?? 0)
  g.scale.setScalar(s)
  const turn = new THREE.Group()
  turn.rotation.set(o.pitch ?? 0.12, yaw, 0, 'XYZ')
  rig.root.position.y = -0.3
  turn.add(rig.root)
  g.add(turn)
  reclay(g, 0.011)
  c.g.add(g)
  // 掛在貓身上的零件：座標是貓的比例（臉朝 +z）
  const on = new Clay(turn)
  return on
}
const at3 = (p: P2, z = 0): V3 => [p[0], p[1], z]
/** 粗細會變的管子（尾巴、羊角） */
export function taper(c: Clay, pts: V3[], r0: number, r1: number, color: string | ((t: number) => string), o: { gloss?: number; n?: number; ridge?: number } = {}) {
  const k = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)))
  const n = o.n ?? 60
  for (let i = 0; i <= n; i++) {
    const t = i / n, p = k.getPointAt(t)
    const r = (r0 + (r1 - r0) * t) * (1 + (o.ridge ?? 0) * Math.sin(i * 1.25))
    c.ball(r, typeof color === 'string' ? color : color(t), [p.x, p.y, p.z], { wob: 0, gloss: o.gloss })
  }
}
export const bow = (c: Clay, p: V3, s: number, col: string, r = 0) => c.at({ p, s, r: [0, 0, r] }, (d) => {
  for (const x of [-1, 1]) d.ball(1, col, [x * 0.34, 0, 0], { s: [0.34, 0.24, 0.14], r: [0, 0, x * 0.25] })
  d.ball(0.14, shade(col, -0.12), [0, 0, 0.06])
})
export const flower = (c: Clay, p: V3, s: number, col: string) => c.at({ p, s }, (d) => {
  for (let i = 0; i < 5; i++) d.ball(1, col, [Math.cos(i * 1.257) * 0.24, Math.sin(i * 1.257) * 0.24, 0], { s: [0.2, 0.2, 0.1] })
  d.ball(0.14, GOLD, [0, 0, 0.07])
})
/** 立著的小魚，頭朝 +x */
export const fish = (c: Clay, p: V3, s: number, col: string, r = 0) => c.at({ p, s, r: [0, 0, r] }, (d) => {
  d.ball(1, col, [0, 0, 0], { s: [0.62, 0.36, 0.26], gloss: 0.3 })
  for (const y of [-1, 1]) d.ball(1, shade(col, -0.1), [-0.72, y * 0.17, 0], { s: [0.28, 0.13, 0.09], r: [0, 0, -y * 0.6] })
  d.ball(0.055, '#3a2420', [0.36, 0.08, 0.22], { gloss: 0.8, wob: 0 })
  d.ball(1, shade(col, 0.35), [-0.05, -0.1, 0.18], { s: [0.4, 0.16, 0.12] })
})
/** 魚尾鰭：從 p 往 r 方向張開 */
export const fluke = (c: Clay, p: V3, s: number, col: string, r: number) => c.at({ p, s, r: [0, 0, r] }, (d) => {
  for (const y of [-1, 1]) {
    d.ball(1, col, [0.42, y * 0.3, 0], { s: [0.62, 0.27, 0.13], r: [0, 0, y * 0.62] })
    for (const k of [0, 1]) d.tube([[0.2, y * (0.1 + k * 0.05), 0.12], [0.5, y * (0.3 + k * 0.12), 0.14], [0.8, y * (0.5 + k * 0.14), 0.08]], 0.022, shade(col, 0.4))
  }
})
export const claw = (c: Clay, p: V3, s: number, col: string, r: number) => c.at({ p, s, r: [0, 0, r] }, (d) => {
  // 兩瓣鉗子，開口朝 +y
  d.ball(1, col, [0, -0.1, 0], { s: [0.5, 0.48, 0.32], gloss: 0.25 })
  taper(d, [[-0.3, 0.05, 0], [-0.52, 0.45, 0], [-0.32, 0.86, 0], [-0.06, 1.02, 0]], 0.27, 0.07, col, { gloss: 0.25, n: 26 })
  taper(d, [[0.3, 0.05, 0], [0.46, 0.38, 0], [0.36, 0.68, 0], [0.2, 0.82, 0]], 0.21, 0.06, col, { gloss: 0.25, n: 26 })
})

export const ZODIAC_CATS: Record<ZodiacId, (c: Clay, P: Pts) => void> = {
  // 低頭往前衝的貓：尾巴尖 → 背 → 額頭 → 羊角
  ari(c, P) {
    const on = cat(c, { color1: '#f8e9d6', color2: '#f8e9d6' }, [0.35, -0.85, 0], 6.3, 0.62, { tilt: -0.24 })
    taper(c, [[-1.6, 0.1, -1.6], [-2.6, 0.6, -1.4], [-3.45, 1.5, -1], at3(P[0], -0.8)], 0.5, 0.36, '#f3dcc2')
    // 頭頂捲捲的羊毛
    for (const [x, y, z, r] of [[0, 0.36, 0.16, 0.12], [-0.11, 0.345, 0.12, 0.1], [0.11, 0.345, 0.12, 0.1], [-0.05, 0.32, 0.27, 0.09], [0.06, 0.32, 0.27, 0.09], [0, 0.35, 0.02, 0.11]]) on.ball(r, '#fffaf0', [x, y, z], { wob: 0.004 })
    // 靠我們這邊的角：從額頭的婁宿三繞到角尖
    taper(c, [[1.45, 0.75, 2.4], at3(P[1], 3), [2.95, 0.05, 3], at3(P[2], 2.9), at3(P[3], 2.9), [3.1, -2.85, 3.1], [2.55, -2.35, 3.3], [2.85, -1.85, 3.4]], 0.52, 0.16, (t) => (Math.floor(t * 22) % 2 ? '#d99a5b' : '#e8b071'), { ridge: 0.07, n: 90 })
    taper(c, [[0.35, 1.5, 1.4], [-0.6, 2.2, 1.4], [-1.45, 1.7, 1.5], [-1.4, 0.75, 1.9], [-0.75, 0.55, 2.2], [-0.6, 1.05, 2.3]], 0.48, 0.15, (t) => (Math.floor(t * 20) % 2 ? '#d99a5b' : '#e8b071'), { ridge: 0.07, n: 80 })
  },
  // 臉上的 V 字往左上長出兩支長角
  tau(c, P) {
    const on = cat(c, { pattern: 'calico', color1: '#8a5a44', color2: '#8a5a44' }, [1.75, -1.05, 0], 6.7, -0.5)
    for (const [a, b, m] of [[P[1], P[0], [-2.2, 0.55]], [P[5], P[6], [-1.7, 1.75]]] as [P2, P2, P2][])
      taper(c, [[a[0] + 0.3, a[1] - 0.1, 2.6], at3(a, 2.8), at3(m, 2.6), at3(b, 2.2)], 0.4, 0.13, (t) => (t > 0.72 ? '#a8765a' : '#ffe9c4'), { gloss: 0.3, n: 70 })
    on.at({ p: [0, -0.16, 0.44], r: [0.5, 0, 0] }, (d) => { d.ball(0.075, GOLD, [0, 0, 0], { gloss: 0.8 }); d.box(0.09, 0.014, 0.03, '#8a5a24', [0, -0.03, 0.065], { rad: 0.006 }) })
    flower(c, at3(P[11], 3.4), 1.1, '#fff3c8')
    taper(c, [[3.6, -0.7, -1.2], [4.25, -0.1, -1], [4.3, 0.8, -0.8]], 0.3, 0.26, '#8a5a44', { n: 30 })
    c.ball(0.42, '#6d4535', [4.25, 1.05, -0.8], { wob: 0.05 })
  },
  // 兩隻貓的頭是北河二、北河三，尾巴各自沿著星星伸出去
  gem(c, P) {
    taper(c, [[-0.4, 2.3, -2.5], at3(P[2], -2), [2.2, 0.35, -1.8], at3(P[1], -1.6), at3(P[0], -1.6)], 0.46, 0.34, (t) => (Math.floor(t * 9) % 2 ? '#8fb0e8' : '#b5cdf6'))
    const a = cat(c, { color1: '#b5cdf6', color2: '#b5cdf6' }, [-1.55, 2.55, -2.4], 4.3, -0.38, { tilt: -0.2 })
    taper(c, [[-1.4, -0.3, 0], at3(P[8], 0.3), [1, -1.3, 0.4], at3(P[9], 0.5), at3(P[10], 0.6)], 0.46, 0.34, (t) => (Math.floor(t * 9) % 2 ? '#f0a7bd' : '#fbcbd8'))
    const b = cat(c, { color1: '#fbcbd8', color2: '#fbcbd8' }, [-2.35, 0.1, 1], 4.5, -0.32, { tilt: -0.14 })
    for (const [d, col] of [[a, '#5f86d8'], [b, '#e2708f']] as [Clay, string][]) {
      d.star(0.1, 0.05, GOLD, [0.13, 0.375, 0.16], { up: true, r: [-0.5, 0, -0.2], gloss: 0.5 })
      d.tube(Array.from({ length: 13 }, (_, i): V3 => { const t = (i / 12 - 0.5) * 2.3; return [Math.sin(t) * 0.36, -0.15 + 0.05 * Math.abs(Math.sin(t)), Math.cos(t) * 0.455] }), 0.026, col)
      bow(d, [0, -0.15, 0.475], 0.24, col)
    }
    // 緞帶垂到腳邊那顆星
    c.tube([[-2.8, -0.75, 3.4], [-2.2, -1.25, 3.5], [-1.8, -1.6, 3.4], at3(P[11], 3.3)], 0.1, '#e2708f')
    c.star(0.36, 0.2, GOLD, at3(P[11], 3.4), { up: true, gloss: 0.5 })
  },
  // 頭上的兩支鉗子沿著星線舉起來
  cnc(c, P) {
    const col = '#f0806a'
    for (const [q, r, s, x] of [[P[4], 0.6, 1.25, 0.1], [P[0], -0.42, 1.1, 1.2]] as [P2, number, number, number][]) {
      taper(c, [[x, 0.1, 0.6], [(q[0] + P[1][0]) / 2, (q[1] + P[1][1]) / 2, 0.8], [q[0], q[1] - 0.45, 0.9]], 0.36, 0.3, (t) => (Math.floor(t * 5) % 2 ? shade(col, -0.08) : col), { ridge: 0.05, n: 34 })
      claw(c, [q[0], q[1] - 0.25, 1], s, col, r)
    }
    for (const x of [-1, 1]) for (const k of [0, 1, 2]) taper(c, [[0.6 + x * 1.9, -1.5 - k * 0.45, -0.4], [0.6 + x * (3 - k * 0.1), -1.15 - k * 0.6, -0.4], [0.6 + x * (3.35 - k * 0.25), -2.1 - k * 0.6, -0.3]], 0.24, 0.1, col, { n: 24 })
    const on = cat(c, { color1: '#fbe3cf', color2: '#fbe3cf' }, [0.62, -1.85, 0], 5.9, 0, { pitch: 0.16 })
    // 螃蟹殼帽
    on.at({ p: [0, 0.255, 0.02], r: [0.12, 0, 0] }, (d) => {
      d.ball(1, col, [0, 0, 0], { s: [0.34, 0.17, 0.34], gloss: 0.25 })
      for (const [x, z] of [[0, 0.24], [-0.16, 0.18], [0.16, 0.18]]) d.ball(0.032, '#ffd9c4', [x, 0.115 - Math.abs(x) * 0.1, z], { s: [1, 0.6, 1] })
    })
    c.ball(0.3, '#fffaf0', at3(P[3], 2.4), { s: [1.3, 0.8, 0.8], gloss: 0.6 })
  },
  // 鬃毛的外緣就是「鐮刀」，尾巴尖是五帝座一
  leo(c, P) {
    const fur = '#f6c56f', mane = '#d9793f'
    taper(c, [[-0.8, 0.2, -1.8], [-2.2, 0.95, -1.5], [-3.4, 0.6, -1], at3(P[4], -0.6)], 0.36, 0.26, fur, { n: 40 })
    for (let i = 0; i < 6; i++) c.ball(0.3, i % 2 ? mane : shade(mane, 0.12), [P[4][0] + Math.cos(i * 1.05) * 0.22, P[4][1] - 0.1 + Math.sin(i * 1.05) * 0.26, -0.5], { wob: 0.02 })
    const on = cat(c, { color1: fur, color2: fur }, [1.2, 0.3, 0], 6.1, 0.62)
    // 兩圈鬃毛
    for (const [n, R, r, z, k] of [[20, 0.46, 0.085, -0.12, 0], [20, 0.445, 0.075, 0.0, 0.16]]) for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + k
      on.ball(1, i % 2 ? shade(mane, k) : shade(mane, 0.1 + k), [Math.cos(a) * R * 1.08, 0.03 + Math.sin(a) * R, z], { s: [r * 1.35, r * 0.95, r], r: [0, 0, a], wob: 0.006 })
    }
  },
  // 翅膀尖是東次將，手邊的麥穗是角宿一
  vir(c, P) {
    taper(c, [[0.6, -0.6, -1], at3(P[4], -0.8), at3(P[10], -0.6), at3(P[11], -0.5), at3(P[12], -0.4)], 0.5, 0.36, '#fdf3ea')
    // 翅膀（後面那片只露一點）
    for (const [z, dx, k] of [[-2.4, 0.9, 0.85], [2.1, 0, 1]]) for (let i = 0; i < 7; i++) {
      const a = 1.62 + i * 0.2, L = (3.1 - i * 0.27) * k
      const o: V3 = [1.05 + dx, -0.35, z - i * 0.06]
      c.ball(1, i % 2 ? '#e4dcfa' : '#f6f1ff', [o[0] + Math.cos(a) * L * 0.55, o[1] + Math.sin(a) * L * 0.55, o[2]], { s: [L * 0.52, 0.34, 0.16], r: [0, 0, a] })
    }
    const on = cat(c, { color1: '#fffaf2', color2: '#fffaf2' }, [2, -0.55, 0], 5.6, 0.45)
    for (let i = 0; i < 11; i++) { const a = (i / 11) * Math.PI * 2; flower(on, [Math.cos(a) * 0.16, 0.37 + Math.sin(a) * 0.01, 0.1 + Math.sin(a) * 0.15], 0.15, i % 2 ? '#f7a9bf' : '#fff3c8'); on.leaf([Math.cos(a + 0.28) * 0.16, 0.36, 0.1 + Math.sin(a + 0.28) * 0.15], -a, '#86bf7d', 0.2, 0.2, false) }
    c.at({ p: [1.45, -0.35, 2.3] }, (d) => d.ball(0.5, '#f6f1ff', [-0.35, 0.1, 0], { s: [1.1, 0.8, 0.5] }))
    // 麥穗
    c.tube([at3(P[7], 2.5), at3(P[6], 2.6), [-1.4, -1.4, 2.7], at3(P[5], 2.8), [0.6, -1.95, 2.9]], 0.075, '#d8ac4c')
    for (let i = 0; i < 8; i++) for (const s of [-1, 1]) c.ball(1, i % 2 ? '#f6cf6c' : '#eebc50', [-1.15 + i * 0.24, -1.47 - i * 0.075 + s * 0.17, 2.95], { s: [0.24, 0.12, 0.12], r: [0, 0, s * 0.55 - 0.25 + (s > 0 ? 0 : 0)], gloss: 0.3 })
    c.ball(1, '#f6cf6c', [0.86, -2.05, 2.95], { s: [0.26, 0.13, 0.12], r: [0, 0, -0.25], gloss: 0.3 })
    c.leaf(at3(P[6], 2.7), 0.4, '#a9c76e', 1.6, 0.7)
  },
  // 三角形是秤桿，兩條長長的星線是吊繩
  lib(c, P) {
    cat(c, { color1: '#cfc4ee', color2: '#cfc4ee' }, [-0.3, -0.45, -1.2], 4.9, -0.06)
    c.tube([at3(P[3], 2.2), at3(P[1], 2.2)], 0.15, GOLD, { gloss: 0.7 })
    c.tube([at3(P[3], 2.1), at3(P[2], 2)], 0.09, GOLD, { gloss: 0.7 })
    c.tube([at3(P[1], 2.1), at3(P[2], 2)], 0.09, GOLD, { gloss: 0.7 })
    c.ring(0.32, 0.09, GOLD, [P[2][0], P[2][1] + 0.3, 2], { gloss: 0.7 })
    for (const q of [P[1], P[3]]) c.ball(0.26, '#ffdf8f', at3(q, 2.3), { gloss: 0.7 })
    const pan = (p: P2, top: P2, w: number, col: string) => {
      for (const x of [-1, 1]) c.tube([at3(top, 2.2), [p[0] + x * w * 0.92, p[1] + 0.12, 2.4]], 0.045, '#ffe3a1', { gloss: 0.5 })
      c.at({ p: [p[0], p[1] - 0.42, 2.6] }, (d) => d.lathe([[0, 0], [w * 0.45, 0.03], [w * 0.85, 0.25], [w, 0.52], [w * 0.95, 0.56], [w * 0.8, 0.36], [0, 0.2]], col, [0, 0, 0], { gloss: 0.6, s: [1, 1, 0.6] }))
    }
    pan(P[0], P[1], 1.25, GOLD)
    pan(P[5], P[3], 1.25, GOLD)
    fish(c, [P[0][0], P[0][1] + 0.38, 2.7], 1.25, '#f6a08a', 0.1)
    cat(c, { color1: '#fff3e0', color2: '#fff3e0' }, [P[5][0], P[5][1] + 0.68, 2.6], 2, 0.15)
  },
  // 鉗子在右上，尾巴一節一節捲到左下
  sco(c, P) {
    const col = '#a678d6'
    const path = [[0.6, 1.0, 0] as V3, ...P.slice(5, 14).map((q) => at3(q, 0))]
    const k = new THREE.CatmullRomCurve3(path.map((p) => new THREE.Vector3(...p)), false, 'centripetal')
    const n = 17
    for (let i = 0; i < n; i++) { const t = i / (n - 1), p = k.getPointAt(t), r = 0.66 - 0.32 * t; c.ball(r, i % 2 ? shade(col, 0.16) : col, [p.x, p.y, p.z - 0.4], { s: [1, 1, 0.9], gloss: 0.25 }) }
    // 毒針（圓圓的，不刺人）
    taper(c, [at3(P[13], 0), [P[13][0] + 0.55, P[13][1] + 0.35, 0.2], [P[13][0] + 1.0, P[13][1] + 0.1, 0.3], [P[13][0] + 1.1, P[13][1] - 0.3, 0.3]], 0.44, 0.08, '#f2849c', { gloss: 0.4, n: 34 })
    taper(c, [[2.1, 1.7, -0.6], at3(P[1], -0.5), at3(P[2], -0.4)], 0.3, 0.26, col, { n: 30, ridge: 0.06 })
    claw(c, [P[2][0], P[2][1] - 0.15, 0], 0.95, col, 0.25)
    const on = cat(c, { color1: '#e3d0f6', color2: '#e3d0f6' }, [1.45, 1.0, 0.4], 4.7, 0.2)
    taper(c, [[2.5, 0.2, 0.2], [3.35, 0.45, 0.4], at3(P[0], 0.4)], 0.28, 0.26, col, { n: 24, ridge: 0.06 })
    claw(c, [P[0][0], P[0][1] - 0.15, 0.5], 0.8, col, -0.35)
    c.ball(0.27, '#f2546e', at3(P[4], 2.3), { gloss: 0.9 })
    on.at({ p: [0, 0.29, 0.0], r: [0.1, 0, 0] }, (d) => d.ball(1, col, [0, 0, 0], { s: [0.27, 0.12, 0.27], gloss: 0.25 }))
  },
  // 弓的弧線是「弼宿」那幾顆星，箭頭朝右
  sgr(c, P) {
    const on = cat(c, { pattern: 'tabby', color1: '#e9a565', color2: '#c67a3f' }, [-1.05, -1.15, 0], 6.9, 0.55)
    taper(c, [[-3.2, -0.6, -1.6], [-4.1, 0.2, -1.4], [-4.2, 1.4, -1.2]], 0.42, 0.34, (t) => (Math.floor(t * 6) % 2 ? '#c67a3f' : '#e9a565'), { n: 40 })
    // 髮帶上插一根羽毛：羽毛尖是最上面那顆星
    on.at({ p: [0, 0.34, 0.03], r: [-0.05, 0, 0.05] }, (d) => { d.tube(Array.from({ length: 15 }, (_, i): V3 => { const t = (i / 14 - 0.5) * 3.3; return [Math.sin(t) * 0.39, -0.12 - 0.05 * Math.cos(t), Math.cos(t) * 0.39 - 0.02] }), 0.032, '#4fa58c') })
    c.tube([[-0.25, 1.1, 1.6], at3(P[19], 0.6), at3(P[20], 0.6), at3(P[22], 0.6)], 0.07, '#fffaf0')
    for (let i = 0; i < 6; i++) for (const s of [-1, 1]) c.ball(1, i % 2 ? '#f6a3a3' : '#f9bcb4', [-0.62 - i * 0.11 + s * 0.2, 2.45 + i * 0.24, 0.5], { s: [0.32, 0.13, 0.08], r: [0, 0, s > 0 ? 0.75 : 2.6] })
    // 弓、弦、箭
    const arc = [4, 3, 2, 1, 0].map((i) => at3(P[i], 3.6))
    taper(c, [[P[4][0] + 0.35, P[4][1] + 0.3, 3.6], ...arc, [P[0][0] + 0.35, P[0][1] - 0.3, 3.6]], 0.17, 0.17, '#b9703f', { n: 90, gloss: 0.3 })
    c.ball(0.27, GOLD, at3(P[2], 3.6), { s: [1, 1.7, 1], gloss: 0.6 })
    const nock: V3 = [0.35, 0.25, 3.5]
    c.tube([at3(P[4], 3.5), nock], 0.03, '#fffaf0')
    c.tube([at3(P[0], -1), [nock[0], nock[1], -1]], 0.03, '#fffaf0') // 從身體後面拉過來，不擋臉
    c.tube([[-0.1, 0.3, 3.5], [2.75, -0.13, 3.6]], 0.07, '#ffe3b0')
    c.star(0.36, 0.2, GOLD, at3(P[16], 3.6), { up: true, gloss: 0.7, n: 3, inner: 0.7, r: [0, 0, -1.72] })
    for (const s of [-1, 1]) for (const k of [0, 1]) c.ball(1, '#f6a3a3', [0.02 + k * 0.24, 0.29 + s * 0.13, 3.5], { s: [0.2, 0.09, 0.05], r: [0, 0, s * 0.7 + Math.PI] })
  },
  // 上半身是有角的貓，下半身是魚
  cap(c, P) {
    const col = '#7cc6bd'
    const body: V3[] = [[0.9, -0.75, -0.6], [-0.4, -0.55, -0.6], [-1.7, -0.05, -0.6], [-2.7, 0.55, -0.5], [-3.3, 0.9, -0.5]]
    taper(c, body, 1.75, 0.36, (t) => shade(col, t * 0.12), { n: 50, gloss: 0.3 })
    const k = new THREE.CatmullRomCurve3(body.map((p) => new THREE.Vector3(...p)))
    // 魚鱗
    for (let i = 0; i < 8; i++) { const t = 0.3 + i * 0.085, p = k.getPointAt(t), R = 1.75 - 1.39 * t, g = k.getTangentAt(t); for (let j = -2; j <= 2; j++) { const a = j * 0.5 + (i % 2) * 0.25; c.ball(1, (i + j) % 2 ? shade(col, 0.28) : shade(col, -0.06), [p.x - g.y * Math.sin(a) * R, p.y + g.x * Math.sin(a) * R, p.z + Math.cos(a) * R * 0.97], { s: [0.24 * (1.1 - t * 0.5), 0.24 * (1.1 - t * 0.5), 0.07], gloss: 0.4, r: [-Math.sin(a) * 0.9, 0, 0] }) } }
    fluke(c, [-3.2, 0.85, -0.4], 1.35, '#5fb0b4', 2.65)
    c.at({ p: [-0.6, 1.0, -0.8] }, (d) => { for (let i = 0; i < 4; i++) d.ball(1, '#5fb0b4', [-i * 0.34, -i * 0.03, 0], { s: [0.5 - i * 0.07, 0.2, 0.12], r: [0, 0, 1.9 + i * 0.1] }) })
    const on = cat(c, { color1: '#e8e2da', color2: '#e8e2da' }, [1.85, -0.6, 0.3], 5.6, 0.5)
    const horn = (t: number) => (Math.floor(t * 14) % 2 ? '#a88466' : '#c9a688')
    taper(c, [[2.35, 0.95, 1.8], at3(P[1], 1.7), [3.75, 2.0, 1.6], at3(P[0], 1.5), [3.45, 2.85, 1.4]], 0.4, 0.13, horn, { ridge: 0.06, n: 60 })
    taper(c, [[1.1, 1.35, 1.2], [1.7, 2.3, 1.1], [1.75, 3.1, 1], [1.35, 3.5, 0.9]], 0.38, 0.13, horn, { ridge: 0.06, n: 60 })
    for (let i = 0; i < 3; i++) on.ball(1, '#fffaf0', [(i - 1) * 0.045, -0.12 - (i === 1 ? 0.04 : 0), 0.46], { s: [0.032, 0.06, 0.035] })
  },
  // 瓶口是「墳墓」那四顆星，水往左下流
  aqr(c, P) {
    taper(c, [[2.6, -1.5, -1.4], [3.5, -1.4, -1.3], [4, -0.6, -1.1], at3(P[0], -0.9)], 0.42, 0.36, '#9fb4d6', { n: 40 })
    const on = cat(c, { pattern: 'tuxedo', color1: '#9fb4d6', color2: '#f7f3ec' }, [1.35, -1.12, 0], 5.6, -0.42)
    // 水瓶
    c.at({ p: [0.4, 1.75, 1.2], r: [0, 0, 1.22], s: 1.15 }, (d) => {
      d.lathe([[0, -0.95], [0.4, -0.95], [0.75, -0.6], [0.82, -0.1], [0.55, 0.4], [0.33, 0.62], [0.34, 0.8], [0.5, 0.98], [0.42, 1], [0.25, 0.8], [0, 0.75]], '#f2b38c', [0, 0, 0], { gloss: 0.3 })
      d.ring(0.8, 0.06, '#fff1de', [0, -0.2, 0], { r: [Math.PI / 2, 0, 0] })
      for (const x of [-1, 1]) d.tube([[x * 0.36, 0.7, 0], [x * 0.85, 0.65, 0], [x * 0.9, 0.2, 0], [x * 0.7, 0.05, 0]], 0.085, '#e0946c')
      d.star(0.26, 0.12, GOLD, [0.0, -0.35, 0.78], { up: true, gloss: 0.6, r: [0, 0, -1.2] })
    })
    const w = ['#7fc4f2', '#a8dcfa', '#5fa9e6']
    const mouth: V3 = [-0.8, 1.65, 1.2]
    const ends: [P2, number, V3[]][] = [
      [P[14], 0, [[-4.0, -2.2, 1.2], [-4.45, -2.6, 1.2]]],
      [P[13], 1, [[-3.0, -2.6, 1.5], [-3.25, -3.3, 1.5]]],
      [P[9], 2, [[-2.1, -2.7, 1.3], [-1.75, -3.35, 1.3]]],
    ]
    for (const [q, i, curl] of ends) taper(c, [mouth, [P[7][0] + (i - 1) * 0.22, P[7][1] + 0.1, 1.3 + i * 0.1], [P[8][0] + (i - 1) * 0.3, P[8][1], 1.3 + i * 0.1], at3(q, 1.3), ...curl], 0.4, 0.1, w[i], { gloss: 0.8, n: 170 })
    for (const [x, y, r] of [[-3.7, 0.9, 0.17], [-3.2, 1.5, 0.11], [-1.1, -1.2, 0.14], [-0.75, -2.1, 0.1], [-4.3, -0.5, 0.12]]) c.ball(r, '#a8dcfa', [x, y, 1], { gloss: 0.9 })
    fish(c, [-3.3, 0.35, 2.2], 0.62, '#f9b46b', 2.4)
    bow(on, [0, -0.13, 0.47], 0.3, '#f2b38c')
  },
  // 兩隻魚尾貓，緞帶的結是外屏七
  psc(c, P) {
    const rib = P.slice(3, 15)
    c.tube([[P[3][0], P[3][1] + 0.4, 0], ...rib.slice(0, 4).map((q) => at3(q, 0.4))], 0.11, '#f7d27c', { gloss: 0.4 })
    c.tube([...rib.slice(3).map((q) => at3(q, 0.4)), [P[14][0] + 0.2, P[14][1] - 0.1, 0]], 0.11, '#f7d27c', { gloss: 0.4 })
    bow(c, at3(P[6], 0.8), 1.5, '#f7d27c', 0.7)
    const mer = (at: V3, s: number, yaw: number, col: string, fur: string, tail: V3[], r: number) => {
      taper(c, tail, 0.92 * s / 3.6, 0.26, (t) => shade(col, t * 0.15), { n: 40, gloss: 0.35 })
      const e = tail[tail.length - 1]
      fluke(c, e, s * 0.27, shade(col, -0.05), r)
      const on = cat(c, { color1: fur, color2: fur }, at, s, yaw)
      for (const x of [-1, 1]) on.at({ p: [x * 0.38, 0.0, 0.08], r: [0, x * 0.5, 0] }, (d) => { for (let i = 0; i < 3; i++) d.ball(1, shade(col, i * 0.14), [x * 0.07, 0.07 - i * 0.08, 0], { s: [0.13, 0.045, 0.03], r: [0, 0, x * (0.5 - i * 0.5)] }) })
      on.star(0.09, 0.05, '#ffd9a0', [0.12, 0.37, 0.17], { up: true, r: [-0.5, 0, -0.2], gloss: 0.4 })
    }
    mer([-1.62, 1.0, 0.8], 3.7, 0.15, '#f29bb0', '#fff0e4', [[-1.4, 1.6, -0.6], [-0.6, 2.7, -0.6], [0.5, 3.1, -0.5], [1.4, 2.8, -0.4]], -0.35)
    mer([2.42, -1.2, 0.8], 3.7, -0.15, '#7fb6ea', '#e6ecfa', [[2.7, -0.9, -0.6], [3.7, -0.4, -0.6], [3.95, 0.6, -0.5], [3.5, 1.4, -0.4]], 2.15)
    for (const [x, y, r] of [[2.0, 1.2, 0.16], [2.6, 3.4, 0.1], [-3.3, 0.9, 0.13], [0.6, 0.6, 0.12], [1, 1.3, 0.18]]) c.ball(r, '#cfe6ff', [x, y, 0], { gloss: 0.9 })
  },
}

/** 每張圖的夜空主色 */
const HUE: Record<ZodiacId, [string, string]> = {
  ari: ['#8a4a78', '#e58a7a'], tau: ['#3f6a78', '#7fbf9a'], gem: ['#5a55a8', '#e09ac0'], cnc: ['#2f6a94', '#74c4d0'],
  leo: ['#8a5560', '#f0a868'], vir: ['#5a6aa0', '#b9d09a'], lib: ['#6a549c', '#f0a8bc'], sco: ['#5a3a86', '#c26aa8'],
  sgr: ['#3f5a94', '#d88a78'], cap: ['#2f6470', '#8ab8a0'], aqr: ['#2f5fa0', '#7fc8ea'], psc: ['#4a5fa8', '#d79ad0'],
}

/** 夜空底圖：漸層、柔柔的星雲、小星星，再把貓貼上去並加一圈星光 */
export function nightSky(cat: HTMLCanvasElement, z: Zodiac, mini?: Zodiac['stars']) {
  const w = cat.width
  const out = document.createElement('canvas')
  out.width = out.height = w
  const c = out.getContext('2d')!
  const seed = new Clay()
  for (let i = 0; i < z.id.charCodeAt(0) + z.id.charCodeAt(1) * 3; i++) seed.rnd()
  const R = seed.rnd
  const g = c.createLinearGradient(0, 0, w * 0.35, w)
  g.addColorStop(0, '#171b46'); g.addColorStop(0.55, '#2b2c68'); g.addColorStop(1, '#433a80')
  c.fillStyle = g
  c.fillRect(0, 0, w, w)
  const puff = (x: number, y: number, r: number, col: string, a: number) => {
    const q = c.createRadialGradient(x, y, 0, x, y, r)
    const h = (k: number) => col + Math.round(a * k * 255).toString(16).padStart(2, '0')
    q.addColorStop(0, h(1)); q.addColorStop(0.45, h(0.5)); q.addColorStop(1, h(0))
    c.fillStyle = q
    c.fillRect(0, 0, w, w)
  }
  const [a, b] = HUE[z.id]
  c.globalCompositeOperation = 'screen'
  puff(w * 0.5, w * 0.52, w * 0.62, a, 0.75)
  // 斜斜一道銀河
  for (let i = 0; i < 46; i++) { const t = R() * 1.2 - 0.1; puff(w * t, w * (0.95 - t * 0.85 + (R() - 0.5) * 0.3), w * (0.05 + R() * 0.13), i % 3 ? a : b, 0.2) }
  c.globalCompositeOperation = 'source-over'
  for (let i = 0; i < 330; i++) {
    const r = R() ** 5 * 2.3 + 0.55
    c.globalAlpha = 0.25 + R() * 0.6
    c.fillStyle = ['#ffffff', '#ffe9c4', '#cfd8ff'][i % 3]
    c.beginPath(); c.arc(R() * w, R() * w, r, 0, 7); c.fill()
  }
  c.globalAlpha = 1
  if (mini) {
    // 星座畫在貓後面的夜空裡
    const k = w / 100
    c.save()
    c.shadowColor = '#fff0b8'; c.shadowBlur = 10; c.strokeStyle = '#ffeab0'; c.lineWidth = 3; c.lineJoin = c.lineCap = 'round'
    for (const p of z.paths) { c.beginPath(); p.forEach((i, n) => c[n ? 'lineTo' : 'moveTo'](mini[i][0] * k, mini[i][1] * k)); c.stroke() }
    c.fillStyle = '#fffdf2'
    mini.forEach(([x, y], i) => { c.beginPath(); c.arc(x * k, y * k, i === z.bright ? 10 : 5.5, 0, 7); c.fill() })
    c.restore()
  }
  // 貓咪外圈的星光
  c.save()
  c.shadowColor = b
  for (const [blur, al] of [[90, 0.55], [26, 0.75]]) { c.shadowBlur = blur; c.globalAlpha = al; c.drawImage(cat, 0, 0) }
  c.restore()
  c.filter = 'saturate(1.3) contrast(1.06)'
  c.drawImage(cat, 0, 0)
  c.filter = 'none'
  // 整隻蓋上一層淡淡的夜色，星線才跳得出來
  const veil = document.createElement('canvas')
  veil.width = veil.height = w
  const v = veil.getContext('2d')!
  v.drawImage(cat, 0, 0)
  v.globalCompositeOperation = 'source-in'
  const vg = v.createLinearGradient(0, 0, w * 0.4, w)
  vg.addColorStop(0, '#6f6cc0'); vg.addColorStop(1, '#3a357f')
  v.fillStyle = vg
  v.fillRect(0, 0, w, w)
  c.globalAlpha = 0.13
  c.drawImage(veil, 0, 0)
  c.globalAlpha = 1
  return out
}
