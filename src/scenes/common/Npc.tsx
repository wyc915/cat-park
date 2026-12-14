import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { CatModel, type CatMotion, type Pose } from '../../cat/CatModel'
import { activeEntry, NPCS, type NpcDef, type SceneKey, type ScheduleEntry } from '../../data/npcs'
import { registerInteractables, useUi } from '../../store/ui'
import { openNpcDialog } from '../../systems/npc'
import { NameTag } from './Props'
import { OUT_CAT } from './outdoor'
import { Emote } from './Emote'
import { talking } from '../../systems/playerAction'
import { playerPos } from './Player'
import type { Interactable } from './types'

interface Props {
  def: NpcDef
  pos: { x: number; z: number } // 會被改寫（巡邏時）
  yaw?: number
  waypoints?: [number, number][]
  y?: number // 站的高度（例如櫃台後的踏台）
  pose?: Pose
}

/** 居民貓：可站定或沿路點散步；玩家靠近時會轉頭看你 */
export function Npc({ def, pos, yaw = 0, waypoints, y = 0, pose = 'stand' }: Props) {
  const outdoor = useUi((s) => s.scene === 'world')
  const g = useRef<THREE.Group>(null)
  const motion = useRef<CatMotion>({ speed: 0, pose })
  const wp = useRef(0)
  const wait = useRef(1 + Math.random() * 2)
  const curYaw = useRef(yaw)

  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, 0.05)
    let speed = 0
    const dx0 = playerPos.x - pos.x
    const dz0 = playerPos.z - pos.z
    const near = Math.hypot(dx0, dz0) < 2.2 && pose === 'stand'
    let targetYaw: number | null = null
    if (near) targetYaw = Math.atan2(dx0, dz0)
    else if (waypoints && waypoints.length) {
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
          targetYaw = Math.atan2(dx, dz)
        }
      }
    } else targetYaw = yaw
    if (targetYaw !== null) {
      let diff = targetYaw - curYaw.current
      diff = Math.atan2(Math.sin(diff), Math.cos(diff))
      curYaw.current += diff * Math.min(1, dt * 6)
    }
    motion.current.speed += (speed - motion.current.speed) * Math.min(1, dt * 8)
    motion.current.pose = pose
    motion.current.talk = talking.id === def.id && performance.now() < talking.until
    if (g.current) {
      g.current.position.set(pos.x, y, pos.z)
      g.current.rotation.y = curYaw.current
    }
  })

  return (
    <group ref={g} position={[pos.x, y, pos.z]} scale={outdoor ? OUT_CAT : 1}>
      <CatModel look={def.look} wear={def.wear} motion={motion} />
      <NameTag text={def.name} y={pose === 'sleep' ? 0.9 : 1.35} />
      <Emote id={def.id} y={pose === 'sleep' ? 1.35 : 1.85} />
      {y === 0 && (
        <mesh rotation-x={-Math.PI / 2} position-y={0.01}>
          <circleGeometry args={[0.38, 20]} />
          <meshBasicMaterial color="#000" transparent opacity={0.15} depthWrite={false} />
        </mesh>
      )}
    </group>
  )
}

/** 依時刻表，畫出目前應該在這個場景的居民，並註冊互動 */
export function SceneNpcs({ scene }: { scene: SceneKey }) {
  // 以 15 分鐘為單位重新計算，避免每秒重繪
  const slot = useUi((s) => Math.floor(s.hour * 4))
  const list = useMemo(() => {
    const h = slot / 4
    return Object.values(NPCS)
      .map((npc) => ({ npc, entry: activeEntry(npc, h) }))
      .filter((x): x is { npc: NpcDef; entry: ScheduleEntry } => !!x.entry && x.entry.scene === scene)
  }, [slot, scene])
  return (
    <>
      {list.map(({ npc, entry }) => (
        <ScheduledNpc key={`${npc.id}-${entry.from}`} npc={npc} entry={entry} />
      ))}
    </>
  )
}

function ScheduledNpc({ npc, entry }: { npc: NpcDef; entry: ScheduleEntry }) {
  const pos = useRef({ x: entry.x, z: entry.z })
  useEffect(() => {
    // 櫃台後的店員：互動距離放大，讓玩家隔著櫃台也能說話
    const it: Interactable = {
      id: `npc-${npc.id}`,
      label: entry.pose === 'sleep' ? `叫醒${npc.name}` : `和${npc.name}說話`,
      pos: pos.current,
      r: entry.y ? 2.1 : 1.4,
      action: () => openNpcDialog(npc.id, entry.note),
    }
    return registerInteractables([it], true)
  }, [npc, entry])
  return <Npc def={npc} pos={pos.current} yaw={entry.yaw ?? 0} waypoints={entry.waypoints} y={entry.y ?? 0} pose={entry.pose ?? 'stand'} />
}
