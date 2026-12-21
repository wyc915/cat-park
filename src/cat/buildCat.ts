import * as THREE from 'three'
import { mergeRigid } from './mergeRigid'
import { BEAN_EYE, BREEDS, CREAM_FUR, eyesOf, type CatLook } from '../data/cat'
import { clayMat } from '../scenes/common/materials'

type Part = 'body' | 'head' | 'ear' | 'leg' | 'tail' | 'fluff'

export interface CatRig {
  root: THREE.Group
  body: THREE.Object3D
  head: THREE.Object3D
  legs: THREE.Object3D[] // FL FR BL BR
  tail: THREE.Object3D
  eyes: THREE.Object3D[]
  anchors: { hat: THREE.Object3D; face: THREE.Object3D; neck: THREE.Object3D }
  legH: number
  dispose: () => void
}

// ---------- 簡易 3D value noise（斑塊用）----------
function hash(x: number, y: number, z: number) {
  const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453
  return s - Math.floor(s)
}
function noise3(x: number, y: number, z: number) {
  const xi = Math.floor(x),
    yi = Math.floor(y),
    zi = Math.floor(z)
  const xf = x - xi,
    yf = y - yi,
    zf = z - zi
  const u = xf * xf * (3 - 2 * xf),
    v = yf * yf * (3 - 2 * yf),
    w = zf * zf * (3 - 2 * zf)
  const l = (a: number, b: number, t: number) => a + (b - a) * t
  const n = (dx: number, dy: number, dz: number) => hash(xi + dx, yi + dy, zi + dz)
  return l(l(l(n(0, 0, 0), n(1, 0, 0), u), l(n(0, 1, 0), n(1, 1, 0), u), v), l(l(n(0, 0, 1), n(1, 0, 1), u), l(n(0, 1, 1), n(1, 1, 1), u), v), w)
}

const ss = THREE.MathUtils.smoothstep
const cream = new THREE.Color(CREAM_FUR)

/** 麻糬形狀：豆子形的身體，或圓圓的大頭 */
class Blob {
  constructor(
    public cx: number,
    public cy: number,
    public cz: number,
    public rx: number,
    public rz: number,
    public ryBack: number,
    public ryFront: number,
    public flatBottom = true,
  ) {}
  ry(z: number) {
    return THREE.MathUtils.lerp(this.ryBack, this.ryFront, ss(z, this.cz - 0.15, this.cz + 0.3))
  }
  /** 正面（+z）表面上 (x, y) 的點 */
  front(x: number, y: number, push = 0) {
    let z = this.cz + this.rz * 0.9
    for (let i = 0; i < 4; i++) {
      const nx = x / this.rx,
        ny = (y - this.cy) / this.ry(z)
      z = this.cz + this.rz * Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny))
    }
    // 沿表面法線往外推
    const n = new THREE.Vector3(x / this.rx ** 2, (y - this.cy) / this.ry(z) ** 2, (z - this.cz) / this.rz ** 2).normalize()
    return new THREE.Vector3(x, y, z).addScaledVector(n, push)
  }
  /** 單位球上的一點 → 身體表面 */
  surface(ux: number, uy: number, uz: number, out: THREE.Vector3) {
    const z = this.cz + uz * this.rz
    // 底部稍微壓平，坐得穩
    const y = this.cy + (uy < 0 && this.flatBottom ? uy * (0.8 + 0.2 * (1 + uy)) : uy) * this.ry(z)
    return out.set(this.cx + ux * this.rx, y, z)
  }
  /** 把單位球的頂點變形成豆子 */
  geometry() {
    const g = new THREE.SphereGeometry(1, 72, 48)
    const p = g.attributes.position
    const v = new THREE.Vector3()
    for (let i = 0; i < p.count; i++) {
      this.surface(p.getX(i), p.getY(i), p.getZ(i), v)
      p.setXYZ(i, v.x, v.y, v.z)
    }
    g.computeVertexNormals()
    return g
  }
}

interface Dims {
  legH: number
  c1: THREE.Color
  c2: THREE.Color
  head: Blob // 頭
  faceY: number // 眼睛高度
  tailBase: THREE.Vector3
  tailT?: number // 上色中的點在尾巴上的位置（有的話環紋就不會歪）
}

/** 依位置決定毛色：下半身與嘴邊奶油色，花紋大塊、邊緣乾淨 */
function furColor(p: THREE.Vector3, part: Part, look: CatLook, d: Dims, out: THREE.Color) {
  const { c1, c2 } = d
  const h = d.head
  const x = p.x / h.rx,
    y = (p.y - d.faceY) / h.ryFront,
    z = p.z / h.rz
  const ax = Math.abs(x)
  const paw = part === 'leg',
    ear = part === 'ear',
    tail = part === 'tail'
  const bib = part === 'fluff'
  const t = d.tailT ?? p.distanceTo(d.tailBase)
  const face = part === 'head' && z > 0.45
  if (look.tuft && face && Math.hypot(x / 0.06, (y - 0.23) / 0.091) < 1) return out.copy(cream)
  switch (look.pattern) {
    case 'solid':
      return out.copy(c1)
    case 'tabby': {
      if (tail) return out.copy(Math.cos(t * 34) < -0.12 ? c2 : c1)
      if (ear) return out.copy(c1)
      const silver = look.color1 === '#bdbcbd'
      if (!silver && (bib || paw || y < -0.48 + 0.47 * Math.exp(-4 * x * x) * ss(z, 0.25, 0.96))) return out.copy(cream)
      // 額頭三道：上寬下尖、底端圓
      const u = Math.abs(ax - 0.24 * Math.round(ax / 0.24))
      const brow = ax < 0.35 && z > -0.1 && u < 0.066 * Math.sqrt(THREE.MathUtils.clamp((y - 0.37 - ax * 0.3) / 0.16, 0, 1))
      // 側腹三道：從臀部往前收成圓尖，略往下彎
      let flank = false
      for (const [tip, y0, hw] of FLANKS) {
        const s = tip - z
        if (s < 0 || ax < 0.3) continue
        const c = y0 + 0.34 * s - 0.12 * s * s
        if (Math.abs(y - c) < hw * Math.sqrt(Math.min(1, s / 0.4))) flank = true
      }
      return out.copy(brow || flank ? c2 : c1)
    }
    case 'calico': {
      const cow = look.color1 === look.color2
      if (bib || paw) return out.copy(cream)
      if (tail) return out.copy(cow || t < 0.17 ? c2 : t < 0.27 ? cream : c1)
      if (ear) return out.copy(x < 0 ? c1 : cow ? cream : c2)
      if (z > 0.18 && Math.hypot((x + 0.65) / 0.55, (y - 0.55) / 0.69) < 1) return out.copy(c1)
      if (!cow && z > 0.12 && Math.hypot((x - 0.55) / 0.46, (y - 0.65) / 0.57) < 1) return out.copy(c2)
      if (ax > 0.55 && Math.hypot((z + 0.14) / 0.36, (y + 0.2) / 0.34) < 1) return out.copy(c2)
      if (z < -0.24 && Math.hypot((x - 0.34) / 0.44, (y - 0.48) / 0.38) < 1) return out.copy(c1)
      return out.copy(cream)
    }
    case 'tuxedo':
      return out.copy(
        bib || (paw && p.y < 0.07) || (face && y < 0.47 - 1.03 * Math.pow(ax, 0.65)) || (part === 'head' && y < -0.67 && z > 0.05) ? cream : c1,
      )
    case 'tortie':
      {
      // 先扭曲座標再取雜訊，斑塊才會是流動的長條
      const wx = noise3(p.x * 6 + 3, p.y * 6 + 9, p.z * 6 + 1) - 0.5
      const wy = noise3(p.x * 6 + 21, p.y * 6 + 4, p.z * 6 + 15) - 0.5
      return out.copy(noise3(p.x * 5.2 + 8 + wx * 2.2, p.y * 8.5 + 2.4 + wy * 2.2, p.z * 5.2 + 11 + wx) > 0.55 ? c2 : c1)
    }
    case 'pointed':
      return out.copy(c1).lerp(c2, ear || paw || tail ? 1 : face ? 1 - ss(Math.hypot(x * 0.92, y + 0.04), 0.23, 0.54) : 0)
  }
}

/** 側腹紋：[前端的前後位置, 前端高度, 半寬] */
const FLANKS: [number, number, number][] = [
  [0.52, 0.26, 0.085],
  [0.4, -0.06, 0.09],
  [0.3, -0.36, 0.08],
]

// ---------- 身體花紋：逐像素畫成貼圖，邊緣才乾淨 ----------
const TEX_W = 512
const TEX_H = 256
const furCache = new Map<string, THREE.DataTexture>()
const shadeAt = (y: number) => 0.86 + 0.14 * ss(y, 0, 0.23)
function furTexture(look: CatLook, d: Dims) {
  const key = [look.breed, look.pattern, look.color1, look.color2, !!look.tuft].join()
  const hit = furCache.get(key)
  if (hit) {
    // 最近用過的排到後面
    furCache.delete(key)
    furCache.set(key, hit)
    return hit
  }
  const n = TEX_W * TEX_H
  const raw = new Float32Array(n * 3)
  const ys = new Float32Array(TEX_H)
  const v = new THREE.Vector3()
  const c = new THREE.Color()
  for (let j = 0; j < TEX_H; j++) {
    const th = Math.PI * (1 - (j + 0.5) / TEX_H)
    const st = Math.sin(th)
    for (let i = 0; i < TEX_W; i++) {
      const ph = ((i + 0.5) / TEX_W) * Math.PI * 2
      d.head.surface(-Math.cos(ph) * st, Math.cos(th), Math.sin(ph) * st, v)
      furColor(v, 'head', look, d, c).toArray(raw, (j * TEX_W + i) * 3)
      ys[j] = v.y
    }
  }
  // 3×3 柔化一次，邊界像畫上去的
  const data = new Uint8Array(n * 4)
  for (let j = 0; j < TEX_H; j++) {
    const shade = shadeAt(ys[j])
    for (let i = 0; i < TEX_W; i++) {
      let r = 0,
        g = 0,
        b = 0
      for (let dj = -1; dj <= 1; dj++) {
        const row = Math.min(TEX_H - 1, Math.max(0, j + dj)) * TEX_W
        for (let di = -1; di <= 1; di++) {
          const k = (row + ((i + di + TEX_W) % TEX_W)) * 3
          r += raw[k]
          g += raw[k + 1]
          b += raw[k + 2]
        }
      }
      c.setRGB((r / 9) * shade, (g / 9) * shade, (b / 9) * shade).convertLinearToSRGB()
      const o = (j * TEX_W + i) * 4
      data[o] = c.r * 255
      data[o + 1] = c.g * 255
      data[o + 2] = c.b * 255
      data[o + 3] = 255
    }
  }
  const tex = new THREE.DataTexture(data, TEX_W, TEX_H)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.wrapS = THREE.RepeatWrapping
  tex.magFilter = THREE.LinearFilter
  tex.minFilter = THREE.LinearMipmapLinearFilter
  tex.generateMipmaps = true
  tex.anisotropy = 4
  tex.needsUpdate = true
  furCache.set(key, tex)
  // 捏貓時會產生很多種，只留最近的（被丟掉的若還在用，three 會自動重新上傳）
  if (furCache.size > 40) {
    const old = furCache.keys().next().value as string
    furCache.get(old)?.dispose()
    furCache.delete(old)
  }
  return tex
}

const sphere = (r: number, ws = 24, hs = 16) => new THREE.SphereGeometry(r, ws, hs)

/** 粗細會變化的管子（radius(t)，t = 0~1） */
function fatTube(curve: THREE.Curve<THREE.Vector3>, seg: number, radial: number, radius: (t: number) => number) {
  const g = new THREE.TubeGeometry(curve, seg, 1, radial, false)
  const p = g.attributes.position
  const c = new THREE.Vector3()
  for (let i = 0; i <= seg; i++) {
    const t = i / seg
    curve.getPointAt(t, c)
    const r = radius(t)
    for (let j = 0; j <= radial; j++) {
      const k = i * (radial + 1) + j
      p.setXYZ(k, c.x + (p.getX(k) - c.x) * r, c.y + (p.getY(k) - c.y) * r, c.z + (p.getZ(k) - c.z) * r)
    }
  }
  g.computeVertexNormals()
  g.userData.tube = true
  return g
}

/** 一束圓潤的毛：圓的根部、往 +y 收成鈍鈍的尖，尖端可往 +x 彎 */
function tuftGeom(r: number, len: number, flat = 0.85, curl = 0) {
  const g = new THREE.SphereGeometry(1, 16, 14)
  const p = g.attributes.position
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i)
    const k = y > 0 ? 1 - 0.22 * y * y : 1
    p.setXYZ(i, p.getX(i) * r * k + (y > 0 ? curl * y * y : 0), y > 0 ? y * len : y * r, p.getZ(i) * r * k * flat)
  }
  g.computeVertexNormals()
  return g
}

/** 圓潤的三角耳：w 半寬、h 高、d 半厚，根部微微外擴和頭融在一起 */
function earGeom(w: number, h: number, d: number, flare = 0) {
  const g = new THREE.CylinderGeometry(1, 1, 1, 28, 18, true).rotateY(Math.PI)
  const p = g.attributes.position
  for (let i = 0; i < p.count; i++) {
    const s0 = p.getY(i) + 0.5
    const t = 1 - (1 - s0) * (1 - s0) // 尖端取樣密一點
    const f = flare * Math.exp(-t * 8)
    const q = Math.sqrt(Math.max(0, 1 - t))
    p.setXYZ(i, p.getX(i) * (w * (0.08 * (1 - t) + 0.92 * q) * (flare ? 1 : Math.sqrt(Math.min(1, t / 0.12))) + f), t * h, p.getZ(i) * (d * (0.3 * (1 - t) + 0.7 * q) + f))
  }
  g.computeVertexNormals()
  return g
}

/** 建立一隻麻糬造型的 Q 版貓：一體圓身、小三角耳、豆豆眼、W 嘴、短腿短尾 */
export function buildCat(look: CatLook): CatRig {
  const breed = BREEDS.find((b) => b.id === look.breed) ?? BREEDS[0]
  const geoms: THREE.BufferGeometry[] = []
  const mats: THREE.Material[] = []
  const root = new THREE.Group()
  const furMat = clayMat('#ffffff', { vertexColors: true })
  mats.push(furMat)

  const fluffy = breed.ear === 'tuft' // 長毛貓
  const bs = breed.bodyScale
  const hs = breed.headScale
  const legH = 0.05 * breed.legLen
  const cy = legH + 0.25
  // One continuous shell. The head joint tilts the shell around its centre.
  const hcy = cy
  const head = new Blob(0, cy, 0, 0.405 * bs, 0.475 * bs, 0.338, 0.371)
  const faceY = cy + 0.067
  const d: Dims = {
    legH,
    c1: new THREE.Color(look.color1),
    c2: new THREE.Color(look.color2),
    head,
    faceY,
    tailBase: new THREE.Vector3(0, cy + 0.002, -0.398 * bs),
  }

  const col = new THREE.Color()
  /** geom 先在「貓空間」擺好 → 上色 → 平移到 pivot */
  function part(geom: THREE.BufferGeometry, kind: Part, pivot: THREE.Vector3, parent: THREE.Object3D, parentPivot = new THREE.Vector3(), mat: THREE.Material = furMat) {
    const pos = geom.attributes.position
    const colors = new Float32Array(pos.count * 3)
    const v = new THREE.Vector3()
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i)
      d.tailT = geom.userData.tube ? geom.attributes.uv.getX(i) * 0.45 : undefined
      furColor(v, kind, look, d, col)
      col.multiplyScalar(shadeAt(v.y)).toArray(colors, i * 3)
    }
    geom.setAttribute('color', new THREE.BufferAttribute(colors, 3))
    geom.translate(-pivot.x, -pivot.y, -pivot.z)
    geoms.push(geom)
    const mesh = new THREE.Mesh(geom, mat)
    mesh.castShadow = true
    const holder = new THREE.Group()
    holder.position.copy(pivot).sub(parentPivot)
    holder.add(mesh)
    parent.add(holder)
    return holder
  }

  function solid(geom: THREE.BufferGeometry, color: string, pos: THREE.Vector3, parent: THREE.Object3D, parentPivot: THREE.Vector3) {
    const m = clayMat(color, { roughness: 0.55 })
    mats.push(m)
    geoms.push(geom)
    const mesh = new THREE.Mesh(geom, m)
    mesh.position.copy(pos).sub(parentPivot)
    parent.add(mesh)
    return mesh
  }

  // ---- 身體 ----
  const bodyPivot = new THREE.Vector3(0, cy, 0)
  const body = new THREE.Group()
  body.position.copy(bodyPivot)
  root.add(body)
  const neck = bodyPivot.clone()
  const headHolder = new THREE.Group()
  body.add(headHolder)
  // 有花紋的身體用貼圖上色；純色直接用頂點色
  let shell: THREE.Material = furMat
  if (look.pattern !== 'solid') {
    shell = clayMat('#ffffff', { map: furTexture(look, d) })
    mats.push(shell)
  }
  part(head.geometry(), 'head', neck, headHolder, neck, shell)

  // 耳朵：厚實圓潤，粉紅內耳略微嵌在前面
  for (const sx of [-1, 1]) {
    const fold = breed.ear === 'fold'
    const at = new THREE.Vector3(sx * 0.222 * bs, cy + 0.205, 0.1 * bs)
    const pose = (g: THREE.BufferGeometry) =>
      g
        .rotateY(sx * 0.2)
        .rotateZ(-sx * 0.24)
        .rotateX(fold ? 0.95 : -0.12)
        .translate(at.x, at.y, at.z)
    part(pose(earGeom(0.14, fold ? 0.19 : 0.212, 0.08, 0.012)), 'ear', neck, headHolder, neck)
    if (!fold) solid(pose(earGeom(0.088, 0.138, 0.02).rotateX(-0.2).translate(0, 0.036, 0.069)), '#f7b9ac', new THREE.Vector3(), headHolder, neck)
  }

  // 豆豆眼（每隻眼睛一個 group，方便眨眼）
  const eyes: THREE.Object3D[] = []
  const eyeColor = eyesOf(look)
  for (const sx of [-1, 1]) {
    const iris = eyeColor[sx < 0 ? 0 : 1]
    const center = head.front(sx * 0.133 * hs, faceY, -0.005)
    const eg = new THREE.Group()
    eg.position.copy(center).sub(neck)
    eg.rotation.y = sx * 0.3 // 順著臉的弧度朝外
    headHolder.add(eg)
    eyes.push(eg)
    const zero = new THREE.Vector3()
    const eye = solid(sphere(0.036, 18, 14), iris, zero, eg, zero)
    eye.scale.set(0.92, 1.08, 0.55)
    if (iris !== BEAN_EYE) {
      // 有顏色的眼睛：整顆彩色豆豆眼 + 一點反光（不畫黑瞳孔）。
      // 淺色在毛上對比低、看起來會比深色豆豆眼小，所以放大一點，看起來才一樣大
      eye.scale.multiplyScalar(1.15)
      solid(sphere(0.01, 10, 8), '#ffffff', new THREE.Vector3(0.012, 0.016, 0.022), eg, zero)
    }
  }

  // W 嘴：兩段小弧線
  const mouthMat = clayMat('#3a2420', { roughness: 0.55 })
  mats.push(mouthMat)
  for (const sx of [-1, 1]) {
    const arc = new THREE.TorusGeometry(0.0235, 0.0072, 8, 16, Math.PI)
    arc.rotateZ(Math.PI) // 開口朝上 = U
    const at = head.front(sx * 0.0235, faceY - 0.03, 0.001)
    arc.translate(at.x, at.y, at.z)
    geoms.push(arc)
    const m = new THREE.Mesh(arc, mouthMat)
    m.position.copy(neck).multiplyScalar(-1)
    headHolder.add(m)
  }

  // 長毛貓：沿著臉的下緣兩層扇形蓬毛，從臉頰連到胸前
  if (fluffy) {
    const rows: [number, number, number, number, number][] = [
      // 幾束, 半徑 x, 半徑 y, 毛寬, 毛長
      [12, 0.375, 0.25, 0.1, 0.112],
      [9, 0.31, 0.185, 0.098, 0.105],
    ]
    rows.forEach(([n, ex, ey, r, len], row) => {
      for (let i = 0; i < n; i++) {
        const a = (i / (n - 1) - 0.5) * 2 * (row ? 1.5 : 1.78) // 0 = 正下方
        const px = Math.sin(a) * ex * hs
        const at = head.front(px, cy + 0.03 - Math.cos(a) * ey, row ? -0.056 : -0.044)
        // 沿著身體表面攤開、尖端朝外
        const g = tuftGeom(r * (i % 2 ? 0.92 : 1.05), len, 0.78, (i % 2 ? 1 : -1) * 0.012)
        g.rotateX(0.2)
        g.rotateZ(Math.PI + a * 1.02)
        g.rotateY(px * 2.1)
        g.translate(at.x, at.y, at.z)
        part(g, Math.abs(a) > 1.45 ? 'head' : 'fluff', neck, headHolder, neck)
      }
    })
  }

  // 配件掛點
  const hatAnchor = new THREE.Group()
  hatAnchor.position.set(0, hcy + head.ryFront * 0.92, head.cz + 0.085).sub(neck)
  hatAnchor.scale.setScalar(hs)
  headHolder.add(hatAnchor)
  const faceAnchor = new THREE.Group()
  faceAnchor.position.copy(head.front(0, faceY, -0.006)).sub(neck)
  faceAnchor.scale.set(hs * 1.16, hs * 1.06, hs) // 配合放大後的眼睛與眼距
  headHolder.add(faceAnchor)

  // ---- 腿：四顆短短的圓腳 ----
  const legs: THREE.Object3D[] = []
  const legR = 0.1
  for (const [lx, lz] of [
    [-0.18, 0.205],
    [0.18, 0.205],
    [-0.2, -0.235],
    [0.2, -0.235],
  ] as const) {
    const hip = new THREE.Vector3(lx, legH + 0.12, lz)
    const lg = new THREE.CapsuleGeometry(legR, legH + 0.08, 8, 18, 4)
    lg.translate(lx, legR + (legH + 0.08) / 2, lz)
    legs.push(part(lg, 'leg', hip, root))
  }

  // ---- 尾巴：短短圓圓往上翹；長毛貓是一大把蓬尾 ----
  const tb = d.tailBase
  const tail = new THREE.Group()
  tail.position.copy(tb).sub(bodyPivot)
  body.add(tail)
  /** 尾端收成半球 */
  const roundEnd = (t: number, c: number) => (t > 1 - c ? Math.sqrt(Math.max(0, 1 - ((t - 1 + c) / c) ** 2)) : 1)
  if (fluffy) {
    // 蓬鬆大尾巴：一大把往上翹的毛，外緣有幾撮彎彎的毛尖
    const curve = new THREE.CatmullRomCurve3(
      [new THREE.Vector3(0, -0.04, 0.06), new THREE.Vector3(0.03, 0.08, -0.12), new THREE.Vector3(0.1, 0.27, -0.22), new THREE.Vector3(0.12, 0.47, -0.13)].map(
        (v) => v.add(tb),
      ),
    )
    const radius = (t: number) => 0.08 + 0.1 * ss(t, 0.05, 0.6)
    part(fatTube(curve, 36, 18, (t) => radius(t) * roundEnd(t, 0.3)), 'tail', tb, tail, tb)
    const at = new THREE.Vector3(),
      dir = new THREE.Vector3(),
      side = new THREE.Vector3(),
      q = new THREE.Quaternion(),
      up = new THREE.Vector3(0, 1, 0)
    for (let k = 0; k < 3; k++) {
      const t = 0.46 + k * 0.19
      curve.getPointAt(t, at)
      curve.getTangentAt(t, dir)
      for (let m = 0; m < 5; m++) {
        const a = (m / 5) * Math.PI * 2 + k * 0.6
        side.set(Math.cos(a), 0, Math.sin(a)).addScaledVector(dir, -dir.dot(side)).normalize()
        const tip = dir.clone().addScaledVector(side, 0.3).normalize()
        const g = tuftGeom(0.1 - k * 0.008, 0.15, 0.85, 0.01)
        g.applyQuaternion(q.setFromUnitVectors(up, tip))
        const o = at.clone().addScaledVector(side, radius(t) * roundEnd(t, 0.3) * 0.56)
        g.translate(o.x, o.y, o.z)
        part(g, 'tail', tb, tail, tb)
      }
    }
  } else {
    const curve = new THREE.CatmullRomCurve3(
      [
        new THREE.Vector3(0, -0.02, 0.05),
        new THREE.Vector3(0.01, 0.07, -0.085),
        new THREE.Vector3(0.07, 0.2, -0.15),
        new THREE.Vector3(0.125, 0.37, -0.17),
      ].map((v) => v.add(tb)),
    )
    const r = breed.tailRadius * 1.98
    part(fatTube(curve, 44, 18, (t) => r * (0.74 + 0.28 * t) * roundEnd(t, 0.2)), 'tail', tb, tail, tb)
  }

  const neckAnchor = new THREE.Group()
  neckAnchor.position.copy(head.front(0, cy - 0.082, 0)).sub(bodyPivot)
  neckAnchor.scale.setScalar(bs)
  body.add(neckAnchor)

  // 合併會一起動的零件：五官與耳朵、每隻眼睛、尾巴
  root.updateMatrixWorld(true)
  const made = { geoms }
  mergeRigid(headHolder, furMat, new Set<THREE.Object3D>([...eyes, hatAnchor, faceAnchor]), made)
  for (const e of eyes) mergeRigid(e, furMat, new Set(), made)
  mergeRigid(tail, furMat, new Set(), made)

  return {
    root,
    body,
    head: headHolder,
    legs,
    tail,
    eyes,
    anchors: { hat: hatAnchor, face: faceAnchor, neck: neckAnchor },
    legH,
    dispose: () => {
      geoms.forEach((g) => g.dispose())
      mats.forEach((m) => m.dispose())
    },
  }
}
