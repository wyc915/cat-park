import { create } from 'zustand'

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
  addDrop: (d) => set((s) => ({ drops: [...s.drops, { ...d, key: ++dropKey, t: d.t ?? performance.now() }] })),
  removeDrop: (key) => set((s) => ({ drops: s.drops.filter((d) => d.key !== key) })),
  takeFish: (pond, key) => set((s) => ({ pondFish: { ...s.pondFish, [pond]: (s.pondFish[pond] ?? []).filter((f) => f.key !== key) } })),
}))
