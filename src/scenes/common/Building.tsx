import { useMemo } from 'react'
import { RoundedBox } from '@react-three/drei'
import * as THREE from 'three'
import { tm, Sign } from './Props'
import { glowMats } from './SceneLighting'

export interface BuildingStyle {
  w: number
  d: number
  h: number
  wall: string
  roof: string
  trim: string
  door: string
  sign: string
  signBg: string
  signFg: string
  awning?: [string, string]
  chimney?: boolean
}

function stripeTexture(a: string, b: string) {
  const c = document.createElement('canvas')
  c.width = 128
  c.height = 8
  const g = c.getContext('2d')!
  for (let i = 0; i < 8; i++) {
    g.fillStyle = i % 2 ? b : a
    g.fillRect(i * 16, 0, 16, 8)
  }
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  return t
}

export function Building({ x, z, s, scale = 1 }: { x: number; z: number; s: BuildingStyle; scale?: number }) {
  const awningTex = useMemo(() => (s.awning ? stripeTexture(s.awning[0], s.awning[1]) : null), [s.awning])
  const front = s.d / 2
  const roofR = (s.d + 0.6) / Math.sqrt(3)
  return (
    <group position={[x, 0, z]} scale={scale}>
      {/* 地基 */}
      <RoundedBox args={[s.w + 0.3, 0.25, s.d + 0.3]} radius={0.08} position-y={0.12} receiveShadow material={tm(s.trim)} />
      {/* 牆 */}
      <RoundedBox args={[s.w, s.h, s.d]} radius={0.18} smoothness={3} position-y={s.h / 2 + 0.2} castShadow receiveShadow material={tm(s.wall)} />
      {/* 三角屋頂（三稜柱） */}
      <group position-y={s.h + 0.2 + roofR * 0.5 - 0.05} rotation-x={-Math.PI / 2}>
        <mesh rotation-z={Math.PI / 2} castShadow material={tm(s.roof)}>
          <cylinderGeometry args={[roofR, roofR, s.w + 0.5, 3, 1]} />
        </mesh>
      </group>
      {s.chimney && (
        <RoundedBox args={[0.5, 1.1, 0.5]} radius={0.06} position={[s.w * 0.28, s.h + 1.1, -0.3]} castShadow material={tm('#b07a5a')} />
      )}
      {/* 門 */}
      <RoundedBox args={[1.1, 1.7, 0.16]} radius={0.06} position={[0, 1.05, front + 0.02]} castShadow material={tm(s.door)} />
      <mesh position={[0.35, 1.0, front + 0.12]} material={tm('#f4d37a')}>
        <sphereGeometry args={[0.06, 8, 6]} />
      </mesh>
      {/* 門前地墊 */}
      <mesh position={[0, 0.27, front + 0.6]} rotation-x={-Math.PI / 2} receiveShadow material={tm('#c46a5a')}>
        <planeGeometry args={[1.2, 0.7]} />
      </mesh>
      {/* 窗戶 */}
      {[-1, 1].map((sx) => (
        <group key={sx} position={[sx * (s.w / 2 - 1.1), s.h * 0.55 + 0.25, front + 0.02]}>
          <RoundedBox args={[1.2, 1.0, 0.12]} radius={0.05} material={tm(s.trim)} />
          <mesh position-z={0.07} material={glowMats.window}>
            <planeGeometry args={[1.0, 0.8]} />
          </mesh>
          <mesh position-z={0.075} material={tm(s.trim)}>
            <planeGeometry args={[0.06, 0.8]} />
          </mesh>
        </group>
      ))}
      {/* 遮雨棚 */}
      {awningTex && (
        <mesh position={[0, 2.3, front + 0.4]} rotation-x={0.6} castShadow>
          <planeGeometry args={[1.9, 0.9]} />
          <meshToonMaterial map={awningTex} side={THREE.DoubleSide} />
        </mesh>
      )}
      {/* 招牌：貼在前面的屋簷斜面上，從遠景鏡頭也看得清楚 */}
      <Sign
        text={s.sign}
        bg={s.signBg}
        fg={s.signFg}
        position={[0, s.h + 0.2 + roofR * 0.5 - 0.05 + roofR * 0.22 + 0.5 * 0.1, (front + 0.3) * 0.5 + 0.866 * 0.1 + 0.05]}
        rotation={[-Math.PI / 6, 0, 0]}
        width={Math.min(s.w * 0.8, 4.6)}
      />
    </group>
  )
}
