// 摩天輪小樂園：可以搭的摩天輪（售票亭）、旋轉木馬、點心攤車
import { useEffect, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import { RoundedBox } from '@react-three/drei'
import * as THREE from 'three'
import { useGame } from '../../store/game'
import { useUi } from '../../store/ui'
import { sfx } from '../../systems/audio'
import { act, emote, standUp } from '../../systems/playerAction'
import { clay } from '../common/Building'
import { playerPos } from '../common/Player'
import { glowMats } from '../common/SceneLighting'
import type { Collider, Interactable } from '../common/types'
import { CAROUSEL, CART, FUN_PLAZA, WHEEL } from './layout'
export { CAROUSEL, CART, FUN_PLAZA }

const PASTEL = ['#f6a9b8', '#ffd08a', '#a9dcc9', '#a9cdf0', '#d6bdf0']

// ---------- 位置 ----------
/** 摩天輪面向的方向（繞 y 轉 WHEEL_YAW）；front 是正面往外的距離，side 是往右 */
export const WHEEL_YAW = 0.5
const wheelAt = (side: number, front: number) => ({
  x: WHEEL.x + Math.cos(WHEEL_YAW) * side + Math.sin(WHEEL_YAW) * front,
  z: WHEEL.z - Math.sin(WHEEL_YAW) * side + Math.cos(WHEEL_YAW) * front,
})
/** 樂園的石板廣場（圓） */
export const BOOTH = wheelAt(5.4, 3.4) // 售票亭在摩天輪右前方（往樂園中間）
const GATE = wheelAt(0, 3.6) // 下摩天輪站的地方
const PRICE = { wheel: 20, carousel: 10 }

/** 摩天輪底座（沿著輪子的方向排一串圓） */
const WHEEL_BASE: Collider[] = [-3, -0.5, 2].map((u): Collider => ({ kind: 'circle', ...wheelAt(u, 0), r: 2.5 }))
const BOOTH_BOX: Collider = { kind: 'box', x: BOOTH.x, z: BOOTH.z, w: 1.9, d: 1.9 }

export const FUN_COLLIDERS: Collider[] = [
  ...WHEEL_BASE,
  { kind: 'circle', x: CAROUSEL.x, z: CAROUSEL.z, r: CAROUSEL.r + 0.2 },
  BOOTH_BOX,
  { kind: 'box', x: CART.x, z: CART.z, w: 2.9, d: 1.5 },
]

// ---------- 搭乘狀態 ----------
type Ride =
  | { kind: 'wheel'; cabin: number; turned: number; last: number; top: boolean }
  | { kind: 'carousel'; mount: number; turned: number; last: number }
let ride: Ride | null = null
/** 摩天輪與旋轉木馬的轉盤、車廂、坐騎（給搭乘時算貓的位置） */
const parts = {
  spin: null as THREE.Group | null,
  cabins: [] as (THREE.Group | null)[],
  roofs: [] as (THREE.Group | null)[], // 搭乘的那節車廂把屋頂藏起來，才看得到貓
  turn: null as THREE.Group | null,
  roof: null as THREE.Group | null, // 坐旋轉木馬時藏起頂棚，才看得到貓
  mounts: [] as (THREE.Group | null)[],
}
const WHEEL_SPEED = 0.16 // 一圈約 39 秒
const CAROUSEL_SPEED = 0.7 // 三圈約 27 秒
const CAROUSEL_TURNS = 3
const v = new THREE.Vector3()

function startWheel() {
  const g = useGame.getState()
  if (!g.spend(PRICE.wheel)) return useUi.getState().showToast(`搭摩天輪要 🐟${PRICE.wheel}，魚乾幣不夠……`)
  // 選現在最低的那節車廂
  const spin = parts.spin?.rotation.z ?? 0
  let best = 0
  let low = Infinity
  for (let i = 0; i < 8; i++) {
    const y = Math.sin(((i + 0.5) * Math.PI) / 4 + spin)
    if (y < low) (low = y), (best = i)
  }
  ride = { kind: 'wheel', cabin: best, turned: 0, last: spin, top: false }
  sfx('pay')
  sfx('door')
  useUi.getState().showToast(`搭上摩天輪！轉一圈約 40 秒，到最高點可以按 📷 拍照（-🐟${PRICE.wheel}）`)
}
function startCarousel() {
  const g = useGame.getState()
  if (!g.spend(PRICE.carousel)) return useUi.getState().showToast(`旋轉木馬要 🐟${PRICE.carousel}，魚乾幣不夠……`)
  // 選離貓最近的坐騎
  let best = 0
  let near = Infinity
  parts.mounts.forEach((m, i) => {
    if (!m) return
    m.getWorldPosition(v)
    const d = Math.hypot(v.x - playerPos.x, v.z - playerPos.z)
    if (d < near) (near = d), (best = i)
  })
  ride = { kind: 'carousel', mount: best, turned: 0, last: parts.turn?.rotation.y ?? 0 }
  sfx('pay')
  sfx('sparkle')
  useUi.getState().showToast(`坐上旋轉木馬！轉三圈，想下來時走動一下就好（-🐟${PRICE.carousel}）`)
}

export function funInteractables(): Interactable[] {
  const toCarousel = Math.atan2(CAROUSEL.x - FUN_PLAZA.x, CAROUSEL.z - FUN_PLAZA.z)
  return [
    { id: 'fun-wheel', label: `🎡 搭摩天輪（🐟${PRICE.wheel}）`, pos: wheelAt(5.4, 4.8), r: 1.4, area: [...WHEEL_BASE, BOOTH_BOX], action: startWheel },
    {
      id: 'fun-carousel',
      label: `🎠 坐旋轉木馬（🐟${PRICE.carousel}）`,
      pos: { x: CAROUSEL.x - Math.sin(toCarousel) * (CAROUSEL.r + 0.9), z: CAROUSEL.z - Math.cos(toCarousel) * (CAROUSEL.r + 0.9) },
      r: 1.8,
      action: startCarousel,
    },
    { id: 'fun-snack', label: '🍭 樂園點心車', pos: { x: CART.x, z: CART.z - 1.5 }, r: 1.5, action: () => useUi.getState().setModal({ kind: 'shop', shopId: 'snack' }) },
  ]
}

/** 每幀把貓放到車廂或坐騎上；轉完就放下來 */
function RideController() {
  useEffect(
    () => () => {
      if (ride) standUp()
      ride = null
    },
    [],
  )
  useFrame(() => {
    const r = ride
    if (!r) return
    if (r.kind === 'wheel') {
      const spin = parts.spin
      const cabin = parts.cabins[r.cabin]
      if (!spin || !cabin) return
      r.turned += Math.abs(spin.rotation.z - r.last)
      r.last = spin.rotation.z
      cabin.getWorldPosition(v)
      const a = ((r.cabin + 0.5) * Math.PI) / 4 + spin.rotation.z
      if (!r.top && Math.sin(a) > 0.985) {
        r.top = true
        sfx('sparkle')
        emote('player', '✨')
        useUi.getState().showToast('到最高點了！整座賽車島都看得到～')
      }
      if (r.turned >= Math.PI * 2) {
        ride = null
        standUp()
        act.exitTo = { x: GATE.x, z: GATE.z, yaw: WHEEL_YAW }
        useUi.getState().showToast('轉完一圈了，下次晚上來看燈吧！')
        return
      }
      act.seat = { x: v.x, z: v.z, y: v.y + CABIN_FLOOR, yaw: WHEEL_YAW, pose: 'sit', back: GATE, lock: true }
      return
    }
    const turn = parts.turn
    const mount = parts.mounts[r.mount]
    if (!turn || !mount) return
    // 走動了（座位被換掉）就下來
    if (r.turned > 0 && act.seat?.lock !== false) {
      ride = null
      return
    }
    r.turned += Math.abs(turn.rotation.y - r.last)
    r.last = turn.rotation.y
    mount.getWorldPosition(v)
    const ox = v.x - CAROUSEL.x
    const oz = v.z - CAROUSEL.z
    const d = Math.hypot(ox, oz) || 1
    const back = { x: CAROUSEL.x + (ox / d) * (CAROUSEL.r + 1.1), z: CAROUSEL.z + (oz / d) * (CAROUSEL.r + 1.1) }
    if (r.turned >= Math.PI * 2 * CAROUSEL_TURNS) {
      ride = null
      standUp()
      act.exitTo = { ...back, yaw: Math.atan2(ox, oz) }
      return
    }
    // 順著旋轉方向坐（轉盤往 +y 轉，前進方向是切線）
    act.seat = { x: v.x, z: v.z, y: v.y + 0.42, yaw: Math.atan2(oz, -ox), pose: 'sit', back, lock: false }
  })
  return null
}

// ---------- 摩天輪 ----------
const R = 7.6
const HUB = 9.9
/** 兩圈輪框的間距（車廂夾在中間轉，不能碰到）與支架的位置 */
const RIM_Z = 1.05
const LEG_Z = 1.65
/** 車廂吊點往下到地板的距離 */
const CABIN_FLOOR = -1.55
function FerrisWheel() {
  useFrame((_, dt) => {
    const g = parts.spin
    if (!g) return
    g.rotation.z += Math.min(dt, 0.05) * WHEEL_SPEED
    for (const c of parts.cabins) if (c) c.rotation.z = -g.rotation.z
    parts.roofs.forEach((roof, i) => roof && (roof.visible = !(ride?.kind === 'wheel' && ride.cabin === i)))
  })
  const bulbs = useMemo(() => Array.from({ length: 24 }, (_, i) => (i / 24) * Math.PI * 2), [])
  return (
    <group position={[WHEEL.x, 0, WHEEL.z]} rotation-y={WHEEL_YAW}>
      <RoundedBox args={[9, 0.5, 5]} radius={0.2} position-y={0.25} castShadow receiveShadow material={clay('#fff3e2')} />
      {/* 上下車的小月台 */}
      <RoundedBox args={[3.2, 0.62, 2.2]} radius={0.15} position={[0, 0.31, 1.7]} castShadow receiveShadow material={clay('#f6a9b8')} />
      {[-1, 1].flatMap((z) =>
        [-1, 1].map((x) => (
          <mesh key={`${x}${z}`} position={[x * 2.05, 5.05, z * LEG_Z]} rotation-z={x * 0.4} castShadow material={clay('#fff3e2')}>
            <cylinderGeometry args={[0.2, 0.24, 10.9, 10]} />
          </mesh>
        )),
      )}
      <group ref={(g) => void (parts.spin = g)} position-y={HUB}>
        {[-RIM_Z, RIM_Z].map((z) => (
          <group key={z} position-z={z}>
            <mesh castShadow material={clay('#f6a9b8')}><torusGeometry args={[R, 0.2, 8, 48]} /></mesh>
            {[0, 1, 2, 3].map((i) => (
              <mesh key={i} rotation-z={(i * Math.PI) / 4} material={clay('#ffd9e0')}><cylinderGeometry args={[0.1, 0.1, R * 2, 6]} /></mesh>
            ))}
            {/* 輪框上的燈泡：晚上會亮 */}
            {bulbs.map((a, i) => (
              <mesh key={i} position={[Math.cos(a) * R, Math.sin(a) * R, z > 0 ? 0.22 : -0.22]} material={glowMats.bulb}><sphereGeometry args={[0.13, 8, 6]} /></mesh>
            ))}
          </group>
        ))}
        {/* 輪軸：兩頭接到支架頂端 */}
        <mesh rotation-x={Math.PI / 2} material={clay('#f2857c')}><cylinderGeometry args={[0.7, 0.7, RIM_Z * 2 + 0.3, 20]} /></mesh>
        <mesh rotation-x={Math.PI / 2} material={clay('#fff3e2')}><cylinderGeometry args={[0.26, 0.26, LEG_Z * 2 + 0.5, 12]} /></mesh>
        {/* 每節車廂的吊桿：橫跨兩圈輪框 */}
        {Array.from({ length: 8 }, (_, i) => {
          const a = ((i + 0.5) * Math.PI) / 4
          return (
            <mesh key={i} position={[Math.cos(a) * R, Math.sin(a) * R, 0]} rotation-x={Math.PI / 2} material={clay('#ffd08a')}>
              <cylinderGeometry args={[0.09, 0.09, RIM_Z * 2 + 0.2, 8]} />
            </mesh>
          )
        })}
        {Array.from({ length: 8 }, (_, i) => {
          const a = ((i + 0.5) * Math.PI) / 4
          return (
            <group key={i} position={[Math.cos(a) * R, Math.sin(a) * R, 0]} ref={(g) => void (parts.cabins[i] = g)}>
              <Cabin color={PASTEL[i % 5]} i={i} />
            </group>
          )
        })}
      </group>
    </group>
  )
}
/** 吊籃式車廂：矮矮的籃子、四根柱子、圓錐屋頂，貓坐進去看得到 */
function Cabin({ color, i }: { color: string; i: number }) {
  return (
    <group>
      <mesh position-y={-0.05} material={clay('#fff3e2')}><cylinderGeometry args={[0.07, 0.07, 0.3, 6]} /></mesh>
      <group ref={(g) => void (parts.roofs[i] = g)}>
        <mesh position-y={-0.3} castShadow material={clay('#fff3e2')}><coneGeometry args={[0.78, 0.42, 16]} /></mesh>
        <mesh position-y={-0.53} material={clay('#fff3e2')}><cylinderGeometry args={[0.78, 0.78, 0.05, 16]} /></mesh>
      </group>
      {/* 四根柱子：從籃子接到屋頂底下（屋頂圓錐底的半徑 0.85，柱子放在 0.6 以內） */}
      {[[-0.45, -0.36], [0.45, -0.36], [-0.45, 0.36], [0.45, 0.36]].map(([x, z], i) => (
        <mesh key={i} position={[x, -0.86, z]} material={clay('#fff3e2')}><cylinderGeometry args={[0.05, 0.05, 0.72, 6]} /></mesh>
      ))}
      <RoundedBox args={[1.6, 0.5, 1.3]} radius={0.2} position-y={CABIN_FLOOR + 0.12} castShadow material={clay(color)} />
      <RoundedBox args={[1.66, 0.1, 1.36]} radius={0.05} position-y={CABIN_FLOOR + 0.38} material={clay('#fffaf0')} />
    </group>
  )
}

/** 售票亭：圓窗小屋，屋頂上有一個小摩天輪招牌 */
function Booth() {
  const face = WHEEL_YAW
  return (
    <group position={[BOOTH.x, 0, BOOTH.z]} rotation-y={face}>
      <RoundedBox args={[1.7, 1.9, 1.7]} radius={0.3} position-y={0.95} castShadow receiveShadow material={clay('#ffd9e0')} />
      <mesh position={[0, 1.25, 0.862]} material={clay('#a9cdf0')}><circleGeometry args={[0.42, 20]} /></mesh>
      <mesh position={[0, 1.25, 0.868]} material={clay('#fffaf0')}><ringGeometry args={[0.42, 0.52, 24]} /></mesh>
      <RoundedBox args={[1.2, 0.12, 0.45]} radius={0.05} position={[0, 0.82, 0.98]} castShadow material={clay('#fff3e2')} />
      {/* 四角屋頂轉 45° 才會和方形屋身對齊；屋簷稍微超出屋身 */}
      <mesh position-y={2.35} rotation-y={Math.PI / 4} castShadow material={clay('#f2857c')}><coneGeometry args={[1.45, 1, 4]} /></mesh>
      <group position-y={3.25}>
        <mesh material={clay('#ffd08a')}><torusGeometry args={[0.42, 0.06, 6, 20]} /></mesh>
        {[0, 1, 2, 3].map((i) => (
          <mesh key={i} position={[Math.cos((i * Math.PI) / 2) * 0.42, Math.sin((i * Math.PI) / 2) * 0.42, 0]} material={clay(PASTEL[i])}><sphereGeometry args={[0.11, 10, 8]} /></mesh>
        ))}
        <mesh position-y={-0.5} material={clay('#fff3e2')}><cylinderGeometry args={[0.04, 0.04, 0.5, 6]} /></mesh>
      </group>
    </group>
  )
}

// ---------- 旋轉木馬 ----------
const MOUNTS = 6
/** 頂棚底板的高度：中柱和每根竿子都接到這裡 */
const ROOF_Y = 3.55
function Mount({ kind, color }: { kind: number; color: string }) {
  if (kind === 1)
    // 小魚
    return (
      <group>
        <mesh scale={[0.42, 0.34, 0.62]} castShadow material={clay(color)}><sphereGeometry args={[1, 16, 12]} /></mesh>
        <mesh position-z={-0.68} rotation-x={-Math.PI / 2} scale={[1, 1, 0.45]} material={clay(color)}><coneGeometry args={[0.3, 0.4, 4]} /></mesh>
        {[-1, 1].map((s) => <mesh key={s} position={[s * 0.3, 0.1, 0.38]} material={clay('#5a4636')}><sphereGeometry args={[0.05, 8, 6]} /></mesh>)}
      </group>
    )
  if (kind === 2)
    // 甜甜圈
    return (
      <group>
        <mesh rotation-x={Math.PI / 2} castShadow material={clay('#e8c08e')}><torusGeometry args={[0.36, 0.2, 10, 20]} /></mesh>
        <mesh position-y={0.06} rotation-x={Math.PI / 2} material={clay(color)}><torusGeometry args={[0.36, 0.17, 8, 20]} /></mesh>
      </group>
    )
  // 圓滾滾的貓
  return (
    <group>
      <mesh scale={[0.42, 0.38, 0.6]} castShadow material={clay(color)}><sphereGeometry args={[1, 16, 12]} /></mesh>
      <mesh position={[0, 0.28, 0.5]} castShadow material={clay(color)}><sphereGeometry args={[0.3, 14, 10]} /></mesh>
      {[-1, 1].map((s) => <mesh key={s} position={[s * 0.15, 0.55, 0.5]} material={clay(color)}><coneGeometry args={[0.09, 0.18, 4]} /></mesh>)}
      <mesh position={[0, 0.2, -0.62]} rotation-x={-0.9} material={clay(color)}><cylinderGeometry args={[0.05, 0.05, 0.45, 6]} /></mesh>
    </group>
  )
}
function Carousel() {
  useFrame(({ clock }, dt) => {
    const t = parts.turn
    if (!t) return
    t.rotation.y += Math.min(dt, 0.05) * CAROUSEL_SPEED
    if (parts.roof) parts.roof.visible = ride?.kind !== 'carousel'
    parts.mounts.forEach((m, i) => {
      if (m) m.position.y = 0.95 + Math.sin(clock.elapsedTime * 2.2 + i * 1.3) * 0.22
    })
  })
  const rim = useMemo(() => Array.from({ length: 16 }, (_, i) => (i / 16) * Math.PI * 2), [])
  return (
    <group position={[CAROUSEL.x, 0, CAROUSEL.z]}>
      <mesh position-y={0.12} receiveShadow castShadow material={clay('#fff3e2')}><cylinderGeometry args={[CAROUSEL.r + 0.15, CAROUSEL.r + 0.25, 0.24, 36]} /></mesh>
      <group ref={(g) => void (parts.turn = g)}>
        <mesh position-y={0.32} receiveShadow castShadow material={clay('#ffd9e0')}><cylinderGeometry args={[CAROUSEL.r, CAROUSEL.r, 0.18, 36]} /></mesh>
        <mesh position-y={(0.41 + ROOF_Y) / 2} castShadow material={clay('#fff3e2')}><cylinderGeometry args={[0.34, 0.4, ROOF_Y - 0.41, 14]} /></mesh>
        {/* 頂棚：底板接住中柱和每根竿子，一圈粉色裙邊掛著燈泡和小波浪花邊，上面是粉白相間的圓錐屋頂。
            坐上去的時候整個藏起來，才看得到貓 */}
        {/* 頂架：一圈圓環把每根竿子的頂端連起來，再用橫桿接到中柱；頂棚藏起來時也不會有懸空的竿子 */}
        <mesh position-y={ROOF_Y} rotation-x={Math.PI / 2} material={clay('#ffd08a')}><torusGeometry args={[2.3, 0.07, 8, 48]} /></mesh>
        {Array.from({ length: MOUNTS }, (_, i) => {
          const a = (i / MOUNTS) * Math.PI * 2
          return (
            <group key={`f${i}`}>
              <mesh position={[Math.cos(a) * 1.32, ROOF_Y, Math.sin(a) * 1.32]} rotation-y={-a} rotation-z={Math.PI / 2} material={clay('#ffd08a')}>
                <cylinderGeometry args={[0.05, 0.05, 1.96, 6]} />
              </mesh>
              <mesh position={[Math.cos(a) * 2.3, ROOF_Y, Math.sin(a) * 2.3]} material={clay('#ffd08a')}><sphereGeometry args={[0.1, 10, 8]} /></mesh>
            </group>
          )
        })}
        <mesh position-y={ROOF_Y} material={clay('#fff3e2')}><cylinderGeometry args={[0.42, 0.42, 0.2, 14]} /></mesh>
        <group ref={(g) => void (parts.roof = g)}>
          <mesh position-y={ROOF_Y} material={clay('#fff3e2')}><cylinderGeometry args={[CAROUSEL.r + 0.2, CAROUSEL.r + 0.2, 0.16, 36]} /></mesh>
          <mesh position-y={ROOF_Y + 0.29} castShadow material={clay('#f6a9b8')}><cylinderGeometry args={[CAROUSEL.r + 0.3, CAROUSEL.r + 0.3, 0.42, 36]} /></mesh>
          {rim.map((a, i) => (
            <mesh key={`s${i}`} position={[Math.cos(a + Math.PI / 16) * (CAROUSEL.r + 0.16), ROOF_Y + 0.06, Math.sin(a + Math.PI / 16) * (CAROUSEL.r + 0.16)]} scale={[1, 0.7, 1]} material={clay(i % 2 ? '#fffaf0' : '#ffd9e0')}>
              <sphereGeometry args={[0.3, 12, 8]} />
            </mesh>
          ))}
          {rim.map((a, i) => (
            <mesh key={`b${i}`} position={[Math.cos(a) * (CAROUSEL.r + 0.32), ROOF_Y + 0.29, Math.sin(a) * (CAROUSEL.r + 0.32)]} material={i % 2 ? glowMats.bulb : clay(PASTEL[(i / 2) % 5])}>
              <sphereGeometry args={[0.13, 10, 8]} />
            </mesh>
          ))}
          {Array.from({ length: 12 }, (_, i) => (
            <mesh key={`w${i}`} position-y={ROOF_Y + 0.5 + 0.75} castShadow material={clay(i % 2 ? '#fffaf0' : '#f6a9b8')}>
              <coneGeometry args={[CAROUSEL.r + 0.45, 1.5, 3, 1, false, (i / 12) * Math.PI * 2, Math.PI / 6]} />
            </mesh>
          ))}
          <mesh position-y={ROOF_Y + 2.15} material={clay('#fff3e2')}><cylinderGeometry args={[0.05, 0.05, 0.4, 6]} /></mesh>
          <mesh position-y={ROOF_Y + 2.4} material={clay('#ffd08a')}><sphereGeometry args={[0.2, 12, 10]} /></mesh>
        </group>
        {Array.from({ length: MOUNTS }, (_, i) => {
          const a = (i / MOUNTS) * Math.PI * 2
          const x = Math.cos(a) * 2.3
          const z = Math.sin(a) * 2.3
          return (
            <group key={i}>
              <mesh position={[x, (0.41 + ROOF_Y) / 2, z]} material={clay('#ffd08a')}><cylinderGeometry args={[0.05, 0.05, ROOF_Y - 0.41, 6]} /></mesh>
              {/* 坐騎面向前進方向（切線） */}
              <group ref={(g) => void (parts.mounts[i] = g)} position={[x, 0.95, z]} rotation-y={Math.atan2(z, -x)}>
                <Mount kind={i % 3} color={PASTEL[(i + 1) % 5]} />
              </group>
            </group>
          )
        })}
      </group>
    </group>
  )
}

// ---------- 點心攤車 ----------
const AWN_Y = 3.0
const AWN_TILT = 0.22
function SnackCart() {
  return (
    <group position={[CART.x, 0, CART.z]}>
      <RoundedBox args={[2.6, 1, 1.2]} radius={0.2} position-y={0.85} castShadow receiveShadow material={clay('#a9dcc9')} />
      <RoundedBox args={[2.75, 0.12, 1.35]} radius={0.05} position-y={1.4} castShadow material={clay('#fffaf0')} />
      {/* 四個輪子：直立、貼著車身前後兩面，輪軸穿過車身 */}
      {[-1, 1].flatMap((s) =>
        [-1, 1].map((f) => (
          <group key={`${s}${f}`} position={[s * 0.85, 0.32, f * 0.66]}>
            <mesh castShadow material={clay('#f2857c')}><torusGeometry args={[0.22, 0.08, 8, 18]} /></mesh>
            <mesh rotation-x={Math.PI / 2} material={clay('#fff3e2')}><cylinderGeometry args={[0.11, 0.11, 0.12, 10]} /></mesh>
          </group>
        )),
      )}
      <mesh position-y={0.32} rotation-x={Math.PI / 2} material={clay('#fff3e2')}><cylinderGeometry args={[0.05, 0.05, 1.3, 6]} /></mesh>
      {/* 四根柱子從檯面撐到遮陽篷底下（篷子往 +z 斜下去，每根長度不同） */}
      {[-1, 1].flatMap((s) =>
        [-0.5, 0.5].map((z) => {
          const top = AWN_Y - Math.sin(AWN_TILT) * z - 0.05
          return (
            <mesh key={`${s}${z}`} position={[s * 1.2, (1.46 + top) / 2, z]} material={clay('#fff3e2')}>
              <cylinderGeometry args={[0.05, 0.05, top - 1.46, 6]} />
            </mesh>
          )
        }),
      )}
      {Array.from({ length: 6 }, (_, i) => (
        <RoundedBox key={i} args={[0.47, 0.1, 1.6]} radius={0.04} position={[(i - 2.5) * 0.46, AWN_Y, 0]} rotation-x={AWN_TILT} castShadow material={clay(i % 2 ? '#fffaf0' : '#f6a9b8')} />
      ))}
      {/* 招牌：三朵棉花糖、一桶爆米花 */}
      {['#f6a9b8', '#ffd08a', '#a9cdf0'].map((c, i) => (
        <group key={c} position={[-0.75 + i * 0.32, 1.46, -0.15 + (i % 2) * 0.2]}>
          <mesh position-y={0.25} material={clay('#fff3e2')}><cylinderGeometry args={[0.025, 0.025, 0.5, 6]} /></mesh>
          <mesh position-y={0.62} castShadow material={clay(c)}><sphereGeometry args={[0.24, 14, 10]} /></mesh>
        </group>
      ))}
      <group position={[0.75, 1.46, 0.05]}>
        <mesh position-y={0.25} castShadow material={clay('#f2857c')}><cylinderGeometry args={[0.24, 0.18, 0.5, 12]} /></mesh>
        {[[0, 0.55, 0], [0.1, 0.58, 0.08], [-0.1, 0.57, -0.05], [0.04, 0.66, -0.06]].map(([x, y, z], i) => (
          <mesh key={i} position={[x, y, z]} material={clay('#fff6d8')}><sphereGeometry args={[0.1, 8, 6]} /></mesh>
        ))}
      </group>
    </group>
  )
}

/** 整個小樂園（摩天輪、售票亭、旋轉木馬、點心車），廣場地面另外放進 Merged */
export function FunPark() {
  return (
    <>
      <FerrisWheel />
      <Carousel />
      <RideController />
    </>
  )
}
/** 不會動的部分：可以合併繪製 */
export function FunParkStatic() {
  return (
    <>
      <mesh rotation-x={-Math.PI / 2} position={[FUN_PLAZA.x, 0.02, FUN_PLAZA.z]} receiveShadow material={clay('#fbe8d6')}>
        <circleGeometry args={[FUN_PLAZA.r, 48]} />
      </mesh>
      <Booth />
      <SnackCart />
    </>
  )
}
