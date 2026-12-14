import { useEffect, useMemo, type ReactNode } from 'react'
import { doorSpawn } from '../../data/buildings'
import type { SceneKey } from '../../data/npcs'
import { registerInteractables, useUi } from '../../store/ui'
import { sfx } from '../../systems/audio'
import { SceneNpcs } from '../common/Npc'
import { Player } from '../common/Player'
import { Room, exitTrigger, roomBounds } from '../common/Room'
import { SceneLighting } from '../common/SceneLighting'
import { Merged } from '../common/Merged'
import type { Collider, Interactable } from '../common/types'

interface Props {
  scene: SceneKey
  buildingId: string
  w?: number
  d?: number
  wall: string
  floor: string
  trim?: string
  windows?: number[]
  colliders?: Collider[]
  interactables?: Interactable[]
  children?: ReactNode
  onExit?: () => void // 自訂出口（預設回到建築門口）
}

/** 通用室內場景：房間、出口、居民、玩家都幫你接好 */
export function Interior({ scene, buildingId, w = 10, d = 8, wall, floor, trim, windows = [], colliders = [], interactables = [], children, onExit }: Props) {
  const goTo = useUi((s) => s.goTo)
  const triggers = useMemo(
    () => [
      exitTrigger(
        d,
        onExit ??
          (() => {
            sfx('door')
            goTo('world', doorSpawn(buildingId))
          }),
      ),
    ],
    [goTo, d, buildingId, onExit],
  )
  useEffect(() => registerInteractables(interactables), [interactables])
  return (
    <>
      <SceneLighting indoor />
      <Room w={w} d={d} wall={wall} floor={floor} trim={trim} windows={windows} />
      <Merged>{children}</Merged>
      <SceneNpcs scene={scene} />
      <Player
        colliders={colliders}
        bounds={roomBounds(w, d)}
        interactables={interactables}
        triggers={triggers}
        camOffset={[0, 9, 9]}
        camClamp={{ minX: -(w / 2 - 3.5), maxX: w / 2 - 3.5, minZ: -0.5, maxZ: 1.2 }}
      />
    </>
  )
}

/** 小工具：建立只顯示訊息的互動 */
export function msgInteract(id: string, label: string, x: number, z: number, title: string, text: string, r = 1.2): Interactable {
  return { id, label, pos: { x, z }, r, action: () => useUi.getState().setModal({ kind: 'message', title, text }) }
}
