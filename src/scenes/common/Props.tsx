import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { RoundedBox } from '@react-three/drei'
import * as THREE from 'three'
import { toonMat, signTexture } from './materials'
import { glowMats } from './SceneLighting'
import { clay } from './Building'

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

/** 依位置給一個 0~1 的固定亂數（同一棵樹每次長一樣） */
function rnd(x: number, z: number, k = 0) {
  const v = Math.sin(x * 12.9898 + z * 78.233 + k * 37.719) * 43758.5453
  return v - Math.floor(v)
}
const lighten = (c: string, t: number) => '#' + new THREE.Color(c).lerp(new THREE.Color('#fffbe8'), t).getHexString()

/** 圓滾滾的軟陶樹：短胖樹幹＋幾團雲朵樹冠，上面一層比較亮 */
export function Tree({ x, z, s = 1, color = '#7cbf6a' }: { x: number; z: number; s?: number; color?: string }) {
  const light = lighten(color, 0.22)
  const tilt = (rnd(x, z) - 0.5) * 0.5
  return (
    <group position={[x, 0, z]} scale={s} rotation-y={rnd(x, z, 1) * Math.PI * 2}>
      <mesh position-y={0.5} castShadow material={clay('#b98a66')}>
        <cylinderGeometry args={[0.15, 0.22, 1.0, 10]} />
      </mesh>
      <mesh position-y={0.06} material={clay('#a97b58')} scale={[1, 0.45, 1]}>
        <sphereGeometry args={[0.27, 12, 8]} />
      </mesh>
      <mesh position-y={1.5} castShadow material={clay(color)} scale={[1, 0.88, 1]}>
        <sphereGeometry args={[0.82, 20, 14]} />
      </mesh>
      <mesh position={[0.5, 1.25, 0.32]} castShadow material={clay(color)}>
        <sphereGeometry args={[0.48, 16, 12]} />
      </mesh>
      <mesh position={[-0.52, 1.3, 0.18]} castShadow material={clay(color)}>
        <sphereGeometry args={[0.5, 16, 12]} />
      </mesh>
      <mesh position={[0.05, 1.22, -0.5]} castShadow material={clay(color)}>
        <sphereGeometry args={[0.5, 16, 12]} />
      </mesh>
      <mesh position={[0.18 + tilt * 0.3, 2.02, 0.12]} castShadow material={clay(light)} scale={[1, 0.85, 1]}>
        <sphereGeometry args={[0.5, 16, 12]} />
      </mesh>
      <mesh position={[-0.28, 1.86, -0.22]} material={clay(light)}>
        <sphereGeometry args={[0.38, 14, 10]} />
      </mesh>
    </group>
  )
}

/** 一叢圓圓的灌木，偶爾點綴幾朵小花 */
export function Bush({ x, z, color = '#86c46f' }: { x: number; z: number; color?: string }) {
  const light = lighten(color, 0.2)
  const bloom = rnd(x, z, 3) > 0.55
  const fc = FLOWER_COLORS[Math.floor(rnd(x, z, 4) * FLOWER_COLORS.length)]
  return (
    <group position={[x, 0, z]} rotation-y={rnd(x, z, 2) * Math.PI * 2} scale={1.45}>
      <mesh position-y={0.3} castShadow material={clay(color)} scale={[1.15, 0.85, 1]}>
        <sphereGeometry args={[0.38, 16, 12]} />
      </mesh>
      <mesh position={[0.34, 0.22, 0.08]} castShadow material={clay(color)}>
        <sphereGeometry args={[0.27, 14, 10]} />
      </mesh>
      <mesh position={[-0.3, 0.2, 0.12]} castShadow material={clay(color)}>
        <sphereGeometry args={[0.24, 14, 10]} />
      </mesh>
      <mesh position={[0.05, 0.52, 0.02]} material={clay(light)}>
        <sphereGeometry args={[0.22, 14, 10]} />
      </mesh>
      {bloom &&
        [[0.2, 0.5, 0.25], [-0.22, 0.38, 0.28], [0.42, 0.34, 0.2]].map(([fx, fy, fz], i) => (
          <mesh key={i} position={[fx, fy, fz]} material={clay(fc)}>
            <sphereGeometry args={[0.06, 8, 6]} />
          </mesh>
        ))}
    </group>
  )
}

const FLOWER_COLORS = ['#f59ab0', '#ffd56b', '#ffffff', '#b99cf0', '#ff9c6b']
/** 一小片花：每朵五片圓花瓣＋黃色花心＋兩片葉子 */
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
      h: 0.18 + r(i + 7) * 0.08,
      rot: r(i + 3) * 6,
    }))
  }, [n, seed])
  return (
    <group position={[x, 0, z]}>
      {items.map((f, i) => (
        <group key={i} position={[f.x, 0, f.z]} rotation-y={f.rot} scale={1.8}>
          <mesh position-y={f.h / 2} material={clay('#6fae62')}>
            <cylinderGeometry args={[0.018, 0.022, f.h, 5]} />
          </mesh>
          {[-1, 1].map((sx) => (
            <mesh key={sx} position={[sx * 0.06, f.h * 0.35, 0]} rotation-z={sx * -0.9} scale={[1, 0.35, 0.6]} material={clay('#7dbd6c')}>
              <sphereGeometry args={[0.065, 8, 6]} />
            </mesh>
          ))}
          <group position-y={f.h + 0.02} rotation-x={-0.5}>
            {[0, 1, 2, 3, 4].map((k) => (
              <mesh key={k} position={[Math.cos((k / 5) * Math.PI * 2) * 0.06, Math.sin((k / 5) * Math.PI * 2) * 0.06, 0]} scale={[1, 1, 0.45]} material={clay(f.c)}>
                <sphereGeometry args={[0.048, 8, 6]} />
              </mesh>
            ))}
            <mesh position-z={0.018} material={clay(f.c === '#ffd56b' ? '#f29a4a' : '#ffd56b')}>
              <sphereGeometry args={[0.035, 8, 6]} />
            </mesh>
          </group>
        </group>
      ))}
    </group>
  )
}

const STREET = '#5f9e8f' // 路燈、長椅腳共用的鼠尾草綠

/** 鼠尾草綠路燈：圓底座、胖燈柱、奶油色燈籠框＋尖帽 */
export function LampPost({ x, z }: { x: number; z: number }) {
  return (
    <group position={[x, 0, z]}>
      <mesh position-y={0.12} castShadow material={clay(STREET)}>
        <cylinderGeometry args={[0.22, 0.27, 0.24, 16]} />
      </mesh>
      <mesh position-y={0.3} material={clay(STREET)}>
        <torusGeometry args={[0.16, 0.05, 8, 18]} />
      </mesh>
      <mesh position-y={1.2} castShadow material={clay(STREET)}>
        <cylinderGeometry args={[0.07, 0.1, 1.8, 12]} />
      </mesh>
      <mesh position-y={2.12} rotation-x={Math.PI / 2} material={clay(STREET)}>
        <torusGeometry args={[0.13, 0.045, 8, 18]} />
      </mesh>
      {/* 燈籠：四根奶油色框＋發光燈泡 */}
      <RoundedBox args={[0.46, 0.08, 0.46]} radius={0.03} smoothness={2} position-y={2.15} material={clay('#fbf1dc')} />
      {[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([sx, sz]) => (
        <mesh key={`${sx}${sz}`} position={[sx * 0.19, 2.42, sz * 0.19]} material={clay('#fbf1dc')}>
          <cylinderGeometry args={[0.03, 0.03, 0.5, 6]} />
        </mesh>
      ))}
      <mesh position-y={2.42} material={glowMats.bulb}>
        <sphereGeometry args={[0.18, 16, 12]} />
      </mesh>
      <mesh position-y={2.82} castShadow material={clay(STREET)}>
        <coneGeometry args={[0.38, 0.36, 4]} />
      </mesh>
      <mesh position-y={3.04} material={clay('#f5c84f')}>
        <sphereGeometry args={[0.07, 10, 8]} />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position-y={0.03} material={glowMats.pool}>
        <circleGeometry args={[2.2, 24]} />
      </mesh>
    </group>
  )
}

/** 木條長椅：暖橘色圓角木條、鼠尾草綠的彎扶手（比原本大一號） */
export const BENCH_SCALE = 1.4
export function Bench({ x, z, rot = 0 }: { x: number; z: number; rot?: number }) {
  const wood = '#e39a5b'
  return (
    <group position={[x, 0, z]} rotation-y={rot} scale={BENCH_SCALE}>
      {[-0.14, 0, 0.14].map((sz) => (
        <RoundedBox key={sz} args={[1.45, 0.08, 0.12]} radius={0.035} smoothness={3} position={[0, 0.42, sz]} castShadow material={clay(wood)} />
      ))}
      {[0.6, 0.78].map((by) => (
        <RoundedBox key={by} args={[1.45, 0.13, 0.07]} radius={0.03} smoothness={3} position={[0, by, -0.24]} rotation-x={-0.12} castShadow material={clay(wood)} />
      ))}
      {[-0.66, 0.66].map((bx) => (
        <group key={bx} position-x={bx}>
          <RoundedBox args={[0.08, 0.42, 0.08]} radius={0.03} smoothness={2} position={[0, 0.2, 0.15]} material={clay(STREET)} />
          <RoundedBox args={[0.08, 0.86, 0.08]} radius={0.03} smoothness={2} position={[0, 0.43, -0.22]} material={clay(STREET)} />
          {/* 彎彎的扶手 */}
          <mesh position={[0, 0.5, -0.03]} rotation-y={Math.PI / 2} material={clay(STREET)}>
            <torusGeometry args={[0.18, 0.04, 8, 16, Math.PI]} />
          </mesh>
        </group>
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

/** 奶油色木柵欄：圓頭柱子＋兩條圓角橫木 */
export function Fence({ from, to }: { from: [number, number]; to: [number, number] }) {
  const len = Math.hypot(to[0] - from[0], to[1] - from[1])
  const ang = Math.atan2(to[1] - from[1], to[0] - from[0])
  const n = Math.max(2, Math.round(len / 1.2))
  return (
    <group position={[from[0], 0, from[1]]} rotation-y={-ang}>
      {[0.45, 0.25].map((y) => (
        <RoundedBox key={y} args={[len, 0.09, 0.07]} radius={0.03} smoothness={2} position={[len / 2, y, 0]} material={clay('#f2e3c9')} />
      ))}
      {Array.from({ length: n + 1 }, (_, i) => (
        <group key={i} position={[(i / n) * len, 0, 0]}>
          <mesh position-y={0.3} castShadow material={clay('#f8eedb')}>
            <cylinderGeometry args={[0.07, 0.075, 0.6, 10]} />
          </mesh>
          <mesh position-y={0.6} material={clay('#f8eedb')}>
            <sphereGeometry args={[0.075, 10, 8]} />
          </mesh>
        </group>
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
