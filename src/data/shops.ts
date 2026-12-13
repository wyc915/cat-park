export type ShopId = 'store' | 'cafe' | 'supermarket' | 'restaurant' | 'bar' | 'boutique' | 'post'

export interface ShopDef {
  title: string
  items: string[]
  buys?: ('fish' | 'bug' | 'dish')[] // 這家店收購什麼
}

export const SHOPS: Record<ShopId, ShopDef> = {
  store: { title: '🏪 喵喵便利商店', items: ['onigiri', 'milk', 'biscuit', 'can', 'pudding', 'rod', 'net', 'letter'], buys: ['fish', 'bug', 'dish'] },
  cafe: { title: '☕ 咖啡廳菜單', items: ['latte', 'pudding', 'cake'] },
  supermarket: { title: '🛒 貓貓超市', items: ['rice', 'egg', 'flour', 'veggie', 'salmon', 'chicken', 'cheese', 'fruit', 'milk'] },
  restaurant: { title: '🍽️ 大福食堂', items: ['dishOmeletteR', 'dishGrillFish', 'dishCurry'] },
  bar: { title: '🍸 月光酒吧', items: ['catnipSoda', 'milkCocktail'] },
  boutique: { title: '👗 妮妮服飾', items: ['hatStraw', 'hatBeanie', 'hatBow', 'hatBeret', 'hatSanta', 'hatCrown', 'neckBell', 'neckBandana', 'neckBowtie', 'faceGlasses', 'faceSunglasses'] },
  post: { title: '📮 郵局', items: ['letter'] },
}
