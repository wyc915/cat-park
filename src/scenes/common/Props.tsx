import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { RoundedBox } from '@react-three/drei'
import * as THREE from 'three'
import { toonMat, signTexture } from './materials'
import { glowMats } from './SceneLighting'

/** 依顏色快取卡通材質，避免重複建立 */
const matCache = new Map<string, THREE.MeshToonMaterial>()
export function tm(color: string) {
  let m = matCache.get(color)
  if (!m) {
    m = toonMat(color)
    matCache.set(color, m)
  }
  return m
}

export function Tree({ x, z, s = 1, color = '#7cbf6a' }: { x: number; z: number; s?: number; color?: string }) {
  return (
    <group position={[x, 0, z]} scale={s}>
      <mesh position-y={0.55} castShadow material={tm('#9a6b4a')}>
        <cylinderGeometry args={[0.13, 0.18, 1.1, 8]} />
      </mesh>
      <mesh position-y={1.55} castShadow material={tm(color)}>
        <sphereGeometry args={[0.8, 14, 10]} />
      </mesh>
      <mesh position={[0.35, 1.25, 0.3]} castShadow material={tm(color)}>
        <sphereGeometry args={[0.5, 12, 8]} />
      </mesh>
      <mesh position={[-0.35, 1.35, -0.2]} castShadow material={tm(color)}>
        <sphereGeometry args={[0.55, 12, 8]} />
      </mesh>
    </group>
  )
}

export function Bush({ x, z, color = '#86c46f' }: { x: number; z: number; color?: string }) {
  return (
    <group position={[x, 0, z]}>
      <mesh position-y={0.28} castShadow material={tm(color)} scale={[1.2, 0.8, 1]}>
        <sphereGeometry args={[0.38, 12, 8]} />
      </mesh>
      <mesh position={[0.3, 0.22, 0.1]} castShadow material={tm(color)}>
        <sphereGeometry args={[0.26, 10, 8]} />
      </mesh>
    </group>
  )
}

const FLOWER_COLORS = ['#f59ab0', '#ffd56b', '#ffffff', '#b99cf0', '#ff9c6b']
export function Flowers({ x, z, n = 6, seed = 1 }: { x: number; z: number; n?: number; seed?: number }) {
  const items = useMemo(() => {
    const r = (i: number) => {
      const s = Math.sin((seed + i) * 91.7) * 1000
      return s - Math.floor(s)
    }
    return Array.from({ length: n }, (_, i) => ({
      x: (r(i) - 0.5) * 1.4,
      z: (r(i + 50) - 0.5) * 1.0,
      c: FLOWER_COLORS[Math.floor(r(i + 99) * FLOWER_COLORS.length)],
    }))
  }, [n, seed])
  return (
    <group position={[x, 0, z]}>
      {items.map((f, i) => (
        <group key={i} position={[f.x, 0, f.z]}>
          <mesh position-y={0.1} material={tm('#5fa85a')}>
            <cylinderGeometry args={[0.015, 0.015, 0.2, 4]} />
          </mesh>
          <mesh position-y={0.22} material={tm(f.c)}>
            <sphereGeometry args={[0.07, 8, 6]} />
          </mesh>
        </group>
      ))}
    </group>
  )
}

export function LampPost({ x, z }: { x: number; z: number }) {
  return (
    <group position={[x, 0, z]}>
      <mesh position-y={1.1} castShadow material={tm('#4d5a66')}>
        <cylinderGeometry args={[0.05, 0.08, 2.2, 8]} />
      </mesh>
      <mesh position-y={2.3} material={glowMats.bulb}>
        <sphereGeometry args={[0.2, 12, 10]} />
      </mesh>
      <mesh position-y={2.48} material={tm('#4d5a66')}>
        <coneGeometry args={[0.24, 0.18, 10]} />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position-y={0.03} material={glowMats.pool}>
        <circleGeometry args={[2.2, 24]} />
      </mesh>
    </group>
  )
}

export function Bench({ x, z, rot = 0 }: { x: number; z: number; rot?: number }) {
  return (
    <group position={[x, 0, z]} rotation-y={rot}>
      <RoundedBox args={[1.4, 0.1, 0.45]} radius={0.04} position-y={0.4} castShadow material={tm('#c98d5a')} />
      <RoundedBox args={[1.4, 0.35, 0.08]} radius={0.04} position={[0, 0.65, -0.2]} castShadow material={tm('#c98d5a')} />
      {[-0.55, 0.55].map((bx) => (
        <mesh key={bx} position={[bx, 0.2, 0]} material={tm('#5c5048')}>
          <boxGeometry args={[0.08, 0.4, 0.4]} />
        </mesh>
      ))}
    </group>
  )
}

export function Fountain({ x, z }: { x: number; z: number }) {
  const water = useRef<THREE.Mesh>(null)
  useFrame((s) => {
    if (water.current) water.current.position.y = 1.25 + Math.sin(s.clock.elapsedTime * 3) * 0.04
  })
  return (
    <group position={[x, 0, z]}>
      <mesh position-y={0.25} receiveShadow castShadow material={tm('#d9d2c5')}>
        <cylinderGeometry args={[1.5, 1.6, 0.5, 28]} />
      </mesh>
      <mesh position-y={0.46} material={glowMats.fountain}>
        <cylinderGeometry args={[1.3, 1.3, 0.1, 28]} />
      </mesh>
      <mesh position-y={0.8} castShadow material={tm('#d9d2c5')}>
        <cylinderGeometry args={[0.18, 0.25, 0.8, 12]} />
      </mesh>
      <mesh position-y={1.15} castShadow material={tm('#d9d2c5')}>
        <cylinderGeometry args={[0.55, 0.4, 0.14, 20]} />
      </mesh>
      <mesh ref={water} position-y={1.25} material={glowMats.fountain} userData={{ noMerge: true }}>
        <sphereGeometry args={[0.22, 14, 10]} />
      </mesh>
    </group>
  )
}

export function Fence({ from, to }: { from: [number, number]; to: [number, number] }) {
  const len = Math.hypot(to[0] - from[0], to[1] - from[1])
  const ang = Math.atan2(to[1] - from[1], to[0] - from[0])
  const n = Math.max(2, Math.round(len / 1.2))
  return (
    <group position={[from[0], 0, from[1]]} rotation-y={-ang}>
      <mesh position={[len / 2, 0.45, 0]} material={tm('#f2e6d0')}>
        <boxGeometry args={[len, 0.08, 0.06]} />
      </mesh>
      <mesh position={[len / 2, 0.25, 0]} material={tm('#f2e6d0')}>
        <boxGeometry args={[len, 0.08, 0.06]} />
      </mesh>
      {Array.from({ length: n + 1 }, (_, i) => (
        <mesh key={i} position={[(i / n) * len, 0.3, 0]} castShadow material={tm('#f7eedd')}>
          <boxGeometry args={[0.1, 0.6, 0.1]} />
        </mesh>
      ))}
    </group>
  )
}

export function Sign({ text, bg, fg, position, width = 2.2, rotation }: { text: string; bg: string; fg: string; position: [number, number, number]; width?: number; rotation?: [number, number, number] }) {
  const tex = useMemo(() => signTexture(text, bg, fg), [text, bg, fg])
  return (
    <mesh position={position} rotation={rotation}>
      <planeGeometry args={[width, width * (160 / 512)]} />
      <meshBasicMaterial map={tex} transparent toneMapped={false} />
    </mesh>
  )
}

/** 頭上的名牌 */
export function NameTag({ text, y = 1.25 }: { text: string; y?: number }) {
  const tex = useMemo(() => signTexture(text, 'rgba(255,250,240,0.92)', '#5a4636', 256, 80), [text])
  return (
    <sprite position-y={y} scale={[0.9, 0.28, 1]}>
      <spriteMaterial map={tex} transparent depthWrite={false} toneMapped={false} />
    </sprite>
  )
}
