// 開發用：網址加 ?furnlab 排出型錄上的家具；?furnlab=wear 排出所有穿戴（不會動到存檔）
// &from=14&n=10&cols=5 只看其中幾件（放大）
import { Canvas } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import * as THREE from 'three'
import { CatModel } from '../cat/CatModel'
import { CATALOG_ORDER, type FurnitureId } from '../data/furniture'
import { ITEMS } from '../data/items'
import { FurnitureModel } from '../scenes/home/FurnitureModel'
import { LAB_CATS } from './CatLab'

export function FurnLab() {
  const q = new URLSearchParams(location.search)
  const wear = q.get('furnlab') === 'wear'
  const from = Number(q.get('from') ?? 0)
  const list: string[] = wear ? Object.values(ITEMS).filter((i) => i.cat === 'wear').map((i) => i.id) : CATALOG_ORDER
  const show = list.slice(from, from + Number(q.get('n') ?? 40))
  const cols = Number(q.get('cols') ?? 5)
  const rows = Math.ceil(show.length / cols)
  const gap = wear ? 1.5 : 2.4
  const zoom = Math.min(innerWidth / (cols * gap), innerHeight / (rows * gap * 0.85 + 0.8))
  return (
    <div style={{ position: 'fixed', inset: 0, background: '#eee6da' }}>
      <Canvas shadows orthographic camera={{ position: wear ? [0, 5, 14] : [0, 12, 14], zoom, near: -50, far: 100 }} gl={{ toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.05 }}>
        <color attach="background" args={['#eee6da']} />
        <hemisphereLight args={['#fffaf2', '#d8c8b8', 1.5]} />
        <directionalLight position={[-6, 14, 8]} intensity={1.6} castShadow shadow-mapSize={[2048, 2048]} shadow-camera-left={-12} shadow-camera-right={12} shadow-camera-top={12} shadow-camera-bottom={-12} />
        {show.map((id, i) => (
          <group key={id} position={[((i % cols) - (cols - 1) / 2) * gap, 0, (Math.floor(i / cols) - (rows - 1) / 2) * gap * (wear ? 2 : 1)]} rotation-y={wear ? -0.25 : 0.25}>
            {wear ? <CatModel look={LAB_CATS[0][1]} wear={{ [ITEMS[id].slot!]: id }} /> : <FurnitureModel type={id as FurnitureId} />}
          </group>
        ))}
        <mesh rotation-x={-Math.PI / 2} receiveShadow>
          <planeGeometry args={[60, 60]} />
          <meshStandardMaterial color="#e2cfb2" roughness={1} />
        </mesh>
        <OrbitControls target={[0, 0.4, 0]} />
      </Canvas>
    </div>
  )
}
