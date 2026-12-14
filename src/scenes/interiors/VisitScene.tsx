import { useMemo } from 'react'
import { FURNITURE, type FurnitureId } from '../../data/furniture'
import { NPCS, type NpcDef } from '../../data/npcs'
import { useUi } from '../../store/ui'
import { openNpcDialog } from '../../systems/npc'
import { sfx } from '../../systems/audio'
import { FurnitureModel } from '../home/FurnitureModel'
import { Npc } from '../common/Npc'
import { Interior } from './Interior'
import type { Collider, Interactable } from '../common/types'

type Place = [FurnitureId, number, number, number?] // 家具、x、z、旋轉
interface Theme { wall: string; floor: string; trim: string; items: Place[] }

/** 每種個性的居民房間風格 */
const THEMES: Record<NpcDef['personality'], Theme> = {
  gentle: { wall: '#f6e3e6', floor: '#e8cfb4', trim: '#c98a8a', items: [['bed', -3.2, -2.4], ['rug', 0, 0.4], ['table', 0.6, -0.2], ['chair', 1.6, -0.2, -Math.PI / 2], ['plant', 4.2, -3.2], ['sakuraLamp', -4.3, 0.6], ['shelf', 2.6, -3.3], ['fishpillow', -1.8, -3]] },
  lazy: { wall: '#e6e0cf', floor: '#c9a77d', trim: '#8a6a4a', items: [['bed', -3, -2.4], ['sofa', 1.6, -3.2], ['box', 4.2, -3.2], ['box', 4.2, -2.2], ['table', 1.6, -1.4], ['fruitBasket', 1.6, -1.4], ['yarn', -0.6, 0.6], ['rug', 0, 0.3]] },
  peppy: { wall: '#fff1c9', floor: '#f2c7d6', trim: '#e8869e', items: [['bed', -3.2, -2.4], ['tower', 4.2, -3.2], ['rug', 0.2, 0.2], ['catlamp', -4.3, 0.8], ['scratcher', 2.4, 0.8], ['yarn', 0.8, 1], ['sakuraLamp', 1.8, -3.3], ['plant', -1.4, -3.3]] },
  smart: { wall: '#dde7ee', floor: '#bfa58a', trim: '#5c6f82', items: [['shelf', -2.6, -3.3], ['shelf', 0.2, -3.3], ['table', 2.6, -1.8], ['chair', 2.6, -0.9, Math.PI], ['ironLamp', 4.2, -3.2], ['aquarium', -4.3, 0.6], ['bed', 3.4, 2.2], ['clayPot', -4.3, 2.4]] },
  cool: { wall: '#3d4150', floor: '#6e6458', trim: '#1f2129', items: [['sofa', -2.2, -3.2], ['lamp', -4.3, -3.2], ['stoneLantern', 4.3, -3.2], ['table', -2.2, -1.8], ['rug', 1.6, 0.2], ['pineTree', 4.3, 2.4], ['bed', 2.6, -2.6]] },
}

export function VisitScene() {
  const visit = useUi((s) => s.visit)
  const npc = NPCS[visit?.npc ?? 'coco']
  const theme = THEMES[npc.personality]
  const inter = useMemo<Interactable[]>(
    () => [{ id: 'host', label: `和${npc.name}說話`, pos: { x: -1.1, z: 1 }, r: 1.5, action: () => openNpcDialog(npc.id, '在家裡招待你') }],
    [npc],
  )
  const col = useMemo<Collider[]>(
    () =>
      theme.items
        .filter(([id]) => FURNITURE[id].solid)
        .map(([id, x, z, r]) => {
          const f = FURNITURE[id]
          const turned = r !== undefined && Math.abs(Math.sin(r)) > 0.5
          return { kind: 'box' as const, x, z, w: (turned ? f.d : f.w) * 0.9, d: (turned ? f.w : f.d) * 0.9 }
        }),
    [theme],
  )
  if (!visit) return null
  return (
    <Interior
      key={npc.id}
      scene="visit"
      buildingId=""
      wall={theme.wall}
      floor={theme.floor}
      trim={theme.trim}
      windows={[-2.5, 2.5]}
      colliders={col}
      interactables={inter}
      onExit={() => {
        sfx('door')
        useUi.getState().goTo('world', visit.back)
      }}
    >
      {theme.items.map(([id, x, z, r], i) => (
        <group key={i} position={[x, 0, z]} rotation-y={r ?? 0}>
          <FurnitureModel type={id} />
        </group>
      ))}
      <group userData={{ noMerge: true }}>
        <Npc def={npc} pos={{ x: -1.1, z: 1 }} yaw={0.4} />
      </group>
    </Interior>
  )
}
