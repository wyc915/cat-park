// 玩家開的卡丁車、跟車鏡頭，以及賽道上的居民車與影子車
import { useLayoutEffect, useRef, useState } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { sfx } from '../../systems/audio'
import { TRACK } from '../../systems/raceTrack'
import { NPCS } from '../../data/npcs'
import type { Kart as KartState } from '../../systems/kart'
import { KART_COLORS, ghostPose, race, tickRace, useRace } from '../../systems/raceway'
import { useGame } from '../../store/game'
import { useUi } from '../../store/ui'
import { playerPos } from '../common/Player'
import { GhostKart, Kart } from './Kart'

const PUFFS = 10
const SPARKS = 18
const SPARK = ['#8fd0ff', '#ffb45e', '#ff8fb5'] // 甩尾越久，火花顏色越暖
const m4 = new THREE.Matrix4()
const tint = new THREE.Color()

/** 把車擺到賽道上：上下坡時車身跟著路面傾斜 */
function place(g: THREE.Group, k: KartState) {
  g.position.set(k.x, k.y + 0.05, k.z)
  const N = TRACK.pts.length
  const a = TRACK.pts[(k.i + N - 2) % N], b = TRACK.pts[(k.i + 2) % N]
  g.rotation.set(-Math.atan2(b.y - a.y, 2) * (Math.sin(k.yaw) * b.tx + Math.cos(k.yaw) * b.tz), k.yaw, 0, 'YXZ')
}

/** 放在最前面，讓所有車都用同一幀的位置 */
function Ticker() {
  useFrame((_, dt) => tickRace(Math.min(dt, 0.05)))
  return null
}

/** 7 台居民車 */
export function Rivals({ mine }: { mine: string }) {
  const refs = useRef<(THREE.Group | null)[]>([])
  const car = useRace((s) => s.car)
  const colors = KART_COLORS.filter((c) => c !== mine)
  const rivals = race.field.filter((r) => r.personality)
  // 捏一隻貓要幾十毫秒：一幀只上車一隻，才不會一次卡住
  const [seated, setSeated] = useState(0)
  useFrame(() => {
    if (seated < rivals.length) setSeated(seated + 1)
    rivals.forEach((r, i) => {
      const g = refs.current[i]
      if (!g) return
      place(g, r.kart)
      g.rotation.z = r.kart.steer * 0.05
    })
  })
  return (
    <>
      {rivals.map((r, i) => (
        <group key={r.id} ref={(g) => void (refs.current[i] = g)}>
          <Kart car={car} color={colors[i % colors.length]} no={r.no} look={i < seated ? NPCS[r.id].look : undefined} wear={NPCS[r.id].wear} />
        </group>
      ))}
    </>
  )
}

/** 影子車：重播自己的最佳單圈 */
function Ghost() {
  const car = useRace((s) => s.car)
  const ref = useRef<THREE.Group>(null)
  useFrame(() => {
    const g = ref.current
    if (!g) return
    const p = ghostPose()
    // 貼得太近時藏起來，不要擋到自己的車
    g.visible = !!p && Math.hypot(p.x - race.kart.x, p.z - race.kart.z) > 1.2
    if (!p) return
    g.position.set(p.x, p.y + 0.05, p.z)
    g.rotation.y = p.yaw
  })
  return <group ref={ref} visible={false}><GhostKart car={car} /></group>
}

/** 離「頭上有東西」的路段多遠：交叉橋下、隧道裡是 0 */
function toCover(s: number) {
  let d = Infinity
  if (TRACK.crossing) d = Math.abs(s - 2 - TRACK.crossing.sUnder)
  if (TRACK.tunnel) {
    const [a, b] = TRACK.tunnel
    d = Math.min(d, s < a ? a - s : s > b ? s - b : 0)
  }
  return d
}

export function KartDriver() {
  const look = useGame((s) => s.profile?.look)
  const wear = useGame((s) => s.profile?.wear)
  const color = useGame((s) => s.settings.raceColor ?? KART_COLORS[0])
  const mode = useRace((s) => s.mode)
  const car = useRace((s) => s.car)
  const group = useRef<THREE.Group>(null)
  const body = useRef<THREE.Group>(null)
  const puffs = useRef<THREE.InstancedMesh>(null)
  const sparks = useRef<THREE.InstancedMesh>(null)
  const spark = useRef(Array.from({ length: SPARKS }, () => ({ x: 0, y: -9, z: 0, vx: 0, vy: 0, vz: 0, age: 9, c: 0 })))
  const puff = useRef(Array.from({ length: PUFFS }, () => ({ x: 0, y: -9, z: 0, age: 9 })))
  const fx = useRef({ i: 0, wait: 0, thud: 0 })
  const { camera, size } = useThree()
  const cam = useRef({ yaw: race.kart.yaw, low: 0, y: race.kart.y })

  function follow(dt: number) {
    const k = race.kart
    const c = cam.current
    let d = k.yaw - c.yaw
    d = Math.atan2(Math.sin(d), Math.cos(d))
    c.yaw += d * Math.min(1, dt * 4)
    c.y += (k.y - c.y) * Math.min(1, dt * 6)
    // 鑽過交叉橋、開進隧道時鏡頭壓低貼近，才不會被橋面、隧道頂擋住
    const low = 1 - THREE.MathUtils.smoothstep(toCover(TRACK.pts[k.i].s), 9, 17)
    c.low += (low - c.low) * Math.min(1, dt * 7)
    const tall = size.width < size.height ? 1.35 : 1
    // 快速賽車：越快鏡頭拉越遠、看越前面，才來得及反應
    const rush = car === 'formula' ? Math.max(0, k.speed / k.car.max) : 0
    const back = THREE.MathUtils.lerp((7 + rush * 1.6) * tall, 4.6, c.low)
    const up = THREE.MathUtils.lerp((4 + rush * 0.7) * tall, 1.55, c.low)
    const sx = Math.sin(c.yaw), sz = Math.cos(c.yaw)
    camera.position.set(k.x - sx * back, c.y + up, k.z - sz * back)
    const far = 6 + rush * 1.5 * (1 - c.low)
    camera.lookAt(k.x + sx * far, c.y + THREE.MathUtils.lerp(0.4, 1.1, c.low), k.z + sz * far)
  }
  useLayoutEffect(() => {
    follow(1)
    useUi.setState({ nearby: null }) // 上車那一幀 Player 可能又把櫃台設回來，開車時按空白鍵就會重來
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  useFrame((_, raw) => {
    const dt = Math.min(raw, 0.05)
    const k = race.kart
    playerPos.x = k.x
    playerPos.z = k.z
    const fwdX = Math.sin(k.yaw), fwdZ = Math.cos(k.yaw)
    if (group.current) place(group.current, k)
    if (body.current) {
      // 甩尾時車尾往外甩
      const slide = k.drift > 0 ? -k.steer * 0.32 : 0
      body.current.rotation.y += (slide - body.current.rotation.y) * Math.min(1, dt * 9)
      body.current.rotation.z = k.steer * 0.07 * Math.min(1, k.speed / 8)
      body.current.position.y = k.off && k.speed > 1 ? Math.abs(Math.sin(performance.now() * 0.03)) * 0.06 : 0
    }
    if (!race.live) return follow(dt) // 暫停時不要一直冒煙、響撞擊聲
    const f = fx.current
    f.thud -= dt
    if (k.bump > 2.5 && f.thud < 0) {
      f.thud = 0.5
      sfx('thud')
    }

    // 排氣管的小白雲
    f.wait -= dt
    if (k.speed > 1 && f.wait < 0) {
      f.wait = 0.09
      const side = f.i % 2 ? 0.24 : -0.24
      puff.current[f.i++ % PUFFS] = { x: k.x - fwdX * 1.3 + fwdZ * side, y: k.y + 0.65, z: k.z - fwdZ * 1.3 - fwdX * side, age: 0 }
    }
    const mesh = puffs.current
    if (mesh) {
      puff.current.forEach((p, i) => {
        p.age += dt
        const t = Math.min(1, p.age / 0.8)
        const s = Math.sin(t * Math.PI) * 0.18 * (0.6 + Math.abs(k.speed) / k.car.max) + 1e-4
        mesh.setMatrixAt(i, m4.makeScale(s, s, s).setPosition(p.x, p.y + t * 0.5, p.z))
      })
      mesh.instanceMatrix.needsUpdate = true
    }

    // 甩尾火花：從兩個後輪往後噴
    const sm = sparks.current
    if (sm) {
      let spawn = k.drift > 0 ? 2 : 0
      spark.current.forEach((p, i) => {
        p.age += dt
        if (p.age > 0.35 && spawn > 0) {
          const side = spawn-- % 2 ? 0.62 : -0.62
          Object.assign(p, {
            x: k.x - fwdX * 0.85 + fwdZ * side, y: k.y + 0.15, z: k.z - fwdZ * 0.85 - fwdX * side,
            vx: -fwdX * 3 + (Math.random() - 0.5) * 3, vy: 1.5 + Math.random() * 2, vz: -fwdZ * 3 + (Math.random() - 0.5) * 3,
            age: 0, c: Math.min(2, Math.floor(k.drift / 0.5)),
          })
        }
        p.x += p.vx * dt
        p.y += p.vy * dt
        p.z += p.vz * dt
        p.vy -= 9 * dt
        const s = p.age < 0.35 ? 0.085 * (1 - p.age / 0.35) : 1e-4
        sm.setMatrixAt(i, m4.makeScale(s, s, s).setPosition(p.x, p.y, p.z))
        sm.setColorAt(i, tint.set(SPARK[p.c]))
      })
      sm.instanceMatrix.needsUpdate = true
      if (sm.instanceColor) sm.instanceColor.needsUpdate = true
    }
    follow(dt)
  })

  return (
    <>
      <Ticker />
      <group ref={group}>
        <group ref={body}><Kart car={car} color={color} no={mode === 'race' ? 8 : undefined} look={look} wear={wear} /></group>
      </group>
      {mode === 'race' ? <Rivals mine={color} /> : <Ghost />}
      <instancedMesh ref={sparks} args={[undefined, undefined, SPARKS]} frustumCulled={false}>
        <octahedronGeometry args={[1, 0]} />
        <meshBasicMaterial toneMapped={false} />
      </instancedMesh>
      <instancedMesh ref={puffs} args={[undefined, undefined, PUFFS]} frustumCulled={false}>
        <sphereGeometry args={[1, 10, 8]} />
        <meshStandardMaterial color="#ffffff" roughness={1} />
      </instancedMesh>
    </>
  )
}
