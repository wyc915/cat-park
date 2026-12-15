// 操場：公園南邊的橢圓跑道（地面都是平的，直接走上去）
import { useEffect } from 'react'
import { useFrame } from '@react-three/fiber'
import { RoundedBox } from '@react-three/drei'
import * as THREE from 'three'
import { PODIUM, TRACK } from '../../data/townMap'
import { stopRun, tickRun } from '../../systems/track'
import { playerPos } from './Player'
import { tm } from './Props'

/** 操場形狀：兩個半圓夾一段直線 */
function oval(r: number, path: THREE.Path = new THREE.Path()) {
  const h = TRACK.half
  path.moveTo(-h, -r)
  path.lineTo(h, -r)
  path.absarc(h, 0, r, -Math.PI / 2, Math.PI / 2, false)
  path.lineTo(-h, r)
  path.absarc(-h, 0, r, Math.PI / 2, Math.PI * 1.5, false)
  return path
}
function band(outer: number, inner: number) {
  const s = oval(outer, new THREE.Shape()) as THREE.Shape
  if (inner > 0) s.holes.push(oval(inner))
  return new THREE.ShapeGeometry(s, 28).rotateX(-Math.PI / 2)
}
const { inner: IN, outer: OUT } = TRACK
const LANE = (OUT - IN) / 3
const GEO = {
  edge: band(OUT + 0.14, OUT - 0.01),
  curb: band(IN + 0.01, IN - 0.14),
  track: band(OUT, IN),
  field: band(IN - 0.13, 0),
  lanes: [1, 2].map((i) => band(IN + LANE * i + 0.035, IN + LANE * i - 0.035)),
}
const TILE = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2)

const Flat = ({ g, c, y }: { g: THREE.BufferGeometry; c: string; y: number }) => <mesh geometry={g} position-y={y} receiveShadow material={tm(c)} />

export function SportsField() {
  return (
    <group position={[TRACK.x, 0, TRACK.z]}>
      <Flat g={GEO.field} c="#bfe39a" y={0.017} />
      <Flat g={GEO.track} c="#e79b84" y={0.018} />
      <Flat g={GEO.edge} c="#fff6e8" y={0.02} />
      <Flat g={GEO.curb} c="#fff6e8" y={0.02} />
      {GEO.lanes.map((g, i) => <Flat key={i} g={g} c="#fbe3d6" y={0.022} />)}
      {/* 起跑線：黑白格子 */}
      {[0, 1].flatMap((c) =>
        Array.from({ length: 6 }, (_, r) => (
          <mesh key={`${c}${r}`} geometry={TILE} scale={[0.22, 1, (OUT - IN) / 6]} position={[(c - 0.5) * 0.22, 0.026, -OUT + ((r + 0.5) * (OUT - IN)) / 6]} material={tm((c + r) % 2 ? '#5a4a44' : '#ffffff')} />
        )),
      )}
      {/* 起跑線旁的小旗子 */}
      <group position={[0, 0, -IN + 0.45]}>
        <mesh position-y={0.75} castShadow material={tm('#fff6e8')}>
          <cylinderGeometry args={[0.05, 0.06, 1.5, 10]} />
        </mesh>
        <mesh position={[0.36, 1.25, 0]} rotation-z={-Math.PI / 2} scale={[1, 1, 0.25]} castShadow material={tm('#f2c94c')}>
          <coneGeometry args={[0.24, 0.66, 14]} />
        </mesh>
        <mesh position-y={1.54} material={tm('#ef8f7c')}>
          <sphereGeometry args={[0.1, 12, 10]} />
        </mesh>
      </group>
      {/* 頒獎台 */}
      <group position={[PODIUM.x - TRACK.x, 0, PODIUM.z - TRACK.z]}>
        {([[0, 0.62, '#f2c94c'], [-1.15, 0.42, '#cfd8de'], [1.15, 0.28, '#dba57c']] as const).map(([x, h, c]) => (
          <group key={x} position-x={x}>
            <RoundedBox args={[1.12, h, 1.1]} radius={0.08} position-y={h / 2} castShadow receiveShadow material={tm('#fff6e8')} />
            <mesh position={[0, h / 2, 0.555]} material={tm(c)}>
              <circleGeometry args={[Math.min(0.2, h * 0.36), 20]} />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  )
}

/** 計時跑：每幀看玩家跑到哪裡 */
export function TrackRunner() {
  useFrame(() => tickRun(playerPos.x, playerPos.z))
  useEffect(() => () => stopRun(), [])
  return null
}
