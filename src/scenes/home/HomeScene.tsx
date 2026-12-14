import { useEffect, useMemo } from 'react'
import type { ThreeEvent } from '@react-three/fiber'
import { doorSpawn } from '../../data/buildings'
import { FURNITURE, homeSize, type FurnitureId } from '../../data/furniture'
import { useGame, newUid } from '../../store/game'
import { useUi, registerInteractables } from '../../store/ui'
import { input } from '../../systems/input'
import { sfx } from '../../systems/audio'
import { emote, furnFx, playAnim, sitAt, useLamps } from '../../systems/playerAction'
import { Player } from '../common/Player'
import { Room, exitTrigger, roomBounds } from '../common/Room'
import { SceneLighting } from '../common/SceneLighting'
import type { Collider, Interactable } from '../common/types'
import { FurnitureModel } from './FurnitureModel'
import { canPlace, cellFor, centerOf, footprint, useDecorGhost } from './homeGrid'


const ACTS: Partial<Record<FurnitureId, string>> = {
  rug: '在地毯上打滾',
  scratcher: '磨爪子',
  yarn: '撲毛線球',
  tower: '爬上貓跳台',
  aquarium: '看魚缸',
  xmasTree: '看聖誕樹',
  shelf: '翻翻書',
  fishpillow: '抱小魚抱枕',
  luckycat: '摸摸招財貓',
  catlamp: '開關夜燈',
}

export function HomeScene() {
  const goTo = useUi((s) => s.goTo)
  const placed = useGame((s) => s.placed)
  const wallpaper = useGame((s) => s.wallpaper)
  const floor = useGame((s) => s.floor)
  const level = useGame((s) => s.homeLevel)
  const S = homeSize(level)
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
          const c = centerOf(p.type, p.x, p.z, p.rot, S)
          const fp = footprint(p.type, p.rot)
          return { kind: 'box' as const, x: c.x, z: c.z, w: fp.w - 0.15, d: fp.d - 0.15 }
        }),
    [placed, S],
  )

  const interactables = useMemo<Interactable[]>(() => {
    const list: Interactable[] = []
    for (const p of placed) {
      const c = centerOf(p.type, p.x, p.z, p.rot, S)
      const fp = footprint(p.type, p.rot)
      const r = Math.max(fp.w, fp.d) / 2 + 0.7
      // 坐上（躺上）家具：面向家具正面，站起來時回到正前方
      const yaw = (-p.rot * Math.PI) / 2
      const fx = Math.sin(yaw)
      const fz = Math.cos(yaw)
      const front = FURNITURE[p.type].d / 2 + 0.45
      const seat = (y: number, pose: 'sit' | 'sleep', off = 0) =>
        sitAt({ x: c.x + fx * off, z: c.z + fz * off, y, yaw, pose, back: { x: c.x + fx * front, z: c.z + fz * front } })
      if (p.type === 'chair' || p.type === 'sofa') {
        list.push({
          id: `f-${p.uid}`, label: p.type === 'sofa' ? '窩進沙發' : '坐下', pos: c, r,
          action: () => {
            seat(p.type === 'sofa' ? 0.44 : 0.46, 'sit', p.type === 'sofa' ? 0.08 : 0.02)
            sfx('place')
            emote('player', p.type === 'sofa' ? '♪' : '…')
            useUi.getState().showToast(p.type === 'sofa' ? '軟綿綿的沙發，讓人不想起來……' : '你端正地坐好。（移動就會站起來）')
          },
        })
      } else if (p.type === 'bed') {
        list.push({
          id: `f-${p.uid}`, label: '睡覺', pos: c, r,
          action: () => {
            seat(0.42, 'sleep', 0.1)
            const ok = useGame.getState().sleep()
            if (ok) sfx('sparkle')
            useUi.getState().setModal(
              ok
                ? { kind: 'message', title: '呼嚕呼嚕……', text: '你蜷成一顆毛球睡了一覺。體力全滿！（遊戲已自動存檔）' }
                : { kind: 'message', title: '還不睏', text: '今天已經睡過了。明天再來補眠吧。' },
            )
          },
        })
      } else if (p.type === 'workbench') {
        list.push({ id: `f-${p.uid}`, label: '🔨 手作', pos: c, r, action: () => useUi.getState().setModal({ kind: 'craft' }) })
      } else if (p.type === 'box') {
        list.push({
          id: `f-${p.uid}`, label: '鑽進紙箱', pos: c, r,
          action: () => {
            // 坐進箱子正中央，箱壁擋住身體、只露出頭（移動就會跳出來）
            seat(0.06, 'sit', 0)
            sfx('place')
            emote('player', '♥')
            useUi.getState().showToast('擠進紙箱……剛剛好！這就是貓的幸福。（移動就會跳出來）')
          },
        })
      } else if (p.type === 'logStool') {
        list.push({ id: `f-${p.uid}`, label: '坐下', pos: c, r, action: () => (seat(0.46, 'sit'), sfx('place')) })
      } else if (p.type === 'stove') {
        list.push({ id: `f-${p.uid}`, label: '做料理', pos: c, r, action: () => useUi.getState().setModal({ kind: 'cook' }) })
      } else if (p.type in ACTS) {
        // 面向家具坐在正前方
        const fx2 = c.x + fx * front
        const fz2 = c.z + fz * front
        const faceIt = yaw + Math.PI
        const toast = (t: string) => useUi.getState().showToast(t)
        const fun: Record<string, () => void> = {
          rug: () => (playAnim('roll', c.x, c.z, yaw, 2.6), toast('咕嚕咕嚕～在地毯上翻肚子打滾！'), emote('player', '♪')),
          scratcher: () => (playAnim('scratch', c.x - fx * 0.15, c.z - fz * 0.15, yaw, 2.2), sfx('rustle'), toast('唰唰唰！爪子變得好俐落。')),
          yarn: () => {
            playAnim('pounce', c.x + fx * 1.1, c.z + fz * 1.1, faceIt, 0.85, { x: c.x + fx * 0.45, z: c.z + fz * 0.45 })
            furnFx.set(p.uid, performance.now() + 750)
            setTimeout(() => sfx('thud'), 750)
            emote('player', '!')
          },
          tower: () => (seat(1.05, 'sit', 0), sfx('pick'), toast('跳上貓跳台！整個房間都是你的。（移動就會跳下來）')),
          aquarium: () => (sitAt({ x: fx2, z: fz2, y: 0, yaw: faceIt, pose: 'sit', back: { x: fx2, z: fz2 } }), emote('player', '♥'), toast('小魚游來游去……你的眼睛也跟著轉。')),
          xmasTree: () => (sitAt({ x: fx2, z: fz2, y: 0, yaw: faceIt, pose: 'sit', back: { x: fx2, z: fz2 } }), emote('player', '♪'), toast('樹上的燈一閃一閃，冬日祭快樂！')),
          shelf: () => (sitAt({ x: fx2, z: fz2, y: 0, yaw: faceIt, pose: 'sleep', back: { x: fx2, z: fz2 } }), emote('player', 'z'), toast('翻了幾頁書……就趴著睡著了。')),
          fishpillow: () => (seat(0.12, 'sleep', 0), emote('player', '♥'), toast('抱著小魚抱枕，軟綿綿的。')),
          luckycat: () => {
            playAnim('paw', fx2, fz2, faceIt, 1.6)
            furnFx.set(p.uid, performance.now() + 300)
            sfx('sparkle')
            toast('招財貓招了招手，好像會有好事發生！')
          },
          catlamp: () => {
            playAnim('paw', fx2, fz2, faceIt, 1.0)
            const off = useLamps.getState().toggle(p.uid)
            sfx('place')
            toast(off ? '夜燈關掉了。' : '貓咪夜燈亮起來，暖暖的。')
          },
        }
        list.push({ id: `f-${p.uid}`, label: ACTS[p.type]!, pos: c, r, action: fun[p.type] })
      }
    }
    return list
  }, [placed, S])
  useEffect(() => registerInteractables(interactables), [interactables])

  const triggers = useMemo(
    () => [
      exitTrigger(S, () => {
        sfx('door')
        goTo('world', doorSpawn('home'))
      }),
    ],
    [goTo, S],
  )

  const heldType: FurnitureId | null = pick ? (pick.mode === 'new' ? (pick.type as FurnitureId) : placed.find((p) => p.uid === pick.uid)?.type ?? null) : null
  const heldValid = heldType && ghost ? canPlace(heldType, ghost.x, ghost.z, ghostRot, placed, pick?.mode === 'move' ? pick.uid : undefined, S) : false

  const onFloor = (e: ThreeEvent<PointerEvent>) => {
    if (!decor) {
      if (e.type === 'pointerdown' && e.button === 0) input.target = { x: e.point.x, z: e.point.z }
      return
    }
    if (!heldType) {
      if (e.type === 'pointerdown') useUi.getState().setDecorSelected(null)
      return
    }
    const cell = cellFor(heldType, ghostRot, e.point.x, e.point.z, S)
    useDecorGhost.getState().setGhost(cell)
    if (e.type === 'pointerdown' && e.pointerType === 'mouse' && e.button === 0) confirmPlace(cell)
  }

  const k = S / 8
  return (
    <>
      <SceneLighting indoor />
      <Room w={S} d={S} wall={wallpaper} floor={floor} trim="#a77b5a" windows={S > 8 ? [-S / 4, S / 4] : [-2, 2]} onFloorDown={onFloor} />
      {decor && <GridLines S={S} />}
      {placed.map((p) => {
        const c = centerOf(p.type, p.x, p.z, p.rot, S)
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
            <FurnitureModel type={p.type} uid={p.uid} />
            {decor && selected === p.uid && <Highlight w={FURNITURE[p.type].w} d={FURNITURE[p.type].d} color="#ffd24a" />}
          </group>
        )
      })}
      {decor && heldType && ghost && (
        <group position={[centerOf(heldType, ghost.x, ghost.z, ghostRot, S).x, 0, centerOf(heldType, ghost.x, ghost.z, ghostRot, S).z]} rotation-y={(-ghostRot * Math.PI) / 2}>
          <FurnitureModel type={heldType} />
          <Highlight w={FURNITURE[heldType].w} d={FURNITURE[heldType].d} color={heldValid ? '#6ad08a' : '#ef6b6b'} />
        </group>
      )}
      <Player
        key={S}
        colliders={colliders}
        bounds={roomBounds(S, S)}
        interactables={interactables}
        triggers={triggers}
        camOffset={[0, 9 * k, 8 * k]}
        camClamp={{ minX: 0, maxX: 0, minZ: 0.6 * k, maxZ: 0.6 * k }}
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
    sfx('place')
    if ((useGame.getState().storage[type] ?? 0) <= 0) ui.setDecorPick(null)
  } else {
    const p = g.placed.find((q) => q.uid === pick.uid)
    if (!p) return ui.setDecorPick(null)
    if (!canPlace(p.type, at.x, at.z, dg.rot, g.placed, p.uid)) return ui.showToast('這裡放不下喔')
    g.updatePlaced(p.uid, { x: at.x, z: at.z, rot: dg.rot })
    sfx('place')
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

function GridLines({ S }: { S: number }) {
  return (
    <gridHelper args={[S, S, '#ffffff', '#ffffff']} position-y={0.02}>
      <lineBasicMaterial attach="material" color="#ffffff" transparent opacity={0.35} />
    </gridHelper>
  )
}
