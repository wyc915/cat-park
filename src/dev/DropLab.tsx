// 開發用：網址加 ?droplab 會排出所有地上掉落物的立體模型（不會動到存檔）
import { Canvas } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import * as THREE from 'three'
import { DropModel } from '../scenes/common/DropModel'

const ITEMS = ['branch', 'stone', 'iron', 'clay', 'acorn', 'pinecone', 'petal', 'clover', 'apple', 'orange', 'peach', '__money', 'starPiece', 'shellClam', 'shellScallop', 'seaStar', 'shellConch', 'seaGlass', 'pearl']

export function DropLab() {
  return (
    <div style={{ position: 'fixed', inset: 0, background: '#eef0e6' }}>
      <Canvas shadows orthographic camera={{ position: [0, 6, 6], zoom: 170 }} gl={{ toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.05 }}>
        <color attach="background" args={['#eef0e6']} />
        <hemisphereLight args={['#fffaf2', '#cfc4b4', 1.5]} />
        <directionalLight position={[-6, 12, 8]} intensity={1.8} castShadow />
        {ITEMS.map((it, i) => (
          <group key={it} position={[((i % 5) - 2) * 1.3, 0, (Math.floor(i / 5) - 1) * 1.4]} scale={2.5}>
            <DropModel item={it} />
          </group>
        ))}
        <mesh rotation-x={-Math.PI / 2} receiveShadow>
          <planeGeometry args={[40, 40]} />
          <meshStandardMaterial color="#cfe3b4" roughness={1} />
        </mesh>
        <OrbitControls target={[0, 0, 0]} />
      </Canvas>
    </div>
  )
}
