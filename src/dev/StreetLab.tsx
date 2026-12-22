import * as THREE from 'three'
import { Canvas } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import { Bridge, Bus, BusStop, Car, Playground, Truck } from '../scenes/common/Town'
import { FortuneFountain } from '../scenes/common/FortuneCat'
import { Bench, Bush, Fence, LampPost, Tree } from '../scenes/common/Props'
import { BUS_STOP, CANAL, PLAYGROUND } from '../data/townMap'

export function StreetLab() {
  const props = [
    <LampPost x={0} z={0} />,
    <Car color="#93e6d2" />,
    <Bus color="#ffd45c" />,
    <Truck color="#ff9d8e" />,
    <Tree x={0} z={0} pine={false} />,
    <Tree x={0} z={0} pine />,
    <group>
      {[-1, 0, 1].map((x) => (
        <Bush key={x} x={x} z={0} />
      ))}
    </group>,
    <group scale={1.45}>
      <Fence from={[-1.2, 0]} to={[1.2, 0]} />
    </group>,
    <group position={[-BUS_STOP.x, 0, -BUS_STOP.z]}>
      <BusStop />
      <Bench x={BUS_STOP.x} z={BUS_STOP.z - 0.05} rot={Math.PI} />
    </group>,
    <FortuneFountain />,
    <group position-z={-CANAL.z}>
      <Bridge x={0} />
    </group>,
    <group position={[-PLAYGROUND.x + 1.4, 0, -PLAYGROUND.z]}>
      <Playground slideOnly />
    </group>,
  ]
  return (
    <div style={{ position: 'fixed', inset: 0 }}>
      <Canvas shadows orthographic camera={{ position: [0, 27, 48], zoom: Math.min(innerWidth / 20, innerHeight / 13.5) }} gl={{ toneMapping: THREE.NeutralToneMapping, toneMappingExposure: 1.05 }}>
        <color attach="background" args={['#fff6ed']} />
        <hemisphereLight args={['#fffaf4', '#f3e9e3', 2.65]} />
        <directionalLight
          position={[-5, 10, 7]}
          intensity={1.15}
          castShadow
          shadow-radius={4}
          shadow-mapSize={[1024, 1024]}
          shadow-camera-left={-15}
          shadow-camera-right={15}
          shadow-camera-top={15}
          shadow-camera-bottom={-15}
        />
        {props.map((child, i) => (
          <group
            key={i}
            position={[((i % 4) - 1.5) * 5, 0, (Math.floor(i / 4) - 1) * 8.8]}
            rotation-y={i === 8 ? 2.59 : -0.75}
            scale={[1.08, 1.18, 0.87, 1.08, 1.15, 1.2, 1, 1, 0.94, 1, 0.83, 1][i]}
          >
            {child}
          </group>
        ))}
        <mesh rotation-x={-Math.PI / 2} receiveShadow>
          <planeGeometry args={[60, 60]} />
          <shadowMaterial opacity={0.09} />
        </mesh>
        <OrbitControls target={[0, 1.18, 0]} />
      </Canvas>
    </div>
  )
}
