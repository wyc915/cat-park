import { create } from 'zustand'
import { persist, createJSONStorage, type StateStorage } from 'zustand/middleware'
import { get as idbGet, set as idbSet, del as idbDel } from 'idb-keyval'
import type { CatLook } from '../data/cat'
import type { FurnitureId } from '../data/furniture'
import { ITEMS } from '../data/items'
import { todayKey } from '../systems/time'

export const SAVE_VERSION = 1
export const MAX_ENERGY = 100
const ENERGY_REGEN_PER_HOUR = 10

export interface Placed {
  uid: string
  type: FurnitureId
  x: number // 格子座標（左上角）
  z: number
  rot: 0 | 1 | 2 | 3
}

export interface SaveData {
  profile: { name: string; look: CatLook; createdAt: number } | null
  money: number
  energy: number
  energyTs: number
  inventory: Record<string, number>
  storage: Partial<Record<FurnitureId, number>>
  placed: Placed[]
  wallpaper: string
  floor: string
  friendship: Record<string, number>
  talkedDay: Record<string, string>
  giftDay: Record<string, string>
  barista: { shifts: number; best: number; earned: number }
  sleptDay: string
}

interface GameState extends SaveData {
  hydrated: boolean
  createCat: (name: string, look: CatLook) => void
  addMoney: (n: number) => void
  spend: (n: number) => boolean
  useEnergy: (n: number) => boolean
  restoreEnergy: (n: number) => void
  tickEnergy: () => void
  addItem: (id: string, n?: number) => void
  removeItem: (id: string, n?: number) => boolean
  eat: (id: string) => boolean
  buyFurniture: (id: FurnitureId, price: number) => boolean
  placeFurniture: (p: Placed) => void
  updatePlaced: (uid: string, patch: Partial<Placed>) => void
  storePlaced: (uid: string) => void
  setWallpaper: (hex: string) => void
  setFloor: (hex: string) => void
  talkTo: (npcId: string) => boolean
  giftTo: (npcId: string, itemId: string, liked: boolean) => 'ok' | 'already' | 'none'
  finishBaristaShift: (earned: number) => void
  sleep: () => boolean
  exportSave: () => string
  importSave: (code: string) => boolean
  resetAll: () => void
}

function initialData(): SaveData {
  return {
    profile: null,
    money: 500,
    energy: MAX_ENERGY,
    energyTs: Date.now(),
    inventory: { onigiri: 1 },
    storage: {},
    placed: [
      { uid: 'start-bed', type: 'bed', x: 1, z: 1, rot: 0 },
      { uid: 'start-rug', type: 'rug', x: 3, z: 4, rot: 0 },
      { uid: 'start-box', type: 'box', x: 6, z: 1, rot: 0 },
    ],
    wallpaper: '#f4e6cf',
    floor: '#c99a6b',
    friendship: {},
    talkedDay: {},
    giftDay: {},
    barista: { shifts: 0, best: 0, earned: 0 },
    sleptDay: '',
  }
}

const idbStorage: StateStorage = {
  getItem: async (k) => (await idbGet<string>(k)) ?? null,
  setItem: async (k, v) => idbSet(k, v),
  removeItem: async (k) => idbDel(k),
}

const dataKeys = Object.keys(initialData()) as (keyof SaveData)[]
function pickData(s: GameState): SaveData {
  const o = {} as Record<string, unknown>
  for (const k of dataKeys) o[k] = s[k]
  return o as unknown as SaveData
}

let uidSeq = 0
export const newUid = () => `${Date.now().toString(36)}-${(uidSeq++).toString(36)}`

export const useGame = create<GameState>()(
  persist(
    (set, get) => ({
      ...initialData(),
      hydrated: false,

      createCat: (name, look) => set({ ...initialData(), profile: { name, look, createdAt: Date.now() } }),

      addMoney: (n) => set((s) => ({ money: s.money + n })),
      spend: (n) => {
        if (get().money < n) return false
        set((s) => ({ money: s.money - n }))
        return true
      },

      useEnergy: (n) => {
        get().tickEnergy()
        if (get().energy < n) return false
        set((s) => ({ energy: s.energy - n }))
        return true
      },
      restoreEnergy: (n) => set((s) => ({ energy: Math.min(MAX_ENERGY, s.energy + n) })),
      tickEnergy: () => {
        const s = get()
        const now = Date.now()
        const gained = ((now - s.energyTs) / 3_600_000) * ENERGY_REGEN_PER_HOUR
        if (gained >= 1) {
          const whole = Math.floor(gained)
          set({ energy: Math.min(MAX_ENERGY, s.energy + whole), energyTs: s.energyTs + (whole / ENERGY_REGEN_PER_HOUR) * 3_600_000 })
        }
        if (s.energy >= MAX_ENERGY) set({ energyTs: now })
      },

      addItem: (id, n = 1) => set((s) => ({ inventory: { ...s.inventory, [id]: (s.inventory[id] ?? 0) + n } })),
      removeItem: (id, n = 1) => {
        const have = get().inventory[id] ?? 0
        if (have < n) return false
        const inv = { ...get().inventory, [id]: have - n }
        if (inv[id] <= 0) delete inv[id]
        set({ inventory: inv })
        return true
      },
      eat: (id) => {
        if (!get().removeItem(id)) return false
        get().restoreEnergy(ITEMS[id]?.energy ?? 0)
        return true
      },

      buyFurniture: (id, price) => {
        if (!get().spend(price)) return false
        set((s) => ({ storage: { ...s.storage, [id]: (s.storage[id] ?? 0) + 1 } }))
        return true
      },
      placeFurniture: (p) => {
        const have = get().storage[p.type] ?? 0
        if (have <= 0) return
        const storage = { ...get().storage, [p.type]: have - 1 }
        set((s) => ({ storage, placed: [...s.placed, p] }))
      },
      updatePlaced: (uid, patch) => set((s) => ({ placed: s.placed.map((p) => (p.uid === uid ? { ...p, ...patch } : p)) })),
      storePlaced: (uid) => {
        const p = get().placed.find((q) => q.uid === uid)
        if (!p) return
        set((s) => ({
          placed: s.placed.filter((q) => q.uid !== uid),
          storage: { ...s.storage, [p.type]: (s.storage[p.type] ?? 0) + 1 },
        }))
      },
      setWallpaper: (hex) => set({ wallpaper: hex }),
      setFloor: (hex) => set({ floor: hex }),

      talkTo: (npcId) => {
        const today = todayKey()
        if (get().talkedDay[npcId] === today) return false
        set((s) => ({
          talkedDay: { ...s.talkedDay, [npcId]: today },
          friendship: { ...s.friendship, [npcId]: (s.friendship[npcId] ?? 0) + 2 },
        }))
        return true
      },
      giftTo: (npcId, itemId, liked) => {
        const today = todayKey()
        if (get().giftDay[npcId] === today) return 'already'
        if (!get().removeItem(itemId)) return 'none'
        set((s) => ({
          giftDay: { ...s.giftDay, [npcId]: today },
          friendship: { ...s.friendship, [npcId]: (s.friendship[npcId] ?? 0) + (liked ? 8 : 4) },
        }))
        return 'ok'
      },

      finishBaristaShift: (earned) =>
        set((s) => ({
          money: s.money + earned,
          barista: { shifts: s.barista.shifts + 1, best: Math.max(s.barista.best, earned), earned: s.barista.earned + earned },
        })),

      sleep: () => {
        const today = todayKey()
        if (get().sleptDay === today) return false
        set({ sleptDay: today, energy: MAX_ENERGY, energyTs: Date.now() })
        return true
      },

      exportSave: () => {
        const payload = JSON.stringify({ v: SAVE_VERSION, data: pickData(get()) })
        return btoa(String.fromCharCode(...new TextEncoder().encode(payload)))
      },
      importSave: (code) => {
        try {
          const bytes = Uint8Array.from(atob(code.trim()), (c) => c.charCodeAt(0))
          const parsed = JSON.parse(new TextDecoder().decode(bytes))
          if (!parsed || typeof parsed.v !== 'number' || !parsed.data?.profile) return false
          set({ ...initialData(), ...migrate(parsed.data, parsed.v) })
          return true
        } catch {
          return false
        }
      },
      resetAll: () => set({ ...initialData() }),
    }),
    {
      name: 'cat-town-save',
      version: SAVE_VERSION,
      storage: createJSONStorage(() => idbStorage),
      partialize: (s) => pickData(s),
      migrate: (persisted, version) => migrate(persisted as Partial<SaveData>, version) as GameState,
      onRehydrateStorage: () => () => {
        useGame.setState({ hydrated: true })
        useGame.getState().tickEnergy()
      },
    },
  ),
)

/** 存檔版本升級：之後改存檔結構時在這裡補轉換 */
function migrate(data: Partial<SaveData>, _from: number): Partial<SaveData> {
  return { ...initialData(), ...data }
}

/** 請瀏覽器把資料標成「不要自動清除」（iOS 加入主畫面後也較不會被清） */
export function requestPersistentStorage() {
  navigator.storage?.persist?.().catch(() => {})
}
