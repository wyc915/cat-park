// 賽車島：單獨一個戶外場景。整座島都能走（賽道、交叉橋上下、沙灘），在報名櫃台上車
import { useEffect, useMemo, useRef } from 'react'
import { useFrame, type ThreeEvent } from '@react-three/fiber'
import { RoundedBox } from '@react-three/drei'
import * as THREE from 'three'
import { RACE_EXIT, RACE_ISLAND, RACE_KIOSK, RACE_LAWN, RACE_PODIUM, RACE_WALK, TOWN_RETURN, raceGroundY, raceShoreDist } from '../../data/raceway'
import { useGame } from '../../store/game'
import { registerInteractables, useUi } from '../../store/ui'
import { ambient, sfx, type Surface } from '../../systems/audio'
import { input } from '../../systems/input'
import { TRACK, WALL } from '../../systems/raceTrack'
import { onRoad, walkHeight } from '../../systems/racewayWalk'
import { KART_COLORS, race, resetRace, useRace } from '../../systems/raceway'
import { SEASON_LOOK } from '../../systems/seasonLook'
import { clay } from '../common/Building'
import { Merged } from '../common/Merged'
import { OUT_CAMS, OUT_SHADOW } from '../common/outdoor'
import { Player } from '../common/Player'
import { Bench, Bush, Flowers, LampPost, Tree, tm } from '../common/Props'
import { Lounger, Palm, Shore, shoreLine, type ShoreSpec } from '../common/Island'
import { SceneLighting } from '../common/SceneLighting'
import { WeatherFx } from '../common/WeatherFx'
import type { Collider, Interactable, Trigger } from '../common/types'
import { Crowd, Podium, PodiumCam } from './Podium'
import { Kart } from './Kart'
import { KartDriver } from './KartDriver'
import { TrackMesh } from './TrackMesh'
import { Checker, Pier } from './parts'

const { hx, hz } = RACE_ISLAND
const WHEEL = { x: 12, z: 33 } // 摩天輪
const PASTEL = ['#f6a9b8', '#ffd08a', '#a9dcc9', '#a9cdf0', '#d6bdf0']

/** 沙灘、海、浪花：和小鎮同一套 */
const SHORE: ShoreSpec = { dist: raceShoreDist, ground: raceGroundY, box: [-hx - 22, hx + 22, -hz - 22, hz + 22], step: 1.25, glints: 150 }
/** 草地：沿著海岸往內縮，邊緣跟著海岸彎彎的 */
const LAWN = new THREE.ShapeGeometry(new THREE.Shape(shoreLine(300, raceShoreDist, RACE_LAWN).map((p) => new THREE.Vector2(p.x, -p.z)))).rotateX(-Math.PI / 2)

/** 廣場、棧橋上岸處、摩天輪附近不放沙灘上的東西 */
const busy = (x: number, z: number) =>
  (x > 78 && z > -4 && z < 28) || Math.hypot(x - WHEEL.x, z - WHEEL.z) < 12 || TRACK.pts.some((p) => Math.hypot(p.x - x, p.z - z) < WALL + 3)
/** 沿著海岸線每隔 gap 取一個點（level 是離岸距離），回傳位置與面向大海的角度 */
function along(level: number, gap: number, from = 0) {
  const line = shoreLine(900, raceShoreDist, level)
  const out: { x: number; z: number; rot: number }[] = []
  let run = from
  line.forEach((p, i) => {
    const q = line[(i + 1) % line.length]
    run += Math.hypot(q.x - p.x, q.z - p.z)
    if (run < gap) return
    run = 0
    out.push({ x: p.x, z: p.z, rot: Math.atan2(p.nx, p.nz) })
  })
  return out
}
const PALMS = along(-4.2, 15, 6).filter((p) => !busy(p.x, p.z)).map((p, i) => ({ ...p, s: 0.95 + ((i * 7) % 5) * 0.06 }))
/** 躺椅：南北兩邊的沙灘各兩組，面向大海 */
const LOUNGERS = along(-2.4, 4)
  .filter((p) => Math.abs(p.x) < 50 && Math.abs(p.z) > 40 && !busy(p.x, p.z) && Math.abs(p.x - 30) > 9 && Math.abs(p.x + 30) > 9)
  .filter((_, i) => i % 9 < 2)
const CHAIR = ['#ee8a78', '#f5c84f', '#8fd3c0', '#8fb4dc']
/** 四個角落的礁石 */
const ROCKS = along(0.4, 2.2)
  .filter((p) => Math.abs(p.x) > 72 && Math.abs(p.z) > 30 && !busy(p.x, p.z))
  .filter((_, i) => i % 3 !== 2)
  .map((p, i) => ({ ...p, r: 0.9 + ((i * 5) % 4) * 0.18 }))
const ROCK_C = ['#b9b2a8', '#a9a299', '#c6bfb4']
/** 浮球繩：圍住整座島，提醒不能再往外游 */
const BUOYS = along(6.5, 1.6).filter((p) => !(p.x > 80 && Math.abs(p.z - 17) < 4))

function Buoys() {
  const ref = useRef<THREE.InstancedMesh>(null)
  const m4 = useMemo(() => new THREE.Matrix4(), [])
  useEffect(() => {
    const c = new THREE.Color()
    BUOYS.forEach((_, i) => ref.current!.setColorAt(i, c.set(i % 4 ? '#fffaf0' : '#ee8a78')))
  }, [])
  useFrame(({ clock }) => {
    const m = ref.current
    if (!m) return
    BUOYS.forEach((b, i) => {
      const s = i % 4 ? 0.13 : 0.26
      m.setMatrixAt(i, m4.makeScale(s, s, s).setPosition(b.x, -0.16 + Math.sin(clock.elapsedTime * 1.4 + i * 0.6) * 0.05, b.z))
    })
    m.instanceMatrix.needsUpdate = true
  })
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, BUOYS.length]} castShadow frustumCulled={false}>
      <sphereGeometry args={[1, 14, 10]} />
      <meshStandardMaterial roughness={0.9} />
    </instancedMesh>
  )
}

/** 花草樹木：固定亂數，離賽道、廣場、看台、摩天輪遠一點的地方才種 */
const PLANTS = (() => {
  let seed = 7
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const out: { x: number; z: number; k: number; s: number }[] = []
  for (let i = 0; i < 1600 && out.length < 120; i++) {
    const x = (rnd() * 2 - 1) * (hx - 12)
    const z = (rnd() * 2 - 1) * (hz - 10)
    if (x > 66 && z > -8 && z < 30) continue
    if (raceShoreDist(x, z) > RACE_LAWN - 2.5) continue
    if (Math.hypot(x - WHEEL.x, z - WHEEL.z) < 12) continue
    if (TRACK.pts.some((p) => Math.hypot(p.x - x, p.z - z) < WALL + 2.6)) continue
    if (out.some((o) => Math.hypot(o.x - x, o.z - z) < 4.2)) continue
    out.push({ x, z, k: rnd(), s: 1 + rnd() * 0.6 })
  }
  return out
})()

function FerrisWheel() {
  const spin = useRef<THREE.Group>(null)
  const cabins = useRef<(THREE.Group | null)[]>([])
  useFrame((_, dt) => {
    const g = spin.current
    if (!g) return
    g.rotation.z += Math.min(dt, 0.05) * 0.12
    for (const c of cabins.current) if (c) c.rotation.z = -g.rotation.z
  })
  const R = 7.6
  return (
    <group position={[WHEEL.x, 0, WHEEL.z]} rotation-y={0.5}>
      <RoundedBox args={[9, 0.5, 5]} radius={0.2} position-y={0.25} castShadow receiveShadow material={clay('#fff3e2')} />
      {[-1, 1].flatMap((z) =>
        [-1, 1].map((x) => (
          <mesh key={`${x}${z}`} position={[x * 1.9, 4.7, z * 1.1]} rotation-z={x * 0.4} castShadow material={clay('#fff3e2')}>
            <cylinderGeometry args={[0.2, 0.24, 10, 10]} />
          </mesh>
        )),
      )}
      <group ref={spin} position-y={9.3}>
        {[-0.7, 0.7].map((z) => (
          <group key={z} position-z={z}>
            <mesh castShadow material={clay('#f6a9b8')}><torusGeometry args={[R, 0.2, 8, 48]} /></mesh>
            {[0, 1, 2, 3].map((i) => (
              <mesh key={i} rotation-z={(i * Math.PI) / 4} material={clay('#ffd9e0')}><cylinderGeometry args={[0.1, 0.1, R * 2, 6]} /></mesh>
            ))}
          </group>
        ))}
        <mesh rotation-x={Math.PI / 2} material={clay('#f2857c')}><cylinderGeometry args={[0.7, 0.7, 2.4, 20]} /></mesh>
        {Array.from({ length: 8 }, (_, i) => {
          const a = ((i + 0.5) * Math.PI) / 4
          return (
            <group key={i} position={[Math.cos(a) * R, Math.sin(a) * R, 0]} ref={(g) => void (cabins.current[i] = g)}>
              <RoundedBox args={[1.5, 0.95, 1.2]} radius={0.28} position-y={-0.95} castShadow material={clay(PASTEL[i % 5])} />
              <mesh position-y={-0.12} castShadow material={clay('#fff3e2')}><coneGeometry args={[1.05, 0.6, 16]} /></mesh>
            </group>
          )
        })}
      </group>
    </group>
  )
}

/** 主直線外側的看台，面向賽道 */
const STAND = (() => {
  const p = TRACK.pts[Math.round((26 / TRACK.length) * TRACK.pts.length)]
  return { position: [p.x + p.tz * (WALL + 1.4), 0, p.z - p.tx * (WALL + 1.4)] as [number, number, number], yaw: Math.atan2(-p.tz, p.tx) }
})()
function GrandStand() {
  const L = 17
  return (
    <group position={STAND.position} rotation-y={STAND.yaw}>
      {[0, 1, 2, 3].map((i) => (
        <group key={i} position={[0, 0, -i * 1.15]}>
          <RoundedBox args={[L, 0.5 + i * 0.6, 1.15]} radius={0.08} position-y={(0.5 + i * 0.6) / 2} castShadow receiveShadow material={clay(i % 2 ? '#ffd9e0' : '#fff3e2')} />
          <RoundedBox args={[L - 0.6, 0.14, 0.5]} radius={0.06} position={[0, 0.57 + i * 0.6, -0.2]} castShadow material={clay(PASTEL[i])} />
        </group>
      ))}
      {[-1, 0, 1].map((x) => (
        <mesh key={x} position={[x * (L / 2 - 0.4), 2.6, -4.1]} castShadow material={clay('#fff3e2')}><cylinderGeometry args={[0.14, 0.16, 5.2, 10]} /></mesh>
      ))}
      {Array.from({ length: 10 }, (_, i) => (
        <RoundedBox key={i} args={[L / 10 + 0.02, 0.18, 5]} radius={0.07} position={[(i - 4.5) * (L / 10), 5, -2.2]} rotation-x={-0.14} castShadow material={clay(i % 2 ? '#fffaf0' : '#f6a9b8')} />
      ))}
      {Array.from({ length: 5 }, (_, i) => (
        <group key={i} position={[(i - 2) * 3.9, 5.3, -4.2]}>
          <mesh position-y={0.6} material={clay('#fff3e2')}><cylinderGeometry args={[0.05, 0.05, 1.6, 6]} /></mesh>
          <RoundedBox args={[0.9, 0.55, 0.05]} radius={0.02} position={[0.47, 1.1, 0]} material={clay(PASTEL[i])} />
        </group>
      ))}
    </group>
  )
}

/** 報名櫃台：條紋遮陽棚的小攤，招牌是方格旗 */
function Kiosk() {
  return (
    <group position={[RACE_KIOSK.x, 0, RACE_KIOSK.z]}>
      <RoundedBox args={[3, 1.05, 1.1]} radius={0.16} position-y={0.52} castShadow receiveShadow material={clay('#f6a9b8')} />
      <RoundedBox args={[3.3, 0.16, 1.4]} radius={0.07} position-y={1.1} castShadow material={clay('#fff3e2')} />
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * 1.4, 1.5, -0.4]} castShadow material={clay('#fff3e2')}><cylinderGeometry args={[0.08, 0.08, 3, 8]} /></mesh>
      ))}
      {Array.from({ length: 6 }, (_, i) => (
        <RoundedBox key={i} args={[0.57, 0.12, 1.9]} radius={0.05} position={[(i - 2.5) * 0.56, 2.75, 0.1]} rotation-x={0.28} castShadow material={clay(i % 2 ? '#fffaf0' : '#f2857c')} />
      ))}
      <group position={[0, 3.55, -0.3]}>
        <RoundedBox args={[1.9, 1.15, 0.14]} radius={0.06} castShadow material={clay('#f2857c')} />
        <group position-z={0.08}><Checker w={6} h={3} cell={0.28} /></group>
      </group>
    </group>
  )
}

const SHOW = { x: RACE_KIOSK.x + 3.8, z: RACE_KIOSK.z } // 展示的卡丁車
/** 把旋轉過的長方形換成一串圓，給走路碰撞用 */
function row(x: number, z: number, yaw: number, from: number, to: number, depth: number, r: number): Collider[] {
  const out: Collider[] = []
  for (let u = from; u <= to + 1e-6; u += r) out.push({ kind: 'circle', x: x + Math.cos(yaw) * u + Math.sin(yaw) * depth, z: z - Math.sin(yaw) * u + Math.cos(yaw) * depth, r })
  return out
}
const ARCH = TRACK.pts[0]
const COLLIDERS: Collider[] = [
  ...PLANTS.filter((p) => p.k < 0.8).map((p): Collider => ({ kind: 'circle', x: p.x, z: p.z, r: p.k < 0.62 ? 0.45 * p.s : 0.45 })),
  ...PALMS.map((p): Collider => ({ kind: 'circle', x: p.x, z: p.z, r: 0.35 * p.s })),
  ...ROCKS.map((p): Collider => ({ kind: 'circle', x: p.x, z: p.z, r: p.r * 0.9 })),
  ...LOUNGERS.map((p): Collider => ({ kind: 'circle', x: p.x, z: p.z, r: 1.1 })),
  ...row(WHEEL.x, WHEEL.z, 0.5, -3, 3, 0, 2.5),
  ...row(STAND.position[0], STAND.position[2], STAND.yaw, -7.5, 7.5, -1.9, 2.3),
  ...[-1, 1].map((e): Collider => ({ kind: 'circle', x: ARCH.x - ARCH.tz * 4.8 * e, z: ARCH.z + ARCH.tx * 4.8 * e, r: 0.45 })),
  { kind: 'circle', x: 83, z: 20.8, r: 0.15 },
  { kind: 'circle', x: 85.6, z: 2.6, r: 0.15 },
  { kind: 'box', x: RACE_KIOSK.x, z: RACE_KIOSK.z, w: 3.2, d: 1.3 },
  { kind: 'box', x: 83, z: 17.6, w: 1.1, d: 2.6 },
  { kind: 'box', x: RACE_PODIUM.x, z: RACE_PODIUM.z, w: 1.8, d: 5 },
  { kind: 'box', ...SHOW, w: 1.5, d: 2.2 },
]

/** 開車時陰影範圍放在車子前方，平常照鏡頭算 */
const shadowFocus = (): [number, number] | null =>
  useRace.getState().driving ? [race.kart.x + Math.sin(race.kart.yaw) * 22, race.kart.z + Math.cos(race.kart.yaw) * 22] : null

/** 腳步聲 */
function surfaceAt(x: number, z: number): Surface {
  if (x > 91.4 && Math.abs(z - RACE_EXIT.z) < 1.8) return 'wood'
  if ((x > 81.8 && x < 92 && z > 1.8 && z < 22.2) || onRoad(x, z)) return 'stone'
  return 'grass'
}

export function RacewayScene() {
  const driving = useRace((s) => s.driving)
  const result = useRace((s) => s.result)
  const camView = useGame((s) => s.settings.camView ?? 'diagonal')
  const color = useGame((s) => s.settings.raceColor ?? KART_COLORS[0])
  const season = useUi((s) => s.season)
  const goTo = useUi((s) => s.goTo)
  const look = SEASON_LOOK[season]

  const triggers = useMemo<Trigger[]>(() => [{ id: 'to-town', ...RACE_EXIT, onEnter: () => (sfx('door'), goTo('world', TOWN_RETURN)) }], [goTo])
  const interactables = useMemo<Interactable[]>(
    () => [{ id: 'race-trial', label: '🏁 賽車報名', pos: { x: RACE_KIOSK.x, z: RACE_KIOSK.z + 1.6 }, r: 2, action: () => useUi.getState().setModal({ kind: 'race' }) }],
    [],
  )
  useEffect(() => registerInteractables(interactables), [interactables])
  useEffect(() => {
    ambient.outdoor = true
    return () => {
      ambient.outdoor = false
      resetRace()
    }
  }, [])

  const onGround = (e: ThreeEvent<PointerEvent>) => {
    const r = useRace.getState()
    if (e.button === 0 && !r.driving && !r.result) input.target = { x: e.point.x, z: e.point.z }
  }
  const camOffset = useMemo(() => OUT_CAMS[camView].map((v) => v * 0.72) as [number, number, number], [camView])

  return (
    <>
      <SceneLighting shadowSize={OUT_SHADOW} far focus={shadowFocus} />
      <WeatherFx />
      <Shore spec={SHORE} n={560} />
      <mesh geometry={LAWN} material={tm(look.grass)} receiveShadow />
      <Buoys />
      {/* 看不見的平面：接收點擊移動 */}
      <mesh rotation-x={-Math.PI / 2} onPointerDown={onGround}>
        <planeGeometry args={[400, 400]} />
        <meshBasicMaterial colorWrite={false} depthWrite={false} />
      </mesh>
      <TrackMesh verge={look.park} />
      <FerrisWheel />
      <Merged key={season} cell={32}>
        {PLANTS.map((p, i) =>
          p.k < 0.62 ? (
            <Tree key={i} x={p.x} z={p.z} s={p.s} color={look.trees[i % 3]} />
          ) : p.k < 0.8 || !look.flowers ? (
            <Bush key={i} x={p.x} z={p.z} color={look.bush} />
          ) : (
            <Flowers key={i} x={p.x} z={p.z} n={8} seed={i + 1} />
          ),
        )}
        <GrandStand />
        <Kiosk />
        {/* 等候區：石板地廣場、路燈，以及展示的卡丁車；四面都開放 */}
        <mesh rotation-x={-Math.PI / 2} position={[87, 0.02, 12]} receiveShadow material={clay('#fbe8d6')}><planeGeometry args={[10.4, 20.4]} /></mesh>
        {PALMS.map((p, i) => <Palm key={`p${i}`} x={p.x} z={p.z} s={p.s} y={raceGroundY(p.x, p.z)} />)}
        {LOUNGERS.map((p, i) => <Lounger key={`l${i}`} x={p.x} z={p.z} rot={p.rot} color={CHAIR[i % CHAIR.length]} />)}
        {ROCKS.map((p, i) => (
          <mesh key={`r${i}`} position={[p.x, raceGroundY(p.x, p.z) + p.r * 0.2, p.z]} rotation-y={i * 1.7} scale={[p.r, p.r * 0.75, p.r * 1.15]} castShadow receiveShadow material={clay(ROCK_C[i % 3])}>
            <sphereGeometry args={[1, 18, 12]} />
          </mesh>
        ))}
        <LampPost x={83} z={20.8} />
        <Bench x={83} z={17.6} rot={-Math.PI / 2} />
        <LampPost x={85.6} z={2.6} />
        <group position={[91.4, 0, RACE_EXIT.z]}><Pier length={40} /></group>
      </Merged>
      <group position={[SHOW.x, 0, SHOW.z]} rotation-y={-0.4}><Kart color={color} /></group>
      <Podium table={result?.table} />
      <group position={STAND.position} rotation-y={STAND.yaw}><Crowd /></group>
      {driving ? (
        <KartDriver />
      ) : result ? (
        <PodiumCam />
      ) : (
        <Player catScale={1.3} speed={1.2} camOffset={camOffset} colliders={COLLIDERS} bounds={RACE_WALK} interactables={interactables} triggers={triggers} surface={surfaceAt} terrain={walkHeight} />
      )}
    </>
  )
}
