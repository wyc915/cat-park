import { create } from 'zustand'

/**
 * 鏡頭遠近：-1（最遠）～ 0（原始鏡位）～ 1（最近）。
 * 主畫面與拍照各有一份，互不影響；只存在記憶體裡，重新開遊戲就回到原始鏡位。
 */
export type ZoomMode = 'main' | 'photo'

interface ZoomState {
  main: number
  photo: number
  setZoom: (mode: ZoomMode, t: number) => void
}

const clamp = (t: number) => Math.max(-1, Math.min(1, t))

export const useZoom = create<ZoomState>()((set) => ({
  main: 0,
  photo: 0,
  setZoom: (mode, t) => set(mode === 'main' ? { main: clamp(t) } : { photo: clamp(t) }),
}))

const NEAR = 0.55 // 最近時的鏡頭距離倍率
const FAR = 1.25 // 最遠時的鏡頭距離倍率

/** 滑桿位置 → 鏡頭距離倍率（用等比換算，每一格的變化感覺一樣） */
export const zoomToScale = (t: number) => (t >= 0 ? NEAR ** t : FAR ** -t)
const scaleToZoom = (s: number) => clamp(s <= 1 ? Math.log(s) / Math.log(NEAR) : -Math.log(s) / Math.log(FAR))

/** 把距離乘上一個倍率（滾輪、雙指用） */
export function scaleZoom(mode: ZoomMode, from: number, k: number) {
  useZoom.getState().setZoom(mode, scaleToZoom(zoomToScale(from) * k))
}

/** 靠近正中間時自動吸住原始鏡位 */
export const snapZoom = (t: number) => (Math.abs(t) < 0.08 ? 0 : t)

/** 雙指縮放進行中（此時不要把手指當成「走到這裡」） */
export const pinch = { on: false }
