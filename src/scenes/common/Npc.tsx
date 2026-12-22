import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { CatModel, type CatMotion, type Pose } from '../../cat/CatModel'
import { activeEntry, isAtWork, NPCS, type NpcDef, type SceneKey, type ScheduleEntry } from '../../data/npcs'
import { registerInteractables, useUi } from '../../store/ui'
import { openNpcDialog } from '../../systems/npc'
import { NameTag } from './Props'
import { OUT_CAT } from './outdoor'
import { Emote } from './Emote'
import { talking } from '../../systems/playerAction'
import { playerPos } from './Player'
import { bridgeHeight } from './Town'
import { resolveCollisions, type Bounds, type Collider, type Interactable } from './types'

/** 戶外閒晃用的資料：由 WorldScene 填入障礙物與景點 */
export const npcWorld = {
  colliders: [] as Collider[],
  bounds: null as Bounds | null,
  spots: [] as [number, number][], // 長椅前、噴水池邊、池塘邊、店門口、公園……
}

/** 戶外居民目前的位置（車子會停下來讓貓過馬路） */
export const npcPositions = new Map<string, { x: number; z: number }>()

interface Props {
  def: NpcDef
  pos: { x: number; z: number } // 會被改寫（巡邏時）
  yaw?: number
  waypoints?: [number, number][]
  loop?: boolean
  roam?: boolean
  y?: number // 站的高度（例如櫃台後的踏台）
  pose?: Pose
}

const ROAM_RADIUS = 13

/** 從路點與附近景點中挑一個新的目的地（不重複上一個） */
function pickSpot(anchor: { x: number; z: number }, waypoints: [number, number][] | undefined, last: [number, number] | null): [number, number] {
  const near = npcWorld.spots.filter(([x, z]) => Math.hypot(x - anchor.x, z - anchor.z) < ROAM_RADIUS)
  const pool = [...(waypoints ?? []), ...near].filter((p) => !last || p[0] !== last[0] || p[1] !== last[1])
  if (!pool.length) return [anchor.x + (Math.random() - 0.5) * 4, anchor.z + (Math.random() - 0.5) * 4]
  const [x, z] = pool[Math.floor(Math.random() * pool.length)]
  // 不要每隻貓都擠在同一點
  return [x + (Math.random() - 0.5) * 1.2, z + (Math.random() - 0.5) * 1.2]
}

/** 居民貓：可站定或沿路點散步；玩家靠近時會轉頭看你 */
export function Npc({ def, pos, yaw = 0, waypoints, loop, roam, y: baseY = 0, pose = 'stand' }: Props) {
  // 新體型的臉比較低：站在櫃台後面踏台上的店員墊高一點，才不會被櫃台擋住
  const y = baseY > 0 && pose === 'stand' ? baseY + 0.3 : baseY
  const outdoor = useUi((s) => s.scene === 'world')
  const g = useRef<THREE.Group>(null)
  const motion = useRef<CatMotion>({ speed: 0, pose })
  const wp = useRef(0)
  const wait = useRef(1 + Math.random() * 2)
  const curYaw = useRef(yaw)
  // 閒晃狀態：目的地、逗留剩餘秒數、逗留時的姿勢與面向、卡住偵測
  const wander = outdoor && !loop && (roam || !!waypoints?.length) && pose === 'stand'
  const anchor = useRef({ x: pos.x, z: pos.z })
  const nearT = useRef(0)
  const R = useRef({ target: null as [number, number] | null, last: null as [number, number] | null, linger: 1 + Math.random() * 4, lingerPose: 'stand' as Pose, lookYaw: yaw, stuckT: 0, stuckFrom: { x: pos.x, z: pos.z } })
  useEffect(() => {
    if (!outdoor) return
    npcPositions.set(def.id, pos)
    return () => void npcPositions.delete(def.id)
  }, [outdoor, def.id, pos])

  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, 0.05)
    let speed = 0
    const dx0 = playerPos.x - pos.x
    const dz0 = playerPos.z - pos.z
    let near = Math.hypot(dx0, dz0) < 2.2 && pose === 'stand'
    // 閒晃中的貓看你最多 5 秒就繼續走（離開再靠近才會再停）
    if (wander) {
      if (near) nearT.current += dt
      else nearT.current = 0
      if (nearT.current > 5) near = false
    }
    let targetYaw: number | null = null
    let curPose: Pose = pose
    if (near) targetYaw = Math.atan2(dx0, dz0)
    else if (wander) {
      const r = R.current
      if (r.linger > 0) {
        // 逗留中：坐著或站著東張西望
        r.linger -= dt
        curPose = r.lingerPose
        if (Math.random() < dt * 0.25) r.lookYaw = curYaw.current + (Math.random() - 0.5) * 2.4
        targetYaw = r.lookYaw
        if (r.linger <= 0) {
          r.target = pickSpot(anchor.current, waypoints, r.last)
          r.stuckT = 0
          r.stuckFrom = { x: pos.x, z: pos.z }
        }
      } else if (r.target) {
        const [tx, tz] = r.target
        const dx = tx - pos.x
        const dz = tz - pos.z
        const d = Math.hypot(dx, dz)
        if (d < 0.3) {
          // 到了：逗留 5~14 秒，四成機率坐下
          r.last = r.target
          r.target = null
          r.linger = 5 + Math.random() * 9
          r.lingerPose = Math.random() < 0.4 ? 'sit' : 'stand'
          r.lookYaw = curYaw.current
        } else {
          const v = Math.min(2.2 * dt, d)
          pos.x += (dx / d) * v
          pos.z += (dz / d) * v
          if (npcWorld.bounds) resolveCollisions(pos, npcWorld.colliders, npcWorld.bounds, 0.45 * OUT_CAT)
          speed = 0.6
          targetYaw = Math.atan2(dx, dz)
          // 一秒內幾乎沒前進＝被擋住了，換個地方去
          r.stuckT += dt
          if (r.stuckT > 1) {
            if (Math.hypot(pos.x - r.stuckFrom.x, pos.z - r.stuckFrom.z) < 0.6) {
              r.last = r.target
              r.target = pickSpot(anchor.current, waypoints, r.last)
            }
            r.stuckT = 0
            r.stuckFrom = { x: pos.x, z: pos.z }
          }
        }
      } else r.target = pickSpot(anchor.current, waypoints, r.last)
    } else if (waypoints && waypoints.length) {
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
    motion.current.pose = curPose
    motion.current.talk = talking.id === def.id && performance.now() < talking.until
    if (g.current) {
      // 走在橋上時跟著橋面的弧度
      g.current.position.set(pos.x, y || (outdoor ? bridgeHeight(pos.x, pos.z) : 0), pos.z)
      g.current.rotation.y = curYaw.current
    }
  })

  return (
    <group ref={g} position={[pos.x, y, pos.z]} scale={outdoor ? OUT_CAT : 1}>
      <CatModel look={def.look} wear={def.wear} motion={motion} />
      {/* 點一下貓就跳出角色卡（看不見的大一點的點擊範圍，比較好點；也擋住點地板走路） */}
      <mesh
        position-y={0.45}
        onPointerDown={(e) => e.button === 0 && e.stopPropagation()}
        onClick={(e) => {
          e.stopPropagation()
          if (!useUi.getState().modal) useUi.getState().setModal({ kind: 'catCard', npcId: def.id })
        }}
        onPointerOver={() => (document.body.style.cursor = 'pointer')}
        onPointerOut={() => (document.body.style.cursor = '')}
      >
        <sphereGeometry args={[0.55, 10, 8]} />
        <meshBasicMaterial visible={false} />
      </mesh>
      <NameTag text={def.name} y={pose === 'sleep' ? 0.82 : 1.24} size={outdoor ? 0.46 : 0.32} />
      <Emote id={def.id} y={(pose === 'sleep' ? 1.35 : 1.85) + (outdoor ? 0.18 : 0.03)} />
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
    // 上班中的店員：互動距離放大，隔著櫃台、工作台也能說話；站在旁邊時優先選店員
    const atWork = isAtWork(npc, entry.scene)
    const it: Interactable = {
      id: `npc-${npc.id}`,
      label: entry.pose === 'sleep' ? `叫醒${npc.name}` : `和${npc.name}說話`,
      pos: pos.current,
      r: entry.scene !== 'world' && atWork || entry.y ? 3.2 : 1.4, // 站在櫃台前面哪裡都能說話，不用擠到正前方那一小格
      near: entry.scene !== 'world' && atWork ? 1.15 : undefined,
      action: () => openNpcDialog(npc.id, entry.note),
    }
    return registerInteractables([it], true)
  }, [npc, entry])
  return <Npc def={npc} pos={pos.current} yaw={entry.yaw ?? 0} waypoints={entry.waypoints} loop={entry.loop} roam={entry.roam} y={entry.y ?? 0} pose={entry.pose ?? 'stand'} />
}
