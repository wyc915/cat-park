import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { glowMats } from './SceneLighting'

/** 招牌圖示（不放文字） */
export type BuildingIcon = 'home' | 'clock' | 'book' | 'letter' | 'telescope' | 'cup' | 'basket' | 'fruit' | 'scissors' | 'hanger' | 'chair' | 'bowl' | 'moon' | 'flower' | 'bread'

export interface BuildingStyle {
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
}

// ── 軟陶材質（依顏色快取） ──
const clayCache = new Map<string, THREE.MeshStandardMaterial>()
export function clay(color: string) {
  let m = clayCache.get(color)
  if (!m) {
    m = new THREE.MeshStandardMaterial({ color, roughness: 0.9, metalness: 0 })
    clayCache.set(color, m)
  }
  return m
}

type V3 = [number, number, number]
const _q = new THREE.Quaternion()
const _e = new THREE.Euler()

/** 把一堆零件依材質合併成少數幾個網格（靜態建築，省 draw call） */
class Kit {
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
const rbox = (w: number, h: number, d: number, r = 0.06) => new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2 - 0.001, h / 2 - 0.001, d / 2 - 0.001))
const sphere = (r: number, ws = 18, hs = 12) => new THREE.SphereGeometry(r, ws, hs)
const cyl = (rt: number, rb: number, h: number, seg = 24) => new THREE.CylinderGeometry(rt, rb, h, seg)
const torus = (r: number, t: number, arc = Math.PI * 2) => new THREE.TorusGeometry(r, t, 10, 28, arc)
const extrude = (shape: THREE.Shape, depth: number, bevel = 0.03) =>
  new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2, curveSegments: 18 })
/** 拱形（下方平、上方半圓），底邊在 y=0，往 +z 擠出 */
function arch(w: number, h: number, depth: number, bevel = 0.03) {
  const s = new THREE.Shape()
  const r = w / 2
  s.moveTo(-r, 0)
  s.lineTo(r, 0)
  s.lineTo(r, h - r)
  s.absarc(0, h - r, r, 0, Math.PI, false)
  s.lineTo(-r, 0)
  return extrude(s, depth, bevel)
}
const shade = (c: string, f: number) => '#' + new THREE.Color(c).multiplyScalar(f).getHexString()
const tri = (pts: [number, number][]) => new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)))

const STONE = '#e7ddcc'
const WOOD = '#c99a74'
const INK = '#5d4c45'
const CREAM = '#fffaf0'
const FLOWERS = ['#f29aa8', '#ffd27a', '#ffffff', '#f6a98a']

// ── 圖示（設計在半徑 0.5 的圓內，面向 +z） ──
function drawIcon(k: Kit, icon: BuildingIcon) {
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
      k.c(rbox(0.82, 0.56, 0.05, 0.02), '#7f86c6', [0, -0.02, 0.02])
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
      k.c(cyl(0.025, 0.025, 0.42), '#a07a5a', [-0.08, -0.2, 0.06], [0, 0, 0.35])
      k.c(cyl(0.025, 0.025, 0.42), '#a07a5a', [0.1, -0.2, 0.06], [0, 0, -0.35])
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
        k.c(torus(0.1, 0.035), '#ec8f7c', [sx * 0.13, -0.2, 0.06])
        k.c(rbox(0.07, 0.48, 0.04, 0.03), '#9fb4c6', [sx * 0.04, 0.09, 0.07], [0, 0, sx * 0.3])
      }
      k.c(sphere(0.04), INK, [0, -0.02, 0.1])
      break
    }
    case 'hanger': {
      k.c(torus(0.07, 0.025, Math.PI * 1.3), '#a07a5a', [0, 0.25, 0.06], [0, 0, -0.3])
      k.c(cyl(0.025, 0.025, 0.12), '#a07a5a', [0, 0.13, 0.06])
      for (const sx of [-1, 1]) k.c(rbox(0.44, 0.05, 0.04, 0.02), '#a07a5a', [sx * 0.18, -0.01, 0.06], [0, 0, sx * -0.5])
      k.c(rbox(0.74, 0.05, 0.04, 0.02), '#a07a5a', [0, -0.11, 0.06])
      break
    }
    case 'chair': {
      const c = '#c08a5a'
      k.c(rbox(0.07, 0.66, 0.06, 0.03), c, [-0.16, -0.03, 0.06])
      k.c(rbox(0.42, 0.08, 0.08, 0.03), c, [0.03, -0.06, 0.06])
      k.c(rbox(0.07, 0.3, 0.06, 0.03), c, [0.2, -0.22, 0.06])
      k.c(rbox(0.34, 0.07, 0.09, 0.03), '#9ccc8a', [0.04, 0.0, 0.07])
      break
    }
    case 'bowl': {
      const bowl = new THREE.SphereGeometry(0.3, 20, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2)
      k.c(bowl, '#ec8f7c', [0, -0.02, 0.1], [0, 0, 0], [1, 0.8, 0.5])
      k.c(sphere(0.27), '#f6e3b4', [0, -0.02, 0.1], [0, 0, 0], [1, 0.2, 0.5])
      k.c(cyl(0.02, 0.02, 0.6), '#a07a5a', [0.08, 0.17, 0.12], [0, 0, -0.9])
      k.c(cyl(0.02, 0.02, 0.6), '#a07a5a', [0.13, 0.12, 0.14], [0, 0, -0.95])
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

export function buildBuilding(s: BuildingStyle) {
  const k = new Kit()
  const front = s.d / 2
  const top = s.h + 0.2
  const bg = s.badge ?? CREAM

  // 地基、牆、牆頂飾帶
  k.c(rbox(s.w + 0.44, 0.24, s.d + 0.44, 0.1), STONE, [0, 0.12, 0])
  k.c(rbox(s.w, s.h, s.d, 0.24), s.wall, [0, s.h / 2 + 0.2, 0])
  k.c(rbox(s.w + 0.14, 0.18, s.d + 0.14, 0.08), s.trim, [0, top - 0.05, 0])

  // 屋頂
  if (s.dome) {
    k.c(rbox(s.w + 0.5, 0.3, s.d + 0.5, 0.12), s.roof, [0, top + 0.1, 0])
    const R = Math.min(s.w, s.d) * 0.36
    const dz = -0.75
    k.c(new THREE.SphereGeometry(R, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), s.dome, [0, top + 0.22, dz])
    k.c(torus(R, 0.1), s.trim, [0, top + 0.26, dz], [Math.PI / 2, 0, 0])
    // 圓頂的觀測縫與伸出的望遠鏡
    k.c(rbox(0.42, R * 0.9, 0.2, 0.08), '#5f78a8', [0, top + 0.22 + R * 0.62, dz + R * 0.66], [-0.85, 0, 0])
    k.c(cyl(0.2, 0.26, 1.7), '#f4ead4', [0.1, top + 0.3 + R * 0.95, dz + R * 0.55], [0.75, 0, -0.15])
    k.c(cyl(0.3, 0.3, 0.14), '#f3c98a', [0.2, top + 0.3 + R * 0.95 + 0.62, dz + R * 0.55 + 0.58], [0.75, 0, -0.15])
  } else {
    // 人字屋頂：屋脊左右向，斜面朝鏡頭
    const th = 0.58
    const half = s.d / 2
    const rise = half * Math.tan(th)
    const ridgeY = top + rise
    const over = 0.38
    const T = 0.3
    const slabW = (half + over) / Math.cos(th)
    const tile = shade(s.roof, 0.9)
    // 兩側山牆（牆色三角形）
    k.c(extrude(tri([[-half + 0.08, 0], [half - 0.08, 0], [0, rise - 0.02]]), s.w - 0.16, 0), s.wall, [-(s.w - 0.16) / 2, top - 0.02, 0], [0, Math.PI / 2, 0])
    for (const sz of [-1, 1]) {
      const dz = sz * Math.cos(th)
      const dy = -Math.sin(th)
      const nz = sz * Math.sin(th)
      const ny = Math.cos(th)
      k.c(rbox(s.w + 0.8, T, slabW, 0.13), s.roof, [0, ridgeY + dy * slabW * 0.5 + ny * T * 0.5, dz * slabW * 0.5 + nz * T * 0.5], [sz * th, 0, 0])
      // 瓦片橫紋
      for (const f of [0.36, 0.68]) k.c(cyl(0.06, 0.06, s.w + 0.7, 10), tile, [0, ridgeY + dy * slabW * f + ny * T, dz * slabW * f + nz * T], [0, 0, Math.PI / 2])
      // 屋簷收邊
      k.c(cyl(0.12, 0.12, s.w + 0.84, 12), tile, [0, ridgeY + dy * slabW + ny * T * 0.5, dz * slabW + nz * T * 0.5], [0, 0, Math.PI / 2])
    }
    k.c(cyl(0.17, 0.17, s.w + 0.86, 16), s.roof, [0, ridgeY + T * 0.72, 0], [0, 0, Math.PI / 2])
    if (s.chimney) {
      const cx = -s.w * 0.22
      const cz = -half * 0.45
      const cy = ridgeY - half * 0.45 * Math.tan(th)
      k.c(rbox(0.55, 1.4, 0.55, 0.1), '#e2a08c', [cx, cy + 0.55, cz])
      k.c(rbox(0.7, 0.18, 0.7, 0.07), s.trim, [cx, cy + 1.27, cz])
    }
    if (s.tower) {
      // 鐘樓：從屋脊中央升起
      const tw = 2.1
      const tH = rise + 2.8
      k.c(rbox(tw, tH, tw, 0.16), s.wall, [0, top + tH / 2 - 0.1, 0])
      k.c(rbox(tw + 0.16, 0.18, tw + 0.16, 0.07), s.trim, [0, top + tH - 0.1, 0])
      k.c(new THREE.ConeGeometry(1.7, 1.6, 4), s.roof, [0, top + tH + 0.7, 0], [0, Math.PI / 4, 0])
      k.c(sphere(0.14), '#f3c98a', [0, top + tH + 1.55, 0])
      k.group([0, top + tH - 1.0, tw / 2 + 0.1], [-0.35, 0, 0], 1, () => badge(k, 0.85, 'clock', bg, s.trim))
    } else {
      // 圖示招牌立在前坡上，朝向鏡頭
      const f = 0.5
      const r = Math.min(1.0, half * 0.42)
      k.c(rbox(0.5, 0.5, 0.3, 0.08), s.trim, [0, ridgeY - Math.sin(th) * slabW * f + T, Math.cos(th) * slabW * f - 0.1])
      k.group([0, ridgeY - Math.sin(th) * slabW * f + T + r * 0.55, Math.cos(th) * slabW * f + 0.05], [-0.75, 0, 0], 1, () => badge(k, r, s.icon, bg, s.trim))
    }
  }
  // 門上方的圓形圖示招牌
  if (s.dome) k.group([0, top + 0.55, front - 0.05], [-0.75, 0, 0], 1, () => badge(k, 0.8, s.icon, bg, s.trim))

  // 門：拱形門框 + 門板 + 小窗 + 門把 + 台階
  k.c(arch(1.45, 2.2, 0.1), s.trim, [0, 0.24, front - 0.03])
  k.c(arch(1.12, 1.95, 0.1), s.door, [0, 0.24, front + 0.02])
  k.add(arch(0.36, 0.42, 0.02, 0.01), glowMats.window, [0, 1.42, front + 0.16])
  k.c(sphere(0.07), '#f3c98a', [0.36, 1.05, front + 0.18])
  k.c(rbox(1.8, 0.16, 0.5, 0.06), STONE, [0, 0.08, front + 0.42])

  // 拱窗 + 十字窗框 + 花箱
  const wx = s.w / 2 - 1.15
  const y0 = 1.15
  for (const sx of [-1, 1]) {
    const x = sx * wx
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

  // 扇形條紋遮雨棚（兩扇窗上方各一片）
  if (s.awning) {
    const aw = 1.55
    const n = 5
    const sw = aw / n
    const depth = 0.75
    const tilt = 0.55
    const yTop = y0 + 1.62
    for (const sx of [-1, 1])
      for (let i = 0; i < n; i++) {
        const x = sx * wx - aw / 2 + sw * (i + 0.5)
        const col = s.awning[i % 2]
        k.c(rbox(sw + 0.01, 0.08, depth, 0.03), col, [x, yTop - (Math.sin(tilt) * depth) / 2, front + (Math.cos(tilt) * depth) / 2 + 0.02], [tilt, 0, 0])
        k.c(sphere(sw / 2, 14, 8), col, [x, yTop - Math.sin(tilt) * depth - 0.02, front + Math.cos(tilt) * depth + 0.02], [0, 0, 0], [1, 0.6, 0.3])
      }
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
