import { create } from 'zustand'

export type SceneId = 'creator' | 'world' | 'cafe' | 'store' | 'home'
export type Modal =
  | { kind: 'dialog'; npcId: string; text: string }
  | { kind: 'gift'; npcId: string }
  | { kind: 'shop'; shopId: 'store' | 'cafe' }
  | { kind: 'barista' }
  | { kind: 'bag' }
  | { kind: 'settings' }
  | { kind: 'catalog' }
  | { kind: 'message'; title: string; text: string }
  | null

export interface Nearby {
  id: string
  label: string
}

interface UiState {
  scene: SceneId
  spawn: [number, number, number] // x, z, 朝向角度
  fading: boolean
  modal: Modal
  nearby: Nearby | null
  toast: { text: string; id: number } | null
  hourOverride: number | null
  hour: number
  decor: boolean
  decorPick: { mode: 'new'; type: string } | { mode: 'move'; uid: string } | null
  decorSelected: string | null
  goTo: (scene: SceneId, spawn: [number, number, number]) => void
  setModal: (m: Modal) => void
  setNearby: (n: Nearby | null) => void
  showToast: (text: string) => void
  setHourOverride: (h: number | null) => void
  setHour: (h: number) => void
  setDecor: (on: boolean) => void
  setDecorPick: (p: UiState['decorPick']) => void
  setDecorSelected: (uid: string | null) => void
}

let toastId = 0

export const useUi = create<UiState>()((set, get) => ({
  scene: 'creator',
  spawn: [0, 0, 0],
  fading: false,
  modal: null,
  nearby: null,
  toast: null,
  hourOverride: null,
  hour: 12,
  decor: false,
  decorPick: null,
  decorSelected: null,
  goTo: (scene, spawn) => {
    if (get().fading) return
    set({ fading: true })
    setTimeout(() => {
      set({ scene, spawn, nearby: null, modal: null, decor: false, decorPick: null, decorSelected: null })
      setTimeout(() => set({ fading: false }), 80)
    }, 320)
  },
  setModal: (modal) => set({ modal }),
  setNearby: (nearby) => {
    const cur = get().nearby
    if (cur?.id === nearby?.id && cur?.label === nearby?.label) return
    set({ nearby })
  },
  showToast: (text) => {
    const id = ++toastId
    set({ toast: { text, id } })
    setTimeout(() => {
      if (get().toast?.id === id) set({ toast: null })
    }, 2200)
  },
  setHourOverride: (hourOverride) => set({ hourOverride }),
  setHour: (hour) => set({ hour }),
  setDecor: (decor) => set({ decor, decorPick: null, decorSelected: null }),
  setDecorPick: (decorPick) => set({ decorPick }),
  setDecorSelected: (decorSelected) => set({ decorSelected }),
}))

/** 互動的實際動作表（不放進 zustand，避免函式造成重繪） */
export const interactActions = new Map<string, () => void>()

export function triggerInteract() {
  const n = useUi.getState().nearby
  if (!n || useUi.getState().modal || useUi.getState().fading) return
  interactActions.get(n.id)?.()
}
