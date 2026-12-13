import { useEffect, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { CatModel, type CatMotion } from '../../cat/CatModel'
import { useGame } from '../../store/game'
import { useUi, dynamicInteractables } from '../../store/ui'

/** 玩家目前位置（給居民轉頭、蝴蝶逃跑等使用） */
export const playerPos = { x: 0, z: 0 }
import { input, moveVector } from '../../systems/input'
import { resolveCollisions, type Bounds, type Collider, type Interactable, type Trigger } from './types'

interface Props {
  colliders: Collider[]
  bounds: Bounds
  interactables: Interactable[]
  triggers?: Trigger[]
  camOffset?: [number, number, number]
  camClamp?: Bounds // 攝影機跟隨範圍
  frozen?: boolean
}

const SPEED = 3.4

export function Player({ colliders, bounds, interactables, triggers = [], camOffset = [0, 12, 12.5], camClamp, frozen }: Props) {
  const look = useGame((s) => s.profile?.look)
  const wear = useGame((s) => s.profile?.wear)
  const idle = useRef(0)
  const spawn = useUi((s) => s.spawn)
  const group = useRef<THREE.Group>(null)
  const motion = useRef<CatMotion>({ speed: 0 })
  const pos = useRef({ x: spawn[0], z: spawn[1] })
  const yaw = useRef(spawn[2])
  const insideTriggers = useRef(new Set<string>())
  const { camera, size } = useThree()
  const camTarget = useRef(new THREE.Vector3())

  // 進場：放在出生點，並把出生點上的觸發區標記為「已在裡面」，避免一進來就又被送走
  useEffect(() => {
    pos.current = { x: spawn[0], z: spawn[1] }
    yaw.current = spawn[2]
    input.target = null
    insideTriggers.current = new Set(triggers.filter((t) => inRect(pos.current, t)).map((t) => t.id))
    snapCamera()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [spawn])

  function camPos(out: THREE.Vector3) {
    const portrait = size.width < size.height
    const k = portrait ? 1.45 : 1
    let cx = pos.current.x
    let cz = pos.current.z
    if (camClamp) {
      cx = Math.max(camClamp.minX, Math.min(camClamp.maxX, cx))
      cz = Math.max(camClamp.minZ, Math.min(camClamp.maxZ, cz))
    }
    camTarget.current.set(cx, 0.5, cz)
    return out.set(cx + camOffset[0], 0.5 + camOffset[1] * k, cz + camOffset[2] * k)
  }
  function snapCamera() {
    camPos(camera.position)
    camera.lookAt(camTarget.current)
  }

  const desired = useRef(new THREE.Vector3())
  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, 0.05)
    const ui = useUi.getState()
    const blocked = frozen || ui.modal !== null || ui.fading || ui.decor
    let mx = 0
    let mz = 0
    let mag = 0
    if (!blocked) {
      const mv = moveVector()
      if (mv.len > 0.05) {
        mx = mv.x
        mz = mv.z
        mag = mv.len
        input.target = null
      } else if (input.target) {
        const dx = input.target.x - pos.current.x
        const dz = input.target.z - pos.current.z
        const dist = Math.hypot(dx, dz)
        if (dist < 0.12) input.target = null
        else {
          mx = dx / dist
          mz = dz / dist
          mag = Math.min(1, dist * 2)
        }
      }
    } else {
      input.target = null
    }

    if (mag > 0) {
      const prev = { ...pos.current }
      pos.current.x += mx * SPEED * mag * dt
      pos.current.z += mz * SPEED * mag * dt
      resolveCollisions(pos.current, colliders, bounds)
      // 被卡住時取消點擊目標
      if (input.target && Math.hypot(pos.current.x - prev.x, pos.current.z - prev.z) < SPEED * mag * dt * 0.15) input.target = null
      const targetYaw = Math.atan2(mx, mz)
      let diff = targetYaw - yaw.current
      diff = Math.atan2(Math.sin(diff), Math.cos(diff))
      yaw.current += diff * Math.min(1, dt * 12)
    }
    motion.current.speed += (mag - motion.current.speed) * Math.min(1, dt * 10)
    // 閒置太久會坐下，再久一點就趴著睡
    idle.current = mag > 0 || blocked ? 0 : idle.current + dt
    motion.current.pose = idle.current > 25 ? 'sleep' : idle.current > 5 ? 'sit' : 'stand'

    const g = group.current
    if (g) {
      g.position.set(pos.current.x, 0, pos.current.z)
      g.rotation.y = yaw.current
    }

    // 觸發區（門口）
    if (!blocked) {
      for (const t of triggers) {
        const inside = inRect(pos.current, t)
        if (inside && !insideTriggers.current.has(t.id)) {
          insideTriggers.current.add(t.id)
          t.onEnter()
        } else if (!inside) insideTriggers.current.delete(t.id)
      }
    }

    // 最近的可互動物件
    let best: Interactable | null = null
    let bestD = Infinity
    const check = (it: Interactable) => {
      const d = Math.hypot(it.pos.x - pos.current.x, it.pos.z - pos.current.z)
      if (d < it.r && d < bestD) {
        best = it
        bestD = d
      }
    }
    interactables.forEach(check)
    dynamicInteractables.forEach(check)
    playerPos.x = pos.current.x
    playerPos.z = pos.current.z
    const b = best as Interactable | null
    ui.setNearby(b && !ui.decor ? { id: b.id, label: b.label } : null)

    // 攝影機跟隨
    camPos(desired.current)
    camera.position.lerp(desired.current, Math.min(1, dt * 5))
    // 攝影機角度固定：看向「目前相機位置 - 偏移」，就不會因 lerp 而晃動
    const k = size.width < size.height ? 1.45 : 1
    camera.lookAt(camera.position.x - camOffset[0], camera.position.y - camOffset[1] * k, camera.position.z - camOffset[2] * k)
  })

  if (!look) return null
  return (
    <group ref={group}>
      <CatModel look={look} wear={wear} motion={motion} />
      <mesh rotation-x={-Math.PI / 2} position-y={0.01}>
        <circleGeometry args={[0.38, 20]} />
        <meshBasicMaterial color="#000" transparent opacity={0.15} depthWrite={false} />
      </mesh>
    </group>
  )
}

function inRect(p: { x: number; z: number }, t: { x: number; z: number; w: number; d: number }) {
  return Math.abs(p.x - t.x) <= t.w / 2 && Math.abs(p.z - t.z) <= t.d / 2
}
