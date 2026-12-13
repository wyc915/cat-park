import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import type { CatLook } from '../data/cat'
import { buildCat } from './buildCat'

export interface CatMotion {
  speed: number // 0~1 走路速度
  sitting?: boolean
}

interface Props {
  look: CatLook
  motion?: { current: CatMotion }
  scale?: number
}

export function CatModel({ look, motion, scale = 1 }: Props) {
  const rig = useMemo(() => buildCat(look), [look.breed, look.pattern, look.color1, look.color2, look.eye])
  useEffect(() => () => rig.dispose(), [rig])
  const phase = useRef(Math.random() * 10)
  const seed = useRef(Math.random() * 100)

  useFrame((state, dt) => {
    const m = motion?.current ?? { speed: 0 }
    const t = state.clock.elapsedTime + seed.current
    phase.current += dt * (4 + m.speed * 9)
    const sw = Math.sin(phase.current) * 0.7 * m.speed
    rig.legs[0].rotation.x = sw
    rig.legs[3].rotation.x = sw
    rig.legs[1].rotation.x = -sw
    rig.legs[2].rotation.x = -sw
    rig.body.position.y = rig.body.userData.baseY ?? (rig.body.userData.baseY = rig.body.position.y)
    rig.body.position.y += Math.abs(Math.cos(phase.current)) * 0.03 * m.speed + Math.sin(t * 2) * 0.004
    rig.tail.rotation.z = Math.sin(t * 2.2) * 0.35 * (1 - m.speed * 0.5)
    rig.tail.rotation.x = -0.1 + Math.sin(t * 1.3) * 0.08
    rig.head.rotation.z = Math.sin(t * 0.7) * 0.06 * (1 - m.speed)
    rig.head.rotation.x = Math.sin(t * 0.9) * 0.04
  })

  return <primitive object={rig.root} scale={scale} />
}
