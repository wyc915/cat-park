// 麻糬卡丁車：圓胖車身、開放座艙，車頭有貓掌圓牌。車頭朝 +z
import { useLayoutEffect, useMemo, useRef } from 'react'
import { RoundedBox } from '@react-three/drei'
import * as THREE from 'three'
import { CatModel, type CatMotion } from '../../cat/CatModel'
import type { CarId } from '../../data/cars'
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

export function Kart({ car = 'kart', color, no, look, wear }: { car?: CarId; color: string; no?: number; look?: CatLook; wear?: Partial<Record<WearSlot, string>> }) {
  const motion = useRef<CatMotion>({ speed: 0, pose: 'sit' })
  const helmet = useMemo(() => ({ ...wear, hat: `raceHelmet:${color}` }), [wear, color])
  const Body = BODY[car]
  return (
    <group>
      <Merged key={`${car}${color}${no}`}><Body color={color} no={no} /></Merged>
      {look && (
        <group position={car === 'formula' ? [0, 0.27, -0.1] : [0, 0.5, 0]} scale={1.05}>
          <CatModel look={look} wear={helmet} motion={motion} />
        </group>
      )}
    </group>
  )
}

export function GhostKart({ car }: { car: CarId }) {
  const Body = BODY[car]
  const g = useRef<THREE.Group>(null)
  useLayoutEffect(() => {
    g.current?.traverse((o) => {
      const m = o as THREE.Mesh
      if (!m.isMesh) return
      m.material = GHOST
      m.castShadow = false
    })
  }, [car])
  return <group ref={g}><Body key={car} color="#ffffff" /></group>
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

// ── 方程式賽車：低矮的長車身、尖車鼻、前後大尾翼、四顆外露的寬輪胎 ──
const CARBON = '#5f5a63'
/** 車鼻與座艙：俯看是前尖後寬的形狀，往上擠出再磨圓 */
const extrude = (pts: [number, number][], h: number, bevel = 0.06) => {
  const sh = new THREE.Shape()
  sh.moveTo(pts[0][0], pts[0][1])
  for (const [x, z] of pts.slice(1)) sh.lineTo(x, z)
  for (const [x, z] of [...pts].reverse()) sh.lineTo(-x, z)
  sh.closePath()
  // 形狀畫在 xy，轉成躺在 xz 平面、車頭朝 +z、往上長
  return new THREE.ExtrudeGeometry(sh, { depth: h, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 4 }).rotateX(Math.PI / 2).translate(0, h, 0)
}
const F_FLOOR = extrude([[0.5, -1.2], [0.62, -0.75], [0.62, 0.3], [0.3, 0.75]], 0.05, 0.03)
const F_BODY = extrude([[0.24, -1.25], [0.42, -0.6], [0.42, 0.35], [0.24, 0.85], [0.1, 1.5]], 0.16)
const F_POD = (() => {
  const g = new THREE.SphereGeometry(1, 20, 14)
  return g.scale(0.22, 0.21, 0.66)
})()

function FormulaBody({ color, no }: { color: string; no?: number }) {
  const dark = shade(color, 0.82)
  const plate = useMemo(() => (no ? signTexture(String(no), '#fffaf0', '#5a4636', 128, 128) : null), [no])
  useLayoutEffect(() => () => plate?.dispose(), [plate])
  return (
    <group>
      <mesh geometry={F_FLOOR} position-y={0.14} castShadow material={clay(CARBON)} />
      <mesh geometry={F_BODY} position-y={0.24} castShadow material={clay(color)} />
      {/* 車鼻背脊往前斜下去，中間一條奶油色賽車條紋 */}
      <mesh position={[0, 0.42, 0.72]} rotation-x={0.12} scale={[0.25, 0.15, 0.78]} castShadow material={clay(color)}><sphereGeometry args={[1, 20, 14]} /></mesh>
      <RoundedBox args={[0.12, 0.05, 0.85]} radius={0.02} position={[0, 0.545, 0.88]} rotation-x={0.17} material={clay('#fffaf0')} />
      {/* 側箱與進氣口 */}
      {[-1, 1].map((s) => (
        <group key={s}>
          <mesh geometry={F_POD} position={[s * 0.44, 0.4, -0.28]} castShadow material={clay(dark)} />
          <RoundedBox args={[0.24, 0.19, 0.06]} radius={0.03} position={[s * 0.47, 0.41, 0.24]} material={clay(CARBON)} />
          {/* 懸吊桿 */}
          {[0.98, -0.86].map((z) => (
            <mesh key={z} position={[s * 0.42, 0.33, z]} rotation-z={Math.PI / 2} material={clay(CARBON)}><cylinderGeometry args={[0.03, 0.03, 0.62, 6]} /></mesh>
          ))}
        </group>
      ))}
      {/* 座艙圍邊、頭枕、進氣箱與背鰭 */}
      <mesh position={[0, 0.5, 0.0]} rotation-x={Math.PI / 2} scale={[1, 1.25, 1]} castShadow material={clay('#fff3e2')}><torusGeometry args={[0.35, 0.07, 10, 28]} /></mesh>
      <mesh position={[0, 0.62, -0.78]} scale={[0.25, 0.3, 0.5]} castShadow material={clay(color)}><sphereGeometry args={[1, 20, 14]} /></mesh>
      <RoundedBox args={[0.05, 0.3, 0.6]} radius={0.02} position={[0, 0.82, -0.98]} castShadow material={clay(dark)} />
      {/* 前鼻翼：兩片加端板 */}
      <RoundedBox args={[1.42, 0.05, 0.26]} radius={0.02} position={[0, 0.17, 1.6]} castShadow material={clay('#fffaf0')} />
      <RoundedBox args={[1.42, 0.04, 0.13]} radius={0.015} position={[0, 0.25, 1.49]} rotation-x={-0.3} castShadow material={clay(color)} />
      {[-1, 1].map((s) => <RoundedBox key={s} args={[0.05, 0.2, 0.36]} radius={0.02} position={[s * 0.71, 0.22, 1.57]} castShadow material={clay(CARBON)} />)}
      {/* 後尾翼：兩片橫翼、端板和支柱 */}
      <RoundedBox args={[1.2, 0.06, 0.32]} radius={0.025} position={[0, 0.98, -1.42]} rotation-x={0.14} castShadow material={clay(color)} />
      <RoundedBox args={[1.2, 0.05, 0.16]} radius={0.02} position={[0, 1.1, -1.55]} rotation-x={0.45} castShadow material={clay('#fffaf0')} />
      {[-1, 1].map((s) => (
        <group key={s}>
          <RoundedBox args={[0.05, 0.42, 0.5]} radius={0.02} position={[s * 0.61, 0.95, -1.46]} castShadow material={clay(CARBON)} />
          <RoundedBox args={[0.05, 0.52, 0.14]} radius={0.02} position={[s * 0.14, 0.7, -1.36]} rotation-x={-0.12} material={clay(CARBON)} />
        </group>
      ))}
      {/* 尾燈與車號 */}
      <mesh position={[0, 0.36, -1.35]} material={clay('#f2857c')}><boxGeometry args={[0.16, 0.12, 0.04]} /></mesh>
      {plate && (
        <mesh position={[0, 1.02, -1.62]} rotation={[0.1, Math.PI, 0]}>
          <planeGeometry args={[0.34, 0.34]} />
          <meshBasicMaterial map={plate} toneMapped={false} transparent />
        </mesh>
      )}
      {[-1, 1].flatMap((s) => [
        <Wheel key={`b${s}`} x={s * 0.72} z={-0.88} r={0.36} w={0.36} />,
        <Wheel key={`f${s}`} x={s * 0.72} z={0.98} r={0.32} w={0.28} />,
      ])}
    </group>
  )
}

const BODY: Record<CarId, typeof KartBody> = { kart: KartBody, formula: FormulaBody }
