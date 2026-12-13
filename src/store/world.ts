import { create } from 'zustand'

/** 戶外的暫時狀態（不存檔）：被抓走或嚇跑的蟲，幾分鐘後再出現 */
interface WorldState {
  gone: Record<string, number> // spot id → 可重生時間（ms）
  setGone: (spot: string, ms?: number) => void
}
export const useWorld = create<WorldState>()((set) => ({
  gone: {},
  setGone: (spot, ms = 180_000) => set((s) => ({ gone: { ...s.gone, [spot]: Date.now() + ms } })),
}))
