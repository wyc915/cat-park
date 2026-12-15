import { todayKey } from './time'
import { seasonOf } from './weather'

/** 以字串為種子的 0~1 亂數（同一天、同一個 key 結果固定） */
export function seedRand(key: string) {
  let h = 2166136261
  for (let i = 0; i < key.length; i++) h = Math.imul(h ^ key.charCodeAt(i), 16777619)
  h = Math.imul(h ^ (h >>> 15), 2246822507)
  h = Math.imul(h ^ (h >>> 13), 3266489909)
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296
}

/** 今天從清單挑 n 個（每天輪替） */
export function dailyPick<T>(list: T[], n: number, key: string, day = todayKey()): T[] {
  return [...list]
    .map((x, i) => ({ x, r: seedRand(`${day}-${key}-${i}`) }))
    .sort((a, b) => a.r - b.r)
    .slice(0, n)
    .map((o) => o.x)
}

// ---------------- 一週輪替 ----------------
export const WEEKDAYS = ['日', '一', '二', '三', '四', '五', '六']

/**
 * 一週輪替：清單先以 key 固定洗牌，再排成七天，每天 n 樣。
 * 每個星期幾賣的東西固定（星期三想買的，下個星期三還會有），七天合起來一定涵蓋整張清單。
 */
export function weeklyPick<T>(list: T[], n: number, key: string, weekday = new Date().getDay()): T[] {
  const deck = dailyPick(list, list.length, key, 'week')
  const P = deck.length
  if (n >= P) return deck
  const days = (step: number) => Array.from({ length: 7 }, (_, d) => Array.from({ length: n }, (_, k) => (d * step + k) % P))
  // 找一個間隔：七天的組合都不同、整張清單都輪得到，而且隔天重複的最少
  let best = days(1)
  let bestScore = -1
  for (let step = 1; step < P; step++) {
    const w = days(step)
    const starts = new Set(w.map((d) => d[0])).size
    const cover = new Set(w.flat()).size
    const repeat = w.reduce((a, d, i) => a + d.filter((x) => w[(i + 1) % 7].includes(x)).length, 0)
    const score = starts * 1000 + cover * 100 - repeat
    if (score > bestScore) [best, bestScore] = [w, score]
  }
  return best[weekday].map((i) => deck[i])
}

/** 季節限定商品：不在季節內就不上架 */
const SEASONAL: Record<string, ReturnType<typeof seasonOf>[]> = {
  hatSanta: ['winter'],
  hatBeanie: ['autumn', 'winter'],
  hatStraw: ['spring', 'summer'],
  faceSunglasses: ['spring', 'summer', 'autumn'],
  seedTulip: ['spring', 'autumn', 'winter'],
  seedCosmos: ['summer', 'autumn'],
  seedRose: ['spring', 'summer', 'autumn'],
  iceShaved: ['summer'],
  iceSoda: ['spring', 'summer'],
  iceBerry: ['spring', 'summer', 'autumn'],
  iceCocoa: ['autumn', 'winter'],
  iceFishCake: ['autumn', 'winter'],
  iceRedBean: ['autumn', 'winter'],
  iceMatcha: ['spring', 'summer', 'autumn'],
  neckScarf: ['autumn', 'winter'],
  bouquetSakura: ['winter', 'spring'],
}
export const inSeason = (id: string) => !SEASONAL[id] || SEASONAL[id].includes(seasonOf())

/** 今日特價（打 7 折）的商品 */
export function dailySale(shop: string, items: string[]) {
  if (!items.length) return null
  return items[Math.floor(seedRand(`${todayKey()}-sale-${shop}`) * items.length)]
}
export const SALE_RATE = 0.7
