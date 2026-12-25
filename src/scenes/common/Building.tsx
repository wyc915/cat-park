import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { glowMats } from './SceneLighting'

/** 招牌圖示（不放文字） */
export type BuildingIcon = 'home' | 'clock' | 'book' | 'letter' | 'telescope' | 'cup' | 'basket' | 'fruit' | 'scissors' | 'hanger' | 'chair' | 'bowl' | 'moon' | 'flower' | 'bread' | 'icecream' | 'camera' | 'cross' | 'star' | 'leaf' | 'bath' | 'fish'

export interface BuildingStyle {
  miniature?: boolean
  w: number
  d: number
  h: number
  wall: string
  roof: string
  trim: string
  door: string
  icon: BuildingIcon
  /** 徽章底色（預設奶油白） */
  badge?: string
  awning?: [string, string]
  chimney?: boolean
  /** 鐘樓（鎮公所） */
  tower?: boolean
  /** 圓頂顏色（天文台） */
  dome?: string
  /** 窗台花箱，預設有 */
  flowers?: boolean
  /** 屋頂形狀：人字（預設）、陡人字、四坡、復折、平頂、圓拱、穀倉 */
  roofType?: 'gable' | 'steep' | 'hip' | 'mansard' | 'flat' | 'round' | 'barn'
  /** 窗型：拱窗（預設）或大片玻璃櫥窗 */
  windows?: 'arch' | 'wide'
  /** 門型：拱門（預設）、穀倉門、雙開門 */
  doorStyle?: 'arch' | 'barn' | 'double'
  /** 門面的小特徵 */
  extras?: Extra[]
}

export type Extra = 'terrace' | 'mailbox' | 'crates' | 'lanterns' | 'pole' | 'turret' | 'columns' | 'upper' | 'planks' | 'ac' | 'noren' | 'flowerstand' | 'breads' | 'cone' | 'tripod' | 'clinic' | 'observatory' | 'glass' | 'steam' | 'nets'

// ── 軟陶材質（依顏色快取） ──
const clayCache = new Map<string, THREE.MeshStandardMaterial>()
export function clay(color: string) {
  let m = clayCache.get(color)
  if (!m) {
    m = new THREE.MeshStandardMaterial({ color, roughness: 0.9, metalness: 0 })
    m.userData.clay = true
    clayCache.set(color, m)
  }
  return m
}

export type V3 = [number, number, number]
const _q = new THREE.Quaternion()
const _e = new THREE.Euler()

/** 把一堆零件依材質合併成少數幾個網格（靜態建築，省 draw call） */
export class Kit {
  parts = new Map<THREE.Material, THREE.BufferGeometry[]>()
  base = new THREE.Matrix4()

  add(g: THREE.BufferGeometry, mat: THREE.Material, pos: V3 = [0, 0, 0], rot: V3 = [0, 0, 0], scale: V3 = [1, 1, 1]) {
    const local = new THREE.Matrix4().compose(new THREE.Vector3(...pos), _q.setFromEuler(_e.set(...rot)), new THREE.Vector3(...scale))
    const geo = g.index ? g.toNonIndexed() : g.clone()
    g.dispose()
    geo.applyMatrix4(this.base.clone().multiply(local))
    for (const k of Object.keys(geo.attributes)) if (k !== 'position' && k !== 'normal') geo.deleteAttribute(k)
    geo.clearGroups()
    const list = this.parts.get(mat) ?? []
    list.push(geo)
    this.parts.set(mat, list)
  }
  c(g: THREE.BufferGeometry, color: string, pos?: V3, rot?: V3, scale?: V3) {
    this.add(g, clay(color), pos, rot, scale)
  }
  /** 在區域座標系裡擺零件 */
  group(pos: V3, rot: V3, s: number, fn: () => void) {
    const save = this.base
    this.base = save.clone().multiply(new THREE.Matrix4().compose(new THREE.Vector3(...pos), _q.setFromEuler(_e.set(...rot)), new THREE.Vector3(s, s, s)))
    fn()
    this.base = save
  }
  build() {
    const root = new THREE.Group()
    for (const [mat, list] of this.parts) {
      const g = mergeGeometries(list, false)
      list.forEach((q) => q.dispose())
      if (!g) continue
      const mesh = new THREE.Mesh(g, mat)
      mesh.castShadow = true
      mesh.receiveShadow = true
      root.add(mesh)
    }
    return root
  }
}

// ── 基本形狀 ──
export const rbox = (w: number, h: number, d: number, r = 0.06) => new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2 - 0.001, h / 2 - 0.001, d / 2 - 0.001))
export const sphere = (r: number, ws = 18, hs = 12) => new THREE.SphereGeometry(r, ws, hs)
export const cyl = (rt: number, rb: number, h: number, seg = 24) => new THREE.CylinderGeometry(rt, rb, h, seg)
export const torus = (r: number, t: number, arc = Math.PI * 2) => new THREE.TorusGeometry(r, t, 10, 28, arc)
export const extrude = (shape: THREE.Shape, depth: number, bevel = 0.03) =>
  new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2, curveSegments: 18 })
/** 拱形（下方平、上方半圓），底邊在 y=0，往 +z 擠出 */
export function arch(w: number, h: number, depth: number, bevel = 0.03) {
  const s = new THREE.Shape()
  const r = w / 2
  s.moveTo(-r, 0)
  s.lineTo(r, 0)
  s.lineTo(r, h - r)
  s.absarc(0, h - r, r, 0, Math.PI, false)
  s.lineTo(-r, 0)
  return extrude(s, depth, bevel)
}
/** 圓角石板（底面在 y=0） */
export function slab(w: number, d: number, h: number, r: number) {
  const x = w / 2 - r,
    z = d / 2 - r
  const s = new THREE.Shape()
  s.absarc(x, z, r, 0, Math.PI / 2, false)
  s.absarc(-x, z, r, Math.PI / 2, Math.PI, false)
  s.absarc(-x, -z, r, Math.PI, Math.PI * 1.5, false)
  s.absarc(x, -z, r, Math.PI * 1.5, Math.PI * 2, false)
  s.closePath()
  return new THREE.ExtrudeGeometry(s, { depth: h - 0.05, bevelSize: 0.05, bevelOffset: -0.05, bevelThickness: 0.05, bevelSegments: 2, curveSegments: 8 }).rotateX(-Math.PI / 2)
}
export const shade = (c: string, f: number) => '#' + new THREE.Color(c).multiplyScalar(f).getHexString()
export const tri = (pts: [number, number][]) => new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)))

const STONE = '#e7ddcc'
const WOOD = '#c99a74'
const INK = '#5d4c45'
const CREAM = '#fffaf0'
const FLOWERS = ['#f29aa8', '#ffd27a', '#ffffff', '#f6a98a']

// ── 圖示（設計在半徑 0.5 的圓內，面向 +z） ──
export function drawIcon(k: Kit, icon: BuildingIcon) {
  switch (icon) {
    case 'home': {
      // 貓掌
      const c = '#e98e7c'
      k.c(sphere(0.2), c, [0, -0.1, 0.05], [0, 0, 0], [1.15, 0.95, 0.45])
      for (const [x, y] of [[-0.22, 0.1], [-0.08, 0.23], [0.08, 0.23], [0.22, 0.1]]) k.c(sphere(0.085), c, [x, y, 0.04], [0, 0, 0], [1, 1.15, 0.5])
      break
    }
    case 'clock': {
      k.c(rbox(0.06, 0.26, 0.04, 0.02), INK, [0, 0.11, 0.03])
      k.c(rbox(0.2, 0.06, 0.04, 0.02), INK, [0.08, 0, 0.03])
      k.c(sphere(0.05), '#e98e7c', [0, 0, 0.04], [0, 0, 0], [1, 1, 0.6])
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2
        k.c(sphere(0.035), INK, [Math.sin(a) * 0.34, Math.cos(a) * 0.34, 0.02], [0, 0, 0], [1, 1, 0.5])
      }
      break
    }
    case 'book': {
      k.c(rbox(0.82, 0.56, 0.05, 0.02), '#f9bc52', [0, -0.02, 0.02])
      for (const sx of [-1, 1]) {
        k.c(rbox(0.37, 0.48, 0.06, 0.02), CREAM, [sx * 0.18, 0.01, 0.08], [0, -sx * 0.3, 0])
        for (const y of [0.12, 0.0, -0.12]) k.c(rbox(0.22, 0.03, 0.02, 0.008), '#c8c2dc', [sx * 0.18, y, 0.13], [0, -sx * 0.3, 0])
      }
      break
    }
    case 'letter': {
      k.c(rbox(0.72, 0.48, 0.06, 0.04), '#ffffff', [0, 0, 0.04])
      k.c(extrude(tri([[-0.34, 0.22], [0.34, 0.22], [0, -0.04]]), 0.02, 0.01), '#f3c98a', [0, 0, 0.07])
      k.c(sphere(0.07), '#e9786a', [0, -0.03, 0.11], [0, 0, 0], [1, 1, 0.5])
      break
    }
    case 'telescope': {
      k.c(cyl(0.085, 0.12, 0.62), '#6f8fc4', [0.02, 0.1, 0.08], [0, 0, -0.95])
      k.c(cyl(0.13, 0.13, 0.06), '#f3d58a', [0.27, 0.27, 0.08], [0, 0, -0.95])
      k.c(cyl(0.025, 0.025, 0.42), '#f5ae41', [-0.08, -0.2, 0.06], [0, 0, 0.35])
      k.c(cyl(0.025, 0.025, 0.42), '#f5ae41', [0.1, -0.2, 0.06], [0, 0, -0.35])
      k.c(sphere(0.055), '#f6d77a', [-0.27, 0.27, 0.05], [0, 0, 0], [1, 1, 0.5])
      break
    }
    case 'cup': {
      k.c(cyl(0.3, 0.27, 0.04), '#f2e6d6', [0, -0.24, 0.1])
      k.c(cyl(0.2, 0.15, 0.3), '#ec8f7c', [0, -0.06, 0.12])
      k.c(torus(0.09, 0.03), '#ec8f7c', [0.21, -0.04, 0.12])
      k.c(sphere(0.05), '#ffffff', [-0.06, 0.2, 0.1], [0, 0, 0], [1, 1.4, 0.6])
      k.c(sphere(0.045), '#ffffff', [0.06, 0.28, 0.1], [0, 0, 0], [1, 1.4, 0.6])
      break
    }
    case 'basket':
    case 'fruit': {
      const bowl = new THREE.SphereGeometry(0.3, 20, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2)
      if (icon === 'fruit') {
        k.c(sphere(0.12), '#ec6a5c', [-0.15, 0.02, 0.1])
        k.c(sphere(0.12), '#f4a640', [0.12, 0.03, 0.1])
        k.c(sphere(0.11), '#a5cf6e', [-0.01, 0.12, 0.06])
        k.c(sphere(0.04), '#7aa850', [-0.12, 0.15, 0.14])
      } else {
        k.c(rbox(0.12, 0.2, 0.06, 0.03), '#8fcfb0', [-0.08, 0.05, 0.08], [0, 0, 0.2])
        k.c(sphere(0.09), '#f4a640', [0.1, 0.03, 0.09])
      }
      k.c(torus(0.22, 0.03, Math.PI), '#b8804a', [0, 0, 0.1])
      k.c(bowl, '#d9a066', [0, 0, 0.1], [0, 0, 0], [1, 0.85, 0.6])
      k.c(rbox(0.62, 0.06, 0.2, 0.03), '#b8804a', [0, 0, 0.1])
      break
    }
    case 'scissors': {
      for (const sx of [-1, 1]) {
        k.c(torus(0.1, 0.035), '#ffbd49', [sx * 0.13, -0.2, 0.06])
        k.c(rbox(0.07, 0.48, 0.04, 0.03), '#ffbe5a', [sx * 0.04, 0.09, 0.07], [0, 0, sx * 0.3])
      }
      k.c(sphere(0.04), INK, [0, -0.02, 0.1])
      break
    }
    case 'hanger': {
      k.c(torus(0.07, 0.025, Math.PI * 1.3), '#f5ae41', [0, 0.25, 0.06], [0, 0, -0.3])
      k.c(cyl(0.025, 0.025, 0.12), '#f5ae41', [0, 0.13, 0.06])
      for (const sx of [-1, 1]) k.c(rbox(0.44, 0.05, 0.04, 0.02), '#f5ae41', [sx * 0.18, -0.01, 0.06], [0, 0, sx * -0.5])
      k.c(rbox(0.74, 0.05, 0.04, 0.02), '#f5ae41', [0, -0.11, 0.06])
      break
    }
    case 'chair': {
      // 木椅正面轉 45 度、微微俯視；前後壓得很扁、貼著牌面，從哪個視角看都在正中間
      const c = '#b9804f'
      const lite = '#d09a66'
      const save = k.base
      k.base = save.clone().multiply(new THREE.Matrix4().makeTranslation(0.05, -0.012, 0.045)).multiply(new THREE.Matrix4().makeScale(0.86, 0.86, 0.07))
      k.group([0, 0, 0], [0.42, 0, 0], 1, () => k.group([0, 0, 0], [0, Math.PI / 4, 0], 1, () => {
        const s = 0.19
        for (const x of [-1, 1]) {
          k.c(rbox(0.075, 0.3, 0.075, 0.03), c, [x * s, -0.21, s]) // 前腳
          k.c(rbox(0.075, 0.76, 0.075, 0.03), c, [x * s, 0.02, -s]) // 後腳連椅背
        }
        k.c(rbox(0.47, 0.085, 0.47, 0.035), lite, [0, -0.05, 0]) // 椅面
        k.c(rbox(0.4, 0.1, 0.4, 0.048), '#8cc47a', [0, 0.03, 0.02]) // 坐墊
        k.c(rbox(0.48, 0.14, 0.08, 0.038), lite, [0, 0.36, -s]) // 椅背
        k.c(rbox(0.4, 0.08, 0.06, 0.028), lite, [0, 0.19, -s])
      }))
      k.base = save
      break
    }
    case 'bowl': {
      const bowl = new THREE.SphereGeometry(0.3, 20, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2)
      k.c(bowl, '#ec8f7c', [0, -0.02, 0.1], [0, 0, 0], [1, 0.8, 0.5])
      k.c(sphere(0.27), '#f6e3b4', [0, -0.02, 0.1], [0, 0, 0], [1, 0.2, 0.5])
      k.c(cyl(0.02, 0.02, 0.6), '#f5ae41', [0.08, 0.17, 0.12], [0, 0, -0.9])
      k.c(cyl(0.02, 0.02, 0.6), '#f5ae41', [0.13, 0.12, 0.14], [0, 0, -0.95])
      break
    }
    case 'moon': {
      const s = new THREE.Shape()
      s.absarc(-0.04, 0, 0.3, 1.2, Math.PI * 2 - 1.2, false)
      s.absarc(0.09, 0, 0.25, 4.66, 1.62, true)
      k.c(extrude(s, 0.05, 0.02), '#f6d77a', [0, 0, 0.04])
      k.c(sphere(0.05), '#f6d77a', [0.24, 0.22, 0.05], [0, 0, 0], [1, 1, 0.5])
      k.c(sphere(0.035), '#f6d77a', [0.3, -0.05, 0.05], [0, 0, 0], [1, 1, 0.5])
      break
    }
    case 'flower': {
      k.c(cyl(0.025, 0.025, 0.42), '#7aa850', [0, -0.16, 0.06])
      k.c(sphere(0.08), '#9ccc8a', [0.1, -0.18, 0.06], [0, 0, -0.6], [1.6, 0.6, 0.5])
      for (const a of [-0.5, 0, 0.5]) k.c(sphere(0.12), '#f29aa8', [Math.sin(a) * 0.08, 0.12, 0.07 - Math.abs(a) * 0.04], [0, 0, a], [0.7, 1.2, 0.6])
      break
    }
    case 'camera': {
      k.c(rbox(0.66, 0.42, 0.16, 0.08), '#5d6a7a', [0, -0.06, 0.05])
      k.c(rbox(0.22, 0.12, 0.12, 0.04), '#5d6a7a', [-0.16, 0.2, 0.04])
      k.c(cyl(0.16, 0.16, 0.12, 24), '#3c4552', [0, -0.06, 0.13], [Math.PI / 2, 0, 0])
      k.c(cyl(0.09, 0.09, 0.05, 20), '#8fc4f0', [0, -0.06, 0.2], [Math.PI / 2, 0, 0])
      k.c(sphere(0.045), '#f2c94c', [0.22, 0.08, 0.12], [0, 0, 0], [1, 1, 0.5])
      break
    }
    case 'cross': {
      const c = '#f08a9a'
      k.c(rbox(0.2, 0.6, 0.12, 0.06), c, [0, 0, 0.05])
      k.c(rbox(0.6, 0.2, 0.12, 0.06), c, [0, 0, 0.05])
      break
    }
    case 'star': {
      const pts: [number, number][] = []
      for (let i = 0; i < 10; i++) {
        const a = Math.PI / 2 + (i * Math.PI) / 5
        const r = i % 2 ? 0.17 : 0.4
        pts.push([Math.cos(a) * r, Math.sin(a) * r])
      }
      k.c(extrude(tri(pts), 0.06, 0.03), '#f2c94c', [0, -0.02, 0.02])
      break
    }
    case 'leaf': {
      k.c(cyl(0.03, 0.03, 0.4), '#6a9a48', [0, -0.15, 0.06])
      k.c(sphere(0.15), '#7fbf68', [-0.14, 0.1, 0.06], [0, 0, 0.6], [1.5, 0.75, 0.45])
      k.c(sphere(0.15), '#9ccc8a', [0.14, 0.16, 0.06], [0, 0, -0.6], [1.5, 0.75, 0.45])
      k.c(rbox(0.36, 0.14, 0.1, 0.05), '#e0956c', [0, -0.34, 0.05])
      break
    }
    case 'bath': {
      k.c(new THREE.SphereGeometry(0.3, 20, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), '#6fa8d6', [0, -0.12, 0.05], [0, 0, 0], [1, 0.8, 0.45])
      k.c(rbox(0.64, 0.05, 0.1, 0.02), '#6fa8d6', [0, -0.12, 0.05])
      for (const x of [-0.17, 0, 0.17]) for (let j = 0; j < 3; j++) k.c(sphere(0.045), '#f29aa8', [x + (j % 2 ? 0.04 : -0.04), 0.0 + j * 0.11, 0.06], [0, 0, 0], [1, 1, 0.5])
      break
    }
    case 'fish': {
      k.c(sphere(0.2), '#6fa8d6', [-0.04, 0, 0.06], [0, 0, 0], [1.5, 0.9, 0.45])
      k.c(new THREE.ConeGeometry(0.16, 0.22, 3), '#6fa8d6', [0.33, 0, 0.06], [0, 0, Math.PI / 2], [1, 1, 0.4])
      k.c(sphere(0.04), INK, [-0.2, 0.05, 0.13], [0, 0, 0], [1, 1, 0.5])
      break
    }
    case 'icecream': {
      k.c(new THREE.ConeGeometry(0.15, 0.36, 16), '#e3a35e', [0, -0.2, 0.06], [Math.PI, 0, 0], [1, 1, 0.5])
      k.c(sphere(0.16), '#f4a3b4', [0, 0.04, 0.07], [0, 0, 0], [1, 0.9, 0.55])
      k.c(sphere(0.13), '#8fd3c0', [0.02, 0.23, 0.07], [0, 0, 0], [1, 0.9, 0.55])
      k.c(sphere(0.04), '#d6383f', [0.04, 0.37, 0.08], [0, 0, 0], [1, 1, 0.6])
      break
    }
    case 'bread': {
      const c = '#e3a35e'
      for (let i = -2; i <= 2; i++) k.c(sphere(0.13 - Math.abs(i) * 0.025), c, [i * 0.12, -Math.abs(i) * 0.05, 0.08], [0, 0, i * 0.3], [1, 1.1, 0.7])
      break
    }
  }
}

/** 圓形徽章 + 圖示，中心在原點、面向 +z */
function badge(k: Kit, r: number, icon: BuildingIcon, bg: string, rim: string) {
  k.c(cyl(r, r, 0.12, 32), bg, [0, 0, 0], [Math.PI / 2, 0, 0])
  k.c(torus(r, 0.06), rim, [0, 0, 0.04])
  k.group([0, 0, 0.06], [0, 0, 0], r / 0.5, () => drawIcon(k, icon))
}

// The twelve reference buildings use a centred door so game triggers stay aligned.
function buildMiniature(s: BuildingStyle) {
  const k = new Kit()
  const { w, d, h, wall, roof, door, trim, icon: id } = s
  const f = d / 2,
    a = w / 2,
    gold = '#f9b849',
    green = '#aed237',
    pink = '#ff819e',
    pi = Math.PI
  const box = (x: number, y: number, z: number, width: number, height: number, depth: number, c: string, r = 0.055, rz = 0) =>
    k.c(
      new RoundedBoxGeometry(width, height, depth, 1, Math.min(r, width * 0.48, height * 0.48, depth * 0.48)),
      c,
      [x, y, z],
      [0, 0, rz],
    )
  const ball = (x: number, y: number, z: number, r: number, c: string, scale: V3 = [1, 1, 1], rz = 0) =>
    k.c(sphere(r, 16, 12), c, [x, y, z], [0, 0, rz], scale)
  const icon = (y: number, size: number, z = f + 0.22, kind = id) => k.group([0, y, z], [0, 0, 0], size, () => drawIcon(k, kind))
  const rim = (y: number, width: number, depth: number, c: string) => {
    for (const t of [-1, 1]) {
      box(0, y, (t * (depth - 0.27)) / 2, width, 0.33, 0.27, c, 0.075)
      box((t * (width - 0.27)) / 2, y, 0, 0.27, 0.33, depth - 0.34, c, 0.075)
    }
  }
  /** 兩點之間的圓桿 */
  const beam = (p: V3, q: V3, r: number, c: string) => {
    const A = new THREE.Vector3(...p),
      B = new THREE.Vector3(...q)
    const e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize()))
    const m = A.clone().add(B).multiplyScalar(0.5)
    k.c(cyl(r, r, A.distanceTo(B), 8), c, [m.x, m.y, m.z], [e.x, e.y, e.z])
  }
  /** 半圓（平邊在 y=0） */
  const fan = (r: number) => {
    const q = new THREE.Shape()
    q.absarc(0, 0, r, 0, pi, false)
    q.closePath()
    return q
  }
  /** 壁燈 */
  const wallLamp = (x: number, y: number, z: number) => {
    box(x, y + 0.02, z - 0.2, 0.1, 0.1, 0.36, INK, 0.04)
    k.add(cyl(0.17, 0.12, 0.36, 4).rotateY(pi / 4), glowMats.bulb, [x, y, z])
    k.c(new THREE.ConeGeometry(0.25, 0.17, 4).rotateY(pi / 4), INK, [x, y + 0.27, z])
    for (const v of [0.18, -0.19]) k.c(cyl(v > 0 ? 0.2 : 0.14, v > 0 ? 0.2 : 0.14, 0.05, 4).rotateY(pi / 4), INK, [x, y + v, z])
    ball(x, y + 0.38, z, 0.05, INK)
  }
  const civic = id === 'clock' || id === 'book'
  const shop = !!s.awning || id === 'basket'
  // 圓角石板地基，門前鋪一排磚縫
  k.c(slab(w + 1.32, d + 1.76, 0.17, 0.62), '#ffdfd0', [0, -0.045, 0.27])
  for (let x = -Math.floor(a); x <= a; x++) box(x, 0.124, f + 0.62, 0.035, 0.012, 1.02, '#f3c5b1', 0.005)
  box(0, 0.124, f + 0.74, w + 0.9, 0.012, 0.035, '#f3c5b1', 0.005)
  box(0, h / 2 + 0.14, 0, w, h, d, wall, 0.17)
  box(0, 0.29, 0, w + 0.1, 0.28, d + 0.1, shade(wall, 0.92))
  box(0, h + 0.1, 0, w + 0.36, 0.28, d + 0.36, trim, 0.095)
  box(0, h + 0.29, 0, w + 0.29, 0.17, d + 0.29, roof)
  for (const t of [-1, 1]) {
    box(t * (a - 0.14), h / 2, f - 0.06, 0.22, h - 0.14, 0.24, trim)
    // Muntins are in the same coordinate system on the side and front walls.
    const windowPane = (x: number, y: number, width: number, height: number, round: boolean) => {
      if (round) {
        k.c(arch(width, height, 0.1), trim, [x, y - height / 2, -0.02])
        k.add(arch(width - 0.2, height - 0.21, 0.04, 0.012), glowMats.window, [x, y - height / 2 + 0.115, 0.095])
      } else {
        box(x, y, 0, width, height, 0.18, trim)
        k.add(rbox(width - 0.18, height - 0.18, 0.07, 0.028), glowMats.window, [x, y, 0.085])
      }
      box(x, y, 0.154, 0.064, height - 0.08, 0.075, trim)
      for (const v of height > 1.6 ? [-0.16, 0.16] : [0]) box(x, y + v * height, 0.154, width - 0.13, 0.063, 0.08, trim)
      box(x, y - height / 2, 0.07, width + 0.12, 0.11, 0.26, trim)
    }
    for (const y of civic ? [1.49, 3.99] : [1.87]) {
      const height = civic ? 1.28 : 2.04
      if (shop) {
        // 櫥窗：暖色內裡＋往外凸的厚框，商品擺在裡面
        const cx = (t * (a + 1)) / 2,
          ww = a - 1.22,
          cold = id === 'basket',
          fc = cold ? '#e4e0da' : trim
        box(cx, 1.92, f + 0.03, ww, 1.94, 0.05, cold ? '#a9bfcc' : id === 'flower' ? '#dcb27e' : '#ffe0a6', 0.02)
        for (const u of [-1, 1]) box(cx + (u * ww) / 2, 1.92, f + 0.24, 0.15, 2.02, 0.5, fc)
        box(cx, 0.98, f + 0.26, ww + 0.2, 0.17, 0.58, fc)
        box(cx, 2.89, f + 0.22, ww + 0.15, 0.16, 0.46, fc)
        if (['cup', 'fruit', 'scissors', 'flower'].includes(id))
          for (const u of id === 'fruit' ? [-0.28, 0.28] : [0]) {
            k.c(cyl(0.014, 0.014, 0.3, 6), INK, [cx + u * ww, 2.7, f + 0.28])
            k.add(sphere(0.09, 12, 8), glowMats.bulb, [cx + u * ww, 2.46, f + 0.28])
            k.c(new THREE.ConeGeometry(0.2, 0.17, 18, 1, false), gold, [cx + u * ww, 2.57, f + 0.28])
          }
        if (id === 'cup') {
          k.c(cyl(0.36, 0.36, 0.07), WOOD, [cx, 1.56, f + 0.28], undefined, [1, 1, 0.6])
          k.c(cyl(0.05, 0.11, 0.48), shade(WOOD, 0.85), [cx, 1.3, f + 0.28])
          k.c(cyl(0.075, 0.055, 0.12), trim, [cx - 0.1, 1.65, f + 0.3])
          ball(cx + 0.15, 1.64, f + 0.28, 0.075, pink)
        }
        if (id === 'scissors') {
          k.c(arch(0.82, 1.05, 0.05, 0.02), gold, [cx, 1.28, f + 0.05])
          k.add(arch(0.62, 0.87, 0.03, 0.01), glowMats.window, [cx, 1.36, f + 0.11])
        }
        if (id === 'flower')
          for (const u of [-1, 0, 1]) {
            k.c(cyl(0.17, 0.13, 0.3), u ? '#f4c783' : trim, [cx + u * 0.45, 1.2, f + 0.3])
            for (const q of [-0.5, 0, 0.5]) {
              beam([cx + u * 0.45, 1.3, f + 0.3], [cx + u * 0.45 + q * 0.26, 1.72 - Math.abs(q) * 0.2, f + 0.32], 0.022, '#7fb13c')
              ball(cx + u * 0.45 + q * 0.28, 1.8 - Math.abs(q) * 0.2, f + 0.33, 0.1, [pink, '#ffd566', '#fff1de'][u + 1], [0.85, 1.25, 0.85])
            }
          }
      } else
        k.group([0, 0, f], [0, 0, 0], 1, () =>
          windowPane((t * (a + 1)) / 2, y, a - 1.43, height, id === 'star'),
        )
      k.group([t * a, 0, 0], [0, (t * pi) / 2, 0], 1, () => {
        for (const offset of [-1, 1]) windowPane(offset * d * 0.21, y, 1.24, height, shop || id === 'star')
      })
    }
    if (civic && t === 1) box(0, 2.97, 0, w + 0.13, 0.14, d + 0.13, trim)
    if (id === 'fruit' || id === 'basket' || id === 'bread') {
      const cx = (t * (a + 1)) / 2
      for (let shelf = 0; shelf < 2; shelf++) {
        const y = 1.06 + shelf * 0.82
        box(cx, y, f + 0.25, a - 1.3, 0.09, 0.4, trim)
        const n = id === 'fruit' ? 5 : 3
        for (let i = 0; i < n; i++) {
          const px = cx + ((i - (n - 1) / 2) * (a - 1.56)) / n
          if (id === 'basket')
            {
            // 盒裝與瓶裝商品
            if (shelf && t > 0) {
              k.c(cyl(0.1, 0.12, 0.34), '#fffaf2', [px, y + 0.22, f + 0.26])
              k.c(cyl(0.055, 0.08, 0.13), ['#6fb7e8', '#ff9aa8', '#8fd0a0'][i], [px, y + 0.44, f + 0.26])
            } else
              for (const u of [0, 1])
                box(px, y + 0.17 + u * 0.23, f + 0.25, 0.33, 0.21, 0.26, ['#ffa281', '#a4dcc4', '#f8d77f', '#8fbdf0', '#ffb3c0'][(i + shelf + u * 2) % 5], 0.04)
          } else if (id === 'bread') {
            // 長麵包：上面劃三刀
            const up = shelf === 1 && i === 1
            ball(px, y + (up ? 0.32 : 0.2), f + 0.27, 0.17, shelf ? '#f7b65c' : '#e89a47', up ? [0.8, 1.75, 0.9] : [1.42, 0.95, 1], up ? 0.16 : 0)
            for (const u of [-1, 0, 1])
              box(px + (up ? 0 : u * 0.12), y + (up ? 0.32 + u * 0.15 : 0.3), f + (up ? 0.41 : 0.38), 0.035, 0.13, 0.04, '#ffe0a0', 0.015, up ? 1 : 0.5)
          }
          else ball(px, y + 0.21, f + 0.27, 0.17, ['#f26356', '#ffae41', '#a2ca45', '#f8d347'][shelf + (t > 0 ? 2 : 0)])
        }
      }
    } else if (id === 'hanger') {
      const x = (t * (a + 1)) / 2,
        col = t === 1 ? pink : '#839ed6'
      k.c(cyl(0.04, 0.16, 0.34), WOOD, [x, 1.22, f + 0.29])
      k.c(cyl(0.188, 0.36, 0.54), col, [x, 1.64, f + 0.29])
      box(x, 2.03, f + 0.29, 0.42, 0.42, 0.25, t === 1 ? pink : trim, 0.093)
      for (const dir of [-1, 1]) box(x + dir * 0.264, 2.047, f + 0.29, 0.169, 0.351, 0.22, trim, 0.069, dir * 0.35)
      ball(x, 2.29, f + 0.29, 0.11, gold)
    } else if (id === 'scissors') {
      const x = (t * (a + 1)) / 2
      box(x, 1.38, f + 0.36, 0.52, 0.13, 0.4, pink)
      box(x, 1.6, f + 0.27, 0.48, 0.42, 0.14, pink, 0.065)
      for (const u of [-1, 1]) box(x + u * 0.27, 1.5, f + 0.38, 0.08, 0.07, 0.3, shade(pink, 0.85), 0.03)
      k.c(cyl(0.06, 0.14, 0.3), '#a39a9c', [x, 1.18, f + 0.36])
    }
    if (id === 'fruit') {
      for (const n of [0, 1]) {
        const x = t * (1.86 + n * 1.14)
        box(x, 0.5, f + 0.57, 1.13, 0.68, 0.83, WOOD)
        box(x, 0.83, f + 0.57, 1.17, 0.13, 0.87, '#f3bc77')
        for (let j = -1; j <= 1; j++)
          for (const dz of [-0.18, 0.18])
            ball(
              x + j * 0.326,
              1.02 + dz * 0.24,
              f + 0.57 + dz,
              0.184,
              ['#f1635a', '#ff9e42', '#f8d347', '#99c437'][n + (t === 1 ? 2 : 0)],
            )
      }
    } else if (shop || id === 'home') {
      const x = t * (a - 0.86)
      box(x, 0.44, f + 0.4, 1.27, 0.58, 0.64, '#f4c783', 0.08)
      box(x, 0.71, f + 0.4, 1.38, 0.12, 0.75, trim)
      for (let i = -1; i <= 1; i++) {
        const px = x + i * 0.36
        if (id === 'basket') box(px, 0.96, f + 0.4, 0.39, 0.51, 0.46, green, 0.1)
        else {
          ball(px, 0.84, f + 0.42, 0.24, green, [0.91, 1.16, 1])
          ball(px, 1.08 + 0.08 * (i === 0 ? 1 : 0), f + 0.48, 0.16, [pink, '#fff7cd', '#ffd566'][i + 1], [
            1,
            id === 'flower' ? 1.46 : 1,
            1,
          ])
        }
      }
    } else if (id !== 'letter' || t === -1) {
      box(t * (a - 0.4), 0.49, f + 0.46, 0.78, 0.76, 0.74, green, 0.13)
      box(t * (a - 1.1), 0.42, f + 0.4, 0.58, 0.6, 0.6, shade(green, 1.04), 0.11)
      box(t * (a + 0.32), 0.45, 0.6, 0.5, 0.68, 0.7, green, 0.12)
    }
  }
  // Portal and steps
  for (let i = 0; i < 3; i++) box(0, 0.175 + 0.102 * i, f + 0.49 - i * 0.14, 2.08 - 0.12 * i, 0.13, 0.86 - 0.16 * i, trim)
  if (id === 'basket') {
    // 便利商店：灰框玻璃自動門
    box(0, 1.6, f + 0.12, 2.2, 2.5, 0.3, '#e4e0da', 0.07)
    for (const t of [-1, 1]) {
      k.add(rbox(0.9, 2.02, 0.06, 0.04), glowMats.window, [t * 0.49, 1.5, f + 0.28])
      for (const u of [-1, 1]) box(t * 0.49 + u * 0.45, 1.5, f + 0.3, 0.07, 2.1, 0.08, '#fbf8f2', 0.03)
      for (const y of [0.47, 2.53]) box(t * 0.49, y, f + 0.3, 0.96, 0.09, 0.08, '#fbf8f2', 0.03)
      box(t * 0.13, 1.45, f + 0.38, 0.06, 0.62, 0.07, '#fbf8f2', 0.025)
    }
    box(0, 2.76, f + 0.36, 2.5, 0.2, 0.62, '#fbf8f2', 0.08)
  } else {
    k.c(arch(1.95, 2.52, 0.19, 0.055), trim, [0, 0.38, f - 0.02])
    k.c(arch(1.48, 2.23, 0.15), door, [0, 0.42, f + 0.1])
  }
  if (['cup', 'hanger', 'bread', 'scissors'].includes(id)) {
    // 門上的扇形氣窗與玻璃格
    k.c(extrude(fan(0.62), 0.04, 0.02), trim, [0, 1.96, f + 0.25])
    k.add(extrude(fan(0.5), 0.03, 0.01), glowMats.window, [0, 2.02, f + 0.3])
    for (const r of [-0.5, 0, 0.5]) box(Math.sin(r) * 0.25, 2.02 + Math.cos(r) * 0.25, f + 0.34, 0.045, 0.5, 0.04, trim, 0.018, -r)
    if (id !== 'scissors')
      for (const t of [-1, 1]) {
        k.add(rbox(0.42, 0.5, 0.05, 0.04), glowMats.window, [t * 0.36, 1.6, f + 0.265])
        box(t * 0.36, 0.84, f + 0.265, 0.42, 0.46, 0.05, shade(door, 1.08), 0.04)
      }
  }
  if (id === 'hanger' || id === 'fruit') for (const t of [-1, 1]) wallLamp(t * 1.14, 2.22, f + (id === 'fruit' ? 0.55 : 0.5))
  if (id === 'letter') {
    // 門上的弧形門楣
    k.c(extrude(fan(1.28), 0.42, 0.06), trim, [0, 2.86, f + 0.02], undefined, [1, 0.46, 1])
    k.c(extrude(fan(1), 0.05, 0.01), shade(trim, 0.93), [0, 2.92, f + 0.5], undefined, [1, 0.4, 1])
  }
  if (id !== 'home' && id !== 'basket') box(0, 1.52, f + 0.264, 0.031, 2.16, 0.035, shade(door, 0.63))
  for (const t of [-1, 1]) {
    if (id === 'basket') continue
    box(t * 0.877, 1.12, f + 0.176, 0.24, 1.53, 0.27, trim)
    for (const y of [0.49, 1.92]) box(t * 0.877, y, f + 0.18, 0.37, 0.22, 0.37, trim)
    if (id !== 'home') box(t * 0.129, 1.22, f + 0.31, 0.07, 0.34, 0.09, gold)
  }
  if (civic) {
    box(0, 4.03, f + 0.08, 1.34, 1.13, 0.15, trim)
    k.add(rbox(1.12, 0.91, 0.09), glowMats.window, [0, 4.03, f + 0.16])
    box(0, 4.03, f + 0.23, 0.074, 0.95, 0.08, trim)
    box(0, 4.03, f + 0.23, 1.14, 0.076, 0.08, trim)
  }
  if (id === 'home') ball(-0.47, 1.28, f + 0.32, 0.105, gold)
  if (id === 'star') icon(1.98, 1.13, f + 0.29)
  if (s.awning) {
    const count = id === 'cup' ? 4 : 9
    for (const t of id === 'cup' ? [-1, 1] : [0]) {
      const span = t ? 1.85 : w - 0.32,
        sw = span / count
      for (let i = 0; i < count; i++) {
        const x = t * 1.94 + (i - (count - 1) / 2) * sw,
          col = s.awning[i % 2]
        k.c(rbox(sw + 0.006, 0.17, 1.02, 0.075), col, [x, h - 0.69, f + 0.42], [0.51, 0, 0])
        box(x, h - 1.03, f + 0.84, sw, 0.43, 0.21, col, 0.099)
        ball(x, h - 1.21, f + 0.84, sw * 0.499, col, [1, 0.67, 0.4])
      }
    }
  }
  // Roof silhouettes
  const top = h + 0.36
  if (['home', 'book', 'hanger'].includes(id)) {
    const rise = id === 'home' ? 1.88 : 1.56,
      theta = Math.atan2(rise, a),
      len = Math.hypot(a, rise)
    k.c(
      extrude(
        tri([
          [-a, 0],
          [a, 0],
          [0, rise],
        ]),
        d,
        0.032,
      ),
      wall,
      [0, top, -f],
    )
    for (const t of [-1, 1]) {
      box(t * a * 0.5, top + rise * 0.5, 0, len + 0.49, 0.26, d + 0.57, roof, 0.116, -t * theta)
      box(t * a * 0.5, top + rise * 0.5, f + 0.29, len + 0.45, 0.235, 0.19, trim, 0.08, -t * theta)
      if (id !== 'home') {
        // 磚瓦：橫向格線＋收邊
        for (const q of [0.22, 0.44, 0.66, 0.88]) box(t * (a * q + 0.07), top + rise * (1 - q) + 0.122, 0, 0.05, 0.045, d + 0.5, shade(roof, 0.82), 0.02, -t * theta)
        box(t * (a + 0.16), top + 0.05, 0, 0.26, 0.2, d + 0.62, shade(roof, 0.94), 0.08, -t * theta)
        box(t * a * 0.5, top + rise * 0.5 + 0.06, -f - 0.22, len + 0.45, 0.28, 0.24, shade(roof, 0.94), 0.08, -t * theta)
      }
      if (id === 'hanger')
        for (const u of [-1, 1]) {
          box(t * (a + 0.08), h + 0.62, u * (f + 0.1), 0.56, 0.86, 0.56, trim, 0.08)
          box(t * (a + 0.08), h + 1.06, u * (f + 0.1), 0.68, 0.13, 0.68, trim, 0.05)
          ball(t * (a + 0.08), h + 1.38, u * (f + 0.1), 0.31, '#fff3df')
        }
      for (let i = -2; i <= 2; i++)
        box(t * (a * 0.5 + 0.07), top + rise * 0.5 + 0.112, (i * d) / 5, len + 0.31, 0.046, 0.056, shade(roof, 0.82), 0.02, -t * theta)
    }
    if (id === 'home') {
      box(1.41, top + 1.57, -0.91, 0.61, 1.68, 0.63, trim)
      box(1.41, top + 2.34, -0.91, 0.78, 0.28, 0.81, trim)
      box(1.41, top + 2.489, -0.91, 0.49, 0.021, 0.48, '#b48c73')
      k.c(arch(1, 0.82, 0.11), trim, [0, top + 0.06, f])
      k.add(arch(0.72, 0.59, 0.07), glowMats.window, [0, top + 0.16, f + 0.123])
      box(0, top + 0.44, f + 0.21, 0.068, 0.61, 0.07, trim)
      // 門廊小屋頂：有山牆、有奶油色封邊
      k.c(extrude(tri([[-1.12, 0], [1.12, 0], [0, 0.63]]), 0.5, 0.02), wall, [0, 2.88, f + 0.1])
      for (const t of [-1, 1]) {
        box(t * 0.61, 3.27, f + 0.29, 1.53, 0.21, 0.92, roof, 0.09, -t * 0.51)
        box(t * 0.61, 3.23, f + 0.77, 1.5, 0.2, 0.14, trim, 0.06, -t * 0.51)
      }
      // 右側凸窗的小紅簷
      k.c(rbox(1.42, 0.15, 0.82, 0.06), roof, [1.86, 3.02, f + 0.32], [0.55, 0, 0])
      for (const u of [-0.45, 0, 0.45]) k.c(rbox(0.045, 0.05, 0.8, 0.02), shade(roof, 0.82), [1.86 + u, 3.09, f + 0.34], [0.55, 0, 0])
      box(1.86, 2.8, f + 0.66, 1.36, 0.1, 0.1, trim)
    } else icon(top + 0.56, 2.13, f + 0.09)
  } else if (id === 'star') {
    const base = top + 0.42
    k.c(cyl(2.23, 2.23, 0.5), roof, [0, top + 0.18, 0])
    k.c(cyl(2.29, 2.29, 0.22, 48), trim, [0, base, 0])
    k.c(new THREE.SphereGeometry(2.12, 40, 18, 0, 2 * pi, 0, pi / 2), '#81acfa', [0, base, 0])
    for (let i = 0; i < 5; i++) k.c(torus(2.119, 0.023, pi), '#577bcc', [0, base, 0], [0, (i * pi) / 5, 0])
    k.c(cyl(0.16, 0.3, 0.9), '#b48ade', [1.3, base + 0.75, 1.5])
    ball(1.3, base + 1.18, 1.5, 0.27, '#b48ade')
    k.group([1.42, base + 1.62, 1.45], [0.3, 0, -0.97], 1.24, () => {
      k.c(cyl(0.48, 0.32, 2.1), trim)
      k.c(cyl(0.53, 0.53, 0.18), trim, [0, 1, 0])
      k.c(cyl(0.409, 0.409, 0.036), '#536ca5', [0, 1.096, 0])
      k.c(cyl(0.445, 0.445, 0.19), '#a67bcc', [0, -0.24, 0])
    })
  } else if (id === 'clock') {
    k.c(new THREE.CylinderGeometry(3.44, 5.06, 1, 4).rotateY(pi / 4), roof, [0, top + 0.49, 0], undefined, [1, 1, 0.71])
    box(0, top + 1.73, 0, 1.88, 2.4, 1.9, wall)
    for (const y of [top + 1, top + 2.85]) box(0, y, 0, 2.16, 0.21, 2.16, trim)
    ball(0, top + 2.9, 0, 1, roof, [1, 0.89, 1])
    ball(0, top + 3.9, 0, 0.2, gold)
    k.c(cyl(0.68, 0.68, 0.12, 36), trim, [0, top + 1.96, 1], [pi / 2, 0, 0])
    icon(top + 1.96, 1.63, 1.07)
    // 屋脊與瓦縫
    const edge = (x: number, z: number, u: number): V3 => [x * (3.58 - 1.15 * u), top - 0.01 + u, z * (2.54 - 0.81 * u)]
    for (const x of [-1, 1]) for (const z of [-1, 1]) beam(edge(x, z, 0), edge(x, z, 1), 0.1, shade(roof, 0.9))
    for (const z of [-1, 1]) for (const x of [-0.66, -0.33, 0.33, 0.66]) beam(edge(x, z, 0.03), edge(x, z, 1), 0.028, shade(roof, 0.84))
    for (const x of [-1, 1]) for (const z of [-0.5, 0, 0.5]) beam(edge(x, z, 0.03), edge(x, z, 1), 0.028, shade(roof, 0.84))
    // 中央山牆與門廊山牆
    k.c(extrude(tri([[-1.5, 0], [1.5, 0], [0, 0.7]]), 0.34, 0.02), wall, [0, top - 0.02, f - 0.08])
    box(0, top - 0.02, f + 0.2, 3.2, 0.17, 0.5, trim)
    k.c(extrude(tri([[-1.1, 0], [1.1, 0], [0, 0.46]]), 0.36, 0.02), wall, [0, 2.98, f + 0.08])
    box(0, 2.94, f + 0.3, 2.5, 0.14, 0.56, trim)
    for (const t of [-1, 1]) box(t * 0.58, 3.24, f + 0.34, 1.36, 0.16, 0.6, trim, 0.06, -t * 0.4)
    for (const t of [-1, 1]) {
      box(t * 1.34, 0.46, f + 0.72, 0.46, 0.74, 0.5, '#ffeadb', 0.07)
      ball(t * 1.34, 1.03, f + 0.72, 0.25, '#fff3df')
      box(t * 1.32, 2.63, f + 0.18, 0.3, 4.96, 0.39, trim)
      // 燕尾旗
      k.c(extrude(tri([[-0.26, 0.78], [0.26, 0.78], [0.26, -0.86], [0, -0.6], [-0.26, -0.86]]), 0.05, 0.02), roof, [t * 1.74, 2.62, f + 0.27])
      box(t * 1.74, 3.41, f + 0.29, 0.69, 0.11, 0.18, gold)
      box(t * 0.76, top + 0.34, f + 0.16, 1.82, 0.24, 0.64, trim, 0.075, -t * 0.45)
    }
  } else if (id === 'flower') {
    rim(top + 0.13, w + 0.24, d + 0.24, roof)
    for (const t of [-1, 1]) {
      ball(t * 0.72, top + 0.61, 0, 0.48, '#94bf36', [0.95, 2.15, 0.6], -t * 0.95)
      ball(t * 0.38, top + 1.52, 0.16, 0.64, pink, [0.84, 1.57, 0.82], -t * 0.48)
    }
    ball(0, top + 1.77, -0.24, 0.67, '#ff6992', [0.95, 1.5, 0.86])
  } else if (id === 'basket' || id === 'letter') {
    const post = id === 'letter',
      width = w - (post ? 1.27 : 0),
      depth = d - (post ? 1.27 : 0)
    box(0, top + 0.4, 0, width, 0.8, depth, roof)
    if (!post) {
      box(0, top + 0.15, 0, w + 0.12, 0.28, d + 0.12, '#ffa641')
      box(0, top + 0.34, 0, w + 0.13, 0.1, d + 0.13, trim)
      box(0, top + 0.8, 0, w - 0.2, 0.05, d - 0.2, '#dcd3cd', 0.02)
      box(1.35, top + 1.16, -0.85, 1.45, 0.77, 1.15, trim)
      for (const y of [1.12, 1.3]) box(1.35, top + y, -0.267, 0.92, 0.082, 0.046, '#9f8b80')
    }
    rim(top + 0.85, width + 0.15, depth + 0.15, trim)
    box(0, top - 0.08, f + 0.2, 2.26, 1.52, 0.39, gold, 0.18)
    box(0, top - 0.08, f + 0.39, 2.02, 1.29, 0.17, trim, 0.081)
    if (post) {
      for (const t of [-1, 1]) box(t * 0.431, top - 0.032, f + 0.5, 1.046, 0.083, 0.075, gold, 0.03, t * 0.54)
      const x = a - 0.68,
        z = f + 0.65
      k.c(cyl(0.38, 0.4, 1.49), '#f26060', [x, 0.97, z])
      k.c(cyl(0.46, 0.46, 0.2), '#ed5255', [x, 1.69, z])
      k.c(cyl(0.43, 0.43, 0.21), INK, [x, 0.226, z])
      box(x, 1.31, z + 0.375, 0.44, 0.107, 0.05, INK)
      box(x, 0.94, z + 0.38, 0.38, 0.24, 0.052, trim)
    } else {
      for (const t of [-1, 1]) {
        box(t * 0.38, top - 0.24, f + 0.53, 0.1, 0.67, 0.1, gold, 0.045, -t * 0.18)
        box(t * 0.16, top + 0.22, f + 0.53, 0.1, 0.55, 0.1, gold, 0.045, t * 0.66)
        box(t * 0.13, top - 0.24, f + 0.53, 0.074, 0.57, 0.1, gold)
      }
      box(0, top + 0.027, f + 0.53, 1.15, 0.105, 0.1, gold)
      box(0, top - 0.53, f + 0.53, 0.78, 0.1, 0.1, gold)
    }
  } else {
    const salon = id === 'scissors',
      bread = id === 'bread',
      radius = salon ? 2.45 : 1.84
    const deep = salon ? d : 1.14
    if (id === 'cup') {
      const K = Math.SQRT2
      k.c(new THREE.CylinderGeometry((a - 0.32) * K, (a + 0.1) * K, 0.72, 4).rotateY(pi / 4), roof, [0, top + 0.34, 0], undefined, [1, 1, (d - 0.64) / (w - 0.64)])
      rim(top + 0.72, w - 0.5, d - 0.55, roof)
      for (const u of [-2.2, -1.5, 1.5, 2.2]) beam([u * 1.12, top + 0.02, f + 0.08], [u, top + 0.68, f - 0.3], 0.03, shade(roof, 0.84))
      for (const u of [-1.4, -0.5, 0.5, 1.4]) beam([a + 0.1, top + 0.02, u * 1.1], [a - 0.3, top + 0.68, u], 0.03, shade(roof, 0.84))
      box(1.75, top + 1.15, -1.25, 0.72, 1.3, 0.72, trim)
      box(1.75, top + 1.82, -1.25, 0.92, 0.26, 0.92, trim)
      box(1.75, top + 1.955, -1.25, 0.52, 0.02, 0.52, '#b48c73')
    } else rim(top + 0.09, w + 0.14, d + 0.13, roof)
    const shape = new THREE.Shape()
    shape.absarc(0, 0, radius, 0, pi, false)
    shape.closePath()
    k.c(extrude(shape, deep, 0.05), roof, [0, top, f - deep + 0.12], undefined, [1, 0.78, 1])
    k.c(torus(radius, 0.136, pi), trim, [0, top, f + 0.16], undefined, [1, 0.78, 1])
    if (salon) k.c(torus(radius, 0.1, pi), trim, [0, top, f - deep + 0.12], undefined, [1, 0.78, 1])
    if (salon) {
      k.group([0, top + 0.78, f + 0.22], [0, 0, -0.92], 2.76, () => drawIcon(k, 'scissors'))
      const x = a - 0.11
      for (let j = 0; j < 9; j++)
        k.c(cyl(0.19, 0.19, 0.178), ['#fff8ee', '#f7717b', '#fff8ee', '#739cd3'][j % 4], [x, 1.43 + 0.155 * j, f + 0.34], [0, 0, 0.27])
      for (const y of [1.27, 2.86]) ball(x, y, f + 0.34, 0.24, gold)
    } else if (bread) {
      for (let j = -3; j <= 3; j++)
        ball(
          j * 0.313,
          top + 0.71 - j * j * 0.061,
          f + 0.33,
          0.414 - 0.049 * Math.abs(j),
          j % 2 ? '#ffb348' : '#ffca63',
          [1, 1.34, 1],
          -j * 0.3,
        )
    } else if (id === 'cup') {
      k.c(cyl(0.83, 0.83, 0.2), '#bb7547', [0, top + 0.41, f + 0.26], [pi / 2, 0, 0])
      k.c(torus(0.84, 0.09), trim, [0, top + 0.41, f + 0.36])
      k.c(cyl(0.49, 0.31, 0.56), trim, [0, top + 0.43, f + 0.64])
      k.c(cyl(0.405, 0.405, 0.03), '#a8683b', [0, top + 0.72, f + 0.64])
      k.c(torus(0.2, 0.064), trim, [0.46, top + 0.47, f + 0.64])
      k.c(cyl(0.51, 0.51, 0.09), trim, [1.76, 0.84, f + 1.06])
      k.c(cyl(0.08, 0.15, 0.76), WOOD, [1.76, 0.47, f + 1.06])
      for (const t of [-1, 1]) {
        const x = 1.76 + t * 0.68
        k.c(cyl(0.29, 0.29, 0.58), WOOD, [x, 0.41, f + 1.02])
        ball(x, 0.72, f + 1.02, 0.32, roof, [1, 0.32, 1])
        ball(x + 0.19 * t, 0.93, f + 0.92, 0.3, roof, [0.41, 1.14, 1])
      }
    } else {
      icon(top + 0.56, 2.47, f + 0.23)
      // 香蕉與葡萄
      for (const u of [0, 1, 2]) ball(0.12 + u * 0.13, top + 1.02 - u * 0.03, f + 0.42 + u * 0.02, 0.1, '#ffd84f', [0.8, 2.4, 0.8], -0.35 - u * 0.2)
      for (const [x, y] of [[0.56, 0.86], [0.7, 0.8], [0.6, 0.7], [0.73, 0.64], [0.64, 0.55]]) ball(x, top + y, f + 0.58, 0.1, '#a98be0')
    }
  }
  return k.build()
}

export function buildBuilding(s: BuildingStyle) {
  if(s.miniature) return buildMiniature(s)
  const k = new Kit()
  const front = s.d / 2
  const half = s.d / 2
  const top = s.h + 0.2
  const bg = s.badge ?? CREAM
  const ex = new Set(s.extras ?? [])
  const roofType = s.dome ? 'dome' : s.roofType ?? 'gable'

  // 地基、牆、牆頂飾帶
  k.c(rbox(s.w + 0.44, 0.24, s.d + 0.44, 0.1), STONE, [0, 0.12, 0])
  k.c(rbox(s.w, s.h, s.d, 0.24), s.wall, [0, s.h / 2 + 0.2, 0])
  if (roofType !== 'flat') k.c(rbox(s.w + 0.14, 0.18, s.d + 0.14, 0.08), s.trim, [0, top - 0.05, 0])

  /** 招牌放在哪：位置、往後仰的角度、半徑 */
  let sign: { pos: V3; tilt: number; r: number } | null = null

  const gable = (th: number) => {
    const rise = half * Math.tan(th)
    const ridgeY = top + rise
    const over = 0.38
    const T = 0.3
    const slabW = (half + over) / Math.cos(th)
    const tile = shade(s.roof, 0.9)
    k.c(extrude(tri([[-half + 0.08, 0], [half - 0.08, 0], [0, rise - 0.02]]), s.w - 0.16, 0), s.wall, [-(s.w - 0.16) / 2, top - 0.02, 0], [0, Math.PI / 2, 0])
    for (const sz of [-1, 1]) {
      const dz = sz * Math.cos(th)
      const dy = -Math.sin(th)
      const nz = sz * Math.sin(th)
      const ny = Math.cos(th)
      k.c(rbox(s.w + 0.8, T, slabW, 0.13), s.roof, [0, ridgeY + dy * slabW * 0.5 + ny * T * 0.5, dz * slabW * 0.5 + nz * T * 0.5], [sz * th, 0, 0])
      for (const f of [0.36, 0.68]) k.c(cyl(0.06, 0.06, s.w + 0.7, 10), tile, [0, ridgeY + dy * slabW * f + ny * T, dz * slabW * f + nz * T], [0, 0, Math.PI / 2])
      k.c(cyl(0.12, 0.12, s.w + 0.84, 12), tile, [0, ridgeY + dy * slabW + ny * T * 0.5, dz * slabW + nz * T * 0.5], [0, 0, Math.PI / 2])
    }
    k.c(cyl(0.17, 0.17, s.w + 0.86, 16), s.roof, [0, ridgeY + T * 0.72, 0], [0, 0, Math.PI / 2])
    const f = 0.5
    const r = Math.min(1.0, half * 0.42)
    k.c(rbox(0.5, 0.5, 0.3, 0.08), s.trim, [0, ridgeY - Math.sin(th) * slabW * f + T, Math.cos(th) * slabW * f - 0.1])
    sign = { pos: [0, ridgeY - Math.sin(th) * slabW * f + T + r * 0.55, Math.cos(th) * slabW * f + 0.05], tilt: -0.75, r }
    return { rise, ridgeY, th }
  }

  switch (roofType) {
    case 'dome': {
      k.c(rbox(s.w + 0.5, 0.3, s.d + 0.5, 0.12), s.roof, [0, top + 0.1, 0])
      const R = Math.min(s.w, s.d) * 0.36
      const dz = -0.75
      k.c(new THREE.SphereGeometry(R, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), s.dome!, [0, top + 0.22, dz])
      k.c(torus(R, 0.1), s.trim, [0, top + 0.26, dz], [Math.PI / 2, 0, 0])
      k.c(rbox(0.42, R * 0.9, 0.2, 0.08), '#5f78a8', [0, top + 0.22 + R * 0.62, dz + R * 0.66], [-0.85, 0, 0])
      k.c(cyl(0.2, 0.26, 1.7), '#f4ead4', [0.1, top + 0.3 + R * 0.95, dz + R * 0.55], [0.75, 0, -0.15])
      k.c(cyl(0.3, 0.3, 0.14), '#f3c98a', [0.2, top + 0.3 + R * 0.95 + 0.62, dz + R * 0.55 + 0.58], [0.75, 0, -0.15])
      sign = { pos: [0, top + 0.55, front - 0.05], tilt: -0.75, r: 0.8 }
      break
    }
    case 'gable':
    case 'steep': {
      const g = gable(roofType === 'steep' ? 0.82 : 0.58)
      if (s.chimney) {
        const cx = -s.w * 0.22
        const cz = -half * 0.45
        const cy = g.ridgeY - half * 0.45 * Math.tan(g.th)
        k.c(rbox(0.55, 1.4, 0.55, 0.1), '#e2a08c', [cx, cy + 0.55, cz])
        k.c(rbox(0.7, 0.18, 0.7, 0.07), s.trim, [cx, cy + 1.27, cz])
      }
      if (s.tower) {
        const tw = 2.1
        const tH = g.rise + 2.8
        k.c(rbox(tw, tH, tw, 0.16), s.wall, [0, top + tH / 2 - 0.1, 0])
        k.c(rbox(tw + 0.16, 0.18, tw + 0.16, 0.07), s.trim, [0, top + tH - 0.1, 0])
        k.c(new THREE.ConeGeometry(1.7, 1.6, 4), s.roof, [0, top + tH + 0.7, 0], [0, Math.PI / 4, 0])
        k.c(sphere(0.14), '#f3c98a', [0, top + tH + 1.55, 0])
        sign = { pos: [0, top + tH - 1.0, tw / 2 + 0.1], tilt: -0.35, r: 0.85 }
      }
      break
    }
    case 'hip': {
      // 四坡屋頂：方錐壓扁成房子的比例，頂上一顆圓球
      const rise = 1.9
      const R = (s.w + 0.9) / Math.SQRT2
      k.c(new THREE.ConeGeometry(R, rise, 4, 1).rotateY(Math.PI / 4), s.roof, [0, top + rise / 2 + 0.05, 0], [0, 0, 0], [1, 1, (s.d + 0.9) / (s.w + 0.9)])
      k.c(rbox(s.w + 0.95, 0.22, s.d + 0.95, 0.1), shade(s.roof, 0.9), [0, top + 0.08, 0])
      k.c(sphere(0.2), '#f3c98a', [0, top + rise + 0.1, 0])
      const zf = (half + 0.45) * 0.5
      sign = { pos: [0, top + rise * 0.48 + 0.3, zf + 0.15], tilt: -0.85, r: Math.min(0.95, half * 0.4) }
      break
    }
    case 'mansard': {
      // 復折屋頂：陡峭的下段＋平平的上蓋，前面兩扇老虎窗
      const mh = 1.3
      const R0 = (s.w + 0.7) / Math.SQRT2
      const R1 = (s.w - 0.5) / Math.SQRT2
      const sz = (s.d + 0.7) / (s.w + 0.7)
      k.c(cyl(R1, R0, mh, 4).rotateY(Math.PI / 4), s.roof, [0, top + mh / 2, 0], [0, 0, 0], [1, 1, sz])
      k.c(rbox(s.w - 0.4, 0.2, (s.w - 0.4) * sz - 0.2, 0.08), shade(s.roof, 0.88), [0, top + mh + 0.05, 0])
      k.c(rbox(s.w + 0.8, 0.14, s.d + 0.8, 0.06), s.trim, [0, top + 0.02, 0])
      for (const sx of [-1, 1]) {
        const x = sx * s.w * 0.28
        const z = half + 0.05
        k.c(rbox(0.9, 0.95, 0.8, 0.12), s.wall, [x, top + 0.6, z - 0.25])
        k.c(new THREE.ConeGeometry(0.72, 0.5, 4).rotateY(Math.PI / 4), s.roof, [x, top + 1.3, z - 0.25], [0, 0, 0], [1, 1, 0.85])
        k.add(arch(0.5, 0.62, 0.02, 0.01), glowMats.window, [x, top + 0.3, z + 0.16])
      }
      sign = { pos: [0, top + mh + 0.75, half * 0.2], tilt: -0.45, r: 0.85 }
      k.c(rbox(0.3, 0.6, 0.3, 0.08), s.trim, [0, top + mh + 0.3, half * 0.05])
      break
    }
    case 'flat': {
      // 平頂＋矮女兒牆，招牌板立在前緣
      k.c(rbox(s.w + 0.3, 0.55, s.d + 0.3, 0.12), s.trim, [0, top + 0.12, 0])
      k.c(rbox(s.w - 0.1, 0.12, s.d - 0.1, 0.05), s.roof, [0, top + 0.36, 0])
      // 屋頂上的格紋（平頂比較不單調）
      for (let i = 1; i < 4; i++) k.c(rbox(0.08, 0.06, s.d - 0.4, 0.03), shade(s.roof, 0.9), [-s.w / 2 + (i * s.w) / 4, top + 0.44, 0])
      // 立起來朝鏡頭的大招牌板
      k.c(rbox(2.4, 1.9, 0.3, 0.16), s.trim, [0, top + 1.1, front - 0.55], [-0.55, 0, 0])
      k.c(rbox(0.25, 1.2, 0.25, 0.06), s.trim, [0, top + 0.6, front - 0.95])
      sign = { pos: [0, top + 1.15, front - 0.38], tilt: -0.55, r: 0.95 }
      if (ex.has('ac')) {
        k.c(rbox(1.1, 0.6, 0.8, 0.1), '#dfe7ea', [s.w * 0.3, top + 0.7, -half * 0.35])
        k.c(cyl(0.26, 0.26, 0.05, 20), '#b9c6cc', [s.w * 0.3, top + 0.7, -half * 0.35 + 0.42], [Math.PI / 2, 0, 0])
      }
      break
    }
    case 'round': {
      // 圓弧屋頂：像一球冰淇淋蓋在店上，前後屋簷往下滴
      const H = 1.7 // 屋頂高
      const Rz = half + 0.3 // 前後剛好蓋過牆
      const L = s.w + 0.5
      const y0 = top - 0.05
      k.c(new THREE.CylinderGeometry(1, 1, L, 40, 1, false, 0, Math.PI), s.roof, [0, y0, 0], [0, 0, Math.PI / 2], [H, 1, Rz])
      // 屋簷一圈滴落：長短交錯的圓滴，顏色比屋頂淺一點
      const drip = shade(s.roof, 1.08)
      const n = Math.round(L / 0.42)
      for (const sz of [-1, 1]) {
        k.c(cyl(0.12, 0.12, L, 12), drip, [0, y0 + 0.02, sz * (Rz - 0.02)], [0, 0, Math.PI / 2])
        for (let i = 0; i < n; i++) {
          const x = -L / 2 + (i + 0.5) * (L / n)
          const len = [0.42, 0.24, 0.55, 0.3, 0.2][i % 5]
          k.c(cyl(0.1, 0.1, len, 10), drip, [x, y0 - len / 2, sz * (Rz - 0.02)])
          k.c(sphere(0.1), drip, [x, y0 - len, sz * (Rz - 0.02)])
        }
      }
      sign = { pos: [0, y0 + H * 0.66 + 0.18, Rz * 0.75 + 0.15], tilt: -0.85, r: 0.85 }
      break
    }
    case 'barn': {
      // 穀倉式復折屋頂：側面看是五角形，屋簷白色收邊
      const o = 0.35
      const shape = tri([[-half - o, 0], [-half * 0.68, 1.15], [0, 1.95], [half * 0.68, 1.15], [half + o, 0]])
      const L = s.w + 0.6
      k.c(extrude(shape, L, 0.06), s.roof, [-L / 2, top - 0.05, 0], [0, Math.PI / 2, 0])
      k.c(cyl(0.12, 0.12, L + 0.1, 12), s.trim, [0, top + 1.92, 0], [0, 0, Math.PI / 2])
      for (const sz of [-1, 1]) k.c(cyl(0.09, 0.09, L + 0.1, 10), s.trim, [0, top + 1.1, sz * half * 0.7], [0, 0, Math.PI / 2])
      // 側面山牆中間的小圓窗
      sign = { pos: [0, top + 1.55, half * 0.42 + 0.12], tilt: -0.85, r: 0.75 }
      break
    }
  }
  if (sign) {
    const sg = sign as { pos: V3; tilt: number; r: number }
    k.group(sg.pos, [sg.tilt, 0, 0], 1, () => badge(k, sg.r, s.icon, bg, s.trim))
  }

  // 門
  const ds = s.doorStyle ?? 'arch'
  if (ds === 'arch') {
    k.c(arch(1.45, 2.2, 0.1), s.trim, [0, 0.24, front - 0.03])
    k.c(arch(1.12, 1.95, 0.1), s.door, [0, 0.24, front + 0.02])
    k.add(arch(0.36, 0.42, 0.02, 0.01), glowMats.window, [0, 1.42, front + 0.16])
    k.c(sphere(0.07), '#f3c98a', [0.36, 1.05, front + 0.18])
  } else if (ds === 'barn') {
    k.c(rbox(1.9, 2.25, 0.12, 0.05), s.trim, [0, 1.36, front])
    k.c(rbox(1.62, 2.0, 0.12, 0.04), s.door, [0, 1.25, front + 0.05])
    // 交叉木條
    for (const sx of [-1, 1]) k.c(rbox(0.12, 2.35, 0.06, 0.03), s.trim, [0, 1.25, front + 0.13], [0, 0, sx * 0.67])
    k.c(rbox(1.62, 0.12, 0.06, 0.03), s.trim, [0, 1.25, front + 0.14])
  } else {
    k.c(rbox(1.75, 2.3, 0.1, 0.06), s.trim, [0, 1.38, front - 0.02])
    for (const sx of [-1, 1]) {
      k.c(rbox(0.72, 2.05, 0.1, 0.05), s.door, [sx * 0.39, 1.27, front + 0.03])
      k.add(rbox(0.46, 1.1, 0.02, 0.02), glowMats.window, [sx * 0.39, 1.55, front + 0.09])
      k.c(sphere(0.055), '#f3c98a', [sx * 0.1, 1.15, front + 0.12])
    }
  }
  k.c(rbox(1.9, 0.16, 0.5, 0.06), STONE, [0, 0.08, front + 0.42])

  // 窗
  const y0 = 1.15
  const wins: { x: number; w: number }[] = []
  if ((s.windows ?? 'arch') === 'wide') {
    // 大片櫥窗：門兩邊各一整片玻璃
    const ww = s.w / 2 - 1.35
    for (const sx of [-1, 1]) {
      const x = sx * (1.0 + ww / 2)
      wins.push({ x, w: ww })
      k.c(rbox(ww + 0.24, 1.85, 0.1, 0.06), s.trim, [x, 1.5, front - 0.01])
      k.add(rbox(ww, 1.6, 0.04, 0.03), glowMats.window, [x, 1.52, front + 0.05])
      for (let i = 1; i < 3; i++) k.c(rbox(0.06, 1.6, 0.05, 0.02), s.trim, [x - ww / 2 + (ww * i) / 3, 1.52, front + 0.08])
      k.c(rbox(ww + 0.3, 0.12, 0.28, 0.05), s.trim, [x, 0.58, front + 0.1])
    }
  } else {
    const wx = s.w / 2 - 1.15
    for (const sx of [-1, 1]) {
      const x = sx * wx
      wins.push({ x, w: 1.12 })
      k.c(arch(1.12, 1.4, 0.1), s.trim, [x, y0 - 0.1, front - 0.03])
      k.add(arch(0.88, 1.16, 0.02, 0.01), glowMats.window, [x, y0 + 0.02, front + 0.06])
      k.c(rbox(0.07, 1.1, 0.05, 0.02), s.trim, [x, y0 + 0.58, front + 0.11])
      k.c(rbox(0.86, 0.07, 0.05, 0.02), s.trim, [x, y0 + 0.5, front + 0.11])
      if (s.flowers !== false) {
        k.c(rbox(1.2, 0.26, 0.34, 0.08), WOOD, [x, y0 - 0.12, front + 0.2])
        for (let i = 0; i < 4; i++) k.c(sphere(0.12, 12, 8), FLOWERS[(i + (sx > 0 ? 1 : 0)) % FLOWERS.length], [x - 0.4 + i * 0.27, y0 + 0.04, front + 0.22])
        k.c(sphere(0.1, 10, 8), '#9ccc8a', [x - 0.27, y0, front + 0.3])
        k.c(sphere(0.1, 10, 8), '#9ccc8a', [x + 0.27, y0, front + 0.3])
      } else {
        k.c(rbox(1.2, 0.12, 0.26, 0.05), s.trim, [x, y0 - 0.06, front + 0.1])
      }
    }
  }
  // 二樓的小圓窗
  if (ex.has('upper')) {
    for (const w of wins) {
      k.c(cyl(0.42, 0.42, 0.1, 24), s.trim, [w.x, s.h - 0.55, front], [Math.PI / 2, 0, 0])
      k.add(cyl(0.32, 0.32, 0.02, 24), glowMats.window, [w.x, s.h - 0.55, front + 0.06], [Math.PI / 2, 0, 0])
    }
    k.c(rbox(s.w + 0.1, 0.12, 0.2, 0.05), s.trim, [0, s.h - 1.25, front + 0.04])
  }

  // 扇形條紋遮雨棚（每扇窗上方一片；超市是一整條）
  if (s.awning) {
    const spans = ex.has('crates') ? [{ x: 0, w: s.w - 0.2 }] : wins.map((w) => ({ x: w.x, w: w.w + 0.45 }))
    const depth = 0.75
    const tilt = 0.55
    const yTop = (s.windows === 'wide' ? 2.55 : y0 + 1.62) + (ex.has('crates') ? 0.35 : 0)
    for (const sp of spans) {
      const n = Math.max(3, Math.round(sp.w / 0.32))
      const sw = sp.w / n
      for (let i = 0; i < n; i++) {
        const x = sp.x - sp.w / 2 + sw * (i + 0.5)
        const col = s.awning[i % 2]
        k.c(rbox(sw + 0.01, 0.08, depth, 0.03), col, [x, yTop - (Math.sin(tilt) * depth) / 2, front + (Math.cos(tilt) * depth) / 2 + 0.02], [tilt, 0, 0])
        k.c(sphere(sw / 2, 14, 8), col, [x, yTop - Math.sin(tilt) * depth - 0.02, front + Math.cos(tilt) * depth + 0.02], [0, 0, 0], [1, 0.6, 0.3])
      }
    }
  }

  // ── 門面小特徵 ──
  const side = s.w / 2 - 0.55
  if (ex.has('columns')) {
    for (const sx of [-1, 1]) {
      k.c(cyl(0.16, 0.18, 2.5, 16), CREAM, [sx * 1.0, 1.45, front + 0.35])
      k.c(rbox(0.5, 0.16, 0.5, 0.05), CREAM, [sx * 1.0, 2.75, front + 0.35])
      k.c(rbox(0.5, 0.16, 0.5, 0.05), CREAM, [sx * 1.0, 0.3, front + 0.35])
    }
    k.c(rbox(2.6, 0.22, 0.75, 0.08), CREAM, [0, 2.9, front + 0.3])
  }
  if (ex.has('terrace')) {
    // 門邊的小露天座：圓桌＋陽傘
    const x = side + 0.1
    const z = front + 1.0
    k.c(cyl(0.035, 0.035, 1.9, 8), '#b0896a', [x, 0.95, z])
    k.c(new THREE.ConeGeometry(0.95, 0.4, 16), '#ec9a86', [x, 1.95, z])
    k.c(sphere(0.07), CREAM, [x, 2.18, z])
    k.c(cyl(0.42, 0.42, 0.06, 20), CREAM, [x, 0.72, z])
    k.c(cyl(0.05, 0.08, 0.7, 10), '#b0896a', [x, 0.36, z])
    k.c(cyl(0.08, 0.06, 0.14, 12), '#ec8f7c', [x - 0.12, 0.82, z + 0.08])
  }
  if (ex.has('mailbox')) {
    const x = -side - 0.05
    const z = front + 0.75
    k.c(cyl(0.05, 0.06, 0.9, 10), CREAM, [x, 0.45, z])
    k.c(rbox(0.5, 0.5, 0.42, 0.12), '#e9786a', [x, 1.05, z])
    k.c(cyl(0.21, 0.21, 0.42, 16, ), '#e9786a', [x, 1.3, z], [Math.PI / 2, 0, 0])
    k.c(rbox(0.28, 0.05, 0.05, 0.02), INK, [x, 1.12, z + 0.22])
  }
  if (ex.has('crates')) {
    // 門口兩側的蔬果箱
    const fruit = [['#ec6a5c', '#f4a640'], ['#a5cf6e', '#f6d77a']]
    for (const sx of [-1, 1]) {
      const x = sx * (s.w / 2 - 1.3)
      const z = front + 0.55
      k.c(rbox(1.5, 0.5, 0.6, 0.06), WOOD, [x, 0.42, z], [-0.15, 0, 0])
      k.c(rbox(0.06, 0.6, 0.6, 0.03), shade(WOOD, 0.85), [x, 0.42, z], [-0.15, 0, 0])
      const pal = fruit[sx > 0 ? 1 : 0]
      for (let i = 0; i < 6; i++) k.c(sphere(0.14, 12, 8), pal[i % 2], [x - 0.55 + (i % 3) * 0.32 + (i > 2 ? 0.75 : 0) - (i > 2 ? 0.75 : 0) + (i > 2 ? 0.16 : 0), 0.72 + (i > 2 ? 0.08 : 0), z + (i > 2 ? -0.1 : 0.1)])
      for (let i = 0; i < 3; i++) k.c(sphere(0.14, 12, 8), pal[(i + 1) % 2], [x + 0.3 + i * 0.12, 0.74, z])
    }
  }
  if (ex.has('lanterns')) {
    // 門上一串暖黃小燈
    for (let i = 0; i < 7; i++) {
      const x = -s.w / 2 + 0.5 + (i * (s.w - 1)) / 6
      const sag = Math.sin((i / 6) * Math.PI) * 0.25
      k.add(sphere(0.1, 10, 8), glowMats.bulb, [x, s.h - 0.25 - sag, front + 0.25])
    }
    k.c(sphere(0.32, 16, 12), '#f6d77a', [-side, 2.25, front + 0.3])
    k.c(cyl(0.18, 0.12, 0.12, 12), '#3e4066', [-side, 2.55, front + 0.3])
  }
  if (ex.has('noren')) {
    // 門簾：三片布垂在門上
    for (let i = -1; i <= 1; i++) k.c(rbox(0.36, 0.6, 0.04, 0.03), '#5f7fb0', [i * 0.38, 2.05, front + 0.2])
    k.c(cyl(0.035, 0.035, 1.4, 8), '#b0896a', [0, 2.38, front + 0.2], [0, 0, Math.PI / 2])
    k.c(sphere(0.3, 16, 12), '#e9786a', [side, 2.2, front + 0.35], [0, 0, 0], [0.85, 1.1, 0.85])
    k.c(cyl(0.12, 0.12, 0.08, 12), INK, [side, 2.55, front + 0.35])
  }
  if (ex.has('pole')) {
    // 理髮店旋轉柱：紅白藍相間
    const x = -side
    const z = front + 0.45
    const cols = ['#ffffff', '#ec7b7b', '#ffffff', '#7fa8dc']
    for (let i = 0; i < 8; i++) k.c(cyl(0.16, 0.16, 0.16, 16), cols[i % 4], [x, 0.9 + i * 0.16, z], [0, 0, 0.25])
    k.c(sphere(0.19), CREAM, [x, 2.25, z])
    k.c(cyl(0.2, 0.2, 0.1, 16), CREAM, [x, 0.8, z])
  }
  if (ex.has('turret')) {
    // 轉角小塔樓：圓柱＋尖帽
    const x = -s.w / 2 + 0.25
    const z = front - 0.35
    const h = top + 2.3
    k.c(cyl(0.85, 0.85, h, 28), s.wall, [x, h / 2 + 0.1, z])
    k.c(torus(0.87, 0.08), s.trim, [x, h + 0.05, z], [Math.PI / 2, 0, 0])
    k.c(new THREE.ConeGeometry(1.08, 1.9, 28), s.roof, [x, h + 1.0, z])
    k.c(sphere(0.14), '#f3c98a', [x, h + 2.0, z])
    k.c(arch(0.5, 0.75, 0.04, 0.01), s.trim, [x + 0.2, h - 1.15, z + 0.74], [0, 0.3, 0])
    k.add(arch(0.36, 0.6, 0.02, 0.01), glowMats.window, [x + 0.21, h - 1.08, z + 0.79], [0, 0.3, 0])
  }
  if (ex.has('flowerstand')) {
    // 門口兩側的三層花架，擺滿小盆花；牆上掛兩個吊籃
    const pots = ['#f29aa8', '#ffd27a', '#f6a98a', '#c9a4e8', '#ffffff', '#f29aa8']
    for (const sx of [-1, 1]) {
      const x = sx * (s.w / 2 - 0.95)
      const z = front + 0.5
      for (let t = 0; t < 3; t++) {
        const y = 0.3 + t * 0.32
        const zz = z + 0.3 - t * 0.25
        k.c(rbox(1.5, 0.08, 0.34, 0.03), '#f6ead2', [x, y, zz])
        for (let i = 0; i < 3; i++) {
          const px = x - 0.45 + i * 0.45
          k.c(cyl(0.13, 0.1, 0.2, 12), '#e0956c', [px, y + 0.14, zz])
          k.c(sphere(0.15, 12, 8), '#7fbf68', [px, y + 0.3, zz])
          k.c(sphere(0.09, 10, 8), pots[(i + t * 2 + (sx > 0 ? 1 : 0)) % pots.length], [px + 0.04, y + 0.4, zz + 0.05])
        }
      }
      for (const lx of [-0.25, 0.25]) k.c(rbox(0.05, 1.2, 0.05, 0.02), '#f6ead2', [x + lx * 2.6, 0.6, z + 0.05])
      // 吊籃
      const hx = sx * (s.w / 2 - 0.45)
      k.c(cyl(0.01, 0.01, 0.4, 4), INK, [hx, s.h - 0.3, front + 0.35])
      k.c(new THREE.SphereGeometry(0.26, 14, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), '#c99a74', [hx, s.h - 0.5, front + 0.35])
      k.c(sphere(0.26, 14, 10), '#7fbf68', [hx, s.h - 0.48, front + 0.35], [0, 0, 0], [1, 0.6, 1])
      for (let i = 0; i < 4; i++) k.c(sphere(0.08, 10, 8), pots[(i + (sx > 0 ? 2 : 0)) % pots.length], [hx + Math.cos(i * 1.6) * 0.18, s.h - 0.38, front + 0.35 + Math.sin(i * 1.6) * 0.18])
    }
  }
  if (ex.has('tripod')) {
    // 門邊三腳架上的復古大相機
    const x = s.w / 2 - 0.75
    const z = front + 0.7
    for (const a of [0, 2.1, 4.2]) k.c(cyl(0.035, 0.035, 1.3, 8), '#8a6448', [x + Math.sin(a) * 0.18, 0.62, z + Math.cos(a) * 0.18], [Math.cos(a) * 0.28, 0, -Math.sin(a) * 0.28])
    k.c(rbox(0.6, 0.42, 0.4, 0.08), '#5d6a7a', [x, 1.45, z])
    k.c(cyl(0.15, 0.17, 0.25, 18), '#3c4552', [x, 1.45, z + 0.3], [Math.PI / 2, 0, 0])
    k.c(cyl(0.09, 0.09, 0.03, 16), '#8fc4f0', [x, 1.45, z + 0.43], [Math.PI / 2, 0, 0])
    k.c(rbox(0.16, 0.1, 0.12, 0.03), '#f2c94c', [x - 0.15, 1.72, z])
    // 門另一邊：相框展示板（三張彩色相片）
    const bx = -s.w / 2 + 0.8
    k.c(rbox(0.9, 1.15, 0.08, 0.05), '#8a6448', [bx, 0.75, front + 0.55], [-0.2, 0, 0])
    ;['#f4a3b4', '#8fc4f0', '#f7d36a'].forEach((c, i) => k.c(rbox(0.28, 0.22, 0.04, 0.02), c, [bx - 0.2 + (i % 2) * 0.4, 0.98 - Math.floor(i / 2) * 0.34, front + 0.6], [-0.2, 0, 0]))
  }
  if (ex.has('clinic')) {
    // 門上的圓形燈牌（粉紅十字），門口兩盆圓圓的灌木
    k.c(cyl(0.34, 0.34, 0.12, 24), CREAM, [0, 3.0, front + 0.1], [Math.PI / 2, 0, 0])
    k.c(rbox(0.12, 0.38, 0.06, 0.03), '#f08a9a', [0, 3.0, front + 0.18])
    k.c(rbox(0.38, 0.12, 0.06, 0.03), '#f08a9a', [0, 3.0, front + 0.18])
    for (const sx of [-1, 1]) {
      const x = sx * (s.w / 2 - 0.55)
      k.c(cyl(0.3, 0.24, 0.45, 16), '#dfeef5', [x, 0.42, front + 0.55])
      k.c(sphere(0.38, 16, 12), '#7fbf68', [x, 0.9, front + 0.55])
    }
    // 屋頂一個小小的十字風向標
    k.c(cyl(0.03, 0.03, 0.8, 8), INK, [s.w * 0.25, top + 1.4, 0])
    k.c(rbox(0.06, 0.26, 0.06, 0.02), '#f08a9a', [s.w * 0.25, top + 1.85, 0])
    k.c(rbox(0.26, 0.06, 0.06, 0.02), '#f08a9a', [s.w * 0.25, top + 1.85, 0])
  }
  if (ex.has('observatory')) {
    // 平頂後方的圓塔＋可開合的圓頂（有一條觀測縫），望遠鏡從縫裡伸出來
    const z = -0.7
    const base = top + 0.4
    k.c(cyl(1.25, 1.3, 1.6, 32), s.wall, [0, base + 0.8, z])
    k.c(torus(1.28, 0.08), s.trim, [0, base + 1.6, z], [Math.PI / 2, 0, 0])
    k.c(new THREE.SphereGeometry(1.32, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), '#3c4a6b', [0, base + 1.62, z])
    k.c(rbox(0.36, 0.08, 1.6, 0.03), '#e8e6f2', [0, base + 2.55, z + 0.35], [-0.5, 0, 0])
    k.c(cyl(0.16, 0.2, 1.6, 16), '#f4ead4', [0, base + 2.6, z + 0.75], [0.9, 0, 0])
    k.c(cyl(0.22, 0.22, 0.12, 16), '#f2c94c', [0, base + 3.0, z + 1.35], [0.9, 0, 0])
    // 圓頂上的小星星
    for (const [a, b] of [[0.6, 0.5], [-0.7, 0.35], [2.4, 0.6]]) k.c(sphere(0.07), '#f2c94c', [Math.sin(a) * 1.1 * Math.cos(b), base + 1.62 + Math.sin(b) * 1.32, z + Math.cos(a) * 1.1 * Math.cos(b)])
  }
  if (ex.has('glass')) {
    // 玻璃溫室：牆面加白色窗框格線、屋頂也有格線，門口兩排植物
    for (let i = 0; i <= 6; i++) k.c(rbox(0.07, s.h - 0.2, 0.06, 0.02), CREAM, [-s.w / 2 + 0.15 + (i * (s.w - 0.3)) / 6, s.h / 2 + 0.2, front + 0.02])
    k.c(rbox(s.w - 0.2, 0.07, 0.06, 0.02), CREAM, [0, s.h * 0.55, front + 0.02])
    {
      // 與 gable() 相同的屋頂幾何，格線貼在屋瓦表面
      const th = 0.82
      const ridgeY = top + half * Math.tan(th)
      const slabW = (half + 0.38) / Math.cos(th)
      const T = 0.3
      for (const sz of [-1, 1]) {
        const y = ridgeY - Math.sin(th) * slabW * 0.5 + Math.cos(th) * (T + 0.05)
        const z = sz * (Math.cos(th) * slabW * 0.5 + Math.sin(th) * (T + 0.05))
        for (let i = 0; i <= 5; i++) k.c(rbox(0.08, 0.06, slabW, 0.02), CREAM, [-s.w / 2 + (i * s.w) / 5, y, z], [sz * th, 0, 0])
      }
    }
    const pots = ['#f29aa8', '#ffd27a', '#c9a4e8', '#ffffff']
    for (const sx of [-1, 1]) for (let i = 0; i < 3; i++) {
      const x = sx * (s.w / 2 - 0.35 - i * 0.45)
      k.c(cyl(0.16, 0.12, 0.28, 12), '#e0956c', [x, 0.38, front + 0.5])
      k.c(sphere(0.22, 12, 10), '#6fae62', [x, 0.66, front + 0.5], [0, 0, 0], [1, 1.25, 1])
      k.c(sphere(0.08), pots[(i + (sx > 0 ? 1 : 0)) % 4], [x + 0.05, 0.9, front + 0.6])
    }
  }
  if (ex.has('steam')) {
    // 澡堂的高煙囪，冒著三團白煙
    const x = -s.w / 2 + 0.9
    const z = -half * 0.3
    k.c(rbox(0.6, 3.6, 0.6, 0.1), '#e2a08c', [x, top + 1.3, z])
    k.c(rbox(0.75, 0.2, 0.75, 0.07), s.trim, [x, top + 3.15, z])
    for (let i = 0; i < 3; i++) k.c(sphere(0.32 + i * 0.1, 16, 12), '#ffffff', [x + i * 0.25, top + 3.6 + i * 0.5, z + i * 0.1])
    // 門口的木桶與小板凳
    k.c(cyl(0.32, 0.28, 0.5, 18), '#c99a74', [side + 0.1, 0.35, front + 0.6])
    k.c(torus(0.31, 0.03), INK, [side + 0.1, 0.5, front + 0.6], [Math.PI / 2, 0, 0])
    k.c(rbox(0.6, 0.08, 0.3, 0.03), WOOD, [-side, 0.45, front + 0.6])
  }
  if (ex.has('nets')) {
    // 牆上掛的漁網與浮標、門邊一排釣竿、木箱
    const x = -s.w / 2 + 0.75
    for (let i = 0; i < 5; i++) k.c(cyl(0.012, 0.012, 1.0, 4), '#8a7a60', [x - 0.4 + i * 0.2, 2.2, front + 0.08])
    for (let j = 0; j < 4; j++) k.c(cyl(0.012, 0.012, 0.9, 4), '#8a7a60', [x, 1.8 + j * 0.25, front + 0.08], [0, 0, Math.PI / 2])
    for (const [dx, c] of [[-0.3, '#e9786a'], [0.25, '#ffffff'], [0, '#f2c94c']] as [number, string][]) k.c(sphere(0.1), c, [x + dx, 1.75, front + 0.15])
    const rx = s.w / 2 - 0.55
    for (let i = 0; i < 3; i++) k.c(cyl(0.025, 0.02, 2.0, 6), '#8a6448', [rx - i * 0.18, 1.1, front + 0.5], [0.12, 0, 0.08 - i * 0.08])
    k.c(rbox(0.6, 0.45, 0.45, 0.04), WOOD, [rx - 0.1, 0.32, front + 0.75])
    k.c(sphere(0.12), '#6fa8d6', [rx - 0.1, 0.6, front + 0.75], [0, 0, 0], [1.6, 0.7, 0.8])
    // 屋頂的魚形風向標
    k.c(cyl(0.03, 0.03, 0.9, 8), INK, [-s.w * 0.25, top + 1.45, 0])
    k.c(sphere(0.16), '#6fa8d6', [-s.w * 0.25, top + 1.95, 0], [0, 0, 0], [1.8, 0.8, 0.5])
    k.c(new THREE.ConeGeometry(0.13, 0.2, 3), '#6fa8d6', [-s.w * 0.25 + 0.36, top + 1.95, 0], [0, 0, Math.PI / 2], [1, 1, 0.4])
  }
  if (ex.has('cone')) {
    // 屋頂右側一支大甜筒；門口一組陽傘桌
    const x = s.w / 2 - 0.9
    const y = top + 1.5
    const z = -0.3
    k.c(new THREE.ConeGeometry(0.42, 1.2, 20), '#e3a35e', [x, y + 0.6, z], [Math.PI, 0, 0])
    for (let i = 0; i < 3; i++) k.c(torus(0.3 - i * 0.08, 0.025), '#c98a4e', [x, y + 0.85 - i * 0.22, z], [Math.PI / 2, 0, 0])
    k.c(sphere(0.48, 20, 14), '#f4a3b4', [x, y + 1.35, z], [0, 0, 0], [1, 0.85, 1])
    k.c(sphere(0.4, 20, 14), '#a8e0cc', [x, y + 1.85, z], [0, 0, 0], [1, 0.85, 1])
    k.c(sphere(0.12), '#d6383f', [x + 0.05, y + 2.25, z])
    for (let i = 0; i < 6; i++) {
      const a = i * 1.05
      k.c(rbox(0.1, 0.03, 0.03, 0.01), ['#f2c94c', '#ffffff', '#8fc4f0'][i % 3], [x + Math.cos(a) * 0.3, y + 1.6 + (i % 2) * 0.1, z + Math.sin(a) * 0.35], [0, a, 0.4])
    }
    // 陽傘桌
    const tx = -s.w / 2 + 0.85
    const tz = front + 0.75
    k.c(cyl(0.38, 0.38, 0.06, 20), '#fffaf0', [tx, 0.72, tz])
    k.c(cyl(0.05, 0.07, 0.7, 10), '#8fd3c0', [tx, 0.37, tz])
    k.c(cyl(0.03, 0.03, 1.1, 8), '#fffaf0', [tx, 1.2, tz])
    for (let i = 0; i < 8; i++) k.c(new THREE.ConeGeometry(0.75, 0.32, 3, 1, true, i * (Math.PI / 4), Math.PI / 4), i % 2 ? '#fffaf0' : '#f4a3b4', [tx, 1.85, tz])
    k.c(sphere(0.06), '#8fd3c0', [tx, 2.04, tz])
    k.c(sphere(0.1), '#f4a3b4', [tx + 0.1, 0.82, tz])
  }
  if (ex.has('breads')) {
    // 門邊的麵包展示架：木架上擺可頌、長棍、圓麵包；屋頂一支冒煙的磚煙囪
    const x = s.w / 2 - 0.9
    const z = front + 0.55
    k.c(rbox(1.3, 0.9, 0.5, 0.06), WOOD, [x, 0.45, z])
    k.c(rbox(1.4, 0.06, 0.6, 0.03), '#f6ead2', [x, 0.92, z])
    const crust = '#d9934a'
    k.c(cyl(0.09, 0.09, 0.9, 12), crust, [x, 1.04, z - 0.1], [0, 0, Math.PI / 2 - 0.1])
    for (let i = 0; i < 3; i++) k.c(sphere(0.15, 14, 10), i === 1 ? '#c27a3a' : crust, [x - 0.4 + i * 0.4, 1.05, z + 0.12], [0, 0, 0], [1.2, 0.8, 1])
    for (let i = -2; i <= 2; i++) k.c(sphere(0.07 - Math.abs(i) * 0.008, 10, 8), crust, [x - 0.1 + i * 0.07, 1.04 - Math.abs(i) * 0.02, z + 0.26], [0, 0, i * 0.3], [1, 1.2, 0.9])
    // 門另一邊立一塊黑板（畫著麵包，不寫字）
    const bx = -s.w / 2 + 0.9
    k.c(rbox(0.75, 1.0, 0.08, 0.05), '#8a6448', [bx, 0.7, front + 0.6], [-0.2, 0, 0])
    k.c(rbox(0.6, 0.8, 0.04, 0.03), '#5b6b62', [bx, 0.72, front + 0.65], [-0.2, 0, 0])
    k.c(sphere(0.14, 12, 8), crust, [bx, 0.76, front + 0.68], [-0.2, 0, 0], [1.3, 0.8, 0.3])
  }
  if (ex.has('planks')) {
    // 門邊堆著木板與一張小椅子
    const x = side - 0.1
    const z = front + 0.6
    for (let i = 0; i < 3; i++) k.c(rbox(1.2, 0.12, 0.36, 0.04), shade(WOOD, 1 - i * 0.06), [x, 0.12 + i * 0.13, z], [0, i * 0.15, 0])
    const cx = -side
    k.c(rbox(0.55, 0.08, 0.5, 0.03), '#c08a5a', [cx, 0.5, z])
    k.c(rbox(0.55, 0.5, 0.07, 0.03), '#c08a5a', [cx, 0.75, z - 0.22])
    for (const [lx, lz] of [[-0.22, -0.2], [0.22, -0.2], [-0.22, 0.2], [0.22, 0.2]]) k.c(rbox(0.06, 0.46, 0.06, 0.02), '#f5ae41', [cx + lx, 0.25, z + lz])
  }

  return k.build()
}

export function Building({ x, z, s, scale = 1 }: { x: number; z: number; s: BuildingStyle; scale?: number }) {
  const obj = useMemo(() => buildBuilding(s), [s])
  useEffect(
    () => () => {
      obj.traverse((o) => {
        if ((o as THREE.Mesh).isMesh) (o as THREE.Mesh).geometry.dispose()
      })
    },
    [obj],
  )
  return <primitive object={obj} position={[x, 0, z]} scale={scale} />
}
