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
import { Counter, Shelf } from './Furnishings'

const W = 10
const D = 8
const SNACKS = ['#f2b84b', '#e86b5a', '#6bb2e8', '#8fd06b', '#f7f0e0', '#c98df0']

export function StoreScene() {
  const goTo = useUi((s) => s.goTo)
  const afeiPos = useRef({ x: 3.2, z: -0.4 })

  const colliders = useMemo<Collider[]>(
    () => [
      { kind: 'box', x: -3.7, z: 0.2, w: 0.7, d: 2.5 },
      { kind: 'box', x: -1.1, z: 0.2, w: 0.7, d: 2.5 },
      { kind: 'box', x: 0, z: -3.6, w: 7, d: 0.9 }, // 冷藏櫃
      { kind: 'box', x: 3.2, z: 0.6, w: 2.4, d: 0.9 }, // 櫃台
      { kind: 'box', x: 3.2, z: -0.5, w: 2.8, d: 1.2 }, // 櫃台後
      { kind: 'box', x: 4.3, z: -2.2, w: 0.9, d: 0.9 }, // 扭蛋機
    ],
    [],
  )
  const triggers = useMemo(() => [exitTrigger(D, () => goTo('world', doorSpawn('store')))], [goTo])
  const interactables = useMemo<Interactable[]>(
    () => [
      { id: 'afei', label: `和${NPCS.afei.name}說話`, pos: { x: 3.2, z: 1.5 }, r: 1.2, action: () => openNpcDialog('afei') },
      { id: 'shelf-a', label: '逛逛貨架', pos: { x: -2.4, z: 0.2 }, r: 1.4, action: () => useUi.getState().setModal({ kind: 'shop', shopId: 'store' }) },
      { id: 'fridge', label: '看看冷藏櫃', pos: { x: -1, z: -2.6 }, r: 1.2, action: () => useUi.getState().setModal({ kind: 'shop', shopId: 'store' }) },
      {
        id: 'gacha', label: '轉扭蛋', pos: { x: 3.6, z: -2.2 }, r: 1.0,
        action: () => useUi.getState().setModal({ kind: 'message', title: '扭蛋機', text: '「貓咪小家具扭蛋」準備中，下個版本開放！' }),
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
      <Room w={W} d={D} wall="#f4f7f8" floor="#dfe3e0" trim="#3f9a6a" windows={[]} />
      {/* 冷藏櫃 */}
      <group position={[0, 0, -3.6]}>
        <RoundedBox args={[7, 2.2, 0.8]} radius={0.06} position-y={1.1} castShadow material={tm('#d9e2e8')} />
        {[-2.6, -1.3, 0, 1.3, 2.6].map((fx) => (
          <group key={fx} position={[fx, 1.1, 0.41]}>
            <mesh material={glowMats.fountain}>
              <planeGeometry args={[1.15, 1.9]} />
            </mesh>
            {[0.5, 0, -0.5].map((fy, r) =>
              [-0.35, 0, 0.35].map((bx, i) => (
                <mesh key={`${fy}-${bx}`} position={[bx, fy, -0.15]} material={tm(SNACKS[(r + i + Math.round(fx)) % SNACKS.length])}>
                  <cylinderGeometry args={[0.08, 0.08, 0.3, 8]} />
                </mesh>
              )),
            )}
          </group>
        ))}
      </group>
      <Sign text="喵喵便利商店" bg="#3f9a6a" fg="#ffffff" position={[0, 2.6, -3.88]} width={2.6} />
      {/* 貨架 */}
      <Shelf x={-3.7} z={0.2} colors={SNACKS} rot={Math.PI / 2} />
      <Shelf x={-1.1} z={0.2} colors={[...SNACKS].reverse()} rot={-Math.PI / 2} />
      {/* 櫃台 */}
      <Counter x={3.2} z={0.6} w={2.3} color="#3f9a6a" top="#f4f7f8" />
      <RoundedBox args={[0.5, 0.35, 0.4]} radius={0.04} position={[3.9, 1.2, 0.6]} castShadow material={tm('#e8e2d6')} />
      <mesh position={[3.9, 1.22, 0.81]} material={tm('#2e2a2b')}>
        <planeGeometry args={[0.36, 0.22]} />
      </mesh>
      <RoundedBox args={[0.35, 0.3, 0.3]} radius={0.04} position={[2.6, 1.17, 0.6]} material={tm('#5a6470')} />
      {/* 扭蛋機 */}
      <group position={[4.3, 0, -2.2]}>
        <RoundedBox args={[0.7, 0.8, 0.7]} radius={0.06} position-y={0.4} castShadow material={tm('#e86b5a')} />
        <mesh position-y={1.1} material={glowMats.fountain}>
          <sphereGeometry args={[0.38, 16, 12]} />
        </mesh>
      </group>

      <RoundedBox args={[1.2, 0.5, 0.9]} radius={0.05} position={[3.2, 0.25, -0.4]} material={tm('#2f7a52')} />
      <Npc def={NPCS.afei} pos={afeiPos.current} y={0.5} />
      <Player colliders={colliders} bounds={roomBounds(W, D)} interactables={interactables} triggers={triggers} camOffset={[0, 9, 9]} camClamp={{ minX: -1.5, maxX: 1.5, minZ: -0.5, maxZ: 1.2 }} />
    </>
  )
}
