import { useEffect, useMemo, useRef } from 'react'
import { useFrame, type ThreeEvent } from '@react-three/fiber'
import * as THREE from 'three'
import { BUILDINGS, isOpen } from '../data/buildings'
import { ITEMS } from '../data/items'
import { rollBug } from '../data/nature'
import { useGame } from '../store/game'
import { registerInteractables, useUi } from '../store/ui'
import { useWorld } from '../store/world'
import { input } from '../systems/input'
import { ambient, sfx, type Surface } from '../systems/audio'
import { act, emote, sitAt } from '../systems/playerAction'
import { festivalOf } from '../systems/festival'
import { formatHour, periodOf } from '../systems/time'
import { Building } from './common/Building'
import { SceneNpcs } from './common/Npc'
import { Player, playerPos } from './common/Player'
import { SceneLighting, glowMats } from './common/SceneLighting'
import { Bench, Bush, Fence, Flowers, Fountain, LampPost, Sign, Tree, tm } from './common/Props'
import { FurnitureModel } from './home/FurnitureModel'
import { Merged } from './common/Merged'
import { useQuality } from '../systems/quality'
import { fadeUniforms } from '../systems/occlusionFade'
import type { Bounds, Collider, Interactable, Trigger } from './common/types'

const BOUNDS: Bounds = { minX: -28, maxX: 28, minZ: -25, maxZ: 28 }

/** 道路：[中心 x, 中心 z, 寬, 深] */
const ROADS: [number, number, number, number][] = [
  [0, -3.5, 50, 2.2],
  [0, -15.4, 36, 2.2],
  [0, 10.6, 50, 2.4],
  [-7, 24, 22, 2.2],
  [0, 3, 2.2, 30],
  [0, -9.5, 2.2, 10],
]
/** 每棟建築門口到道路的小路 */
function doorPaths() {
  return BUILDINGS.map((b) => {
    const front = b.z + b.style.d / 2
    const roadZ = b.z < -12 ? -15.4 : b.z < 0 ? -3.5 : b.z < 15 ? 10.6 : 24
    const z0 = Math.min(front, roadZ)
    const z1 = Math.max(front, roadZ)
    return [b.x, (z0 + z1) / 2, 1.6, z1 - z0 + 0.2] as [number, number, number, number]
  })
}

const TREES: [number, number, number][] = [
  // 北邊
  [-26, -22, 1.2], [-22, -23, 1], [-7, -23, 1.1], [-4, -22.5, 0.9], [5, -23, 1.2], [8, -22, 1], [21, -22, 1.1], [25, -23, 1.2],
  [-26, -13, 1], [-24.5, -9, 1.1], [26, -13, 1.1], [25.5, -9, 1], [-13, -11.5, 0.9], [13, -11.5, 0.9], [-1.5, -11.5, 0.8], [1.5, -11.5, 0.8],
  // 中段
  [-26, 0, 1.2], [-26, 4, 1], [26, 0, 1.1], [26, 4, 1],
  [-12.5, 1.5, 0.9], [12.5, 1.5, 0.9],
  // 南邊與公園
  [-26, 14, 1.1], [-26, 22, 1.2], [-25, 27, 1], [-19, 27, 1.1], [-8, 27.5, 1], [-3, 27, 0.9],
  [8.6, 16.8, 1.1], [9, 21, 1], [10, 26, 1.2], [15, 27, 1.1], [19, 16, 0.9], [26, 14.5, 1.2], [27, 20, 1.1], [27, 26.5, 1.2], [13, 25.5, 1.3],
]
const BUSHES: [number, number][] = [[-4, -5.6], [4, -5.6], [-13, -5.4], [13, -5.4], [-25, -5.4], [25, -5.4], [-4, 8.6], [4, 8.6], [-15, 8.6], [15, 8.6], [-5, 21], [5, 21], [-21, 21]]
const LAMPS: [number, number][] = [[-3, 3.2], [3, 3.2], [-3, -2], [3, -2], [-13, -2], [13, -2], [-22, -2], [22, -2], [-7, -14], [7, -14], [-13, 12.2], [13, 12.2], [-22, 12.2], [22, 12.2], [-7, 25.6], [12, 18], [22, 18.5]]
const BENCHES: [number, number, number][] = [[0, 5.4, Math.PI], [-5, 0, Math.PI / 2], [5, 0, -Math.PI / 2], [15, 19, 0], [18, 26, Math.PI]]
const FLOWERS: [number, number, number][] = [[-2.5, 2.5, 6], [2.5, -1.4, 6], [-10, -5.4, 8], [10, -5.4, 8], [-17, 12.8, 8], [17, 12.8, 8], [12, 16, 10], [17, 22, 10], [23, 16.5, 8], [-6, 22, 6], [-22, 25, 8]]
const PONDS: { id: string; x: number; z: number; r: number; sx: number }[] = [
  { id: 'pond', x: 21.5, z: 22.5, r: 2.2, sx: 1.35 },
  { id: 'pond2', x: -22, z: 16.5, r: 1.6, sx: 1.2 },
]
/** 蝴蝶 / 昆蟲出沒點 */
const BUG_SPOTS: [string, number, number][] = [
  ['p1', 12.5, 16.5], ['p2', 17, 22.5], ['p3', 23.5, 17], ['p4', 16, 24.5], ['p5', 25, 25], ['t1', -10, -5.4], ['t2', 10, -5.4], ['t3', -6, 22],
]
const MAILBOX = { x: -4.7, z: 8.9 }
const XMAS = { x: -6.5, z: 1.5 }

const sunCooldown = { t: 0 }

export function WorldScene() {
  const goTo = useUi((s) => s.goTo)
  const fest = useMemo(() => festivalOf(), [])

  const colliders = useMemo<Collider[]>(() => {
    const c: Collider[] = []
    for (const b of BUILDINGS) c.push({ kind: 'box', x: b.x, z: b.z, w: b.style.w + 0.3, d: b.style.d + 0.3 })
    for (const [x, z, s] of TREES) c.push({ kind: 'circle', x, z, r: 0.45 * s })
    for (const [x, z] of BUSHES) c.push({ kind: 'circle', x, z, r: 0.45 })
    for (const [x, z] of LAMPS) c.push({ kind: 'circle', x, z, r: 0.12 })
    for (const [x, z, r] of BENCHES) c.push({ kind: 'box', x, z, w: Math.abs(Math.cos(r)) * 1.4 + Math.abs(Math.sin(r)) * 0.5, d: Math.abs(Math.sin(r)) * 1.4 + Math.abs(Math.cos(r)) * 0.5 })
    for (const p of PONDS) c.push({ kind: 'circle', x: p.x, z: p.z, r: p.r * 0.95 })
    c.push({ kind: 'circle', x: 0, z: 0, r: 1.6 })
    c.push({ kind: 'circle', x: MAILBOX.x, z: MAILBOX.z, r: 0.25 })
    if (fest?.tree) c.push({ kind: 'circle', x: XMAS.x, z: XMAS.z, r: 0.9 })
    return c
  }, [fest])

  const triggers = useMemo<Trigger[]>(
    () =>
      BUILDINGS.map((b) => ({
        id: `door-${b.id}`,
        x: b.x,
        z: b.z + b.style.d / 2 + 0.55,
        w: 1.2,
        d: 0.5,
        onEnter: () => {
          const h = useUi.getState().hour
          if (!isOpen(b, h)) {
            useUi.getState().setModal({
              kind: 'message',
              title: `${b.name}・休息中`,
              text: `營業時間 ${formatHour(b.open![0])}–${formatHour(b.open![1])}，現在是 ${formatHour(h)}，晚點再來吧。`,
            })
            return
          }
          sfx('door')
          goTo(b.scene, interiorSpawn)
        },
      })),
    [goTo],
  )

  const interactables = useMemo<Interactable[]>(() => {
    const ui = () => useUi.getState()
    const list: Interactable[] = [
      { id: 'fountain', label: '看看噴水池', pos: { x: 0, z: 1.9 }, r: 1.2, action: () => ui().setModal({ kind: 'message', title: '噴水池', text: '水面閃閃發亮。丟一枚魚乾幣許個願吧……（你許了一個「明天釣到錦鯉」的願望）' }) },
      { id: 'mailbox', label: '看信箱', pos: { x: MAILBOX.x, z: MAILBOX.z + 0.3 }, r: 1.0, action: () => ui().setModal({ kind: 'mailbox' }) },
      ...PONDS.map((p) => ({ id: p.id, label: '🎣 釣魚', pos: { x: p.x, z: p.z + p.r + 0.4 }, r: 1.5, action: () => {
          act.focus = { x: p.x, z: p.z, r: p.r }
          ui().setModal({ kind: 'catch', mode: 'fish', spot: p.id })
        } }) as Interactable),
      ...BENCHES.map(([x, z, r], i) => ({
        id: `bench-${i}`,
        label: '坐下來曬太陽',
        pos: { x: x + Math.sin(r) * 0.75, z: z + Math.cos(r) * 0.75 },
        r: 0.9,
        action: () => {
          sitAt({ x: x + Math.sin(r) * 0.04, z: z + Math.cos(r) * 0.04, y: 0.45, yaw: r, pose: 'sit', back: { x: x + Math.sin(r) * 0.8, z: z + Math.cos(r) * 0.8 } })
          sfx('place')
          const h = ui().hour
          const p = periodOf(h)
          if (p === 'night') return emote('player', '🌙'), ui().showToast('晚上的風涼涼的，你望著星星發呆。')
          if (Date.now() - sunCooldown.t < 30 * 60_000) return ui().showToast('剛剛才曬過，暖洋洋的～（移動就會站起來）')
          sunCooldown.t = Date.now()
          useGame.getState().restoreEnergy(8)
          useGame.getState().bump('sunbathe')
          emote('player', '☀️')
          ui().showToast('暖暖的陽光灑在背上……呼嚕～ 體力 +8')
        },
      })),
    ]
    if (fest?.tree) list.push({ id: 'xmas', label: '看聖誕樹', pos: { x: XMAS.x, z: XMAS.z + 1.1 }, r: 1.2, action: () => ui().setModal({ kind: 'message', title: fest.name, text: fest.desc }) })
    return list
  }, [fest])
  useEffect(() => registerInteractables(interactables), [interactables])

  const onGround = (e: ThreeEvent<PointerEvent>) => {
    if (e.button !== 0) return
    input.target = { x: e.point.x, z: e.point.z }
  }
  const paths = useMemo(doorPaths, [])
  const grass = fest?.snow ? '#c9dcc0' : '#a6d482'

  return (
    <>
      <SceneLighting shadowSize={30} />
      {/* 地面 */}
      <mesh rotation-x={-Math.PI / 2} receiveShadow onPointerDown={onGround} material={tm(grass)}>
        <planeGeometry args={[120, 120]} />
      </mesh>
      <OcclusionFade />
      <Merged cell={24} fade>
      {/* 公園草地（顏色深一點） */}
      <mesh rotation-x={-Math.PI / 2} position={[18.5, 0.006, 21]} receiveShadow material={tm(fest?.snow ? '#bcd4b2' : '#94c976')}>
        <planeGeometry args={[19, 15]} />
      </mesh>
      <Sign text="小鎮公園" bg="#5a8a4a" fg="#fff6e0" position={[10.5, 1.2, 13.4]} width={1.6} />
      <mesh position={[10.5, 0.5, 13.38]} material={tm('#8a6448')}>
        <boxGeometry args={[0.1, 1, 0.1]} />
      </mesh>
      {/* 廣場與道路 */}
      <mesh rotation-x={-Math.PI / 2} position-y={0.015} receiveShadow material={tm('#ecdcb4')}>
        <circleGeometry args={[4.6, 40]} />
      </mesh>
      {[...ROADS, ...paths].map(([x, z, w, d], i) => (
        <mesh key={i} rotation-x={-Math.PI / 2} position={[x, 0.012, z]} receiveShadow material={tm('#ecdcb4')}>
          <planeGeometry args={[w, d]} />
        </mesh>
      ))}
      {PONDS.map((p) => (
        <group key={p.id} position={[p.x, 0, p.z]}>
          <mesh rotation-x={-Math.PI / 2} position-y={0.018} scale={[p.sx, 1, 1]} material={tm('#d8c9a0')}>
            <circleGeometry args={[p.r + 0.3, 32]} />
          </mesh>
          <mesh rotation-x={-Math.PI / 2} position-y={0.025} scale={[p.sx, 1, 1]}>
            <circleGeometry args={[p.r, 32]} />
            <meshToonMaterial color="#7cc4e4" />
          </mesh>
          <mesh rotation-x={-Math.PI / 2} position={[p.r * 0.4, 0.03, -p.r * 0.3]} material={tm('#7fbf6a')}>
            <circleGeometry args={[0.3, 12]} />
          </mesh>
        </group>
      ))}

      {BUILDINGS.map((b) => (
        <Building key={b.id} x={b.x} z={b.z} s={b.style} />
      ))}
      <Fountain x={0} z={0} />
      {TREES.map(([x, z, s], i) => (
        <Tree key={i} x={x} z={z} s={s} color={fest?.snow ? ['#6fa88a', '#7cb08f', '#89b896'][i % 3] : i % 3 === 0 ? '#6fb86a' : i % 3 === 1 ? '#86c46f' : '#9acb6a'} />
      ))}
      {BUSHES.map(([x, z], i) => (
        <Bush key={i} x={x} z={z} />
      ))}
      {LAMPS.map(([x, z], i) => (
        <LampPost key={i} x={x} z={z} />
      ))}
      {BENCHES.map(([x, z, r], i) => (
        <Bench key={i} x={x} z={z} rot={r} />
      ))}
      {FLOWERS.map(([x, z, n], i) => (
        <Flowers key={i} x={x} z={z} n={n} seed={i + 1} />
      ))}
      <Fence from={[BOUNDS.minX, BOUNDS.minZ]} to={[BOUNDS.maxX, BOUNDS.minZ]} />
      <Fence from={[BOUNDS.minX, BOUNDS.minZ]} to={[BOUNDS.minX, BOUNDS.maxZ]} />
      <Fence from={[BOUNDS.maxX, BOUNDS.minZ]} to={[BOUNDS.maxX, BOUNDS.maxZ]} />
      <Fence from={[BOUNDS.minX, BOUNDS.maxZ]} to={[BOUNDS.maxX, BOUNDS.maxZ]} />

      {fest?.tree && (
        <group position={[XMAS.x, 0, XMAS.z]} scale={2.2}>
          <FurnitureModel type="xmasTree" />
        </group>
      )}
      </Merged>
      <Mailbox />
      {fest?.snow && <Snow />}
      {fest?.lanterns && LAMPS.map(([x, z], i) => <Lantern key={i} x={x} z={z} />)}

      {BUG_SPOTS.map(([id, x, z]) => (
        <BugSpot key={id} id={id} x={x} z={z} />
      ))}
      <SceneNpcs scene="world" />
      <Player colliders={colliders} bounds={BOUNDS} interactables={interactables} triggers={triggers} surface={surfaceAt} />
    </>
  )
}

const STONE = [...ROADS, ...doorPaths()]
/** 腳下是石板路還是草地 */
function surfaceAt(x: number, z: number): Surface {
  if (Math.hypot(x, z) < 4.6) return 'stone'
  for (const [cx, cz, w, d] of STONE) if (Math.abs(x - cx) <= w / 2 && Math.abs(z - cz) <= d / 2) return 'stone'
  return 'grass'
}

/** 進入室內時的出生點：門口內側，面向房間裡面 */
const interiorSpawn: [number, number, number] = [0, 2.6, Math.PI]

function Mailbox() {
  const unread = useGame((s) => s.mail.some((m) => !m.read))
  return (
    <group position={[MAILBOX.x, 0, MAILBOX.z]}>
      <mesh position-y={0.45} material={tm('#8a6448')}>
        <boxGeometry args={[0.08, 0.9, 0.08]} />
      </mesh>
      <mesh position-y={0.98} castShadow material={tm('#e86b5a')}>
        <boxGeometry args={[0.32, 0.26, 0.42]} />
      </mesh>
      <mesh position={[0.18, 1.08, -0.05]} rotation-z={unread ? 0 : -1.2} material={tm('#f2c33a')}>
        <boxGeometry args={[0.03, 0.22, 0.08]} />
      </mesh>
    </group>
  )
}

function Lantern({ x, z }: { x: number; z: number }) {
  return (
    <mesh position={[x + 0.35, 2.2, z]} material={tm('#d6383f')}>
      <sphereGeometry args={[0.18, 12, 10]} />
    </mesh>
  )
}

/** 下雪：粒子跟著玩家附近落下 */
function Snow() {
  const N = useQuality().snow
  const ref = useRef<THREE.Points>(null)
  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry()
    const p = new Float32Array(N * 3)
    for (let i = 0; i < N; i++) {
      p[i * 3] = (Math.random() - 0.5) * 44
      p[i * 3 + 1] = Math.random() * 14
      p[i * 3 + 2] = (Math.random() - 0.5) * 44
    }
    g.setAttribute('position', new THREE.BufferAttribute(p, 3))
    return g
  }, [N])
  useFrame((s, dt) => {
    const a = geo.attributes.position as THREE.BufferAttribute
    const arr = a.array as Float32Array
    const t = s.clock.elapsedTime
    for (let i = 0; i < N; i++) {
      arr[i * 3 + 1] -= dt * (0.8 + (i % 7) * 0.08)
      arr[i * 3] += Math.sin(t + i) * dt * 0.15
      if (arr[i * 3 + 1] < 0) arr[i * 3 + 1] += 14
    }
    a.needsUpdate = true
    if (ref.current) ref.current.position.set(playerPos.x, 0, playerPos.z)
  })
  return (
    <points ref={ref} geometry={geo}>
      <pointsMaterial color="#ffffff" size={0.09} transparent opacity={0.85} depthWrite={false} />
    </points>
  )
}

/** 一個蟲的出沒點：依時段出現不同的蟲，被抓走或嚇跑後幾分鐘才會再出現 */
function BugSpot({ id, x, z }: { id: string; x: number; z: number }) {
  const period = useUi((s) => periodOf(s.hour))
  const goneUntil = useWorld((s) => s.gone[id] ?? 0)
  const now = Date.now()
  const hidden = goneUntil > now
  const bug = useMemo(() => rollBug({ dawn: 6, day: 12, dusk: 17.5, night: 22 }[period]), [period, hidden]) // eslint-disable-line react-hooks/exhaustive-deps
  const g = useRef<THREE.Group>(null)
  const wingL = useRef<THREE.Group>(null)
  const wingR = useRef<THREE.Group>(null)
  const pos = useRef({ x, z })
  const flee = useRef(0)
  const seed = useMemo(() => Math.random() * 10, [])

  useEffect(() => {
    if (!hidden) return
    const t = setTimeout(() => useWorld.setState((s) => ({ gone: { ...s.gone } })), goneUntil - Date.now() + 50)
    return () => clearTimeout(t)
  }, [hidden, goneUntil])

  useEffect(() => {
    if (hidden) return
    const it: Interactable = {
      id: `bug-${id}`,
      label: `🥅 抓${ITEMS[bug].name}`,
      pos: pos.current,
      r: 1.3,
      action: () => {
        if ((useGame.getState().inventory.net ?? 0) <= 0) {
          // 沒有網子：蟲被嚇跑
          useWorld.getState().setGone(id, 60_000)
          return useUi.getState().setModal({ kind: 'message', title: ITEMS[bug].name, text: `${ITEMS[bug].name}被你嚇跑了！要用捕蟲網才抓得到（便利商店有賣）。` })
        }
        act.focus = { x: pos.current.x, z: pos.current.z }
        useUi.getState().setModal({ kind: 'catch', mode: 'bug', bug, spot: id })
      },
    }
    return registerInteractables([it], true)
  }, [hidden, bug, id])

  useFrame((s, dt) => {
    if (!g.current) return
    const t = s.clock.elapsedTime + seed
    // 玩家跑太快靠近會稍微飛開
    const dx = pos.current.x - playerPos.x
    const dz = pos.current.z - playerPos.z
    const d = Math.hypot(dx, dz)
    if (d < 0.9) flee.current = Math.min(1, flee.current + dt * 2)
    else flee.current = Math.max(0, flee.current - dt * 0.5)
    pos.current.x = x + Math.sin(t * 0.7) * 1.2 + (d > 0 ? (dx / d) * flee.current : 0)
    pos.current.z = z + Math.cos(t * 0.5) * 0.9 + (d > 0 ? (dz / d) * flee.current : 0)
    g.current.position.set(pos.current.x, 0.9 + Math.sin(t * 2.3) * 0.25, pos.current.z)
    g.current.rotation.y = Math.atan2(Math.cos(t * 0.7) * 0.84, -Math.sin(t * 0.5) * 0.45)
    const flap = Math.sin(t * 18) * 0.9
    if (wingL.current) wingL.current.rotation.z = flap
    if (wingR.current) wingR.current.rotation.z = -flap
  })

  if (hidden) return null
  const glow = bug === 'bugFirefly'
  const color = { bugWhite: '#fbfbf2', bugSwallow: '#f2c33a', bugBee: '#f2b84b', bugLadybug: '#d6383f', bugFirefly: '#ffe98a', bugMoth: '#bfe3b0' }[bug] ?? '#fff'
  const size = bug === 'bugSwallow' || bug === 'bugMoth' ? 1.4 : bug === 'bugLadybug' || bug === 'bugFirefly' ? 0.6 : 1
  return (
    <group ref={g} scale={size}>
      <mesh material={glow ? glowMats.bulb : tm('#3a3a3a')}>
        <capsuleGeometry args={[0.025, 0.1, 4, 6]} />
      </mesh>
      <group ref={wingL}>
        <group position={[0.09, 0, 0]}>
          <mesh rotation-x={-Math.PI / 2} material={glow ? glowMats.bulb : tm(color)}>
            <circleGeometry args={[0.1, 8]} />
          </mesh>
        </group>
      </group>
      <group ref={wingR}>
        <group position={[-0.09, 0, 0]}>
          <mesh rotation-x={-Math.PI / 2} material={glow ? glowMats.bulb : tm(color)}>
            <circleGeometry args={[0.1, 8]} />
          </mesh>
        </group>
      </group>
    </group>
  )
}

/** 每幀更新前景淡出的玩家與鏡頭位置（只在戶外開啟） */
function OcclusionFade() {
  useEffect(() => {
    fadeUniforms.uFadeOn.value = 1
    ambient.outdoor = true
    return () => {
      fadeUniforms.uFadeOn.value = 0
      ambient.outdoor = false
    }
  }, [])
  useFrame(({ camera }) => {
    fadeUniforms.uFadePlayer.value.set(playerPos.x, 0.8, playerPos.z)
    fadeUniforms.uFadeCam.value.copy(camera.position)
    ambient.fountain = Math.hypot(playerPos.x, playerPos.z)
  })
  return null
}
