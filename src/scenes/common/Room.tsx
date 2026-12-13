import type { ThreeEvent } from '@react-three/fiber'
import { RoundedBox } from '@react-three/drei'
import { input } from '../../systems/input'
import { tm } from './Props'
import { glowMats } from './SceneLighting'
import type { Bounds } from './types'

interface Props {
  w: number
  d: number
  wall: string
  floor: string
  trim?: string
  windows?: number[] // 後牆窗戶的 x 位置
  onFloorDown?: (e: ThreeEvent<PointerEvent>) => void
}

export const WALL_H = 3

export function roomBounds(w: number, d: number): Bounds {
  return { minX: -w / 2, maxX: w / 2, minZ: -d / 2, maxZ: d / 2 }
}

/** 室內房間：地板 + 後牆 + 兩側牆（前方開放給攝影機） */
export function Room({ w, d, wall, floor, trim = '#a77b5a', windows = [], onFloorDown }: Props) {
  const down = (e: ThreeEvent<PointerEvent>) => {
    if (onFloorDown) return onFloorDown(e)
    if (e.button !== 0) return
    input.target = { x: e.point.x, z: e.point.z }
  }
  return (
    <group>
      {/* 外圍暗色地面 */}
      <mesh rotation-x={-Math.PI / 2} position-y={-0.02} material={tm('#3a2e28')}>
        <planeGeometry args={[60, 60]} />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} receiveShadow onPointerDown={down} onPointerMove={onFloorDown ? down : undefined} material={tm(floor)}>
        <planeGeometry args={[w, d]} />
      </mesh>
      {/* 後牆 */}
      <mesh position={[0, WALL_H / 2, -d / 2 - 0.1]} receiveShadow material={tm(wall)}>
        <boxGeometry args={[w + 0.4, WALL_H, 0.2]} />
      </mesh>
      {/* 側牆 */}
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * (w / 2 + 0.1), WALL_H / 2, 0]} receiveShadow material={tm(wall)}>
          <boxGeometry args={[0.2, WALL_H, d + 0.2]} />
        </mesh>
      ))}
      {/* 踢腳板 */}
      <mesh position={[0, 0.1, -d / 2 + 0.01]} material={tm(trim)}>
        <boxGeometry args={[w, 0.2, 0.04]} />
      </mesh>
      {windows.map((x) => (
        <group key={x} position={[x, 1.75, -d / 2 + 0.02]}>
          <RoundedBox args={[1.5, 1.2, 0.1]} radius={0.05} material={tm(trim)} />
          <mesh position-z={0.06} material={glowMats.sky}>
            <planeGeometry args={[1.3, 1.0]} />
          </mesh>
          <mesh position-z={0.065} material={tm(trim)}>
            <planeGeometry args={[0.06, 1.0]} />
          </mesh>
        </group>
      ))}
      {/* 出口地墊 */}
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.01, d / 2 - 0.35]} material={tm('#c46a5a')}>
        <planeGeometry args={[1.4, 0.6]} />
      </mesh>
    </group>
  )
}

export function exitTrigger(d: number, onEnter: () => void) {
  return { id: 'exit', x: 0, z: d / 2 - 0.3, w: 1.4, d: 0.6, onEnter }
}
