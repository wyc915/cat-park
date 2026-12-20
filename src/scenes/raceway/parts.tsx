// 小鎮拱門與賽車島共用的小零件
import { RoundedBox } from '@react-three/drei'
import { clay } from '../common/Building'

/** 黑白方格（w × h 格，面向 +z） */
export function Checker({ w, h, cell, depth = 0.06 }: { w: number; h: number; cell: number; depth?: number }) {
  return (
    <>
      <mesh material={clay('#fffaf0')}><boxGeometry args={[w * cell, h * cell, depth]} /></mesh>
      {Array.from({ length: w * h }, (_, i) => [i % w, Math.floor(i / w)])
        .filter(([x, y]) => (x + y) % 2)
        .map(([x, y]) => (
          <mesh key={`${x}-${y}`} position={[(x - (w - 1) / 2) * cell, (y - (h - 1) / 2) * cell, 0]} material={clay('#5f5a63')}>
            <boxGeometry args={[cell, cell, depth + 0.02]} />
          </mesh>
        ))}
    </>
  )
}

/** 貓耳拱門：橫跨 x 方向、面向 ±z，span 是兩根柱子的距離 */
export function CatArch({ span, height, s = 1 }: { span: number; height: number; s?: number }) {
  return (
    <group>
      {[-1, 1].map((e) => (
        <group key={e} position-x={(e * span) / 2}>
          <RoundedBox args={[0.5 * s, height, 0.5 * s]} radius={0.12 * s} position-y={height / 2} castShadow material={clay('#f6a9b8')} />
          <RoundedBox args={[0.8 * s, 0.3 * s, 0.8 * s]} radius={0.1 * s} position-y={0.15 * s} castShadow material={clay('#fff3e2')} />
          <group position={[(-e * span) / 4, height + 0.45 * s, 0]} scale={[1, 1, 0.6]}>
            <mesh position-y={0.4 * s} rotation-y={Math.PI / 4} castShadow material={clay('#f6a9b8')}><coneGeometry args={[0.66 * s, 0.95 * s, 4]} /></mesh>
            {[-1, 1].map((f) => (
              <mesh key={f} position={[0, 0.34 * s, f * 0.16 * s]} rotation-y={Math.PI / 4} material={clay('#ffd9e0')}><coneGeometry args={[0.42 * s, 0.62 * s, 4]} /></mesh>
            ))}
          </group>
        </group>
      ))}
      <RoundedBox args={[span + 0.9 * s, 0.95 * s, 0.6 * s]} radius={0.2 * s} position-y={height} castShadow material={clay('#f6a9b8')} />
      {[0, Math.PI].map((r) => (
        <group key={r} rotation-y={r}>
          <group position={[0, height, 0.3 * s]}><Checker w={Math.max(4, Math.round(span / (0.3 * s)) - 1)} h={2} cell={0.3 * s} /></group>
        </group>
      ))}
    </group>
  )
}

/** 往海上的木棧橋：從原點往 +x 延伸 */
export function Pier({ length, y = 0.12, width = 3.4 }: { length: number; y?: number; width?: number }) {
  const n = Math.round(length / 1.1)
  return (
    <group>
      {Array.from({ length: n }, (_, i) => (
        <RoundedBox key={i} args={[1.02, 0.16, width]} radius={0.05} position={[(i + 0.5) * 1.1, y, 0]} castShadow receiveShadow material={clay(i % 2 ? '#dcb58a' : '#e6c39a')} />
      ))}
      {Array.from({ length: Math.ceil(n / 4) + 1 }, (_, i) =>
        [-1, 1].map((e) => (
          <group key={`${i}${e}`} position={[Math.min(length, i * 4.4), 0, (e * width) / 2]}>
            <mesh position-y={-0.6} castShadow material={clay('#b98d63')}><cylinderGeometry args={[0.16, 0.18, 2.8, 10]} /></mesh>
            <mesh position-y={0.86} material={clay('#fff6e8')}><sphereGeometry args={[0.2, 12, 8]} /></mesh>
          </group>
        )),
      )}
      {[-1, 1].map((e) => (
        <mesh key={e} position={[length / 2, 0.62, (e * width) / 2]} rotation-z={Math.PI / 2} material={clay('#fff3e2')}>
          <cylinderGeometry args={[0.06, 0.06, length, 6]} />
        </mesh>
      ))}
    </group>
  )
}
