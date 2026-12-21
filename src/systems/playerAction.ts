import { create } from 'zustand'

/**
 * 玩家目前的動作狀態（坐下、拿工具、拍照姿勢）。
 * 可變物件，Player 每幀讀取；不放進 React 狀態避免重繪。
 */
export type ToolKind = 'rod' | 'net'
export type ToolPhase = 'hold' | 'cast' | 'wait' | 'bite' | 'reel' | 'swing' | 'win' | 'lose'
export type SeatPose = 'sit' | 'sleep'

export interface Seat {
  x: number
  z: number
  y: number
  yaw: number
  pose: SeatPose
  back: { x: number; z: number } // 站起來時回到的位置
  lock?: boolean // 搭摩天輪：轉完一圈才下得來，鏡頭也跟著升高
}

/** 一次性的貓咪動作：打滾、磨爪、撲、伸爪 */
export type CatAnim = 'roll' | 'scratch' | 'pounce' | 'paw'
export interface AnimState {
  kind: CatAnim
  at: number // performance.now()
  dur: number // 秒
  x: number
  z: number
  yaw: number
  to?: { x: number; z: number } // 撲過去的落點
}

export const act = {
  seat: null as Seat | null,
  exitTo: null as null | { x: number; z: number; yaw: number }, // 遊樂設施結束後把貓放到這裡
  anim: null as AnimState | null,
  tool: null as ToolKind | null,
  phase: 'hold' as ToolPhase,
  phaseAt: 0, // performance.now()
  focus: null as null | { x: number; z: number; r?: number; y?: number }, // 釣魚的水域（y = 水面高度）或要抓的蟲
  photoPose: null as null | 'stand' | 'sit' | 'sleep',
  lookAtCam: false,
  splashes: [] as { x: number; z: number; t: number; big: boolean }[],
  bobber: { x: 0, z: 0 },
  hook: null as number | null, // 正在靠近浮標的魚（池塘魚影的 key）
}

export function sitAt(seat: Seat) {
  act.seat = seat
}
export function standUp() {
  act.seat = null
}
/** 播放一次性動作；移動就會中斷 */
export function playAnim(kind: CatAnim, x: number, z: number, yaw: number, dur: number, to?: { x: number; z: number }) {
  act.seat = null
  act.anim = { kind, at: performance.now(), dur, x, z, yaw, to }
}

// ---------- 家具自己的小動作（招財貓揮手、毛線球滾走）：uid → 開始時間 ----------
export const furnFx = new Map<string, number>()

// ---------- 夜燈開關（關掉的夜燈 uid） ----------
export const useLamps = create<{ off: Record<string, boolean>; toggle: (uid: string) => boolean }>((set, get) => ({
  off: {},
  toggle: (uid) => {
    const nowOff = !get().off[uid]
    set({ off: { ...get().off, [uid]: nowOff } })
    return nowOff
  },
}))
export function setTool(tool: ToolKind | null, phase: ToolPhase = 'hold') {
  act.tool = tool
  act.phase = phase
  act.phaseAt = performance.now()
}
export function setPhase(phase: ToolPhase) {
  act.phase = phase
  act.phaseAt = performance.now()
}
export function splashAt(x: number, z: number, big = false) {
  act.splashes.push({ x, z, t: performance.now(), big })
  if (act.splashes.length > 6) act.splashes.shift()
}

// ---------- 表情泡泡（居民與玩家頭上） ----------
interface EmoteState {
  map: Record<string, { icon: string; key: number }>
  show: (id: string, icon: string) => void
}
let emoteKey = 0
export const useEmotes = create<EmoteState>()((set) => ({
  map: {},
  show: (id, icon) => {
    const key = ++emoteKey
    set((s) => ({ map: { ...s.map, [id]: { icon, key } } }))
    setTimeout(() => {
      set((s) => {
        if (s.map[id]?.key !== key) return s
        const map = { ...s.map }
        delete map[id]
        return { map }
      })
    }, 2600)
  },
}))
export const emote = (id: string, icon: string) => useEmotes.getState().show(id, icon)

/** 正在說話的居民（點頭動畫用） */
export const talking = { id: '', until: 0 }
