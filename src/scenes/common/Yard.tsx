import { useEffect, useMemo } from 'react'
import { useGame, type YardSlot } from '../../store/game'
import { registerInteractables, useUi } from '../../store/ui'
import { isWet } from '../../systems/weather'
import { todayKey } from '../../systems/time'
import { BLOOM, FLOWER_OF, PLOTS, rainWater, stageOf, water } from '../../systems/yard'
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
  const look = useMemo(() => (s?.kind === 'flower' ? FLOWER_OF[s.seed] : null), [s])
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
      {s?.kind === 'flower' && look && <Flower stage={stageOf(s)} color={look.color} />}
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
