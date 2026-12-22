import { useEffect, useMemo } from 'react'
import { useGame, type YardSlot } from '../../store/game'
import { registerInteractables, useUi } from '../../store/ui'
import { isWet } from '../../systems/weather'
import { todayKey } from '../../systems/time'
import { BLOOM, CROP_OF, PLOTS, isVeg, rainWater, stageOf, water, type VegKind } from '../../systems/yard'
import { FurnitureModel } from '../home/FurnitureModel'
import { tm } from './Props'
import type { Interactable } from './types'
import { PLOTS_ORIGIN } from '../../data/townMap'

/** 我的家旁邊的庭院：花圃與戶外家具 */
export function Yard() {
  const yard = useGame((s) => s.yard)
  const weather = useUi((s) => s.weather)
  const day = useUi((s) => Math.floor(s.hour)) // 每小時檢查一次換日
  useEffect(() => {
    if (isWet(weather)) rainWater()
  }, [weather, day])
  useEffect(() => {
    const today = todayKey()
    const list: Interactable[] = PLOTS.map(([x, z], i) => {
      const s = yard[i]
      const open = () => useUi.getState().setModal({ kind: 'yard', slot: i })
      let label = '🌱 整理花圃'
      let action = open
      if (s?.kind === 'flower') {
        if (stageOf(s) < BLOOM && s.last !== today) (label = '💧 澆水'), (action = () => water(i))
        else if (isVeg(s.seed)) label = stageOf(s) >= BLOOM ? '🧺 採收蔬菜' : '🌱 看看菜苗'
        else label = stageOf(s) >= BLOOM ? '🌸 看花' : '🌱 看看花'
      } else if (s?.kind === 'furniture') label = '🛠️ 整理'
      // 範圍比格距的一半大：站在花圃外框邊上也點得到最外圈那格（重疊的地方挑最近的那格）
      return { id: `yard-${i}`, label, pos: { x, z: z + 0.15 }, r: 0.8, action }
    })
    return registerInteractables(list, true)
  }, [yard])
  return (
    <group>
      {/* 花圃外框 */}
      <mesh position={[PLOTS_ORIGIN.x, 0.02, PLOTS_ORIGIN.z]} rotation-x={-Math.PI / 2} material={tm('#c7a77c')}>
        <planeGeometry args={[3.5, 3.5]} />
      </mesh>
      {PLOTS.map(([x, z], i) => (
        <Plot key={i} x={x} z={z} s={yard[i]} />
      ))}
    </group>
  )
}

function Plot({ x, z, s }: { x: number; z: number; s?: YardSlot }) {
  const look = useMemo(() => (s?.kind === 'flower' ? CROP_OF[s.seed] : null), [s])
  return (
    <group position={[x, 0, z]}>
      <mesh position-y={0.035} rotation-x={-Math.PI / 2} material={tm('#8a6446')}>
        <planeGeometry args={[0.9, 0.9]} />
      </mesh>
      {s?.kind === 'furniture' && (
        <group rotation-y={s.rot} scale={0.85}>
          <FurnitureModel type={s.id} />
        </group>
      )}
      {s?.kind === 'flower' && look && (look.veg && stageOf(s) >= 2 ? <Veggie kind={look.veg} ripe={stageOf(s) >= BLOOM} /> : <Flower stage={stageOf(s)} color={look.color} />)}
    </group>
  )
}

type V3 = [number, number, number]
const Dot = ({ p, r, c, s = [1, 1, 1] }: { p: V3; r: number; c: string; s?: V3 }) => (
  <mesh position={p} scale={s} material={tm(c)} castShadow>
    <sphereGeometry args={[r, 10, 8]} />
  </mesh>
)
const Stalk = ({ x = 0, z = 0, h, r = 0.022, c = '#5f9a4a' }: { x?: number; z?: number; h: number; r?: number; c?: string }) => (
  <mesh position={[x, h / 2, z]} material={tm(c)}>
    <cylinderGeometry args={[r, r * 1.2, h, 6]} />
  </mesh>
)
/** 長大的蔬菜：ripe 前只有葉子，ripe 後看得到果實 */
function Veggie({ kind, ripe }: { kind: VegKind; ripe: boolean }) {
  const ring = (n: number, R: number, off = 0) => Array.from({ length: n }, (_, i) => [Math.cos((i / n) * Math.PI * 2 + off) * R, Math.sin((i / n) * Math.PI * 2 + off) * R])
  if (kind === 'cabbage') {
    const k = ripe ? 1 : 0.65
    return (
      <group scale={k}>
        {ring(6, 0.17).map(([x, z], i) => <Dot key={i} p={[x, 0.1, z]} r={0.14} s={[1, 0.65, 1]} c={i % 2 ? '#6fae52' : '#82bf62'} />)}
        {ring(4, 0.09, 0.4).map(([x, z], i) => <Dot key={i} p={[x, 0.17, z]} r={0.12} c="#a9d97e" />)}
        <Dot p={[0, 0.21, 0]} r={0.13} c="#cbeaa0" />
      </group>
    )
  }
  if (kind === 'corn')
    return (
      <group>
        <Stalk h={ripe ? 0.72 : 0.42} r={0.028} />
        {ring(ripe ? 6 : 4, 0.12).map(([x, z], i) => <Dot key={i} p={[x, 0.16 + (i % 3) * 0.12, z]} r={0.13} s={[0.95, 0.35, 0.95]} c={i % 2 ? '#6fae52' : '#82bf62'} />)}
        {ripe && [[0.1, 0.42, 0.07], [-0.1, 0.5, 0.05]].map(([x, y, z], i) => (
          <group key={i} position={[x, y, z]} rotation-z={x > 0 ? -0.35 : 0.35}>
            <Dot p={[0, 0, 0]} r={0.075} s={[1, 2, 1]} c="#ffd23f" />
            <Dot p={[0, -0.09, 0]} r={0.085} s={[1, 1, 1]} c="#8fcf6a" />
          </group>
        ))}
        {ripe && <Dot p={[0, 0.76, 0]} r={0.05} s={[1, 1.6, 1]} c="#f3dfa0" />}
      </group>
    )
  if (kind === 'tomato')
    return (
      <group>
        <Stalk h={ripe ? 0.6 : 0.4} r={0.02} c="#b98a58" />
        {ring(5, 0.12).map(([x, z], i) => <Dot key={i} p={[x, 0.16 + (i % 3) * 0.12, z]} r={0.12} s={[1, 0.7, 1]} c={i % 2 ? '#6fae52' : '#82bf62'} />)}
        {ripe && [[0.17, 0.2, 0.12], [-0.13, 0.28, 0.15], [0.05, 0.42, 0.14], [-0.17, 0.15, -0.08], [0.16, 0.36, -0.08]].map((p, i) => <Dot key={i} p={p as V3} r={0.075} c="#ec5a4a" />)}
      </group>
    )
  return (
    <group>
      {ring(6, 0.13).map(([x, z], i) => <Dot key={i} p={[x, 0.15 + (i % 2) * 0.06, z]} r={0.12} s={[1, 0.6, 1]} c={i % 2 ? '#6fae52' : '#82bf62'} />)}
      <Dot p={[0, 0.25, 0]} r={0.11} s={[1, 0.7, 1]} c="#93cc68" />
      {ripe && [[0.26, 0.09, 0.16], [-0.22, 0.08, 0.24], [0.03, 0.08, 0.31]].map((p, i) => <Dot key={i} p={p as V3} r={0.1} s={[1.2, 0.8, 0.95]} c="#d9a862" />)}
    </group>
  )
}

function Flower({ stage, color }: { stage: number; color: string }) {
  if (stage === 0)
    return (
      <mesh position-y={0.06} material={tm('#6a4a34')} scale={[1, 0.4, 1]}>
        <sphereGeometry args={[0.12, 8, 6]} />
      </mesh>
    )
  const h = [0, 0.15, 0.3, 0.38][stage]
  return (
    <group>
      <mesh position-y={h / 2} material={tm('#5f9a4a')}>
        <cylinderGeometry args={[0.025, 0.03, h, 5]} />
      </mesh>
      {[-1, 1].map((k) => (
        <mesh key={k} position={[k * 0.08, h * 0.45, 0]} rotation-z={k * 0.9} material={tm('#6fae52')} scale={[1, 0.35, 0.6]}>
          <sphereGeometry args={[0.08, 6, 5]} />
        </mesh>
      ))}
      {stage === 2 && (
        <mesh position-y={h + 0.04} material={tm(color)} scale={[0.8, 1.2, 0.8]}>
          <sphereGeometry args={[0.06, 8, 6]} />
        </mesh>
      )}
      {stage >= BLOOM && (
        <group position-y={h + 0.03}>
          {[0, 1, 2, 3, 4].map((k) => (
            <mesh key={k} position={[Math.cos((k / 5) * Math.PI * 2) * 0.08, 0, Math.sin((k / 5) * Math.PI * 2) * 0.08]} material={tm(color)} scale={[1, 0.5, 1]}>
              <sphereGeometry args={[0.07, 8, 6]} />
            </mesh>
          ))}
          <mesh position-y={0.02} material={tm('#ffd84a')}>
            <sphereGeometry args={[0.045, 8, 6]} />
          </mesh>
        </group>
      )}
    </group>
  )
}
