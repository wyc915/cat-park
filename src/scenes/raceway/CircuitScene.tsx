// 比賽空間：賽道、看台，四周是海。鈴喵海岸賽道是沙灘椰子樹，蒙地貓羅賽道是港灣小鎮，斯帕喵賽道是森林。從賽車島的報名櫃台進來，比完回島上
import { useEffect, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import { circuitLand } from '../../data/circuit'
import { useUi } from '../../store/ui'
import { ambient, engine } from '../../systems/audio'
import { contourLoop } from '../../systems/contour'
import { useQuality } from '../../systems/quality'
import { trackDef, type TrackDef } from '../../data/tracks'
import { TRACK, TRACK_ID, WALL, type Track } from '../../systems/raceTrack'
import { race, resetRace, useRace } from '../../systems/raceway'
import { Merged } from '../common/Merged'
import { OUT_SHADOW, RACE_K } from '../common/outdoor'
import { Palm, Shore, type ShoreSpec } from '../common/Island'
import { SceneLighting } from '../common/SceneLighting'
import { WeatherFx } from '../common/WeatherFx'
import { KartDriver } from './KartDriver'
import { Crowd } from './Podium'
import { GrandStand } from './Stand'
import { TrackMesh } from './TrackMesh'
import { STAND_L, standOf } from './layout'
import { BuoyRing } from './parts'
import { FOREST_SAND, Forest, forestLayout, forestPaint, type ForestLayout } from './Forest'
import { HarborProps, harborLand, harborLayout, harborPaint, type HarborLayout } from './Harbor'

/** 一條賽道的場景佈置（陸地、海岸線、椰子樹、浮球），建一次就快取 */
function sceneryOf(t: Track, theme: TrackDef['theme']) {
  const stand = standOf(t)
  const [sx, , sz] = stand.position
  // 看台後面多墊一塊沙地，看台才不會一半泡在海裡
  const back = { x: sx - Math.sin(stand.yaw) * 4, z: sz - Math.cos(stand.yaw) * 4, r: STAND_L / 2 + 5 }
  const harbor = theme === 'harbor'
  // 港灣：岸邊離賽道近一點（遊艇才停得靠近），爬坡那段外側多一塊山坡給小鎮
  const woods = theme === 'forest'
  const land = woods ? circuitLand(t, [back], FOREST_SAND) : harbor ? circuitLand(t, [back, ...harborLand(t)], WALL + 6.5) : circuitLand(t, [back])
  const line = contourLoop(land.dist, land.box, 1)
  const spec: ShoreSpec = { dist: land.dist, ground: land.ground, box: land.box, step: 1.25, glints: 170, line, paint: woods ? forestPaint : harbor ? harborPaint : undefined }
  const buoys = contourLoop(land.dist, land.box, 2, 7, 1.6)
  const none = { palms: [], town: null as HarborLayout | null, forest: null as ForestLayout | null }
  if (woods) return { ...none, stand, spec, buoys, forest: forestLayout(t, land, back) }
  if (harbor) return { ...none, stand, spec, buoys, town: harborLayout(t, land, back) }
  // 椰子樹：固定亂數，種在沙灘上（內側和外圈都有），避開路面、護欄、看台
  let seed = 11
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const palms: { x: number; z: number; s: number; y: number }[] = []
  const [x0, x1, z0, z1] = land.box
  for (let i = 0; i < 6000 && palms.length < 90; i++) {
    const x = x0 + rnd() * (x1 - x0)
    const z = z0 + rnd() * (z1 - z0)
    if (land.dist(x, z) > -2.2 || land.toTrack(x, z) < WALL + 2.4) continue
    if (Math.hypot(x - back.x, z - back.z) < back.r + 1) continue
    if (palms.some((p) => Math.hypot(p.x - x, p.z - z) < 5.5)) continue
    palms.push({ x, z, s: (0.9 + rnd() * 0.35) * RACE_K, y: land.ground(x, z) })
  }
  return { ...none, stand, spec, buoys, palms }
}
const cache = new Map<Track, ReturnType<typeof sceneryOf>>()
const sceneryFor = (t: Track, theme: TrackDef['theme']) => cache.get(t) ?? cache.set(t, sceneryOf(t, theme)).get(t)!

/** 開車時陰影範圍放在車子前方 */
const shadowFocus = (): [number, number] => [race.kart.x + Math.sin(race.kart.yaw) * 22, race.kart.z + Math.cos(race.kart.yaw) * 22]

/** 靠近海邊聽得到浪聲 */
function Waves({ dist }: { dist: (x: number, z: number) => number }) {
  useFrame(() => {
    ambient.fountain = Math.max(2.2, 2.2 - dist(race.kart.x, race.kart.z))
  })
  return null
}

export function CircuitScene() {
  const track = useRace((s) => s.track)
  const tier = useQuality().tier
  const { stand, spec, buoys, palms, town, forest } = useMemo(() => sceneryFor(TRACK, trackDef(TRACK_ID).theme), [track]) // eslint-disable-line react-hooks/exhaustive-deps
  const shown = tier === 'low' ? palms.filter((_, i) => i % 2 === 0) : palms
  useEffect(() => {
    ambient.outdoor = true
    useUi.setState({ nearby: null })
    return () => {
      ambient.outdoor = false
      ambient.fountain = 99
      engine(null)
      // 正常離開（下車、衝線）都已經收好；只有被別的方式切走時才在這裡結束比賽。
      // 還在 circuit 就不是真的離開（開發模式的 StrictMode 會先卸載再掛載一次）
      if (useUi.getState().scene !== 'circuit' && useRace.getState().driving) resetRace()
    }
  }, [])
  return (
    <>
      <SceneLighting shadowSize={OUT_SHADOW} far focus={shadowFocus} />
      <WeatherFx />
      <Shore spec={spec} />
      <BuoyRing pts={buoys} />
      <Waves dist={spec.dist} />
      <TrackMesh verge={forest ? '#b9dc92' : '#f6e7c6'} />
      {forest && <Forest f={forest} tier={tier} />}
      <Merged key={track + tier} cell={32}>
        <GrandStand stand={stand} />
        {shown.map((p, i) => <Palm key={i} x={p.x} z={p.z} s={p.s} y={p.y} />)}
        {town && <HarborProps h={town} low={tier === 'low'} />}
      </Merged>
      <group position={stand.position} rotation-y={stand.yaw}><Crowd /></group>
      <KartDriver />
    </>
  )
}
