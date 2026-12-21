import { create } from 'zustand'
import { useGame } from './game'

/** 戶外的暫時狀態（不存檔）：被抓走或嚇跑的蟲，幾分鐘後再出現 */
export interface PondFish {
  key: number
  id: string
}
interface WorldState {
  gone: Record<string, number> // spot id → 可重生時間（ms）
  setGone: (spot: string, ms?: number) => void
  /** 池塘裡看得到影子的魚 */
  pondFish: Record<string, PondFish[]>
  setPond: (pond: string, list: PondFish[]) => void
  takeFish: (pond: string, key: number) => void
  drops: Drop[]
  addDrop: (d: Omit<Drop, 'key' | 't'> & { t?: number }) => void
  removeDrop: (key: number) => void
}
/** 地上可以撿的東西（搖樹掉的、敲石頭敲出來的、每天自然出現的） */
export interface Drop {
  key: number
  item: string
  x: number
  z: number
  t: number // 掉落時間（performance.now），用來播落下動畫
  fromY: number
  gid?: string // 每日地上物品的採集 id（撿起時標記今天已撿）
  uid?: string // 有存檔的掉落物（搖樹、敲石頭掉的）
  scene?: 'raceway' // 掉在哪個戶外場景（沒寫就是小鎮）
}
let dropKey = 0
let fishKey = 0
export const newFishKey = () => ++fishKey
export const useWorld = create<WorldState>()((set) => ({
  gone: {},
  setGone: (spot, ms = 180_000) => set((s) => ({ gone: { ...s.gone, [spot]: Date.now() + ms } })),
  pondFish: {},
  setPond: (pond, list) => set((s) => ({ pondFish: { ...s.pondFish, [pond]: list } })),
  drops: [],
  addDrop: (d) => {
    const drop: Drop = { ...d, key: ++dropKey, t: d.t ?? performance.now() }
    // 搖樹、敲石頭掉的東西會存檔，重新整理後還在地上
    if (!d.gid && !d.uid) {
      drop.uid = `${Date.now().toString(36)}-${dropKey}`
      useGame.getState().setGround([...useGame.getState().ground, { uid: drop.uid, item: d.item, x: d.x, z: d.z, ...(d.scene && { scene: d.scene }) }])
    }
    set((s) => ({ drops: [...s.drops, drop] }))
  },
  removeDrop: (key) => {
    const d = useWorld.getState().drops.find((q) => q.key === key)
    if (d?.uid) useGame.getState().setGround(useGame.getState().ground.filter((g) => g.uid !== d.uid))
    set((s) => ({ drops: s.drops.filter((q) => q.key !== key) }))
  },
  takeFish: (pond, key) => set((s) => ({ pondFish: { ...s.pondFish, [pond]: (s.pondFish[pond] ?? []).filter((f) => f.key !== key) } })),
}))

/** 讀檔後把存起來的掉落物放回地上（每次開頁面只做一次） */
let restored = false
export function restoreGround() {
  if (restored) return
  restored = true
  const now = performance.now() - 5000
  for (const g of useGame.getState().ground) useWorld.getState().addDrop({ item: g.item, x: g.x, z: g.z, fromY: 0.2, uid: g.uid, t: now, scene: g.scene })
}

/** 在地上放一個會存檔的東西（遊戲中途也能馬上看到） */
export function placeGround(item: string, x: number, z: number) {
  if (restored) useWorld.getState().addDrop({ item, x, z, fromY: 1.2 })
  else useGame.getState().setGround([...useGame.getState().ground, { uid: `${Date.now().toString(36)}-${item}-${x}`, item, x, z }])
}
