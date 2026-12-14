import { RoundedBox } from '@react-three/drei'
import { tm } from '../common/Props'

export function Counter({ x, z, w, d = 0.9, color = '#a8724e', top = '#f1e2c8' }: { x: number; z: number; w: number; d?: number; color?: string; top?: string }) {
  return (
    <group position={[x, 0, z]}>
      <RoundedBox args={[w, 0.95, d]} radius={0.06} position-y={0.475} castShadow receiveShadow material={tm(color)} />
      <RoundedBox args={[w + 0.12, 0.08, d + 0.12]} radius={0.03} position-y={0.98} castShadow material={tm(top)} />
    </group>
  )
}

export function RoundTable({ x, z, color = '#d9a777' }: { x: number; z: number; color?: string }) {
  return (
    <group position={[x, 0, z]}>
      <mesh position-y={0.36} castShadow material={tm('#6a5244')}>
        <cylinderGeometry args={[0.06, 0.2, 0.72, 10]} />
      </mesh>
      <mesh position-y={0.74} castShadow receiveShadow material={tm(color)}>
        <cylinderGeometry args={[0.55, 0.55, 0.07, 24]} />
      </mesh>
    </group>
  )
}

export function Stool({ x, z, color = '#e8846b' }: { x: number; z: number; color?: string }) {
  return (
    <group position={[x, 0, z]}>
      <mesh position-y={0.22} material={tm('#6a5244')}>
        <cylinderGeometry args={[0.04, 0.12, 0.44, 8]} />
      </mesh>
      <mesh position-y={0.47} castShadow material={tm(color)}>
        <cylinderGeometry args={[0.22, 0.22, 0.09, 16]} />
      </mesh>
    </group>
  )
}

export function Mug({ x, y, z, color = '#ffffff' }: { x: number; y: number; z: number; color?: string }) {
  return (
    <group position={[x, y, z]}>
      <mesh position-y={0.07} castShadow material={tm(color)}>
        <cylinderGeometry args={[0.07, 0.06, 0.14, 12]} />
      </mesh>
      {/* 咖啡表面要比杯口高一點，兩個面重疊在同一高度會互相搶著畫而閃爍 */}
      <mesh position-y={0.144} material={tm('#6b4232')}>
        <cylinderGeometry args={[0.062, 0.062, 0.008, 12]} />
      </mesh>
    </group>
  )
}

export function Pot({ x, z, s = 1 }: { x: number; z: number; s?: number }) {
  return (
    <group position={[x, 0, z]} scale={s}>
      <mesh position-y={0.2} castShadow material={tm('#d27c5a')}>
        <cylinderGeometry args={[0.24, 0.18, 0.4, 12]} />
      </mesh>
      <mesh position-y={0.7} castShadow material={tm('#6fb86a')}>
        <sphereGeometry args={[0.38, 12, 10]} />
      </mesh>
      <mesh position={[0.15, 0.95, 0.05]} castShadow material={tm('#86c46f')}>
        <sphereGeometry args={[0.24, 10, 8]} />
      </mesh>
    </group>
  )
}

export function Shelf({ x, z, w = 2.4, h = 1.8, rot = 0, colors }: { x: number; z: number; w?: number; h?: number; rot?: number; colors: string[] }) {
  const rows = 3
  return (
    <group position={[x, 0, z]} rotation-y={rot}>
      <RoundedBox args={[w, h, 0.6]} radius={0.04} position-y={h / 2} castShadow receiveShadow material={tm('#e8e2d6')} />
      {Array.from({ length: rows }, (_, r) =>
        Array.from({ length: 6 }, (_, i) => (
          <RoundedBox
            key={`${r}-${i}`}
            args={[w / 7.5, 0.28, 0.2]}
            radius={0.03}
            position={[-w / 2 + (i + 0.75) * (w / 6.3), 0.3 + r * (h / rows), 0.28]}
            material={tm(colors[(r * 6 + i) % colors.length])}
          />
        )),
      )}
    </group>
  )
}
