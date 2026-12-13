import { useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { CatModel, type CatMotion } from '../cat/CatModel'
import { useCreator } from '../store/creator'
import { tm, Flowers } from './common/Props'

export function CreatorScene() {
  const look = useCreator((s) => s.look)
  const spin = useRef<THREE.Group>(null)
  const motion = useRef<CatMotion>({ speed: 0 })
  const { camera, size } = useThree()
  const drag = useRef<{ x: number; v: number } | null>(null)
  const vel = useRef(0.4)

  useFrame((_, dt) => {
    const portrait = size.width < size.height
    // 直式畫面時，貓放在上半部（下半部是選單）
    camera.position.set(0, portrait ? 0.6 : 1.6, portrait ? 5.2 : 4.6)
    camera.lookAt(portrait ? 0 : 1.0, portrait ? -0.35 : 0.5, 0)
    if (spin.current) {
      if (!drag.current) vel.current += (0.4 - vel.current) * Math.min(1, dt * 1.5)
      spin.current.rotation.y += vel.current * dt
    }
  })

  return (
    <>
      <color attach="background" args={['#f6ead7']} />
      <hemisphereLight args={['#fff6e8', '#d8c0a8', 1.6]} />
      <directionalLight position={[2, 5, 4]} intensity={1.8} castShadow shadow-mapSize={[1024, 1024]} />
      <group
        position={[0, size.width < size.height ? 0.35 : 0, 0]}
        onPointerDown={(e) => {
          drag.current = { x: e.clientX, v: 0 }
          ;(e.target as Element | null)?.setPointerCapture?.(e.pointerId)
        }}
        onPointerMove={(e) => {
          if (!drag.current || !spin.current) return
          const dx = e.clientX - drag.current.x
          drag.current.x = e.clientX
          spin.current.rotation.y += dx * 0.012
          vel.current = dx * 0.6
        }}
        onPointerUp={() => (drag.current = null)}
        onPointerLeave={() => (drag.current = null)}
      >
        {/* 圓形展示台 */}
        <mesh position-y={-0.08} receiveShadow material={tm('#e9cfae')}>
          <cylinderGeometry args={[1.1, 1.15, 0.16, 40]} />
        </mesh>
        <mesh position-y={0.005} rotation-x={-Math.PI / 2} receiveShadow material={tm('#f4dfc2')}>
          <circleGeometry args={[0.95, 40]} />
        </mesh>
        <group ref={spin} rotation-y={0.5}>
          <CatModel look={look} motion={motion} scale={1.3} />
        </group>
        <Flowers x={-0.75} z={0.55} n={4} seed={7} />
        {/* 透明的大圓盤，方便拖曳旋轉 */}
        <mesh position-y={0.7}>
          <cylinderGeometry args={[1.2, 1.2, 1.8, 12]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} />
        </mesh>
      </group>
    </>
  )
}
