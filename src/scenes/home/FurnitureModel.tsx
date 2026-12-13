import { RoundedBox } from '@react-three/drei'
import type { FurnitureId } from '../../data/furniture'
import { tm } from '../common/Props'
import { glowMats } from '../common/SceneLighting'

/** 程式化家具模型。原點在佔地中心，正面朝 +z */
export function FurnitureModel({ type }: { type: FurnitureId }) {
  switch (type) {
    case 'bed':
      return (
        <group>
          <RoundedBox args={[1.8, 0.35, 1.8]} radius={0.15} smoothness={3} position-y={0.18} castShadow receiveShadow material={tm('#e8a0a8')} />
          <RoundedBox args={[1.5, 0.12, 1.5]} radius={0.06} position-y={0.36} receiveShadow material={tm('#fff4ec')} />
          <RoundedBox args={[1.8, 0.5, 0.25]} radius={0.12} position={[0, 0.45, -0.78]} castShadow material={tm('#e8a0a8')} />
          <RoundedBox args={[0.55, 0.16, 0.35]} radius={0.08} position={[0, 0.48, -0.45]} material={tm('#ffffff')} />
        </group>
      )
    case 'box':
      return (
        <group>
          <RoundedBox args={[0.8, 0.55, 0.7]} radius={0.03} position-y={0.28} castShadow material={tm('#d2a468')} />
          <mesh position={[0, 0.56, 0]} material={tm('#7a5a3a')}>
            <boxGeometry args={[0.66, 0.02, 0.56]} />
          </mesh>
          <mesh position={[0, 0.6, 0.42]} rotation-x={-0.6} material={tm('#c99a5e')}>
            <boxGeometry args={[0.78, 0.02, 0.3]} />
          </mesh>
        </group>
      )
    case 'rug':
      return (
        <group>
          <mesh rotation-x={-Math.PI / 2} position-y={0.015} receiveShadow material={tm('#f2b27a')}>
            <circleGeometry args={[0.95, 32]} />
          </mesh>
          <mesh rotation-x={-Math.PI / 2} position-y={0.02} receiveShadow material={tm('#fbe1c2')}>
            <ringGeometry args={[0.55, 0.7, 32]} />
          </mesh>
        </group>
      )
    case 'tower':
      return (
        <group>
          <RoundedBox args={[0.8, 0.12, 0.8]} radius={0.04} position-y={0.06} castShadow material={tm('#c9b8a6')} />
          <mesh position-y={1} castShadow material={tm('#e3d2b8')}>
            <cylinderGeometry args={[0.1, 0.1, 2, 10]} />
          </mesh>
          <RoundedBox args={[0.7, 0.1, 0.6]} radius={0.04} position={[0.1, 1.0, 0]} castShadow material={tm('#c9b8a6')} />
          <RoundedBox args={[0.7, 0.4, 0.6]} radius={0.15} position={[-0.05, 2.1, 0]} castShadow material={tm('#c9b8a6')} />
          <mesh position={[0.25, 0.85, 0.15]} material={tm('#e86b8a')}>
            <sphereGeometry args={[0.07, 8, 6]} />
          </mesh>
        </group>
      )
    case 'sofa':
      return (
        <group>
          <RoundedBox args={[1.8, 0.4, 0.8]} radius={0.12} position-y={0.25} castShadow material={tm('#8fc0a0')} />
          <RoundedBox args={[1.8, 0.6, 0.25]} radius={0.12} position={[0, 0.6, -0.3]} castShadow material={tm('#8fc0a0')} />
          {[-0.85, 0.85].map((x) => (
            <RoundedBox key={x} args={[0.22, 0.5, 0.8]} radius={0.1} position={[x, 0.45, 0]} castShadow material={tm('#7aae8c')} />
          ))}
          <RoundedBox args={[0.4, 0.3, 0.12]} radius={0.06} position={[0.4, 0.6, -0.12]} rotation-z={0.2} material={tm('#f6d08a')} />
        </group>
      )
    case 'table':
      return (
        <group>
          <mesh position-y={0.3} castShadow material={tm('#8a6448')}>
            <cylinderGeometry args={[0.07, 0.18, 0.6, 10]} />
          </mesh>
          <mesh position-y={0.62} castShadow receiveShadow material={tm('#c9935e')}>
            <cylinderGeometry args={[0.45, 0.45, 0.07, 24]} />
          </mesh>
          <mesh position={[0.1, 0.72, 0]} material={tm('#ffffff')}>
            <cylinderGeometry args={[0.06, 0.05, 0.12, 10]} />
          </mesh>
        </group>
      )
    case 'chair':
      return (
        <group>
          <RoundedBox args={[0.55, 0.07, 0.55]} radius={0.03} position-y={0.42} castShadow material={tm('#c9935e')} />
          <RoundedBox args={[0.55, 0.5, 0.07]} radius={0.03} position={[0, 0.7, -0.24]} castShadow material={tm('#c9935e')} />
          {[[-0.22, -0.22], [0.22, -0.22], [-0.22, 0.22], [0.22, 0.22]].map(([x, z]) => (
            <mesh key={`${x}${z}`} position={[x, 0.2, z]} material={tm('#8a6448')}>
              <boxGeometry args={[0.06, 0.4, 0.06]} />
            </mesh>
          ))}
        </group>
      )
    case 'plant':
      return (
        <group>
          <mesh position-y={0.22} castShadow material={tm('#f0f0ea')}>
            <cylinderGeometry args={[0.26, 0.2, 0.44, 14]} />
          </mesh>
          {[[0, 0.8, 0, 0.32], [0.18, 0.62, 0.1, 0.22], [-0.16, 0.66, -0.06, 0.24]].map(([x, y, z, r]) => (
            <mesh key={`${x}${y}`} position={[x, y, z]} castShadow material={tm('#6fb86a')}>
              <sphereGeometry args={[r, 12, 10]} />
            </mesh>
          ))}
        </group>
      )
    case 'lamp':
      return (
        <group>
          <mesh position-y={0.04} material={tm('#5a4e46')}>
            <cylinderGeometry args={[0.22, 0.24, 0.08, 14]} />
          </mesh>
          <mesh position-y={0.8} material={tm('#5a4e46')}>
            <cylinderGeometry args={[0.03, 0.03, 1.5, 8]} />
          </mesh>
          <mesh position-y={1.55} castShadow material={glowMats.bulb}>
            <cylinderGeometry args={[0.18, 0.3, 0.35, 16, 1, true]} />
          </mesh>
        </group>
      )
    case 'shelf':
      return (
        <group>
          <RoundedBox args={[1.8, 1.6, 0.5]} radius={0.04} position={[0, 0.8, -0.2]} castShadow material={tm('#b98a62')} />
          {[0.45, 1.05].map((y) =>
            [-0.6, -0.42, -0.25, 0.1, 0.28, 0.5].map((x, i) => (
              <mesh key={`${y}${x}`} position={[x, y + 0.15, 0.06]} material={tm(['#e86b5a', '#6bb2e8', '#f2b84b', '#8fd06b', '#c98df0', '#f7f0e0'][i])}>
                <boxGeometry args={[0.14, 0.36 - (i % 2) * 0.06, 0.3]} />
              </mesh>
            )),
          )}
        </group>
      )
    case 'scratcher':
      return (
        <group>
          <RoundedBox args={[0.8, 0.12, 0.45]} radius={0.04} position-y={0.06} rotation-x={0} castShadow material={tm('#d2a468')} />
          {[-0.3, -0.15, 0, 0.15, 0.3].map((x) => (
            <mesh key={x} position={[x, 0.125, 0]} material={tm('#a77b4a')}>
              <boxGeometry args={[0.03, 0.01, 0.4]} />
            </mesh>
          ))}
        </group>
      )
    case 'yarn':
      return (
        <group>
          <mesh position-y={0.18} castShadow material={tm('#e86b8a')}>
            <sphereGeometry args={[0.18, 14, 10]} />
          </mesh>
          <mesh position-y={0.18} rotation={[0.6, 0, 0.3]} material={tm('#c94f70')}>
            <torusGeometry args={[0.18, 0.015, 6, 20]} />
          </mesh>
        </group>
      )
  }
}
