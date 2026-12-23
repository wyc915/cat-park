// 打工畫面的共用櫃檯：牆、窗、出餐檯、工作檯、六格盤、三個小盒子（只在開發時用來算圖）
// 座標都用示意圖的像素（1672 × 941），和冰淇淋打工的畫面同一套版面
import * as THREE from 'three'
import { Clay, clayTexture, shade, type P2, type V3 } from './kit'
import { accumulate, enc, env, gl, PASSES, setup } from './lab'

export const JW = 1672
export const JH = 941
/** 由上往下看的角度 */
export const TILT = (40 * Math.PI) / 180
const SIN = Math.sin(TILT)
const COS = Math.cos(TILT)
export const LOW = -0.4 // 前面矮一階的檯面
export const sx = (px: number) => (px - JW / 2) / 100
const wy = (py: number) => (JH / 2 - py) / 100
/** 高度 y 的平面上，畫面 py 對應的前後位置 */
export const sz = (py: number, y = LOW) => ((py - JH / 2) / 100 + y * COS) / SIN

export interface Look {
  wall: string; stripe: string; lip: string; band: string; bench: string
  tray: string; box: string; frame: string; sky: string; night?: boolean
}
type F = (c: Clay) => void
export interface Job {
  look: Look
  window?: F // 牆上原本窗戶的位置（面向鏡頭，原點在窗中央）
  sign: F // 牆上的招牌（原點在招牌中央）
  plant: F
  left: F // 左邊兩個小盒子
  right: F // 右邊的盒子
  tubs: F[] // 六格，由左到右、由上到下；原點在格子底部中央，可用 ±1.4 × ±0.7
  stand?: F // 中央底座；沒給就是圓盤
}

/** 大件容器用細一點的紋路，看起來才滑順 */
const soft = (m: THREE.Mesh) => { m.material = (m.material as THREE.Material).clone(); clayTexture(m.material, 0.009) }
const roundRect = (p: THREE.Path, x: number, y: number, w: number, h: number, r: number) => {
  p.moveTo(x + r, y); p.lineTo(x + w - r, y); p.absarc(x + w - r, y + r, r, -Math.PI / 2, 0, false)
  p.lineTo(x + w, y + h - r); p.absarc(x + w - r, y + h - r, r, 0, Math.PI / 2, false)
  p.lineTo(x + r, y + h); p.absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI, false)
  p.lineTo(x, y + r); p.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5, false)
}
export const WELL_W = 3
export const WELL_D = 1.56
export const WELL_H = 0.5
const TRAY = { w: 9.86, d: 3.78, z: sz(908) - 1.62 }
/** 六格盤：一整塊挖六個洞，洞裡是深一點的顏色 */
function sixTray(c: Clay, color: string, tubs: F[]) {
  c.at({ p: [0, LOW, TRAY.z] }, (d) => {
    const s = new THREE.Shape()
    roundRect(s, -TRAY.w / 2, -TRAY.d / 2, TRAY.w, TRAY.d, 0.42)
    const at: [number, number][] = []
    for (const r of [1, -1]) for (const k of [-1, 0, 1]) at.push([k * (WELL_W + 0.2), r * (WELL_D / 2 + 0.1)])
    for (const [x, y] of at) { const h = new THREE.Path(); roundRect(h, x - WELL_W / 2, y - WELL_D / 2, WELL_W, WELL_D, 0.28); s.holes.push(h) }
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.46, bevelSize: 0.07, bevelOffset: -0.07, bevelThickness: 0.07, bevelSegments: 5, curveSegments: 10 })
    g.rotateX(-Math.PI / 2); g.translate(0, 0.07, 0)
    soft(d.geo(g, color, { wob: 0, gloss: 0.1 }))
    soft(d.box(TRAY.w - 0.3, 0.1, TRAY.d - 0.3, shade(color, -0.12), [0, 0.05, 0], { rad: 0.04, wob: 0 }))
    at.forEach(([x, y], i) => d.at({ p: [x, 0.1, -y] }, tubs[i]))
  })
}
/** 開口的小盒子：原點在盒底中央，w、dp 是外圍，東西放在 0.12 以上、離邊 0.18 以內 */
export function bin(c: Clay, w: number, dp: number, h: number, color: string, inside: F) {
  const t = 0.17
  const s = new THREE.Shape()
  roundRect(s, -w / 2, -dp / 2, w, dp, 0.3)
  const p = new THREE.Path(); roundRect(p, -w / 2 + t, -dp / 2 + t, w - t * 2, dp - t * 2, 0.18); s.holes.push(p)
  const g = new THREE.ExtrudeGeometry(s, { depth: h - 0.12, bevelSize: 0.06, bevelOffset: -0.06, bevelThickness: 0.06, bevelSegments: 5, curveSegments: 10 })
  g.rotateX(-Math.PI / 2); g.translate(0, 0.06, 0)
  soft(c.geo(g, color, { wob: 0, gloss: 0.1 }))
  soft(c.box(w - 0.19, 0.12, dp - 0.19, shade(color, -0.12), [0, 0.06, 0], { rad: 0.05, wob: 0 }))
  c.at({ p: [0, 0.12, 0] }, inside)
}
/** 左邊兩個盒子、右邊一個大盒子的位置 */
export const twoBoxes = (color: string, a: F, b: F): F => (c) => {
  c.at({ p: [-6.24, LOW, 3.42] }, (d) => bin(d, 2.2, 1.34, 0.62, color, a))
  c.at({ p: [-6.36, LOW, 5.3] }, (d) => bin(d, 2.3, 1.44, 0.62, color, b))
}
export const bigBox = (color: string, f: F, h = 0.85): F => (c) => c.at({ p: [6.42, LOW, 4.75] }, (d) => bin(d, 2.66, 2.7, h, color, f))

const archPts = (w: number, h: number): P2[] => [[-w, -h], [w, -h], ...Array.from({ length: 25 }, (_, i): P2 => { const a = (i / 24) * Math.PI; return [Math.cos(a) * w, Math.sin(a) * w + h - w] })]
export function archWindow(c: Clay, look: Look, extra?: F) {
  soft(c.slab(archPts(1.48, 1.36), 0.24, look.frame, [0, 0, 0], { up: true, curve: false, bevel: 0.09, wob: 0 }))
  soft(c.slab(archPts(1.16, 1.04), 0.06, look.sky, [0, 0, 0.2], { up: true, curve: false, bevel: 0.02, wob: 0 }))
  extra?.(c)
  soft(c.box(0.2, 2.1, 0.14, look.frame, [0, 0, 0.28], { rad: 0.06, wob: 0 })); soft(c.box(2.3, 0.2, 0.14, look.frame, [0, 0.1, 0.28], { rad: 0.06, wob: 0 }))
}
export function succulent(c: Clay, pot: string, leaf = '#7cc07a') {
  c.lathe([[0, 0], [0.3, 0], [0.42, 0.12], [0.5, 0.42], [0.47, 0.66], [0.4, 0.66], [0.38, 0.56], [0, 0.56]], pot, [0, 0, 0], { gloss: 0.15 })
  for (const [n, r, y, s, t] of [[7, 0.26, 0.66, 0.2, 0.75], [5, 0.14, 0.82, 0.19, 0.4], [1, 0, 0.94, 0.17, 0]]) for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2 + n; c.ball(1, i % 2 ? leaf : shade(leaf, 0.1), [Math.cos(a) * r, y, Math.sin(a) * r], { s: [s * 0.62, s * 1.35, s * 0.62], r: [Math.sin(a) * t, 0, -Math.cos(a) * t] }) }
}

function build(job: Job) {
  const { look } = job
  const root = new THREE.Group()
  // 大片的牆與檯面：紋路細一點才不會像粗糙的水泥
  const flat = new Clay(new THREE.Group()); root.add(flat.root)
  const front = (f: F, target = root) => { const g = new THREE.Group(); g.rotation.x = -TILT; g.position.set(0, SIN * -0.35, COS * -0.35); const c = new Clay(g); f(c); target.add(g) }
  front((c) => {
    c.box(19, 7, 0.2, look.wall, [0, 3.9, -0.1], { rad: 0.02, wob: 0 })
    c.box(19, 1.4, 0.12, look.stripe, [0, wy(285) - 0.7, 0.03], { rad: 0.05, wob: 0 })
  }, flat.root as THREE.Group)
  flat.box(19, 1.5, 0.5, look.band, [0, 0.55, -0.27], { rad: 0.02, wob: 0 })
  flat.box(19, 0.4, 0.42, look.lip, [0, 1.42, -0.15], { rad: 0.07, wob: 0 })
  flat.box(19, 1, sz(640, 0), look.bench, [0, -0.5, sz(640, 0) / 2], { rad: 0.06, wob: 0 })
  flat.box(19, 0.4, 9, look.bench, [0, LOW - 0.2, 6.5], { rad: 0.02, wob: 0 })
  flat.root.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { m.material = (m.material as THREE.Material).clone(); clayTexture(m.material, 0.008) } })

  front((c) => {
    c.at({ p: [sx(335), wy(167), 0.02] }, job.window ?? ((d) => archWindow(d, look)))
    c.at({ p: [sx(1424), wy(130), 0.05] }, job.sign)
  })
  const c = new Clay(new THREE.Group()); root.add(c.root)
  c.at({ p: [sx(1548), 1.62, -0.02], s: 0.98 }, job.plant)
  c.at({ p: [sx(836), 0, sz(578, 0)] }, (d) => {
    if (job.stand) job.stand(d)
    else { soft(d.puck(0.76, 0.2, look.tray, [0, 0, 0], { rad: 0.08, gloss: 0.15, wob: 0 })); d.puck(0.6, 0.03, shade(look.tray, 0.12), [0, 0.19, 0], { rad: 0.012, wob: 0 }) }
  })
  sixTray(c, look.tray, job.tubs)
  job.left(c)
  job.right(c)
  return root
}

/** 整張打工畫面（沒有客人和介面） */
export function jobScene(job: Job) {
  setup()
  const scene = new THREE.Scene()
  scene.environment = env
  scene.environmentIntensity = 0.45
  scene.add(build(job))
  const cam = new THREE.OrthographicCamera(-JW / 200, JW / 200, JH / 200, -JH / 200, 0.1, 80)
  cam.position.set(0, SIN * 30, COS * 30)
  cam.lookAt(0, 0, 0)
  cam.updateMatrixWorld(true)
  const sun = new THREE.DirectionalLight('#fff', 1)
  sun.castShadow = true
  sun.shadow.mapSize.set(4096, 4096)
  Object.assign(sun.shadow.camera, { left: -11.5, right: 11.5, top: 10, bottom: -10, near: 0.5, far: 60 })
  sun.shadow.bias = -0.0006
  sun.shadow.normalBias = 0.012
  const mid = new THREE.Vector3(0, 0, 2)
  sun.target.position.copy(mid)
  scene.add(sun, sun.target)
  const rt = new THREE.WebGLRenderTarget(JW, JH, { type: THREE.FloatType })
  const sum = accumulate(scene, cam, sun, rt, JW, JH, mid, 3)
  gl.setRenderTarget(null)
  rt.dispose()
  const out = document.createElement('canvas')
  out.width = JW
  out.height = JH
  const ctx = out.getContext('2d')!
  const img = ctx.createImageData(JW, JH)
  for (let y = 0; y < JH; y++) for (let x = 0; x < JW; x++) {
    const s = ((JH - 1 - y) * JW + x) * 4, d = (y * JW + x) * 4
    for (let k = 0; k < 3; k++) img.data[d + k] = enc((sum[s + k] / PASSES) * 0.86)
    img.data[d + 3] = 255
  }
  ctx.putImageData(img, 0, 0)
  return out
}
export type { F, V3 }
