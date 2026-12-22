// 森林風的比賽空間（斯帕喵森林賽道）：賽道兩旁種滿針葉樹與圓樹，林邊有灌木、倒木、蘑菇和野花
import { useLayoutEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import type { CircuitLand } from '../../data/circuit'
import type { QualityTier } from '../../systems/quality'
import { WALL, type Track } from '../../systems/raceTrack'

/** 賽道中線往外多遠還是陸地 */
export const FOREST_SAND = WALL + 25
const OUTER = WALL + 0.5

const GRASS = new THREE.Color('#b9dc92')
const FLOOR = new THREE.Color('#93c07c')
/** 地面：路邊亮草地，往樹林裡越來越深；海邊留一點沙 */
export function forestPaint(x: number, z: number, d: number, c: THREE.Color) {
  const patch = 0.5 + 0.5 * Math.sin(x * 0.17 + Math.sin(z * 0.11) * 2) * Math.cos(z * 0.13)
  mixed.copy(GRASS).lerp(FLOOR, patch * 0.85)
  c.lerp(mixed, THREE.MathUtils.smoothstep(-d, 2, 4.5))
}
const mixed = new THREE.Color()

// ── 樹的幾何：低面數、顏色烤在頂點上，用 InstancedMesh 一次畫一大片 ──
function part(g: THREE.BufferGeometry, color: string, y = 0) {
  const geo = (g.index ? g.toNonIndexed() : g).translate(0, y, 0)
  geo.deleteAttribute('uv')
  const c = new THREE.Color(color)
  const n = geo.attributes.position.count
  const col = new Float32Array(n * 3)
  for (let i = 0; i < n; i++) c.toArray(col, i * 3)
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3))
  return geo
}
/** 一層圓潤的針葉：下緣鼓鼓的、往上收尖 */
const skirt = (r: number, h: number) =>
  new THREE.LatheGeometry([[0, -0.08], [r * 0.86, -0.1], [r, 0], [r * 0.93, 0.12], [r * 0.45, h * 0.6], [r * 0.12, h * 0.96], [0, h]].map(([x, y]) => new THREE.Vector2(x, y)), 10)
const pine = (a: string, b: string, c: string) =>
  mergeGeometries([
    part(new THREE.CylinderGeometry(0.16, 0.22, 1.1, 7), '#b98a5e', 0.45),
    part(skirt(1.15, 1.5), a, 1),
    part(skirt(0.92, 1.4), b, 1.95),
    part(skirt(0.64, 1.3), c, 2.85),
  ])!
const KINDS = [
  { geo: pine('#6dbb88', '#83cb98', '#a2dcae'), weight: 0.4 },
  { geo: pine('#5fae8c', '#74c09c', '#92d2b0'), weight: 0.32 },
  {
    geo: mergeGeometries([
      part(new THREE.CylinderGeometry(0.17, 0.24, 1.5, 7), '#c99a68', 0.7),
      part(new THREE.IcosahedronGeometry(1.15, 2).scale(1, 0.95, 1), '#a9d36b', 2.25),
      part(new THREE.IcosahedronGeometry(0.72, 1), '#b9dd7c', 3.05),
    ])!,
    weight: 0.2,
  },
  {
    // 白樺：細白樹幹、嫩黃綠的長圓樹冠
    geo: mergeGeometries([
      part(new THREE.CylinderGeometry(0.1, 0.14, 2.2, 7), '#fff6e8', 1),
      part(new THREE.IcosahedronGeometry(0.85, 2).scale(1, 1.45, 1), '#cfe28a', 2.9),
    ])!,
    weight: 0.08,
  },
]
const SMALL = [
  // 灌木
  mergeGeometries([[-0.35, 0.36, 0.42, '#86c26c'], [0.3, 0.42, 0.5, '#97cf78'], [0, 0.58, 0.42, '#a8da88']].map(([x, y, r, c]) => part(new THREE.IcosahedronGeometry(r as number, 2).translate(x as number, 0, 0), c as string, y as number)))!,
  // 倒木：兩頭看得到年輪
  mergeGeometries([
    part(new THREE.CylinderGeometry(0.26, 0.28, 1.7, 9).rotateZ(Math.PI / 2), '#b98a5e', 0.26),
    part(new THREE.CylinderGeometry(0.2, 0.2, 1.74, 9).rotateZ(Math.PI / 2), '#f0d3a8', 0.26),
    part(new THREE.IcosahedronGeometry(0.2, 1).scale(1.6, 0.5, 1), '#8fc874', 0.52),
  ])!,
  // 蘑菇：一大一小
  mergeGeometries([
    part(new THREE.CylinderGeometry(0.09, 0.12, 0.36, 8), '#fff6e8', 0.18),
    part(new THREE.SphereGeometry(0.3, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), '#ee8a78', 0.32),
    part(new THREE.CylinderGeometry(0.06, 0.08, 0.22, 8).translate(0.38, 0, 0.1), '#fff6e8', 0.11),
    part(new THREE.SphereGeometry(0.18, 10, 5, 0, Math.PI * 2, 0, Math.PI / 2).translate(0.38, 0, 0.1), '#f6b48a', 0.2),
  ])!,
  // 野花：幾朵小圓花
  mergeGeometries([[0, 0, '#fffaf0'], [0.32, 0.12, '#f6a9b8'], [-0.26, 0.24, '#ffd08a'], [0.08, -0.32, '#cdb4ee']].flatMap(([x, z, c]) => [
    part(new THREE.CylinderGeometry(0.02, 0.02, 0.26, 4).translate(x as number, 0, z as number), '#86c26c', 0.13),
    part(new THREE.IcosahedronGeometry(0.1, 1).scale(1, 0.7, 1).translate(x as number, 0, z as number), c as string, 0.3),
  ]))!,
]
const GEOS = [...KINDS.map((k) => k.geo), ...SMALL]
const TREE_KINDS = KINDS.length

interface Plant { kind: number; x: number; y: number; z: number; s: number; yaw: number; tint: number }
export interface ForestLayout {
  /** 每一區（方格）每一種植物一組 */
  groups: { kind: number; list: Plant[] }[]
  trees: { x: number; z: number; s: number }[]
}

/** 樹要離路多遠：樹冠不會伸到護欄裡 */
export const TREE_CLEAR = OUTER + 1.7
const CELL = 34

export function forestLayout(t: Track, land: CircuitLand, avoid: { x: number; z: number; r: number }): ForestLayout {
  let seed = 37
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const [x0, x1, z0, z1] = land.box
  const plants: Plant[] = []
  const add = (kind: number, x: number, z: number, s: number) => plants.push({ kind, x, z, y: land.ground(x, z) - 0.08, s, yaw: rnd() * Math.PI * 2, tint: rnd() })
  /** 看台前後不種，才看得到比賽 */
  const nearStand = (x: number, z: number, r: number) => Math.hypot(x - avoid.x, z - avoid.z) < avoid.r + r
  // 每格放一棵再隨機移一點：又密又不會疊在一起。離路近的密，深處看不到的疏一點
  const G = 3.1
  for (let gx = x0; gx < x1; gx += G)
    for (let gz = z0; gz < z1; gz += G) {
      const x = gx + rnd() * G * 0.75, z = gz + rnd() * G * 0.75
      const pick = rnd(), skip = rnd(), size = 0.9 + rnd() * 0.65
      const d = land.toTrack(x, z)
      if (d < TREE_CLEAR + (size - 0.9) * 1.2 || land.dist(x, z) > -4 || nearStand(x, z, -1)) continue
      if (skip > (d < 13 ? 0.86 : d < 24 ? 0.6 : 0.28)) continue
      let k = 0
      for (let acc = KINDS[0].weight; pick > acc && k < TREE_KINDS - 1; acc += KINDS[++k].weight);
      add(k, x, z, size)
    }
  const trees = plants.map(({ x, z, s }) => ({ x, z, s }))
  // 林邊的小東西：沿著賽道兩側放
  for (let i = 0; i < t.pts.length; i += 5) {
    const p = t.pts[i]
    for (const o of [1, -1]) {
      const r = OUTER + 0.75 + rnd() * 1.3, along = (rnd() - 0.5) * 2, what = rnd()
      const x = p.x - p.tz * o * r + p.tx * along, z = p.z + p.tx * o * r + p.tz * along
      if (rnd() > 0.72 || land.toTrack(x, z) < OUTER + 0.65 || land.dist(x, z) > -3 || nearStand(x, z, 0)) continue
      add(TREE_KINDS + (what < 0.5 ? 0 : what < 0.58 ? 1 : what < 0.7 ? 2 : 3), x, z, 0.75 + rnd() * 0.45)
    }
  }
  const cells = new Map<string, ForestLayout['groups'][number]>()
  for (const p of plants) {
    const key = `${p.kind}|${Math.floor(p.x / CELL)}|${Math.floor(p.z / CELL)}`
    let g = cells.get(key)
    if (!g) cells.set(key, (g = { kind: p.kind, list: [] }))
    g.list.push(p)
  }
  return { groups: [...cells.values()], trees }
}

const MAT = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92 })
/** 省電與中畫質少種一點 */
const KEEP: Record<QualityTier, number> = { high: 1, mid: 0.72, low: 0.42 }

export function Forest({ f, tier }: { f: ForestLayout; tier: QualityTier }) {
  return <>{f.groups.map((g, i) => <Patch key={`${i}${tier}`} kind={g.kind} list={g.list} keep={KEEP[tier]} />)}</>
}

/** 一塊方格裡同一種植物；畫面外的整塊略過 */
function Patch({ kind, list, keep }: { kind: number; list: Plant[]; keep: number }) {
  const ref = useRef<THREE.InstancedMesh>(null)
  const shown = useMemo(() => (keep === 1 ? list : list.filter((p) => (p.tint * 997) % 1 < keep)), [list, keep])
  useLayoutEffect(() => {
    const mesh = ref.current
    if (!mesh) return
    const o = new THREE.Object3D()
    const c = new THREE.Color()
    shown.forEach((p, i) => {
      o.position.set(p.x, p.y, p.z)
      o.rotation.set(0, p.yaw, 0)
      o.scale.set(p.s, p.s * (0.92 + p.tint * 0.25), p.s)
      o.updateMatrix()
      mesh.setMatrixAt(i, o.matrix)
      mesh.setColorAt(i, c.setScalar(0.9 + p.tint * 0.12)) // 每棵深淺差一點
    })
    mesh.instanceMatrix.needsUpdate = true
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
    mesh.computeBoundingSphere()
  }, [shown])
  if (!shown.length) return null
  return <instancedMesh ref={ref} args={[GEOS[kind], MAT, shown.length]} castShadow={kind < TREE_KINDS} receiveShadow />
}
