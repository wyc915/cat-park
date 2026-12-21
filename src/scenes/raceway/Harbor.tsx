// 港灣小鎮風的比賽空間（蒙地貓羅賽道）：山坡上的粉彩小房子、圓頂賭場、港邊的遊艇、泳池、路燈
import { useMemo } from 'react'
import * as THREE from 'three'
import type { CircuitLand } from '../../data/circuit'
import { SEA_Y } from '../../data/island'
import { insideTrack } from '../../data/circuit'
import { WALL, type Track } from '../../systems/raceTrack'
import { buildBuilding, clay, type BuildingStyle } from '../common/Building'
import { Lounger, Palm } from '../common/Island'
import { RACE_K } from '../common/outdoor'
import { Flowers, LampPost } from '../common/Props'

const OUTER = WALL + 0.5

// ── 房子：地中海粉彩牆、陶土屋頂 ──
const C = '#fffaf0'
const HOUSES: BuildingStyle[] = [
  { w: 5, d: 4.4, h: 4.2, wall: '#fde2c8', roof: '#e8977a', trim: C, door: '#7fb0c9', icon: 'home', roofType: 'hip' },
  { w: 4.6, d: 4.2, h: 4.6, wall: '#f8d0d6', roof: '#e59a7a', trim: C, door: '#9fc58f', icon: 'home', roofType: 'flat', awning: ['#f2a7b8', '#fff4e1'] },
  { w: 5.4, d: 4.4, h: 3.8, wall: '#fff1c9', roof: '#f0a48c', trim: C, door: '#c98f6a', icon: 'home', roofType: 'gable' },
  { w: 4.8, d: 4.6, h: 4.4, wall: '#d9ecd9', roof: '#e8b07a', trim: C, door: '#e59a7a', icon: 'home', roofType: 'hip', awning: ['#8fcfb8', '#fff4e1'] },
  { w: 5, d: 4.2, h: 4, wall: '#f3d9c4', roof: '#e38f78', trim: C, door: '#8fa8d8', icon: 'home', roofType: 'mansard' },
  { w: 4.4, d: 4.4, h: 4.8, wall: '#dfe6f7', roof: '#e8977a', trim: C, door: '#f2a7b8', icon: 'home', roofType: 'flat' },
]
/** 賭場：奶油白、金色飾邊、圓頂 */
const CASINO: BuildingStyle = {
  w: 10, d: 7, h: 5, wall: '#fff6e6', roof: '#f3c5cf', trim: '#f0c76a', door: '#c98f6a', icon: 'star', badge: '#ffe9a8',
  dome: '#f6cf8e', doorStyle: 'double', extras: ['columns', 'lanterns'],
}
const HOUSE_S = 0.62
const CASINO_S = 0.8

/** 同一種樣式只建一次，之後複製（幾何共用，交給 Merged 合併） */
const built = new Map<BuildingStyle, THREE.Object3D>()
function House({ s, x, y, z, yaw, scale }: { s: BuildingStyle; x: number; y: number; z: number; yaw: number; scale: number }) {
  const obj = useMemo(() => {
    let o = built.get(s)
    if (!o) built.set(s, (o = buildBuilding(s)))
    return o.clone()
  }, [s])
  return <primitive object={obj} position={[x, y, z]} rotation-y={yaw} scale={scale} />
}

// ── 遊艇：尖船頭的船身、白色船艙、有的有桅杆和帆 ──
const HULL = (() => {
  const sh = new THREE.Shape()
  sh.moveTo(-0.55, -1.15)
  sh.lineTo(0.55, -1.15)
  sh.quadraticCurveTo(0.62, 0.3, 0, 1.45)
  sh.quadraticCurveTo(-0.62, 0.3, -0.55, -1.15)
  // 擠出方向朝上：形狀畫在 xz 平面
  return new THREE.ExtrudeGeometry(sh, { depth: 0.42, bevelEnabled: true, bevelThickness: 0.1, bevelSize: 0.1, bevelSegments: 3, curveSegments: 10 }).rotateX(Math.PI / 2).translate(0, 0.42, 0)
})()
const SAIL = (() => {
  const sh = new THREE.Shape()
  sh.moveTo(0, 0)
  sh.lineTo(0, 2.2)
  sh.lineTo(1.1, 0.15)
  sh.lineTo(0, 0)
  return new THREE.ShapeGeometry(sh)
})()
const BOAT_COLORS = ['#fffaf0', '#f8d0d6', '#cfeee2', '#fff1c9', '#dfe6f7']
const STRIPES = ['#7fb0c9', '#f2857c', '#8fcfb8', '#e8b07a', '#f2a7b8']
function Yacht({ x, z, yaw, k }: { x: number; z: number; yaw: number; k: number }) {
  const hull = BOAT_COLORS[k % BOAT_COLORS.length]
  const stripe = STRIPES[(k * 3 + 1) % STRIPES.length]
  const sail = k % 3 === 0
  return (
    <group position={[x, SEA_Y - 0.12, z]} rotation-y={yaw} scale={1.5 * RACE_K}>
      <mesh geometry={HULL} material={clay(hull)} castShadow />
      <mesh geometry={HULL} material={clay(stripe)} scale={[1.04, 0.3, 1.02]} position-y={0.12} />
      <mesh position={[0, 0.72, -0.3]} material={clay('#fffaf0')} castShadow>
        <boxGeometry args={[0.72, 0.42, 1.05]} />
      </mesh>
      <mesh position={[0, 0.76, -0.3]} material={clay('#6f8fc4')}>
        <boxGeometry args={[0.76, 0.12, 0.8]} />
      </mesh>
      {sail ? (
        <>
          <mesh position={[0, 1.9, 0.25]} material={clay('#c9a27a')}>
            <cylinderGeometry args={[0.04, 0.05, 2.5, 6]} />
          </mesh>
          <mesh geometry={SAIL} position={[0.02, 0.85, 0.25]} rotation-y={-Math.PI / 2} material={clay('#fffaf0')} />
        </>
      ) : (
        <mesh position={[0, 1.02, -0.45]} material={clay(stripe)}>
          <boxGeometry args={[0.5, 0.18, 0.55]} />
        </mesh>
      )}
    </group>
  )
}

// ── 泳池：奶油色池邊、淺藍池水、兩張躺椅 ──
function Pool({ x, y, z, yaw }: { x: number; y: number; z: number; yaw: number }) {
  return (
    <group position={[x, y, z]} rotation-y={yaw}>
      <mesh position-y={0.12} material={clay('#f6ead6')} receiveShadow castShadow>
        <boxGeometry args={[4.4, 0.3, 7.2]} />
      </mesh>
      <mesh position-y={0.28} rotation-x={-Math.PI / 2} material={clay('#86d8ea')}>
        <planeGeometry args={[3.4, 6.2]} />
      </mesh>
      <group scale={RACE_K}>
        <Lounger x={2.9 / RACE_K} z={-1.5 / RACE_K} color="#f2a7b8" rot={-Math.PI / 2} />
        <Lounger x={2.9 / RACE_K} z={1 / RACE_K} color="#8fcfb8" rot={-Math.PI / 2} />
      </group>
    </group>
  )
}

interface Spot { x: number; z: number; y: number; yaw: number }
export interface HarborLayout {
  houses: (Spot & { s: BuildingStyle })[]
  casino: Spot | null
  pool: Spot | null
  yachts: (Spot & { k: number })[]
  lamps: Spot[]
  palms: { x: number; z: number; y: number; s: number }[]
  flowers: Spot[]
}

/** 比例 f 的取樣點 */
const at = (t: Track, f: number) => t.pts[Math.round(f * t.pts.length) % t.pts.length]
/** 泳池彎在這一圈的哪裡 */
const POOL_F = 0.66

/** 爬坡那段（賭場、髮夾彎）外側墊成陸地，給山坡上的小鎮用 */
export function harborLand(t: Track) {
  const out: { x: number; z: number; r: number }[] = []
  for (let f = 0.1; f <= 0.3; f += 0.012) {
    const p = at(t, f)
    for (const o of [1, -1]) {
      const x = p.x - p.tz * o * 15, z = p.z + p.tx * o * 15
      if (!insideTrack(t, x, z)) out.push({ x, z, r: 11 })
    }
  }
  // 泳池彎旁邊（圈內太窄放不下）往外墊一塊給泳池
  const p = at(t, POOL_F)
  for (const o of [1, -1]) {
    const x = p.x - p.tz * o * 13, z = p.z + p.tx * o * 13
    if (!insideTrack(t, x, z)) out.push({ x, z, r: 7.5 })
  }
  return out
}

/** 港灣小鎮的佈置：固定亂數，建一次 */
export function harborLayout(t: Track, land: CircuitLand, avoid: { x: number; z: number; r: number }): HarborLayout {
  let seed = 23
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const nearest = (x: number, z: number) => {
    let best = t.pts[0], d = Infinity
    for (let i = 0; i < t.pts.length; i += 2) {
      const p = t.pts[i]
      const e = (p.x - x) ** 2 + (p.z - z) ** 2
      if (e < d) (d = e), (best = p)
    }
    return best
  }
  /** 面向最近的路 */
  const face = (x: number, z: number) => {
    const p = nearest(x, z)
    return Math.atan2(p.x - x, p.z - z)
  }
  /** 房子底下取最低的地面，上坡那邊埋進土裡，不會懸空 */
  const base = (x: number, z: number, r: number) => Math.min(...[[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]].map(([a, b]) => land.ground(x + a, z + b))) - 0.05
  const clear = (x: number, z: number, list: { x: number; z: number }[], r: number) => list.every((q) => Math.hypot(q.x - x, q.z - z) >= r)
  const off = (x: number, z: number, r: number) => Math.hypot(x - avoid.x, z - avoid.z) < avoid.r + r

  // 賭場：賭場廣場那個彎的外側，挑比較寬的那邊
  let casino: Spot | null = null
  {
    const p = at(t, 43 / 220)
    for (const o of [1, -1]) {
      const x = p.x - p.tz * o * (OUTER + 5.2), z = p.z + p.tx * o * (OUTER + 5.2)
      if (land.dist(x, z) < -4 && land.toTrack(x, z) > OUTER + 4.5 && (!casino || land.dist(x, z) < land.dist(casino.x, casino.z)))
        casino = { x, z, y: base(x, z, 3.5), yaw: face(x, z) }
    }
  }
  // 泳池：泳池彎旁邊，找離路最遠、又在陸地上的地方
  let pool: Spot | null = null
  {
    let bestD = OUTER + 3.6
    const [x0, x1, z0, z1] = land.box
    for (let x = x0; x <= x1; x += 1)
      for (let z = z0; z <= z1; z += 1) {
        const d = land.toTrack(x, z)
        if (d <= bestD || d > 14 || land.dist(x, z) > -3.2) continue
        const f = nearest(x, z).s / t.length
        if (Math.abs(f - POOL_F) > 0.06) continue
        bestD = d
        const p = nearest(x, z)
        pool = { x, z, y: land.ground(x, z), yaw: Math.atan2(p.tx, p.tz) }
      }
  }
  const taken: { x: number; z: number }[] = [...(casino ? [casino] : []), ...(pool ? [pool] : [])]

  // 房子：陸地裡面、離路有一段距離、坡不要太陡
  const houses: HarborLayout['houses'] = []
  const [x0, x1, z0, z1] = land.box
  for (let i = 0; i < 9000 && houses.length < 30; i++) {
    const x = x0 + rnd() * (x1 - x0), z = z0 + rnd() * (z1 - z0)
    if (land.dist(x, z) > -3.5 || land.toTrack(x, z) < OUTER + 3.8 || off(x, z, 4)) continue
    if (!clear(x, z, taken, 8) || !clear(x, z, houses, 6.4)) continue
    const g = [land.ground(x + 2, z), land.ground(x - 2, z), land.ground(x, z + 2), land.ground(x, z - 2)]
    if (Math.max(...g) - Math.min(...g) > 1.6) continue
    houses.push({ x, z, y: base(x, z, 1.8), yaw: face(x, z), s: HOUSES[houses.length % HOUSES.length] })
  }
  taken.push(...houses)

  // 遊艇：隧道出口到泳池那段的外側，停在離岸 3～5 的水上，跟岸邊平行
  const yachts: HarborLayout['yachts'] = []
  for (let f = 0.42; f < 0.8 && yachts.length < 14; f += 0.008) {
    const p = at(t, f)
    for (const o of [1, -1]) {
      for (let r = OUTER; r < 30; r += 0.5) {
        const x = p.x - p.tz * o * r, z = p.z + p.tx * o * r
        if (land.dist(x, z) < 3.8) continue
        if (land.toTrack(x, z) > 8.5 && clear(x, z, yachts, 6.5)) yachts.push({ x, z, y: SEA_Y, yaw: Math.atan2(p.tx, p.tz) + (rnd() - 0.5) * 0.3, k: yachts.length })
        break
      }
    }
  }

  // 路燈：爬坡那段兩旁
  const lamps: Spot[] = []
  for (let f = 0.1; f < 0.38; f += 0.024) {
    const p = at(t, f)
    for (const o of [1, -1]) {
      const x = p.x - p.tz * o * (OUTER + 0.7), z = p.z + p.tx * o * (OUTER + 0.7)
      if (land.dist(x, z) < -1.5 && land.toTrack(x, z) > OUTER + 0.4 && clear(x, z, taken, 3)) lamps.push({ x, z, y: land.ground(x, z), yaw: 0 })
    }
  }

  // 椰子樹：平平的沙灘上
  const palms: HarborLayout['palms'] = []
  for (let i = 0; i < 6000 && palms.length < 34; i++) {
    const x = x0 + rnd() * (x1 - x0), z = z0 + rnd() * (z1 - z0)
    const d = land.dist(x, z)
    if (d > -2.2 || land.toTrack(x, z) < WALL + 2.4 || land.ground(x, z) > 0.5 || off(x, z, 1)) continue
    if (!clear(x, z, taken, 4.5) || !clear(x, z, palms, 6)) continue
    palms.push({ x, z, y: land.ground(x, z), s: (0.9 + rnd() * 0.3) * RACE_K })
  }

  // 花圃：房子之間
  const flowers: Spot[] = []
  for (let i = 0; i < 3000 && flowers.length < 26; i++) {
    const x = x0 + rnd() * (x1 - x0), z = z0 + rnd() * (z1 - z0)
    if (land.dist(x, z) > -3 || land.toTrack(x, z) < OUTER + 1.5 || off(x, z, 1)) continue
    if (!clear(x, z, taken, 3.4) || !clear(x, z, flowers, 4)) continue
    flowers.push({ x, z, y: land.ground(x, z), yaw: 0 })
  }
  return { houses, casino, pool, yachts, lamps, palms, flowers }
}

const GRASS = new THREE.Color('#cde8a4')
/** 內陸鋪草地，海邊留沙灘 */
export function harborPaint(_x: number, _z: number, d: number, c: THREE.Color) {
  c.lerp(GRASS, THREE.MathUtils.smoothstep(-d, 3, 5.5))
}

/** 所有不會動的港灣佈置（放在 Merged 裡） */
export function HarborProps({ h, low }: { h: HarborLayout; low: boolean }) {
  return (
    <>
      {h.houses.map((p, i) => <House key={i} s={p.s} x={p.x} y={p.y} z={p.z} yaw={p.yaw} scale={HOUSE_S} />)}
      {h.casino && <House s={CASINO} x={h.casino.x} y={h.casino.y} z={h.casino.z} yaw={h.casino.yaw} scale={CASINO_S} />}
      {h.pool && <Pool x={h.pool.x} y={h.pool.y} z={h.pool.z} yaw={h.pool.yaw} />}
      {h.yachts.map((p, i) => <Yacht key={i} x={p.x} z={p.z} yaw={p.yaw} k={p.k} />)}
      {h.lamps.map((p, i) => (
        <group key={i} position={[p.x, p.y, p.z]} scale={RACE_K}>
          <LampPost x={0} z={0} />
        </group>
      ))}
      {(low ? h.palms.filter((_, i) => i % 2 === 0) : h.palms).map((p, i) => <Palm key={i} x={p.x} z={p.z} s={p.s} y={p.y} />)}
      {!low && h.flowers.map((p, i) => (
        <group key={i} position-y={p.y}>
          <Flowers x={p.x} z={p.z} n={5} seed={i + 3} />
        </group>
      ))}
    </>
  )
}
