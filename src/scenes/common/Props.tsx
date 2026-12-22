import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { RoundedBox } from '@react-three/drei'
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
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

const PINE = ['#63c07c', '#83d295', '#b7e9bd']
// Rounded lollipop trees and layered evergreens, with deterministic placement.
export function Tree({ x, z, s = 1, color = '#b3e03c', pine = rnd(x, z, 7) > 0.84 }: { x: number; z: number; s?: number; color?: string; pine?: boolean }) {
  return (
    <group position={[x, 0, z]} scale={s}>
      <mesh position-y={0.52} castShadow material={clay('#d99249')}>
        <cylinderGeometry args={[0.25, 0.27, 1.04, 20]} />
      </mesh>
      {pine ? (
        [0, 1, 2].map((i) => (
          <mesh key={i} position-y={1.08 + i * 0.48} castShadow material={clay(PINE[i])}>
            <latheGeometry
              args={[
                [
                  [0, -0.34],
                  [0.8, -0.36],
                  [0.9, -0.31],
                  [0.93, -0.23],
                  [0.88, -0.13],
                  [0.58, 0.2],
                  [0.28, 0.5],
                  [0.15, 0.59],
                  [0, 0.62],
                ].map(([r, y]) => new THREE.Vector2(r * (1 - i * 0.16), y)),
                24,
              ]}
            />
          </mesh>
        ))
      ) : (
        <mesh position-y={1.57} scale={[1, 0.96, 1]} castShadow material={clay(color)}>
          <sphereGeometry args={[0.91, 28, 20]} />
        </mesh>
      )}
    </group>
  )
}

const BUSH = new RoundedBoxGeometry(1.02, 0.88, 0.96, 4, 0.16)
export function Bush({ x, z, color = '#92cb3c' }: { x: number; z: number; color?: string }) {
  const bloom = rnd(x, z, 3) > 0.45
  const h = 0.8 + rnd(x, z, 5) * 0.16
  const petal = ['#ff9fb8', '#fff8ea', '#ffd65c'][Math.floor(rnd(x, z) * 3)]
  return (
    <group position={[x, 0, z]}>
      <mesh geometry={BUSH} scale-y={h / 0.88} position-y={h / 2} castShadow material={clay(color)} />
      {bloom && (
        <group position-y={h + 0.04}>
          {[0, 1, 2, 3, 4].map((i) => (
            <mesh key={i} position={[Math.cos(i * 1.257) * 0.21, 0, Math.sin(i * 1.257) * 0.21]} scale={[1, 0.72, 1]} castShadow material={clay(petal)}>
              <sphereGeometry args={[0.155, 12, 10]} />
            </mesh>
          ))}
          <mesh position-y={0.05} scale={[1, 0.8, 1]} material={clay(petal === '#ffd65c' ? '#fff8ea' : '#ffd65c')}>
            <sphereGeometry args={[0.13, 12, 10]} />
          </mesh>
        </group>
      )}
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
              <mesh
                key={k}
                position={[Math.cos((k / 5) * Math.PI * 2) * 0.06, Math.sin((k / 5) * Math.PI * 2) * 0.06, 0]}
                scale={[1, 1, 0.45]}
                material={clay(f.c)}
              >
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

const STREET = '#93898d' // 路燈、長椅腳共用的暖灰

const LAMP_POST = [
  [0, 0], [0.27, 0], [0.3, 0.03], [0.3, 0.17], [0.27, 0.21], [0.22, 0.23], [0.21, 0.5], [0.24, 0.54], [0.24, 0.6], [0.2, 0.65],
  [0.125, 0.7], [0.11, 1.84], [0.16, 1.87], [0.19, 1.92], [0.19, 1.97], [0.15, 2.02], [0, 2.03],
].map(([r, y]) => new THREE.Vector2(r, y))

/** 暖灰路燈：圓底座、方燈罩與尖帽 */
export function LampPost({ x, z }: { x: number; z: number }) {
  return (
    <group position={[x, 0, z]}>
      <mesh castShadow material={clay(STREET)}>
        {/* 燈柱與層層底座一體成型 */}
        <latheGeometry args={[LAMP_POST, 24]} />
      </mesh>
      {/* 燈籠：上寬下窄的方燈，四角有框 */}
      <mesh position-y={2.06} rotation-y={Math.PI / 4} material={clay(STREET)}>
        <cylinderGeometry args={[0.33, 0.27, 0.1, 4]} />
      </mesh>
      <mesh position-y={2.37} rotation-y={Math.PI / 4} material={glowMats.bulb}>
        <cylinderGeometry args={[0.42, 0.27, 0.54, 4]} />
      </mesh>
      {[0, 1, 2, 3].map((i) => (
        <group key={i} rotation-y={Math.PI / 4 + (i * Math.PI) / 2}>
          <mesh position={[0, 2.37, 0.35]} rotation-x={0.27} material={clay(STREET)}>
            <cylinderGeometry args={[0.04, 0.04, 0.56, 8]} />
          </mesh>
        </group>
      ))}
      <mesh position-y={2.66} rotation-y={Math.PI / 4} castShadow material={clay(STREET)}>
        <cylinderGeometry args={[0.5, 0.54, 0.09, 4]} />
      </mesh>
      <mesh position-y={2.82} rotation-y={Math.PI / 4} castShadow material={clay(STREET)}>
        <cylinderGeometry args={[0.13, 0.5, 0.24, 4]} />
      </mesh>
      <mesh position-y={3.03} material={clay(STREET)}>
        <sphereGeometry args={[0.13, 16, 12]} />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position-y={0.03} material={glowMats.pool}>
        <circleGeometry args={[2.2, 24]} />
      </mesh>
    </group>
  )
}

/** 木條長椅：暖橘色圓角木條、暖灰的彎扶手（比原本大一號） */
export const BENCH_SCALE = 1.4
export function Bench({ x, z, rot = 0 }: { x: number; z: number; rot?: number }) {
  const wood = '#e39a5b'
  return (
    <group position={[x, 0, z]} rotation-y={rot} scale={BENCH_SCALE}>
      {[-0.14, 0, 0.14].map((sz) => (
        <RoundedBox key={sz} args={[1.45, 0.08, 0.12]} radius={0.035} smoothness={3} position={[0, 0.42, sz]} castShadow material={clay(wood)} />
      ))}
      {[0.6, 0.78].map((by) => (
        <RoundedBox
          key={by}
          args={[1.45, 0.13, 0.07]}
          radius={0.03}
          smoothness={3}
          position={[0, by, -0.24]}
          rotation-x={-0.12}
          castShadow
          material={clay(wood)}
        />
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

// 全鎮有幾百根，共用低面數的圓角方塊
const FENCE_RAIL = new RoundedBoxGeometry(1, 0.1, 0.07, 1, 0.025)
const FENCE_POST = new RoundedBoxGeometry(0.2, 0.62, 0.2, 2, 0.045)
const FENCE_PICKET = new RoundedBoxGeometry(0.16, 0.6, 0.12, 2, 0.045)
/** 奶油色柵欄：兩端方柱加圓球、中間平木片、兩條橫木 */
export function Fence({ from, to }: { from: [number, number]; to: [number, number] }) {
  const len = Math.hypot(to[0] - from[0], to[1] - from[1])
  const ang = Math.atan2(to[1] - from[1], to[0] - from[0])
  const n = Math.max(3, Math.round(len / 0.9))
  return (
    <group position={[from[0], 0, from[1]]} rotation-y={-ang}>
      {[0.45, 0.22].map((y) => (
        <mesh key={y} geometry={FENCE_RAIL} scale-x={len} position={[len / 2, y, 0]} material={clay('#ffeeda')} />
      ))}
      {Array.from({ length: n + 1 }, (_, i) => {
        const end = i === 0 || i === n
        return (
          <group key={i} position={[(i / n) * len, 0, 0]}>
            <mesh geometry={end ? FENCE_POST : FENCE_PICKET} position-y={end ? 0.31 : 0.3} castShadow material={clay('#fff3e2')} />
            {end && (
              <mesh position-y={0.72} castShadow material={clay('#fff6e8')}>
                <sphereGeometry args={[0.125, 14, 10]} />
              </mesh>
            )}
          </group>
        )
      })}
    </group>
  )
}

export function Sign({
  text,
  bg,
  fg,
  position,
  width = 2.2,
  rotation,
}: {
  text: string
  bg: string
  fg: string
  position: [number, number, number]
  width?: number
  rotation?: [number, number, number]
}) {
  const tex = useMemo(() => signTexture(text, bg, fg), [text, bg, fg])
  return (
    <mesh position={position} rotation={rotation}>
      <planeGeometry args={[width, width * (160 / 512)]} />
      <meshBasicMaterial map={tex} transparent toneMapped={false} />
    </mesh>
  )
}

/** 頭上的名牌：牌子剛好包住名字，字盡量大；y 是牌子底邊 */
export function NameTag({ text, y = 1.25, size = 0.3 }: { text: string; y?: number; size?: number }) {
  const w = 44 + [...text].length * 62
  const tex = useMemo(() => signTexture(text, 'rgba(255,250,240,0.95)', '#5a4636', w, 88, 0.68), [text, w])
  return (
    <sprite position-y={y + size / 2} scale={[(size * w) / 88, size, 1]}>
      <spriteMaterial map={tex} transparent depthWrite={false} toneMapped={false} />
    </sprite>
  )
}
