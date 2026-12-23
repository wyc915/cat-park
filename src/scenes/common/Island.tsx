// 小島外圍：沙灘、海、浪花、北邊的山、南邊入口與沙灘上的東西
import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { RoundedBox } from '@react-three/drei'
import * as THREE from 'three'
import { BOUNDS, CANAL, AVENUES, ROAD_HALF } from '../../data/townMap'
import { GATE, LOUNGERS, PALMS, REEF, SEA_Y, groundY, shoreDist } from '../../data/island'
import type { Season } from '../../systems/weather'
import { clay } from './Building'
import { toonMat } from './materials'
import { Fence, Tree, tm } from './Props'
import { RaceGate } from '../raceway/TownGate'
import { TOWN_ARCH } from '../../data/raceway'

const SAND = '#f3e2bd'
const SAND_WET = '#dcc598'
const SHALLOW = '#9fdcd6'
const DEEP = '#4fa3bd'

// ======================= 地形與海 =======================
/** 一座島的海岸：離岸距離（負 = 岸上）、地面高度、要鋪沙灘與海底的範圍。小鎮和賽車島共用 */
export interface ShoreSpec {
  dist: (x: number, z: number) => number
  ground: (x: number, z: number) => number
  box: [x0: number, x1: number, z0: number, z1: number]
  step: number
  glints: number
  /** 海岸線從哪裡往外找（島不在原點時要給） */
  center?: [number, number]
  /** 形狀不規則、不能從中心往外找時，直接給算好的海岸線 */
  line?: { x: number; z: number; nx: number; nz: number }[]
  /** 地面另外上色（例如內陸鋪草地）：d 是離岸距離，直接改 c */
  paint?: (x: number, z: number, d: number, c: THREE.Color) => void
}
const TOWN_SHORE: ShoreSpec = { dist: shoreDist, ground: groundY, box: [-78, 78, -74, 84], step: 1, glints: 70 }

/** 沙灘＋海底：顏色依離岸距離漸層，越遠越深 */
function terrainGeometry({ dist: shoreDist, ground: groundY, box, step, paint }: ShoreSpec) {
  const [x0, x1, z0, z1] = box
  const nx = (x1 - x0) / step
  const nz = (z1 - z0) / step
  const geo = new THREE.PlaneGeometry(x1 - x0, z1 - z0, nx, nz).rotateX(-Math.PI / 2).translate((x0 + x1) / 2, 0, (z0 + z1) / 2)
  const pos = geo.attributes.position
  const col = new Float32Array(pos.count * 3)
  const c = new THREE.Color()
  const [sand, wet, shallow, deep] = [SAND, SAND_WET, SHALLOW, DEEP].map((h) => new THREE.Color(h))
  const step01 = THREE.MathUtils.smoothstep
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i)
    const z = pos.getZ(i)
    const d = shoreDist(x, z)
    pos.setY(i, groundY(x, z) - 0.03)
    c.copy(sand).lerp(wet, step01(d, -2.4, -0.6)).lerp(shallow, step01(d, 0, 2.6)).lerp(deep, step01(d, 2.5, 15))
    paint?.(x, z, d, c)
    c.toArray(col, i * 3)
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3))
  geo.computeVertexNormals()
  return geo
}

/** 沿著海岸線取樣（從原點往每個方向找 dist = level 的點與朝外的法線）；島要大致是凸的 */
export function shoreLine(n: number, shoreDist: (x: number, z: number) => number = TOWN_SHORE.dist, level = 0, [cx, cz]: [number, number] = [0, 0]) {
  const out: { x: number; z: number; nx: number; nz: number }[] = []
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2
    const dx = Math.cos(a)
    const dz = Math.sin(a)
    let lo = 0
    let hi = 200
    for (let k = 0; k < 26; k++) {
      const m = (lo + hi) / 2
      if (shoreDist(cx + dx * m, cz + dz * m) < level) lo = m
      else hi = m
    }
    const x = cx + dx * lo
    const z = cz + dz * lo
    const e = 0.2
    const gx = shoreDist(x + e, z) - shoreDist(x - e, z)
    const gz = shoreDist(x, z + e) - shoreDist(x, z - e)
    const l = Math.hypot(gx, gz) || 1
    out.push({ x, z, nx: gx / l, nz: gz / l })
  }
  return out
}

const SHORE_N = 420
/** 一道會來回拍打的白色浪花 */
function Foam({ line, phase, base, width, opacity }: { line: ReturnType<typeof shoreLine>; phase: number; base: number; width: number; opacity: number }) {
  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry()
    const n = line.length
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 6), 3).setUsage(THREE.DynamicDrawUsage))
    g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * 6).map((_, i) => (i % 3 === 1 ? 1 : 0)), 3))
    const idx: number[] = []
    for (let i = 0; i < n; i++) {
      const a = i * 2
      const b = ((i + 1) % n) * 2
      idx.push(a, b, a + 1, b, b + 1, a + 1)
    }
    g.setIndex(idx)
    return g
  }, [line])
  const mat = useMemo(() => new THREE.MeshLambertMaterial({ color: '#ffffff', transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide }), [opacity])
  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    const p = geo.attributes.position as THREE.BufferAttribute
    const a = p.array as Float32Array
    line.forEach((s, i) => {
      const beat = Math.sin(t * 0.9 + phase + Math.sin(i * 0.11) * 0.7)
      const off = base + beat * 0.55 + Math.sin(i * 0.53) * 0.12
      const w = width * (0.75 + 0.35 * Math.sin(i * 0.37 + phase)) * (0.8 - beat * 0.3)
      for (let k = 0; k < 2; k++) {
        const d = off + k * w
        const j = (i * 2 + k) * 3
        a[j] = s.x + s.nx * d
        a[j + 1] = (d < 0 ? SEA_Y * ((d + 3.5) / 3.5) : SEA_Y) + 0.035
        a[j + 2] = s.z + s.nz * d
      }
    })
    p.needsUpdate = true
  })
  return <mesh geometry={geo} material={mat} frustumCulled={false} renderOrder={1} />
}

/** 海面上一閃一閃的小波紋 */
function Glints({ spec }: { spec: ShoreSpec }) {
  const { dist: shoreDist, box, glints: GLINTS } = spec
  const mesh = useRef<THREE.InstancedMesh>(null)
  const list = useMemo(() => {
    const out: { x: number; z: number; p: number; s: number }[] = []
    for (let i = 0; out.length < GLINTS && i < 4000; i++) {
      const r = (k: number) => {
        const v = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453
        return v - Math.floor(v)
      }
      const x = box[0] + r(1) * (box[1] - box[0])
      const z = box[2] + r(2) * (box[3] - box[2])
      const d = shoreDist(x, z)
      if (d > 4.5 && d < 24) out.push({ x, z, p: r(3) * 6.28, s: 0.7 + r(4) * 0.8 })
    }
    return out
  }, [shoreDist, box, GLINTS])
  const m4 = useMemo(() => new THREE.Matrix4(), [])
  useFrame(({ clock }) => {
    const m = mesh.current
    if (!m) return
    const t = clock.elapsedTime
    list.forEach((g, i) => {
      const k = Math.max(0, Math.sin(t * 0.8 + g.p)) * g.s
      m4.makeScale(k, 1, k * 0.9).setPosition(g.x + Math.sin(t * 0.2 + g.p) * 0.8, SEA_Y + 0.03, g.z)
      m.setMatrixAt(i, m4)
    })
    m.instanceMatrix.needsUpdate = true
  })
  const geo = useMemo(() => new THREE.CapsuleGeometry(0.05, 0.9, 3, 8).rotateZ(Math.PI / 2).scale(1, 0.1, 1), [])
  return (
    <instancedMesh ref={mesh} args={[geo, undefined, list.length]} frustumCulled={false} renderOrder={1}>
      <meshLambertMaterial color="#f4fdfb" transparent opacity={0.6} depthWrite={false} />
    </instancedMesh>
  )
}

/** 草地：比圍籬大一圈、邊緣彎彎的；北邊一直延伸到山腳下 */
function grassGeometry() {
  const pts: THREE.Vector2[] = []
  const L = BOUNDS.minX - 1.1, R = BOUNDS.maxX + 1.1, B = BOUNDS.maxZ + 0.7
  const w = (v: number) => Math.sin(v * 0.9) * 0.22 + Math.sin(v * 0.37 + 1) * 0.28
  for (let z = -66; z <= B - 1.5; z++) pts.push(new THREE.Vector2(L + w(z), z))
  for (let x = L + 1.5; x <= R - 1.5; x++) pts.push(new THREE.Vector2(x, B + w(x)))
  for (let z = B - 1.5; z >= -66; z--) pts.push(new THREE.Vector2(R + w(z + 9), z))
  // ShapeGeometry 在 xy 平面，轉到地面後 y → -z
  return new THREE.ShapeGeometry(new THREE.Shape(pts.map((p) => new THREE.Vector2(p.x, -p.y)))).rotateX(-Math.PI / 2)
}

export function IslandGround({ grass }: { grass: string }) {
  const lawn = useMemo(grassGeometry, [])
  return (
    <>
      <Shore spec={TOWN_SHORE} />
      <mesh geometry={lawn} material={tm(grass)} receiveShadow />
    </>
  )
}

/** 漸層沙灘、海、兩道浪花和海面波光 */
export function Shore({ spec, n = SHORE_N }: { spec: ShoreSpec; n?: number }) {
  const terrain = useMemo(() => terrainGeometry(spec), [spec])
  const line = useMemo(() => spec.line ?? shoreLine(n, spec.dist, 0, spec.center), [n, spec])
  const sandMat = useMemo(() => toonMat('#ffffff', { vertexColors: true }), [])
  const sea = useMemo(() => new THREE.MeshLambertMaterial({ color: '#8fdce0', transparent: true, opacity: 0.42, depthWrite: false }), [])
  useEffect(() => () => terrain.dispose(), [terrain])
  return (
    <>
      <mesh geometry={terrain} material={sandMat} receiveShadow />
      {/* 更遠的海底，避免看到邊界 */}
      <mesh rotation-x={-Math.PI / 2} position-y={-2.5} material={tm(DEEP)}>
        <planeGeometry args={[500, 500]} />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position-y={SEA_Y} material={sea} renderOrder={-1}>
        <planeGeometry args={[500, 500]} />
      </mesh>
      <Foam line={line} phase={0} base={-0.2} width={0.75} opacity={0.85} />
      <Foam line={line} phase={2.4} base={2.3} width={0.35} opacity={0.5} />
      <Glints spec={spec} />
    </>
  )
}

// ======================= 山 =======================
/** 圓潤的山：高度曲線轉一圈，再加一點稜線起伏 */
function peak(r: number, h: number, seed: number, sharp: boolean, from = 0, grow = 1) {
  const seg = 40
  const rows = 14
  const pos: number[] = []
  const idx: number[] = []
  for (let j = 0; j <= rows; j++) {
    for (let i = 0; i <= seg; i++) {
      const a = (i / seg) * Math.PI * 2
      // from > 0 時只做山頂那一截（雪），下緣做成波浪
      const edge = from ? from + Math.sin(a * 5 + seed) * 0.05 + Math.sin(a * 3 + seed * 2) * 0.04 : 0
      const k = edge + (1 - edge) * (j / rows)
      const ridge = 1 + (Math.sin(a * 3 + seed) * 0.1 + Math.sin(a * 5 + seed * 1.7) * 0.06) * (1 - k * 0.6)
      const rad = r * Math.pow(Math.max(0, 1 - k), sharp ? 0.95 : 0.82) * ridge * grow
      pos.push(Math.cos(a) * rad, h * (1 - Math.pow(1 - k, sharp ? 0.92 : 1.35)) + (from ? 0.06 : 0), Math.sin(a) * rad)
    }
  }
  for (let j = 0; j < rows; j++)
    for (let i = 0; i < seg; i++) {
      const a = j * (seg + 1) + i
      idx.push(a, a + seg + 1, a + 1, a + 1, a + seg + 1, a + seg + 2)
    }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setIndex(idx)
  g.computeVertexNormals()
  return g
}

/** [x, z, 半徑, 高, 前後排] */
const PEAKS: [number, number, number, number, 0 | 1][] = [
  // 前排：矮矮的丘陵
  [-29, -30.5, 5, 2, 0], [-19, -30.8, 5.4, 2.3, 0], [-7.6, -30.5, 5, 1.9, 0], [4.6, -31, 5.6, 2.4, 0], [16.5, -30.6, 5.2, 2.1, 0], [28, -30.5, 5.2, 2, 0],
  // 後排：主峰（高度配合鏡頭，站在北邊圍籬旁看得到山頂）
  [-24.5, -36, 6.6, 6, 1], [-13.4, -36.6, 7.2, 7.2, 1], [-1.6, -37.2, 7.8, 7.9, 1], [10.8, -36.6, 7, 6.8, 1], [22.6, -36.2, 7, 6.2, 1],
  // 最遠一排：把山和山之間的空隙補起來
  [-31, -44, 9, 7, 1], [-18.5, -45, 9, 8, 1], [-6.5, -46, 10, 9, 1], [5.5, -46, 10, 9, 1], [17.5, -45, 9, 8, 1], [31, -44, 9, 7, 1],
]
const HILL: Record<Season, [string, string, string]> = {
  // [丘陵, 主峰, 山頂]
  spring: ['#8fce78', '#7db58a', '#c9c3a8'],
  summer: ['#7fc068', '#6aa97c', '#b9b59a'],
  autumn: ['#d8a95a', '#b8925f', '#d2c3a0'],
  winter: ['#a9cdb8', '#6f9fa3', '#ffffff'],
}
/** 山腳下的小樹林 */
const WOODS: [number, number, number][] = [
  [-27.5, -26, 1.2], [-24, -27, 1.4], [-18.4, -26.4, 1.1], [-14.8, -27.2, 1.35], [-12, -26.2, 1], [-6, -27, 1.3], [-3, -26, 1.05], [4.4, -26.8, 1.35], [7.2, -26, 1.1],
  [14, -26.6, 1.3], [17, -27.4, 1.1], [20, -26, 1.2], [25, -27, 1.4], [28.4, -25.8, 1.05],
]
export function Mountains({ season, trees }: { season: Season; trees: string[] }) {
  const [hill, main, top] = HILL[season]
  const geos = useMemo(
    () => PEAKS.map(([, , r, h, back], i) => ({ body: peak(r, h, i * 1.9, !!back), cap: back ? peak(r, h, i * 1.9, !!back, season === 'winter' ? 0.46 : 0.74, 1.03) : season === 'winter' ? peak(r, h, i * 1.9, !!back, 0.76, 1.03) : null })),
    [season],
  )
  return (
    <>
      {PEAKS.map(([x, z, , , back], i) => (
        <group key={i} position={[x, -0.05, z]}>
          <mesh geometry={geos[i].body} material={tm(back ? main : hill)} castShadow receiveShadow />
          {geos[i].cap && <mesh geometry={geos[i].cap!} material={tm(top)} receiveShadow />}
        </group>
      ))}
      {WOODS.map(([x, z, s], i) => (
        <Tree key={i} x={x} z={z} s={s} color={trees[i % 3]} />
      ))}
    </>
  )
}

// ======================= 沙灘上的東西 =======================
export function Palm({ x, z, s, y }: { x: number; z: number; s: number; y?: number }) {
  const lean = Math.sin(x * 3.1 + z) * 0.5
  const leaves = 7
  return (
    <group position={[x, (y ?? groundY(x, z)) - 0.05, z]} scale={s} rotation-y={x * 1.3 + z}>
      {/* 一節一節、微微彎的樹幹 */}
      {Array.from({ length: 7 }, (_, i) => {
        const k = i / 6
        return (
          <mesh key={i} position={[lean * k * k, 0.2 + i * 0.4, 0]} rotation-z={-lean * k * 0.6} castShadow material={clay(i % 2 ? '#c79b6d' : '#b98a5e')}>
            <cylinderGeometry args={[0.15 - k * 0.04, 0.2 - k * 0.04, 0.44, 10]} />
          </mesh>
        )
      })}
      <group position={[lean * 1.05, 2.85, 0]}>
        {Array.from({ length: leaves }, (_, i) => (
          <group key={i} rotation-y={(i / leaves) * Math.PI * 2}>
            <mesh position={[0.6, 0.06, 0]} rotation-z={-0.12} scale={[0.68, 0.07, 0.24]} castShadow material={clay(i % 2 ? '#6fb565' : '#83c573')}>
              <sphereGeometry args={[1, 14, 8]} />
            </mesh>
            <mesh position={[1.28, -0.17, 0]} rotation-z={-0.75} scale={[0.4, 0.06, 0.18]} castShadow material={clay(i % 2 ? '#6fb565' : '#83c573')}>
              <sphereGeometry args={[1, 12, 8]} />
            </mesh>
          </group>
        ))}
        {[0, 2.1, 4.2].map((a) => (
          <mesh key={a} position={[Math.cos(a) * 0.17, -0.12, Math.sin(a) * 0.17]} castShadow material={clay('#8a5d3b')}>
            <sphereGeometry args={[0.13, 12, 10]} />
          </mesh>
        ))}
      </group>
    </group>
  )
}

/** 躺椅的座面高度與放大倍率（配合戶外放大的貓） */
export const LOUNGER_S = 1.5
export const LOUNGER_Y = 0.3 * LOUNGER_S
export function Lounger({ x, z, color, rot = 0 }: { x: number; z: number; color: string; rot?: number }) {
  return (
    <group position={[x, 0, z]} rotation-y={rot} scale={LOUNGER_S}>
      {/* 椅面、斜斜的椅背（頭朝北、腳朝海） */}
      <RoundedBox args={[0.86, 0.09, 1.25]} radius={0.04} position={[0, 0.25, 0.28]} castShadow material={clay('#fbf5ea')} />
      <RoundedBox args={[0.7, 0.06, 1.18]} radius={0.03} position={[0, 0.31, 0.28]} material={clay(color)} />
      <group position={[0, 0.27, -0.34]} rotation-x={-0.75}>
        <RoundedBox args={[0.86, 0.8, 0.09]} radius={0.04} position-y={0.38} castShadow material={clay('#fbf5ea')} />
        <RoundedBox args={[0.7, 0.72, 0.06]} radius={0.03} position={[0, 0.38, 0.05]} material={clay(color)} />
        <RoundedBox args={[0.5, 0.18, 0.12]} radius={0.06} position={[0, 0.64, 0.1]} material={clay('#fffaf0')} />
      </group>
      {[[-0.36, -0.25], [0.36, -0.25], [-0.36, 0.8], [0.36, 0.8]].map(([a, b], i) => (
        <mesh key={i} position={[a, 0.11, b]} material={clay('#d9a877')}>
          <cylinderGeometry args={[0.04, 0.04, 0.24, 8]} />
        </mesh>
      ))}
      {/* 陽傘：撐在椅子左後方，八片布條紋 */}
      <group position={[-0.95, 0, -0.45]} rotation-z={0.08}>
        <mesh position-y={0.95} castShadow material={clay('#f6ead2')}>
          <cylinderGeometry args={[0.035, 0.035, 1.9, 8]} />
        </mesh>
        {Array.from({ length: 8 }, (_, i) => (
          <mesh key={i} position-y={1.78} castShadow material={clay(i % 2 ? '#fffaf0' : color)}>
            <coneGeometry args={[0.92, 0.38, 4, 1, true, (i / 8) * Math.PI * 2, Math.PI / 4]} />
          </mesh>
        ))}
        <mesh position-y={2} material={clay(color)}>
          <sphereGeometry args={[0.06, 10, 8]} />
        </mesh>
      </group>
    </group>
  )
}

let logo: THREE.MeshStandardMaterial | null = null
/** 小鎮 logo（和 App 圖示同一張圖） */
function logoMat() {
  if (logo) return logo
  const map = new THREE.TextureLoader().load(`${import.meta.env.BASE_URL}logo.webp`)
  map.colorSpace = THREE.SRGBColorSpace
  map.anisotropy = 8
  return (logo = new THREE.MeshStandardMaterial({ map, roughness: 0.85 }))
}

/** 小鎮入口：兩根柱子、木頭橫樑，中間掛小鎮 logo 圓牌 */
function Gate() {
  const h = GATE.w / 2 + 0.15
  return (
    <group position={[GATE.x, 0, GATE.z]}>
      {[-h, h].map((x) => (
        <group key={x} position-x={x}>
          <RoundedBox args={[0.62, 0.4, 0.62]} radius={0.1} position-y={0.2} castShadow material={clay('#e9dfcc')} />
          <mesh position-y={1.5} castShadow material={clay('#fbf5ea')}>
            <cylinderGeometry args={[0.17, 0.2, 2.5, 14]} />
          </mesh>
          <mesh position-y={2.9} castShadow material={clay('#f5c84f')}>
            <sphereGeometry args={[0.24, 16, 12]} />
          </mesh>
        </group>
      ))}
      <RoundedBox args={[h * 2 + 0.9, 0.3, 0.3]} radius={0.1} position-y={2.5} castShadow material={clay('#8fd3c0')} />
      {/* 小鎮 logo 圓牌（兩面都看得到） */}
      <group position={[0, 3.2, 0]} rotation-x={-0.25}>
        <mesh rotation-x={Math.PI / 2} castShadow material={clay('#fffaf0')}>
          <cylinderGeometry args={[1.02, 1.02, 0.18, 48]} />
        </mesh>
        {[0, Math.PI].map((r) => (
          <group key={r} rotation-y={r}>
            <mesh position-z={0.09} material={clay('#f5c84f')}>
              <torusGeometry args={[0.97, 0.055, 12, 56]} />
            </mesh>
            <mesh position-z={0.096} material={logoMat()}>
              <circleGeometry args={[0.95, 56]} />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  )
}

/** 運河出海口：小鎮邊界的水門小屋，門外一段石階水道，水一階一階流進海 */
const STONE = '#e9dfcc'
const STONE_TOP = '#f3ebdc'
const GATE_X = 1.65 // 水門外側（本地座標，從小鎮邊界往海量）
const CHANNEL_END = 9.1
const STEP0 = 3.0 // 沙灘開始往下斜的地方，從這裡起一階一階往下
const STEP_LEN = 1.2
/** 沙灘高度（沿運河中線） */
const beachY = (s: number, lx: number) => groundY(s * (CANAL.x1 + lx), CANAL.z) - 0.03
/** 水面高度：水門前和運河同高；之後每階取該階起點的沙灘高度，不會被沙地蓋住 */
function mouthY(s: number, lx: number) {
  if (lx < STEP0) return 0.022
  const start = STEP0 + Math.floor((lx - STEP0) / STEP_LEN) * STEP_LEN
  return Math.max(SEA_Y + 0.015, Math.min(0.022, beachY(s, start) + 0.025))
}
/** 水道的水：門內是運河色，門外慢慢變成海色，進到海裡淡出 */
function mouthWater(s: number) {
  const geo = new THREE.PlaneGeometry(1, 1, 120, 4).rotateX(-Math.PI / 2)
  const pos = geo.attributes.position
  const col = new Float32Array(pos.count * 4)
  const a = new THREE.Color('#3fdfe6'), b = new THREE.Color('#a6e2dc'), c = new THREE.Color()
  const ss = THREE.MathUtils.smoothstep
  const x0 = -0.05, x1 = CHANNEL_END + 1.4
  for (let i = 0; i < pos.count; i++) {
    const lx = x0 + (pos.getX(i) + 0.5) * (x1 - x0)
    const lz = pos.getZ(i) * 2 * CANAL.half
    const d = shoreDist(s * (CANAL.x1 + lx), CANAL.z)
    pos.setXYZ(i, lx, mouthY(s, lx), lz)
    c.copy(a).lerp(b, ss(d, -5, 1)).toArray(col, i * 4)
    col[i * 4 + 3] = 1 - ss(d, 0.6, 2.8)
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 4))
  geo.computeVertexNormals()
  return geo
}
const mouthWaterMat = new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide })

function GateHouse() {
  const H = CANAL.half
  const cx = GATE_X / 2 + 0.05
  return (
    <group position-x={cx}>
      {/* 兩座石墩與上面的石樑 */}
      {[-1, 1].map((e) => (
        <group key={e} position-z={e * (H + 0.42)}>
          <RoundedBox args={[1.5, 2.6, 0.84]} radius={0.12} position-y={1.0} castShadow receiveShadow material={tm(STONE)} />
          <RoundedBox args={[1.62, 0.16, 0.96]} radius={0.06} position-y={0.12} material={tm(STONE_TOP)} />
          {/* 閘門滑軌 */}
          <RoundedBox args={[0.18, 2.1, 0.12]} radius={0.04} position={[0, 1.1, -e * 0.46]} material={tm('#7d8590')} />
        </group>
      ))}
      <RoundedBox args={[1.66, 0.42, H * 2 + 1.84]} radius={0.1} position-y={2.42} castShadow receiveShadow material={tm(STONE_TOP)} />
      {/* 木閘門拉起一半，水從下面流出去 */}
      {Array.from({ length: 4 }, (_, i) => (
        <RoundedBox key={i} args={[0.16, 0.26, H * 2 + 0.06]} radius={0.05} position={[0, 1.2 + i * 0.27, 0]} castShadow material={clay(i % 2 ? '#c49465' : '#b4845a')} />
      ))}
      {[-0.7, 0, 0.7].map((z) => (
        <RoundedBox key={z} args={[0.2, 1.12, 0.1]} radius={0.03} position={[0.02, 1.6, z * H]} material={clay('#9c6f4b')} />
      ))}
      {/* 小屋 */}
      <RoundedBox args={[1.34, 1.15, 2.3]} radius={0.12} position-y={3.2} castShadow receiveShadow material={clay('#fbf4e6')} />
      {[-1, 1].map((e) => (
        <RoundedBox key={e} args={[1.62, 0.14, 1.5]} radius={0.06} position={[0, 4.08, e * 0.6]} rotation-x={e * 0.66} castShadow material={clay('#6fa6c9')} />
      ))}
      <RoundedBox args={[1.68, 0.14, 0.16]} radius={0.06} position-y={4.38} material={clay('#5b91b5')} />
      {/* 山牆上的圓窗（朝海、朝鎮各一） */}
      {[-1, 1].map((e) => (
        <group key={e} position={[e * 0.68, 3.28, 0]} rotation-y={(e * Math.PI) / 2}>
          <mesh material={clay('#fffaf0')}><torusGeometry args={[0.24, 0.05, 8, 20]} /></mesh>
          <mesh material={clay('#a9d8f2')}><circleGeometry args={[0.22, 20]} /></mesh>
        </group>
      ))}
      {/* 小門與門前的花盆（朝北的步道那側） */}
      <RoundedBox args={[0.6, 0.86, 0.08]} radius={0.05} position={[0, 3.06, -1.17]} material={clay('#6fa6c9')} />
      <mesh position={[0.18, 3.06, -1.22]} material={clay('#f3c98a')}><sphereGeometry args={[0.045, 8, 6]} /></mesh>
      {[-0.5, 0.5].map((x) => (
        <group key={x} position={[x, 2.7, -1.36]}>
          <RoundedBox args={[0.26, 0.22, 0.26]} radius={0.05} position-y={0.1} material={clay('#e7a07a')} />
          <mesh position-y={0.3} material={clay('#8cc67a')}><sphereGeometry args={[0.16, 10, 8]} /></mesh>
        </group>
      ))}
      {/* 朝海那面的紅色手輪 */}
      <group position={[0.86, 2.42, 0]} rotation-z={Math.PI / 2}>
        <mesh material={clay('#e2655a')}><torusGeometry args={[0.3, 0.05, 8, 22]} /></mesh>
        {[0, 1].map((k) => (
          <mesh key={k} rotation-z={(k * Math.PI) / 2} material={clay('#e2655a')}><cylinderGeometry args={[0.03, 0.03, 0.6, 6]} /></mesh>
        ))}
        <mesh rotation-x={Math.PI / 2} material={clay('#c9524a')}><cylinderGeometry args={[0.07, 0.07, 0.16, 10]} /></mesh>
      </group>
      {/* 屋脊上的小魚風向標 */}
      <group position={[0, 4.45, 0]}>
        <mesh position-y={0.2} material={clay('#6b6f7a')}><cylinderGeometry args={[0.02, 0.02, 0.42, 6]} /></mesh>
        <mesh position-y={0.42} scale={[1.6, 0.7, 0.4]} material={clay('#f2c94c')}><sphereGeometry args={[0.12, 12, 8]} /></mesh>
        <mesh position={[-0.24, 0.42, 0]} rotation-z={Math.PI / 2} scale={[1, 1, 0.4]} material={clay('#f2c94c')}><coneGeometry args={[0.1, 0.14, 3]} /></mesh>
      </group>
    </group>
  )
}

function MouthSide({ s }: { s: number }) {
  const geo = useMemo(() => mouthWater(s), [s])
  const H = CANAL.half
  // 每一階的落差處擺一道白色水花
  const drops: number[] = []
  for (let lx = STEP0 + STEP_LEN; lx < CHANNEL_END; lx += STEP_LEN) if (mouthY(s, lx - 0.05) - mouthY(s, lx + 0.05) > 0.015) drops.push(lx)
  return (
    <group position={[s * CANAL.x1, 0, CANAL.z]} scale={[s, 1, 1]}>
      <mesh geometry={geo} material={mouthWaterMat} renderOrder={1} userData={{ noMerge: true }} />
      <GateHouse />
      {/* 門外的石階水道 */}
      <RoundedBox args={[CHANNEL_END - GATE_X, 0.9, H * 2 + 0.9]} radius={0.12} position={[(GATE_X + CHANNEL_END) / 2, -0.78, 0]} receiveShadow material={tm(STONE)} />
      {[-1, 1].map((e) => (
        <group key={e}>
          <RoundedBox args={[CHANNEL_END - GATE_X, 0.74, 0.32]} radius={0.08} position={[(GATE_X + CHANNEL_END) / 2, -0.24, e * (H + 0.2)]} castShadow receiveShadow material={tm(STONE)} />
          <RoundedBox args={[CHANNEL_END - GATE_X + 0.04, 0.06, 0.38]} radius={0.03} position={[(GATE_X + CHANNEL_END) / 2, 0.14, e * (H + 0.2)]} material={tm(STONE_TOP)} />
          <RoundedBox args={[0.62, 0.62, 0.62]} radius={0.12} position={[CHANNEL_END, -0.12, e * (H + 0.2)]} castShadow receiveShadow material={tm(STONE_TOP)} />
        </group>
      ))}
      {drops.map((lx) => (
        <RoundedBox key={lx} args={[0.2, 0.1, H * 2 - 0.06]} radius={0.05} position={[lx, mouthY(s, lx + 0.05) + 0.03, 0]} material={clay('#f2fbfa')} />
      ))}
    </group>
  )
}

function CanalMouth() {
  return (
    <>
      <MouthSide s={-1} />
      <MouthSide s={1} />
    </>
  )
}

/** 馬路盡頭的紅白護欄 */
function RoadEnds() {
  return (
    <>
      {AVENUES.flatMap(([z, x0, x1]) =>
        // 北邊大道的西端是往賽車島的拱門，不放護欄
        [x0 + 0.55, x1 - 0.55].filter((x) => x > 0 || z !== TOWN_ARCH.z).map((x) => (
          <group key={`${x}${z}`} position={[x, 0, z]}>
            {[-1, 0, 1].map((k) => (
              <RoundedBox key={k} args={[0.24, 0.7, 0.24]} radius={0.06} position={[0, 0.35, k * (ROAD_HALF - 0.1)]} castShadow material={clay('#f8eedb')} />
            ))}
            {Array.from({ length: 6 }, (_, i) => (
              <RoundedBox key={i} args={[0.16, 0.26, 0.6]} radius={0.04} position={[0, 0.66, (i - 2.5) * 0.58]} castShadow material={clay(i % 2 ? '#fffaf0' : '#ee8a78')} />
            ))}
          </group>
        )),
      )}
    </>
  )
}

const ROCK_C = ['#b9b2a8', '#a9a299', '#c6bfb4']
/** 不會動的島嶼裝飾（放進 Merged 一起合併） */
export function IslandProps({ season, trees }: { season: Season; trees: string[] }) {
  const { minX, maxX, minZ, maxZ } = BOUNDS
  const g0 = GATE.x - GATE.w / 2 - 0.15
  const g1 = GATE.x + GATE.w / 2 + 0.15
  return (
    <>
      <Fence from={[minX, minZ]} to={[maxX, minZ]} />
      {/* 東西兩側的圍籬在運河兩岸斷開，不要插在水裡 */}
      {[minX, maxX].map((x) => (
        <group key={x}>
          {x === minX ? (
            <>
              <Fence from={[x, minZ]} to={[x, TOWN_ARCH.z - 2.3]} />
              <Fence from={[x, TOWN_ARCH.z + 2.3]} to={[x, CANAL.z - CANAL.half - 0.45]} />
            </>
          ) : (
            <Fence from={[x, minZ]} to={[x, CANAL.z - CANAL.half - 0.45]} />
          )}
          <Fence from={[x, CANAL.z + CANAL.half + 0.45]} to={[x, maxZ]} />
        </group>
      ))}
      <Fence from={[minX, maxZ]} to={[g0, maxZ]} />
      <Fence from={[g1, maxZ]} to={[maxX, maxZ]} />
      <Mountains season={season} trees={trees} />
      <Gate />
      <CanalMouth />
      <RoadEnds />
      <RaceGate />
      {PALMS.map(([x, z, s], i) => (
        <Palm key={i} x={x} z={z} s={s} />
      ))}
      {LOUNGERS.map(([x, z, c], i) => (
        <Lounger key={i} x={x} z={z} color={c} />
      ))}
      {REEF.map(([x, z, r], i) => (
        <mesh key={i} position={[x, groundY(x, z) + r * 0.2, z]} rotation-y={i * 1.7} scale={[r, r * 0.75, r * 1.15]} castShadow receiveShadow material={clay(ROCK_C[i % 3])}>
          <sphereGeometry args={[1, 18, 12]} />
        </mesh>
      ))}
    </>
  )
}

/** 浮球繩：提醒不能再往外游，會跟著海浪上下浮 */
const BUOY_Z = 50.6
export function BuoyLine() {
  const g = useRef<THREE.Group>(null)
  const xs = useMemo(() => Array.from({ length: 39 }, (_, i) => -28.5 + i * 1.5), [])
  useFrame(({ clock }) => {
    g.current?.children.forEach((o, i) => {
      o.position.y = SEA_Y + 0.08 + Math.sin(clock.elapsedTime * 1.4 + i * 0.6) * 0.05
    })
  })
  return (
    <>
      <group ref={g}>
        {xs.map((x, i) => (
          <mesh key={x} position={[x, SEA_Y, BUOY_Z + Math.sin(x * 0.22) * 0.3]} scale={i % 4 ? 0.13 : 0.26} castShadow material={clay(i % 4 ? '#fffaf0' : '#ee8a78')}>
            <sphereGeometry args={[1, 14, 10]} />
          </mesh>
        ))}
      </group>
    </>
  )
}
