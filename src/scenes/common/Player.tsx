import { forwardRef, useEffect, useImperativeHandle, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { CatModel, type CatMotion } from '../../cat/CatModel'
import { useGame } from '../../store/game'
import { useUi, dynamicInteractables } from '../../store/ui'
import { input, moveVector } from '../../systems/input'
import { act, standUp } from '../../systems/playerAction'
import { footstep, type Surface } from '../../systems/audio'
import { Emote } from './Emote'
import { pinch, scaleZoom, useZoom, zoomToScale } from '../../systems/zoom'
import { PLAYER_R, attachAreas, reachDist, resolveCollisions, type Bounds, type Collider, type Interactable, type Trigger } from './types'

/** 玩家目前位置（給居民轉頭、蝴蝶逃跑等使用） */
export const playerPos = { x: 0, z: 0, yaw: 0 } // yaw：面向（小地圖用）

interface Props {
  colliders: Collider[]
  bounds: Bounds
  interactables: Interactable[]
  triggers?: Trigger[]
  camOffset?: [number, number, number]
  catScale?: number
  speed?: number
  camClamp?: Bounds // 攝影機跟隨範圍
  frozen?: boolean
  groundY?: (x: number, z: number) => number // 地面高度（沙灘的斜坡）
  /** 有高低層的地形：回傳走到 (x, z) 的高度，走不過去回傳 null（會沿著牆滑） */
  terrain?: (x: number, z: number, prevY: number) => number | null
  surface?: (x: number, z: number) => Surface // 腳下的地面（決定腳步聲）
}

const SPEED = 3.4
const RUN = 1.7 // 跑步倍率
const STRIDE = 0.62 // 每走多遠一聲腳步

export function Player({ colliders, bounds, interactables: rawInteractables, triggers = [], camOffset = [0, 12, 12.5], camClamp, frozen, surface, groundY, terrain, catScale = 1, speed = 1 }: Props) {
  // 開發模式：把目前場景的互動點與障礙物掛在 window 上，給檢查互動範圍的腳本用
  // 每個互動點連上它所屬物件的外框：繞著物件哪一邊靠近都能互動
  const interactables = useMemo(() => attachAreas(rawInteractables, colliders), [rawInteractables, colliders])
  if (import.meta.env.DEV) Object.assign(window, { __catScene: { interactables, colliders, bounds } })
  const footY = useRef(0)
  const look = useGame((s) => s.profile?.look)
  const wear = useGame((s) => s.profile?.wear)
  const idle = useRef(0)
  const spawn = useUi((s) => s.spawn)
  const group = useRef<THREE.Group>(null)
  const shadow = useRef<THREE.Mesh>(null)
  const motion = useRef<CatMotion>({ speed: 0, tip: new THREE.Vector3() })
  const pos = useRef({ x: spawn[0], z: spawn[1] })
  const yaw = useRef(spawn[2])
  const insideTriggers = useRef(new Set<string>())
  const { camera, size, gl, scene } = useThree()
  const ray = useMemo(() => new THREE.Raycaster(), [])
  const camTarget = useRef(new THREE.Vector3())
  const walked = useRef(0)
  const dust = useRef<{ emit: (x: number, z: number) => void }>(null)
  const dustTimer = useRef(0)

  // 進場：放在出生點，並把出生點上的觸發區標記為「已在裡面」，避免一進來就又被送走
  useEffect(() => {
    pos.current = { x: spawn[0], z: spawn[1] }
    footY.current = terrain?.(spawn[0], spawn[1], 0) ?? 0 // 瞬移後從地面算起
    act.anim = null // 換場景或瞬移時中斷動作
    yaw.current = spawn[2]
    input.target = null
    standUp()
    insideTriggers.current = new Set(triggers.filter((t) => inRect(pos.current, t)).map((t) => t.id))
    snapCamera()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [spawn])

  // 在設定裡換視角時直接切過去（慢慢移動的話貓會暫時跑出畫面）
  const camKey = camOffset.join()
  useEffect(() => {
    snapCamera()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [camKey])

  // 環繞視角：拖曳旋轉，放開後慢慢自己轉
  const orbit = useRef({ yaw: 0, pitch: 0.32, lift: 0, vel: 0.35, drag: null as { x: number; y: number } | null, on: false })
  useEffect(() => {
    const el = gl.domElement
    const down = (e: PointerEvent) => {
      if (!useUi.getState().orbit) return
      orbit.current.drag = { x: e.clientX, y: e.clientY }
    }
    const move = (e: PointerEvent) => {
      const o = orbit.current
      if (!o.drag) return
      const dx = e.clientX - o.drag.x
      const dy = e.clientY - o.drag.y
      o.drag = { x: e.clientX, y: e.clientY }
      o.yaw -= dx * 0.01
      o.vel = -dx * 0.5
      o.pitch = Math.max(0.05, Math.min(1.1, o.pitch + dy * 0.006))
    }
    const up = () => (orbit.current.drag = null)
    el.addEventListener('pointerdown', down)
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
    return () => {
      el.removeEventListener('pointerdown', down)
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
    }
  }, [gl])

  // 雙指縮放鏡頭（主畫面與拍照各自記錄；佈置時手指要拖家具，不縮放）
  useEffect(() => {
    const el = gl.domElement
    const pts = new Map<number, { x: number; y: number }>()
    let dist0 = 0
    let zoom0 = 0
    const mode = () => (useUi.getState().photo ? 'photo' : 'main')
    const spread = () => {
      const [a, b] = [...pts.values()]
      return Math.hypot(a.x - b.x, a.y - b.y) || 1
    }
    const down = (e: PointerEvent) => {
      if (e.pointerType !== 'touch' || useUi.getState().decor) return
      pts.set(e.pointerId, { x: e.clientX, y: e.clientY })
      if (pts.size !== 2) return
      pinch.on = true
      orbit.current.drag = null
      dist0 = spread()
      zoom0 = useZoom.getState()[mode()]
    }
    const move = (e: PointerEvent) => {
      const p = pts.get(e.pointerId)
      if (!p) return
      p.x = e.clientX
      p.y = e.clientY
      if (pts.size === 2) scaleZoom(mode(), zoom0, dist0 / spread())
    }
    const up = (e: PointerEvent) => {
      pts.delete(e.pointerId)
      if (pts.size < 2) pinch.on = false
    }
    el.addEventListener('pointerdown', down)
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
    window.addEventListener('pointercancel', up)
    return () => {
      pinch.on = false
      el.removeEventListener('pointerdown', down)
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
      window.removeEventListener('pointercancel', up)
    }
  }, [gl])

  // 滾輪縮放鏡頭
  useEffect(() => {
    const el = gl.domElement
    const onWheel = (e: WheelEvent) => {
      e.preventDefault()
      const mode = useUi.getState().photo ? 'photo' : 'main'
      scaleZoom(mode, useZoom.getState()[mode], Math.max(0.5, 1 + e.deltaY * 0.0012))
    }
    el.addEventListener('wheel', onWheel, { passive: false })
    return () => el.removeEventListener('wheel', onWheel)
  }, [gl])

  const camK = () => (size.width < size.height ? 1.45 : 1) * zoomToScale(useUi.getState().photo ? useZoom.getState().photo : useZoom.getState().main)
  function camPos(out: THREE.Vector3) {
    const k = camK()
    let cx = pos.current.x
    let cz = pos.current.z
    if (camClamp) {
      cx = Math.max(camClamp.minX, Math.min(camClamp.maxX, cx))
      cz = Math.max(camClamp.minZ, Math.min(camClamp.maxZ, cz))
    }
    const lift = act.seat?.lock ? act.seat.y : 0 // 搭摩天輪時鏡頭跟著升高
    camTarget.current.set(cx, 0.5 + lift, cz)
    return out.set(cx + camOffset[0] * k, 0.5 + lift + camOffset[1] * k, cz + camOffset[2] * k)
  }
  function snapCamera() {
    camPos(camera.position)
    camera.lookAt(camTarget.current)
  }

  const desired = useRef(new THREE.Vector3())
  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, 0.05)
    const ui = useUi.getState()
    if (pinch.on) input.target = null
    const blocked = frozen || ui.modal !== null || ui.fading || ui.decor || ui.photo || ui.orbit
    let mx = 0
    let mz = 0
    let mag = 0
    let run = false
    if (!blocked) {
      const mv = moveVector()
      if (mv.len > 0.05) {
        // Project keyboard and joystick motion onto the camera's ground axes.
        const length = Math.hypot(camOffset[0],camOffset[2]) || 1
        mx = (mv.x*camOffset[2]+mv.z*camOffset[0])/length
        mz = (mv.z*camOffset[2]-mv.x*camOffset[0])/length
        mag = mv.len
        input.target = null
        // Shift 或搖桿推到底 = 跑步
        run = input.keys.has('ShiftLeft') || input.keys.has('ShiftRight') || Math.hypot(input.joy.x, input.joy.y) > 0.97
      } else if (input.target) {
        const dx = input.target.x - pos.current.x
        const dz = input.target.z - pos.current.z
        const dist = Math.hypot(dx, dz)
        if (dist < 0.12) input.target = null
        else {
          mx = dx / dist
          mz = dz / dist
          mag = Math.min(1, dist * 2)
          if (dist > 4.5 || input.run) run = true
          if (dist > 4.5) input.run = true
        }
      }
      if (!input.target) input.run = false
    } else {
      input.target = null
    }

    // 坐著時：一移動就站起來
    const seat = act.seat
    if (seat?.lock) {
      // 摩天輪上：不能走，轉完一圈才下來
      mag = 0
      input.target = null
    } else if (seat && mag > 0) {
      pos.current = { ...seat.back }
      standUp()
    }
    const sitting = act.seat
    if (act.exitTo) {
      // 遊樂設施結束：放到出口（鏡頭會慢慢跟過去）
      pos.current = { x: act.exitTo.x, z: act.exitTo.z }
      yaw.current = act.exitTo.yaw
      act.exitTo = null
    }

    // 一次性動作：移動就中斷，做完就結束（撲過去的會停在落點）
    let anim = act.anim
    let animT = 0
    let hop = 0
    if (anim) {
      animT = (performance.now() - anim.at) / 1000
      if (mag > 0 || animT > anim.dur) {
        if (anim.to && animT > anim.dur) pos.current = { ...anim.to }
        act.anim = anim = null
      } else {
        let ax = anim.x
        let az = anim.z
        if (anim.to) {
          // 前 0.35 秒蹲低蓄力，接著 0.45 秒跳過去
          const f = Math.min(1, Math.max(0, (animT - 0.35) / 0.45))
          ax += (anim.to.x - anim.x) * f
          az += (anim.to.z - anim.z) * f
          hop = Math.sin(f * Math.PI) * 0.45 * catScale
        }
        pos.current = { x: ax, z: az }
        turnTo(anim.yaw, dt * 12)
      }
    }
    motion.current.anim = anim?.kind ?? null
    motion.current.animT = animT

    const spd = mag * (run ? RUN : 1)
    if (mag > 0 && !sitting) {
      const prev = { ...pos.current }
      pos.current.x += mx * SPEED * speed * spd * dt
      pos.current.z += mz * SPEED * speed * spd * dt
      resolveCollisions(pos.current, colliders, bounds, PLAYER_R * (1 + (catScale - 1) * 0.6))
      if (terrain) {
        // 走不過去時試試只走 x 或只走 z，才會沿著牆滑過去
        const tries = [pos.current, { x: pos.current.x, z: prev.z }, { x: prev.x, z: pos.current.z }]
        const ok = tries.map((q) => ({ q, h: terrain(q.x, q.z, footY.current) })).find((t) => t.h !== null)
        pos.current = ok ? { ...ok.q } : prev
        if (ok) footY.current = ok.h!
      }
      const moved = Math.hypot(pos.current.x - prev.x, pos.current.z - prev.z)
      // 被卡住時取消點擊目標
      if (input.target && moved < SPEED * spd * dt * 0.15) input.target = null
      const targetYaw = Math.atan2(mx, mz)
      turnTo(targetYaw, dt * 12)
      // 腳步聲
      walked.current += moved
      if (walked.current > STRIDE * (run ? 1.25 : 1)) {
        walked.current = 0
        footstep(surface ? surface(pos.current.x, pos.current.z) : 'wood', run)
      }
      // 跑步揚塵
      if (run && moved > 0.01) {
        dustTimer.current -= dt
        if (dustTimer.current < 0) {
          dustTimer.current = 0.09
          dust.current?.emit(pos.current.x - mx * 0.3, pos.current.z - mz * 0.3)
        }
      }
    }
    if (sitting) {
      pos.current.x = sitting.x
      pos.current.z = sitting.z
      turnTo(sitting.yaw, dt * 10)
    } else if (act.tool && act.focus) {
      turnTo(Math.atan2(act.focus.x - pos.current.x, act.focus.z - pos.current.z), dt * 8)
    } else if ((ui.photo && act.lookAtCam) || ui.modal?.kind === 'salon') {
      // 拍照或在沙龍換造型時轉身面向鏡頭
      turnTo(Math.atan2(camera.position.x - pos.current.x, camera.position.z - pos.current.z), dt * 8)
    }

    motion.current.speed += (spd - motion.current.speed) * Math.min(1, dt * 10)
    // 閒置太久會坐下，再久一點就趴著睡
    idle.current = mag > 0 || (blocked && !ui.photo) || act.tool || anim ? 0 : idle.current + dt
    motion.current.pose = sitting
      ? sitting.pose
      : ui.photo && act.photoPose
        ? act.photoPose
        : idle.current > 25
          ? 'sleep'
          : idle.current > 5
            ? 'sit'
            : 'stand'
    motion.current.tool = act.tool
    motion.current.toolPhase = act.phase
    motion.current.toolT = (performance.now() - act.phaseAt) / 1000

    const g = group.current
    if (g) {
      g.position.set(pos.current.x, (sitting ? sitting.y : terrain ? footY.current : groundY?.(pos.current.x, pos.current.z) ?? 0) + hop, pos.current.z)
      g.rotation.y = yaw.current
    }
    if (shadow.current) shadow.current.visible = !sitting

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

    // 最近的可互動物件（坐著時不顯示，避免一直跳出「坐下」）
    let best: Interactable | null = null
    let bestD = Infinity
    const check = (it: Interactable) => {
      const d = reachDist(it, pos.current.x, pos.current.z)
      if (d < it.r && d < bestD) {
        best = it
        bestD = d
      }
    }
    if (!sitting && !anim) {
      interactables.forEach(check)
      dynamicInteractables.forEach(check)
    }
    playerPos.x = pos.current.x
    playerPos.z = pos.current.z
    playerPos.yaw = yaw.current
    const b = best as Interactable | null
    ui.setNearby(b && !ui.decor ? { id: b.id, label: b.label } : null)

    const o = orbit.current
    if (ui.orbit) {
      // 環繞視角：鏡頭繞著貓轉（和創角畫面一樣）
      if (!o.on) {
        o.on = true
        o.yaw = yaw.current + 0.5 // 從貓的斜前方開始
        o.pitch = 0.45
        o.lift = 0
        o.vel = 0.35
      }
      if (!o.drag) {
        o.vel += (0.35 - o.vel) * Math.min(1, dt * 1.5)
        o.yaw += o.vel * dt
      }
      const cy = 0.45 * catScale
      const want = 3.2 * catScale * zoomToScale(useZoom.getState().main)
      const minR = 1.3 * catScale
      const sx = Math.sin(o.yaw), sz = Math.cos(o.yaw)
      /** 這個仰角下鏡頭最遠能放多遠（不出牆、不被家具擋） */
      const reach = (pitch: number) => {
        const cp = Math.cos(pitch)
        let r = want
        const m = 0.35
        if (sx > 0.01) r = Math.min(r, (bounds.maxX + m - pos.current.x) / (sx * cp))
        if (sx < -0.01) r = Math.min(r, (bounds.minX - m - pos.current.x) / (sx * cp))
        if (sz > 0.01) r = Math.min(r, (bounds.maxZ + 2.5 - pos.current.z) / (sz * cp))
        if (sz < -0.01) r = Math.min(r, (bounds.minZ - m - pos.current.z) / (sz * cp))
        ray.set(new THREE.Vector3(pos.current.x, cy, pos.current.z), new THREE.Vector3(sx * cp, Math.sin(pitch), sz * cp))
        ray.far = r
        ray.camera = camera // 名牌、表情泡泡是 Sprite，射線檢查需要鏡頭
        for (const hit of ray.intersectObjects(scene.children, true)) {
          if (hit.distance < 0.45 * catScale || !hit.object.visible || !(hit.object as THREE.Mesh).isMesh) continue
          let p2: THREE.Object3D | null = hit.object
          while (p2 && p2 !== group.current) p2 = p2.parent
          if (p2) continue
          return hit.distance - 0.25
        }
        return r
      }
      // 被擋住就把鏡頭慢慢抬高，越過家具往下看
      let pitch = o.pitch
      let r = reach(pitch)
      while (r < minR && pitch < 1.35) {
        pitch += 0.12
        r = reach(pitch)
      }
      o.lift += (pitch - o.pitch - o.lift) * Math.min(1, dt * 4)
      const pe = o.pitch + o.lift
      r = Math.max(minR, Math.min(r, reach(pe)))
      desired.current.set(
        pos.current.x + sx * Math.cos(pe) * r,
        cy + Math.sin(pe) * r,
        pos.current.z + sz * Math.cos(pe) * r,
      )
      camera.position.lerp(desired.current, Math.min(1, dt * 6))
      camera.lookAt(pos.current.x, cy, pos.current.z)
      return
    }
    o.on = false

    // 攝影機跟隨
    camPos(desired.current)
    camera.position.lerp(desired.current, Math.min(1, dt * 5))
    // 攝影機角度固定：看向「目前相機位置 - 偏移」，就不會因 lerp 而晃動
    const k = camK()
    camera.lookAt(camera.position.x - camOffset[0] * k, camera.position.y - camOffset[1] * k, camera.position.z - camOffset[2] * k)
  })

  function turnTo(target: number, rate: number) {
    let diff = target - yaw.current
    diff = Math.atan2(Math.sin(diff), Math.cos(diff))
    yaw.current += diff * Math.min(1, rate)
  }

  if (!look) return null
  return (
    <>
      <group ref={group} scale={catScale}>
        <CatModel look={look} wear={wear} motion={motion} />
        {/* 點自己也能看角色卡 */}
        <mesh
          position-y={0.45}
          onClick={(e) => {
            if (e.delta > 6) return
            e.stopPropagation()
            if (!useUi.getState().modal) useUi.getState().setModal({ kind: 'catCard', npcId: 'player' })
          }}
        >
          <sphereGeometry args={[0.45, 10, 8]} />
          <meshBasicMaterial visible={false} />
        </mesh>
        <Emote id="player" y={1.55} />
        <mesh ref={shadow} rotation-x={-Math.PI / 2} position-y={0.01}>
          <circleGeometry args={[0.38, 20]} />
          <meshBasicMaterial color="#000" transparent opacity={0.15} depthWrite={false} />
        </mesh>
      </group>
      <Dust ref={dust} />
      <FishingFx tip={motion.current.tip!} />
    </>
  )
}

function inRect(p: { x: number; z: number }, t: { x: number; z: number; w: number; d: number }) {
  return Math.abs(p.x - t.x) <= t.w / 2 && Math.abs(p.z - t.z) <= t.d / 2
}

// ======================= 跑步揚塵 =======================
const DUST_N = 14
const Dust = forwardRef<{ emit: (x: number, z: number) => void }>(function Dust(_, ref) {
  const mesh = useRef<THREE.InstancedMesh>(null)
  const parts = useMemo(() => Array.from({ length: DUST_N }, () => ({ x: 0, z: 0, t: 99, s: 1 })), [])
  const next = useRef(0)
  const m4 = useMemo(() => new THREE.Matrix4(), [])
  useImperativeHandle(ref, () => ({
    emit: (x, z) => {
      const p = parts[next.current++ % DUST_N]
      p.x = x + (Math.random() - 0.5) * 0.2
      p.z = z + (Math.random() - 0.5) * 0.2
      p.t = 0
      p.s = 0.7 + Math.random() * 0.5
    },
  }))
  useFrame((_, dt) => {
    const m = mesh.current
    if (!m) return
    parts.forEach((p, i) => {
      p.t += dt
      const life = p.t / 0.5
      const k = life >= 1 ? 0 : Math.sin(life * Math.PI) * 0.16 * p.s
      m4.makeScale(k, k * 0.8, k).setPosition(p.x, 0.08 + life * 0.18, p.z)
      m.setMatrixAt(i, m4)
    })
    m.instanceMatrix.needsUpdate = true
  })
  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, DUST_N]} frustumCulled={false}>
      <sphereGeometry args={[1, 8, 6]} />
      <meshBasicMaterial color="#efe4d2" transparent opacity={0.8} depthWrite={false} />
    </instancedMesh>
  )
})

// ======================= 釣魚：浮標、釣線、水波 =======================
function FishingFx({ tip }: { tip: THREE.Vector3 }) {
  const bob = useRef<THREE.Group>(null)
  const line = useMemo(() => {
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(6), 3))
    return new THREE.Line(geo, new THREE.LineBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.85 }))
  }, [])
  const rings = useRef<(THREE.Mesh | null)[]>([])
  useFrame((s) => {
    const fishing = act.tool === 'rod' && act.focus
    const tt = (performance.now() - act.phaseAt) / 1000
    // 浮標在池塘裡、玩家前方
    const showBob = fishing && (act.phase === 'wait' || act.phase === 'bite' || (act.phase === 'cast' && tt > 0.4))
    if (fishing && act.focus) {
      const dx = act.focus.x - playerPos.x
      const dz = act.focus.z - playerPos.z
      const d = Math.hypot(dx, dz) || 1
      const reach = Math.max(2, d - (act.focus.r ?? 1) * 0.15)
      act.bobber.x = playerPos.x + (dx / d) * reach
      act.bobber.z = playerPos.z + (dz / d) * reach
    }
    if (bob.current) {
      bob.current.visible = !!showBob
      const dip = act.phase === 'bite' ? (Math.sin(s.clock.elapsedTime * 22) > 0.2 ? -0.09 : -0.02) : Math.sin(s.clock.elapsedTime * 2.2) * 0.015
      const land = act.phase === 'cast' ? Math.max(0, 1 - (tt - 0.4) / 0.25) * 0.8 : 0
      bob.current.position.set(act.bobber.x, 0.06 + (act.focus?.y ?? 0) + dip + land, act.bobber.z)
    }
    line.visible = !!showBob
    if (showBob && bob.current) {
      const a = line.geometry.attributes.position as THREE.BufferAttribute
      a.setXYZ(0, tip.x, tip.y, tip.z)
      a.setXYZ(1, bob.current.position.x, bob.current.position.y + 0.06, bob.current.position.z)
      a.needsUpdate = true
      line.geometry.computeBoundingSphere()
    }
    // 水波：擴散的圓圈
    const now = performance.now()
    rings.current.forEach((r, i) => {
      if (!r) return
      const sp = act.splashes[act.splashes.length - 1 - Math.floor(i / 2)]
      const age = sp ? (now - sp.t) / 1000 - (i % 2) * 0.25 : 99
      const life = age / (sp?.big ? 1.3 : 1)
      if (!sp || age < 0 || life > 1) {
        r.visible = false
        return
      }
      r.visible = true
      const k = (sp.big ? 0.4 : 0.2) + life * (sp.big ? 1.4 : 0.8)
      r.scale.set(k, k, 1)
      r.position.set(sp.x, 0.07 + (act.focus?.y ?? 0), sp.z)
      ;(r.material as THREE.MeshBasicMaterial).opacity = (1 - life) * 0.8
    })
  })
  return (
    <>
      <group ref={bob} visible={false}>
        <mesh position-y={0.05}>
          <sphereGeometry args={[0.1, 10, 8]} />
          <meshBasicMaterial color="#e8505b" />
        </mesh>
        <mesh position-y={0.14}>
          <sphereGeometry args={[0.07, 10, 8]} />
          <meshBasicMaterial color="#ffffff" />
        </mesh>
      </group>
      <primitive object={line} />
      {[0, 1, 2, 3].map((i) => (
        <mesh key={i} ref={(m) => void (rings.current[i] = m)} rotation-x={-Math.PI / 2} visible={false}>
          <ringGeometry args={[0.85, 1, 28]} />
          <meshBasicMaterial color="#ffffff" transparent opacity={0.7} depthWrite={false} />
        </mesh>
      ))}
    </>
  )
}
