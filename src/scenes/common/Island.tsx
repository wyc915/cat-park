// 小島外圍：沙灘、海、浪花、北邊的山、南邊入口與沙灘上的東西
import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { RoundedBox } from '@react-three/drei'
import * as THREE from 'three'
import { BOUNDS, CANAL, AVENUES, ROAD_HALF } from '../../data/townMap'
import { GATE, LOUNGERS, PALMS, REEF, SEA_Y, groundY, shoreDist } from '../../data/island'
import type { Season } from '../../systems/weather'
import { clay } from './Building'
import { toonMat } from './materials'
import { Fence, Tree, tm } from './Props'

const SAND = '#f3e2bd'
const SAND_WET = '#dcc598'
const SHALLOW = '#9fdcd6'
const DEEP = '#4fa3bd'

// ======================= 地形與海 =======================
/** 沙灘＋海底：顏色依離岸距離漸層，越遠越深 */
function terrainGeometry() {
  const x0 = -78, x1 = 78, z0 = -74, z1 = 84, step = 1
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
    c.toArray(col, i * 3)
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3))
  geo.computeVertexNormals()
  return geo
}

/** 沿著海岸線取樣（每個方向找 shoreDist = 0 的點與朝外的法線） */
function shoreLine(n: number) {
  const out: { x: number; z: number; nx: number; nz: number }[] = []
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2
    const dx = Math.cos(a)
    const dz = Math.sin(a)
    let lo = 0
    let hi = 120
    for (let k = 0; k < 24; k++) {
      const m = (lo + hi) / 2
      if (shoreDist(dx * m, dz * m) < 0) lo = m
      else hi = m
    }
    const x = dx * lo
    const z = dz * lo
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
const GLINTS = 70
function Glints() {
  const mesh = useRef<THREE.InstancedMesh>(null)
  const list = useMemo(() => {
    const out: { x: number; z: number; p: number; s: number }[] = []
    for (let i = 0; out.length < GLINTS && i < 4000; i++) {
      const r = (k: number) => {
        const v = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453
        return v - Math.floor(v)
      }
      const x = -62 + r(1) * 124
      const z = -50 + r(2) * 118
      const d = shoreDist(x, z)
      if (d > 4.5 && d < 24) out.push({ x, z, p: r(3) * 6.28, s: 0.7 + r(4) * 0.8 })
    }
    return out
  }, [])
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
  const terrain = useMemo(terrainGeometry, [])
  const lawn = useMemo(grassGeometry, [])
  const line = useMemo(() => shoreLine(SHORE_N), [])
  const sandMat = useMemo(() => toonMat('#ffffff', { vertexColors: true }), [])
  const sea = useMemo(() => new THREE.MeshLambertMaterial({ color: '#8fdce0', transparent: true, opacity: 0.42, depthWrite: false }), [])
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
      <mesh geometry={lawn} material={tm(grass)} receiveShadow />
      <Foam line={line} phase={0} base={-0.2} width={0.75} opacity={0.85} />
      <Foam line={line} phase={2.4} base={2.3} width={0.35} opacity={0.5} />
      <Glints />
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
function Palm({ x, z, s }: { x: number; z: number; s: number }) {
  const lean = Math.sin(x * 3.1 + z) * 0.5
  const leaves = 7
  return (
    <group position={[x, groundY(x, z) - 0.05, z]} scale={s} rotation-y={x * 1.3 + z}>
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
function Lounger({ x, z, color }: { x: number; z: number; color: string }) {
  return (
    <group position={[x, 0, z]} scale={LOUNGER_S}>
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

/** 小鎮入口：兩根柱子、木頭橫樑，中間掛一個貝殼招牌 */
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
      {/* 貝殼招牌（兩面都看得到） */}
      <group position={[0, 2.95, 0]} rotation-x={-0.25}>
        <mesh rotation-x={Math.PI / 2} castShadow material={clay('#fffaf0')}>
          <cylinderGeometry args={[0.72, 0.72, 0.16, 32]} />
        </mesh>
        {[-1, 1].map((s) =>
          [-2, -1, 0, 1, 2].map((i) => (
            <mesh key={`${s}${i}`} position={[Math.sin(i * 0.42) * 0.24, -0.22 + Math.cos(i * 0.42) * 0.3, s * 0.09]} rotation-z={-i * 0.42} scale={[0.105, 0.32 - Math.abs(i) * 0.02, 0.05]} material={clay(i % 2 ? '#f7b7a6' : '#ee8a78')}>
              <sphereGeometry args={[1, 12, 10]} />
            </mesh>
          )),
        )}
        {[-1, 1].map((s) => (
          <mesh key={s} position={[0, -0.34, s * 0.09]} scale={[0.2, 0.09, 0.05]} material={clay('#ee8a78')}>
            <sphereGeometry args={[1, 12, 8]} />
          </mesh>
        ))}
      </group>
    </group>
  )
}

/** 運河出海口：石頭水道一路伸到海裡 */
function CanalMouth() {
  const len = 8.2
  return (
    <>
      {[-1, 1].map((s) => (
        <group key={s} position={[s * (CANAL.x1 + len / 2), 0, CANAL.z]}>
          <RoundedBox args={[len, 0.9, CANAL.half * 2 + 0.9]} radius={0.12} position-y={-0.436} receiveShadow material={tm('#e9dfcc')} />
          <mesh rotation-x={-Math.PI / 2} position={[0, 0.022, 0]} material={tm('#86cbc6')}>
            <planeGeometry args={[len, CANAL.half * 2]} />
          </mesh>
          {[-1, 1].map((e) => (
            <RoundedBox key={e} args={[len, 0.22, 0.3]} radius={0.08} position={[0, 0.11, e * (CANAL.half + 0.2)]} castShadow receiveShadow material={tm('#e9dfcc')} />
          ))}
          {/* 流進海裡的白色水花 */}
          <RoundedBox args={[0.34, 0.3, CANAL.half * 2 - 0.1]} radius={0.12} position={[s * (len / 2 + 0.04), -0.12, 0]} material={tm('#e8f7f5')} />
        </group>
      ))}
    </>
  )
}

/** 馬路盡頭的紅白護欄 */
function RoadEnds() {
  return (
    <>
      {AVENUES.flatMap(([z, x0, x1]) =>
        [x0 + 0.55, x1 - 0.55].map((x) => (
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
          <Fence from={[x, minZ]} to={[x, CANAL.z - CANAL.half - 0.45]} />
          <Fence from={[x, CANAL.z + CANAL.half + 0.45]} to={[x, maxZ]} />
        </group>
      ))}
      <Fence from={[minX, maxZ]} to={[g0, maxZ]} />
      <Fence from={[g1, maxZ]} to={[maxX, maxZ]} />
      <Mountains season={season} trees={trees} />
      <Gate />
      <CanalMouth />
      <RoadEnds />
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
