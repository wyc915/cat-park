import { create } from 'zustand'

import type { SceneKey } from '../data/npcs'
import type { ShopId } from '../data/shops'
import type { ZodiacId } from '../data/zodiac'
import type { Interactable } from '../scenes/common/types'
import { seasonOf, skyEventOf, weatherOf, type Season, type SkyEvent, type Weather } from '../systems/weather'

export type SceneId = 'creator' | SceneKey
export type Modal =
  | { kind: 'dialog'; npcId: string; text: string }
  | { kind: 'gift'; npcId: string }
  | { kind: 'shop'; shopId: ShopId }
  | { kind: 'sell' }
  | { kind: 'job'; job: string }
  | { kind: 'bag'; tab?: 'sky' }
  | { kind: 'starChart'; id: ZodiacId; fresh?: boolean; back?: boolean }
  | { kind: 'settings' }
  | { kind: 'catalog'; store?: boolean }
  | { kind: 'catch'; mode: 'fish' | 'bug'; spot: string; bug?: string }
  | { kind: 'gacha' }
  | { kind: 'ringtoss' }
  | { kind: 'quests' }
  | { kind: 'race' }
  | { kind: 'guide' }
  | { kind: 'catCard'; npcId: string }
  | { kind: 'cook' }
  | { kind: 'craft' }
  | { kind: 'calendar' }
  | { kind: 'market' }
  | { kind: 'yard'; slot: number }
  | { kind: 'merchant' }
  | { kind: 'expand' }
  | { kind: 'homelook' }
  | { kind: 'salon' }
  | { kind: 'museum'; view?: boolean }
  | { kind: 'library' }
  | { kind: 'post' }
  | { kind: 'mailbox' }
  | { kind: 'townhall' }
  | { kind: 'message'; title: string; text: string }
  | null

export interface Nearby {
  id: string
  label: string
}

interface UiState {
  scene: SceneId
  /** 正在拜訪哪位居民（以及回去時的位置） */
  visit: { npc: string; back: [number, number, number] } | null
  startVisit: (npc: string, back: [number, number, number]) => void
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
  photo: boolean
  orbit: boolean // 家裡的環繞視角
  weather: Weather
  season: Season
  weatherOverride: Weather | null
  seasonOverride: Season | null
  /** 除錯用：強制顯示彩虹或流星 */
  skyOverride: SkyEvent | 'off' | null
  sky: SkyEvent
  setSkyOverride: (s: SkyEvent | 'off' | null) => void
  refreshWeather: () => void
  setWeatherOverride: (w: Weather | null) => void
  setSeasonOverride: (s: Season | null) => void
  setPhoto: (on: boolean) => void
  setOrbit: (on: boolean) => void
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
  photo: false,
  orbit: false,
  weather: weatherOf(),
  season: seasonOf(),
  weatherOverride: null,
  seasonOverride: null,
  refreshWeather: () => {
    const s = get()
    const weather = s.weatherOverride ?? weatherOf(new Date(), Math.floor(s.hour))
    const season = s.seasonOverride ?? seasonOf()
    const auto = s.weatherOverride ? null : skyEventOf(new Date(), s.hour)
    const sky = s.skyOverride === 'off' ? null : s.skyOverride ?? auto
    if (weather !== s.weather || season !== s.season || sky !== s.sky) set({ weather, season, sky })
  },
  skyOverride: null,
  sky: null,
  setSkyOverride: (skyOverride) => {
    set({ skyOverride })
    get().refreshWeather()
  },
  setWeatherOverride: (weatherOverride) => {
    set({ weatherOverride })
    get().refreshWeather()
  },
  setSeasonOverride: (seasonOverride) => {
    set({ seasonOverride })
    get().refreshWeather()
  },
  setPhoto: (photo) => set({ photo, modal: null }),
  setOrbit: (orbit) => set({ orbit, modal: null, decor: false }),
  goTo: (scene, spawn) => {
    if (get().fading) return
    set({ fading: true })
    setTimeout(() => {
      set({ scene, spawn, nearby: null, modal: null, photo: false, orbit: false, decor: false, decorPick: null, decorSelected: null })
      setTimeout(() => set({ fading: false }), 80)
    }, 320)
  },
  visit: null,
  startVisit: (npc, back) => {
    set({ visit: { npc, back } })
    get().goTo('visit', [0, 2.6, Math.PI])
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

/** 會移動或依時段出現的互動物件（居民、蝴蝶等），Player 每幀一起檢查 */
export const dynamicInteractables = new Map<string, Interactable>()

/** 註冊一批互動物件（回傳取消註冊函式） */
export function registerInteractables(list: Interactable[], dynamic = false) {
  for (const it of list) {
    interactActions.set(it.id, it.action)
    if (dynamic) dynamicInteractables.set(it.id, it)
  }
  return () =>
    list.forEach((it) => {
      if (interactActions.get(it.id) === it.action) interactActions.delete(it.id)
      if (dynamicInteractables.get(it.id) === it) dynamicInteractables.delete(it.id)
    })
}

export function triggerInteract() {
  const n = useUi.getState().nearby
  if (!n || useUi.getState().modal || useUi.getState().fading) return
  interactActions.get(n.id)?.()
}
