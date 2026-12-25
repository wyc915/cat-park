// 五種住宅外觀。第二種就是目前的「我的家」；地基大小都和它一樣（寬 5、深 4.4，門在正中間），換外觀不必動碰撞和進門位置
import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { BUILDINGS } from '../../data/buildings'
import { Building, Kit, arch, cyl, drawIcon, extrude, shade, slab, sphere, torus, tri, type V3 } from './Building'
import { glowMats } from './SceneLighting'

export type HomeLookId = 'shack' | 'cottage' | 'garden' | 'castle' | 'tower'
export const HOME_LOOKS: { id: HomeLookId; name: string; cost: number }[] = [
  { id: 'shack', name: '漏風小木屋', cost: 500 },
  { id: 'cottage', name: '溫馨小屋', cost: 3000 },
  { id: 'garden', name: '玫瑰花園洋樓', cost: 20000 },
  { id: 'castle', name: '貓耳城堡', cost: 60000 },
  { id: 'tower', name: '雲頂貓咪大樓', cost: 150000 },
]

const W = 5
const D = 4.4
const A = W / 2
const F = D / 2
const PI = Math.PI
const GOLD = '#f9b849'
const GREEN = '#a6cf4a'
const LEAF = '#7fb95c'
const ROSE = '#ff8fa6'
const CREAM = '#fff4e1'
const INK = '#5d4c45'

/** 共用的小工具：圓角方塊、圓球、圓桿、窗戶、盆栽 */
function tools() {
  const k = new Kit()
  const box = (x: number, y: number, z: number, w: number, h: number, d: number, c: string, r = 0.06, rot: V3 = [0, 0, 0]) =>
    k.c(new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w * 0.48, h * 0.48, d * 0.48)), c, [x, y, z], rot)
  const glass = (x: number, y: number, z: number, w: number, h: number, d: number, r = 0.04) =>
    k.add(new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w * 0.48, h * 0.48, d * 0.48)), glowMats.window, [x, y, z])
  const ball = (x: number, y: number, z: number, r: number, c: string, s: V3 = [1, 1, 1], rot: V3 = [0, 0, 0]) => k.c(sphere(r, 24, 16), c, [x, y, z], rot, s)
  const pole = (x: number, y: number, z: number, r: number, h: number, c: string, rb = r) => k.c(cyl(r, rb, h, 32), c, [x, y, z])
  const beam = (p: V3, q: V3, r: number, c: string) => {
    const a = new THREE.Vector3(...p)
    const b = new THREE.Vector3(...q)
    const e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize()))
    const m = a.clone().add(b).multiplyScalar(0.5)
    k.c(cyl(r, r, a.distanceTo(b), 12), c, [m.x, m.y, m.z], [e.x, e.y, e.z])
  }
  const on = (x: number, z: number, yaw: number, fn: () => void, y = 0) => k.group([x, y, z], [0, yaw, 0], 1, fn)
  /** 面向 +z 的窗（z = 0 是牆面），y 是窗中心 */
  const win = (x: number, y: number, w: number, h: number, trim: string, round = false, bars = 1) => {
    if (round) {
      k.c(arch(w, h, 0.1, 0.04), trim, [x, y - h / 2, -0.02])
      k.add(arch(w - 0.22, h - 0.22, 0.04, 0.012), glowMats.window, [x, y - h / 2 + 0.12, 0.1])
    } else {
      box(x, y, 0, w, h, 0.2, trim)
      glass(x, y, 0.09, w - 0.2, h - 0.2, 0.07)
    }
    box(x, y, 0.15, 0.06, h - 0.12, 0.07, trim, 0.025)
    for (let i = 1; i <= bars; i++) box(x, y - h / 2 + (h * i) / (bars + 1), 0.15, w - 0.14, 0.06, 0.07, trim, 0.025)
    box(x, y - h / 2, 0.09, w + 0.16, 0.12, 0.3, trim)
  }
  /** 修剪成圓球的盆栽 */
  const topiary = (x: number, z: number, pot: string, s = 1, balls = 2) => {
    pole(x, 0.13 + 0.2 * s, z, 0.25 * s, 0.4 * s, pot, 0.19 * s)
    k.c(torus(0.25 * s, 0.045 * s), shade(pot, 1.06), [x, 0.13 + 0.4 * s, z], [PI / 2, 0, 0])
    pole(x, 0.13 + 0.7 * s, z, 0.04 * s, 0.7 * s, '#a9805a')
    for (let i = 0; i < balls; i++) ball(x, 0.13 + (0.86 + i * 0.5) * s, z, (0.34 - i * 0.09) * s, i % 2 ? shade(GREEN, 1.05) : GREEN)
  }
  const rose = (x: number, y: number, z: number, r: number, c: string) => {
    ball(x, y, z, r, c)
    ball(x, y + r * 0.35, z + r * 0.5, r * 0.55, shade(c, 0.9))
  }
  return { k, box, glass, ball, pole, beam, on, win, topiary, rose }
}

/** 四坡屋頂：圓角底板往上平滑收窄 */
function hip(w: number, d: number, h: number, inset: number) {
  const g = slab(w, d, h, 0.22)
  const p = g.attributes.position
  for (let i = 0; i < p.count; i++) {
    const q = Math.max(0, Math.min(1, p.getY(i) / h)) * inset * 2
    p.setX(i, p.getX(i) * (1 - q / w))
    p.setZ(i, p.getZ(i) * (1 - q / d))
  }
  g.computeVertexNormals()
  return g
}

/** 圓角三角形的貓耳朵（底邊中心在原點，面向 +z） */
function ear(k: Kit, w: number, h: number, depth: number, c: string, inner: string, pos: V3, rot: V3) {
  const shape = (q: number) => {
    const s = new THREE.Shape()
    const a = (w / 2) * q
    const t = h * q
    s.moveTo(-a, 0)
    s.lineTo(a, 0)
    s.quadraticCurveTo(a * 0.82, t * 0.62, a * 0.2, t * 0.95)
    s.quadraticCurveTo(0, t * 1.06, -a * 0.2, t * 0.95)
    s.quadraticCurveTo(-a * 0.82, t * 0.62, -a, 0)
    return s
  }
  const soft = (s: THREE.Shape, d: number, b: number) => new THREE.ExtrudeGeometry(s, { depth: d, bevelSize: b, bevelThickness: b, bevelSegments: 5, curveSegments: 14 })
  k.group(pos, rot, 1, () => {
    k.c(soft(shape(1), depth, 0.09), c, [0, 0, -depth / 2])
    k.c(soft(shape(0.6), 0.05, 0.04), inner, [0, h * 0.08, depth / 2 + 0.07])
  })
}

// ───────────────────────── 1. 漏風小木屋 ─────────────────────────
function shack() {
  const { k, box, glass, ball, pole, beam, on } = tools()
  const wood = ['#cba981', '#bd9a73', '#d6b893', '#b38f6a', '#c4a27c']
  const dark = '#8f6f52'
  const jig = (i: number) => Math.sin(i * 12.9898) * 0.5 // 固定的「隨手釘」歪斜感
  // 踩禿的泥土地、墊腳石、雜草
  k.c(slab(W + 1.32, D + 1.76, 0.14, 0.9), '#dcc6a0', [0, -0.045, 0.27])
  for (const [x, z, r] of [[-0.1, F + 0.62, 0.3], [0.42, F + 0.86, 0.2], [-0.62, F + 0.92, 0.17]]) k.c(cyl(r, r * 1.05, 0.08, 24), '#c9bfae', [x, 0.12, z], [0, 0, 0], [1.25, 1, 0.85])
  const tuft = (x: number, z: number, s = 1) => {
    for (const [dx, t, h] of [[-0.1, 0.4, 0.34], [0, 0.04, 0.48], [0.1, -0.36, 0.38], [0.03, -0.12, 0.3]]) ball(x + dx * s, 0.1 + (h * s) / 2, z + t * 0.12, 0.075 * s, dx ? '#a9bf62' : '#94ae52', [0.8, (h / 0.15) * 1, 0.8], [0, 0, t])
  }
  for (const [x, z, s] of [[-2.85, 2.2, 1], [-2.95, 0.6, 1.1], [2.95, -0.5, 1.2], [2.9, 1.4, 0.9], [-1.25, 2.95, 0.85], [2.75, 2.75, 1], [2.9, -1.8, 1]]) tuft(x, z, s)

  k.group([0, 0, 0], [0, 0, 0.022], 1, () => {
    const h = 2.75
    // 四面橫釘的舊木板
    box(0, 0.1 + h / 2, 0, W - 0.5, h, D - 0.5, dark, 0.1)
    const rows = 6
    for (let i = 0; i < rows; i++) {
      const y = 0.36 + (i * h) / rows
      const ph = h / rows - 0.045
      box(jig(i) * 0.1, y, F - 0.24, W - 0.24 + jig(i + 3) * 0.12, ph, 0.17, wood[i % 5], 0.05, [0, 0, jig(i + 1) * 0.018])
      box(0, y, -F + 0.24, W - 0.24, ph, 0.17, wood[(i + 2) % 5], 0.05)
      for (const t of [-1, 1]) box(t * (A - 0.24), y, jig(i + 5) * 0.08, 0.17, ph, D - 0.24, wood[(i + (t > 0 ? 3 : 1)) % 5], 0.05, [jig(i + 7) * 0.018, 0, 0])
    }
    for (const x of [-1, 1]) for (const z of [-1, 1]) box(x * (A - 0.2), 0.1 + h / 2, z * (F - 0.2), 0.3, h + 0.1, 0.3, '#a07d5b', 0.09, [0, 0, x * z * 0.015])
    // 左右側牆的三角山牆
    const top = h + 0.1
    const rise = 1.5
    const gable = extrude(tri([[-F + 0.12, 0], [F - 0.12, 0], [0, rise]]), W - 0.6, 0.03)
    k.c(gable, wood[1], [-A + 0.3, top, 0], [0, PI / 2, 0])
    for (const [i, y] of [0.32, 0.68, 1.02].entries()) box(A - 0.21, top + y, 0, 0.1, 0.045, (1 - y / rise) * D - 0.35, dark, 0.02, [jig(i) * 0.02, 0, 0])
    // 屋頂：長短不一的木板，破一個洞，用帆布、紅瓦、鐵皮東補西補
    const half = F + 0.42
    const th = Math.atan2(rise, F)
    const len = half / Math.cos(th)
    const ridge = top + rise + 0.14
    const roof = (side: 1 | -1) => k.group([0, ridge, 0], [side * th, side < 0 ? PI : 0, 0], 1, () => {
      const n = 8
      const pw = (W + 0.7) / n
      box(0, -0.1, len / 2 - 0.12, W + 0.3, 0.08, len - 0.3, '#7d614a', 0.03)
      for (let i = 0; i < n; i++) {
        const x = (i - (n - 1) / 2) * pw
        const l = len + 0.04 + jig(i + 2) * 0.3
        const c = shade(['#a98d74', '#9c8068', '#b59a80', '#a3876d'][i % 4], 1)
        if (side > 0 && i === 5) {
          // 破洞：中間斷掉，露出底下的橫樑
          box(x, 0, 0.42, pw - 0.03, 0.15, 0.86, c, 0.05, [0, 0.03, 0])
          box(x, 0, l - 0.42, pw - 0.03, 0.15, 0.8, c, 0.05, [0.03, -0.05, 0])
          box(x, -0.06, 1.33, pw, 0.09, 0.13, '#c9a67e', 0.03)
        } else box(x, 0, l / 2, pw - 0.035, 0.15, l, c, 0.055, [jig(i) * 0.02, 0, jig(i + 4) * 0.05])
      }
      if (side > 0) {
        box(-1.75, 0.13, 1.15, 1.25, 0.06, 1.1, '#7fb0cf', 0.03, [0, 0.14, 0])
        for (const [x, z] of [[-2.22, 0.7], [-1.25, 0.84], [-2.24, 1.5], [-1.28, 1.62]]) ball(x, 0.17, z, 0.05, CREAM, [1, 0.6, 1])
        for (let r = 0; r < 2; r++) for (let q = 0; q < 3; q++) box(0.12 + q * 0.38 + r * 0.16, 0.14 + 0.03 * (1 - r), 1.72 + r * 0.32, 0.35, 0.08, 0.4, ['#e58a72', '#d97a66', '#ec9a80'][(q + r) % 3], 0.05, [0.08, 0, 0])
        box(2.42, 0.14, 0.75, 0.8, 0.05, 0.95, '#b9c0c4', 0.02, [0, -0.1, 0])
        for (let q = -2; q <= 2; q++) box(2.42 + q * 0.15, 0.175, 0.75 - q * 0.015, 0.05, 0.05, 0.92, '#a5aeb4', 0.02, [0, -0.1, 0])
      }
    })
    roof(1)
    roof(-1)
    box(0, ridge + 0.05, 0, W + 0.66, 0.17, 0.42, '#8f755e', 0.08, [0, 0, -0.012])
    // 歪掉的鐵皮煙囪
    pole(-1.55, ridge + 0.02, -0.75, 0.17, 1.5, '#9aa3a8')
    k.c(torus(0.175, 0.035), '#818b91', [-1.55, ridge + 0.62, -0.75], [PI / 2, 0, 0])
    k.c(cyl(0.16, 0.16, 0.62, 28), '#a8b0b4', [-1.44, ridge + 1.0, -0.75], [0, 0, -0.38])
    k.c(new THREE.ConeGeometry(0.34, 0.24, 28), '#818b91', [-1.3, ridge + 1.42, -0.75], [0, 0, -0.38])

    on(0, F - 0.13, 0, () => {
      // 門：歪一點的直板門，下面有貓洞
      for (const t of [-1, 1]) box(t * 0.79, 1.32, 0.02, 0.2, 2.42, 0.24, '#9a7755', 0.07, [0, 0, t * 0.012])
      box(0, 2.56, 0.04, 1.98, 0.24, 0.3, '#9a7755', 0.08, [0, 0, -0.03])
      k.group([0, 1.3, 0.07], [0, 0, -0.03], 1, () => {
        for (let i = 0; i < 4; i++) box((i - 1.5) * 0.345, jig(i) * 0.05, 0, 0.325, 2.24, 0.12, ['#8fb0a8', '#86a69e', '#99b9b0', '#8aaba3'][i], 0.05)
        box(0, 0.72, 0.09, 1.32, 0.17, 0.07, '#789a92', 0.03)
        beam([-0.55, -0.12, 0.1], [0.55, 0.6, 0.1], 0.065, '#789a92')
        k.c(arch(0.62, 0.66, 0.05, 0.03), '#c9a67e', [0, -1.12, 0.06])
        k.c(arch(0.46, 0.54, 0.03, 0.01), '#54433a', [0, -1.12, 0.12])
        k.c(torus(0.085, 0.025), '#d9b07a', [0.48, 0.02, 0.12])
      })
      // 左窗：用木板叉起來封住
      box(-1.62, 1.55, 0.01, 0.98, 1.1, 0.14, '#9a7755')
      box(-1.62, 1.55, 0.06, 0.78, 0.9, 0.08, '#5f4d42', 0.03)
      box(-1.62, 1.55, 0.14, 1.36, 0.2, 0.08, wood[2], 0.04, [0, 0, 0.62])
      box(-1.62, 1.55, 0.2, 1.36, 0.2, 0.08, wood[0], 0.04, [0, 0, -0.55])
      for (const [x, y] of [[-2.08, 1.24], [-1.17, 1.87], [-2.1, 1.84], [-1.14, 1.26]]) ball(x, y, 0.24, 0.035, '#77706c')
      // 右窗：玻璃破了貼膠帶，剩一片窗板歪歪掛著
      box(1.6, 1.6, 0.01, 0.98, 1.1, 0.14, '#9a7755')
      glass(1.6, 1.6, 0.08, 0.78, 0.9, 0.06)
      box(1.6, 1.6, 0.12, 0.055, 0.9, 0.05, '#9a7755', 0.02)
      box(1.6, 1.6, 0.12, 0.78, 0.055, 0.05, '#9a7755', 0.02)
      for (const r of [0.75, -0.75]) box(1.79, 1.82, 0.14, 0.36, 0.075, 0.025, CREAM, 0.01, [0, 0, r])
      box(1.6, 1.02, 0.12, 1.14, 0.12, 0.26, '#8f6f52')
      // 牆上的貓掌補丁
      k.group([-1.62, 2.52, 0.0], [0, 0, 0.09], 1, () => {
        box(0, 0, 0, 0.62, 0.44, 0.05, '#f2b8a0', 0.04)
        k.group([0, 0.0, 0.03], [0, 0, 0], 0.62, () => drawIcon(k, 'home'))
      })
      // 門上掛著一盞小油燈
      box(1.02, 2.5, 0.24, 0.07, 0.07, 0.42, INK, 0.03)
      k.add(cyl(0.1, 0.12, 0.24, 20), glowMats.bulb, [1.02, 2.2, 0.4])
      for (const y of [2.06, 2.35]) k.c(cyl(0.14, 0.14, 0.05, 20), INK, [1.02, y, 0.4])
    })
    // 右側牆：一扇小窗，晾著破襪子
    on(A - 0.13, 0, PI / 2, () => {
      box(0.55, 1.65, 0.01, 1.0, 0.95, 0.14, '#9a7755')
      glass(0.55, 1.65, 0.08, 0.8, 0.75, 0.06)
      box(0.55, 1.65, 0.12, 0.055, 0.8, 0.05, '#9a7755', 0.02)
      box(-0.75, 1.3, 0.1, 0.85, 0.5, 0.07, wood[2], 0.04, [0, 0, 0.12])
      for (const [x, y] of [[-1.08, 1.1], [-0.42, 1.18], [-1.1, 1.42], [-0.44, 1.5]]) ball(x, y, 0.15, 0.035, '#77706c')
    })
  })
  // 門邊的雨水桶（接屋頂漏水）、破木箱、倒掉的柵欄
  pole(-2.35, 0.52, F + 0.5, 0.35, 0.82, '#b58a62', 0.31)
  for (const y of [0.28, 0.76]) k.c(torus(0.35, 0.03), '#8b8f92', [-2.35, y, F + 0.5], [PI / 2, 0, 0])
  k.c(cyl(0.31, 0.31, 0.03, 32), '#8cc6df', [-2.35, 0.925, F + 0.5])
  k.group([2.12, 0.36, F + 0.52], [0, 0.25, 0], 1, () => {
    for (const y of [-0.17, 0.03, 0.22]) box(0, y, 0.26, 0.76, 0.15, 0.06, wood[2], 0.03)
    for (const y of [-0.17, 0.03, 0.22]) box(0.36, y, 0, 0.06, 0.15, 0.5, wood[0], 0.03)
    box(0, 0, 0, 0.64, 0.42, 0.46, dark, 0.03)
    // 箱子裡冒出一株小花：再破也要種花
    ball(0, 0.34, 0.02, 0.2, LEAF, [1.2, 0.9, 1])
    ball(0.02, 0.56, 0.06, 0.11, '#ffd566')
    ball(0.02, 0.58, 0.15, 0.05, '#c98a4e')
  })
  for (const [i, t] of [0.05, -0.22, 0.12].entries()) box(1.2 + i * 0.3, 0.36, F + 1.0 - i * 0.04, 0.15, 0.62, 0.08, '#d9c4a4', 0.04, [0, 0, t])
  return k.build()
}

// ───────────────────────── 3. 玫瑰花園洋樓 ─────────────────────────
function garden() {
  const { k, box, glass, ball, pole, beam, on, win, topiary, rose } = tools()
  const wall = '#f3f0e6'
  const roof = '#4fa39c'
  const trim = '#ffffff'
  const door = '#f0866f'
  const h = 5.1
  k.c(slab(W + 1.32, D + 1.76, 0.17, 0.62), '#f0e2cf', [0, -0.045, 0.27])
  // 兩側草皮、中間石板小徑
  for (const t of [-1, 1]) k.c(slab(2.05, 0.98, 0.1, 0.24), '#b9dc78', [t * 1.98, 0.1, F + 0.55])
  // 主體往後縮一點，留出一樓門廊
  const front = F - 0.75
  const depth = D - 0.75
  const mid = -0.375
  box(0, h / 2 + 0.1, mid, W, h, depth, wall, 0.17)
  box(0, 0.3, mid, W + 0.12, 0.34, depth + 0.12, '#cfe3dc')
  // 橫條木壁板
  for (let y = 0.7; y < h; y += 0.36) box(0, y, mid, W + 0.03, 0.035, depth + 0.03, '#dcdace', 0.012)
  for (const x of [-1, 1]) for (const z of [mid - depth / 2 + 0.1, front - 0.1]) box(x * (A - 0.1), h / 2 + 0.1, z, 0.28, h, 0.28, trim, 0.08)
  box(0, 2.72, mid, W + 0.18, 0.2, depth + 0.18, trim, 0.07)
  box(0, h + 0.16, mid, W + 0.44, 0.26, depth + 0.44, trim, 0.1)
  // 門廊：地板、台階、圓柱
  k.c(slab(W + 0.1, 1.0, 0.3, 0.14), '#e9d3b4', [0, 0.08, F - 0.3])
  for (let i = 0; i < 2; i++) box(0, 0.18 + i * 0.1, F + 0.5 - i * 0.2, 1.9 - i * 0.14, 0.16, 0.5, trim, 0.05)
  for (const x of [-2.3, -1.02, 1.02, 2.3]) {
    pole(x, 1.55, F, 0.12, 2.3, trim, 0.14)
    box(x, 0.46, F, 0.38, 0.2, 0.38, trim, 0.06)
    box(x, 2.62, F, 0.38, 0.16, 0.38, trim, 0.05)
  }
  // 二樓陽台：地板、花瓶欄杆
  box(0, 2.8, F - 0.32, W + 0.3, 0.24, 1.14, trim, 0.09)
  box(0, 2.95, F - 0.32, W + 0.1, 0.06, 0.96, '#e9d3b4', 0.02)
  const rail = (x: number, z: number, l: number, yaw: number) => on(x, z, yaw, () => {
    box(0, 3.62, 0, l, 0.12, 0.17, trim, 0.055)
    box(0, 2.99, 0, l, 0.1, 0.15, trim, 0.04)
    const n = Math.round(l / 0.235)
    for (let i = 0; i <= n; i++) {
      const u = (i / n - 0.5) * (l - 0.18)
      pole(u, 3.3, 0, 0.038, 0.58, trim)
      ball(u, 3.22, 0, 0.068, trim, [1, 1.5, 1])
    }
  })
  rail(0, F + 0.12, W + 0.06, 0)
  for (const t of [-1, 1]) rail(t * (A + 0.02), F - 0.3, 0.86, PI / 2)
  for (const x of [-1, 1]) {
    box(x * (A + 0.02), 3.36, F + 0.12, 0.26, 0.86, 0.26, trim, 0.07)
    ball(x * (A + 0.02), 3.9, F + 0.12, 0.15, roof)
  }
  // 陽台欄杆垂下來的玫瑰花槽
  for (const x of [-1.35, 1.35]) {
    box(x, 3.36, F + 0.32, 1.7, 0.26, 0.26, '#e0a878', 0.08)
    for (let i = 0; i < 6; i++) {
      const u = x + (i - 2.5) * 0.28
      ball(u, 3.52, F + 0.34, 0.18, i % 2 ? LEAF : GREEN)
      ball(u, 3.2 - (i % 3) * 0.12, F + 0.46, 0.12, LEAF, [1, 1.5, 0.8])
      rose(u, 3.62 + (i % 2) * 0.05, F + 0.44, 0.105, [ROSE, '#fff1e6', '#ffb3c1'][i % 3])
    }
  }
  // 一樓：大門與落地窗
  on(0, front, 0, () => {
    k.c(arch(1.6, 2.24, 0.16, 0.05), trim, [0, 0.36, 0])
    k.c(arch(1.24, 2.02, 0.12, 0.03), door, [0, 0.38, 0.1])
    k.add(arch(0.78, 0.86, 0.04, 0.012), glowMats.window, [0, 1.36, 0.2])
    box(0, 1.8, 0.28, 0.05, 0.86, 0.04, door, 0.015)
    box(0, 1.72, 0.28, 0.78, 0.05, 0.04, door, 0.015)
    box(0, 0.86, 0.24, 0.8, 0.6, 0.05, shade(door, 1.08), 0.05)
    ball(0.45, 1.28, 0.3, 0.07, GOLD)
    for (const t of [-1, 1]) win(t * 1.66, 1.55, 1.16, 1.86, trim, false, 2)
    // 二樓：中間法式落地門，兩旁拱窗
    k.c(arch(1.5, 1.98, 0.14, 0.04), trim, [0, 2.98, 0])
    k.add(arch(1.22, 1.76, 0.05, 0.014), glowMats.window, [0, 3.04, 0.12])
    box(0, 3.86, 0.18, 0.09, 1.7, 0.07, trim, 0.03)
    for (const y of [3.55, 4.1]) box(0, y, 0.18, 1.2, 0.06, 0.06, trim, 0.02)
    for (const t of [-1, 1]) {
      win(t * 1.66, 4.08, 0.96, 1.4, trim, true)
      for (const u of [-1, 1]) box(t * 1.66 + u * 0.64, 4.0, 0.06, 0.26, 1.2, 0.09, roof, 0.05)
    }
  })
  for (const t of [-1, 1]) on(t * A, mid, (t * PI) / 2, () => {
    for (const u of [-0.88, 0.88]) {
      win(u, 1.6, 1.05, 1.5, trim)
      win(u, 4.05, 1.0, 1.35, trim, true)
    }
  })
  // 四坡屋頂：平滑斜面，加幾道細細的瓦片線
  const y0 = h + 0.28
  const rw = W + 0.7
  const rd = depth + 0.7
  const rh = 1.75
  const inset = 1.62
  k.c(hip(rw, rd, rh, inset), roof, [0, y0, mid])
  for (let i = 1; i < 6; i++) {
    const q = i / 6
    k.c(slab(rw - q * inset * 2 + 0.05, rd - q * inset * 2 + 0.05, 0.11, 0.2), shade(roof, 0.88), [0, y0 + q * rh - 0.05, mid])
  }
  box(0, y0 + rh + 0.02, mid, rw - inset * 2 + 0.2, 0.2, rd - inset * 2 + 0.2, trim, 0.09)
  for (const t of [-1, 1]) ball(t * 1.1, y0 + rh + 0.24, mid, 0.16, GOLD)
  // 屋頂正面的貓耳老虎窗
  on(0, front - 0.32, 0, () => {
    box(0, y0 + 0.72, 0, 1.36, 1.24, 1.0, wall, 0.12)
    k.c(cyl(0.4, 0.4, 0.12, 40), trim, [0, y0 + 0.72, 0.5], [PI / 2, 0, 0])
    k.add(cyl(0.3, 0.3, 0.06, 40), glowMats.window, [0, y0 + 0.72, 0.57], [PI / 2, 0, 0])
    box(0, y0 + 0.72, 0.62, 0.05, 0.6, 0.05, trim, 0.02)
    box(0, y0 + 0.72, 0.62, 0.6, 0.05, 0.05, trim, 0.02)
    for (const t of [-1, 1]) box(t * 0.42, y0 + 1.55, 0.02, 1.08, 0.2, 1.24, roof, 0.09, [0, 0, -t * 0.6])
    for (const t of [-1, 1]) box(t * 0.42, y0 + 1.53, 0.66, 1.06, 0.17, 0.12, trim, 0.05, [0, 0, -t * 0.6])
    ball(0, y0 + 1.98, 0.5, 0.13, ROSE)
  })
  // 右前角爬滿牆的玫瑰藤
  const vine: V3[] = [[2.52, 0.3, F + 0.16], [2.58, 1.1, F + 0.13], [2.44, 1.9, F + 0.16], [2.66, 2.6, F + 0.1]]
  for (let i = 0; i < vine.length - 1; i++) beam(vine[i], vine[i + 1], 0.05, '#8c6d4c')
  for (let i = 0; i < 13; i++) {
    const y = 0.42 + i * 0.185
    ball(2.44 + Math.sin(i * 2.1) * 0.15, y, F + 0.14 + Math.cos(i * 1.7) * 0.1, 0.2, i % 2 ? LEAF : GREEN)
    if (i % 2 === 0) rose(2.46 + Math.sin(i * 1.3) * 0.18, y + 0.06, F + 0.33, 0.12, [ROSE, '#ffb3c1', '#fff1e6'][(i / 2) % 3])
  }
  for (let i = 0; i < 9; i++) {
    const z = mid + Math.sin(i * 1.9) * 0.13
    const y = 0.5 + i * 0.36
    ball(A + 0.04, y, z, 0.23, i % 2 ? LEAF : GREEN, [0.55, 1.1, 0.95])
    if (i % 2) rose(A + 0.17, y + 0.05, z + 0.06, 0.1, i % 4 === 1 ? ROSE : '#ffb3c1')
  }
  // 門廊吊椅、花圃、白柵欄
  for (const x of [-1.9, -1.3]) beam([x, 2.7, F - 0.3], [x, 1.1, F - 0.3], 0.018, '#c8a878')
  box(-1.6, 1.0, F - 0.3, 0.86, 0.12, 0.42, '#e0a878', 0.05)
  box(-1.6, 1.28, F - 0.48, 0.86, 0.42, 0.1, '#e0a878', 0.05)
  box(-1.6, 1.1, F - 0.27, 0.72, 0.13, 0.34, ROSE, 0.06)
  for (const t of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const x = t * (1.35 + i * 0.44)
      ball(x, 0.32, F + 0.42, 0.24, i % 2 ? GREEN : LEAF)
      rose(x, 0.5, F + 0.52, 0.12, [ROSE, '#ffd566', '#ffffff', '#c9a4e8'][i])
    }
    box(t * 2.0, 0.48, F + 0.92, 1.9, 0.07, 0.05, trim, 0.02)
    for (let i = 0; i < 6; i++) box(t * (1.14 + i * 0.345), 0.42, F + 0.96, 0.13, 0.62, 0.07, trim, 0.05)
  }
  topiary(2.86, 0.2, '#e0956c', 0.9, 1)
  glass(0, 2.44, F - 0.3, 0.18, 0.24, 0.18, 0.08)
  return k.build()
}

// ───────────────────────── 4. 貓耳城堡 ─────────────────────────
function castle() {
  const { k, box, ball, pole, on, win, topiary, beam } = tools()
  const wall = '#f6ebf3'
  const stone = '#e3d3e6'
  const roof = '#8b6fc9'
  const trim = '#fff6e6'
  const h = 4.3
  k.c(slab(W + 1.32, D + 1.76, 0.17, 0.62), '#ead9ea', [0, -0.045, 0.27])
  box(0, h / 2 + 0.1, -0.15, W - 0.5, h, D - 0.5, wall, 0.17)
  box(0, 0.36, -0.15, W - 0.34, 0.5, D - 0.34, stone, 0.1)
  // 零星凸出的石磚
  for (const [x, y] of [[-1.05, 3.1], [1.02, 0.95], [1.1, 3.35], [-1.1, 0.98]]) box(x, y, F - 0.4, 0.42, 0.2, 0.06, stone, 0.05)
  for (const [z, y] of [[-1.5, 1.1], [0.35, 3.6], [-0.4, 2.45], [0.3, 1.0]]) box(A - 0.25, y, z, 0.06, 0.2, 0.42, stone, 0.05)
  // 城垛
  const battle = (y: number, w: number, d: number, z0: number, c = trim) => {
    box(0, y, z0, w + 0.24, 0.24, d + 0.24, c, 0.09)
    const row = (l: number, f: (u: number) => [number, number], yaw: number) => {
      const n = Math.round(l / 0.62)
      for (let i = 0; i <= n; i++) {
        const [x, z] = f((i / n - 0.5) * l)
        box(x, y + 0.3, z, 0.34, 0.42, 0.24, c, 0.07, [0, yaw, 0])
      }
    }
    for (const t of [-1, 1]) {
      row(w, (u) => [u, z0 + (t * d) / 2], 0)
      row(d, (u) => [(t * w) / 2, z0 + u], PI / 2)
    }
  }
  battle(h + 0.18, W - 0.5, D - 0.5, -0.15)
  // 圓塔：塔身、金腰帶、出挑、尖頂、小旗
  const turret = (x: number, z: number, r: number, y1: number, cone: number, flag: string) => {
    pole(x, 0.1 + y1 / 2, z, r, y1, wall, r * 1.04)
    pole(x, 0.34, z, r * 1.12, 0.5, stone, r * 1.18)
    for (const y of [y1 * 0.52]) k.c(torus(r * 1.01, 0.07), GOLD, [x, y, z], [PI / 2, 0, 0])
    pole(x, y1 - 0.12, z, r * 1.2, 0.36, trim, r * 1.02)
    pole(x, y1 + 0.18, z, r * 1.2, 0.3, trim)
    // 微微外翻的尖頂
    const pts = Array.from({ length: 17 }, (_, i) => {
      const q = i / 16
      return new THREE.Vector2(Math.max(0.001, r * 1.42 * Math.pow(1 - q, 1.22)), q * cone)
    })
    k.c(new THREE.LatheGeometry([new THREE.Vector2(0.001, -0.02), new THREE.Vector2(r * 1.36, -0.05), ...pts], 48), roof, [x, y1 + 0.34, z])
    for (const q of [0.2, 0.42]) k.c(torus(r * 1.42 * Math.pow(1 - q, 1.22) + 0.005, 0.035), shade(roof, 0.86), [x, y1 + 0.34 + q * cone, z], [PI / 2, 0, 0])
    const t = y1 + 0.34 + cone
    ball(x, t, z, 0.12, GOLD)
    pole(x, t + 0.38, z, 0.028, 0.75, GOLD)
    k.c(extrude(tri([[0, 0.2], [0.62, 0], [0, -0.2]]), 0.03, 0.02), flag, [x + 0.03, t + 0.56, z])
    // 三面細長拱窗
    for (const yaw of [0, PI / 2, -PI / 2]) for (const y of [y1 * 0.3, y1 * 0.75]) k.group([x + Math.sin(yaw) * (r - 0.02), y, z + Math.cos(yaw) * (r - 0.02)], [0, yaw, 0], 1, () => {
      k.c(arch(0.56, 1.1, 0.07, 0.04), trim, [0, -0.5, 0])
      k.add(arch(0.36, 0.88, 0.04, 0.012), glowMats.window, [0, -0.4, 0.09])
      box(0, 0, 0.14, 0.045, 0.84, 0.04, trim, 0.015)
      box(0, -0.54, 0.08, 0.68, 0.1, 0.2, trim, 0.04)
    })
  }
  turret(-2.02, 1.32, 0.92, 5.9, 2.5, ROSE)
  turret(2.02, 1.32, 0.92, 4.9, 2.2, ROSE)
  turret(1.75, -1.55, 0.72, 6.5, 2.0, GOLD)
  // 主堡：頂端是一張貓臉，兩隻大耳朵
  const ky = h + 0.2
  box(-0.1, ky + 1.35, -0.75, 2.75, 2.7, 2.1, wall, 0.2)
  box(-0.1, ky + 2.72, -0.75, 3.05, 0.26, 2.4, trim, 0.1)
  box(-0.1, ky + 2.98, -0.75, 2.82, 0.36, 2.18, roof, 0.14)
  for (const t of [-1, 1]) ear(k, 1.12, 1.15, 0.5, roof, '#f7b5c8', [-0.1 + t * 0.86, ky + 3.1, -0.45], [0, 0, -t * 0.16])
  on(-0.1, 0.31, 0, () => {
    // 圓花窗當貓鼻子，上面一對眼睛窗
    for (const t of [-1, 1]) {
      k.c(cyl(0.3, 0.3, 0.1, 36), GOLD, [t * 0.66, ky + 2.02, 0], [PI / 2, 0, 0], [0.82, 1, 1.12])
      k.add(cyl(0.22, 0.22, 0.08, 36), glowMats.window, [t * 0.66, ky + 2.02, 0.05], [PI / 2, 0, 0], [0.82, 1, 1.12])
      for (const q of [-0.14, 0.12]) box(t * 1.12, ky + 1.36 + q, 0.02, 0.42, 0.05, 0.05, '#c9b3d8', 0.02, [0, 0, t * q * 1.4])
    }
    ball(0, ky + 1.62, 0.02, 0.15, '#f08fa8', [1.25, 0.85, 0.6])
    for (const t of [-1, 1]) k.c(torus(0.15, 0.032, PI), '#a98bc0', [t * 0.15, ky + 1.42, 0.03], [0, 0, PI])
  })
  // 正面：雙開大門、階梯紅毯、玫瑰窗、旗幟
  const z = F - 0.4
  on(0, z, 0, () => {
    k.c(arch(1.9, 2.6, 0.24, 0.06), trim, [0, 0.38, 0])
    k.c(torus(0.86, 0.06, PI), GOLD, [0, 2.0, 0.3])
    k.c(arch(1.42, 2.28, 0.16, 0.03), '#a5688a', [0, 0.42, 0.12])
    box(0, 1.5, 0.32, 0.035, 2.1, 0.03, '#7c4867', 0.01)
    for (const t of [-1, 1]) {
      for (const y of [0.95, 1.85]) box(t * 0.36, y, 0.32, 0.52, 0.08, 0.04, GOLD, 0.02)
      k.c(torus(0.09, 0.028), GOLD, [t * 0.17, 1.36, 0.36])
    }
    k.c(cyl(0.6, 0.6, 0.14, 48), trim, [0, 3.72, 0.02], [PI / 2, 0, 0])
    k.c(torus(0.56, 0.055), GOLD, [0, 3.72, 0.1])
    k.add(cyl(0.48, 0.48, 0.08, 48), glowMats.window, [0, 3.72, 0.08], [PI / 2, 0, 0])
    k.group([0, 3.7, 0.12], [0, 0, 0], 1.25, () => drawIcon(k, 'home'))
  })
  for (let i = 0; i < 4; i++) {
    box(0, 0.17 + i * 0.08, F + 0.72 - i * 0.24, 2.0, 0.16, 0.42, trim, 0.05)
    box(0, 0.185 + i * 0.08, F + 0.73 - i * 0.24, 0.92, 0.16, 0.43, '#e5677f', 0.05)
  }
  on(A - 0.25, -0.35, PI / 2, () => {
    win(0.05, 1.75, 1.0, 1.7, trim, true, 2)
    win(0.05, 3.55, 0.8, 0.9, trim, true)
  })
  for (const t of [-1, 1]) {
    // 門口路燈柱與修剪樹
    pole(t * 1.24, 0.72, F + 0.8, 0.05, 1.2, GOLD, 0.07)
    k.add(sphere(0.17, 24, 16), glowMats.bulb, [t * 1.24, 1.45, F + 0.8])
    k.c(new THREE.ConeGeometry(0.21, 0.17, 28), GOLD, [t * 1.24, 1.66, F + 0.8])
    topiary(t * 2.6, F + 0.72, '#cdb0dc', 0.95, 3)
  }
  beam([-1.2, h + 0.7, F - 0.35], [1.2, h + 0.7, F - 0.35], 0.02, GOLD)
  for (let i = 0; i < 7; i++) k.c(extrude(tri([[-0.13, 0], [0.13, 0], [0, -0.28]]), 0.02, 0.01), [ROSE, GOLD, '#ffffff'][i % 3], [(i - 3) * 0.35, h + 0.7, F - 0.34])
  return k.build()
}

// ───────────────────────── 5. 雲頂貓咪大樓 ─────────────────────────
function tower() {
  const { k, box, glass, ball, pole, on, topiary, beam } = tools()
  const white = '#fffaf2'
  const peach = '#ffc9ae'
  const coral = '#f58f7e'
  const R = 1.0
  const cy = -0.05
  k.c(slab(W + 1.32, D + 1.76, 0.17, 0.62), '#e6e0ea', [0, -0.045, 0.27])
  const plate = (y: number, w: number, d: number, h: number, c: string, r = R, z = cy) => k.c(slab(w, d, h, r), c, [0, y, z])
  const pane = (y: number, w: number, d: number, h: number, r = R, z = cy) => k.add(slab(w, d, h, r), glowMats.window, [0, y, z])
  // 大廳：挑高玻璃、圓柱、金邊雨遮
  const lobby = 2.7
  plate(0.1, W - 0.05, D - 0.05, 0.3, '#cfc6d6')
  pane(0.3, W - 0.45, D - 0.45, lobby - 0.3, 0.85)
  for (let i = -2; i <= 2; i++) if (i) for (const s of [-1, 1]) box(i * 0.86, 1.55, cy + s * (F - 0.24), 0.08, 2.4, 0.08, white, 0.03)
  for (const s of [-1, 1]) for (const z of [-0.9, 0, 0.9]) box(s * (A - 0.24), 1.55, cy + z, 0.08, 2.4, 0.08, white, 0.03)
  for (const x of [-1, 1]) for (const z of [-1, 1]) pole(x * (A - 0.42), 1.55, cy + z * (F - 0.42), 0.2, 2.5, white)
  // 住戶樓層：白色圓角樓板、整圈玻璃、蜜桃色牆板、前方弧形陽台
  const fh = 1.42
  const floors = 6
  const deckAt = 4 // 第四層以上往後縮，多出一座空中花園
  const y0 = lobby + 0.1
  const size = (i: number) => (i < deckAt ? { w: W, d: D, z: cy } : { w: W - 0.8, d: D - 1.0, z: cy - 0.45 })
  for (let i = 0; i < floors; i++) {
    const { w, d, z } = size(i)
    const y = y0 + i * fh
    plate(y, w + 0.1, d + 0.1, 0.3, white, R, z)
    pane(y + 0.24, w - 0.3, d - 0.3, fh - 0.2, R - 0.12, z)
    for (const t of [-1, 1]) {
      // 兩側牆板與窗格
      box(t * (w / 2 - 0.1), y + 0.85, z - 0.2, 0.14, fh - 0.2, 0.72, peach, 0.05)
      for (const u of [-0.85, 0.5, 0.95]) box(t * (w / 2 - 0.13), y + 0.85, z + u, 0.08, fh - 0.2, 0.06, white, 0.02)
      box(t * 0.55, y + 0.85, z + d / 2 - 0.1, 0.5, fh - 0.15, 0.16, peach, 0.06)
      box(t * 1.22, y + 0.85, z + d / 2 - 0.13, 0.06, fh - 0.2, 0.08, white, 0.02)
    }
    box(0, y + 0.85, z + d / 2 - 0.13, 0.06, fh - 0.2, 0.08, white, 0.02)
    // 陽台左右交錯，欄板有顏色、種著植物
    if (i < deckAt) for (const t of i % 2 ? [1] : [-1]) {
      const bx = t * 1.36
      k.c(slab(2.0, 1.1, 0.16, 0.42), white, [bx, y + 0.16, z + d / 2 + 0.08])
      k.c(slab(2.04, 1.14, 0.46, 0.44), i % 2 ? coral : '#8fcfc0', [bx, y + 0.24, z + d / 2 + 0.08])
      k.c(slab(1.82, 0.92, 0.06, 0.34), '#efd9bd', [bx, y + 0.67, z + d / 2 + 0.08])
      k.c(slab(2.1, 1.2, 0.09, 0.46), white, [bx, y + 0.62, z + d / 2 + 0.08])
      for (let j = 0; j < 4; j++) {
        ball(bx + (j - 1.5) * 0.4, y + 0.8, z + d / 2 + 0.42, 0.18, j % 2 ? LEAF : GREEN)
        if (j % 2 === i % 2) ball(bx + (j - 1.5) * 0.4, y + 0.95, z + d / 2 + 0.5, 0.085, [ROSE, '#ffd566'][i % 2])
      }
    }
  }
  // 空中花園（第四層樓頂前緣）
  const dy = y0 + deckAt * fh
  plate(dy - 0.02, W + 0.14, D + 0.14, 0.3, white)
  plate(dy + 0.2, W - 0.12, D - 0.12, 0.12, '#b9dc78', 0.92)
  const dz = cy + F - 0.42
  for (let i = 0; i < 9; i++) {
    const x = (i - 4) * 0.5
    ball(x, dy + 0.46, dz + 0.14 - (Math.abs(i - 4) === 4 ? 0.3 : 0), 0.24, i % 2 ? LEAF : GREEN)
    if (i % 2 === 0) ball(x, dy + 0.66, dz + 0.24 - (Math.abs(i - 4) === 4 ? 0.3 : 0), 0.09, [ROSE, '#ffd566', '#ffffff'][(i / 2) % 3])
  }
  for (const [x, z, s] of [[-2.12, 1.15, 1], [2.14, 0.9, 1.1], [2.18, -0.9, 0.9]]) {
    pole(x, dy + 0.62, z, 0.06, 0.7, '#a9805a')
    ball(x, dy + 1.18 * s, z, 0.38 * s, LEAF)
    ball(x + 0.12, dy + 1.45 * s, z + 0.05, 0.26 * s, GREEN)
  }
  // 頂樓：泳池平台、玻璃閣樓、金色貓耳皇冠
  const { w: tw, d: td, z: tz } = size(floors)
  const ty = y0 + floors * fh
  plate(ty, tw + 0.2, td + 0.2, 0.36, white, R, tz)
  plate(ty + 0.3, tw - 0.1, td - 0.1, 0.12, '#efd9bd', 0.9, tz)
  k.c(slab(1.56, 1.6, 0.2, 0.32), white, [1.02, ty + 0.36, tz + 0.55])
  k.add(slab(1.28, 1.32, 0.12, 0.24), glowMats.pond, [1.02, ty + 0.47, tz + 0.55])
  k.c(torus(0.19, 0.075), ROSE, [1.2, ty + 0.63, tz + 0.75], [PI / 2, 0, 0])
  // 陽傘躺椅
  pole(-1.55, ty + 0.95, tz + 0.95, 0.03, 1.1, white)
  k.c(new THREE.SphereGeometry(0.56, 32, 10, 0, PI * 2, 0, PI * 0.36), coral, [-1.55, ty + 1.12, tz + 0.95])
  box(-1.1, ty + 0.58, tz + 1.0, 0.34, 0.1, 0.8, '#8fcfc0', 0.05)
  // 閣樓
  k.add(slab(2.5, 1.7, 1.2, 0.6), glowMats.window, [-0.45, ty + 0.4, tz - 0.55])
  k.c(slab(2.9, 2.1, 0.26, 0.75), white, [-0.45, ty + 1.55, tz - 0.55])
  k.c(slab(2.55, 1.76, 0.16, 0.62), coral, [-0.45, ty + 1.78, tz - 0.55])
  for (const x of [-1.2, -0.45, 0.3]) box(x, ty + 1.0, tz + 0.3, 0.07, 1.15, 0.07, white, 0.025)
  // 招牌：大耳朵 + 貓掌圓牌
  const sx = -0.45
  const sz = tz - 0.3
  for (const t of [-1, 1]) ear(k, 1.0, 1.2, 0.3, coral, '#ffd9cf', [sx + t * 0.82, ty + 1.9, sz - 0.5], [0, 0, -t * 0.2])
  k.c(cyl(0.66, 0.66, 0.26, 56), white, [sx, ty + 2.56, sz + 0.2], [PI / 2, 0, 0])
  k.c(torus(0.66, 0.09), GOLD, [sx, ty + 2.56, sz + 0.3])
  k.group([sx, ty + 2.53, sz + 0.34], [0, 0, 0], 1.6, () => drawIcon(k, 'home'))
  // 大門：金框玻璃雙開門、弧形雨遮、地毯、盆栽
  on(0, F - 0.22, 0, () => {
    box(0, 1.36, 0.06, 2.06, 2.36, 0.26, white, 0.1)
    k.c(arch(1.72, 2.2, 0.1, 0.03), GOLD, [0, 0.24, 0.16])
    k.add(arch(1.5, 2.06, 0.05, 0.012), glowMats.window, [0, 0.27, 0.27])
    box(0, 1.24, 0.35, 0.08, 1.95, 0.06, GOLD, 0.025)
    for (const t of [-1, 1]) box(t * 0.16, 1.2, 0.41, 0.06, 0.56, 0.06, white, 0.025)
  })
  k.c(slab(2.9, 1.5, 0.22, 0.5), coral, [0, 2.62, F + 0.32])
  k.c(slab(3.0, 1.6, 0.1, 0.54), GOLD, [0, 2.57, F + 0.32])
  for (const t of [-1, 1]) {
    pole(t * 1.18, 1.34, F + 0.84, 0.065, 2.5, GOLD)
    topiary(t * 1.72, F + 0.72, white, 0.95, 2)
    topiary(t * 2.55, F + 0.55, white, 0.78, 1)
    k.add(sphere(0.09, 16, 12), glowMats.bulb, [t * 0.6, 2.56, F + 0.7])
  }
  k.c(slab(1.4, 1.3, 0.05, 0.12), '#e5677f', [0, 0.12, F + 0.42])
  // 樓頂天線
  pole(1.5, ty + 1.15, tz - 0.95, 0.04, 1.6, white)
  ball(1.5, ty + 2.0, tz - 0.95, 0.1, coral)
  beam([1.24, ty + 1.6, tz - 0.95], [1.76, ty + 1.6, tz - 0.95], 0.025, white)
  glass(0, 0.5, -F - 0.02, 1.4, 0.5, 0.05)
  return k.build()
}

const BUILD: Record<Exclude<HomeLookId, 'cottage'>, () => THREE.Group> = { shack, garden, castle, tower }

export function HomeLook({ id }: { id: HomeLookId }) {
  if (id === 'cottage') return <Building x={0} z={0} s={BUILDINGS.find((b) => b.id === 'home')!.style} />
  return <Custom id={id} />
}
function Custom({ id }: { id: Exclude<HomeLookId, 'cottage'> }) {
  const obj = useMemo(() => BUILD[id](), [id])
  useEffect(() => () => obj.traverse((o) => { if ((o as THREE.Mesh).isMesh) (o as THREE.Mesh).geometry.dispose() }), [obj])
  return <primitive object={obj} />
}
