import { Fragment, useMemo, type ReactNode } from 'react'
import * as THREE from 'three'
import { RoundedBox } from '@react-three/drei'
import { tm } from '../common/Props'
import { Puck } from './Diorama'
import { TABLE_SETS } from '../../data/seats'
import type { SceneKey } from '../../data/npcs'

/** 軟陶積木家具：圓角、厚實、霧面。尺寸以貓咪（高約 0.6）為準。 */

export const COUNTER_H = 0.72

/** 長櫃台：主色櫃身＋奶油色檯面（略突出），roundEnd 時右端做成圓弧 */
export function ClayCounter({ x, z, w, d = 0.8, h = COUNTER_H, body, top = '#fbecd8', rot = 0 }: { x: number; z: number; w: number; d?: number; h?: number; body: string; top?: string; rot?: number }) {
  return (
    <group position={[x, 0, z]} rotation-y={rot}>
      <RoundedBox args={[w, h - 0.08, d]} radius={0.14} smoothness={4} position-y={(h - 0.08) / 2} castShadow receiveShadow material={tm(body)} />
      <RoundedBox args={[w + 0.14, 0.12, d + 0.14]} radius={0.06} smoothness={3} position-y={h - 0.04} castShadow receiveShadow material={tm(top)} />
    </group>
  )
}

/** 圓凳：圓餅座面＋四隻圓腳 */
export function ClayStool({ x, z, seat = '#fbecd8', legs = '#c9a8dc', s = 1 }: { x: number; z: number; seat?: string; legs?: string; s?: number }) {
  return (
    <group position={[x, 0, z]} scale={s}>
      {[0, 1, 2, 3].map((i) => {
        const a = Math.PI / 4 + (i * Math.PI) / 2
        return <Puck key={i} r={0.045} h={0.3} x={Math.cos(a) * 0.13} z={Math.sin(a) * 0.13} color={legs} b={0.02} />
      })}
      <Puck r={0.24} h={0.11} y={0.28} color={seat} b={0.05} />
    </group>
  )
}

/** 單腳圓桌 */
export function ClayTable({ x, z, top, base, r = 0.42, h = 0.56 }: { x: number; z: number; top: string; base?: string; r?: number; h?: number }) {
  const b = base ?? top
  return (
    <group position={[x, 0, z]}>
      <Puck r={0.24} h={0.06} color={b} b={0.03} />
      <Puck r={0.06} h={h - 0.06} color={b} b={0.02} />
      <Puck r={r} h={0.09} y={h - 0.06} color={top} b={0.04} />
    </group>
  )
}

/** 方桌（餐桌） */
export function SquareTable({ x, z, top, leg, w = 0.9, d = 0.75, h = 0.55 }: { x: number; z: number; top: string; leg: string; w?: number; d?: number; h?: number }) {
  return (
    <group position={[x, 0, z]}>
      <Puck r={0.2} h={0.05} color={leg} b={0.025} />
      <Puck r={0.06} h={h} color={leg} b={0.02} />
      <RoundedBox args={[w, 0.09, d]} radius={0.04} position-y={h} castShadow material={tm(top)} />
    </group>
  )
}

/** 圓背小椅子（食堂） */
export function ClayChair({ x, z, rot = 0, color, leg = '#fbecd8' }: { x: number; z: number; rot?: number; color: string; leg?: string }) {
  return (
    <group position={[x, 0, z]} rotation-y={rot}>
      {[-1, 1].flatMap((sx) => [-1, 1].map((sz) => <Puck key={`${sx}${sz}`} r={0.04} h={0.28} x={sx * 0.15} z={sz * 0.15} color={leg} b={0.02} />))}
      <RoundedBox args={[0.42, 0.1, 0.42]} radius={0.05} position-y={0.31} castShadow material={tm(color)} />
      <RoundedBox args={[0.42, 0.42, 0.1]} radius={0.06} position={[0, 0.55, -0.17]} castShadow material={tm(color)} />
    </group>
  )
}

/** 一間店的桌椅組（位置在 data/seats.ts）：圓桌＋凳子，或方桌＋圓背椅；deco 是桌上的擺飾，skipSeat 的椅子由店家自己畫 */
export function TableSets({ scene, top, base, seat = '#fbecd8', legs = '#fbecd8', h = 0.56, rug, deco, skipTable, skipSeat }: {
  scene: SceneKey; top: string; base?: string; seat?: string | string[]; legs?: string; h?: number; rug?: [string, string]
  deco?: (i: number) => ReactNode; skipTable?: number[]; skipSeat?: string[]
}) {
  return (
    <>
      {(TABLE_SETS[scene] ?? []).map((t, i) => (
        <Fragment key={i}>
          {rug && <><Puck r={0.98} h={0.04} x={t.x} z={t.z} color={rug[0]} b={0.015} /><Puck r={0.78} h={0.05} x={t.x} z={t.z} color={rug[1]} b={0.015} /></>}
          {!skipTable?.includes(i) && (t.w ? <SquareTable x={t.x} z={t.z} top={top} leg={base ?? top} w={t.w} d={t.d} /> : <ClayTable x={t.x} z={t.z} top={top} base={base} r={t.r} h={h} />)}
          {t.seats.map((s, k) => {
            if (skipSeat?.includes(s.id)) return null
            const c = Array.isArray(seat) ? seat[k % seat.length] : seat
            return t.w ? <ClayChair key={s.id} x={s.x} z={s.z} rot={s.yaw} color={c} leg={legs} /> : <ClayStool key={s.id} x={s.x} z={s.z} seat={c} legs={legs} />
          })}
          {deco && <group position={[t.x, t.w ? 0.6 : h + 0.03, t.z]}>{deco(i)}</group>}
        </Fragment>
      ))}
    </>
  )
}

/** 長凳（奶油色座面＋彩色腳） */
export function ClayBench({ x, z, w = 1.1, seat = '#fbecd8', legs = '#f2a0b0', rot = 0 }: { x: number; z: number; w?: number; seat?: string; legs?: string; rot?: number }) {
  return (
    <group position={[x, 0, z]} rotation-y={rot}>
      {[-1, 1].map((sx) => (
        <RoundedBox key={sx} args={[0.1, 0.26, 0.36]} radius={0.04} position={[sx * (w / 2 - 0.12), 0.13, 0]} castShadow material={tm(legs)} />
      ))}
      <RoundedBox args={[w, 0.12, 0.46]} radius={0.05} position-y={0.31} castShadow material={tm(seat)} />
    </group>
  )
}

/** 花盆＋一叢圓葉（像軟陶捏的葉片） */
export function ClayPlant({ x, z, y = 0, pot = '#f2a0b0', leaf = '#8ccf7a', s = 1, kind = 'leaf' }: { x: number; z: number; y?: number; pot?: string; leaf?: string; s?: number; kind?: 'leaf' | 'succulent' | 'sprout' }) {
  const leaves = useMemo(() => {
    if (kind === 'succulent') return Array.from({ length: 7 }, (_, i) => ({ a: (i / 7) * Math.PI * 2, tilt: 0.5, len: 0.12, y: 0.36 }))
    if (kind === 'sprout') return [{ a: 0, tilt: 0.6, len: 0.1, y: 0.3 }, { a: Math.PI, tilt: 0.6, len: 0.1, y: 0.3 }]
    return Array.from({ length: 5 }, (_, i) => ({ a: (i / 5) * Math.PI * 2 + 0.3, tilt: 0.35, len: 0.26, y: 0.36 }))
  }, [kind])
  return (
    <group position={[x, y, z]} scale={s}>
      <Puck r={0.17} h={0.3} color={pot} b={0.05} />
      <Puck r={0.15} h={0.02} y={0.29} color="#8a6448" b={0.01} />
      {kind === 'succulent' && (
        <mesh position-y={0.4} scale={[1, 0.8, 1]} castShadow material={tm(leaf)}>
          <sphereGeometry args={[0.09, 12, 10]} />
        </mesh>
      )}
      {leaves.map((l, i) => (
        <group key={i} position-y={l.y} rotation-y={l.a}>
          <mesh position={[0, l.len * 0.8, l.len * 0.55]} rotation-x={l.tilt} scale={[0.55, 1.15, 0.28]} castShadow material={tm(leaf)}>
            <sphereGeometry args={[l.len, 12, 10]} />
          </mesh>
        </group>
      ))}
    </group>
  )
}

/** 玻璃罩展示櫃的罩子（半圓筒） */
export function GlassHood({ w, d, color = '#cdeef2' }: { w: number; d: number; color?: string }) {
  const geo = useMemo(() => {
    const g = new THREE.CylinderGeometry(d / 2, d / 2, w, 24, 1, true, 0, Math.PI)
    g.rotateZ(Math.PI / 2)
    g.rotateX(-Math.PI / 2)
    return g
  }, [w, d])
  const mat = useMemo(() => new THREE.MeshStandardMaterial({ color, transparent: true, opacity: 0.35, roughness: 0.15, depthWrite: false }), [color])
  return <mesh geometry={geo} material={mat} userData={{ noMerge: true }} />
}

/** 冰淇淋甜筒擺飾：球由下往上 */
export function ConeProp({ x, y, z, scoops, s = 1 }: { x: number; y: number; z: number; scoops: string[]; s?: number }) {
  return (
    <group position={[x, y, z]} scale={s}>
      <mesh position-y={0.11} rotation-x={Math.PI} castShadow material={tm('#e8b072')}>
        <coneGeometry args={[0.075, 0.22, 14]} />
      </mesh>
      {scoops.map((c, i) => (
        <mesh key={i} position-y={0.25 + i * 0.12} castShadow material={tm(c)}>
          <sphereGeometry args={[0.085 - i * 0.004, 14, 12]} />
        </mesh>
      ))}
    </group>
  )
}

/** 收銀機 */
export function Register({ x, y, z, color = '#fbecd8', rot = 0 }: { x: number; y: number; z: number; color?: string; rot?: number }) {
  return (
    <group position={[x, y, z]} rotation-y={rot}>
      <RoundedBox args={[0.42, 0.18, 0.34]} radius={0.05} position-y={0.09} castShadow material={tm(color)} />
      <RoundedBox args={[0.32, 0.2, 0.06]} radius={0.03} position={[0, 0.27, -0.1]} rotation-x={-0.3} castShadow material={tm(color)} />
    </group>
  )
}

/** 馬克杯 */
export function ClayMug({ x, y, z, color = '#fbecd8', rot = 0 }: { x: number; y: number; z: number; color?: string; rot?: number }) {
  return (
    <group position={[x, y, z]} rotation-y={rot}>
      <Puck r={0.07} h={0.15} color={color} b={0.025} />
      <mesh position={[0.08, 0.08, 0]} rotation-x={Math.PI / 2} material={tm(color)}>
        <torusGeometry args={[0.035, 0.014, 8, 16]} />
      </mesh>
    </group>
  )
}
