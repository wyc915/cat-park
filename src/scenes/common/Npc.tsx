import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { CatModel, type CatMotion } from '../../cat/CatModel'
import type { NpcDef } from '../../data/npcs'
import { NameTag } from './Props'

interface Props {
  def: NpcDef
  pos: { x: number; z: number } // 會被改寫（巡邏時）
  yaw?: number
  waypoints?: [number, number][]
  facePlayer?: boolean
  y?: number // 站的高度（例如櫃台後的踏台）
}

/** 居民貓：可站定或沿路點散步 */
export function Npc({ def, pos, yaw = 0, waypoints, y = 0 }: Props) {
  const g = useRef<THREE.Group>(null)
  const motion = useRef<CatMotion>({ speed: 0 })
  const wp = useRef(0)
  const wait = useRef(1 + Math.random() * 2)
  const curYaw = useRef(yaw)

  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, 0.05)
    let speed = 0
    if (waypoints && waypoints.length) {
      if (wait.current > 0) wait.current -= dt
      else {
        const [tx, tz] = waypoints[wp.current]
        const dx = tx - pos.x
        const dz = tz - pos.z
        const d = Math.hypot(dx, dz)
        if (d < 0.1) {
          wp.current = (wp.current + 1) % waypoints.length
          wait.current = 1.5 + Math.random() * 3
        } else {
          const v = Math.min(1.4 * dt, d)
          pos.x += (dx / d) * v
          pos.z += (dz / d) * v
          speed = 0.5
          const ty = Math.atan2(dx, dz)
          let diff = ty - curYaw.current
          diff = Math.atan2(Math.sin(diff), Math.cos(diff))
          curYaw.current += diff * Math.min(1, dt * 8)
        }
      }
    }
    motion.current.speed += (speed - motion.current.speed) * Math.min(1, dt * 8)
    if (g.current) {
      g.current.position.set(pos.x, y, pos.z)
      g.current.rotation.y = curYaw.current
    }
  })

  return (
    <group ref={g} position={[pos.x, 0, pos.z]}>
      <CatModel look={def.look} motion={motion} />
      <NameTag text={def.name} y={1.35} />
      <mesh rotation-x={-Math.PI / 2} position-y={0.01}>
        <circleGeometry args={[0.38, 20]} />
        <meshBasicMaterial color="#000" transparent opacity={0.15} depthWrite={false} />
      </mesh>
    </group>
  )
}
