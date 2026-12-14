import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import type { CatLook } from '../data/cat'
import type { WearSlot } from '../data/items'
import { buildCat } from './buildCat'
import { buildAccessory } from './accessories'
import { useQuality } from '../systems/quality'
import type * as THREE from 'three'

export type Pose = 'stand' | 'sit' | 'sleep'
export interface CatMotion {
  speed: number // 0~1 走路速度
  pose?: Pose
}

interface Props {
  look: CatLook
  wear?: Partial<Record<WearSlot, string>>
  motion?: { current: CatMotion }
  scale?: number
}

export function CatModel({ look, wear, motion, scale = 1 }: Props) {
  const rig = useMemo(() => buildCat(look), [look.breed, look.pattern, look.color1, look.color2, look.eye])
  useEffect(() => () => rig.dispose(), [rig])

  // 中低畫質時貓不投射即時陰影（地上有圓形陰影代替），省下大量繪製
  const catShadows = useQuality().catShadows

  // 配件
  const hat = wear?.hat
  const neck = wear?.neck
  const face = wear?.face
  useEffect(() => {
    const parts: { slot: WearSlot; id: string }[] = []
    if (hat) parts.push({ slot: 'hat', id: hat })
    if (neck) parts.push({ slot: 'neck', id: neck })
    if (face) parts.push({ slot: 'face', id: face })
    const built = parts.map((p) => {
      const a = buildAccessory(p.id)
      rig.anchors[p.slot].add(a.obj)
      return { ...a, slot: p.slot }
    })
    rig.root.traverse((o) => {
      if ((o as THREE.Mesh).isMesh) o.castShadow = catShadows
    })
    return () => built.forEach((b) => (rig.anchors[b.slot].remove(b.obj), b.dispose()))
  }, [rig, hat, neck, face, catShadows])

  const phase = useRef(Math.random() * 10)
  const seed = useRef(Math.random() * 100)
  const w = useRef({ sit: 0, sleep: 0 })
  const blink = useRef({ next: 2 + Math.random() * 3, t: 0 })

  useFrame((state, rawDt) => {
    const dt = Math.min(rawDt, 0.05)
    const m = motion?.current ?? { speed: 0 }
    const t = state.clock.elapsedTime + seed.current
    const pose = m.speed > 0.05 ? 'stand' : m.pose ?? 'stand'
    const k = Math.min(1, dt * 5)
    w.current.sit += ((pose === 'sit' ? 1 : 0) - w.current.sit) * k
    w.current.sleep += ((pose === 'sleep' ? 1 : 0) - w.current.sleep) * k
    const { sit, sleep } = w.current
    const still = 1 - Math.max(sit, sleep)

    phase.current += dt * (4 + m.speed * 9)
    const sw = Math.sin(phase.current) * 0.7 * m.speed
    rig.legs[0].rotation.x = sw
    rig.legs[1].rotation.x = -sw
    rig.legs[2].rotation.x = -sw * still - 1.25 * sit
    rig.legs[3].rotation.x = sw * still - 1.25 * sit
    const legScale = 1 - 0.7 * sleep
    for (const l of rig.legs) l.scale.y = legScale

    const baseY = rig.body.userData.baseY ?? (rig.body.userData.baseY = rig.body.position.y)
    const breath = Math.sin(t * (sleep > 0.5 ? 1.2 : 2)) * (sleep > 0.5 ? 0.008 : 0.004)
    rig.body.position.y = baseY + Math.abs(Math.cos(phase.current)) * 0.03 * m.speed + breath - 0.05 * sit - (rig.legH + 0.06) * 0.75 * sleep
    rig.body.rotation.x = -0.38 * sit
    rig.tail.rotation.z = Math.sin(t * (sleep > 0.5 ? 0.6 : 2.2)) * 0.35 * (1 - m.speed * 0.5) * (1 - sleep * 0.7)
    rig.tail.rotation.x = -0.1 + Math.sin(t * 1.3) * 0.08 + 0.9 * sleep
    rig.head.rotation.z = Math.sin(t * 0.7) * 0.06 * (1 - m.speed)
    rig.head.rotation.x = Math.sin(t * 0.9) * 0.04 + 0.32 * sit + 0.28 * sleep

    // 眨眼；睡覺時閉眼
    const b = blink.current
    b.next -= dt
    let open = 1
    if (b.next < 0) {
      b.t += dt
      open = Math.abs(b.t - 0.07) / 0.07
      if (b.t > 0.14) {
        b.t = 0
        b.next = 2.5 + Math.random() * 3.5
      }
    }
    const eyeY = Math.max(0.08, Math.min(open, 1 - sleep))
    for (const e of rig.eyes) e.scale.y = eyeY
  })

  return <primitive object={rig.root} scale={scale} />
}
