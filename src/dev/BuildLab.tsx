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
  const list = only ? only.flatMap((id) => BUILDINGS.filter((b) => b.id === id)) : BUILDINGS
  const cols = Math.min(only ? 3 : 5, list.length)
  const rows = Math.ceil(list.length / cols)
  const gap = 10.35
  const far = q.get('cam') === 'far'
  const elevation = far ? 0.79 : 0.355
  const zoom = Math.min(innerWidth / (cols * gap + 2), innerHeight / (rows * gap + 1))
  return (
    <div style={{ position: 'fixed', inset: 0, background: '#fff6eb' }}>
      <Canvas
        shadows
        orthographic
        camera={{ position: [0, 3.73 + 60 * Math.sin(elevation), 60 * Math.cos(elevation)], zoom }}
        gl={{ toneMapping: THREE.NeutralToneMapping, toneMappingExposure: 1.05 }}
      >
        <color attach="background" args={['#fff6eb']} />
        <hemisphereLight args={['#fffaf4', '#f3e9e3', 2.65]} />
        <directionalLight
          position={[-14, 30, 18]}
          intensity={1.15}
          castShadow
          shadow-mapSize={[1536, 1536]}
          shadow-camera-left={-40}
          shadow-camera-right={40}
          shadow-camera-top={30}
          shadow-camera-bottom={-30}
          shadow-radius={4}
          shadow-bias={-0.0005}
        />
        {list.map((b, i) => {
          const x = ((i % cols) - (cols - 1) / 2) * gap
          const z = ((Math.floor(i / cols) - (rows - 1) / 2) * gap) / Math.sin(elevation)
          return (
            <group key={b.id} position={[x, 0, z]} rotation-y={far ? -0.72 : -0.52}>
              <Building x={0} z={0} s={b.style} />
            </group>
          )
        })}
        <mesh rotation-x={-Math.PI / 2} receiveShadow>
          <planeGeometry args={[200, 200]} />
          <shadowMaterial opacity={0.074} />
        </mesh>
        <OrbitControls target={[0, 3.73, 0]} />
      </Canvas>
    </div>
  )
}
