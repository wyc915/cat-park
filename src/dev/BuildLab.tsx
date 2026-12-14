// 開發用：網址加 ?buildlab 會排出所有建築，方便對照定稿調整（不會動到存檔）
// &only=cafe,home 只看指定幾棟；&cam=far 用遊戲裡的遠景角度
import { Canvas } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import * as THREE from 'three'
import { BUILDINGS } from '../data/buildings'
import { Building } from '../scenes/common/Building'

export function BuildLab() {
  const q = new URLSearchParams(location.search)
  const only = q.get('only')?.split(',')
  const list = only ? BUILDINGS.filter((b) => only.includes(b.id)) : BUILDINGS
  const cols = Math.min(5, list.length)
  const rows = Math.ceil(list.length / cols)
  const gap = 10.5
  const zoom = Math.min(innerWidth / (cols * gap + 2), innerHeight / (rows * gap * 0.95 + 4))
  return (
    <div style={{ position: 'fixed', inset: 0, background: '#eef0e6' }}>
      <Canvas shadows orthographic camera={{ position: [0, 43, 34], zoom }} gl={{ toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.05 }}>
        <color attach="background" args={['#eef0e6']} />
        <hemisphereLight args={['#fffaf2', '#cfc4b4', 1.5]} />
        <directionalLight position={[-14, 30, 18]} intensity={1.8} castShadow shadow-mapSize={[4096, 4096]} shadow-camera-left={-40} shadow-camera-right={40} shadow-camera-top={30} shadow-camera-bottom={-30} shadow-bias={-0.0005} />
        {list.map((b, i) => {
          const x = ((i % cols) - (cols - 1) / 2) * gap
          const z = (Math.floor(i / cols) - (rows - 1) / 2) * gap * 1.25
          return <Building key={b.id} x={x} z={z} s={b.style} />
        })}
        <mesh rotation-x={-Math.PI / 2} receiveShadow>
          <planeGeometry args={[200, 200]} />
          <meshStandardMaterial color="#cfe3b4" roughness={1} />
        </mesh>
        <OrbitControls target={[0, 1.5, 0]} />
      </Canvas>
    </div>
  )
}
