import { useEffect, useMemo } from 'react'
import type { ThreeEvent } from '@react-three/fiber'
import { doorSpawn } from '../../data/buildings'
import { FURNITURE, HOME_GRID, type FurnitureId } from '../../data/furniture'
import { useGame, newUid } from '../../store/game'
import { useUi, interactActions } from '../../store/ui'
import { input } from '../../systems/input'
import { Player } from '../common/Player'
import { Room, exitTrigger, roomBounds } from '../common/Room'
import { SceneLighting } from '../common/SceneLighting'
import type { Collider, Interactable } from '../common/types'
import { FurnitureModel } from './FurnitureModel'
import { canPlace, cellFor, centerOf, footprint, useDecorGhost } from './homeGrid'

const S = HOME_GRID

const FUN: Partial<Record<FurnitureId, [string, string]>> = {
  box: ['鑽進紙箱', '你縮成一團擠進紙箱……剛剛好！這就是貓的幸福。'],
  yarn: ['玩毛線球', '撥一下、滾一圈、再撲上去！玩得毛都亂了。'],
  tower: ['爬上貓跳台', '從最高處俯瞰整個房間，你是這裡的國王。'],
  sofa: ['躺在沙發上', '軟綿綿的沙發，讓人不想起來……'],
  scratcher: ['磨爪子', '唰唰唰！爪子變得好俐落。'],
  rug: ['在地毯上打滾', '你在地毯上翻了個肚子，好舒服。'],
}

export function HomeScene() {
  const goTo = useUi((s) => s.goTo)
  const placed = useGame((s) => s.placed)
  const wallpaper = useGame((s) => s.wallpaper)
  const floor = useGame((s) => s.floor)
  const decor = useUi((s) => s.decor)
  const pick = useUi((s) => s.decorPick)
  const selected = useUi((s) => s.decorSelected)
  const ghost = useDecorGhost((s) => s.ghost)
  const ghostRot = useDecorGhost((s) => s.rot)

  const colliders = useMemo<Collider[]>(
    () =>
      placed
        .filter((p) => FURNITURE[p.type].solid)
        .map((p) => {
          const c = centerOf(p.type, p.x, p.z, p.rot)
          const fp = footprint(p.type, p.rot)
          return { kind: 'box' as const, x: c.x, z: c.z, w: fp.w - 0.15, d: fp.d - 0.15 }
        }),
    [placed],
  )

  const interactables = useMemo<Interactable[]>(() => {
    const list: Interactable[] = []
    for (const p of placed) {
      const c = centerOf(p.type, p.x, p.z, p.rot)
      const fp = footprint(p.type, p.rot)
      const r = Math.max(fp.w, fp.d) / 2 + 0.7
      if (p.type === 'bed') {
        list.push({
          id: `f-${p.uid}`, label: '睡覺', pos: c, r,
          action: () => {
            const ok = useGame.getState().sleep()
            useUi.getState().setModal(
              ok
                ? { kind: 'message', title: '呼嚕呼嚕……', text: '你蜷成一顆毛球睡了一覺。體力全滿！（遊戲已自動存檔）' }
                : { kind: 'message', title: '還不睏', text: '今天已經睡過了。明天再來補眠吧。' },
            )
          },
        })
      } else if (FUN[p.type]) {
        const [label, text] = FUN[p.type]!
        list.push({ id: `f-${p.uid}`, label, pos: c, r, action: () => useUi.getState().setModal({ kind: 'message', title: FURNITURE[p.type].name, text }) })
      }
    }
    return list
  }, [placed])
  useEffect(() => {
    for (const it of interactables) interactActions.set(it.id, it.action)
    return () => interactables.forEach((it) => interactActions.delete(it.id))
  }, [interactables])

  const triggers = useMemo(() => [exitTrigger(S, () => goTo('world', doorSpawn('home')))], [goTo])

  // 佈置中拿著的家具
  const heldType: FurnitureId | null = pick ? (pick.mode === 'new' ? (pick.type as FurnitureId) : placed.find((p) => p.uid === pick.uid)?.type ?? null) : null
  const heldValid = heldType && ghost ? canPlace(heldType, ghost.x, ghost.z, ghostRot, placed, pick?.mode === 'move' ? pick.uid : undefined) : false

  const onFloor = (e: ThreeEvent<PointerEvent>) => {
    if (!decor) {
      if (e.type === 'pointerdown' && e.button === 0) input.target = { x: e.point.x, z: e.point.z }
      return
    }
    if (!heldType) {
      if (e.type === 'pointerdown') useUi.getState().setDecorSelected(null)
      return
    }
    const cell = cellFor(heldType, ghostRot, e.point.x, e.point.z)
    useDecorGhost.getState().setGhost(cell)
    // 滑鼠點擊直接放下；觸控則先移動預覽，再按「放置」
    if (e.type === 'pointerdown' && e.pointerType === 'mouse' && e.button === 0) confirmPlace(cell)
  }

  return (
    <>
      <SceneLighting indoor />
      <Room w={S} d={S} wall={wallpaper} floor={floor} trim="#a77b5a" windows={[-2, 2]} onFloorDown={onFloor} />
      {decor && <GridLines />}
      {placed.map((p) => {
        const c = centerOf(p.type, p.x, p.z, p.rot)
        const moving = pick?.mode === 'move' && pick.uid === p.uid
        return (
          <group
            key={p.uid}
            position={[c.x, 0, c.z]}
            rotation-y={(-p.rot * Math.PI) / 2}
            visible={!moving}
            onPointerDown={(e) => {
              if (!useUi.getState().decor || useUi.getState().decorPick) return
              e.stopPropagation()
              useUi.getState().setDecorSelected(p.uid)
            }}
          >
            <FurnitureModel type={p.type} />
            {decor && selected === p.uid && <Highlight w={footprint(p.type, 0).w} d={footprint(p.type, 0).d} color="#ffd24a" />}
          </group>
        )
      })}
      {decor && heldType && ghost && (
        <group position={[centerOf(heldType, ghost.x, ghost.z, ghostRot).x, 0, centerOf(heldType, ghost.x, ghost.z, ghostRot).z]} rotation-y={(-ghostRot * Math.PI) / 2}>
          <FurnitureModel type={heldType} />
          <Highlight w={FURNITURE[heldType].w} d={FURNITURE[heldType].d} color={heldValid ? '#6ad08a' : '#ef6b6b'} />
        </group>
      )}
      <Player
        colliders={colliders}
        bounds={roomBounds(S, S)}
        interactables={interactables}
        triggers={triggers}
        camOffset={[0, 9, 8]}
        camClamp={{ minX: 0, maxX: 0, minZ: 0.6, maxZ: 0.6 }}
      />
    </>
  )
}

/** 放下拿著的家具（新放或移動） */
export function confirmPlace(cell?: { x: number; z: number }) {
  const ui = useUi.getState()
  const g = useGame.getState()
  const dg = useDecorGhost.getState()
  const pick = ui.decorPick
  const at = cell ?? dg.ghost
  if (!pick || !at) return
  if (pick.mode === 'new') {
    const type = pick.type as FurnitureId
    if (!canPlace(type, at.x, at.z, dg.rot, g.placed)) return ui.showToast('這裡放不下喔')
    g.placeFurniture({ uid: newUid(), type, x: at.x, z: at.z, rot: dg.rot })
    if ((useGame.getState().storage[type] ?? 0) <= 0) ui.setDecorPick(null)
  } else {
    const p = g.placed.find((q) => q.uid === pick.uid)
    if (!p) return ui.setDecorPick(null)
    if (!canPlace(p.type, at.x, at.z, dg.rot, g.placed, p.uid)) return ui.showToast('這裡放不下喔')
    g.updatePlaced(p.uid, { x: at.x, z: at.z, rot: dg.rot })
    ui.setDecorPick(null)
    ui.setDecorSelected(p.uid)
  }
  dg.setGhost(null)
}

function Highlight({ w, d, color }: { w: number; d: number; color: string }) {
  return (
    <mesh rotation-x={-Math.PI / 2} position-y={0.03}>
      <planeGeometry args={[w - 0.06, d - 0.06]} />
      <meshBasicMaterial color={color} transparent opacity={0.45} depthWrite={false} />
    </mesh>
  )
}

function GridLines() {
  return (
    <gridHelper args={[S, S, '#ffffff', '#ffffff']} position-y={0.02}>
      <lineBasicMaterial attach="material" color="#ffffff" transparent opacity={0.35} />
    </gridHelper>
  )
}
