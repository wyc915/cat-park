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
}
export const inSeason = (id: string) => !SEASONAL[id] || SEASONAL[id].includes(seasonOf())

/** 今日特價（打 7 折）的商品 */
export function dailySale(shop: string, items: string[]) {
  if (!items.length) return null
  return items[Math.floor(seedRand(`${todayKey()}-sale-${shop}`) * items.length)]
}
export const SALE_RATE = 0.7
