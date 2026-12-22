import { TABLE_SETS, seatsIn, type ShopSeat } from '../../data/seats'
import { npcsIn, type SceneKey } from '../../data/npcs'
import { useUi } from '../../store/ui'
import { emote, sitAt } from '../../systems/playerAction'
import { PLAYER_R, edgeDist, type Collider, type Interactable } from '../common/types'

const ROOM = { x: 3.2, z: 2.5 }
const TOAST: Partial<Record<SceneKey, string>> = {
  cafe: '咖啡香和輕輕的音樂……尾巴慢慢地晃。',
  restaurant: '廚房飄來陣陣香味，肚子咕嚕叫。',
  bar: '月光、小燈和低低的音樂……真放鬆。',
  bakery: '烤爐暖呼呼的，空氣裡都是奶油香。',
  sweets: '坐著慢慢舔冰，才不會滴到腳掌。',
  library: '翻書的聲音沙沙響，好安靜。',
  store: '坐下來歇一會兒，看看窗外。',
  clinic: '乖乖坐著等，白白醫生很溫柔。',
  observatory: '抬頭就是滿天星星。',
  furniture: '沙發軟綿綿的，好想搬回家。',
}

/** 站起來時回到的空地：優先離開桌子那一側，避開家具、牆和其他椅子 */
export function standSpot(s: { x: number; z: number; yaw: number }, colliders: Collider[]) {
  for (const r of [0.62, 0.8, 1.0, 1.25])
    for (const turn of [Math.PI, Math.PI * 0.75, -Math.PI * 0.75, Math.PI / 2, -Math.PI / 2, Math.PI / 4, -Math.PI / 4, 0]) {
      const p = { x: s.x + Math.sin(s.yaw + turn) * r, z: s.z + Math.cos(s.yaw + turn) * r }
      if (Math.abs(p.x) > ROOM.x - PLAYER_R || Math.abs(p.z) > ROOM.z - PLAYER_R) continue
      if (p.z > 1.7 && Math.abs(p.x) < 1.1) continue // 不要站到門口就走出去了
      if (colliders.every((c) => edgeDist(c, p.x, p.z) >= PLAYER_R)) return p
    }
  return { x: 0, z: 0.6 }
}

/** 已經有居民坐在這個位子上 */
export const seatTaken = (scene: SceneKey, s: ShopSeat, hour: number) => npcsIn(scene, hour).some(({ entry }) => entry.pose === 'sit' && Math.hypot(entry.x - s.x, entry.z - s.z) < 0.4)

/** 桌子和椅子的碰撞範圍（卡座、長椅等的碰撞由各店自己給） */
export function setColliders(scene: SceneKey): Collider[] {
  return (TABLE_SETS[scene] ?? []).flatMap((t): Collider[] => [
    t.w && t.d ? { kind: 'box', x: t.x, z: t.z, w: t.w + 0.06, d: t.d + 0.06 } : { kind: 'circle', x: t.x, z: t.z, r: t.r },
    ...t.seats.map((s): Collider => ({ kind: 'circle', x: s.x, z: s.z, r: 0.24 })),
  ])
}

/** 坐到位子上；done 是坐下後接著做的事（例如打開寫信畫面） */
export function takeSeat(scene: SceneKey, s: ShopSeat, colliders: Collider[], done?: () => void) {
  const ui = useUi.getState()
  if (seatTaken(scene, s, ui.hour)) return ui.showToast('這個位子已經有貓坐了，換一張吧。')
  sitAt({ x: s.x, z: s.z, y: s.y, yaw: s.yaw, pose: 'sit', back: standSpot(s, colliders) })
  emote('player', '♪')
  if (done) done()
  else ui.showToast(`${TOAST[scene] ?? '坐下來休息一下。'}（移動就會站起來）`)
}

/** 這間店所有座位的互動點 */
export function seatInteractables(scene: SceneKey, colliders: Collider[]): Interactable[] {
  return seatsIn(scene).map((s) => {
    // 有居民坐著的位子不能選（改成和牠說話）
    const f = s.front ?? 0
    return { id: s.id, label: '🪑 坐下', pos: { x: s.x + Math.sin(s.yaw) * f, z: s.z + Math.cos(s.yaw) * f }, get r() { return seatTaken(scene, s, useUi.getState().hour) ? 0 : 0.95 }, area: [], action: () => takeSeat(scene, s, colliders) }
  })
}
