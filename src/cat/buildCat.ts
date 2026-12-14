import * as THREE from 'three'
import { mergeRigid } from './mergeRigid'
import { BREEDS, CREAM_FUR, type CatLook } from '../data/cat'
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
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z)
  const xf = x - xi, yf = y - yi, zf = z - zi
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf), w = zf * zf * (3 - 2 * zf)
  const l = (a: number, b: number, t: number) => a + (b - a) * t
  const n = (dx: number, dy: number, dz: number) => hash(xi + dx, yi + dy, zi + dz)
  return l(
    l(l(n(0, 0, 0), n(1, 0, 0), u), l(n(0, 1, 0), n(1, 1, 0), u), v),
    l(l(n(0, 0, 1), n(1, 0, 1), u), l(n(0, 1, 1), n(1, 1, 1), u), v),
    w,
  )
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
      const nx = x / this.rx, ny = (y - this.cy) / this.ry(z)
      z = this.cz + this.rz * Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny))
    }
    // 沿表面法線往外推
    const n = new THREE.Vector3(x / this.rx ** 2, (y - this.cy) / this.ry(z) ** 2, (z - this.cz) / this.rz ** 2).normalize()
    return new THREE.Vector3(x, y, z).addScaledVector(n, push)
  }
  /** 把單位球的頂點變形成豆子 */
  geometry() {
    const g = new THREE.SphereGeometry(1, 96, 64)
    const p = g.attributes.position
    for (let i = 0; i < p.count; i++) {
      const ux = p.getX(i), uy = p.getY(i), uz = p.getZ(i)
      const z = this.cz + uz * this.rz
      // 底部稍微壓平，坐得穩
      const y = this.cy + (uy < 0 && this.flatBottom ? uy * (0.72 + 0.28 * (1 + uy)) : uy) * this.ry(z)
      p.setXYZ(i, this.cx + ux * this.rx, y, z)
    }
    g.computeVertexNormals()
    return g
  }
}

interface Dims {
  legH: number
  blob: Blob // 身體
  head: Blob // 頭
  faceY: number // 眼睛高度
  tailBase: THREE.Vector3
}

/** 依位置決定毛色：下半身與嘴邊奶油色，花紋大塊、邊緣乾淨 */
function furColor(p: THREE.Vector3, part: Part, look: CatLook, d: Dims, out: THREE.Color) {
  const c1 = new THREE.Color(look.color1)
  const c2 = new THREE.Color(look.color2)
  const b = d.blob
  const h = d.head
  const onHead = part === 'head'
  // 奶油色分界線：身體是肚子到胸口，頭是嘴邊（眼睛下緣以下）
  const creamLine = onHead
    ? THREE.MathUtils.lerp(h.cy - h.ryFront * 0.75, d.faceY - 0.045, ss(p.z, h.cz + h.rz * 0.2, h.cz + h.rz * 0.75))
    : THREE.MathUtils.lerp(b.cy - 0.1, b.cy + 0.12, ss(p.z, b.cz, b.cz + b.rz - 0.04))
  const lower = p.y < creamLine
  const face = onHead && p.z > h.cz + h.rz * 0.45 && Math.abs(p.x) < h.rx * 0.85
  const paw = part === 'leg'
  const distTail = p.distanceTo(d.tailBase)

  // 茶茶的額頭白毛：一小撮水滴形
  if (look.tuft && face) {
    const fx = p.x / 0.026, fy = (p.y - (d.faceY + 0.105)) / 0.028
    if (fx * fx + fy * fy < 1) return out.copy(cream)
  }

  switch (look.pattern) {
    case 'solid':
      return out.copy(c1)
    case 'tabby': {
      if (part === 'fluff' || paw || lower) return out.copy(cream)
      if (part === 'ear') return out.copy(c1)
      if (part === 'tail') return out.copy(Math.sin(distTail * 48) > 0.2 ? c2 : c1)
      if (face && p.y < d.faceY + 0.08) return out.copy(c1)
      // 粗條紋：從背脊往兩側流下的弧形帶（頭頂是額頭的細紋）
      if (onHead) return out.copy(Math.cos(p.x * 34) > 0.45 && p.y > d.faceY + 0.1 ? c2 : c1)
      const band = Math.sin((p.z - b.cz) * 19 + Math.abs(p.x) * 2.5 + (p.y - b.cy) * 3.5)
      return out.copy(band > 0.55 && p.y > creamLine + 0.03 ? c2 : c1)
    }
    case 'calico': {
      if (part === 'fluff' || paw) return out.copy(cream)
      if (part === 'tail') return out.copy(Math.sin(distTail * 40) > 0 ? c1 : c2)
      if (part === 'ear') return out.copy(p.x < 0 ? c1 : c2)
      if (lower) return out.copy(cream)
      // 頭頂左右各一大塊，身上一兩塊圓斑
      if (face && p.y > d.faceY - 0.02) {
        if (p.x < -0.08) return out.copy(c1)
        if (p.x > 0.1) return out.copy(c2)
        return out.copy(cream)
      }
      const a = noise3(p.x * 3.6 + 3, p.y * 3.6, p.z * 3.6)
      const n = noise3(p.x * 4 + 17, p.y * 4 + 5, p.z * 4 + 9)
      if (a > 0.62) return out.copy(c1)
      if (n > 0.64) return out.copy(c2)
      return out.copy(cream)
    }
    case 'tuxedo': {
      if (part === 'fluff' || paw) return out.copy(cream)
      // 胸前白圍兜＋臉上倒 V
      const blaze = face && p.y < d.faceY + 0.07 - Math.abs(p.x) * 1.4
      if (blaze || (lower && p.z > b.cz - 0.05)) return out.copy(cream)
      return out.copy(c1)
    }
    case 'tortie': {
      // 深色底，橘色雲紋大塊交錯，沒有白色
      const a = noise3(p.x * 5 + 7, p.y * 5 + 2, p.z * 5 + 11)
      return out.copy(a > 0.55 ? c2 : c1)
    }
    case 'pointed': {
      let t = 0
      if (part === 'ear' || paw) t = 1
      if (part === 'tail') t = ss(distTail, 0.0, 0.14)
      if (face) {
        const mask = Math.hypot(p.x / 1.25, p.y - (d.faceY - 0.03))
        t = 1 - ss(mask, 0.09, 0.19)
      }
      return out.copy(c1).lerp(c2, t)
    }
  }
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
  return g
}

/** 一束圓潤的毛：圓的根部、往 +y 收成鈍鈍的尖 */
function tuftGeom(r: number, len: number) {
  const g = new THREE.SphereGeometry(1, 18, 14)
  const p = g.attributes.position
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i)
    const k = y > 0 ? 1 - 0.5 * y * y : 1
    p.setXYZ(i, p.getX(i) * r * k, y > 0 ? y * len : y * r, p.getZ(i) * r * k * 0.85)
  }
  g.computeVertexNormals()
  return g
}

/** 建立一隻麻糬造型的 Q 版貓：大圓頭＋豆子身體、小三角耳、豆豆眼、W 嘴、短腿短尾 */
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
  const cy = legH + 0.21
  // 身體：小一點的豆子；頭：比身體寬的大圓頭，坐在身體前上方，兩者之間有下巴的凹線
  const blob = new Blob(0, cy, -0.08, 0.3 * bs, 0.39 * bs, 0.19 * bs, 0.21 * bs)
  const hcy = cy + 0.3
  const head = new Blob(0, hcy, 0.12, 0.33 * hs, 0.28 * hs, 0.265 * hs, 0.265 * hs, false)
  const faceY = hcy - 0.015
  const d: Dims = { legH, blob, head, faceY, tailBase: new THREE.Vector3(0, cy + 0.06, blob.cz - blob.rz + 0.04) }

  const col = new THREE.Color()
  /** geom 先在「貓空間」擺好 → 上色 → 平移到 pivot */
  function part(geom: THREE.BufferGeometry, kind: Part, pivot: THREE.Vector3, parent: THREE.Object3D, parentPivot = new THREE.Vector3()) {
    const pos = geom.attributes.position
    const colors = new Float32Array(pos.count * 3)
    const v = new THREE.Vector3()
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i)
      furColor(v, kind, look, d, col)
      colors.set([col.r, col.g, col.b], i * 3)
    }
    geom.setAttribute('color', new THREE.BufferAttribute(colors, 3))
    geom.translate(-pivot.x, -pivot.y, -pivot.z)
    geoms.push(geom)
    const mesh = new THREE.Mesh(geom, furMat)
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
  const body = part(blob.geometry(), 'body', bodyPivot, root)

  // ---- 頭：獨立的一顆，以脖子為軸點頭、歪頭 ----
  const neck = new THREE.Vector3(0, cy + 0.14, 0.08)
  const headHolder = new THREE.Group()
  headHolder.position.copy(neck).sub(bodyPivot)
  body.add(headHolder)
  part(head.geometry(), 'head', neck, headHolder, neck)

  // 耳朵：小三角，內側粉紅
  const earX = 0.2 * hs
  for (const sx of [-1, 1]) {
    const top = head.front(sx * earX, hcy + head.ryFront * 0.8, -0.07)
    let eg: THREE.BufferGeometry
    if (breed.ear === 'fold') {
      eg = new THREE.ConeGeometry(0.085, 0.085, 3)
      eg.rotateY(Math.PI)
      eg.scale(1, 1, 0.55)
      eg.rotateX(1.0)
      eg.rotateZ(sx * -0.4)
      eg.translate(top.x, top.y + 0.02, top.z + 0.01)
    } else {
      eg = new THREE.ConeGeometry(0.14, 0.19, 3)
      eg.rotateY(Math.PI) // 三角錐尖面朝前
      eg.scale(1, 1, 0.85)
      eg.rotateZ(sx * -0.28)
      eg.rotateX(-0.25)
      eg.translate(top.x, top.y + 0.07, top.z - 0.03)
    }
    part(eg, 'ear', neck, headHolder, neck)
    if (breed.ear !== 'fold') {
      const ig = new THREE.ConeGeometry(0.09, 0.13, 3)
      ig.rotateY(Math.PI)
      ig.scale(1, 1, 0.3)
      ig.rotateZ(sx * -0.28)
      ig.rotateX(-0.25)
      solid(ig, '#efb1a4', new THREE.Vector3(top.x - sx * 0.006, top.y + 0.055, top.z + 0.012), headHolder, neck)
    }
  }

  // 豆豆眼（每隻眼睛一個 group，方便眨眼）
  const eyes: THREE.Object3D[] = []
  for (const sx of [-1, 1]) {
    const center = head.front(sx * 0.13 * hs, faceY, -0.012)
    const eg = new THREE.Group()
    eg.position.copy(center).sub(neck)
    eg.rotation.y = sx * 0.3 // 順著臉的弧度朝外
    headHolder.add(eg)
    eyes.push(eg)
    const zero = new THREE.Vector3()
    const eye = solid(sphere(0.042, 16, 12), '#33231f', zero, eg, zero)
    eye.scale.set(0.92, 1.08, 0.55)
  }

  // W 嘴：兩段小弧線
  const mouthMat = clayMat('#33231f', { roughness: 0.55 })
  mats.push(mouthMat)
  for (const sx of [-1, 1]) {
    const arc = new THREE.TorusGeometry(0.02, 0.0062, 6, 14, Math.PI)
    arc.rotateZ(Math.PI) // 開口朝上 = U
    const at = head.front(sx * 0.02, faceY - 0.065, -0.003)
    arc.translate(at.x, at.y, at.z)
    geoms.push(arc)
    const m = new THREE.Mesh(arc, mouthMat)
    m.position.copy(neck).multiplyScalar(-1)
    headHolder.add(m)
  }

  // 長毛貓：臉頰兩側幾束圓潤的毛＋胸前一圈扇形蓬毛
  if (fluffy) {
    for (const sx of [-1, 1]) {
      for (let i = 0; i < 3; i++) {
        const g = tuftGeom(0.07, 0.15)
        g.rotateZ(sx * -(1.75 + i * 0.35)) // 尖端朝外、往下
        const at = head.front(sx * (0.29 - i * 0.035) * hs, faceY - 0.03 - i * 0.06, -0.06)
        g.translate(at.x, at.y, at.z)
        part(g, i === 0 ? 'head' : 'fluff', neck, headHolder, neck)
      }
    }
    // 胸毛：胸前一圈尖端朝下的圓潤毛束
    for (let i = 0; i < 9; i++) {
      const x = (i / 8 - 0.5) * 0.42 * bs
      const at = blob.front(x, cy + 0.02 + x * x * 0.8, -0.035)
      const g = tuftGeom(0.062, 0.085)
      g.rotateZ(Math.PI + x * 1.6) // 尖端朝下，兩側往外撇
      g.translate(at.x, at.y, at.z)
      part(g, 'fluff', bodyPivot, body, bodyPivot)
    }
  }

  // 配件掛點
  const hatAnchor = new THREE.Group()
  hatAnchor.position.set(0, hcy + head.ryFront * 0.92, head.cz - 0.02).sub(neck)
  hatAnchor.scale.setScalar(hs)
  headHolder.add(hatAnchor)
  const faceAnchor = new THREE.Group()
  faceAnchor.position.copy(head.front(0, faceY, 0.01)).sub(neck)
  faceAnchor.scale.setScalar(hs)
  headHolder.add(faceAnchor)

  // ---- 腿：四顆短短的圓腳 ----
  const legs: THREE.Object3D[] = []
  const legR = 0.085
  for (const [lx, lz] of [[-0.17, 0.16], [0.17, 0.16], [-0.18, -0.3], [0.18, -0.3]] as const) {
    const hip = new THREE.Vector3(lx, legH + 0.12, lz)
    const lg = new THREE.CapsuleGeometry(legR, legH + 0.08, 6, 12)
    lg.translate(lx, legR + (legH + 0.08) / 2, lz)
    legs.push(part(lg, 'leg', hip, root))
  }

  // ---- 尾巴：短短圓圓往上翹；長毛貓是一大把蓬尾 ----
  const tb = d.tailBase
  const tail = new THREE.Group()
  tail.position.copy(tb).sub(bodyPivot)
  body.add(tail)
  if (fluffy) {
    // 蓬鬆大尾巴：根部細、中段最胖、尾端圓圓收起
    const curve = new THREE.CatmullRomCurve3(
      [new THREE.Vector3(0, -0.02, 0.06), new THREE.Vector3(0, 0.1, -0.1), new THREE.Vector3(0, 0.26, -0.14), new THREE.Vector3(0, 0.38, -0.06)].map((v) => v.add(tb)),
    )
    const g = fatTube(curve, 24, 14, (t) => 0.06 + 0.085 * Math.sin(Math.PI * Math.min(1, t * 1.15)))
    part(g, 'tail', tb, tail, tb)
    const end = curve.getPointAt(1)
    const cap = sphere(0.07, 16, 12)
    cap.translate(end.x, end.y, end.z)
    part(cap, 'tail', tb, tail, tb)
  } else {
    const curve = new THREE.CatmullRomCurve3(
      [new THREE.Vector3(0, -0.02, 0.05), new THREE.Vector3(0, 0.07, -0.05), new THREE.Vector3(0, 0.19, -0.08), new THREE.Vector3(0, 0.27, -0.05)].map((v) => v.add(tb)),
    )
    const r = breed.tailRadius * 1.6
    part(new THREE.TubeGeometry(curve, 16, r, 12, false), 'tail', tb, tail, tb)
    const tipG = sphere(r, 14, 10)
    tipG.translate(tb.x, tb.y + 0.27, tb.z - 0.05)
    part(tipG, 'tail', tb, tail, tb)
  }

  const neckAnchor = new THREE.Group()
  neckAnchor.position.copy(blob.front(0, cy + 0.06, 0)).sub(bodyPivot)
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
