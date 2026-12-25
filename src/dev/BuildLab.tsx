// 開發用：網址加 ?buildlab 會排出所有建築，方便對照定稿調整（不會動到存檔）
// ?buildlab&homes 看五種住宅外觀（&homes=1 只看第一種，&night 看晚上亮燈）
// &only=cafe,home 只看指定幾棟；&cam=far 用遊戲裡的遠景角度
import { Canvas } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import * as THREE from 'three'
import { glowMats } from '../scenes/common/SceneLighting'
import { BUILDINGS } from '../data/buildings'
import { Building } from '../scenes/common/Building'
import { HOME_LOOKS } from '../data/homeLooks'
import { HomeLook } from '../scenes/common/HomeLooks'

/** 五種住宅外觀並排，底線對齊 */
function HomeLab({ pick, night }: { pick: string; night: boolean }) {
  const list = pick ? HOME_LOOKS.filter((_, i) => pick.split(',').includes(String(i + 1))) : HOME_LOOKS
  const gap = 8.6
  const tall = pick && !pick.includes('5') ? 11 : 17.5
  const el = 0.42
  if (night) {
    glowMats.window.emissiveIntensity = 1.1
    glowMats.bulb.emissiveIntensity = 2.1
  }
  const bg = night ? '#4a5078' : '#fff6eb'
  const zoom = Math.min(innerWidth / (list.length * gap + 0.6), innerHeight / tall)
  const cy = tall / 2 - 3.6
  return (
    <div style={{ position: 'fixed', inset: 0, background: bg }}>
      <Canvas shadows orthographic dpr={2} camera={{ position: [0, cy + 60 * Math.sin(el), 60 * Math.cos(el)], zoom }} gl={{ toneMapping: THREE.NeutralToneMapping, toneMappingExposure: 1.05 }}>
        <color attach="background" args={[bg]} />
        <hemisphereLight args={night ? ['#aab4e8', '#6a6488', 1.5] : ['#fffaf4', '#f3e9e3', 2.65]} />
        <directionalLight position={[-14, 30, 18]} intensity={night ? 0.5 : 1.15} color={night ? '#c0ccff' : '#ffffff'} castShadow shadow-mapSize={[4096, 4096]} shadow-camera-left={-30} shadow-camera-right={30} shadow-camera-top={24} shadow-camera-bottom={-24} shadow-radius={4} shadow-bias={-0.0004} shadow-normalBias={0.03} />
        {list.map((h, i) => (
          <group key={h.id} position={[(i - (list.length - 1) / 2) * gap, 0, 0]} rotation-y={-0.56}><HomeLook id={h.id} /></group>
        ))}
        <mesh rotation-x={-Math.PI / 2} position-y={-0.05} receiveShadow><planeGeometry args={[200, 200]} /><shadowMaterial opacity={0.09} /></mesh>
        <OrbitControls target={[0, cy, 0]} />
      </Canvas>
      <div style={{ position: 'absolute', bottom: 28, left: '50%', width: list.length * gap * zoom, transform: 'translateX(-50%)', display: 'flex', textAlign: 'center', color: night ? '#fff6eb' : '#5d4c45', font: '700 22px/1.5 sans-serif' }}>
        {list.map((h) => <div key={h.id} style={{ flex: 1 }}>{HOME_LOOKS.indexOf(h) + 1}. {h.name}<br /><span style={{ fontSize: 18, opacity: 0.75 }}>🐟 {h.cost ? h.cost.toLocaleString() : '免費（一開始就有）'}</span></div>)}
      </div>
    </div>
  )
}

export function BuildLab() {
  const h = new URLSearchParams(location.search)
  return h.has('homes') ? <HomeLab pick={h.get('homes') ?? ''} night={h.has('night')} /> : <TownLab />
}

function TownLab() {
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
