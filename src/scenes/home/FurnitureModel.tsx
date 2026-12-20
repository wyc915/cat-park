import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { RoundedBox } from '@react-three/drei'
import type * as THREE from 'three'
import { furnFx, useLamps } from '../../systems/playerAction'
import type { FurnitureId } from '../../data/furniture'
import { tm } from '../common/Props'
import { glowMats } from '../common/SceneLighting'
import { MoreFurniture } from './MoreFurniture'

/** 程式化家具模型。原點在佔地中心，正面朝 +z */
export function FurnitureModel({ type, uid }: { type: FurnitureId; uid?: string }) {
  switch (type) {
    case 'raceTrophy':
      return (
        <group>
          <RoundedBox args={[0.6, 0.18, 0.6]} radius={0.05} position-y={0.09} castShadow material={tm('#f6a9b8')} />
          <RoundedBox args={[0.42, 0.14, 0.42]} radius={0.04} position-y={0.25} castShadow material={tm('#fff3e2')} />
          <mesh position-y={0.42} castShadow material={tm('#f2c33a')}><cylinderGeometry args={[0.06, 0.13, 0.24, 16]} /></mesh>
          <mesh position-y={0.72} castShadow material={tm('#f2c33a')}><cylinderGeometry args={[0.27, 0.13, 0.4, 24]} /></mesh>
          <mesh position-y={0.92} castShadow material={tm('#ffdf7a')}><cylinderGeometry args={[0.3, 0.3, 0.06, 24]} /></mesh>
          {[-1, 1].map((s) => (
            <group key={s}>
              <mesh position={[s * 0.28, 0.74, 0]} castShadow material={tm('#f2c33a')}><torusGeometry args={[0.11, 0.03, 8, 20]} /></mesh>
              <mesh position={[s * 0.17, 1.03, 0]} castShadow material={tm('#f2c33a')}><coneGeometry args={[0.1, 0.2, 4]} /></mesh>
            </group>
          ))}
          <mesh position={[0, 0.7, 0.2]} scale={[0.08, 0.065, 0.03]} material={tm('#fffaf0')}><sphereGeometry args={[1, 12, 8]} /></mesh>
          {[-0.08, 0, 0.08].map((x) => (
            <mesh key={x} position={[x, 0.8 - Math.abs(x) * 0.3, 0.225]} scale={[0.03, 0.036, 0.02]} material={tm('#fffaf0')}><sphereGeometry args={[1, 10, 8]} /></mesh>
          ))}
        </group>
      )
    case 'logStool':
      return (
        <group>
          <mesh position-y={0.22} castShadow material={tm('#a8774e')}>
            <cylinderGeometry args={[0.26, 0.28, 0.44, 14]} />
          </mesh>
          <mesh position-y={0.445} material={tm('#e0c08e')}>
            <cylinderGeometry args={[0.24, 0.24, 0.02, 14]} />
          </mesh>
        </group>
      )
    case 'workbench':
      return (
        <group>
          <RoundedBox args={[1.7, 0.12, 0.75]} radius={0.04} position-y={0.62} castShadow receiveShadow material={tm('#c9935e')} />
          {[[-0.72, -0.28], [0.72, -0.28], [-0.72, 0.28], [0.72, 0.28]].map(([x, z]) => (
            <mesh key={`${x}${z}`} position={[x, 0.3, z]} castShadow material={tm('#8a6448')}>
              <boxGeometry args={[0.1, 0.6, 0.1]} />
            </mesh>
          ))}
          <mesh position={[-0.4, 0.74, 0]} rotation-y={0.4} castShadow material={tm('#7a7f88')}>
            <boxGeometry args={[0.3, 0.08, 0.1]} />
          </mesh>
          <mesh position={[-0.25, 0.71, 0.05]} rotation-y={0.4} material={tm('#8a5a3c')}>
            <boxGeometry args={[0.3, 0.04, 0.05]} />
          </mesh>
          <mesh position={[0.45, 0.74, -0.1]} castShadow material={tm('#e0c08e')}>
            <boxGeometry args={[0.45, 0.12, 0.3]} />
          </mesh>
        </group>
      )
    case 'fruitBasket':
      return (
        <group>
          <mesh position-y={0.18} castShadow material={tm('#c9935e')}>
            <cylinderGeometry args={[0.32, 0.24, 0.36, 14]} />
          </mesh>
          {[[0.1, '#e0453f'], [-0.1, '#f29a2e'], [0, '#f6a7a0']].map(([x, c], i) => (
            <mesh key={i} position={[x as number, 0.4, i === 2 ? 0.1 : -0.04]} castShadow material={tm(c as string)}>
              <sphereGeometry args={[0.12, 10, 8]} />
            </mesh>
          ))}
        </group>
      )
    case 'clayPot':
      return (
        <group>
          <mesh position-y={0.26} castShadow material={tm('#c27a52')}>
            <sphereGeometry args={[0.3, 14, 10]} />
          </mesh>
          <mesh position-y={0.5} material={tm('#a8613e')}>
            <cylinderGeometry args={[0.16, 0.2, 0.12, 14]} />
          </mesh>
          {[0, 1.2, 2.4, 3.6, 4.8].map((a) => (
            <mesh key={a} position={[Math.cos(a) * 0.08, 0.72, Math.sin(a) * 0.08]} rotation={[Math.sin(a) * 0.4, 0, Math.cos(a) * 0.4]} material={tm('#6fb86a')}>
              <coneGeometry args={[0.05, 0.4, 6]} />
            </mesh>
          ))}
        </group>
      )
    case 'sakuraLamp':
      return (
        <group>
          <mesh position-y={0.4} material={tm('#8a6448')}>
            <cylinderGeometry args={[0.04, 0.06, 0.8, 8]} />
          </mesh>
          <mesh position-y={0.95} castShadow material={glowMats.bulb}>
            <sphereGeometry args={[0.28, 14, 10]} />
          </mesh>
          {[0, 1, 2, 3, 4].map((i) => (
            <mesh key={i} position={[Math.cos(i * 1.26) * 0.26, 1.0 + (i % 2) * 0.1, Math.sin(i * 1.26) * 0.26]} material={tm('#f4b8c8')}>
              <sphereGeometry args={[0.1, 8, 6]} />
            </mesh>
          ))}
        </group>
      )
    case 'stoneLantern':
      return (
        <group>
          <mesh position-y={0.1} castShadow material={tm('#a7a29a')}>
            <cylinderGeometry args={[0.28, 0.32, 0.2, 8]} />
          </mesh>
          <mesh position-y={0.4} material={tm('#a7a29a')}>
            <cylinderGeometry args={[0.1, 0.12, 0.4, 8]} />
          </mesh>
          <mesh position-y={0.72} castShadow material={glowMats.window}>
            <boxGeometry args={[0.34, 0.26, 0.34]} />
          </mesh>
          <mesh position-y={0.96} castShadow material={tm('#958f86')}>
            <coneGeometry args={[0.36, 0.25, 4]} />
          </mesh>
        </group>
      )
    case 'pineTree':
      return (
        <group>
          <mesh position-y={0.15} material={tm('#c27a52')}>
            <cylinderGeometry args={[0.2, 0.16, 0.3, 12]} />
          </mesh>
          {[0, 1, 2].map((i) => (
            <mesh key={i} position-y={0.45 + i * 0.25} castShadow material={tm('#4f8a5a')}>
              <coneGeometry args={[0.32 - i * 0.08, 0.36, 10]} />
            </mesh>
          ))}
          {[0, 2.1, 4.2].map((a) => (
            <mesh key={a} position={[Math.cos(a) * 0.2, 0.5, Math.sin(a) * 0.2]} material={tm('#8a5a3c')}>
              <sphereGeometry args={[0.06, 8, 6]} />
            </mesh>
          ))}
        </group>
      )
    case 'ironLamp':
      return (
        <group>
          <mesh position-y={0.03} material={tm('#3a3a40')}>
            <cylinderGeometry args={[0.2, 0.22, 0.06, 12]} />
          </mesh>
          <mesh position-y={0.7} material={tm('#3a3a40')}>
            <cylinderGeometry args={[0.025, 0.025, 1.3, 8]} />
          </mesh>
          <mesh position-y={1.4} castShadow material={glowMats.bulb}>
            <octahedronGeometry args={[0.18, 0]} />
          </mesh>
        </group>
      )
    case 'wreath':
      return (
        <group position-y={0.02}>
          <mesh rotation-x={-Math.PI / 2} material={tm('#6f9a52')}>
            <torusGeometry args={[0.3, 0.09, 8, 18]} />
          </mesh>
          {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
            <mesh key={i} position={[Math.cos(i * 0.785) * 0.3, 0.08, Math.sin(i * 0.785) * 0.3]} material={tm('#8a5a3c')}>
              <sphereGeometry args={[0.06, 8, 6]} />
            </mesh>
          ))}
        </group>
      )
    case 'cloverFrame':
      return (
        <group>
          <RoundedBox args={[0.55, 0.65, 0.08]} radius={0.03} position={[0, 0.42, -0.2]} rotation-x={-0.15} castShadow material={tm('#c9935e')} />
          <mesh position={[0, 0.43, -0.15]} rotation-x={-0.15} material={tm('#fff8ea')}>
            <planeGeometry args={[0.42, 0.52]} />
          </mesh>
          {[0, 1, 2, 3].map((i) => (
            <mesh key={i} position={[Math.cos(i * 1.57) * 0.06, 0.45 + Math.sin(i * 1.57) * 0.06, -0.14]} rotation-x={-0.15} material={tm('#5fae58')}>
              <circleGeometry args={[0.06, 10]} />
            </mesh>
          ))}
          <mesh position={[0, 0.1, -0.12]} material={tm('#8a6448')}>
            <boxGeometry args={[0.3, 0.2, 0.2]} />
          </mesh>
        </group>
      )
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
      // 開口的紙箱：貓可以鑽進去，只露出頭。
      // 各片之間不重疊（重疊的同平面會互相搶著畫而破圖），箱蓋從箱口邊緣往外翻開。
      return (
        <group>
          <mesh position-y={0.02} receiveShadow material={tm('#b8884e')}>
            <boxGeometry args={[0.72, 0.03, 0.62]} />
          </mesh>
          {/* 前後兩片包住兩側，側板只填在中間 */}
          <mesh position={[0, 0.22, 0.335]} castShadow receiveShadow material={tm('#d2a468')}>
            <boxGeometry args={[0.8, 0.44, 0.04]} />
          </mesh>
          <mesh position={[0, 0.22, -0.335]} castShadow receiveShadow material={tm('#d2a468')}>
            <boxGeometry args={[0.8, 0.44, 0.04]} />
          </mesh>
          <mesh position={[0.38, 0.215, 0]} castShadow receiveShadow material={tm('#cc9d62')}>
            <boxGeometry args={[0.04, 0.43, 0.63]} />
          </mesh>
          <mesh position={[-0.38, 0.215, 0]} castShadow receiveShadow material={tm('#cc9d62')}>
            <boxGeometry args={[0.04, 0.43, 0.63]} />
          </mesh>
          {/* 箱蓋：以箱口外緣為軸往外上翻 */}
          <group position={[0, 0.44, 0.355]} rotation-x={-0.5}>
            <mesh position={[0, 0, 0.15]} castShadow material={tm('#c99a5e')}>
              <boxGeometry args={[0.76, 0.02, 0.3]} />
            </mesh>
          </group>
          <group position={[0, 0.44, -0.355]} rotation-x={0.5}>
            <mesh position={[0, 0, -0.15]} castShadow material={tm('#c99a5e')}>
              <boxGeometry args={[0.76, 0.02, 0.3]} />
            </mesh>
          </group>
          <group position={[-0.4, 0.43, 0]} rotation-z={-0.5}>
            <mesh position={[-0.13, 0, 0]} castShadow material={tm('#c99a5e')}>
              <boxGeometry args={[0.26, 0.02, 0.6]} />
            </mesh>
          </group>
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
    case 'stove':
      return (
        <group>
          <RoundedBox args={[1.8, 0.9, 0.7]} radius={0.05} position={[0, 0.45, -0.1]} castShadow material={tm('#f4f0ea')} />
          <RoundedBox args={[1.86, 0.06, 0.76]} radius={0.02} position={[0, 0.92, -0.1]} material={tm('#8fc0a0')} />
          {[-0.45, 0.05].map((x) => (
            <mesh key={x} position={[x, 0.97, -0.1]} material={tm('#3a3a3a')}>
              <cylinderGeometry args={[0.17, 0.17, 0.04, 14]} />
            </mesh>
          ))}
          <mesh position={[-0.45, 1.08, -0.1]} material={tm('#e86b5a')}>
            <cylinderGeometry args={[0.16, 0.14, 0.18, 14]} />
          </mesh>
          <RoundedBox args={[0.5, 0.25, 0.4]} radius={0.04} position={[0.6, 1.05, -0.1]} material={tm('#c9cfd6')} />
          <mesh position={[0, 0.45, 0.26]} material={tm('#c9cfd6')}>
            <planeGeometry args={[1.4, 0.5]} />
          </mesh>
        </group>
      )
    case 'aquarium':
      return (
        <group>
          <RoundedBox args={[0.8, 0.5, 0.6]} radius={0.04} position-y={0.25} castShadow material={tm('#8a6448')} />
          <mesh position-y={0.85} material={glowMats.fountain}>
            <boxGeometry args={[0.76, 0.6, 0.56]} />
          </mesh>
          <mesh position={[0.1, 0.85, 0]} scale={[1, 0.5, 0.3]} material={tm('#f2b84b')}>
            <sphereGeometry args={[0.1, 10, 8]} />
          </mesh>
          <mesh position={[-0.15, 0.75, 0.1]} scale={[1, 0.5, 0.3]} material={tm('#e86b5a')}>
            <sphereGeometry args={[0.08, 10, 8]} />
          </mesh>
        </group>
      )
    case 'luckycat':
      return <LuckyCat uid={uid} />
    case 'fishpillow':
      return (
        <group position-y={0.15}>
          <mesh castShadow material={tm('#6bb2e8')} scale={[1.6, 0.8, 0.6]}>
            <sphereGeometry args={[0.2, 14, 10]} />
          </mesh>
          <mesh position={[-0.38, 0, 0]} rotation-z={Math.PI / 2} material={tm('#6bb2e8')} scale={[1, 1, 0.4]}>
            <coneGeometry args={[0.15, 0.2, 3]} />
          </mesh>
          <mesh position={[0.2, 0.05, 0.11]} material={tm('#2e2a2b')}>
            <sphereGeometry args={[0.025, 6, 6]} />
          </mesh>
        </group>
      )
    case 'catlamp':
      return <CatLamp uid={uid} />
    case 'xmasTree':
      return (
        <group>
          <mesh position-y={0.15} material={tm('#8a5a3c')}>
            <cylinderGeometry args={[0.08, 0.1, 0.3, 8]} />
          </mesh>
          {[0, 1, 2].map((i) => (
            <mesh key={i} position-y={0.5 + i * 0.38} castShadow material={tm('#3f8a4f')}>
              <coneGeometry args={[0.45 - i * 0.11, 0.6, 12]} />
            </mesh>
          ))}
          <mesh position-y={1.6} material={glowMats.bulb}>
            <octahedronGeometry args={[0.1]} />
          </mesh>
          {[[0.25, 0.5, 0.2, '#e86b5a'], [-0.2, 0.75, 0.2, '#f2c33a'], [0.12, 1.0, -0.2, '#6bb2e8'], [-0.25, 0.45, -0.15, '#f07ca0']].map(([x, y, z, c], i) => (
            <mesh key={i} position={[x as number, y as number, z as number]} material={tm(c as string)}>
              <sphereGeometry args={[0.05, 8, 6]} />
            </mesh>
          ))}
        </group>
      )
    case 'yarn':
      return <Yarn uid={uid} />
    default:
      return <MoreFurniture type={type} uid={uid} />
  }
}

/** 招財貓：被摸時舉起的手會招一招 */
function LuckyCat({ uid }: { uid?: string }) {
  const arm = useRef<THREE.Group>(null)
  useFrame(() => {
    const at = uid ? furnFx.get(uid) : undefined
    const t = at === undefined ? 99 : (performance.now() - at) / 1000
    if (arm.current) arm.current.rotation.z = t >= 0 && t < 2.4 ? Math.sin(t * 9) * 0.5 * (1 - t / 2.4) : 0
  })
  return (
    <group>
      <mesh position-y={0.3} castShadow material={tm('#ffffff')} scale={[1, 1.2, 0.9]}>
        <sphereGeometry args={[0.25, 16, 12]} />
      </mesh>
      <mesh position-y={0.68} castShadow material={tm('#ffffff')}>
        <sphereGeometry args={[0.22, 16, 12]} />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * 0.12, 0.88, 0]} rotation-z={s * -0.3} material={tm('#ffffff')}>
          <coneGeometry args={[0.07, 0.12, 8]} />
        </mesh>
      ))}
      {/* 手以肩膀為軸擺動 */}
      <group ref={arm} position={[0.2, 0.7, 0.05]}>
        <mesh position={[0.04, 0.1, 0]} rotation-z={-0.4} material={tm('#ffffff')}>
          <capsuleGeometry args={[0.05, 0.18, 4, 8]} />
        </mesh>
      </group>
      <mesh position={[0, 0.45, 0.2]} material={tm('#f2c33a')}>
        <cylinderGeometry args={[0.08, 0.08, 0.02, 14]} />
      </mesh>
      <mesh position={[0, 0.5, 0.18]} rotation-x={Math.PI / 2} material={tm('#d6383f')}>
        <torusGeometry args={[0.17, 0.02, 6, 20]} />
      </mesh>
    </group>
  )
}

/** 貓咪夜燈：可以開關 */
function CatLamp({ uid }: { uid?: string }) {
  const off = useLamps((s) => (uid ? !!s.off[uid] : false))
  const mat = off ? tm('#efe6d2') : glowMats.bulb
  return (
    <group>
      <mesh position-y={0.04} material={tm('#e8e2d6')}>
        <cylinderGeometry args={[0.2, 0.22, 0.08, 14]} />
      </mesh>
      <mesh position-y={0.32} material={mat}>
        <sphereGeometry args={[0.24, 16, 12]} />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * 0.12, 0.54, 0]} rotation-z={s * -0.35} material={mat}>
          <coneGeometry args={[0.07, 0.13, 8]} />
        </mesh>
      ))}
    </group>
  )
}

/** 毛線球：被撲到時滾出去再慢慢滾回來 */
function Yarn({ uid }: { uid?: string }) {
  const ball = useRef<THREE.Group>(null)
  useFrame(() => {
    const at = uid ? furnFx.get(uid) : undefined
    const t = at === undefined ? 99 : (performance.now() - at) / 1000
    const g = ball.current
    if (!g) return
    // 0~0.5 秒滾出去 0.6，之後 1.5 秒滾回原位
    const out = t < 0 || t > 2 ? 0 : t < 0.5 ? Math.sin((t / 0.5) * Math.PI / 2) : 1 - (t - 0.5) / 1.5
    g.position.z = -out * 0.6
    g.rotation.x = -g.position.z / 0.18
  })
  return (
    <group ref={ball}>
      <mesh position-y={0.18} castShadow material={tm('#e86b8a')}>
        <sphereGeometry args={[0.18, 14, 10]} />
      </mesh>
      <mesh position-y={0.18} rotation={[0.6, 0, 0.3]} material={tm('#c94f70')}>
        <torusGeometry args={[0.18, 0.015, 6, 20]} />
      </mesh>
    </group>
  )
}
