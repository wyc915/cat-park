// 開發用：網址加 ?catlab 會顯示定稿的 12 隻貓，方便對照調整造型（不會動到存檔）
import { Canvas } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import * as THREE from 'three'
import { CatModel, type CatMotion } from '../cat/CatModel'
import type { CatAnim } from '../systems/playerAction'

import { CAT_PRESETS as LAB_CATS } from '../data/catPresets'
export { LAB_CATS }
export function CatLab() {
  // ?catlab&only=0,4 只看指定幾隻（放大）；&yaw=-0.50 調整朝向
  const q = new URLSearchParams(location.search)
  const only = q.get('only')?.split(',').map(Number)
  const yaw = Number(q.get('yaw') ?? -0.5)
  const cats = only ? LAB_CATS.filter((_, i) => only.includes(i)) : LAB_CATS
  const cols = Math.min(cats.length === 6 ? 3 : 4, cats.length)
  const rows = Math.ceil(cats.length / cols)
  // &pose=walk|run|sit|sleep|roll|scratch|pounce|paw 預覽動作
  const pose = q.get('pose') ?? ''
  // &hat=hatFlash&neck=neckHappi&face=… 預覽穿戴
  const wear = Object.fromEntries(['hat', 'neck', 'face'].flatMap((k) => (q.get(k) ? [[k, q.get(k)!]] : [])))
  const t0 = performance.now()
  const motion = {
    get current(): CatMotion {
      const at = ((performance.now() - t0) / 1000) % 3
      if (pose === 'walk' || pose === 'run') return { speed: pose === 'run' ? 1.6 : 0.8 }
      if (pose === 'sit' || pose === 'sleep') return { speed: 0, pose }
      if (['roll', 'scratch', 'pounce', 'paw'].includes(pose)) return { speed: 0, anim: pose as CatAnim, animT: at }
      return { speed: 0 }
    },
  }
  const zoom = Math.min(innerWidth / (cols * 1.31 + 0.24), innerHeight / (rows * 1.05 + 0.15))
  return (
    <div style={{ position: 'fixed', inset: 0, background: '#f1ebe6' }}>
      <Canvas shadows orthographic camera={{ position: [0, 2.4, 14], zoom }} gl={{ toneMapping: THREE.NeutralToneMapping, toneMappingExposure: 1.05 }}>
        <color attach="background" args={['#f1ebe6']} />
        <hemisphereLight args={['#fffaf4', '#f3e9e3', 2.65]} />
        <directionalLight
          position={[-3, 8, 6]}
          intensity={1.15}
          castShadow
          shadow-radius={5}
          shadow-mapSize={[1024, 1024]}
          shadow-camera-left={-8}
          shadow-camera-right={8}
          shadow-camera-top={6}
          shadow-camera-bottom={-6}
        />
        {cats.map(([name, look], i) => {
          const x = ((i % cols) - (cols - 1) / 2) * 1.31
          const z = (Math.floor(i / cols) - (rows - 1) / 2) * 6.15
          return (
            <group key={name} position={[x, 0, z]} rotation-y={yaw}>
              <CatModel look={look} motion={motion} wear={wear} />
            </group>
          )
        })}
        <mesh rotation-x={-Math.PI / 2} receiveShadow>
          <planeGeometry args={[40, 40]} />
          <shadowMaterial opacity={0.085} />
        </mesh>
        <OrbitControls target={[0, 0.37, 0]} />
      </Canvas>
    </div>
  )
}
