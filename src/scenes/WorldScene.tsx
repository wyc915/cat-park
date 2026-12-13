import { useEffect, useMemo, useRef } from 'react'
import type { ThreeEvent } from '@react-three/fiber'
import { BUILDINGS, isOpen } from '../data/buildings'
import { NPCS } from '../data/npcs'
import { useUi, interactActions } from '../store/ui'
import { input } from '../systems/input'
import { openNpcDialog } from '../systems/npc'
import { formatHour } from '../systems/time'
import { Building } from './common/Building'
import { Npc } from './common/Npc'
import { Player } from './common/Player'
import { SceneLighting } from './common/SceneLighting'
import { Bench, Bush, Fence, Flowers, Fountain, LampPost, Tree, tm } from './common/Props'
import type { Bounds, Collider, Interactable, Trigger } from './common/types'

const HALF = 19
const BOUNDS: Bounds = { minX: -HALF, maxX: HALF, minZ: -HALF + 4, maxZ: HALF }

const TREES: [number, number, number][] = [
  [-16, -14, 1.2], [-12, -15, 1], [-2, -15, 1.1], [2.5, -14.5, 0.9], [12, -15, 1.2], [16, -13, 1],
  [-17, -6, 1], [-16, 1, 1.1], [-17, 12, 1.2], [-13, 16, 1], [-4, 17, 1.1], [3, 16.5, 1], [10, 17, 1.2], [16, 15, 1],
  [17, 6, 1.1], [17, -2, 1], [14, 10, 0.9], [-3, -9.5, 0.8], [3, -9.5, 0.8],
]
const BUSHES: [number, number][] = [[-4, -4.5], [4, -4.5], [-10.5, -4], [10.5, -4], [-5, 8], [12, 2], [-12, 1.5]]
const LAMPS: [number, number][] = [[-3, 3], [3, 3], [-3, -3], [3, -3], [-7, -2.5], [7, -2.5], [-11, 9.6], [9, 9]]
const BENCHES: [number, number, number][] = [[0, 4.2, Math.PI], [-4.6, 0, Math.PI / 2], [4.6, 0, -Math.PI / 2]]

export function WorldScene() {
  const goTo = useUi((s) => s.goTo)
  const xiaoxuePos = useRef({ x: 3, z: 6 })

  const colliders = useMemo<Collider[]>(() => {
    const c: Collider[] = []
    for (const b of BUILDINGS) c.push({ kind: 'box', x: b.x, z: b.z, w: b.style.w + 0.3, d: b.style.d + 0.3 })
    for (const [x, z, s] of TREES) c.push({ kind: 'circle', x, z, r: 0.45 * s })
    for (const [x, z] of BUSHES) c.push({ kind: 'circle', x, z, r: 0.45 })
    for (const [x, z] of LAMPS) c.push({ kind: 'circle', x, z, r: 0.12 })
    for (const [x, z, r] of BENCHES) c.push({ kind: 'box', x, z, w: Math.abs(Math.cos(r)) * 1.4 + Math.abs(Math.sin(r)) * 0.5, d: Math.abs(Math.sin(r)) * 1.4 + Math.abs(Math.cos(r)) * 0.5 })
    c.push({ kind: 'circle', x: 0, z: 0, r: 1.6 })
    c.push({ kind: 'circle', x: 14, z: 3, r: 1.9 }) // 池塘
    return c
  }, [])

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
          goTo(b.scene, interiorSpawn)
        },
      })),
    [goTo],
  )

  const interactables = useMemo<Interactable[]>(
    () => [
      { id: 'npc-xiaoxue', label: `和${NPCS.xiaoxue.name}說話`, pos: xiaoxuePos.current, r: 1.3, action: () => openNpcDialog('xiaoxue') },
      { id: 'fountain', label: '看看噴水池', pos: { x: 0, z: 1.9 }, r: 1.2, action: () => useUi.getState().setModal({ kind: 'message', title: '噴水池', text: '水面閃閃發亮。聽說晚上會發出淡淡的藍光。' }) },
      { id: 'pond', label: '看看池塘', pos: { x: 14, z: 5.2 }, r: 1.4, action: () => useUi.getState().setModal({ kind: 'message', title: '小池塘', text: '有小魚在游……釣竿還沒賣，下次再來釣吧！（之後的版本開放）' }) },
    ],
    [],
  )
  useEffect(() => {
    for (const it of interactables) interactActions.set(it.id, it.action)
    return () => interactables.forEach((it) => interactActions.delete(it.id))
  }, [interactables])

  const onGround = (e: ThreeEvent<PointerEvent>) => {
    if (e.button !== 0) return
    input.target = { x: e.point.x, z: e.point.z }
  }

  return (
    <>
      <SceneLighting />
      {/* 地面 */}
      <mesh rotation-x={-Math.PI / 2} receiveShadow onPointerDown={onGround} material={tm('#a6d482')}>
        <planeGeometry args={[80, 80]} />
      </mesh>
      {/* 廣場與步道 */}
      <mesh rotation-x={-Math.PI / 2} position-y={0.015} receiveShadow material={tm('#ecdcb4')}>
        <circleGeometry args={[4.2, 40]} />
      </mesh>
      {[
        [0, -4.6, 1.8, 6],
        [-3.5, -5.6, 7, 1.6],
        [3.5, -5.6, 7, 1.6],
        [0, 6, 1.8, 6],
        [-4, 8.8, 8, 1.6],
      ].map(([x, z, w, d], i) => (
        <mesh key={i} rotation-x={-Math.PI / 2} position={[x, 0.012, z]} receiveShadow material={tm('#ecdcb4')}>
          <planeGeometry args={[w, d]} />
        </mesh>
      ))}
      {/* 池塘 */}
      <mesh rotation-x={-Math.PI / 2} position={[14, 0.02, 3]} scale={[1.3, 1, 1]}>
        <circleGeometry args={[1.6, 28]} />
        <meshToonMaterial color="#7cc4e4" />
      </mesh>

      {BUILDINGS.map((b) => (
        <Building key={b.id} x={b.x} z={b.z} s={b.style} />
      ))}
      <Fountain x={0} z={0} />
      {TREES.map(([x, z, s], i) => (
        <Tree key={i} x={x} z={z} s={s} color={i % 3 === 0 ? '#6fb86a' : i % 3 === 1 ? '#86c46f' : '#9acb6a'} />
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
      <Flowers x={-2.5} z={2.5} seed={1} />
      <Flowers x={2.5} z={-2.2} seed={2} />
      <Flowers x={-11} z={-3.6} seed={3} n={8} />
      <Flowers x={11} z={-3.6} seed={4} n={8} />
      <Flowers x={-6} z={9.6} seed={5} n={8} />
      <Flowers x={12.2} z={5.4} seed={6} />
      <Fence from={[-HALF, -HALF + 4]} to={[HALF, -HALF + 4]} />
      <Fence from={[-HALF, -HALF + 4]} to={[-HALF, HALF]} />
      <Fence from={[HALF, -HALF + 4]} to={[HALF, HALF]} />
      <Fence from={[-HALF, HALF]} to={[HALF, HALF]} />

      <Npc def={NPCS.xiaoxue} pos={xiaoxuePos.current} waypoints={[[3, 6], [5, 2], [2, -3], [-4, -2.5], [-5, 4], [10, 6], [12, 0]]} />
      <Player colliders={colliders} bounds={BOUNDS} interactables={interactables} triggers={triggers} />
    </>
  )
}

/** 進入室內時的出生點：門口內側，面向房間裡面 */
const interiorSpawn: [number, number, number] = [0, 2.6, Math.PI]
