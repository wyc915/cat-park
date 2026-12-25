import { homeLookOf, type HomeLookId } from '../data/homeLooks'
import type { CarId } from '../data/cars'
import type { LevelId } from '../data/raceLevels'
import { create } from 'zustand'
import { persist, createJSONStorage, type StateStorage } from 'zustand/middleware'
import { get as idbGet, set as idbSet, del as idbDel } from 'idb-keyval'
import type { CatLook } from '../data/cat'
import type { FurnitureId } from '../data/furniture'
import { ITEMS, type WearSlot } from '../data/items'
import type { ZodiacId } from '../data/zodiac'
import { drawChart, type SkyCharts } from '../systems/stargaze'
import { todayKey } from '../systems/time'
import { sellPrice } from '../systems/market'
import { UNIFORM_LEVEL, UNIFORMS, jobLevel, payRate } from '../systems/jobLevel'
import { useUi } from './ui'

export const SAVE_VERSION = 4
export const MAX_ENERGY = 100
const ENERGY_REGEN_PER_HOUR = 10

export interface Placed {
  uid: string
  type: FurnitureId
  x: number // 格子座標（左上角）
  z: number
  rot: 0 | 1 | 2 | 3
}

export interface JobRecord {
  shifts: number
  best: number
  earned: number
}

export type YardSlot =
  | { kind: 'flower'; seed: string; water: number; last: string }
  | { kind: 'furniture'; id: FurnitureId; rot: number }

export interface Mail {
  id: string
  from: string // npc id 或 'system'
  title: string
  text: string
  gift?: string
  recipe?: string // 附上的手作配方
  read: boolean
  day: string
}

export interface DailyTask {
  id: string
  kind: 'deliver' | 'fish' | 'bug' | 'job' | 'talk'
  text: string
  target?: string // 物品 id 或 npc id
  npc?: string
  need: number
  base: number // 接任務時的統計值
  stat?: string
  reward: number
  done: boolean
}

export interface SaveData {
  profile: { name: string; look: CatLook; createdAt: number; wear: Partial<Record<WearSlot, string>> } | null
  money: number
  energy: number
  energyTs: number
  inventory: Record<string, number>
  storage: Partial<Record<FurnitureId, number>>
  /** 庭院：花圃上的花或擺在戶外的家具 */
  yard: Record<number, YardSlot>
  /** 還沒撿的掉落物 */
  ground: { uid: string; item: string; x: number; z: number; scene?: 'raceway' }[]
  /** 昨晚許願的次數：明天早上家門口會出現星星碎片 */
  pendingStars: number
  /** 新手引導進度（-1 = 完成或舊存檔） */
  tutorial: number
  tutorialSeen: boolean
  starDay: string
  placed: Placed[]
  wallpaper: string
  floor: string
  homeLevel: number
  /** 房子的外觀：現在用的、已經擁有的 */
  homeLook: HomeLookId
  homeLooks: HomeLookId[]
  friendship: Record<string, number>
  talkedDay: Record<string, string>
  giftDay: Record<string, string>
  jobs: Record<string, JobRecord>
  sleptDay: string
  stats: Record<string, number>
  quests: Record<string, 'done' | 'claimed'>
  museum: string[]
  mail: Mail[]
  mailDay: string
  daily: { day: string; tasks: DailyTask[] }
  readBooks: string[]
  gather: { day: string; used: string[] } // 今天已採集過的點（每天重置）
  recipes: string[] // 學會的手作配方
  /** 天文台望遠鏡：今天看到的星空圖，以及收集到的（id → 第一次看到的日期） */
  skyCharts: SkyCharts
  settings: { bgm: number; sfx: number; bgmTrack?: string; quality?: 'auto' | 'high' | 'mid' | 'low'; camView?: 'diagonal' | 'straight'; raceColor?: string; raceCar?: CarId; raceLevel?: LevelId; raceGhost?: boolean; minimap?: boolean }
}

interface GameState extends SaveData {
  hydrated: boolean
  createCat: (name: string, look: CatLook) => void
  setLook: (look: CatLook) => void
  addMoney: (n: number) => void
  spend: (n: number) => boolean
  useEnergy: (n: number) => boolean
  restoreEnergy: (n: number) => void
  tickEnergy: () => void
  addItem: (id: string, n?: number) => void
  removeItem: (id: string, n?: number) => boolean
  eat: (id: string) => boolean
  sellItem: (id: string, n?: number) => number
  equip: (slot: WearSlot, id: string | null) => void
  buyFurniture: (id: FurnitureId, price: number) => boolean
  addFurniture: (id: FurnitureId) => void
  placeFurniture: (p: Placed) => void
  updatePlaced: (uid: string, patch: Partial<Placed>) => void
  storePlaced: (uid: string) => void
  setWallpaper: (hex: string) => void
  setFloor: (hex: string) => void
  setHomeLevel: (lv: number) => void
  buyHomeLook: (id: HomeLookId) => boolean
  setHomeLook: (id: HomeLookId) => boolean
  talkTo: (npcId: string) => boolean
  giftTo: (npcId: string, itemId: string, liked: boolean) => 'ok' | 'already' | 'none'
  addFriendship: (npcId: string, n: number) => void
  finishJob: (jobId: string, earned: number) => void
  sleep: () => boolean
  bump: (stat: string, n?: number) => void
  setQuest: (id: string, s: 'done' | 'claimed') => void
  donate: (id: string) => boolean
  addMail: (m: Omit<Mail, 'id' | 'read'>) => void
  readMail: (id: string) => void
  takeMailGift: (id: string) => void
  setMailDay: (d: string) => void
  setDaily: (d: SaveData['daily']) => void
  markBook: (id: string) => void
  gatherOnce: (id: string) => boolean
  gathered: (id: string) => boolean
  learnRecipe: (id: string) => boolean
  /** 看望遠鏡：一天只會看到同一張 */
  stargaze: () => { id: ZodiacId; fresh: boolean }
  setSettings: (s: Partial<SaveData['settings']>) => void
  exportSave: () => string
  setYard: (i: number, v: YardSlot | null) => void
  useStored: (id: FurnitureId) => boolean
  setGround: (g: SaveData['ground']) => void
  setPendingStars: (n: number) => void
  setTutorial: (step: number, seen: boolean) => void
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
    yard: {},
    ground: [],
    pendingStars: 0,
    tutorial: -1,
    tutorialSeen: false,
    starDay: '',
    placed: [
      { uid: 'start-bed', type: 'bed', x: 1, z: 1, rot: 0 },
      { uid: 'start-rug', type: 'rug', x: 3, z: 4, rot: 0 },
      { uid: 'start-box', type: 'box', x: 6, z: 1, rot: 0 },
    ],
    wallpaper: '#f4e6cf',
    floor: '#c99a6b',
    homeLevel: 0,
    homeLook: 'shack',
    homeLooks: ['shack'],
    friendship: {},
    talkedDay: {},
    giftDay: {},
    jobs: {},
    sleptDay: '',
    stats: {},
    quests: {},
    museum: [],
    mail: [],
    mailDay: '',
    daily: { day: '', tasks: [] },
    readBooks: [],
    gather: { day: '', used: [] },
    recipes: ['logStool', 'craftRod', 'craftNet'],
    skyCharts: { day: '', id: null, found: {} },
    settings: { bgm: 0.5, sfx: 0.7, quality: 'auto' },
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

      createCat: (name, look) => set({ ...initialData(), tutorial: 0, profile: { name, look, createdAt: Date.now(), wear: {} } }),
      setLook: (look) => set((s) => (s.profile ? { profile: { ...s.profile, look } } : {})),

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
        if (s.energy >= MAX_ENERGY) {
          if (now - s.energyTs > 60_000) set({ energyTs: now })
          return
        }
        const gained = ((now - s.energyTs) / 3_600_000) * ENERGY_REGEN_PER_HOUR
        if (gained >= 1) {
          const whole = Math.floor(gained)
          set({ energy: Math.min(MAX_ENERGY, s.energy + whole), energyTs: s.energyTs + (whole / ENERGY_REGEN_PER_HOUR) * 3_600_000 })
        }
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
        get().bump('eaten')
        return true
      },
      sellItem: (id, n = 1) => {
        const price = sellPrice(id)
        if (!get().removeItem(id, n)) return 0
        set((s) => ({ money: s.money + price * n }))
        get().bump('sold', n)
        return price * n
      },
      equip: (slot, id) => {
        if (id) get().bump('equipped')
        set((s) => {
          if (!s.profile) return {}
          const wear = { ...s.profile.wear }
          if (id) wear[slot] = id
          else delete wear[slot]
          return { profile: { ...s.profile, wear } }
        })
      },

      buyFurniture: (id, price) => {
        if (!get().spend(price)) return false
        get().addFurniture(id)
        get().bump('furnitureBought')
        return true
      },
      addFurniture: (id) => set((s) => ({ storage: { ...s.storage, [id]: (s.storage[id] ?? 0) + 1 } })),
      placeFurniture: (p) => {
        const have = get().storage[p.type] ?? 0
        if (have <= 0) return
        const storage = { ...get().storage, [p.type]: have - 1 }
        set((s) => ({ storage, placed: [...s.placed, p] }))
        get().bump('furniturePlaced')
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
      setGround: (ground) => set({ ground }),
      setTutorial: (tutorial, tutorialSeen) => set({ tutorial, tutorialSeen }),
      setPendingStars: (pendingStars) => set({ pendingStars, starDay: todayKey(new Date(Date.now() - 4 * 3600_000)) }),
      useStored: (id) => {
        const have = get().storage[id] ?? 0
        if (have <= 0) return false
        set((s) => ({ storage: { ...s.storage, [id]: have - 1 } }))
        return true
      },
      setYard: (i, v) =>
        set((s) => {
          const yard = { ...s.yard }
          if (v) yard[i] = v
          else delete yard[i]
          return { yard }
        }),
      setWallpaper: (hex) => set({ wallpaper: hex }),
      setFloor: (hex) => set({ floor: hex }),
      setHomeLevel: (homeLevel) => set({ homeLevel }),
      buyHomeLook: (id) => {
        if (get().homeLooks.includes(id) || !get().spend(homeLookOf(id).cost)) return false
        set((s) => ({ homeLooks: [...s.homeLooks, id], homeLook: id }))
        return true
      },
      setHomeLook: (id) => {
        if (!get().homeLooks.includes(id)) return false
        set({ homeLook: id })
        return true
      },

      talkTo: (npcId) => {
        const today = todayKey()
        if (get().talkedDay[npcId] === today) return false
        set((s) => ({ talkedDay: { ...s.talkedDay, [npcId]: today } }))
        get().addFriendship(npcId, 2)
        get().bump('talked')
        return true
      },
      giftTo: (npcId, itemId, liked) => {
        const today = todayKey()
        if (get().giftDay[npcId] === today) return 'already'
        if (!get().removeItem(itemId)) return 'none'
        set((s) => ({ giftDay: { ...s.giftDay, [npcId]: today } }))
        get().addFriendship(npcId, liked ? 8 : 4)
        get().bump('gifts')
        get().bump(`gift:${npcId}:${itemId}`)
        return 'ok'
      },
      addFriendship: (npcId, n) => set((s) => ({ friendship: { ...s.friendship, [npcId]: (s.friendship[npcId] ?? 0) + n } })),

      finishJob: (jobId, base) => {
        // 打工等級加給、升級與制服
        const before = get().jobs[jobId]?.shifts ?? 0
        const lv = jobLevel(before)
        const earned = Math.round(base * payRate(lv))
        const lv2 = jobLevel(before + 1)
        if (lv2 > lv) {
          setTimeout(() => {
            const uni = UNIFORMS[jobId]
            if (lv2 === UNIFORM_LEVEL && uni) {
              get().addItem(uni)
              useUi.getState().showToast(`🎉 打工升到 Lv${lv2}！收到店裡的制服 ${ITEMS[uni].icon}${ITEMS[uni].name}`)
            } else useUi.getState().showToast(`🎉 打工升到 Lv${lv2}！薪水提高了`)
          }, 600)
        }
        set((s) => {
          const r = s.jobs[jobId] ?? { shifts: 0, best: 0, earned: 0 }
          return {
            money: s.money + earned,
            jobs: { ...s.jobs, [jobId]: { shifts: r.shifts + 1, best: Math.max(r.best, earned), earned: r.earned + earned } },
          }
        })
        get().bump('shifts')
        get().bump(`job:${jobId}`)
      },

      sleep: () => {
        const today = todayKey()
        if (get().sleptDay === today) return false
        set({ sleptDay: today, energy: MAX_ENERGY, energyTs: Date.now() })
        return true
      },

      bump: (stat, n = 1) => set((s) => ({ stats: { ...s.stats, [stat]: (s.stats[stat] ?? 0) + n } })),
      setQuest: (id, st) => set((s) => ({ quests: { ...s.quests, [id]: st } })),
      donate: (id) => {
        if (get().museum.includes(id)) return false
        if (!get().removeItem(id)) return false
        set((s) => ({ museum: [...s.museum, id] }))
        get().bump('donated')
        return true
      },
      addMail: (m) => set((s) => ({ mail: [{ ...m, id: newUid(), read: false }, ...s.mail].slice(0, 40) })),
      readMail: (id) => set((s) => ({ mail: s.mail.map((m) => (m.id === id ? { ...m, read: true } : m)) })),
      takeMailGift: (id) => {
        const m = get().mail.find((q) => q.id === id)
        if (!m?.gift && !m?.recipe) return
        if (m.gift) get().addItem(m.gift)
        set((s) => ({ mail: s.mail.map((q) => (q.id === id ? { ...q, gift: undefined, recipe: undefined } : q)) }))
      },
      setMailDay: (mailDay) => set({ mailDay }),
      setDaily: (daily) => set({ daily }),
      gathered: (id) => {
        const g = get().gather
        return g.day === todayKey() && g.used.includes(id)
      },
      gatherOnce: (id) => {
        const today = todayKey()
        const g = get().gather
        const used = g.day === today ? g.used : []
        if (used.includes(id)) return false
        set({ gather: { day: today, used: [...used, id] } })
        return true
      },
      learnRecipe: (id) => {
        if (get().recipes.includes(id)) return false
        set((s) => ({ recipes: [...s.recipes, id] }))
        return true
      },
      stargaze: () => {
        const { charts, id, fresh } = drawChart(get().skyCharts, todayKey())
        if (charts !== get().skyCharts) {
          set({ skyCharts: charts })
          get().bump('stargaze')
        }
        return { id, fresh }
      },
      markBook: (id) => set((s) => (s.readBooks.includes(id) ? {} : { readBooks: [...s.readBooks, id] })),
      setSettings: (p) => set((s) => ({ settings: { ...s.settings, ...p } })),

      exportSave: () => {
        const payload = JSON.stringify({ v: SAVE_VERSION, data: pickData(get()) })
        const bytes = new TextEncoder().encode(payload)
        let bin = ''
        for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000))
        return btoa(bin)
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
export function migrate(data: Partial<SaveData> & { barista?: JobRecord }, from: number): Partial<SaveData> {
  const out: Partial<SaveData> = { ...initialData(), ...data }
  if (from < 2) {
    if (data.barista) out.jobs = { barista: data.barista }
    if (out.profile && !out.profile.wear) out.profile = { ...out.profile, wear: {} }
    delete (out as { barista?: unknown }).barista
  }
  // 以前只有一座獎盃，第一次拿冠軍就送；現在它是海岸賽道「普通」的獎盃，已經有的就不再送一次
  if (from < 3 && out.stats?.raceWins) out.stats = { ...out.stats, 'prize:seabreeze:normal': 1 }
  // 以前的家都是溫馨小屋：舊玩家繼續住，也能免費換成新的初始房型
  if (from < 4) Object.assign(out, { homeLook: 'cottage', homeLooks: ['shack', 'cottage'] })
  return out
}

/** 請瀏覽器把資料標成「不要自動清除」（iOS 加入主畫面後也較不會被清） */
export function requestPersistentStorage() {
  navigator.storage?.persist?.().catch(() => {})
}
