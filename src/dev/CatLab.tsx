// 開發用：網址加 ?catlab 會顯示定稿的 12 隻貓，方便對照調整造型（不會動到存檔）
import { Canvas } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import * as THREE from 'three'
import { CatModel, type CatMotion } from '../cat/CatModel'
import type { CatAnim } from '../systems/playerAction'
import type { CatLook } from '../data/cat'

const L = (breed: CatLook['breed'], pattern: CatLook['pattern'], color1: string, color2: string, tuft = false): CatLook => ({ breed, pattern, color1, color2, eye: '#3a2723', tuft })

export const LAB_CATS: [string, CatLook][] = [
  ['茶茶', L('mix', 'tabby', '#b47a4e', '#8a5634', true)],
  ['橘虎斑', L('mix', 'tabby', '#eda65e', '#d27f3c')],
  ['奶油', L('mix', 'solid', '#f2e7d3', '#f2e7d3')],
  ['黑灰', L('mix', 'solid', '#57504f', '#57504f')],
  ['三花', L('mix', 'calico', '#eda65e', '#5e4c45')],
  ['藍灰', L('mix', 'solid', '#9ba4b6', '#9ba4b6')],
  ['賓士', L('mix', 'tuxedo', '#3f3a3a', '#3f3a3a')],
  ['乳牛', L('mix', 'calico', '#3f3a3a', '#3f3a3a')],
  ['灰虎斑', L('mix', 'tabby', '#bdbcbd', '#7f7e83')],
  ['玳瑁', L('mix', 'tortie', '#4a3f3c', '#c9773c')],
  ['重點色長毛', L('longhair', 'pointed', '#f2e7d3', '#6b4a3a')],
  ['藍白長毛', L('longhair', 'tuxedo', '#8f98ab', '#8f98ab')],
]

export function CatLab() {
  // ?catlab&only=0,4 只看指定幾隻（放大）；&yaw=-0.75 調整朝向
  const q = new URLSearchParams(location.search)
  const only = q.get('only')?.split(',').map(Number)
  const yaw = Number(q.get('yaw') ?? -0.75)
  const cats = only ? LAB_CATS.filter((_, i) => only.includes(i)) : LAB_CATS
  const cols = Math.min(4, cats.length)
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
  const zoom = Math.min(innerWidth / (cols * 1.5 + 0.4), innerHeight / (rows * 1.25 + 0.6))
  return (
    <div style={{ position: 'fixed', inset: 0, background: '#f1ebe6' }}>
      <Canvas shadows orthographic camera={{ position: [0, 5, 14], zoom }} gl={{ toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.05 }}>
        <color attach="background" args={['#f1ebe6']} />
        <hemisphereLight args={['#fffaf2', '#d8c8b8', 1.5]} />
        <directionalLight position={[-3, 8, 6]} intensity={1.6} castShadow shadow-mapSize={[2048, 2048]} shadow-camera-left={-8} shadow-camera-right={8} shadow-camera-top={6} shadow-camera-bottom={-6} />
        {cats.map(([name, look], i) => {
          const x = ((i % cols) - (cols - 1) / 2) * 1.5
          const z = (Math.floor(i / cols) - (rows - 1) / 2) * 2.2
          return (
            <group key={name} position={[x, 0, z]} rotation-y={yaw}>
              <CatModel look={look} motion={motion} wear={wear} />
            </group>
          )
        })}
        <mesh rotation-x={-Math.PI / 2} receiveShadow>
          <planeGeometry args={[40, 40]} />
          <shadowMaterial opacity={0.18} />
        </mesh>
        <OrbitControls target={[0, 0.3, 0]} />
      </Canvas>
    </div>
  )
}
