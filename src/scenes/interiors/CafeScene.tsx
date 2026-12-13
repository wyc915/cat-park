import { useEffect, useMemo, useRef } from 'react'
import { RoundedBox } from '@react-three/drei'
import { doorSpawn } from '../../data/buildings'
import { NPCS } from '../../data/npcs'
import { useUi, interactActions } from '../../store/ui'
import { openNpcDialog } from '../../systems/npc'
import { Npc } from '../common/Npc'
import { Player } from '../common/Player'
import { Sign, tm } from '../common/Props'
import { Room, exitTrigger, roomBounds } from '../common/Room'
import { SceneLighting, glowMats } from '../common/SceneLighting'
import type { Collider, Interactable } from '../common/types'
import { Counter, Mug, Pot, RoundTable, Stool } from './Furnishings'

const W = 10
const D = 8

export function CafeScene() {
  const goTo = useUi((s) => s.goTo)
  const cocoPos = useRef({ x: -1.5, z: -3.2 })

  const colliders = useMemo<Collider[]>(
    () => [
      { kind: 'box', x: -1.5, z: -2.1, w: 5.1, d: 1.0 },
      { kind: 'box', x: -1.5, z: -3.4, w: 5.5, d: 1.2 }, // 吧台後方
      { kind: 'circle', x: 2.6, z: 0.2, r: 0.6 },
      { kind: 'circle', x: 2.6, z: 2.4, r: 0.6 },
      { kind: 'circle', x: -3, z: 1.4, r: 0.6 },
      { kind: 'circle', x: 4.4, z: -3.4, r: 0.4 },
      { kind: 'circle', x: -4.4, z: 3.4, r: 0.4 },
    ],
    [],
  )
  const triggers = useMemo(() => [exitTrigger(D, () => goTo('world', doorSpawn('cafe')))], [goTo])
  const interactables = useMemo<Interactable[]>(
    () => [
      { id: 'coco', label: `和${NPCS.coco.name}說話`, pos: { x: -1.5, z: -1.2 }, r: 1.4, action: () => openNpcDialog('coco') },
      {
        id: 'cafe-seat', label: '坐下來發呆', pos: { x: 2.6, z: 1.3 }, r: 1.0,
        action: () => useUi.getState().setModal({ kind: 'message', title: '窗邊座位', text: '咖啡香和輕輕的音樂……你瞇起眼睛，尾巴慢慢地晃。' }),
      },
    ],
    [],
  )
  useEffect(() => {
    for (const it of interactables) interactActions.set(it.id, it.action)
    return () => interactables.forEach((it) => interactActions.delete(it.id))
  }, [interactables])

  return (
    <>
      <SceneLighting indoor />
      <Room w={W} d={D} wall="#f3dfc4" floor="#b98a62" trim="#7a5240" windows={[2.6, 4.2]} />
      {/* 吧台區 */}
      <Counter x={-1.5} z={-2.1} w={5} />
      <RoundedBox args={[0.6, 0.55, 0.45]} radius={0.06} position={[-3.4, 1.3, -2.15]} castShadow material={tm('#c9cfd6')} />
      <mesh position={[-3.4, 1.12, -1.92]} material={tm('#3a3a3a')}>
        <boxGeometry args={[0.18, 0.06, 0.06]} />
      </mesh>
      <Mug x={-2.6} y={1.02} z={-2.0} />
      <Mug x={-2.35} y={1.02} z={-2.15} color="#f4c7a0" />
      {/* 蛋糕櫃 */}
      <group position={[0.2, 1.02, -2.1]}>
        <mesh position-y={0.25} material={glowMats.fountain}>
          <boxGeometry args={[1.2, 0.5, 0.6]} />
        </mesh>
        {[-0.35, 0, 0.35].map((cx, i) => (
          <mesh key={cx} position={[cx, 0.12, 0]} material={tm(['#f7d6e0', '#f3e1b0', '#8a5a3c'][i])}>
            <cylinderGeometry args={[0.13, 0.13, 0.16, 12]} />
          </mesh>
        ))}
      </group>
      {/* 後牆架子 + 菜單板 */}
      <RoundedBox args={[4.5, 0.1, 0.4]} radius={0.02} position={[-1.5, 1.9, -3.8]} material={tm('#8a5a44')} />
      {[-3.2, -2.6, -2, -1.4, -0.8, -0.2].map((sx, i) => (
        <mesh key={sx} position={[sx, 2.08, -3.8]} material={tm(['#c98d5a', '#f1e2c8', '#7a4c36'][i % 3])}>
          <cylinderGeometry args={[0.12, 0.12, 0.28, 10]} />
        </mesh>
      ))}
      <Sign text="拿鐵・卡布・摩卡" bg="#3d4a3f" fg="#fff6e0" position={[-1.5, 2.45, -3.88]} width={2.6} />
      {/* 座位 */}
      <RoundTable x={2.6} z={0.2} />
      <Stool x={1.8} z={0.2} />
      <Stool x={3.4} z={0.2} />
      <RoundTable x={2.6} z={2.4} />
      <Stool x={1.8} z={2.4} />
      <Stool x={3.4} z={2.4} />
      <RoundTable x={-3} z={1.4} color="#e8c89a" />
      <Stool x={-3.8} z={1.4} color="#8fc0a0" />
      <Stool x={-2.2} z={1.4} color="#8fc0a0" />
      <Mug x={2.5} y={0.78} z={0.1} />
      <Pot x={4.4} z={-3.4} />
      <Pot x={-4.4} z={3.4} s={0.9} />

      {/* 吧台後的踏台，讓老闆探出頭來 */}
      <RoundedBox args={[1.2, 0.5, 0.9]} radius={0.05} position={[-1.5, 0.25, -3.2]} material={tm('#8a5a44')} />
      <Npc def={NPCS.coco} pos={cocoPos.current} y={0.5} />
      <Player colliders={colliders} bounds={roomBounds(W, D)} interactables={interactables} triggers={triggers} camOffset={[0, 9, 9]} camClamp={{ minX: -1.5, maxX: 1.5, minZ: -0.5, maxZ: 1.2 }} />
    </>
  )
}
