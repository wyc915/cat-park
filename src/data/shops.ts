export type ShopId = 'store' | 'cafe' | 'supermarket' | 'restaurant' | 'bar' | 'boutique' | 'post' | 'florist' | 'bakery' | 'sweets'

export interface ShopDef {
  title: string
  items: string[]
  buys?: ('fish' | 'bug' | 'dish')[] // 這家店收購什麼
  rotate?: number // 每天只上架幾樣（輪替）
}

export const SHOPS: Record<ShopId, ShopDef> = {
  store: { title: '🏪 喵喵便利商店', items: ['onigiri', 'milk', 'biscuit', 'can', 'pudding', 'rod', 'net', 'letter'], buys: ['fish', 'bug', 'dish'] },
  cafe: { title: '☕ 咖啡廳菜單', items: ['latte', 'pudding', 'cake'] },
  supermarket: { title: '🛒 貓貓超市', items: ['rice', 'egg', 'flour', 'veggie', 'salmon', 'chicken', 'cheese', 'fruit', 'milk', 'seedTulip', 'seedCosmos', 'seedRose', 'seedPansy'] },
  restaurant: { title: '🍽️ 大福食堂', items: ['dishOmeletteR', 'dishGrillFish', 'dishCurry'] },
  bar: { title: '🍸 月光酒吧', items: ['catnipSoda', 'milkCocktail'] },
  boutique: { title: '👗 妮妮服飾', rotate: 6, items: ['hatStraw', 'hatBeanie', 'hatBow', 'hatBeret', 'hatSanta', 'hatCrown', 'neckBell', 'neckBandana', 'neckBowtie', 'faceGlasses', 'faceSunglasses'] },
  post: { title: '📮 郵局', items: ['letter'] },
  florist: { title: '💐 小葵花店', items: ['bouquetMini', 'bouquetSun', 'bouquetRose', 'seedTulip', 'seedCosmos', 'seedRose', 'seedPansy'], },
  sweets: { title: '🍦 薄荷冰淇淋', items: ['icePark', 'iceBerry', 'iceShaved', 'iceSoda', 'iceParfait', 'iceMacaron', 'iceCocoa', 'iceFishCake'] },
  bakery: { title: '🥐 麥麥麵包坊', items: ['breadCroissant', 'breadToast', 'breadPaw', 'breadBaguette', 'breadMelon'] },
}

import { dailyPick, dailySale, inSeason } from '../systems/daily'
/** 今天實際上架的商品（含季節限定與每日輪替） */
export function shopToday(id: ShopId) {
  const s = SHOPS[id]
  const pool = s.items.filter(inSeason)
  const items = s.rotate ? dailyPick(pool, s.rotate, `shop-${id}`) : pool
  const sale = id === 'post' ? null : dailySale(id, items.filter((x) => !['rod', 'net', 'letter'].includes(x)))
  return { items, sale }
}
