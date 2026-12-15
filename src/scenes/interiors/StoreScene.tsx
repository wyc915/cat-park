import { useMemo } from 'react'
import { RoundedBox } from '@react-three/drei'
import { useUi } from '../../store/ui'
import { Sign, tm } from '../common/Props'
import { glowMats } from '../common/SceneLighting'
import type { Collider, Interactable } from '../common/types'
import { Counter, Shelf } from './Furnishings'
import { Interior } from './Interior'

const SNACKS = ['#f2b84b', '#e86b5a', '#6bb2e8', '#8fd06b', '#f7f0e0', '#c98df0']
const COLLIDERS: Collider[] = [
  { kind: 'box', x: -3.7, z: 0.2, w: 0.7, d: 2.5 },
  { kind: 'box', x: -1.1, z: 0.2, w: 0.7, d: 2.5 },
  { kind: 'box', x: 0, z: -3.6, w: 7, d: 0.9 },
  { kind: 'box', x: 3.2, z: 0.6, w: 2.4, d: 0.9 },
  { kind: 'box', x: 3.2, z: -0.5, w: 2.8, d: 1.2 },
  { kind: 'box', x: 4.3, z: -2.2, w: 0.9, d: 0.9 },
]

export function StoreScene() {
  const interactables = useMemo<Interactable[]>(
    () => [
      { id: 'shelf-a', label: '逛逛貨架', pos: { x: -2.4, z: 0.2 }, r: 1.4, action: () => useUi.getState().setModal({ kind: 'shop', shopId: 'store' }) },
      { id: 'fridge', label: '看看冷藏櫃', pos: { x: -1, z: -2.6 }, r: 1.2, action: () => useUi.getState().setModal({ kind: 'shop', shopId: 'store' }) },
      { id: 'gacha', label: '轉扭蛋（🐟100）', pos: { x: 3.6, z: -2.2 }, r: 1.0, action: () => useUi.getState().setModal({ kind: 'gacha' }) },
    ],
    [],
  )
  return (
    <Interior scene="store" buildingId="store" wall="#f4f7f8" floor="#dfe3e0" trim="#3f9a6a" colliders={COLLIDERS} interactables={interactables}>
      <group position={[0, 0, -3.6]}>
        <RoundedBox args={[7, 2.2, 0.8]} radius={0.06} position-y={1.1} castShadow material={tm('#d9e2e8')} />
        {[-2.6, -1.3, 0, 1.3, 2.6].map((fx) => (
          <group key={fx} position={[fx, 1.1, 0.41]}>
            <mesh material={glowMats.fountain}>
              <planeGeometry args={[1.15, 1.9]} />
            </mesh>
            {[0.5, 0, -0.5].map((fy, r) =>
              [-0.35, 0, 0.35].map((bx, i) => (
                <mesh key={`${fy}-${bx}`} position={[bx, fy, -0.15]} material={tm(SNACKS[(r + i + Math.round(fx) + SNACKS.length) % SNACKS.length])}>
                  <cylinderGeometry args={[0.08, 0.08, 0.3, 8]} />
                </mesh>
              )),
            )}
          </group>
        ))}
      </group>
      <Sign text="喵喵便利商店" bg="#3f9a6a" fg="#ffffff" position={[0, 2.6, -3.88]} width={2.6} />
      <Shelf x={-3.7} z={0.2} colors={SNACKS} rot={Math.PI / 2} />
      <Shelf x={-1.1} z={0.2} colors={[...SNACKS].reverse()} rot={-Math.PI / 2} />
      <Counter x={3.2} z={0.6} w={2.3} color="#3f9a6a" top="#f4f7f8" />
      <RoundedBox args={[0.5, 0.35, 0.4]} radius={0.04} position={[3.9, 1.2, 0.6]} castShadow material={tm('#e8e2d6')} />
      <mesh position={[3.9, 1.22, 0.81]} material={tm('#2e2a2b')}>
        <planeGeometry args={[0.36, 0.22]} />
      </mesh>
      <RoundedBox args={[0.35, 0.3, 0.3]} radius={0.04} position={[2.6, 1.17, 0.6]} material={tm('#5a6470')} />
      <RoundedBox args={[1.2, 0.5, 0.9]} radius={0.05} position={[3.2, 0.25, -0.4]} material={tm('#2f7a52')} />
      <group position={[4.3, 0, -2.2]}>
        <RoundedBox args={[0.7, 0.8, 0.7]} radius={0.06} position-y={0.4} castShadow material={tm('#e86b5a')} />
        <mesh position-y={1.1} material={glowMats.fountain}>
          <sphereGeometry args={[0.38, 16, 12]} />
        </mesh>
        {['#f2b84b', '#6bb2e8', '#f07ca0', '#8fd06b'].map((c, i) => (
          <mesh key={c} position={[Math.sin(i * 1.7) * 0.15, 1.0 + (i % 2) * 0.12, Math.cos(i * 1.7) * 0.15]} material={tm(c)}>
            <sphereGeometry args={[0.09, 10, 8]} />
          </mesh>
        ))}
      </group>
    </Interior>
  )
}
