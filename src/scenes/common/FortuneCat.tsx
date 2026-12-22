// 廣場噴水池：金色招財貓。許願撈到魚乾幣時會揮手，池裡跳出幾枚金幣
import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { FOUNTAIN } from '../../data/townMap'
import { clay } from './Building'
import { glowMats } from './SceneLighting'

/** 最近一次中獎的時間與揮手秒數 */
export const fortune = { t: -1e9, secs: 0 }
export function fortuneWave(big: boolean) {
  fortune.t = performance.now()
  fortune.secs = big ? 5 : 3.2
}

const BASIN = [[0, 0], [1.62, 0], [1.7, 0.08], [1.7, 0.52], [1.63, 0.62], [1.46, 0.62], [1.38, 0.54], [1.36, 0.3], [0, 0.3]].map(([x, y]) => new THREE.Vector2(x, y))
const gold = new THREE.MeshStandardMaterial({ color: '#ffd042', roughness: 0.34, metalness: 0.18, emissive: '#ffa800', emissiveIntensity: 0.16 })
const pale = new THREE.MeshStandardMaterial({ color: '#ffeaa6', roughness: 0.4, metalness: 0.15, emissive: '#ffb020', emissiveIntensity: 0.12 })
const INK = clay('#4a3328')
const RED = clay('#e2574c')
const bodyGeo = new THREE.LatheGeometry(
  [[0, 0], [0.56, 0], [0.7, 0.1], [0.74, 0.3], [0.68, 0.58], [0.54, 0.86], [0.42, 1.04], [0.2, 1.12], [0, 1.14]].map(([x, y]) => new THREE.Vector2(x, y)), 36)
const smile = new THREE.TorusGeometry(0.055, 0.014, 8, 14, Math.PI)
const coinGeo = new THREE.CylinderGeometry(0.12, 0.12, 0.035, 16)
const JETS = 8
const COINS = 9

export function FortuneFountain() {
  const water = useRef<THREE.Group>(null)
  const arm = useRef<THREE.Group>(null)
  const cat = useRef<THREE.Group>(null)
  const coins = useRef<THREE.Group>(null)
  useFrame((s) => {
    const t = s.clock.elapsedTime
    // 從貓的腳邊往外噴的小水柱
    water.current?.children.forEach((c, i) => {
      const k = (t * 0.75 + (i % 3) / 3) % 1
      const a = (Math.floor(i / 3) / JETS) * Math.PI * 2 + 0.2
      const r = 0.8 + k * 0.42
      c.position.set(Math.sin(a) * r, 0.55 + Math.sin(k * Math.PI) * 0.42, Math.cos(a) * r)
      c.scale.setScalar(0.65 + Math.sin(k * Math.PI) * 0.5)
    })
    const age = (performance.now() - fortune.t) / 1000
    const on = age >= 0 && age < fortune.secs
    // 起手和收手都慢慢來，中間一下一下招手
    const ease = on ? Math.min(1, age / 0.25, (fortune.secs - age) / 0.35) : 0
    if (arm.current) {
      const w = (1 - Math.cos(age * 9)) / 2
      arm.current.rotation.set(ease * (0.15 + w * 0.95), 0, 0.12 + ease * Math.sin(age * 9) * 0.12)
    }
    if (cat.current) cat.current.rotation.z = ease * Math.sin(age * 4.5) * 0.045
    const g = coins.current
    if (g) {
      const f = (age - 0.05) / 1.25
      g.visible = f >= 0 && f <= 1
      if (g.visible)
        g.children.forEach((c, i) => {
          const a = (i / COINS) * Math.PI * 2
          const r = 0.55 + f * 0.62
          c.position.set(Math.sin(a) * r, 0.5 + Math.sin(f * Math.PI) * (1.5 + (i % 3) * 0.35), Math.cos(a) * r)
          c.rotation.set(age * 9 + i, i, 0)
        })
    }
  })
  return (
    <group position={[FOUNTAIN.x, 0, FOUNTAIN.z]}>
      <mesh receiveShadow castShadow material={clay('#ffecd4')}><latheGeometry args={[BASIN, 48]} /></mesh>
      <mesh position-y={0.5} rotation-x={-Math.PI / 2} material={glowMats.pond}><circleGeometry args={[1.38, 40]} /></mesh>
      {[0.98, 1.18].map((r) => (
        <mesh key={r} position-y={0.505} rotation-x={-Math.PI / 2} material={clay('#a6f3f2')}><ringGeometry args={[r, r + 0.03, 40]} /></mesh>
      ))}
      {/* 紅色圓座墊 */}
      <mesh position-y={0.58} castShadow receiveShadow material={RED}><cylinderGeometry args={[0.8, 0.86, 0.2, 36]} /></mesh>
      <mesh position-y={0.68} rotation-x={Math.PI / 2} material={pale}><torusGeometry args={[0.79, 0.045, 8, 36]} /></mesh>

      {/* 面向鏡頭（斜角與直角兩種視角中間） */}
      <group position-y={0.68} rotation-y={0.5} scale={1.12} userData={{ noMerge: true }}>
        <group ref={cat}>
          <mesh geometry={bodyGeo} castShadow material={gold} />
          {/* 頭、耳朵 */}
          <mesh position-y={1.44} scale={[0.7, 0.58, 0.6]} castShadow material={gold}><sphereGeometry args={[1, 36, 26]} /></mesh>
          {[-1, 1].map((s) => (
            <group key={s}>
              <mesh position={[s * 0.4, 1.96, 0]} rotation-z={-s * 0.24} scale={[1, 1, 0.62]} castShadow material={gold}><coneGeometry args={[0.25, 0.52, 20]} /></mesh>
              <mesh position={[s * 0.4, 1.94, 0.1]} rotation-z={-s * 0.24} scale={[1, 1, 0.5]} material={clay('#ff9f94')}><coneGeometry args={[0.14, 0.34, 16]} /></mesh>
              {/* 豆豆眼、腮紅、鬍鬚 */}
              <mesh position={[s * 0.25, 1.49, 0.545]} scale={[0.85, 1.15, 0.5]} material={INK}><sphereGeometry args={[0.068, 14, 12]} /></mesh>
              <mesh position={[s * 0.41, 1.35, 0.475]} rotation-y={s * 0.6} scale={[1.25, 0.75, 0.35]} material={clay('#ff9a8a')}><sphereGeometry args={[0.085, 14, 10]} /></mesh>
              <mesh position={[s * 0.054, 1.35, 0.6]} rotation-z={Math.PI} geometry={smile} material={INK} />
              {[0.1, -0.1].map((r) => (
                <mesh key={r} position={[s * 0.66, 1.4 + r * 0.5, 0.33]} rotation={[0, -s * 0.55, Math.PI / 2 + s * r * 1.6]} material={INK}><capsuleGeometry args={[0.011, 0.2, 4, 6]} /></mesh>
              ))}
              <mesh position={[s * 0.36, 0.09, 0.52]} scale={[1, 0.62, 1.2]} castShadow material={gold}><sphereGeometry args={[0.19, 18, 14]} /></mesh>
            </group>
          ))}
          <mesh position={[0, 1.4, 0.6]} scale={[1.3, 0.85, 0.7]} material={clay('#e8756a')}><sphereGeometry args={[0.038, 10, 8]} /></mesh>
          {/* 紅項圈與鈴鐺 */}
          <mesh position-y={1.0} rotation-x={Math.PI / 2 + 0.08} material={RED}><torusGeometry args={[0.46, 0.065, 12, 36]} /></mesh>
          <mesh position={[0, 0.9, 0.51]} castShadow material={pale}><sphereGeometry args={[0.115, 18, 14]} /></mesh>
          <mesh position={[0, 0.87, 0.615]} material={INK}><sphereGeometry args={[0.025, 8, 8]} /></mesh>
          {/* 尾巴 */}
          <mesh position={[0.28, 0.2, -0.66]} castShadow material={gold}><sphereGeometry args={[0.2, 18, 14]} /></mesh>
          {/* 左手抱著小判金幣（浮雕是一條魚） */}
          <mesh position={[0.42, 0.68, 0.38]} rotation={[-0.5, 0.3, -0.75]} castShadow material={gold}><capsuleGeometry args={[0.13, 0.3, 8, 16]} /></mesh>
          <group position={[0.2, 0.47, 0.72]} rotation={[-0.12, 0.1, -0.12]}>
            <mesh rotation-x={Math.PI / 2} scale={[0.24, 1, 0.34]} castShadow material={pale}><cylinderGeometry args={[1, 1, 0.06, 32]} /></mesh>
            <mesh scale={[0.27, 0.37, 1]} material={clay('#f0a024')}><torusGeometry args={[0.93, 0.1, 8, 36]} /></mesh>
            <mesh position={[0, 0.02, 0.04]} scale={[0.1, 0.065, 0.02]} material={clay('#c98420')}><sphereGeometry args={[1, 16, 10]} /></mesh>
            <mesh position={[-0.12, 0.02, 0.04]} rotation-z={-Math.PI / 2} scale={[1, 1, 0.3]} material={clay('#c98420')}><coneGeometry args={[0.055, 0.08, 3]} /></mesh>
          </group>
          {/* 舉起來招手的右手：從肩膀轉 */}
          <group position={[-0.52, 0.84, 0.16]}>
            <group ref={arm} rotation-z={0.12}>
              <mesh position={[-0.2, 0.46, 0.06]} rotation-z={0.26} castShadow material={gold}><capsuleGeometry args={[0.16, 0.84, 10, 18]} /></mesh>
              <mesh position={[-0.33, 1.02, 0.1]} scale={[1.15, 1.08, 1]} castShadow material={gold}><sphereGeometry args={[0.2, 20, 16]} /></mesh>
              <mesh position={[-0.33, 0.98, 0.285]} scale={[1.2, 0.95, 0.4]} material={clay('#ff9f94')}><sphereGeometry args={[0.075, 12, 10]} /></mesh>
              {[-0.09, 0, 0.09].map((x) => (
                <mesh key={x} position={[-0.33 + x * 1.15, 1.13 - Math.abs(x) * 0.35, 0.265]} scale={[1, 1, 0.5]} material={clay('#ff9f94')}><sphereGeometry args={[0.032, 8, 8]} /></mesh>
              ))}
            </group>
          </group>
        </group>
      </group>

      <group ref={water} userData={{ noMerge: true }}>
        {Array.from({ length: JETS * 3 }, (_, i) => (
          <mesh key={i} material={glowMats.pond}><sphereGeometry args={[0.07, 10, 8]} /></mesh>
        ))}
      </group>
      <group ref={coins} visible={false} userData={{ noMerge: true }}>
        {Array.from({ length: COINS }, (_, i) => <mesh key={i} geometry={coinGeo} material={gold} />)}
      </group>
    </group>
  )
}
