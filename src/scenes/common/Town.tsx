// 小鎮街景：車道、人行道、斑馬線、廣場、運河與橋、公車站、遊樂場、鯨魚噴水池、來回行駛的車子
import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { RoundedBox } from '@react-three/drei'
import * as THREE from 'three'
import {
  AVENUES, BOUNDS, BRIDGES, BRIDGE_HALF, BUS_STOP, CANAL, CAR_LOOP, CROSSWALKS, FOUNTAIN, PATHS, PLAYGROUND, PLAZA, ROAD_HALF, STREETS, WALK_W,
} from '../../data/townMap'
import { clay } from './Building'
import { tm } from './Props'
import { glowMats } from './SceneLighting'
import { playerPos } from './Player'
import { npcPositions } from './Npc'

export const ROAD = '#bdb9b4'
const ROAD_LINE = '#f6f1e6'
const WALK = '#ebe3d5'
const CURB = '#ddd3c2'
const PLAZA_C = '#f1e4c8'
const PLAZA_RING = '#e6d2ad'
const PATH_C = '#efe2c6'
const WATER = '#86cbc6'
const BANK = '#e9dfcc'
const BRIDGE_C = '#f6eedd'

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
    // 中央虛線
    for (let x = x0 + 1; x < x1 - 1; x += 2.4) if (!CROSSWALKS.some(([cx2, cz]) => cz === z && Math.abs(cx2 - x - 0.6) < 2.4)) add(x + 0.6, z, 1.2, 0.12, ROAD_LINE, 0.018)
  }
  for (const [x, z0, z1] of STREETS) {
    const d = z1 - z0 - 2 * (R + S)
    const cz = (z0 + z1) / 2
    add(x, cz, R * 2, d, ROAD, 0.014)
    add(x - R - S / 2, cz, S, d, WALK, 0.02)
    add(x + R + S / 2, cz, S, d, WALK, 0.02)
    for (let z = z0 + R + S + 1; z < z1 - R - S - 1; z += 2.4) if (Math.abs(z + 0.6) > 1.8) add(x, z + 0.6, 0.12, 1.2, ROAD_LINE, 0.018)
    // 路口
    add(x, z0, R * 2, R * 2, ROAD, 0.015)
    add(x, z1, R * 2, R * 2, ROAD, 0.015)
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
  add(ccx, CANAL.z - CANAL.half + 0.2, cw, 0.4, '#79bdb8', 0.024)

  return (
    <group>
      {parts.map((p) => (
        <mesh key={p.key} geometry={flat(p.w, p.d)} position={[p.x, p.y, p.z]} receiveShadow material={tm(p.c)} />
      ))}
      {/* 廣場上噴水池周圍的一圈花磚 */}
      <mesh rotation-x={-Math.PI / 2} position={[FOUNTAIN.x, 0.019, FOUNTAIN.z]} material={tm(PLAZA_RING)}>
        <ringGeometry args={[2.1, 2.7, 40]} />
      </mesh>
      {/* 運河岸邊的矮石緣 */}
      {[-1, 1].map((s) =>
        canalSegments().map(([x0, x1], i) => (
          <RoundedBox key={`${s}-${i}`} args={[x1 - x0, 0.22, 0.3]} radius={0.08} position={[(x0 + x1) / 2, 0.11, CANAL.z + s * (CANAL.half + 0.2)]} castShadow receiveShadow material={tm(BANK)} />
        )),
      )}
      {/* 睡蓮葉 */}
      {[[-23, 16.4], [-15.5, 17.7], [3.4, 16.5], [16, 17.6], [24, 16.6]].map(([x, z], i) => (
        <mesh key={i} rotation-x={-Math.PI / 2} position={[x, 0.03, z]} material={tm('#9fd08c')}>
          <circleGeometry args={[0.32, 14, 0.4, Math.PI * 1.8]} />
        </mesh>
      ))}
      {BRIDGES.map((x) => (
        <Bridge key={x} x={x} />
      ))}
      <BusStop />
      <Playground />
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

function Bridge({ x }: { x: number }) {
  const len = CANAL.half * 2 + 1.4
  return (
    <group position={[x, 0, CANAL.z]}>
      {/* 橋面 */}
      <RoundedBox args={[BRIDGE_HALF * 2, 0.16, len]} radius={0.06} position-y={0.08} receiveShadow castShadow material={tm(BRIDGE_C)} />
      <mesh rotation-x={-Math.PI / 2} position-y={0.17} material={tm('#ece1c9')}>
        <planeGeometry args={[BRIDGE_HALF * 2 - 0.6, len - 0.2]} />
      </mesh>
      {/* 兩側欄杆（圓角矮牆 + 拱形缺口的樣子用柱子表現） */}
      {[-1, 1].map((s) => (
        <group key={s} position-x={s * (BRIDGE_HALF - 0.14)}>
          <RoundedBox args={[0.24, 0.16, len - 0.1]} radius={0.07} position-y={0.62} castShadow material={tm(BRIDGE_C)} />
          {[-1.6, -0.8, 0, 0.8, 1.6].map((z) => (
            <RoundedBox key={z} args={[0.2, 0.46, 0.2]} radius={0.06} position={[0, 0.36, z * (len / 4.2)]} castShadow material={tm(BRIDGE_C)} />
          ))}
          {[-1, 1].map((e) => (
            <mesh key={e} position={[0, 0.82, e * (len / 2 - 0.12)]} castShadow material={tm('#f3c98a')}>
              <sphereGeometry args={[0.13, 12, 10]} />
            </mesh>
          ))}
        </group>
      ))}
      {/* 橋下的拱（側面看得到） */}
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * BRIDGE_HALF * 0.98, 0.02, 0]} rotation-y={Math.PI / 2} material={tm('#e3d6bd')}>
          <torusGeometry args={[CANAL.half * 0.85, 0.12, 8, 24, Math.PI]} />
        </mesh>
      ))}
    </group>
  )
}

function BusStop() {
  const { x, z } = BUS_STOP
  return (
    <group position={[x, 0, z]}>
      <RoundedBox args={[2.8, 1.6, 0.12]} radius={0.05} position={[0, 0.95, 0.55]} castShadow material={tm('#cfe6ea')} />
      <RoundedBox args={[3.2, 0.14, 1.4]} radius={0.06} position={[0, 1.85, 0.1]} castShadow material={tm('#8fc4cf')} />
      {[-1.4, 1.4].map((px) => (
        <mesh key={px} position={[px, 0.92, 0.55]} castShadow material={tm('#f6eedd')}>
          <cylinderGeometry args={[0.06, 0.06, 1.84, 8]} />
        </mesh>
      ))}
      {/* 站牌：圓牌上畫一台小公車 */}
      <group position={[1.9, 0, -0.35]}>
        <mesh position-y={0.9} castShadow material={tm('#f6eedd')}>
          <cylinderGeometry args={[0.05, 0.05, 1.8, 8]} />
        </mesh>
        <mesh position-y={1.95} rotation-x={Math.PI / 2} castShadow material={tm('#fffaf0')}>
          <cylinderGeometry args={[0.34, 0.34, 0.08, 24]} />
        </mesh>
        <mesh position-y={1.95} material={tm('#8fc4cf')}>
          <torusGeometry args={[0.34, 0.04, 8, 24]} />
        </mesh>
        <RoundedBox args={[0.38, 0.22, 0.06]} radius={0.04} position={[0, 1.97, -0.06]} material={tm('#f2a56b')} />
        {[-0.1, 0.1].map((wx) => (
          <mesh key={wx} position={[wx, 1.85, -0.08]} material={tm('#6b6670')}>
            <sphereGeometry args={[0.04, 8, 6]} />
          </mesh>
        ))}
      </group>
    </group>
  )
}

function Playground() {
  const { x, z } = PLAYGROUND
  return (
    <group position={[x, 0, z]}>
      {/* 地墊 */}
      <mesh rotation-x={-Math.PI / 2} position-y={0.017} material={tm('#f2d9b8')}>
        <circleGeometry args={[3.6, 36]} />
      </mesh>
      {/* 溜滑梯 */}
      <group position={[-1.4, 0, -0.6]}>
        <RoundedBox args={[1.1, 0.12, 1.1]} radius={0.05} position-y={1.4} castShadow material={tm('#f6d77a')} />
        {[[-0.45, -0.45], [0.45, -0.45], [-0.45, 0.45], [0.45, 0.45]].map(([px, pz]) => (
          <mesh key={`${px}${pz}`} position={[px, 0.7, pz]} castShadow material={tm('#8fc4cf')}>
            <cylinderGeometry args={[0.06, 0.06, 1.4, 8]} />
          </mesh>
        ))}
        <RoundedBox args={[0.9, 0.08, 2.2]} radius={0.04} position={[0, 0.72, 1.45]} rotation-x={0.62} castShadow material={tm('#ef9a86')} />
        <mesh position={[0, 1.95, 0]} castShadow material={tm('#ef9a86')}>
          <coneGeometry args={[0.85, 0.7, 4]} />
        </mesh>
      </group>
      {/* 盪鞦韆 */}
      <group position={[1.5, 0, 0.2]}>
        {[-1, 1].map((s) => (
          <group key={s} position-x={s * 0.95}>
            <mesh position={[0, 0.9, 0.3]} rotation-x={0.3} castShadow material={tm('#9ccc8a')}>
              <cylinderGeometry args={[0.06, 0.06, 1.9, 8]} />
            </mesh>
            <mesh position={[0, 0.9, -0.3]} rotation-x={-0.3} castShadow material={tm('#9ccc8a')}>
              <cylinderGeometry args={[0.06, 0.06, 1.9, 8]} />
            </mesh>
          </group>
        ))}
        <mesh position-y={1.78} rotation-z={Math.PI / 2} castShadow material={tm('#9ccc8a')}>
          <cylinderGeometry args={[0.06, 0.06, 2.1, 8]} />
        </mesh>
        <Swing x={-0.45} phase={0} />
        <Swing x={0.45} phase={1.7} />
      </group>
      {/* 沙坑 */}
      <group position={[0.6, 0, 2.2]}>
        <RoundedBox args={[1.8, 0.2, 1.1]} radius={0.08} position-y={0.1} castShadow material={tm('#f6eedd')} />
        <mesh rotation-x={-Math.PI / 2} position-y={0.21} material={tm('#f3dfae')}>
          <planeGeometry args={[1.55, 0.85]} />
        </mesh>
        <mesh position={[0.4, 0.3, 0]} material={tm('#ef9a86')}>
          <coneGeometry args={[0.14, 0.24, 10]} />
        </mesh>
      </group>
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
        <mesh key={rx} position={[rx, -0.6, 0]} material={tm('#e9dfcc')}>
          <cylinderGeometry args={[0.015, 0.015, 1.2, 4]} />
        </mesh>
      ))}
      <RoundedBox args={[0.44, 0.06, 0.24]} radius={0.03} position-y={-1.2} castShadow material={tm('#f6d77a')} />
    </group>
  )
}

/** 鯨魚噴水池 */
export function WhaleFountain() {
  const spout = useRef<THREE.Group>(null)
  useFrame((s) => {
    const t = s.clock.elapsedTime
    if (spout.current) spout.current.children.forEach((c, i) => {
      const k = ((t * 0.9 + i / 3) % 1)
      c.position.y = 2.15 + k * 0.7
      c.position.x = Math.sin(i * 2.1) * k * 0.35
      c.scale.setScalar(1 - k * 0.6)
    })
  })
  const blue = '#9fc0e3'
  return (
    <group position={[FOUNTAIN.x, 0, FOUNTAIN.z]}>
      <mesh position-y={0.25} receiveShadow castShadow material={tm('#f1e9dc')}>
        <cylinderGeometry args={[1.6, 1.7, 0.5, 32]} />
      </mesh>
      <mesh position-y={0.5} material={tm('#e6dccb')}>
        <torusGeometry args={[1.55, 0.09, 8, 40]} />
      </mesh>
      <mesh position-y={0.47} rotation-x={-Math.PI / 2} material={glowMats.fountain}>
        <circleGeometry args={[1.45, 32]} />
      </mesh>
      {/* 鯨魚 */}
      <group position-y={0.95}>
        <mesh castShadow material={tm(blue)} scale={[0.95, 0.72, 0.78]}>
          <sphereGeometry args={[0.75, 24, 18]} />
        </mesh>
        <mesh position={[0, -0.22, 0.18]} material={tm('#f6eedd')} scale={[0.75, 0.42, 0.66]}>
          <sphereGeometry args={[0.75, 20, 14]} />
        </mesh>
        {/* 尾巴 */}
        <mesh position={[0, 0.25, -0.72]} rotation-x={-0.7} castShadow material={tm(blue)}>
          <coneGeometry args={[0.22, 0.6, 12]} />
        </mesh>
        {[-1, 1].map((s) => (
          <mesh key={s} position={[s * 0.22, 0.6, -0.95]} rotation-z={s * -0.6} castShadow material={tm(blue)} scale={[1, 0.35, 0.7]}>
            <sphereGeometry args={[0.24, 12, 8]} />
          </mesh>
        ))}
        {/* 鰭 */}
        {[-1, 1].map((s) => (
          <mesh key={s} position={[s * 0.68, -0.15, 0.15]} rotation-z={s * 0.6} castShadow material={tm(blue)} scale={[1, 0.3, 0.6]}>
            <sphereGeometry args={[0.24, 12, 8]} />
          </mesh>
        ))}
        {/* 眼睛與腮紅 */}
        {[-1, 1].map((s) => (
          <group key={s}>
            <mesh position={[s * 0.3, 0.08, 0.55]} material={tm('#4a3c3a')}>
              <sphereGeometry args={[0.055, 10, 8]} />
            </mesh>
            <mesh position={[s * 0.42, -0.04, 0.48]} material={tm('#f2a9a0')} scale={[1, 0.6, 0.5]}>
              <sphereGeometry args={[0.07, 10, 8]} />
            </mesh>
          </group>
        ))}
      </group>
      {/* 噴出的水柱 */}
      <group ref={spout} userData={{ noMerge: true }}>
        {[0, 1, 2].map((i) => (
          <mesh key={i} position-y={2.2} material={glowMats.fountain}>
            <sphereGeometry args={[0.17, 12, 10]} />
          </mesh>
        ))}
      </group>
      <mesh position-y={1.85} material={glowMats.fountain} userData={{ noMerge: true }}>
        <cylinderGeometry args={[0.06, 0.1, 0.5, 8]} />
      </mesh>
    </group>
  )
}

// ── 車子：沿著環狀道路行駛，前方有貓就停下來 ──
const loopLen = (() => {
  let s = 0
  for (let i = 0; i < CAR_LOOP.length; i++) {
    const a = CAR_LOOP[i]
    const b = CAR_LOOP[(i + 1) % CAR_LOOP.length]
    s += Math.hypot(b[0] - a[0], b[1] - a[1])
  }
  return s
})()
function loopAt(s: number, out: { x: number; z: number }) {
  s = ((s % loopLen) + loopLen) % loopLen
  for (let i = 0; i < CAR_LOOP.length; i++) {
    const a = CAR_LOOP[i]
    const b = CAR_LOOP[(i + 1) % CAR_LOOP.length]
    const l = Math.hypot(b[0] - a[0], b[1] - a[1])
    if (s <= l) {
      out.x = a[0] + ((b[0] - a[0]) * s) / l
      out.z = a[1] + ((b[1] - a[1]) * s) / l
      return out
    }
    s -= l
  }
  return out
}
/** 公車站在環線上的位置 */
const BUS_S = BUS_STOP.x - CAR_LOOP[0][0]

interface Vehicle {
  kind: 'car' | 'bus' | 'truck'
  color: string
  s: number
  speed: number
  v: number
  wait: number
  len: number
}
const VEHICLES: Vehicle[] = [
  { kind: 'bus', color: '#8fcfb0', s: 4, speed: 2.6, v: 0, wait: 0, len: 5 },
  { kind: 'car', color: '#ef9a86', s: 30, speed: 3.4, v: 0, wait: 0, len: 2.9 },
  { kind: 'car', color: '#f6d77a', s: 52, speed: 3.2, v: 0, wait: 0, len: 2.9 },
  { kind: 'truck', color: '#9fc0e3', s: 72, speed: 2.9, v: 0, wait: 0, len: 3.6 },
  { kind: 'car', color: '#c9b3e0', s: 90, speed: 3.3, v: 0, wait: 0, len: 2.9 },
]

export function Traffic() {
  const refs = useRef<(THREE.Group | null)[]>([])
  const tmp = useMemo(() => ({ a: { x: 0, z: 0 }, b: { x: 0, z: 0 }, c: { x: 0, z: 0 } }), [])
  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, 0.05)
    VEHICLES.forEach((v, i) => {
      // 前方有貓（玩家或居民）→ 停車；跟前車保持距離
      loopAt(v.s + v.len / 2 + 1.6, tmp.a)
      let blocked = Math.hypot(tmp.a.x - playerPos.x, tmp.a.z - playerPos.z) < 2.2
      if (!blocked) for (const p of npcPositions.values()) if (Math.hypot(tmp.a.x - p.x, tmp.a.z - p.z) < 1.5) blocked = true
      for (const o of VEHICLES) {
        if (o === v) continue
        const gap = (((o.s - v.s) % loopLen) + loopLen) % loopLen
        if (gap < (o.len + v.len) / 2 + 2) blocked = true
      }
      // 公車到站停一下
      if (v.kind === 'bus') {
        const d = (((BUS_S - v.s) % loopLen) + loopLen) % loopLen
        if (d < 0.15 && v.wait <= 0) v.wait = 4
      }
      if (v.wait > 0) {
        v.wait -= dt
        blocked = true
        if (v.wait <= 0) v.s += 0.2
      }
      const target = blocked ? 0 : v.speed
      v.v += (target - v.v) * Math.min(1, dt * (blocked ? 6 : 1.5))
      v.s = (v.s + v.v * dt) % loopLen
      const g = refs.current[i]
      if (!g) return
      loopAt(v.s, tmp.b)
      loopAt(v.s + 1.4, tmp.c)
      g.position.set(tmp.b.x, 0, tmp.b.z)
      const yaw = Math.atan2(tmp.c.x - tmp.b.x, tmp.c.z - tmp.b.z)
      let diff = yaw - g.rotation.y
      diff = Math.atan2(Math.sin(diff), Math.cos(diff))
      g.rotation.y += diff * Math.min(1, dt * 6)
      g.children[0].position.y = v.v > 0.2 ? Math.abs(Math.sin(v.s * 3)) * 0.02 : 0
    })
  })
  return (
    <group userData={{ noMerge: true }}>
      {VEHICLES.map((v, i) => (
        <group key={i} ref={(el) => void (refs.current[i] = el)}>
          <group>{v.kind === 'bus' ? <Bus color={v.color} /> : v.kind === 'truck' ? <Truck color={v.color} /> : <Car color={v.color} />}</group>
        </group>
      ))}
    </group>
  )
}

const WHEEL = '#77727b'
const GLASS = '#cfe6f2'
function Wheels({ len, w }: { len: number; w: number }) {
  return (
    <>
      {[-1, 1].flatMap((sx) =>
        [-1, 1].map((sz) => (
          <mesh key={`${sx}${sz}`} position={[sx * w, 0.3, sz * len]} rotation-z={Math.PI / 2} castShadow material={clay(WHEEL)}>
            <cylinderGeometry args={[0.3, 0.3, 0.22, 16]} />
          </mesh>
        )),
      )}
    </>
  )
}
function Lights({ z, w }: { z: number; w: number }) {
  return (
    <>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * w, 0.68, z]} material={glowMats.bulb}>
          <sphereGeometry args={[0.1, 10, 8]} />
        </mesh>
      ))}
    </>
  )
}
function Car({ color }: { color: string }) {
  return (
    <group>
      <RoundedBox args={[1.45, 0.62, 2.8]} radius={0.26} smoothness={4} position-y={0.6} castShadow material={clay(color)} />
      <RoundedBox args={[1.25, 0.6, 1.5]} radius={0.24} smoothness={4} position={[0, 1.1, -0.15]} castShadow material={clay('#fbf5ea')} />
      <RoundedBox args={[1.3, 0.38, 1.3]} radius={0.14} position={[0, 1.12, -0.15]} material={clay(GLASS)} />
      <Wheels len={0.9} w={0.68} />
      <Lights z={1.38} w={0.45} />
    </group>
  )
}
function Truck({ color }: { color: string }) {
  return (
    <group>
      <RoundedBox args={[1.45, 0.9, 1.3]} radius={0.24} smoothness={4} position={[0, 0.85, 1.05]} castShadow material={clay(color)} />
      <RoundedBox args={[1.3, 0.36, 0.2]} radius={0.08} position={[0, 1.05, 1.66]} material={clay(GLASS)} />
      <RoundedBox args={[1.5, 1.2, 2.2]} radius={0.16} smoothness={4} position={[0, 1.0, -0.65]} castShadow material={clay('#fbf5ea')} />
      <RoundedBox args={[1.45, 0.3, 3.5]} radius={0.12} position-y={0.42} castShadow material={clay('#a39da6')} />
      <Wheels len={1.2} w={0.68} />
      <Lights z={1.72} w={0.45} />
    </group>
  )
}
function Bus({ color }: { color: string }) {
  return (
    <group>
      <RoundedBox args={[1.6, 1.7, 4.9]} radius={0.34} smoothness={4} position-y={1.2} castShadow material={clay('#fbf5ea')} />
      <RoundedBox args={[1.62, 0.6, 4.92]} radius={0.24} position-y={0.62} castShadow material={clay(color)} />
      <RoundedBox args={[1.64, 0.5, 4.4]} radius={0.12} position-y={1.5} material={clay(GLASS)} />
      <RoundedBox args={[1.2, 0.5, 0.1]} radius={0.06} position={[0, 1.5, 2.44]} material={clay(GLASS)} />
      <RoundedBox args={[1.5, 0.1, 4.6]} radius={0.04} position-y={2.08} material={clay(color)} />
      <Wheels len={1.6} w={0.72} />
      <Lights z={2.45} w={0.5} />
    </group>
  )
}

/** 地面外圍（柵欄外）也舖草，避免看到邊界 */
export const WORLD_SIZE = Math.max(BOUNDS.maxX - BOUNDS.minX, BOUNDS.maxZ - BOUNDS.minZ) + 60
