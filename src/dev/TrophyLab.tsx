// 開發用：網址加 ?trophylab 排出所有獎牌、獎盃；&t=monaco 只看一條賽道，&yaw=0.5 轉角度，&id=medalSpa 單獨一個（透明底，用來輸出圖示）
import { Canvas } from '@react-three/fiber'
import * as THREE from 'three'
import { PRIZES } from '../data/trophies'
import { RaceTrophy } from '../scenes/home/RaceTrophy'

export function TrophyLab() {
  const q = new URLSearchParams(location.search)
  const id = q.get('id')
  const all = PRIZES.filter((p) => (id ? p.id === id : !q.get('t') || p.track === q.get('t')))
  const rows = Math.ceil(all.length / 4)
  const yaw = Number(q.get('yaw') ?? 0.32)
  const zoom = id ? innerHeight / 1.64 : Math.min(innerWidth / 5, innerHeight / (rows * 1.65))
  return (
    <div style={{ position: 'fixed', inset: 0 }}>
      <Canvas shadows orthographic camera={{ position: [0, 3.2, 12], zoom, near: -50, far: 100 }} onCreated={({ camera }) => camera.lookAt(0, 0.62, 0)} gl={{ alpha: true, toneMapping: THREE.NeutralToneMapping, toneMappingExposure: 1.05, preserveDrawingBuffer: true }}>
        {!id && <color attach="background" args={['#dfe6ee']} />}
        <hemisphereLight args={['#fffaf2', '#d8c8b8', 1.5]} />
        <directionalLight position={[-4, 9, 8]} intensity={1.6} castShadow shadow-mapSize={[4096, 4096]} shadow-camera-left={-6} shadow-camera-right={6} shadow-camera-top={6} shadow-camera-bottom={-6} shadow-normalBias={0.01} />
        {all.map((p, n) => (
          <group key={p.id} position={id ? [0, 0, 0] : [((n % 4) - 1.5) * 1.18, ((rows - 1) / 2 - Math.floor(n / 4)) * 1.65, 0]}>
            <group rotation-y={p.kind === 'medal' ? yaw * 0.6 : yaw} position-y={p.kind === 'medal' ? (id ? 0.44 : 0.46) : 0} scale={p.kind === 'medal' && !id ? 1.12 : 1}><RaceTrophy prize={p} /></group>
            {!id && p.kind === 'trophy' && <mesh rotation-x={-Math.PI / 2} position-y={-0.001} receiveShadow><circleGeometry args={[0.55, 48]} /><meshStandardMaterial color="#c3cfdc" roughness={1} /></mesh>}
          </group>
        ))}
      </Canvas>
    </div>
  )
}
