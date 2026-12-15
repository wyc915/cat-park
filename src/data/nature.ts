import { periodOf, type Period } from '../systems/time'
import { isWet, type Weather } from '../systems/weather'

export interface NatureEntry {
  id: string
  w: number // 權重
  periods?: Period[]
  months?: number[] // 出沒月份（沒寫 = 全年）
  wet?: 'only' | 'no' // 只在雨雪天 / 雨雪天不出現
  size?: number // 魚影大小 1~5
}

/** 月份區間（可跨年），例如 span(9, 5) = 9~12、1~5 月 */
const span = (a: number, b: number) => {
  const r: number[] = []
  for (let m = a; ; m = (m % 12) + 1) {
    r.push(m)
    if (m === b) break
  }
  return r
}

export const FISH: NatureEntry[] = [
  { id: 'fishSmall', w: 40, size: 1 },
  { id: 'fishCrucian', w: 28, size: 2 },
  { id: 'fishCarp', w: 18, size: 4 },
  { id: 'fishBass', w: 12, size: 4 },
  { id: 'fishTrout', w: 12, size: 3, months: span(9, 5) },
  { id: 'fishKoi', w: 3, size: 4 },
  { id: 'fishGoldfish', w: 3, size: 1 },
  { id: 'fishGlow', w: 10, size: 2, periods: ['night'] },
  { id: 'fishSunrise', w: 12, size: 2, periods: ['dawn'] },
  { id: 'fishTadpole', w: 22, size: 1, months: span(3, 7) },
  { id: 'fishFrog', w: 14, size: 2, months: span(5, 8) },
  { id: 'fishLoach', w: 14, size: 2, months: span(3, 6) },
  { id: 'fishCatfish', w: 9, size: 5, months: span(5, 10), periods: ['dusk', 'night'] },
  { id: 'fishShrimp', w: 14, size: 1, months: span(6, 9), periods: ['dusk', 'night'] },
  { id: 'fishCrab', w: 10, size: 2, months: span(9, 11) },
  { id: 'fishSweetfish', w: 8, size: 3, months: span(7, 9), periods: ['dawn', 'day'] },
  { id: 'fishSnakehead', w: 5, size: 5, months: span(6, 8), periods: ['day'] },
  { id: 'fishSakura', w: 4, size: 3, months: [3, 4] },
  { id: 'fishIce', w: 12, size: 2, months: [12, 1, 2] },
  { id: 'fishTurtle', w: 6, size: 4, months: span(4, 10), wet: 'only' },
  { id: 'fishRainbow', w: 4, size: 3, wet: 'only' },
  { id: 'boot', w: 6, size: 3 },
]

/** 海裡的魚（和運河完全不同） */
export const SEA_FISH: NatureEntry[] = [
  { id: 'seaSardine', w: 34, size: 1 },
  { id: 'seaHorseMackerel', w: 28, size: 2 },
  { id: 'seaJelly', w: 16, size: 2, months: span(7, 9) },
  { id: 'seaSaury', w: 22, size: 2, months: span(9, 11) },
  { id: 'seaSquid', w: 14, size: 3, periods: ['dusk', 'night'] },
  { id: 'seaClown', w: 12, size: 1, months: span(4, 10), periods: ['dawn', 'day'] },
  { id: 'seaBalloon', w: 12, size: 3, months: span(3, 11) },
  { id: 'seaFlounder', w: 12, size: 4, months: span(10, 4) },
  { id: 'seaOctopus', w: 9, size: 3 },
  { id: 'seaSeaBream', w: 8, size: 4 },
  { id: 'seaSeahorse', w: 6, size: 1, months: span(4, 11) },
  { id: 'seaLantern', w: 7, size: 2, periods: ['night'] },
  { id: 'seaYellowtail', w: 8, size: 5, months: [12, 1, 2] },
  { id: 'seaRay', w: 5, size: 5, months: span(5, 10) },
  { id: 'seaOarfish', w: 5, size: 5, wet: 'only' },
  { id: 'seaTuna', w: 2, size: 5, months: span(11, 4) },
  { id: 'seaSunfish', w: 2, size: 5, months: span(6, 9), periods: ['day'] },
]

export const BUGS: NatureEntry[] = [
  { id: 'bugWhite', w: 40, periods: ['dawn', 'day'], months: span(3, 10), wet: 'no' },
  { id: 'bugSwallow', w: 10, periods: ['day', 'dusk'], months: span(4, 9), wet: 'no' },
  { id: 'bugBee', w: 20, periods: ['day'], months: span(3, 7), wet: 'no' },
  { id: 'bugLadybug', w: 25, periods: ['dawn', 'day', 'dusk'], months: [3, 4, 5, 6, 10, 11] },
  { id: 'bugFirefly', w: 40, periods: ['night'], months: span(5, 8), wet: 'no' },
  { id: 'bugMoth', w: 15, periods: ['night', 'dusk'], months: span(4, 10) },
  { id: 'bugDamselfly', w: 18, periods: ['dawn', 'day'], months: span(5, 8), wet: 'no' },
  { id: 'bugCicada', w: 30, periods: ['day', 'dusk'], months: span(7, 9) },
  { id: 'bugDragonfly', w: 28, periods: ['day', 'dusk'], months: span(9, 11), wet: 'no' },
  { id: 'bugGrasshopper', w: 22, periods: ['day'], months: span(7, 10) },
  { id: 'bugMantis', w: 12, periods: ['day'], months: span(8, 10) },
  { id: 'bugCricket', w: 30, periods: ['dusk', 'night'], months: span(8, 11) },
  { id: 'bugBeetle', w: 10, periods: ['night'], months: span(6, 8) },
  { id: 'bugStag', w: 6, periods: ['night'], months: span(6, 8) },
  { id: 'bugJewel', w: 3, periods: ['day'], months: span(6, 9), wet: 'no' },
  { id: 'bugAnt', w: 20, periods: ['dawn', 'day', 'dusk'] },
  { id: 'bugPillbug', w: 18 },
  { id: 'bugSnail', w: 40, wet: 'only' },
  { id: 'bugSnowfly', w: 20, periods: ['day', 'dawn'], months: [11, 12, 1, 2], wet: 'no' },
  { id: 'bugWinterMoth', w: 22, periods: ['dusk', 'night'], months: [12, 1, 2] },
]

export interface When {
  hour: number
  month: number // 1~12
  weather: Weather
}

export function available(e: NatureEntry, w: When) {
  const p = periodOf(w.hour)
  if (e.periods && !e.periods.includes(p)) return false
  if (e.months && !e.months.includes(w.month)) return false
  if (e.wet === 'only' && !isWet(w.weather)) return false
  if (e.wet === 'no' && isWet(w.weather)) return false
  return true
}

function roll(list: NatureEntry[], w: When) {
  let pool = list.filter((e) => available(e, w))
  if (!pool.length) pool = list.filter((e) => !e.months && !e.wet)
  const total = pool.reduce((a, e) => a + e.w, 0)
  let r = Math.random() * total
  for (const e of pool) {
    r -= e.w
    if (r <= 0) return e.id
  }
  return pool[0].id
}

export const rollFish = (w: When) => roll(FISH, w)
export const rollSeaFish = (w: When) => roll(SEA_FISH, w)
export const rollBug = (w: When) => roll(BUGS, w)
export const fishSize = (id: string) => entryOf(id)?.size ?? 2

/** 可在博物館收藏的清單 */
export const RIVER_FISH_IDS = FISH.filter((f) => f.id !== 'boot').map((f) => f.id)
export const SEA_FISH_IDS = SEA_FISH.map((f) => f.id)
/** 海水魚一定要接在後面：大賽成績存的是這個清單的索引 */
export const COLLECTIBLE_FISH = [...RIVER_FISH_IDS, ...SEA_FISH_IDS]
export const COLLECTIBLE_BUGS = BUGS.map((b) => b.id)

const PERIOD_NAME: Record<Period, string> = { dawn: '清晨', day: '白天', dusk: '傍晚', night: '晚上' }
const entryOf = (id: string) => FISH.find((f) => f.id === id) ?? SEA_FISH.find((f) => f.id === id) ?? BUGS.find((b) => b.id === id)

/** 圖鑑用的出沒說明，例如「3–7 月・白天」 */
export function whenText(id: string) {
  const e = entryOf(id)
  if (!e) return ''
  const parts: string[] = []
  const m = e.months
  if (!m) parts.push('全年')
  else {
    const contiguous = m.every((x, i) => i === 0 || x === (m[i - 1] % 12) + 1)
    parts.push(contiguous && m.length > 1 ? `${m[0]}–${m[m.length - 1]} 月` : `${m.join('、')} 月`)
  }
  parts.push(e.periods ? e.periods.map((p) => PERIOD_NAME[p]).join('、') : '整天')
  if (e.wet === 'only') parts.push('雨雪天')
  if (e.wet === 'no') parts.push('不下雨時')
  return parts.join('・')
}

/** 目前時間、天氣能不能遇到 */
export const availableNow = (id: string, w: When) => {
  const e = entryOf(id)
  return e ? available(e, w) : false
}

export const nowWhen = (hour: number, weather: Weather): When => ({ hour, month: new Date().getMonth() + 1, weather })

/** 蟲的外觀（顏色、大小） */
export const BUG_COLOR: Record<string, string> = {
  bugWhite: '#fbfbf2', bugSwallow: '#f2c33a', bugBee: '#f2b84b', bugLadybug: '#d6383f', bugFirefly: '#ffe98a', bugMoth: '#bfe3b0',
  bugDamselfly: '#7fc8e8', bugDragonfly: '#e8603c', bugCicada: '#8a7a5a', bugGrasshopper: '#8cc05a', bugMantis: '#7ab84a', bugCricket: '#5a4630',
  bugBeetle: '#5a3a24', bugStag: '#3a2a20', bugJewel: '#3fc0a0', bugAnt: '#2e2a2b', bugPillbug: '#6f7178', bugSnail: '#d9a86a', bugSnowfly: '#ffffff', bugWinterMoth: '#d8d2c0',
}
export const BUG_SIZE: Record<string, number> = { bugSwallow: 1.4, bugMoth: 1.4, bugLadybug: 0.6, bugFirefly: 0.6, bugAnt: 0.5, bugPillbug: 0.7, bugBeetle: 1.2, bugStag: 1.2, bugSnowfly: 0.6, bugDamselfly: 0.8 }

/** 魚的顏色（博物館水族箱用） */
export const FISH_COLOR: Record<string, string> = {
  fishSmall: '#b8c4cc', fishCrucian: '#a89a6a', fishCarp: '#8a7a50', fishBass: '#5f7a4a', fishTrout: '#a8b8a0', fishKoi: '#f07a3a',
  fishGoldfish: '#f2662e', fishGlow: '#9af0e0', fishSunrise: '#f6b04a', fishTadpole: '#3a3a3a', fishFrog: '#6aa848', fishLoach: '#9a8460',
  fishCatfish: '#5a5248', fishShrimp: '#f0a08a', fishCrab: '#d0583a', fishSweetfish: '#c8d0b8', fishSnakehead: '#4a4a3a', fishSakura: '#f2b0c0',
  fishIce: '#e0f2fa', fishTurtle: '#5f8a4a', fishRainbow: '#c08af0',
  seaSardine: '#9fb6c8', seaHorseMackerel: '#8fa8a0', seaJelly: '#d8c8f0', seaSaury: '#6f8fb4', seaSquid: '#f0d0c4', seaClown: '#f28a3a', seaBalloon: '#e8cf7a', seaFlounder: '#b89a72', seaOctopus: '#d8705a', seaSeaBream: '#f08a80', seaSeahorse: '#f2c84a', seaLantern: '#5a5a8a', seaYellowtail: '#5f8fb0', seaRay: '#8a8494', seaOarfish: '#d8e0e8', seaTuna: '#2f4a6a', seaSunfish: '#a8b4c0',
}
