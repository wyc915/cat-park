// 小鎮這一側：北邊大道盡頭的拱門、往海上的棧橋、遠方的賽車島（只是布景，真正的島是另一個場景）
import { TOWN_ARCH } from '../../data/raceway'
import { SEA_Y } from '../../data/island'
import { clay } from '../common/Building'
import { CatArch, Pier } from './parts'

const FAR_X = -90
const WHEEL = ['#f6a9b8', '#ffd08a', '#a9dcc9', '#a9cdf0']

export function RaceGate() {
  return (
    <group position={[TOWN_ARCH.x, 0, TOWN_ARCH.z]}>
      <group position-x={-0.5} rotation-y={Math.PI / 2}>
        <CatArch span={4.2} height={3.3} />
      </group>
      <group position-x={-0.4} rotation-y={Math.PI}>
        <Pier length={47} />
      </group>
      <group position={[FAR_X - TOWN_ARCH.x, SEA_Y, 0]}>
        <mesh scale={[19, 0.7, 14]} material={clay('#f6e3bd')}><sphereGeometry args={[1, 36, 10]} /></mesh>
        <mesh position-y={0.3} scale={[15.5, 0.8, 11]} material={clay('#b5dd8c')}><sphereGeometry args={[1, 36, 10]} /></mesh>
        {/* 遠方的摩天輪，看得出那裡是樂園 */}
        <group position={[2, 6.4, -3]} rotation-y={Math.PI / 4}>
          <mesh material={clay('#f6a9b8')}><torusGeometry args={[4.4, 0.22, 8, 36]} /></mesh>
          {[0, 1, 2, 3].map((i) => (
            <mesh key={i} rotation-z={(i * Math.PI) / 4} material={clay('#fff3e2')}><cylinderGeometry args={[0.09, 0.09, 8.8, 6]} /></mesh>
          ))}
          {Array.from({ length: 8 }, (_, i) => (
            <mesh key={i} position={[Math.cos((i * Math.PI) / 4) * 4.4, Math.sin((i * Math.PI) / 4) * 4.4, 0]} material={clay(WHEEL[i % 4])}><sphereGeometry args={[0.62, 12, 8]} /></mesh>
          ))}
          {[-1, 1].map((e) => (
            <mesh key={e} position={[e * 1.3, -2.9, 0]} rotation-z={e * 0.4} material={clay('#fff3e2')}><cylinderGeometry args={[0.16, 0.16, 6.4, 8]} /></mesh>
          ))}
        </group>
        {[[8, 4], [-7, 5], [-9, -3], [10, -3]].map(([x, z], i) => (
          <mesh key={i} position={[x, 2, z]} material={clay(i % 2 ? '#a8da3c' : '#92cb3c')}><sphereGeometry args={[1.5, 14, 10]} /></mesh>
        ))}
      </group>
    </group>
  )
}
