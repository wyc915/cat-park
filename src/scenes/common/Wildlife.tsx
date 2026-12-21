// 戶外的小動物：水裡的魚影、會飛會爬的蟲。小鎮與賽車島共用（cat 是那個場景的貓放大倍率）
import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { ITEMS } from '../../data/items'
import { BUG_COLOR, BUG_SIZE, availableNow, fishSize, nowWhen, rollBug, rollFish, rollSeaFish } from '../../data/nature'
import { useGame } from '../../store/game'
import { registerInteractables, useUi } from '../../store/ui'
import { newFishKey, useWorld, type PondFish } from '../../store/world'
import { act } from '../../systems/playerAction'
import { periodOf } from '../../systems/time'
import { OUT_CAT } from './outdoor'
import { playerPos } from './Player'
import { tm } from './Props'
import { glowMats } from './SceneLighting'
import type { Interactable } from './types'

/** 一塊有魚的水域（池塘、運河、海邊）：橢圓，sx 是東西方向的拉長倍率 */
export interface Pond { id: string; x: number; z: number; r: number; sx: number; y?: number; sea?: boolean }
const NO_FISH: PondFish[] = []
/** 池塘裡的魚影：大小暗示是什麼魚；釣魚時被選中的那條會游向浮標 */
export function FishShadows({ p, cat = OUT_CAT }: { p: Pond; cat?: number }) {
  const list = useWorld((s) => s.pondFish[p.id]) ?? NO_FISH
  useEffect(() => {
    const stock = () => {
      const ui = useUi.getState()
      const when = nowWhen(ui.hour, ui.weather)
      const cur = (useWorld.getState().pondFish[p.id] ?? []).filter((f) => f.key === act.hook || availableNow(f.id, when))
      if (cur.length < 3) cur.push({ key: newFishKey(), id: p.sea ? rollSeaFish(when) : rollFish(when) })
      useWorld.getState().setPond(p.id, cur)
    }
    for (let i = (useWorld.getState().pondFish[p.id] ?? []).length; i < 3; i++) stock()
    const t = setInterval(stock, 20_000)
    return () => clearInterval(t)
  }, [p])
  return (
    <>
      {list.map((f) => (
        <FishShadow key={f.key} f={f} p={p} cat={cat} />
      ))}
    </>
  )
}

const shadowMat = new THREE.MeshBasicMaterial({ color: '#1f4656', transparent: true, opacity: 0.42, depthWrite: false })
function FishShadow({ f, p, cat }: { f: PondFish; p: Pond; cat: number }) {
  const g = useRef<THREE.Group>(null)
  const r = (0.1 + fishSize(f.id) * 0.065) * cat // 配合放大的貓
  const st = useRef({ x: p.x + (Math.random() - 0.5) * p.r, z: p.z + (Math.random() - 0.5) * p.r * 0.6, tx: p.x, tz: p.z, yaw: 0, wait: 0 })
  const inside = (x: number, z: number) => ((x - p.x) / (p.r * p.sx)) ** 2 + ((z - p.z) / p.r) ** 2 < 0.55
  useFrame((s, rawDt) => {
    const dt = Math.min(rawDt, 0.05)
    const o = st.current
    const hooked = act.hook === f.key && act.tool === 'rod' && (act.phase === 'wait' || act.phase === 'bite')
    let speed = 0.35
    if (hooked) {
      // 停在浮標前一點點
      o.tx = act.bobber.x
      o.tz = act.bobber.z + r * 1.2
      speed = act.phase === 'bite' ? 0 : 0.7
    } else {
      o.wait -= dt
      if (o.wait < 0 || Math.hypot(o.tx - o.x, o.tz - o.z) < 0.1) {
        for (let i = 0; i < 8; i++) {
          const tx = p.x + (Math.random() - 0.5) * 2 * p.r * p.sx
          const tz = p.z + (Math.random() - 0.5) * 2 * p.r
          if (inside(tx, tz)) {
            o.tx = tx
            o.tz = tz
            break
          }
        }
        o.wait = 2 + Math.random() * 4
      }
    }
    const dx = o.tx - o.x
    const dz = o.tz - o.z
    const d = Math.hypot(dx, dz)
    if (d > 0.02 && speed > 0) {
      const v = Math.min(d, speed * dt)
      o.x += (dx / d) * v
      o.z += (dz / d) * v
      const yaw = Math.atan2(dx, dz)
      let diff = Math.atan2(Math.sin(yaw - o.yaw), Math.cos(yaw - o.yaw))
      o.yaw += diff * Math.min(1, dt * 4)
    }
    if (g.current) {
      const wob = Math.sin(s.clock.elapsedTime * 6 + f.key) * 0.12
      g.current.position.set(o.x, (p.y ?? 0) + 0.03, o.z)
      g.current.rotation.y = o.yaw + wob * (hooked && act.phase === 'bite' ? 3 : 1)
    }
  })
  return (
    <group ref={g}>
      <mesh rotation-x={-Math.PI / 2} scale={[r * 0.55, r, 1]} material={shadowMat}>
        <circleGeometry args={[1, 14]} />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position-z={-r * 1.05} scale={[r * 0.35, r * 0.3, 1]} material={shadowMat}>
        <circleGeometry args={[1, 3]} />
      </mesh>
    </group>
  )
}

/** 在地上爬的蟲（不飛） */
const CRAWLERS = new Set(['bugAnt', 'bugPillbug', 'bugSnail', 'bugBeetle', 'bugStag', 'bugMantis', 'bugGrasshopper', 'bugCricket', 'bugCicada', 'bugLadybug'])
/** 一個蟲的出沒點：依時段出現不同的蟲，被抓走或嚇跑後幾分鐘才會再出現 */
export function BugSpot({ id, x, z, cat = OUT_CAT }: { id: string; x: number; z: number; cat?: number }) {
  const q = cat / OUT_CAT // 場景比例（賽車島的貓比較小）
  const period = useUi((s) => periodOf(s.hour))
  const weather = useUi((s) => s.weather)
  const goneUntil = useWorld((s) => s.gone[id] ?? 0)
  const now = Date.now()
  const hidden = goneUntil > now
  const bug = useMemo(() => rollBug(nowWhen({ dawn: 6, day: 12, dusk: 17.5, night: 22 }[period], weather)), [period, hidden, weather]) // eslint-disable-line react-hooks/exhaustive-deps
  const crawl = CRAWLERS.has(bug)
  const g = useRef<THREE.Group>(null)
  const wingL = useRef<THREE.Group>(null)
  const wingR = useRef<THREE.Group>(null)
  const pos = useRef({ x, z })
  const flee = useRef(0)
  const seed = useMemo(() => Math.random() * 10, [])

  useEffect(() => {
    if (!hidden) return
    const t = setTimeout(() => useWorld.setState((s) => ({ gone: { ...s.gone } })), goneUntil - Date.now() + 50)
    return () => clearTimeout(t)
  }, [hidden, goneUntil])

  useEffect(() => {
    if (hidden) return
    const it: Interactable = {
      id: `bug-${id}`,
      label: `🥅 抓${ITEMS[bug].name}`,
      pos: pos.current,
      r: 2.2 * q,
      action: () => {
        if ((useGame.getState().inventory.net ?? 0) <= 0) {
          // 沒有網子：蟲被嚇跑
          useWorld.getState().setGone(id, 60_000)
          return useUi.getState().setModal({ kind: 'message', title: ITEMS[bug].name, text: `${ITEMS[bug].name}被你嚇跑了！要用捕蟲網才抓得到（便利商店有賣）。` })
        }
        act.focus = { x: pos.current.x, z: pos.current.z }
        useUi.getState().setModal({ kind: 'catch', mode: 'bug', bug, spot: id })
      },
    }
    return registerInteractables([it], true)
  }, [hidden, bug, id, q])

  useFrame((s, dt) => {
    if (!g.current) return
    const t = s.clock.elapsedTime + seed
    // 玩家跑太快靠近會稍微飛開
    const dx = pos.current.x - playerPos.x
    const dz = pos.current.z - playerPos.z
    const d = Math.hypot(dx, dz)
    if (d < 1.8 * q) flee.current = Math.min(1, flee.current + dt * 2)
    else flee.current = Math.max(0, flee.current - dt * 0.5)
    const k = (crawl ? 0.25 : 1) * q
    pos.current.x = x + Math.sin(t * 0.7 * k) * 1.9 * k + (d > 0 ? (dx / d) * flee.current * k : 0)
    pos.current.z = z + Math.cos(t * 0.5 * k) * 1.4 * k + (d > 0 ? (dz / d) * flee.current * k : 0)
    g.current.position.set(pos.current.x, crawl ? 0.1 * q : (1.7 + Math.sin(t * 2.3) * 0.4) * q, pos.current.z)
    g.current.rotation.y = Math.atan2(Math.cos(t * 0.7) * 0.84, -Math.sin(t * 0.5) * 0.45)
    const flap = crawl ? 0.15 : Math.sin(t * 18) * 0.9
    if (wingL.current) wingL.current.rotation.z = flap
    if (wingR.current) wingR.current.rotation.z = -flap
  })

  if (hidden) return null
  const glow = bug === 'bugFirefly'
  const color = BUG_COLOR[bug] ?? '#fff'
  const size = BUG_SIZE[bug] ?? 1
  return (
    <group ref={g} scale={Math.max(size, 0.8) * cat * 1.8}>
      <mesh material={glow ? glowMats.bulb : tm('#3a3a3a')}>
        <capsuleGeometry args={[0.025, 0.1, 4, 6]} />
      </mesh>
      <group ref={wingL}>
        <group position={[0.09, 0, 0]}>
          <mesh rotation-x={-Math.PI / 2} material={glow ? glowMats.bulb : tm(color)}>
            <circleGeometry args={[0.1, 8]} />
          </mesh>
        </group>
      </group>
      <group ref={wingR}>
        <group position={[-0.09, 0, 0]}>
          <mesh rotation-x={-Math.PI / 2} material={glow ? glowMats.bulb : tm(color)}>
            <circleGeometry args={[0.1, 8]} />
          </mesh>
        </group>
      </group>
    </group>
  )
}

