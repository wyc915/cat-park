import { useEffect, useMemo, useRef } from 'react'
import { useFrame, type ThreeEvent } from '@react-three/fiber'
import * as THREE from 'three'
import { BUILDINGS, isOpen, BUILDING_SCALE, footD, footW } from '../data/buildings'
import { ITEMS } from '../data/items'
import { fishSize, nowWhen, rollBug, rollFish, availableNow } from '../data/nature'
import { useGame } from '../store/game'
import { NPCS } from '../data/npcs'
import { FURNITURE } from '../data/furniture'
import { PLOTS } from '../systems/yard'
import { TUTORIAL } from '../systems/tutorial'
import { registerInteractables, useUi } from '../store/ui'
import { newFishKey, useWorld, type PondFish } from '../store/world'
import { input } from '../systems/input'
import { ambient, sfx, type Surface } from '../systems/audio'
import { act, emote, playAnim, sitAt } from '../systems/playerAction'
import { festivalOf } from '../systems/festival'
import { formatHour, periodOf } from '../systems/time'
import { Building } from './common/Building'
import { OUT_CAM, OUT_CAT, OUT_SHADOW, OUT_SPEED } from './common/outdoor'
import { SceneNpcs, npcWorld } from './common/Npc'
import { Player, playerPos } from './common/Player'
import { SceneLighting, glowMats } from './common/SceneLighting'
import { Bench, Bush, Fence, Flowers, Fountain, LampPost, Sign, Tree, tm } from './common/Props'
import { FurnitureModel } from './home/FurnitureModel'
import { Merged } from './common/Merged'
import { Yard } from './common/Yard'
import { BUG_COLOR, BUG_SIZE } from '../data/nature'
import { Gathering, ROCKS, gatherInteractables } from './common/Gathering'
import { SEASON_LOOK } from '../systems/seasonLook'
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
    const front = b.z + footD(b) / 2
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
  { id: 'pond', x: 21.5, z: 22.5, r: 3.0, sx: 1.35 },
  { id: 'pond2', x: -22, z: 16.5, r: 2.2, sx: 1.2 },
]
/** 蝴蝶 / 昆蟲出沒點 */
const BUG_SPOTS: [string, number, number][] = [
  ['p1', 12.5, 16.5], ['p2', 17, 22.5], ['p3', 23.5, 17], ['p4', 16, 24.5], ['p5', 25, 25], ['t1', -10, -5.4], ['t2', 10, -5.4], ['t3', -6, 22],
]
const MAILBOX = { x: -4.7, z: 8.9 }
/** 公用手作台（我的家和圖書館中間） */
const WORKBENCH = { x: -12.8, z: 8.0 }
const XMAS = { x: -6.5, z: 1.5 }

const sunCooldown = { t: 0 }

export function WorldScene() {
  const goTo = useUi((s) => s.goTo)
  const fest = useMemo(() => festivalOf(), [])

  const colliders = useMemo<Collider[]>(() => {
    const c: Collider[] = []
    for (const b of BUILDINGS) c.push({ kind: 'box', x: b.x, z: b.z, w: footW(b) + 0.25, d: footD(b) + 0.25 })
    for (const [x, z, s] of TREES) c.push({ kind: 'circle', x, z, r: 0.45 * s })
    for (const [x, z] of BUSHES) c.push({ kind: 'circle', x, z, r: 0.45 })
    for (const [x, z] of LAMPS) c.push({ kind: 'circle', x, z, r: 0.12 })
    for (const [x, z, r] of BENCHES) c.push({ kind: 'box', x, z, w: Math.abs(Math.cos(r)) * 1.4 + Math.abs(Math.sin(r)) * 0.5, d: Math.abs(Math.sin(r)) * 1.4 + Math.abs(Math.cos(r)) * 0.5 })
    for (const p of PONDS) c.push({ kind: 'circle', x: p.x, z: p.z, r: p.r * 0.95 })
    c.push({ kind: 'box', x: WORKBENCH.x, z: WORKBENCH.z, w: 1.8, d: 0.85 })
    for (const [x, z] of ROCKS) c.push({ kind: 'circle', x, z, r: 0.6 })
    c.push({ kind: 'circle', x: 0, z: 0, r: 1.6 })
    c.push({ kind: 'circle', x: MAILBOX.x, z: MAILBOX.z, r: 0.25 })
    if (fest?.tree) c.push({ kind: 'circle', x: XMAS.x, z: XMAS.z, r: 0.9 })
    return c
  }, [fest])
  const yard = useGame((s) => s.yard)
  const merchantDay = useMemo(() => NPCS.miaoji.visitDays!.includes(new Date().getDay()), [])
  const allColliders = useMemo<Collider[]>(() => {
    const extra: Collider[] = []
    for (const [k, v] of Object.entries(yard)) {
      if (v.kind !== 'furniture' || !FURNITURE[v.id].solid) continue
      const [x, z] = PLOTS[Number(k)]
      extra.push({ kind: 'circle', x, z, r: 0.38 })
    }
    if (merchantDay) extra.push({ kind: 'box', x: 6.5, z: 1.5, w: 2.2, d: 1 })
    return extra.length ? [...colliders, ...extra] : colliders
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [yard])
  // 居民閒晃：障礙物與可以逗留的景點
  useEffect(() => {
    npcWorld.colliders = allColliders
    npcWorld.bounds = BOUNDS
    npcWorld.spots = [
      ...BENCHES.map(([x, z, r]): [number, number] => [x + Math.sin(r) * 1.3, z + Math.cos(r) * 1.3]),
      [0, 2.4], [2.3, -1.2], [-2.3, -1.2], // 噴水池邊
      ...PONDS.map((p): [number, number] => [p.x, p.z + p.r + 0.9]),
      ...BUILDINGS.filter((b) => b.scene !== 'home').map((b): [number, number] => [b.x + 2.2, b.z + footD(b) / 2 + 2.2]),
      [12.5, 16.5], [17, 22.5], [16, 24.5], [-6, 22], [-10, 12.5], [10, 12.5], [-14, -2], [14, -2],
    ]
  }, [allColliders])

  const triggers = useMemo<Trigger[]>(
    () =>
      BUILDINGS.map((b) => ({
        id: `door-${b.id}`,
        x: b.x,
        z: b.z + footD(b) / 2 + 0.7,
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
      { id: 'fountain', label: '丟幣許願', pos: { x: 0, z: 1.9 }, r: 1.2, action: () => {
        // 面向噴水池伸爪丟一枚魚乾幣，硬幣飛進水裡濺起水花
        if (!useGame.getState().spend(1)) return ui().showToast('身上一枚魚乾幣都沒有……')
        const px = playerPos.x
        const pz = playerPos.z
        playAnim('paw', px, pz, Math.atan2(-px, -pz), 1.4)
        wish.t = performance.now()
        wish.x = px
        wish.z = pz
        sfx('coin')
        setTimeout(() => sfx('splash'), 750)
        setTimeout(() => {
          emote('player', '✨')
          ui().showToast(`你許了願：「${WISHES[Math.floor(Math.random() * WISHES.length)]}」（-🐟1）`)
        }, 1100)
      } },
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
    list.push(...gatherInteractables(TREES))
    list.push({ id: 'workbench', label: '🔨 使用手作台', pos: { x: WORKBENCH.x, z: WORKBENCH.z + 0.9 }, r: 1.2, action: () => ui().setModal({ kind: 'craft' }) })
    if (fest?.tree) list.push({ id: 'xmas', label: '看聖誕樹', pos: { x: XMAS.x, z: XMAS.z + 1.1 }, r: 1.2, action: () => ui().setModal({ kind: 'message', title: fest.name, text: fest.desc }) })
    return list
  }, [fest])
  useEffect(() => registerInteractables(interactables), [interactables])

  const onGround = (e: ThreeEvent<PointerEvent>) => {
    if (e.button !== 0) return
    input.target = { x: e.point.x, z: e.point.z }
  }
  const paths = useMemo(doorPaths, [])
  const season = useUi((s) => s.season)
  const look = SEASON_LOOK[season]
  const grass = look.grass

  return (
    <>
      <SceneLighting shadowSize={OUT_SHADOW} far />
      {/* 地面 */}
      <mesh rotation-x={-Math.PI / 2} receiveShadow onPointerDown={onGround} material={tm(grass)}>
        <planeGeometry args={[120, 120]} />
      </mesh>
      <OcclusionFade />
      <Merged key={season} cell={24} fade>
      {/* 公園草地（顏色深一點） */}
      <mesh rotation-x={-Math.PI / 2} position={[18.5, 0.006, 21]} receiveShadow material={tm(look.park)}>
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
          <mesh rotation-x={-Math.PI / 2} position={[p.r * 0.4, 0.034, -p.r * 0.3]} material={tm('#7fbf6a')}>
            <circleGeometry args={[0.3, 12]} />
          </mesh>
        </group>
      ))}

      {BUILDINGS.map((b) => (
        <Building key={b.id} x={b.x} z={b.z} s={b.style} scale={BUILDING_SCALE} />
      ))}
      <Fountain x={0} z={0} />
      <WishCoin />
      {TREES.map(([x, z, s], i) => (
        <Tree key={i} x={x} z={z} s={s} color={look.trees[i % 3]} />
      ))}
      {BUSHES.map(([x, z], i) => (
        <Bush key={i} x={x} z={z} color={look.bush} />
      ))}
      {LAMPS.map(([x, z], i) => (
        <LampPost key={i} x={x} z={z} />
      ))}
      {BENCHES.map(([x, z, r], i) => (
        <Bench key={i} x={x} z={z} rot={r} />
      ))}
      {look.flowers &&
        FLOWERS.map(([x, z, n], i) => (
          <Flowers key={i} x={x} z={z} n={n} seed={i + 1} />
        ))}
      <Fence from={[BOUNDS.minX, BOUNDS.minZ]} to={[BOUNDS.maxX, BOUNDS.minZ]} />
      <Fence from={[BOUNDS.minX, BOUNDS.minZ]} to={[BOUNDS.minX, BOUNDS.maxZ]} />
      <Fence from={[BOUNDS.maxX, BOUNDS.minZ]} to={[BOUNDS.maxX, BOUNDS.maxZ]} />
      <Fence from={[BOUNDS.minX, BOUNDS.maxZ]} to={[BOUNDS.maxX, BOUNDS.maxZ]} />

      <group position={[WORKBENCH.x, 0, WORKBENCH.z]}>
        <FurnitureModel type="workbench" />
      </group>
      {fest?.tree && (
        <group position={[XMAS.x, 0, XMAS.z]} scale={2.2}>
          <FurnitureModel type="xmasTree" />
        </group>
      )}
      </Merged>
      <Mailbox />
      <Gathering trees={TREES} />
      <group userData={{ noMerge: true }}>
        <Yard />
      </group>
      {merchantDay && <MerchantStall />}
      <TutorialArrow />
      {fest?.fireworks && <Fireworks />}
      {fest?.moon && PONDS.map((p) => <MoonReflection key={p.id} x={p.x} z={p.z} r={p.r} />)}
      <WeatherFx />
      {fest?.lanterns && LAMPS.map(([x, z], i) => <Lantern key={i} x={x} z={z} />)}

      {PONDS.map((p) => (
        <FishShadows key={p.id} p={p} />
      ))}
      {BUG_SPOTS.map(([id, x, z]) => (
        <BugSpot key={id} id={id} x={x} z={z} />
      ))}
      <SceneNpcs scene="world" />
      <Player catScale={OUT_CAT} speed={OUT_SPEED} camOffset={OUT_CAM} colliders={allColliders} bounds={BOUNDS} interactables={interactables} triggers={triggers} surface={surfaceAt} />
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
/** 新手引導：目標上方上下跳動的箭頭 */
function TutorialArrow() {
  const step = useGame((s) => s.tutorial)
  const ref = useRef<THREE.Group>(null)
  useFrame((st) => {
    if (ref.current) ref.current.position.y = 2.2 + Math.sin(st.clock.elapsedTime * 3) * 0.2
  })
  const t = step >= 0 ? TUTORIAL[step]?.target : undefined
  if (!t) return null
  return (
    <group position={[t[0], 0, t[1]]}>
      <group ref={ref}>
        <mesh rotation-x={Math.PI}>
          <coneGeometry args={[0.32, 0.6, 4]} />
          <meshBasicMaterial color="#ff8a5c" toneMapped={false} />
        </mesh>
      </group>
    </group>
  )
}

/** 旅行商人的小貨攤 */
function MerchantStall() {
  return (
    <group position={[6.5, 0, 1.5]}>
      <mesh position-y={0.45} material={tm('#9a6a44')}>
        <boxGeometry args={[2, 0.9, 0.8]} />
      </mesh>
      {[-0.9, 0.9].map((x) => (
        <mesh key={x} position={[x, 1.2, 0.3]} material={tm('#7a5236')}>
          <cylinderGeometry args={[0.05, 0.05, 1.6, 6]} />
        </mesh>
      ))}
      {[0, 1, 2, 3].map((i) => (
        <mesh key={i} position={[-0.75 + i * 0.5, 2.0, 0.3]} rotation-x={0.35} material={tm(i % 2 ? '#fff4e0' : '#5ab0a0')}>
          <boxGeometry args={[0.5, 0.05, 1.1]} />
        </mesh>
      ))}
      {[['#f2c94a', -0.6], ['#d6344a', 0], ['#6fa8f0', 0.6]].map(([c, x]) => (
        <mesh key={x as number} position={[x as number, 1.0, 0]} material={tm(c as string)}>
          <boxGeometry args={[0.3, 0.2, 0.3]} />
        </mesh>
      ))}
    </group>
  )
}

/** 晚上的煙火（在畫面上方的天空炸開） */
const FW_N = 70
function Fireworks() {
  const hour = useUi((s) => s.hour)
  const on = hour >= 19 || hour < 1
  const bursts = useMemo(
    () =>
      Array.from({ length: 4 }, () => {
        const g = new THREE.BufferGeometry()
        g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(FW_N * 3), 3))
        const dirs = Array.from({ length: FW_N }, () => new THREE.Vector3().randomDirection())
        const mat = new THREE.PointsMaterial({ size: 0.22, transparent: true, depthWrite: false, toneMapped: false })
        return { pts: new THREE.Points(g, mat), dirs, t0: -99, c: new THREE.Vector3() }
      }),
    [],
  )
  const next = useRef(0)
  const idx = useRef(0)
  useFrame((s) => {
    const t = s.clock.elapsedTime
    if (on && t > next.current) {
      next.current = t + 0.9 + Math.random() * 1.6
      const b = bursts[idx.current++ % bursts.length]
      b.t0 = t
      b.c.set(playerPos.x + (Math.random() - 0.5) * 12, 6 + Math.random() * 3, playerPos.z - 8 - Math.random() * 5)
      ;(b.pts.material as THREE.PointsMaterial).color.setHSL(Math.random(), 0.9, 0.65)
      setTimeout(() => sfx('boom'), 150)
    }
    for (const b of bursts) {
      const age = t - b.t0
      b.pts.visible = age < 1.8
      if (!b.pts.visible) continue
      const r = (1 - Math.exp(-age * 3)) * 3
      const a = b.pts.geometry.attributes.position as THREE.BufferAttribute
      b.dirs.forEach((d, i) => a.setXYZ(i, b.c.x + d.x * r, b.c.y + d.y * r - age * age * 0.6, b.c.z + d.z * r))
      a.needsUpdate = true
      ;(b.pts.material as THREE.PointsMaterial).opacity = Math.max(0, 1 - age / 1.8)
    }
  })
  return (
    <>
      {bursts.map((b, i) => (
        <primitive key={i} object={b.pts} frustumCulled={false} />
      ))}
    </>
  )
}

/** 賞月祭：晚上池塘裡映著圓圓的月亮 */
function MoonReflection({ x, z, r }: { x: number; z: number; r: number }) {
  const night = useUi((s) => s.hour >= 18.5 || s.hour < 5)
  if (!night) return null
  return (
    <mesh rotation-x={-Math.PI / 2} position={[x - r * 0.25, 0.031, z + r * 0.1]}>
      <circleGeometry args={[r * 0.32, 28]} />
      <meshBasicMaterial color="#fff2b8" transparent opacity={0.85} toneMapped={false} />
    </mesh>
  )
}

const WISHES = ['明天釣到錦鯉', '抓到一隻金色鍬形蟲', '大家都健健康康', '魚乾幣多多', '下雨天也有好心情', '房子再大一點', '跟鄰居變成好朋友', '今晚有流星']
/** 最近一次丟幣許願：時間與丟出的位置 */
const wish = { t: -1e9, x: 0, z: 0 }
/** 許願硬幣：從貓手上拋物線飛進噴水池，落水後泛起漣漪 */
function WishCoin() {
  const coin = useRef<THREE.Mesh>(null)
  const ring = useRef<THREE.Mesh>(null)
  useFrame(() => {
    const age = (performance.now() - wish.t) / 1000
    const c = coin.current
    const r = ring.current
    if (!c || !r) return
    // 落點：池內、靠近貓這一側
    const d = Math.hypot(wish.x, wish.z) || 1
    const tx = (wish.x / d) * 0.7
    const tz = (wish.z / d) * 0.7
    const f = (age - 0.3) / 0.45
    c.visible = f >= 0 && f <= 1
    if (c.visible) {
      c.position.set(wish.x + (tx - wish.x) * f, 1.4 + (0.52 - 1.4) * f + Math.sin(f * Math.PI) * 1.2, wish.z + (tz - wish.z) * f)
      c.rotation.x = age * 18
    }
    const life = (age - 0.75) / 1.1
    r.visible = life >= 0 && life <= 1
    if (r.visible) {
      r.position.set(tx, 0.53, tz)
      const k = 0.15 + life * 0.7
      r.scale.set(k, k, 1)
      ;(r.material as THREE.MeshBasicMaterial).opacity = (1 - life) * 0.8
    }
  })
  return (
    <>
      <mesh ref={coin} visible={false} material={tm('#f2c33a')} userData={{ noMerge: true }}>
        <cylinderGeometry args={[0.12, 0.12, 0.03, 14]} />
      </mesh>
      <mesh ref={ring} visible={false} rotation-x={-Math.PI / 2} userData={{ noMerge: true }}>
        <ringGeometry args={[0.8, 1, 28]} />
        <meshBasicMaterial color="#ffffff" transparent depthWrite={false} />
      </mesh>
    </>
  )
}

/** 依天氣顯示下雪或下雨 */
function WeatherFx() {
  const w = useUi((s) => s.weather)
  useEffect(() => {
    ambient.weather = w
  }, [w])
  return w === 'snow' ? <Snow /> : w === 'rain' ? <Rain /> : null
}

function Rain() {
  const N = Math.round(useQuality().snow * 0.7)
  const ref = useRef<THREE.LineSegments>(null)
  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry()
    const p = new Float32Array(N * 6)
    for (let i = 0; i < N; i++) {
      const x = (Math.random() - 0.5) * 40
      const y = Math.random() * 14
      const z = (Math.random() - 0.5) * 40
      p.set([x, y, z, x - 0.04, y + 0.45, z - 0.03], i * 6)
    }
    g.setAttribute('position', new THREE.BufferAttribute(p, 3))
    return g
  }, [N])
  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, 0.05)
    const arr = (geo.attributes.position as THREE.BufferAttribute).array as Float32Array
    for (let i = 0; i < N; i++) {
      const o = i * 6
      let y = arr[o + 1] - dt * 15
      if (y < 0) y += 14
      arr[o + 1] = y
      arr[o + 4] = y + 0.45
    }
    geo.attributes.position.needsUpdate = true
    if (ref.current) ref.current.position.set(playerPos.x, 0, playerPos.z)
  })
  return (
    <lineSegments ref={ref} geometry={geo} frustumCulled={false}>
      <lineBasicMaterial color="#d6e4ee" transparent opacity={0.55} depthWrite={false} />
    </lineSegments>
  )
}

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

type Pond = (typeof PONDS)[number]
const NO_FISH: PondFish[] = []
/** 池塘裡的魚影：大小暗示是什麼魚；釣魚時被選中的那條會游向浮標 */
function FishShadows({ p }: { p: Pond }) {
  const list = useWorld((s) => s.pondFish[p.id]) ?? NO_FISH
  useEffect(() => {
    const stock = () => {
      const ui = useUi.getState()
      const when = nowWhen(ui.hour, ui.weather)
      const cur = (useWorld.getState().pondFish[p.id] ?? []).filter((f) => f.key === act.hook || availableNow(f.id, when))
      if (cur.length < 3) cur.push({ key: newFishKey(), id: rollFish(when) })
      useWorld.getState().setPond(p.id, cur)
    }
    for (let i = (useWorld.getState().pondFish[p.id] ?? []).length; i < 3; i++) stock()
    const t = setInterval(stock, 20_000)
    return () => clearInterval(t)
  }, [p])
  return (
    <>
      {list.map((f) => (
        <FishShadow key={f.key} f={f} p={p} />
      ))}
    </>
  )
}

const shadowMat = new THREE.MeshBasicMaterial({ color: '#1f4656', transparent: true, opacity: 0.42, depthWrite: false })
function FishShadow({ f, p }: { f: PondFish; p: Pond }) {
  const g = useRef<THREE.Group>(null)
  const r = (0.1 + fishSize(f.id) * 0.065) * 1.8 // 配合放大的貓
  const st = useRef({ x: p.x + (Math.random() - 0.5) * p.r, z: p.z + (Math.random() - 0.5) * p.r * 0.6, tx: p.x, tz: p.z, yaw: 0, wait: 0 })
  const inside = (x: number, z: number) => ((x - p.x) / (p.r * p.sx)) ** 2 + ((z - p.z) / p.r) ** 2 < 0.55
  useFrame((s, rawDt) => {
    const dt = Math.min(rawDt, 0.05)
    const o = st.current
    const hooked = act.hook === f.key && act.tool === 'rod' && (act.phase === 'wait' || act.phase === 'bite')
    let speed = 0.35
    if (hooked) {
      // 停在浮標前一點點
      o.tx = act.bobber.x
      o.tz = act.bobber.z + r * 1.2
      speed = act.phase === 'bite' ? 0 : 0.7
    } else {
      o.wait -= dt
      if (o.wait < 0 || Math.hypot(o.tx - o.x, o.tz - o.z) < 0.1) {
        for (let i = 0; i < 8; i++) {
          const tx = p.x + (Math.random() - 0.5) * 2 * p.r * p.sx
          const tz = p.z + (Math.random() - 0.5) * 2 * p.r
          if (inside(tx, tz)) {
            o.tx = tx
            o.tz = tz
            break
          }
        }
        o.wait = 2 + Math.random() * 4
      }
    }
    const dx = o.tx - o.x
    const dz = o.tz - o.z
    const d = Math.hypot(dx, dz)
    if (d > 0.02 && speed > 0) {
      const v = Math.min(d, speed * dt)
      o.x += (dx / d) * v
      o.z += (dz / d) * v
      const yaw = Math.atan2(dx, dz)
      let diff = Math.atan2(Math.sin(yaw - o.yaw), Math.cos(yaw - o.yaw))
      o.yaw += diff * Math.min(1, dt * 4)
    }
    if (g.current) {
      const wob = Math.sin(s.clock.elapsedTime * 6 + f.key) * 0.12
      g.current.position.set(o.x, 0.03, o.z)
      g.current.rotation.y = o.yaw + wob * (hooked && act.phase === 'bite' ? 3 : 1)
    }
  })
  return (
    <group ref={g}>
      <mesh rotation-x={-Math.PI / 2} scale={[r * 0.55, r, 1]} material={shadowMat}>
        <circleGeometry args={[1, 14]} />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position-z={-r * 1.05} scale={[r * 0.35, r * 0.3, 1]} material={shadowMat}>
        <circleGeometry args={[1, 3]} />
      </mesh>
    </group>
  )
}

/** 在地上爬的蟲（不飛） */
const CRAWLERS = new Set(['bugAnt', 'bugPillbug', 'bugSnail', 'bugBeetle', 'bugStag', 'bugMantis', 'bugGrasshopper', 'bugCricket', 'bugCicada', 'bugLadybug'])
/** 一個蟲的出沒點：依時段出現不同的蟲，被抓走或嚇跑後幾分鐘才會再出現 */
function BugSpot({ id, x, z }: { id: string; x: number; z: number }) {
  const period = useUi((s) => periodOf(s.hour))
  const weather = useUi((s) => s.weather)
  const goneUntil = useWorld((s) => s.gone[id] ?? 0)
  const now = Date.now()
  const hidden = goneUntil > now
  const bug = useMemo(() => rollBug(nowWhen({ dawn: 6, day: 12, dusk: 17.5, night: 22 }[period], weather)), [period, hidden, weather]) // eslint-disable-line react-hooks/exhaustive-deps
  const crawl = CRAWLERS.has(bug)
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
      r: 2.2,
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
    if (d < 1.8) flee.current = Math.min(1, flee.current + dt * 2)
    else flee.current = Math.max(0, flee.current - dt * 0.5)
    const k = crawl ? 0.25 : 1
    pos.current.x = x + Math.sin(t * 0.7 * k) * 1.9 * k + (d > 0 ? (dx / d) * flee.current * k : 0)
    pos.current.z = z + Math.cos(t * 0.5 * k) * 1.4 * k + (d > 0 ? (dz / d) * flee.current * k : 0)
    g.current.position.set(pos.current.x, crawl ? 0.1 : 1.7 + Math.sin(t * 2.3) * 0.4, pos.current.z)
    g.current.rotation.y = Math.atan2(Math.cos(t * 0.7) * 0.84, -Math.sin(t * 0.5) * 0.45)
    const flap = crawl ? 0.15 : Math.sin(t * 18) * 0.9
    if (wingL.current) wingL.current.rotation.z = flap
    if (wingR.current) wingR.current.rotation.z = -flap
  })

  if (hidden) return null
  const glow = bug === 'bugFirefly'
  const color = BUG_COLOR[bug] ?? '#fff'
  const size = BUG_SIZE[bug] ?? 1
  return (
    <group ref={g} scale={Math.max(size, 0.8) * OUT_CAT * 1.8}>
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
