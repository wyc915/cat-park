import { useEffect, useMemo, useRef } from 'react'
import { useFrame, type ThreeEvent } from '@react-three/fiber'
import * as THREE from 'three'
import { BUILDINGS, isOpen, BUILDING_SCALE, footD, footW } from '../data/buildings'
import { ITEMS } from '../data/items'
import { fishSize, nowWhen, rollBug, rollFish, rollSeaFish, availableNow } from '../data/nature'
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
import { OUT_CAMS, OUT_CAT, OUT_SHADOW, OUT_SPEED } from './common/outdoor'
import { SceneNpcs, npcWorld } from './common/Npc'
import { Player, playerPos } from './common/Player'
import { SceneLighting, glowMats } from './common/SceneLighting'
import { BENCH_SCALE, Bench, Bush, Flowers, LampPost, Tree, tm } from './common/Props'
import { clay } from './common/Building'
import { RoundedBox } from '@react-three/drei'
import { TownGround, Traffic, WhaleFountain, bridgeHeight, canalSegments } from './common/Town'
import { BuoyLine, IslandGround, IslandProps, LOUNGER_S, LOUNGER_Y } from './common/Island'
import { GATE, LOUNGERS, PALMS, PLAY_BOUNDS, REEF, SEA_SPOTS, SEA_STANDS, SEA_STAND_Z, groundY, shoreDist } from '../data/island'
import {
  AVENUES, BENCHES, BOUNDS, BRIDGES, BRIDGE_HALF, BUG_SPOTS, BUS_STOP, BUSHES, CANAL, FLOWERS, FOUNTAIN, LAMPS, MAILBOX, MERCHANT, NPC_SPOTS,
  PATHS, PLAYGROUND, PLAZA, PODIUM, PONDS, ROAD_HALF, STREETS, TRACK, TRACK_START, TREES, WALK_W, WORKBENCH, XMAS, fishSpot,
} from '../data/townMap'
import { FurnitureModel } from './home/FurnitureModel'
import { Merged } from './common/Merged'
import { Yard } from './common/Yard'
import { BUG_COLOR, BUG_SIZE } from '../data/nature'
import { TrackRunner } from './common/SportsField'
import { LAPS, startRun } from '../systems/track'
import { Gathering, ROCKS, gatherInteractables } from './common/Gathering'
import { SEASON_LOOK } from '../systems/seasonLook'
import { useQuality } from '../systems/quality'
import { fadeUniforms } from '../systems/occlusionFade'
import { resolveCollisions, type Collider, type Interactable, type Trigger } from './common/types'

/** 每棟建築門口到人行道的小路 */
function doorPaths() {
  return BUILDINGS.map((b) => {
    const front = b.z + footD(b) / 2
    // 往南找最近的人行道或廣場邊
    const edges = [-12.7, -3.25, 7.3, 26.2]
    const to = edges.find((e) => e >= front - 0.01) ?? front + 1
    return [b.x, (front + to) / 2, 1.6, to - front + 0.2] as [number, number, number, number]
  })
}

const sunCooldown = { t: 0 }

export function WorldScene() {
  const camView = useGame((s) => s.settings.camView ?? 'diagonal')
  const goTo = useUi((s) => s.goTo)
  const fest = useMemo(() => festivalOf(), [])

  const colliders = useMemo<Collider[]>(() => {
    const c: Collider[] = []
    for (const b of BUILDINGS) c.push({ kind: 'box', x: b.x, z: b.z, w: footW(b) + 0.25, d: footD(b) + 0.25 })
    for (const [x, z, s] of TREES) c.push({ kind: 'circle', x, z, r: 0.45 * s })
    for (const [x, z] of BUSHES) c.push({ kind: 'circle', x, z, r: 0.45 })
    for (const [x, z] of LAMPS) c.push({ kind: 'circle', x, z, r: 0.12 })
    for (const [x, z, r] of BENCHES) c.push({ kind: 'box', x, z, w: (Math.abs(Math.cos(r)) * 1.45 + Math.abs(Math.sin(r)) * 0.5) * BENCH_SCALE, d: (Math.abs(Math.sin(r)) * 1.45 + Math.abs(Math.cos(r)) * 0.5) * BENCH_SCALE })
    // 運河（橋的地方可以走）與橋的欄杆
    for (const [x0, x1] of canalSegments()) c.push({ kind: 'box', x: (x0 + x1) / 2, z: CANAL.z, w: x1 - x0, d: CANAL.half * 2 + 0.5 })
    for (const bx of BRIDGES) for (const sx of [-1, 1]) c.push({ kind: 'box', x: bx + sx * (BRIDGE_HALF - 0.1), z: CANAL.z, w: 0.3, d: CANAL.half * 2 + 1.3 })
    // 公車站、遊樂場
    c.push({ kind: 'box', x: BUS_STOP.x, z: BUS_STOP.z + 0.55, w: 3, d: 0.3 })
    c.push({ kind: 'box', x: PLAYGROUND.x - 1.4, z: PLAYGROUND.z + 0.2, w: 1.4, d: 3.2 })
    c.push({ kind: 'box', x: PLAYGROUND.x + 1.5, z: PLAYGROUND.z + 0.2, w: 2.4, d: 1.2 })
    c.push({ kind: 'box', x: PLAYGROUND.x + 0.6, z: PLAYGROUND.z + 2.2, w: 1.9, d: 1.2 })
    // 操場的頒獎台與起跑線旗子
    c.push({ kind: 'box', x: PODIUM.x, z: PODIUM.z, w: 3.4, d: 1.1 })
    c.push({ kind: 'circle', x: TRACK.x, z: TRACK.z - TRACK.inner + 0.45, r: 0.12 })
    c.push({ kind: 'box', x: WORKBENCH.x, z: WORKBENCH.z, w: 1.8, d: 0.85 })
    for (const [x, z] of ROCKS) c.push({ kind: 'circle', x, z, r: 0.6 })
    c.push({ kind: 'circle', x: FOUNTAIN.x, z: FOUNTAIN.z, r: FOUNTAIN.r })
    c.push({ kind: 'circle', x: MAILBOX.x, z: MAILBOX.z, r: 0.25 })
    // 南邊圍籬（入口的地方可以走）、海灘上的東西
    const half = BOUNDS.maxX - GATE.w / 2 // 入口兩側各一段
    for (const s of [-1, 1]) c.push({ kind: 'box', x: s * (GATE.w / 2 + half / 2), z: GATE.z, w: half, d: 0.2 })
    for (const [x, z, s] of PALMS) c.push({ kind: 'circle', x, z, r: 0.3 * s })
    for (const [x, z, r] of REEF) c.push({ kind: 'circle', x, z, r })
    for (const [x, z] of LOUNGERS) {
      c.push({ kind: 'box', x, z: z + 0.05, w: 0.9 * LOUNGER_S, d: 1.75 * LOUNGER_S })
      c.push({ kind: 'circle', x: x - 0.95 * LOUNGER_S, z: z - 0.45 * LOUNGER_S, r: 0.12 })
    }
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
    if (merchantDay) extra.push({ kind: 'box', x: MERCHANT.x, z: MERCHANT.z, w: 2.2, d: 1 })
    return extra.length ? [...colliders, ...extra] : colliders
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [yard])
  // 居民閒晃：障礙物與可以逗留的景點
  useEffect(() => {
    npcWorld.colliders = allColliders
    npcWorld.bounds = BOUNDS
    // 只留站得下一隻貓的點（不會卡進灌木、河堤或圍籬外）
    const free = ([x, z]: [number, number]) => {
      const p = { x, z }
      resolveCollisions(p, allColliders, BOUNDS, 0.45 * OUT_CAT)
      return Math.hypot(p.x - x, p.z - z) < 0.5
    }
    const spots: [number, number][] = [
      // 長椅前（公車站那張面向車道，不算）
      ...BENCHES.filter(([x, z]) => x !== BUS_STOP.x || z > BUS_STOP.z + 1).map(([x, z, r]): [number, number] => [x + Math.sin(r) * 1.3, z + Math.cos(r) * 1.3]),
      ...BUILDINGS.filter((b) => b.scene !== 'home').flatMap((b): [number, number][] => {
        const z = b.z + footD(b) / 2 + 0.9
        const side = ([[b.x + 2.2, z], [b.x - 2.2, z]] as [number, number][]).find(free)
        return side ? [side] : []
      }),
      ...NPC_SPOTS,
    ]
    npcWorld.spots = spots.filter(free)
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
    /** 坐下來曬太陽（長椅、躺椅共用，每半小時回一次體力） */
    const sunbathe = (dayText: string, nightText: string) => {
      sfx('place')
      if (periodOf(ui().hour) === 'night') return emote('player', '🌙'), ui().showToast(nightText)
      if (Date.now() - sunCooldown.t < 30 * 60_000) return ui().showToast('剛剛才曬過，暖洋洋的～（移動就會站起來）')
      sunCooldown.t = Date.now()
      useGame.getState().restoreEnergy(8)
      useGame.getState().bump('sunbathe')
      emote('player', '☀️')
      ui().showToast(dayText)
    }
    const list: Interactable[] = [
      { id: 'fountain', label: '丟幣許願', pos: { x: FOUNTAIN.x, z: FOUNTAIN.z + 1.9 }, r: 1.2, action: () => {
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
      // 運河南北兩岸都可以釣（同一段河共用魚）
      ...PONDS.flatMap((p) => ([-1, 1] as const).map((side) => ({ id: side < 0 ? p.id : `${p.id}-s`, label: '🎣 釣魚', pos: fishSpot(p, side), r: 2.2, action: () => {
          act.focus = { x: p.x, z: p.z, r: p.r }
          ui().setModal({ kind: 'catch', mode: 'fish', spot: p.id })
        } }) as Interactable)),
      ...BENCHES.map(([x, z, r], i) => ({
        id: `bench-${i}`,
        label: '坐下來曬太陽',
        pos: { x: x + Math.sin(r) * 1.0, z: z + Math.cos(r) * 1.0 },
        r: 0.9,
        action: () => {
          sitAt({ x: x + Math.sin(r) * 0.05, z: z + Math.cos(r) * 0.05, y: 0.42 * BENCH_SCALE + 0.03, yaw: r, pose: 'sit', back: { x: x + Math.sin(r) * 1.05, z: z + Math.cos(r) * 1.05 } })
          sunbathe('暖暖的陽光灑在背上……呼嚕～ 體力 +8', '晚上的風涼涼的，你望著星星發呆。')
        },
      })),
      ...LOUNGERS.map(([x, z], i): Interactable => ({
        id: `lounger-${i}`,
        label: '躺上躺椅',
        pos: { x, z: z + 1.75 * LOUNGER_S },
        r: 1.5,
        action: () => {
          sitAt({ x, z: z + 0.1, y: LOUNGER_Y + 0.04, yaw: 0, pose: 'sit', back: { x, z: z + 1.6 * LOUNGER_S } })
          sunbathe('海風吹著鬍鬚，聽著浪聲……呼嚕～ 體力 +8', '浪聲沙沙的，海面上映著星光。')
        },
      })),
      // 海釣：整段海邊都可以甩竿
      ...SEA_SPOTS.flatMap((p) => SEA_STANDS.map((dx, i): Interactable => ({
        id: `${p.id}-${i}`,
        label: '🎣 海釣',
        pos: { x: p.x + dx, z: SEA_STAND_Z },
        r: 2.3,
        action: () => {
          act.focus = { x: p.x + dx * 0.8, z: p.z - 0.3, r: p.r, y: p.y }
          ui().setModal({ kind: 'catch', mode: 'fish', spot: p.id })
        },
      }))),
    ]
    list.push(...gatherInteractables(TREES))
    list.push(
      { id: 'track', label: `🏃 計時跑 ${LAPS} 圈`, pos: TRACK_START, r: 1.3, action: () => startRun(playerPos.x, playerPos.z) },
      { id: 'podium', label: '站上頒獎台', pos: { x: PODIUM.x, z: PODIUM.z + 1.2 }, r: 1.2, action: () => {
        sitAt({ x: PODIUM.x, z: PODIUM.z, y: 0.62, yaw: 0, pose: 'sit', back: { x: PODIUM.x, z: PODIUM.z + 1.3 } })
        sfx('sparkle')
        emote('player', '🏅')
        const best = useGame.getState().stats.trackBest
        ui().showToast(best ? `第一名！你的最佳紀錄是 ${(best / 100).toFixed(2)} 秒。` : '站上第一名的位置！先去起跑線跑一次，留個紀錄吧。')
      } },
    )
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
      <IslandGround grass={grass} />
      <BuoyLine />
      {/* 看不見的平面：接收點擊移動 */}
      <mesh rotation-x={-Math.PI / 2} onPointerDown={onGround}>
        <planeGeometry args={[400, 400]} />
        <meshBasicMaterial colorWrite={false} depthWrite={false} />
      </mesh>
      <OcclusionFade />
      <Merged key={season} cell={24} fade>
      <TownGround />
      {paths.map(([x, z, w, d], i) => (
        <mesh key={i} rotation-x={-Math.PI / 2} position={[x, 0.016, z]} receiveShadow material={clay('#fbe8d6')}>
          <planeGeometry args={[w, d]} />
        </mesh>
      ))}

      {BUILDINGS.map((b) => (
        <Building key={b.id} x={b.x} z={b.z} s={b.style} scale={BUILDING_SCALE} />
      ))}
      <WhaleFountain />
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
      <IslandProps season={season} trees={look.trees} />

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
      <Traffic />
      <Gathering trees={TREES} />
      <TrackRunner />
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
      {SEA_SPOTS.map((p) => (
        <FishShadows key={p.id} p={p} />
      ))}
      {BUG_SPOTS.map(([id, x, z]) => (
        <BugSpot key={id} id={id} x={x} z={z} />
      ))}
      <SceneNpcs scene="world" />
      <Player catScale={OUT_CAT} speed={OUT_SPEED} camOffset={OUT_CAMS[camView]} colliders={allColliders} bounds={PLAY_BOUNDS} interactables={interactables} triggers={triggers} surface={surfaceAt} groundY={(x,z) => bridgeHeight(x,z) || groundY(x,z)} />
    </>
  )
}

const STONE: [number, number, number, number][] = [
  ...AVENUES.map(([z, x0, x1]): [number, number, number, number] => [(x0 + x1) / 2, z, x1 - x0, (ROAD_HALF + WALK_W) * 2]),
  ...STREETS.map(([x, z0, z1]): [number, number, number, number] => [x, (z0 + z1) / 2, (ROAD_HALF + WALK_W) * 2, z1 - z0]),
  [(PLAZA.x0 + PLAZA.x1) / 2, (PLAZA.z0 + PLAZA.z1) / 2, PLAZA.x1 - PLAZA.x0, PLAZA.z1 - PLAZA.z0],
  ...BRIDGES.map((x): [number, number, number, number] => [x, CANAL.z, BRIDGE_HALF * 2, CANAL.half * 2 + 1.4]),
  ...PATHS,
  ...doorPaths(),
]
/** 腳下是石板路還是草地 */
function surfaceAt(x: number, z: number): Surface {
  for (const [cx, cz, w, d] of STONE) if (Math.abs(x - cx) <= w / 2 && Math.abs(z - cz) <= d / 2) return 'stone'
  return 'grass'
}

/** 進入室內時的出生點：門口內側，面向房間裡面 */
const interiorSpawn: [number, number, number] = [0, 2.6, Math.PI]

function Mailbox() {
  const unread = useGame((s) => s.mail.some((m) => !m.read))
  return (
    <group position={[MAILBOX.x, 0, MAILBOX.z]}>
      <mesh position-y={0.42} material={clay('#f6ead2')}>
        <cylinderGeometry args={[0.055, 0.07, 0.84, 10]} />
      </mesh>
      {/* 圓頂信箱本體 */}
      <RoundedBox args={[0.36, 0.24, 0.46]} radius={0.06} smoothness={3} position-y={0.94} castShadow material={clay('#ee8a78')} />
      <mesh position-y={1.06} rotation-x={Math.PI / 2} scale={[1, 1, 1]} castShadow material={clay('#ee8a78')}>
        <cylinderGeometry args={[0.18, 0.18, 0.46, 16, 1, false, -Math.PI / 2, Math.PI]} />
      </mesh>
      <mesh position={[0, 1.0, 0.235]} rotation-x={Math.PI / 2} material={clay('#f7c9b8')}>
        <cylinderGeometry args={[0.13, 0.13, 0.02, 16]} />
      </mesh>
      {/* 小旗子：有新信時立起來 */}
      <group position={[0.2, 1.0, -0.05]} rotation-z={unread ? 0 : -1.2}>
        <mesh position-y={0.1} material={clay('#f6ead2')}>
          <cylinderGeometry args={[0.018, 0.018, 0.22, 6]} />
        </mesh>
        <RoundedBox args={[0.03, 0.1, 0.14]} radius={0.012} position={[0, 0.17, -0.06]} material={clay('#f5c84f')} />
      </group>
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

/** 旅行商人的小貨攤：圓角木櫃台、條紋波浪雨棚、三箱貨 */
function MerchantStall() {
  return (
    <group position={[MERCHANT.x, 0, MERCHANT.z]}>
      <RoundedBox args={[2, 0.85, 0.8]} radius={0.1} smoothness={3} position-y={0.43} castShadow material={clay('#d8a272')} />
      <RoundedBox args={[2.1, 0.08, 0.9]} radius={0.04} smoothness={2} position-y={0.88} material={clay('#f3e3c6')} />
      {[-0.92, 0.92].map((x) => (
        <mesh key={x} position={[x, 1.35, -0.25]} material={clay('#7f9fae')}>
          <cylinderGeometry args={[0.05, 0.05, 1.7, 8]} />
        </mesh>
      ))}
      {[0, 1, 2, 3, 4].map((i) => (
        <group key={i} position={[-0.88 + i * 0.44, 2.12, 0.05]} rotation-x={0.35}>
          <RoundedBox args={[0.44, 0.06, 1.0]} radius={0.025} smoothness={2} material={clay(i % 2 ? '#fff4e0' : '#7cc4b4')} />
          <mesh position={[0, -0.02, 0.5]} rotation-z={Math.PI / 2} material={clay(i % 2 ? '#fff4e0' : '#7cc4b4')}>
            <cylinderGeometry args={[0.11, 0.11, 0.44, 12, 1, false, 0, Math.PI]} />
          </mesh>
        </group>
      ))}
      {[['#f5c84f', -0.6], ['#ee8a78', 0], ['#8fb4dc', 0.6]].map(([c, x]) => (
        <RoundedBox key={x as number} args={[0.34, 0.22, 0.3]} radius={0.05} smoothness={2} position={[x as number, 1.03, 0]} castShadow material={clay(c as string)} />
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

type Pond = (typeof PONDS)[number] & { y?: number; sea?: boolean }
const NO_FISH: PondFish[] = []
/** 池塘裡的魚影：大小暗示是什麼魚；釣魚時被選中的那條會游向浮標 */
function FishShadows({ p }: { p: Pond }) {
  const list = useWorld((s) => s.pondFish[p.id]) ?? NO_FISH
  useEffect(() => {
    const stock = () => {
      const ui = useUi.getState()
      const when = nowWhen(ui.hour, ui.weather)
      const cur = (useWorld.getState().pondFish[p.id] ?? []).filter((f) => f.key === act.hook || availableNow(f.id, when))
      if (cur.length < 3) cur.push({ key: newFishKey(), id: p.sea ? rollSeaFish(when) : rollFish(when) })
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
      g.current.position.set(o.x, (p.y ?? 0) + 0.03, o.z)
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
    // 靠近海邊也聽得到水聲
    ambient.fountain = Math.min(Math.hypot(playerPos.x, playerPos.z), Math.max(2.2, 2.2 - shoreDist(playerPos.x, playerPos.z)))
  })
  return null
}
