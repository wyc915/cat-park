import * as THREE from 'three'
import { mergeRigid } from './mergeRigid'
import { BREEDS, WHITE_FUR, type CatLook } from '../data/cat'
import { toonMat } from '../scenes/common/materials'

type Part = 'body' | 'head' | 'muzzle' | 'ear' | 'leg' | 'tail'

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

// ---------- 簡易 3D value noise ----------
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

interface Dims {
  legH: number
  bodyY: number
  headY: number
  headZ: number
  tailBase: THREE.Vector3
}

const white = new THREE.Color(WHITE_FUR)
const tmp = new THREE.Color()

function furColor(p: THREE.Vector3, part: Part, look: CatLook, d: Dims, out: THREE.Color) {
  const c1 = tmp.set(look.color1).clone()
  const c2 = new THREE.Color(look.color2)
  const belly = part === 'body' && (p.y < d.bodyY - 0.1 || (p.z > 0.14 && p.y < d.bodyY + 0.02))
  const muzzle = part === 'muzzle' || (part === 'head' && p.z > d.headZ + 0.2 && p.y < d.headY - 0.03)
  const paw = part === 'leg' && p.y < 0.09
  const distFromTail = p.distanceTo(d.tailBase)

  switch (look.pattern) {
    case 'solid':
      return out.copy(c1)
    case 'tabby': {
      const light = c1.clone().lerp(white, 0.45)
      if (belly || muzzle) return out.copy(light)
      let stripe = false
      const n = noise3(p.x * 8, p.y * 8, p.z * 8) * 2.2
      if (part === 'body') stripe = p.y > d.bodyY - 0.06 && Math.sin(p.z * 30 + n + Math.abs(p.x) * 6) > 0.3
      if (part === 'head') stripe = p.y > d.headY + 0.06 && p.z > d.headZ - 0.05 && Math.sin(p.x * 46) > 0.2
      if (part === 'leg') stripe = Math.sin(p.y * 46) > 0.35
      if (part === 'tail') stripe = Math.sin(distFromTail * 32) > 0.1
      return out.copy(stripe ? c2 : c1)
    }
    case 'calico': {
      if (belly || muzzle || paw) return out.copy(white)
      const a = noise3(p.x * 5.5 + 3, p.y * 5.5, p.z * 5.5)
      const b = noise3(p.x * 6 + 17, p.y * 6 + 5, p.z * 6 + 9)
      if (a > 0.58) return out.copy(c1)
      if (b > 0.6) return out.copy(c2)
      if (part === 'tail' || part === 'ear') return out.copy(a > b ? c1 : c2)
      return out.copy(white)
    }
    case 'tuxedo':
      if (belly || muzzle || paw) return out.copy(white)
      return out.copy(c1)
    case 'pointed': {
      let t = 0
      if (part === 'ear') t = 1
      if (part === 'leg') t = THREE.MathUtils.smoothstep(d.legH + 0.05 - p.y, 0, 0.12)
      if (part === 'tail') t = THREE.MathUtils.smoothstep(distFromTail, 0.12, 0.35)
      if (part === 'head' || part === 'muzzle') {
        const mask = p.distanceTo(new THREE.Vector3(0, d.headY - 0.06, d.headZ + 0.27))
        t = 1 - THREE.MathUtils.smoothstep(mask, 0.1, 0.22)
      }
      return out.copy(c1).lerp(c2, t)
    }
  }
}

function sphere(r: number, ws = 24, hs = 16) {
  return new THREE.SphereGeometry(r, ws, hs)
}

/** 建立一隻程式化的 Q 版貓 */
export function buildCat(look: CatLook): CatRig {
  const breed = BREEDS.find((b) => b.id === look.breed) ?? BREEDS[0]
  const geoms: THREE.BufferGeometry[] = []
  const mats: THREE.Material[] = []
  const root = new THREE.Group()
  const furMat = toonMat('#ffffff', { vertexColors: true })
  mats.push(furMat)

  const legH = 0.16 * breed.legLen
  const bodyY = legH + 0.2
  const hs = breed.headScale
  const headY = bodyY + 0.3
  const headZ = 0.28
  const d: Dims = { legH, bodyY, headY, headZ, tailBase: new THREE.Vector3(0, bodyY + 0.04, -0.3 * breed.bodyScale) }

  const col = new THREE.Color()
  /** geom 先以「貓空間」的靜止姿勢擺好 → 上色 → 平移到 pivot */
  function part(geom: THREE.BufferGeometry, kind: Part, pivot: THREE.Vector3, parent: THREE.Object3D, parentPivot = new THREE.Vector3()) {
    const pos = geom.attributes.position
    const colors = new Float32Array(pos.count * 3)
    const v = new THREE.Vector3()
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i)
      furColor(v, kind, look, d, col)
      colors[i * 3] = col.r
      colors[i * 3 + 1] = col.g
      colors[i * 3 + 2] = col.b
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
    const m = toonMat(color)
    mats.push(m)
    geoms.push(geom)
    const mesh = new THREE.Mesh(geom, m)
    mesh.position.copy(pos).sub(parentPivot)
    parent.add(mesh)
    return mesh
  }

  // ---- body ----
  const bodyPivot = new THREE.Vector3(0, bodyY, 0)
  const bodyG = sphere(1, 28, 18)
  bodyG.scale(0.25 * breed.bodyScale, 0.23 * breed.bodyScale, 0.34 * breed.bodyScale)
  bodyG.translate(0, bodyY, -0.03)
  const body = part(bodyG, 'body', bodyPivot, root)

  // ---- head（掛在身體下）----
  const neck = new THREE.Vector3(0, bodyY + 0.14, 0.2)
  const headHolder = new THREE.Group()
  headHolder.position.copy(neck).sub(bodyPivot)
  body.add(headHolder)

  const headG = sphere(0.3 * hs, 30, 20)
  headG.scale(1.06, 0.9, 0.92)
  headG.translate(0, headY, headZ)
  part(headG, 'head', neck, headHolder, neck)

  // 嘴邊（兩團圓圓的腮）
  for (const sx of [-1, 1]) {
    const mg = sphere(0.085 * hs, 16, 12)
    mg.scale(1.1, 0.8, 0.85)
    mg.translate(sx * 0.06 * hs, headY - 0.1 * hs, headZ + 0.22 * hs)
    part(mg, 'muzzle', neck, headHolder, neck)
  }

  // 耳朵
  for (const sx of [-1, 1]) {
    let eg: THREE.BufferGeometry
    if (breed.ear === 'fold') {
      eg = new THREE.ConeGeometry(0.09 * hs, 0.11 * hs, 12)
      eg.rotateX(0.9)
      eg.rotateZ(sx * -0.5)
      eg.translate(sx * 0.15 * hs, headY + 0.22 * hs, headZ + 0.04)
    } else {
      const tall = breed.ear === 'tuft' ? 0.24 : 0.19
      eg = new THREE.ConeGeometry(0.1 * hs, tall * hs, 12)
      eg.rotateZ(sx * -0.38)
      eg.rotateX(-0.08)
      eg.translate(sx * 0.17 * hs, headY + 0.25 * hs, headZ - 0.02)
    }
    part(eg, 'ear', neck, headHolder, neck)
    if (breed.ear !== 'fold') {
      const ig = new THREE.ConeGeometry(0.055 * hs, 0.12 * hs, 10)
      ig.scale(1, 1, 0.4)
      ig.rotateZ(sx * -0.38)
      solid(ig, '#f2a7b3', new THREE.Vector3(sx * 0.165 * hs, headY + 0.24 * hs, headZ + 0.035), headHolder, neck)
    }
  }

  // 眼睛（每隻眼睛一個 group，方便眨眼）
  const eyes: THREE.Object3D[] = []
  for (const sx of [-1, 1]) {
    const center = new THREE.Vector3(sx * 0.115 * hs, headY + 0.03 * hs, headZ + 0.245 * hs)
    const eg = new THREE.Group()
    eg.position.copy(center).sub(neck)
    headHolder.add(eg)
    eyes.push(eg)
    const zero = new THREE.Vector3()
    const eye = solid(sphere(0.062 * hs, 16, 12), look.eye, zero, eg, zero)
    eye.scale.set(1, 1.15, 0.6)
    const pupil = solid(sphere(0.042 * hs, 12, 10), '#1d1716', new THREE.Vector3(0, 0, 0.03 * hs), eg, zero)
    pupil.scale.set(0.75, 1.2, 0.5)
    const hl = new THREE.Mesh(sphere(0.016 * hs, 8, 6), new THREE.MeshBasicMaterial({ color: '#ffffff' }))
    mats.push(hl.material as THREE.Material)
    geoms.push(hl.geometry)
    hl.position.set(0.018 * hs, 0.028 * hs, 0.05 * hs)
    eg.add(hl)
  }
  // 配件掛點
  const hatAnchor = new THREE.Group()
  hatAnchor.position.set(0, headY + 0.25 * hs, headZ - 0.02).sub(neck)
  hatAnchor.scale.setScalar(hs)
  headHolder.add(hatAnchor)
  const faceAnchor = new THREE.Group()
  faceAnchor.position.set(0, headY + 0.03 * hs, headZ + 0.27 * hs).sub(neck)
  faceAnchor.scale.setScalar(hs)
  headHolder.add(faceAnchor)
  // 鼻子
  const nose = solid(sphere(0.026 * hs, 10, 8), '#e57a8a', new THREE.Vector3(0, headY - 0.055 * hs, headZ + 0.29 * hs), headHolder, neck)
  nose.scale.set(1.3, 0.8, 0.8)
  // 腮紅
  for (const sx of [-1, 1]) {
    const blush = solid(sphere(0.04 * hs, 10, 8), '#f4a6b0', new THREE.Vector3(sx * 0.19 * hs, headY - 0.07 * hs, headZ + 0.2 * hs), headHolder, neck)
    blush.scale.set(1, 0.55, 0.4)
    ;(blush.material as THREE.MeshToonMaterial).transparent = true
    ;(blush.material as THREE.MeshToonMaterial).opacity = 0.7
  }

  // ---- legs（掛在 root，才能各自擺動）----
  const legs: THREE.Object3D[] = []
  const legR = 0.062
  for (const [lx, lz] of [[-0.12, 0.17], [0.12, 0.17], [-0.12, -0.17], [0.12, -0.17]] as const) {
    const hip = new THREE.Vector3(lx, legH + 0.1, lz)
    const lg = new THREE.CapsuleGeometry(legR, legH + 0.04, 4, 10)
    lg.translate(lx, legR + (legH + 0.04) / 2, lz)
    legs.push(part(lg, 'leg', hip, root))
  }

  // ---- tail ----
  const tb = d.tailBase
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0, 0.06, -0.14),
    new THREE.Vector3(0, 0.22, -0.24),
    new THREE.Vector3(0, 0.4, -0.2),
    new THREE.Vector3(0, 0.5, -0.12),
  ].map((v) => v.add(tb)))
  const tg = new THREE.TubeGeometry(curve, 24, breed.tailRadius, 10, false)
  const tail = part(tg, 'tail', tb, body, bodyPivot)
  const tipG = sphere(breed.tailRadius, 10, 8)
  tipG.translate(0, tb.y + 0.5, tb.z - 0.12)
  part(tipG, 'tail', tb, tail, tb)

  const neckAnchor = new THREE.Group()
  neckAnchor.position.set(0, bodyY + 0.1, 0.17 * breed.bodyScale).sub(bodyPivot)
  neckAnchor.scale.setScalar(breed.bodyScale)
  body.add(neckAnchor)

  // 合併會一起動的零件：頭部（含耳朵、嘴、鼻、腮紅）、每隻眼睛、尾巴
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
