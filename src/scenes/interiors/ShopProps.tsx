import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { RoundedBox } from '@react-three/drei'
import { tm } from '../common/Props'
import { glowMats } from '../common/SceneLighting'

/** 牆上立體圖示與店內小道具（軟陶風格） */

/** 平面形狀擠成浮雕（貼牆用，正面朝 +z） */
export function Relief({ shape, depth = 0.1, color, z = 0, bevel = 0.04 }: { shape: THREE.Shape; depth?: number; color: string; z?: number; bevel?: number }) {
  const geo = useMemo(() => new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 4, curveSegments: 24 }), [shape, depth, bevel])
  return <mesh geometry={geo} position-z={z} castShadow material={tm(color)} />
}

/** 壓扁的球（浮雕用的圓塊） */
export function Blob({ x, y, r, color, z = 0.05, flat = 0.4, sx = 1, mat }: { x: number; y: number; r: number; color: string; z?: number; flat?: number; sx?: number; mat?: THREE.Material }) {
  return (
    <mesh position={[x, y, z]} scale={[sx, 1, flat]} castShadow material={mat ?? tm(color)}>
      <sphereGeometry args={[r, 18, 14]} />
    </mesh>
  )
}

/** 波浪狀的蒸氣線（浮雕） */
export function SteamLines({ x = 0, y = 0, color, n = 3, h = 0.36, gap = 0.13, r = 0.028 }: { x?: number; y?: number; color: string; n?: number; h?: number; gap?: number; r?: number }) {
  const geo = useMemo(() => {
    const pts = Array.from({ length: 9 }, (_, i) => new THREE.Vector3(Math.sin((i / 8) * Math.PI * 2) * 0.035, (i / 8) * h, 0))
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, r, 8, false)
  }, [h, r])
  return (
    <group position={[x, y, 0.05]}>
      {Array.from({ length: n }, (_, i) => (
        <mesh key={i} geometry={geo} position-x={(i - (n - 1) / 2) * gap} castShadow material={tm(color)} />
      ))}
    </group>
  )
}

/** 四角星（閃光） */
export function sparkleShape(r: number, inner = 0.28) {
  const s = new THREE.Shape()
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 2
    const rr = i % 2 ? r * inner : r
    if (i === 0) s.moveTo(Math.cos(a) * rr, Math.sin(a) * rr)
    else s.lineTo(Math.cos(a) * rr, Math.sin(a) * rr)
  }
  s.closePath()
  return s
}
/** 五角星 */
export function starShape(r: number, inner = 0.5) {
  const s = new THREE.Shape()
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 + Math.PI / 2
    const rr = i % 2 ? r * inner : r
    if (i === 0) s.moveTo(Math.cos(a) * rr, Math.sin(a) * rr)
    else s.lineTo(Math.cos(a) * rr, Math.sin(a) * rr)
  }
  s.closePath()
  return s
}

function useShape(make: () => THREE.Shape) {
  // eslint-disable-next-line react-hooks/exhaustive-deps
  return useMemo(make, [])
}

// ---------------- 各店的牆面圖示 ----------------
export function CoffeeCupEmblem() {
  const cup = useShape(() => {
    const s = new THREE.Shape()
    s.moveTo(-0.34, 0.3)
    s.lineTo(0.34, 0.3)
    s.quadraticCurveTo(0.33, -0.18, 0, -0.2)
    s.quadraticCurveTo(-0.33, -0.18, -0.34, 0.3)
    return s
  })
  return (
    <group>
      <Blob x={0} y={-0.26} r={0.5} color="#f2b49a" flat={0.12} sx={1} />
      <group scale={[1, 0.22, 1]} position-y={-0.26}>
        <Blob x={0} y={0} r={0.48} color="#f6c6ad" z={0.07} flat={0.1} />
      </group>
      <Relief shape={cup} color="#fdf1e2" depth={0.1} z={0.02} />
      <mesh position={[0.4, 0.1, 0.08]} castShadow material={tm('#fdf1e2')}>
        <torusGeometry args={[0.12, 0.045, 10, 20]} />
      </mesh>
      <group position-y={0.3} scale={[1, 0.42, 1]}>
        <Blob x={0} y={0} r={0.3} color="#c98a6a" z={0.12} flat={0.12} sx={1.05} />
      </group>
      <SteamLines y={0.44} h={0.2} color="#e8a07c" />
    </group>
  )
}

export function RiceBowlEmblem() {
  const bowl = useShape(() => {
    const s = new THREE.Shape()
    s.moveTo(-0.42, 0)
    s.lineTo(0.42, 0)
    s.quadraticCurveTo(0.4, -0.38, 0, -0.4)
    s.quadraticCurveTo(-0.4, -0.38, -0.42, 0)
    return s
  })
  const foot = useShape(() => {
    const s = new THREE.Shape()
    s.moveTo(-0.14, -0.38)
    s.lineTo(0.14, -0.38)
    s.lineTo(0.12, -0.48)
    s.lineTo(-0.12, -0.48)
    s.closePath()
    return s
  })
  return (
    <group>
      {[-0.3, -0.15, 0, 0.15, 0.3, -0.22, -0.07, 0.08, 0.22, -0.12, 0.04, 0.16].map((x, i) => (
        <Blob key={i} x={x} y={0.04 + (i >= 5 ? 0.1 : 0) + (i >= 9 ? 0.08 : 0)} r={0.1} color="#fffaf0" flat={0.6} z={0.04} />
      ))}
      <Relief shape={bowl} color="#f2a35a" depth={0.12} />
      <Relief shape={foot} color="#e8914a" depth={0.1} />
      <SteamLines y={0.34} color="#fdf1e2" />
    </group>
  )
}

export function MoonEmblem() {
  const moon = useShape(() => {
    const s = new THREE.Shape()
    s.absarc(0, 0, 0.42, Math.PI * 0.32, Math.PI * 1.68, false)
    s.absarc(0.2, 0.06, 0.34, Math.PI * 1.55, Math.PI * 0.42, true)
    return s
  })
  return (
    <group rotation-z={-0.35}>
      <mesh userData={{ noMerge: true }} material={moonMat}>
        <extrudeGeometry args={[moon, { depth: 0.1, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.05, bevelSegments: 4, curveSegments: 32 }]} />
      </mesh>
    </group>
  )
}
const moonMat = new THREE.MeshStandardMaterial({ color: '#fde7a2', emissive: '#ffd77a', emissiveIntensity: 0.55, roughness: 0.8 })

export function CroissantEmblem() {
  const segs = [-2, -1, 0, 1, 2]
  return (
    <group>
      {segs.map((i) => {
        const a = Math.PI / 2 - i * 0.36
        const r = 0.17 - Math.abs(i) * 0.03
        return <Blob key={i} x={Math.cos(a) * 0.38} y={Math.sin(a) * 0.38 - 0.32} r={r} color={i % 2 ? '#e99a4c' : '#f2ae5c'} flat={0.55} sx={1.25} z={0.06} />
      })}
    </group>
  )
}

export function SunflowerEmblem() {
  return (
    <group>
      {[-1, 1].map((s) => (
        <group key={s} position={[s * 0.62, -0.12, 0.03]} rotation-z={s * 0.5}>
          <Blob x={0} y={0} r={0.2} color="#7fbf6a" flat={0.35} sx={0.55} z={0} />
        </group>
      ))}
      {Array.from({ length: 10 }, (_, i) => {
        const a = (i / 10) * Math.PI * 2
        return <Blob key={i} x={Math.cos(a) * 0.3} y={Math.sin(a) * 0.3} r={0.15} color="#f6cf4a" flat={0.4} z={0.05} />
      })}
      <Blob x={0} y={0} r={0.2} color="#a8683c" flat={0.5} z={0.08} />
    </group>
  )
}

export function BasketEmblem() {
  const body = useShape(() => {
    const s = new THREE.Shape()
    s.moveTo(-0.42, 0.1)
    s.lineTo(0.42, 0.1)
    s.lineTo(0.32, -0.36)
    s.lineTo(-0.32, -0.36)
    s.closePath()
    for (let i = -2; i <= 2; i++) {
      const h = new THREE.Path()
      const x = i * 0.13
      h.moveTo(x - 0.035, 0.0)
      h.lineTo(x + 0.035, 0.0)
      h.lineTo(x + 0.028, -0.27)
      h.lineTo(x - 0.028, -0.27)
      h.closePath()
      s.holes.push(h)
    }
    return s
  })
  return (
    <group>
      <Relief shape={body} color="#fdf1e2" depth={0.08} />
      <RoundedBox args={[0.98, 0.1, 0.12]} radius={0.04} position={[0, 0.12, 0.05]} material={tm('#fdf1e2')} />
      <mesh position={[0, 0.16, 0.05]} material={tm('#fdf1e2')}>
        <torusGeometry args={[0.3, 0.04, 10, 24, Math.PI]} />
      </mesh>
    </group>
  )
}

export function CameraEmblem() {
  return (
    <group>
      <RoundedBox args={[0.8, 0.52, 0.18]} radius={0.1} smoothness={4} castShadow material={tm('#c8a6e2')} />
      <RoundedBox args={[0.24, 0.12, 0.16]} radius={0.05} position={[-0.18, 0.3, 0]} material={tm('#c8a6e2')} />
      <mesh position={[0, -0.02, 0.1]} rotation-x={Math.PI / 2} material={tm('#fdf1e2')}>
        <cylinderGeometry args={[0.18, 0.18, 0.08, 28]} />
      </mesh>
      <mesh position={[0, -0.02, 0.15]} rotation-x={Math.PI / 2} material={tm('#a9d3ee')}>
        <cylinderGeometry args={[0.11, 0.11, 0.04, 28]} />
      </mesh>
    </group>
  )
}

export function OnsenEmblem() {
  return (
    <group>
      {[[-0.28, -0.05, 0.2], [-0.08, 0.08, 0.26], [0.18, 0.04, 0.24], [0.36, -0.06, 0.17], [0.04, -0.12, 0.22]].map(([x, y, r], i) => (
        <Blob key={i} x={x} y={y} r={r} color="#fffaf0" flat={0.35} z={0.04} />
      ))}
      <SteamLines x={0.04} y={-0.18} color="#f0915a" h={0.34} gap={0.15} r={0.03} />
    </group>
  )
}

export function PlanetEmblem() {
  const spark = useShape(() => sparkleShape(0.16))
  return (
    <group>
      <mesh position-z={0.12} castShadow material={tm('#9d86d6')}>
        <sphereGeometry args={[0.24, 24, 18]} />
      </mesh>
      <mesh position-z={0.12} rotation={[1.2, 0, 0.35]} castShadow material={tm('#f2c35c')}>
        <torusGeometry args={[0.38, 0.03, 8, 40]} />
      </mesh>
      {[[-0.62, 0.05, 1], [0.62, 0.05, 1], [-0.4, 0.34, 0.6]].map(([x, y, s], i) => (
        <group key={i} position={[x, y, 0]} scale={s}>
          <Relief shape={spark} color="#f2c35c" depth={0.05} bevel={0.02} />
        </group>
      ))}
    </group>
  )
}

// ---------------- 會動的小東西 ----------------
/** 冒出來的白色蒸氣團（澡堂、爐子） */
export function SteamPuffs({ x, y, z, n = 4, spread = 0.6, rise = 1.0, size = 0.26 }: { x: number; y: number; z: number; n?: number; spread?: number; rise?: number; size?: number }) {
  const g = useRef<THREE.Group>(null)
  const mats = useMemo(() => Array.from({ length: n }, () => new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0, depthWrite: false })), [n])
  useFrame(({ clock }) => {
    g.current?.children.forEach((o, i) => {
      const k = (clock.elapsedTime * 0.18 + i / n) % 1
      o.position.y = k * rise
      o.position.x = Math.sin(i * 2.3) * spread * 0.5 + Math.sin(clock.elapsedTime * 0.6 + i) * 0.05
      o.scale.setScalar(size * (0.6 + k * 0.9))
      mats[i].opacity = Math.sin(k * Math.PI) * 0.55
    })
  })
  return (
    <group ref={g} position={[x, y, z]}>
      {mats.map((m, i) => (
        <mesh key={i} material={m}>
          <sphereGeometry args={[1, 14, 10]} />
        </mesh>
      ))}
    </group>
  )
}

/** 發光的燈罩（暖光） */
export function GlowBulb({ x, y, z, r = 0.12, sy = 1 }: { x: number; y: number; z: number; r?: number; sy?: number }) {
  return (
    <mesh position={[x, y, z]} scale={[1, sy, 1]} material={glowMats.bulb} userData={{ noMerge: true }}>
      <sphereGeometry args={[r, 20, 14, 0, Math.PI * 2, 0, Math.PI / 2]} />
    </mesh>
  )
}
