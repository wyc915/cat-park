// 小鎮街景：車道、人行道、斑馬線、廣場、運河與橋、公車站、遊樂場、來回行駛的車子
import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { RoundedBox } from '@react-three/drei'
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { SportsField } from './SportsField'
import {
  AVENUES,
  BRIDGES,
  BRIDGE_HALF,
  BUS_STOP,
  CANAL,
  CROSSWALKS,
  FOUNTAIN,
  PATHS,
  PLAYGROUND,
  PLAZA,
  ROAD_HALF,
  STREETS,
  WALK_W,
} from '../../data/townMap'
import { clay } from './Building'
import { profile, ribbon, type P2 } from './shapes'
import { Fence } from './Props'
import { Merged } from './Merged'
import { makeTraffic } from '../../systems/traffic'

import { glowMats } from './SceneLighting'
import { playerPos } from './Player'
import { npcPositions } from './Npc'

export const ROAD = '#a19c98'
const ROAD_LINE = '#fffbf5'
const WALK = '#ffe6da'
const CURB = '#f6cdb9'
const PLAZA_C = '#a9d45a'
const PLAZA_RING = '#ffe9d3'
const PATH_C = '#fbe8d6'
const WATER = '#3fdfe6'
const BANK = '#ffe6cf'
const BRIDGE_C = '#ffeed3'

const GROOVE = '#f7d3c3' // 人行道磚縫

const flat = (w: number, d: number) => new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2)

/** 地面：車道、標線、人行道、斑馬線、廣場、步道、運河 */
export function TownGround() {
  const parts: { key: string; x: number; z: number; y: number; w: number; d: number; c: string }[] = []
  const add = (x: number, z: number, w: number, d: number, c: string, y: number) => parts.push({ key: `${parts.length}`, x, z, y, w, d, c })
  const R = ROAD_HALF
  const S = WALK_W
  for (const [z, x0, x1] of AVENUES) {
    const w = x1 - x0
    const cx = (x0 + x1) / 2
    add(cx, z, w, R * 2, ROAD, 0.014)
    add(cx, z - R - S / 2, w, S, WALK, 0.02)
    add(cx, z + R + S / 2, w, S, WALK, 0.02)
    add(cx, z - R - 0.04, w, 0.1, CURB, 0.024)
    add(cx, z + R + 0.04, w, 0.1, CURB, 0.024)
    // 磚縫：每格一條，遇到路口就跳過
    for (const s of [-1, 1]) {
      const zz = z + s * (R + S / 2)
      const cuts = [x0, ...STREETS.flatMap(([sx]) => [sx - R, sx + R]).sort((a, b) => a - b), x1]
      for (let i = 0; i < cuts.length; i += 2) add((cuts[i] + cuts[i + 1]) / 2, zz, cuts[i + 1] - cuts[i], 0.03, GROOVE, 0.0235)
      for (let x = x0 + 0.8; x < x1; x += 1.1) if (!STREETS.some(([sx]) => Math.abs(sx - x) < R)) add(x, zz, 0.03, S, GROOVE, 0.0235)
    }
    // 中央虛線
    for (let x = x0 + 1; x < x1 - 1; x += 2.4)
      if (!STREETS.some(([sx]) => Math.abs(sx - x - 0.6) < R + 0.6) && !CROSSWALKS.some(([cx2, cz]) => cz === z && Math.abs(cx2 - x - 0.6) < 2.4))
        add(x + 0.6, z, 1.2, 0.12, ROAD_LINE, 0.018)
  }
  for (const [x, z0, z1] of STREETS) {
    const d = z1 - z0 - 2 * (R + S)
    const cz = (z0 + z1) / 2
    add(x, cz, R * 2, d, ROAD, 0.014)
    add(x - R - S / 2, cz, S, d, WALK, 0.02)
    add(x + R + S / 2, cz, S, d, WALK, 0.02)
    for (const s of [-1, 1]) {
      const xx = x + s * (R + S / 2)
      add(xx, cz, 0.03, d, GROOVE, 0.0235)
      for (let z = z0 + R + S + 0.5; z < z1 - R - S; z += 1.1) add(xx, z, S, 0.03, GROOVE, 0.0235)
    }
    for (let z = z0 + R + S + 1; z < z1 - R - S - 1; z += 2.4) if (Math.abs(z + 0.6) > 1.8) add(x, z + 0.6, 0.12, 1.2, ROAD_LINE, 0.018)
    // Continue asphalt through the footpath on each side of the intersection.
    for (const cz of [z0 + R + S / 2, z1 - R - S / 2]) add(x, cz, 2 * R + 0.02, S + 0.08, ROAD, 0.028)
    // 路口
    add(x, z0, R * 2, R * 2, ROAD, 0.027)
    add(x, z1, R * 2, R * 2, ROAD, 0.027)
  }
  // 斑馬線
  for (const [x, z, horiz] of CROSSWALKS) {
    for (let i = -3; i <= 3; i++) {
      if (horiz) add(x + i * 0.42, z, 0.24, R * 2 - 0.3, ROAD_LINE, 0.019)
      else add(x, z + i * 0.42, R * 2 - 0.3, 0.24, ROAD_LINE, 0.019)
    }
  }
  // 廣場
  add((PLAZA.x0 + PLAZA.x1) / 2, (PLAZA.z0 + PLAZA.z1) / 2, PLAZA.x1 - PLAZA.x0, PLAZA.z1 - PLAZA.z0, PLAZA_C, 0.016)
  for (const [x, z, w, d] of PATHS) add(x, z, w, d, PATH_C, 0.016)
  // 運河：岸邊石頭 + 水面
  const cw = CANAL.x1 - CANAL.x0
  const ccx = (CANAL.x0 + CANAL.x1) / 2
  add(ccx, CANAL.z, cw, CANAL.half * 2 + 0.7, BANK, 0.017)
  add(ccx, CANAL.z, cw, CANAL.half * 2, WATER, 0.022)
  add(ccx, CANAL.z - CANAL.half + 0.2, cw, 0.4, '#33c4cc', 0.024)

  return (
    <group>
      {parts.map((p) => (
        <mesh key={p.key} geometry={flat(p.w, p.d)} position={[p.x, p.y, p.z]} receiveShadow material={clay(p.c)} />
      ))}
      {/* 廣場上噴水池周圍的一圈花磚 */}
      <mesh rotation-x={-Math.PI / 2} position={[FOUNTAIN.x, 0.019, FOUNTAIN.z]} material={clay(PLAZA_RING)}>
        <ringGeometry args={[2.1, 2.7, 40]} />
      </mesh>
      {/* 運河岸邊的矮石緣 */}
      {[-1, 1].map((s) =>
        canalSegments().map(([x0, x1], i) => (
          <RoundedBox
            key={`${s}-${i}`}
            args={[x1 - x0, 0.22, 0.3]}
            radius={0.08}
            position={[(x0 + x1) / 2, 0.11, CANAL.z + s * (CANAL.half + 0.2)]}
            castShadow
            receiveShadow
            material={clay(BANK)}
          />
        )),
      )}
      {[-1, 1].flatMap((side) =>
        canalSegments().map(([a, b], i) => {
          const z = CANAL.z + side * (CANAL.half + 0.22)
          return <Fence key={side + 'bank' + i} from={[a, z]} to={[b, z]} />
        }),
      )}
      {canalSegments().flatMap(([a, b], i) =>
        Array.from({ length: Math.floor((b - a) / 4) }, (_, j) => (
          <group key={i + 'ripple' + j} position={[a + 2 + j * 4, 0.038, CANAL.z + Math.sin(j) * 0.63]}>
            {[0, 1].map((q) => (
              <RoundedBox key={q} args={[0.84 - 0.35 * q, 0.025, 0.133]} radius={0.01} position={[0.3 * q, 0, 0.33 * q]} material={clay('#eafff9')} />
            ))}
          </group>
        )),
      )}
      {BRIDGES.map((x) => (
        <Bridge key={x} x={x} />
      ))}
      <BusStop />
      <Playground />
      <SportsField />
    </group>
  )
}

/** 運河岸邊被橋切開的區段 */
export function canalSegments(): [number, number][] {
  const out: [number, number][] = []
  let x = CANAL.x0
  for (const b of [...BRIDGES].sort((a, b) => a - b)) {
    out.push([x, b - BRIDGE_HALF])
    x = b + BRIDGE_HALF
  }
  out.push([x, CANAL.x1])
  return out
}

const bridgeLength = CANAL.half * 2 + 1.4
const ARCH = 0.36 // 橋面中央拱起的高度
const deckY = (z: number) => 0.06 + ARCH * (1 - ((z * 2) / bridgeLength) ** 2)
export function bridgeHeight(x: number, z: number) {
  const dz = z - CANAL.z
  if (Math.abs(dz) > bridgeLength / 2 + 0.24 || !BRIDGES.some((b) => Math.abs(x - b) < BRIDGE_HALF)) return 0
  return (deckY(dz) + 0.072) * (1 - THREE.MathUtils.smoothstep(Math.abs(dz), bridgeLength / 2, bridgeLength / 2 + 0.24))
}
/** 兩側扶手：一整條拱形石欄，底下留出橋洞 */
const parapet = (() => {
  const half = bridgeLength / 2
  const top: P2[] = []
  const under: P2[] = []
  for (let i = 0; i <= 12; i++) {
    const z = -half + (i / 12) * bridgeLength
    top.push([z, deckY(z) + 0.36])
    const u = -(half - 0.5) + (i / 12) * (bridgeLength - 1)
    under.unshift([u, 0.02 + (ARCH - 0.06) * (1 - (u / (half - 0.5)) ** 2)])
  }
  return profile([...top, [half, 0.01], ...under, [-half, 0.01]], 0.26, 0.04, 0.045)
})()
export function Bridge({ x }: { x: number }) {
  const len = bridgeLength
  return (
    <group position={[x, 0, CANAL.z]}>
      {Array.from({ length: 11 }, (_, i) => {
        const z = ((i - 5) * len) / 11
        return (
          <RoundedBox
            key={i}
            args={[BRIDGE_HALF * 2, 0.144, len / 11 + 0.012]}
            position={[0, deckY(z), z]}
            rotation-x={Math.atan((8 * ARCH * z) / len ** 2)}
            radius={0.025}
            smoothness={2}
            material={clay(i % 2 ? BRIDGE_C : '#ffe9c9')}
            receiveShadow
          />
        )
      })}
      {[-1, 1].map((t) => (
        <mesh key={t} geometry={parapet} position-x={t * (BRIDGE_HALF - 0.12)} castShadow receiveShadow material={clay('#ffe3bd')} />
      ))}
      {[-1, 1].flatMap((t) =>
        [-1, 1].map((u) => (
          <group key={t + ':' + u} position={[t * (BRIDGE_HALF - 0.12), 0, u * (len / 2 - 0.16)]}>
            <RoundedBox args={[0.46, 0.8, 0.46]} position-y={0.4} radius={0.06} castShadow material={clay('#ffe3bd')} />
            <RoundedBox args={[0.52, 0.1, 0.52]} position-y={0.8} radius={0.04} material={clay(BRIDGE_C)} />
            <mesh position-y={1.07} castShadow material={clay('#fff3df')}>
              <sphereGeometry args={[0.25, 20, 14]} />
            </mesh>
          </group>
        )),
      )}
    </group>
  )
}

/** 公車亭玻璃 */
const glassMat = new THREE.MeshStandardMaterial({ color: '#b5ecf5', transparent: true, opacity: 0.42, roughness: 0.25, depthWrite: false, side: THREE.DoubleSide })
const roofGlass = new THREE.MeshStandardMaterial({ color: '#79d3f2', transparent: true, opacity: 0.8, roughness: 0.25, side: THREE.DoubleSide })
const METAL = '#8f878b'
export function BusStop() {
  const { x, z } = BUS_STOP
  return (
    <group position={[x, 0, z]}>
      {/* 背板與兩側玻璃 */}
      <mesh position={[0, 0.98, 0.68]} material={glassMat}>
        <boxGeometry args={[2.86, 1.5, 0.04]} />
      </mesh>
      {[-1.46, 1.46].map((px) => (
        <mesh key={px} position={[px, 0.98, 0.02]} material={glassMat}>
          <boxGeometry args={[0.04, 1.5, 1.3]} />
        </mesh>
      ))}
      <mesh position-y={1.42} rotation-z={Math.PI / 2} material={roofGlass} castShadow>
        <cylinderGeometry args={[0.95, 0.95, 3.1, 26, 1, true, Math.PI / 2 - 1.02, 2.04]} />
      </mesh>
      {[-1.5, -0.5, 0.5, 1.5].map((px) => (
        <mesh key={px} position={[px, 1.42, 0]} rotation={[0, Math.PI / 2, Math.PI / 2 - 1.02]} castShadow material={clay('#f4f1ee')}>
          <torusGeometry args={[0.957, Math.abs(px) > 1 ? 0.075 : 0.05, 10, 28, 2.04]} />
        </mesh>
      ))}
      {[-0.81, 0.81].map((pz) => (
        <RoundedBox key={pz} args={[3.2, 0.13, 0.13]} radius={0.05} smoothness={2} position={[0, 1.91, pz]} castShadow material={clay(METAL)} />
      ))}
      {[-1.46, 1.46].flatMap((px) =>
        [-0.74, 0.74].map((pz) => (
          <RoundedBox key={px + ':' + pz} args={[0.15, 1.92, 0.15]} radius={0.04} smoothness={2} position={[px, 0.96, pz]} castShadow material={clay(METAL)} />
        )),
      )}
      {/* 站牌：圓牌上畫一台小公車 */}
      <group position={[1.9, 0, -0.35]}>
        <mesh position-y={0.9} castShadow material={clay('#f6eedd')}>
          <cylinderGeometry args={[0.05, 0.05, 1.8, 8]} />
        </mesh>
        <mesh position-y={1.95} rotation-x={Math.PI / 2} castShadow material={clay('#fffaf0')}>
          <cylinderGeometry args={[0.34, 0.34, 0.08, 24]} />
        </mesh>
        <mesh position-y={1.95} material={clay('#8fc4cf')}>
          <torusGeometry args={[0.34, 0.04, 8, 24]} />
        </mesh>
        <RoundedBox args={[0.38, 0.22, 0.06]} radius={0.04} position={[0, 1.97, -0.06]} material={clay('#f2a56b')} />
        {[-0.1, 0.1].map((wx) => (
          <mesh key={wx} position={[wx, 1.85, -0.08]} material={clay('#6b6670')}>
            <sphereGeometry args={[0.04, 8, 6]} />
          </mesh>
        ))}
      </group>
    </group>
  )
}

const RAIL_PANEL = (() => {
  const s = new THREE.Shape([[-0.4, -0.24], [0.4, -0.24], [0.4, 0.24], [-0.4, 0.24]].map(([a, b]) => new THREE.Vector2(a, b)))
  s.holes.push(new THREE.Path().absarc(0, 0, 0.15, 0, Math.PI * 2, true))
  return s
})()
const SLIDE: P2[] = [[0.42, 1.4], [0.72, 1.38], [0.98, 1.2], [1.24, 0.9], [1.5, 0.6], [1.78, 0.36], [2.08, 0.24], [2.42, 0.2]]
const slideBed = ribbon(SLIDE, 0.82, 0.03, 0.07)
const slideRail = ribbon(SLIDE, 0.13, 0.21, 0.09, 0.04)
const stairRail = ribbon([[-1.82, 0.16], [-0.5, 1.46]], 0.11, 0.17, 0.15, 0.035)
export function Playground({ slideOnly = false }: { slideOnly?: boolean }) {
  const { x, z } = PLAYGROUND
  return (
    <group position={[x, 0, z]}>
      {!slideOnly && (
        <>
          <mesh rotation-x={-Math.PI / 2} position-y={0.017} material={clay(PLAZA_C)}>
            <circleGeometry args={[3.6, 36]} />
          </mesh>
        </>
      )}
      <group position={[-1.4, 0, -0.6]}>
        <RoundedBox args={[1.1, 0.12, 1.1]} radius={0.05} position-y={1.36} castShadow material={clay('#ffe0a8')} />
        {[
          [-0.45, -0.45],
          [0.45, -0.45],
          [-0.45, 0.45],
          [0.45, 0.45],
        ].map(([px, pz]) => (
          <mesh key={`${px}${pz}`} position={[px, 1.16, pz]} castShadow material={clay('#ffe9d0')}>
            <cylinderGeometry args={[0.09, 0.09, 2.32, 14]} />
          </mesh>
        ))}
        <mesh geometry={slideBed} castShadow material={clay('#ffd04a')} />
        {[-1, 1].map((t) => (
          <group key={t}>
            <mesh geometry={slideRail} position-x={t * 0.43} castShadow material={clay('#ffc53a')} />
            <mesh geometry={stairRail} position-x={t * 0.47} castShadow material={clay('#ffe9d0')} />
            {/* 粉紅斜屋頂，奶油色封邊 */}
            <RoundedBox args={[0.98, 0.15, 1.42]} radius={0.06} rotation-z={-t * 0.6} position={[t * 0.37, 2.52, 0]} castShadow material={clay('#ff9fae')} />
            {[-1, 1].map((u) => (
              <RoundedBox key={u} args={[1.02, 0.19, 0.14]} radius={0.055} rotation-z={-t * 0.6} position={[t * 0.37, 2.51, u * 0.74]} castShadow material={clay('#ffeedd')} />
            ))}
            {/* 側面護欄：中間有圓窗 */}
            <mesh position={[t * 0.46, 1.66, 0]} rotation-y={Math.PI / 2} castShadow material={clay('#ff9fae')}>
              <extrudeGeometry args={[RAIL_PANEL, { depth: 0.06, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 2, curveSegments: 14 }]} />
            </mesh>
          </group>
        ))}
        {[0, 1, 2, 3, 4].map((i) => (
          <RoundedBox key={i} args={[0.86, 0.2, 0.34]} radius={0.04} position={[0, 0.15 + 0.255 * i, -1.66 + i * 0.26]} castShadow material={clay('#ffe0a8')} />
        ))}
        {/* 腳邊的圓灌木 */}
        {[
          [-0.72, 0.62, 0.3],
          [-0.82, 0.16, 0.22],
          [0.74, 0.66, 0.27],
          [-0.72, -0.86, 0.27],
        ].map(([bx, bz, r], i) => (
          <mesh key={i} position={[bx, r * 0.8, bz]} castShadow material={clay('#98d244')}>
            <sphereGeometry args={[r, 18, 14]} />
          </mesh>
        ))}
      </group>
      {!slideOnly && (
        <>
          <group position={[1.5, 0, 0.2]}>
            {[-1, 1].map((s) => (
              <group key={s} position-x={s * 0.95}>
                <mesh position={[0, 0.9, 0.3]} rotation-x={-0.3} castShadow material={clay('#9ccc8a')}>
                  <cylinderGeometry args={[0.06, 0.06, 1.9, 8]} />
                </mesh>
                <mesh position={[0, 0.9, -0.3]} rotation-x={0.3} castShadow material={clay('#9ccc8a')}>
                  <cylinderGeometry args={[0.06, 0.06, 1.9, 8]} />
                </mesh>
              </group>
            ))}
            <mesh position-y={1.78} rotation-z={Math.PI / 2} castShadow material={clay('#9ccc8a')}>
              <cylinderGeometry args={[0.06, 0.06, 2.1, 8]} />
            </mesh>
            <Swing x={-0.45} phase={0} />
            <Swing x={0.45} phase={1.7} />
          </group>
          {/* 沙坑 */}
          <group position={[0.6, 0, 2.2]}>
            <RoundedBox args={[1.8, 0.2, 1.1]} radius={0.08} position-y={0.1} castShadow material={clay('#f6eedd')} />
            <mesh rotation-x={-Math.PI / 2} position-y={0.21} material={clay('#f3dfae')}>
              <planeGeometry args={[1.55, 0.85]} />
            </mesh>
            <mesh position={[0.4, 0.3, 0]} material={clay('#ffcb36')}>
              <coneGeometry args={[0.14, 0.24, 10]} />
            </mesh>
          </group>
        </>
      )}
    </group>
  )
}

function Swing({ x, phase }: { x: number; phase: number }) {
  const ref = useRef<THREE.Group>(null)
  useFrame((s) => {
    if (ref.current) ref.current.rotation.x = Math.sin(s.clock.elapsedTime * 1.6 + phase) * 0.18
  })
  return (
    <group ref={ref} position={[x, 1.78, 0]} userData={{ noMerge: true }}>
      {[-0.17, 0.17].map((rx) => (
        <mesh key={rx} position={[rx, -0.6, 0]} material={clay('#ffdec0')}>
          <cylinderGeometry args={[0.015, 0.015, 1.2, 4]} />
        </mesh>
      ))}
      <RoundedBox args={[0.44, 0.06, 0.24]} radius={0.03} position-y={-1.2} castShadow material={clay('#f6d77a')} />
    </group>
  )
}

// ── 車子：在路網裡自己開（規則在 systems/traffic.ts），前方有貓就停下來 ──
/** 車道寬 1.6，車子縮小一點才能會車 */
const CAR_K = 0.88
export function Traffic() {
  const refs = useRef<(THREE.Group | null)[]>([])
  const traffic = useMemo(() => makeTraffic(), [])
  const tmp = useMemo(() => ({ a: { x: 0, z: 0 }, b: { x: 0, z: 0 } }), [])
  useFrame(({ clock }, dt) => {
    traffic.step(Math.min(dt, 0.05), [playerPos, ...npcPositions.values()])
    traffic.cars.forEach((v, i) => {
      const g = refs.current[i]
      if (!g) return
      // 前後輪各自落在路線上，轉彎時車身自然跟著轉
      const { a, b } = tmp
      traffic.ahead(v, v.len * 0.3, a)
      traffic.ahead(v, -v.len * 0.3, b)
      g.position.set((a.x + b.x) / 2, v.v > 0.2 ? Math.abs(Math.sin(clock.elapsedTime * 7 + i)) * 0.018 : 0, (a.z + b.z) / 2)
      g.rotation.y = Math.atan2(a.x - b.x, a.z - b.z)
    })
  })
  return (
    <group userData={{ noMerge: true }}>
      {traffic.cars.map((v, i) => (
        <group key={i} ref={(el) => void (refs.current[i] = el)} scale={CAR_K}>
          <Merged>
            {v.kind === 'bus' ? <Bus color={v.color} />
              : v.kind === 'truck' ? <Truck color={v.color} />
              : v.kind === 'taxi' ? <Taxi color={v.color} />
              : v.kind === 'icecream' ? <IceCreamVan color={v.color} />
              : v.kind === 'mail' ? <MailVan color={v.color} />
              : v.kind === 'pickup' ? <Pickup color={v.color} />
              : <Car color={v.color} />}
          </Merged>
        </group>
      ))}
    </group>
  )
}

const WHEEL = '#7a7073'
const GLASS = '#78b4e6'
const GLASS_V = '#9590d0'
function Wheels({ len, w, r = 0.34 }: { len: number; w: number; r?: number }) {
  return (
    <>
      {[-1, 1].flatMap((sx) =>
        [-1, 1].map((sz) => (
          <group key={sx + ':' + sz} position={[sx * w, r, sz * len]} rotation-z={Math.PI / 2}>
            <mesh position-y={-sx * 0.125} material={clay('#d9d3d2')}>
              <cylinderGeometry args={[r * 0.52, r * 0.56, 0.05, 20]} />
            </mesh>
            <mesh castShadow material={clay(WHEEL)}>
              <latheGeometry args={[TYRE.map(([a, b]) => new THREE.Vector2(a * r, b)), 24]} />
            </mesh>
          </group>
        )),
      )}
    </>
  )
}
const TYRE: P2[] = [[0, -0.13], [0.82, -0.13], [0.95, -0.1], [1, -0.04], [1, 0.04], [0.95, 0.1], [0.82, 0.13], [0, 0.13]]
function Lights({ z, w, y = 0.7, r = 0.155 }: { z: number; w: number; y?: number; r?: number }) {
  return (
    <>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * w, y, z]} scale={[1, 1, 0.6]} material={glowMats.bulb}>
          <sphereGeometry args={[r, 18, 14]} />
        </mesh>
      ))}
    </>
  )
}

/** 斜面上的玻璃：貼在側面輪廓兩點之間 */
function Pane({ a, b, w, color, k = 0.74, at = 0.52 }: { a: P2; b: P2; w: number; color: string; k?: number; at?: number }) {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1])
  return (
    <RoundedBox
      args={[w, len * k, 0.07]}
      radius={0.033}
      smoothness={3}
      position={[0, a[1] + (b[1] - a[1]) * at, a[0] + (b[0] - a[0]) * at]}
      rotation-x={Math.atan2(b[0] - a[0], b[1] - a[1])}
      material={clay(color)}
    />
  )
}

// 車身：側面輪廓擠出成圓角實體，車頂略往內收；側窗是同一塊玻璃貫穿左右
const CAR_T: [number, number] = [0.95, 0.24]
const carBody = profile([[-1.38, 0.3], [1.38, 0.3], [1.44, 0.82], [1.2, 1.0], [0.72, 1.08], [0.28, 1.72], [-0.72, 1.72], [-1.12, 1.08], [-1.42, 0.98]], 1.5, 0.2, 0.15, CAR_T)
const carGlass = mergeGeometries([
  profile([[0.6, 1.1], [0.27, 1.56], [-0.14, 1.56], [-0.14, 1.1]], 1.52, 0.07, 0.015, CAR_T),
  profile([[-0.26, 1.1], [-0.26, 1.56], [-0.66, 1.56], [-0.94, 1.1]], 1.52, 0.07, 0.015, CAR_T),
])!
export function Car({ color }: { color: string }) {
  return (
    <group>
      <mesh geometry={carBody} castShadow material={clay(color)} />
      <mesh geometry={carGlass} material={clay(GLASS)} />
      <Pane a={[0.72, 1.08]} b={[0.28, 1.72]} w={1.06} color={GLASS} />
      <Pane a={[-1.12, 1.08]} b={[-0.72, 1.72]} w={0.98} color={GLASS} k={0.6} at={0.44} />
      <Wheels len={0.88} w={0.68} />
      <Lights z={1.4} w={0.47} />
    </group>
  )
}

const TRUCK_T: [number, number] = [1.0, 0.16]
const cabBody = profile([[0.3, 0.34], [1.78, 0.34], [1.86, 0.86], [1.66, 1.04], [1.3, 1.84], [0.3, 1.84]], 1.5, 0.18, 0.14, TRUCK_T)
const cabGlass = profile([[1.42, 1.1], [1.16, 1.66], [0.68, 1.66], [0.68, 1.1]], 1.52, 0.07, 0.015, TRUCK_T)
export function Truck({ color, box = '#fff0de', plain }: { color: string; box?: string; plain?: boolean }) {
  return (
    <group>
      <RoundedBox args={[1.46, 0.34, 3.4]} radius={0.1} smoothness={3} position={[0, 0.5, -0.1]} castShadow material={clay(color)} />
      <mesh geometry={cabBody} castShadow material={clay(color)} />
      <mesh geometry={cabGlass} material={clay(GLASS_V)} />
      <Pane a={[1.66, 1.04]} b={[1.3, 1.84]} w={1.14} color={GLASS_V} />
      <RoundedBox args={[1.6, 1.6, 2.2]} radius={0.15} smoothness={5} position={[0, 1.46, -0.78]} castShadow material={clay(box)} />
      {/* 車廂側面三道浮雕 */}
      {!plain && [1.3, 1.55, 1.8].map((y) => (
        <mesh key={y} position={[0, y, -0.86]} rotation-x={Math.PI / 2} geometry={ribs} material={clay('#fff6ea')} />
      ))}
      <Wheels len={1.2} w={0.7} />
      <Lights z={1.83} w={0.48} y={0.74} />
    </group>
  )
}
/** 左右各一條圓角肋條 */
const ribs = mergeGeometries([-1, 1].map((s) => new THREE.CapsuleGeometry(0.055, 1.25, 6, 10).translate(s * 0.8, 0, 0)))!

const BUS_T: [number, number] = [1.1, 0.1]
const busBody = profile([[-2.44, 0.34], [2.4, 0.34], [2.5, 0.98], [2.18, 2.1], [-2.4, 2.1]], 1.68, 0.26, 0.17, BUS_T)
const busGlass = mergeGeometries([
  profile([[2.06, 1.14], [1.86, 1.78], [1.26, 1.78], [1.26, 1.14]], 1.7, 0.08, 0.015, BUS_T),
  ...[0.18, -0.9, -1.98].map((z) => profile([[z + 0.86, 1.14], [z + 0.86, 1.78], [z, 1.78], [z, 1.14]], 1.7, 0.08, 0.015, BUS_T)),
])!
export function Bus({ color }: { color: string }) {
  return (
    <group>
      <mesh geometry={busBody} castShadow material={clay(color)} />
      <mesh geometry={busGlass} material={clay(GLASS_V)} />
      <Pane a={[2.5, 0.98]} b={[2.18, 2.1]} w={1.26} color={GLASS_V} />
      <Pane a={[-2.44, 0.98]} b={[-2.4, 2.1]} w={1.26} color={GLASS_V} />
      <Wheels len={1.55} w={0.76} r={0.37} />
      <Lights z={2.46} w={0.52} y={0.76} />
    </group>
  )
}

/** 計程車：腰線一圈黑白格，車頂小燈 */
function Taxi({ color }: { color: string }) {
  return (
    <group>
      <Car color={color} />
      {[-1, 1].flatMap((s) => Array.from({ length: 12 }, (_, i) => (
        <RoundedBox key={`${s}${i}`} args={[0.03, 0.12, 0.17]} radius={0.01} smoothness={1} position={[s * 0.775, 0.86 + (i % 2) * 0.06 - 0.03, -0.94 + i * 0.17]} material={clay(i % 2 ? '#4b4548' : '#fffaf0')} />
      )))}
      <RoundedBox args={[0.5, 0.2, 0.24]} radius={0.07} smoothness={3} position={[0, 1.83, -0.22]} castShadow material={glowMats.bulb} />
    </group>
  )
}

/** 冰淇淋車：粉色車廂、條紋雨棚，車頂一支大甜筒 */
function IceCreamVan({ color }: { color: string }) {
  return (
    <group>
      <Truck color="#a8e0cc" box={color} plain />
      {[-1, 1].map((s) => (
        <group key={s}>
          <RoundedBox args={[0.06, 0.62, 1.3]} radius={0.025} smoothness={2} position={[s * 0.8, 1.5, -0.8]} material={clay('#fffaf0')} />
          <RoundedBox args={[0.06, 0.48, 1.14]} radius={0.02} smoothness={2} position={[s * 0.82, 1.5, -0.8]} material={clay(GLASS)} />
          {Array.from({ length: 6 }, (_, i) => (
            <RoundedBox key={i} args={[0.36, 0.05, 0.25]} radius={0.02} smoothness={2} position={[s * 0.94, 1.88, -1.425 + i * 0.25]} rotation-z={-s * 0.45} material={clay(i % 2 ? '#fffaf0' : '#f2788f')} />
          ))}
        </group>
      ))}
      <group position={[0, 2.26, -0.8]}>
        <mesh position-y={0.3} rotation-x={Math.PI} castShadow material={clay('#e0a45c')}><coneGeometry args={[0.32, 0.72, 20]} /></mesh>
        <mesh position-y={0.78} castShadow material={clay('#fff3dc')}><sphereGeometry args={[0.38, 20, 16]} /></mesh>
        <mesh position-y={1.12} castShadow material={clay('#ff9fb6')}><sphereGeometry args={[0.28, 20, 16]} /></mesh>
        <mesh position-y={1.42} material={clay('#e2574c')}><sphereGeometry args={[0.1, 12, 10]} /></mesh>
      </group>
    </group>
  )
}

/** 郵務車：紅車廂，兩側和車頂一個信封 */
function MailVan({ color }: { color: string }) {
  const letter = (
    <>
      <RoundedBox args={[0.9, 0.6, 0.06]} radius={0.028} smoothness={2} material={clay('#fffaf0')} />
      {[-1, 1].map((s) => (
        <RoundedBox key={s} args={[0.54, 0.05, 0.04]} radius={0.018} smoothness={1} position={[s * 0.21, 0.1, 0.035]} rotation-z={s * 0.6} material={clay('#e8a08f')} />
      ))}
    </>
  )
  return (
    <group>
      <Truck color="#fff0de" box={color} plain />
      {[-1, 1].map((s) => <group key={s} position={[s * 0.81, 1.5, -0.8]} rotation-y={(s * Math.PI) / 2}>{letter}</group>)}
      <group position={[0, 2.28, -0.8]} rotation-x={-Math.PI / 2}>{letter}</group>
    </group>
  )
}

/** 小貨卡：開放車斗，載著花和水果 */
function Pickup({ color }: { color: string }) {
  return (
    <group>
      <RoundedBox args={[1.46, 0.34, 3.4]} radius={0.1} smoothness={3} position={[0, 0.5, -0.1]} castShadow material={clay(color)} />
      <mesh geometry={cabBody} castShadow material={clay(color)} />
      <mesh geometry={cabGlass} material={clay(GLASS_V)} />
      <Pane a={[1.66, 1.04]} b={[1.3, 1.84]} w={1.14} color={GLASS_V} />
      {[-1, 1].map((s) => <RoundedBox key={s} args={[0.12, 0.46, 2.0]} radius={0.05} smoothness={2} position={[s * 0.7, 0.86, -0.78]} castShadow material={clay(color)} />)}
      <RoundedBox args={[1.46, 0.46, 0.12]} radius={0.05} smoothness={2} position={[0, 0.86, -1.76]} castShadow material={clay(color)} />
      {[[-0.32, -0.3, '#ff9a4a'], [0.32, -0.3, '#f2788f'], [-0.32, -1.2, '#ffd45c'], [0.32, -1.2, '#e2574c']].map(([x, z, c]) => (
        <group key={`${x}${z}`} position={[x as number, 0.86, z as number]}>
          <RoundedBox args={[0.56, 0.4, 0.74]} radius={0.05} smoothness={2} castShadow material={clay('#d8a272')} />
          {[[-0.13, -0.19], [0.13, -0.19], [-0.13, 0.04], [0.13, 0.04], [0, 0.24], [0, -0.07]].map(([a, b], i) => (
            <mesh key={i} position={[a, 0.24 + (i === 5 ? 0.12 : 0), b]} castShadow material={clay(c as string)}><sphereGeometry args={[0.13, 12, 10]} /></mesh>
          ))}
        </group>
      ))}
      <Wheels len={1.2} w={0.7} />
      <Lights z={1.83} w={0.48} y={0.74} />
    </group>
  )
}
