// 麻糬卡丁車：圓胖車身、開放座艙，車頭有貓掌圓牌。車頭朝 +z
import { useLayoutEffect, useMemo, useRef } from 'react'
import { RoundedBox } from '@react-three/drei'
import * as THREE from 'three'
import { CatModel, type CatMotion } from '../../cat/CatModel'
import type { CatLook } from '../../data/cat'
import type { WearSlot } from '../../data/items'
import { clay } from '../common/Building'
import { Merged } from '../common/Merged'
import { signTexture } from '../common/materials'

const shade = (c: string, k: number) => `#${new THREE.Color(c).multiplyScalar(k).getHexString()}`

function Wheel({ x, z, r, w }: { x: number; z: number; r: number; w: number }) {
  return (
    <group position={[x, r, z]} rotation-z={Math.PI / 2}>
      <mesh castShadow material={clay('#6f6770')}><cylinderGeometry args={[r, r, w, 20]} /></mesh>
      <mesh material={clay('#fff3e2')}><cylinderGeometry args={[r * 0.55, r * 0.55, w + 0.04, 16]} /></mesh>
    </group>
  )
}

/** 影子車：整台半透明 */
const GHOST = new THREE.MeshStandardMaterial({ color: '#dff0ff', transparent: true, opacity: 0.38, depthWrite: false, roughness: 1 })

export function Kart({ color, no, look, wear }: { color: string; no?: number; look?: CatLook; wear?: Partial<Record<WearSlot, string>> }) {
  const motion = useRef<CatMotion>({ speed: 0, pose: 'sit' })
  const helmet = useMemo(() => ({ ...wear, hat: `raceHelmet:${color}` }), [wear, color])
  return (
    <group>
      <Merged key={`${color}${no}`}><KartBody color={color} no={no} /></Merged>
      {look && (
        <group position={[0, 0.5, 0]} scale={1.05}>
          <CatModel look={look} wear={helmet} motion={motion} />
        </group>
      )}
    </group>
  )
}

export function GhostKart() {
  const g = useRef<THREE.Group>(null)
  useLayoutEffect(() => {
    g.current?.traverse((o) => {
      const m = o as THREE.Mesh
      if (!m.isMesh) return
      m.material = GHOST
      m.castShadow = false
    })
  }, [])
  return <group ref={g}><KartBody color="#ffffff" /></group>
}

function KartBody({ color, no }: { color: string; no?: number }) {
  const dark = shade(color, 0.82)
  const plate = useMemo(() => (no ? signTexture(String(no), '#fffaf0', '#5a4636', 128, 128) : null), [no])
  useLayoutEffect(() => () => plate?.dispose(), [plate])
  return (
    <group>
      {/* 椅背後面的車號牌 */}
      {plate && (
        <mesh position={[0, 0.98, -0.85]} rotation={[0.16, Math.PI, 0]}>
          <planeGeometry args={[0.34, 0.34]} />
          <meshBasicMaterial map={plate} toneMapped={false} transparent />
        </mesh>
      )}
      {/* 底盤一圈奶油色防撞條 */}
      <RoundedBox args={[1.28, 0.2, 2.14]} radius={0.1} position-y={0.3} castShadow material={clay('#fff3e2')} />
      <RoundedBox args={[1.12, 0.36, 1.96]} radius={0.17} smoothness={4} position-y={0.46} castShadow material={clay(color)} />
      {/* 圓車頭與貓掌牌 */}
      <mesh position={[0, 0.54, 0.74]} scale={[0.52, 0.3, 0.46]} castShadow material={clay(color)}><sphereGeometry args={[1, 24, 16]} /></mesh>
      <group position={[0, 0.66, 1.08]} rotation-x={-0.5}>
        <mesh rotation-x={Math.PI / 2} material={clay('#fffaf0')}><cylinderGeometry args={[0.2, 0.2, 0.05, 24]} /></mesh>
        <mesh position={[0, -0.04, 0.03]} scale={[0.09, 0.07, 0.02]} material={clay(dark)}><sphereGeometry args={[1, 12, 8]} /></mesh>
        {[-0.1, -0.035, 0.035, 0.1].map((x) => (
          <mesh key={x} position={[x, 0.08 - Math.abs(x) * 0.45, 0.03]} scale={[0.028, 0.034, 0.02]} material={clay(dark)}><sphereGeometry args={[1, 10, 8]} /></mesh>
        ))}
      </group>
      {/* 車頭燈與側箱 */}
      {[-1, 1].map((s) => (
        <group key={s}>
          <mesh position={[s * 0.4, 0.6, 0.94]} material={clay('#fff0b8')}><sphereGeometry args={[0.1, 14, 10]} /></mesh>
          <RoundedBox args={[0.24, 0.3, 0.95]} radius={0.11} position={[s * 0.6, 0.48, -0.06]} castShadow material={clay(dark)} />
        </group>
      ))}
      {/* 座椅靠背、引擎與排氣管 */}
      <RoundedBox args={[0.84, 0.5, 0.2]} radius={0.1} position={[0, 0.82, -0.7]} rotation-x={-0.16} castShadow material={clay('#fff3e2')} />
      <RoundedBox args={[0.74, 0.36, 0.4]} radius={0.1} position={[0, 0.72, -0.96]} castShadow material={clay('#b9b2bd')} />
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * 0.24, 0.64, -1.2]} rotation-x={Math.PI / 2} material={clay('#8d8693')}><cylinderGeometry args={[0.075, 0.09, 0.24, 12]} /></mesh>
      ))}
      {/* 方向盤 */}
      <mesh position={[0, 0.86, 0.6]} rotation-x={-0.9} material={clay('#6f6770')}><torusGeometry args={[0.17, 0.035, 8, 20]} /></mesh>
      {[-1, 1].flatMap((s) => [
        <Wheel key={`b${s}`} x={s * 0.64} z={-0.7} r={0.33} w={0.28} />,
        <Wheel key={`f${s}`} x={s * 0.64} z={0.7} r={0.27} w={0.24} />,
      ])}
    </group>
  )
}
