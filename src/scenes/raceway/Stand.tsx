// 主直線旁的看台：四層彩色座位、條紋遮陽棚、小旗子
import { RoundedBox } from '@react-three/drei'
import { clay } from '../common/Building'
import { STAND_L, type standOf } from './layout'

const PASTEL = ['#f6a9b8', '#ffd08a', '#a9dcc9', '#a9cdf0', '#d6bdf0']

export function GrandStand({ stand }: { stand: ReturnType<typeof standOf> }) {
  const L = STAND_L
  return (
    <group position={stand.position} rotation-y={stand.yaw}>
      {[0, 1, 2, 3].map((i) => (
        <group key={i} position={[0, 0, -i * 1.15]}>
          <RoundedBox args={[L, 0.5 + i * 0.6, 1.15]} radius={0.08} position-y={(0.5 + i * 0.6) / 2} castShadow receiveShadow material={clay(i % 2 ? '#ffd9e0' : '#fff3e2')} />
          <RoundedBox args={[L - 0.6, 0.14, 0.5]} radius={0.06} position={[0, 0.57 + i * 0.6, -0.2]} castShadow material={clay(PASTEL[i])} />
        </group>
      ))}
      {[-1, 0, 1].map((x) => (
        <mesh key={x} position={[x * (L / 2 - 0.4), 2.6, -4.1]} castShadow material={clay('#fff3e2')}><cylinderGeometry args={[0.14, 0.16, 5.2, 10]} /></mesh>
      ))}
      {Array.from({ length: 10 }, (_, i) => (
        <RoundedBox key={i} args={[L / 10 + 0.02, 0.18, 5]} radius={0.07} position={[(i - 4.5) * (L / 10), 5, -2.2]} rotation-x={-0.14} castShadow material={clay(i % 2 ? '#fffaf0' : '#f6a9b8')} />
      ))}
      {Array.from({ length: 5 }, (_, i) => (
        <group key={i} position={[(i - 2) * 3.9, 5.3, -4.2]}>
          <mesh position-y={0.6} material={clay('#fff3e2')}><cylinderGeometry args={[0.05, 0.05, 1.6, 6]} /></mesh>
          <RoundedBox args={[0.9, 0.55, 0.05]} radius={0.02} position={[0.47, 1.1, 0]} material={clay(PASTEL[i])} />
        </group>
      ))}
    </group>
  )
}
