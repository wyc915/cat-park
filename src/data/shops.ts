export type ShopId = 'store' | 'cafe' | 'supermarket' | 'restaurant' | 'bar' | 'boutique' | 'post' | 'florist' | 'bakery' | 'sweets' | 'photo' | 'clinic' | 'observatory' | 'greenhouse' | 'bath' | 'tackle' | 'snack'

export interface ShopDef {
  title: string
  items: string[] // 每天都有
  weekly: string[] // 一週輪替：每個星期幾賣的不一樣
  perDay: number // 輪替商品每天上架幾樣
  buys?: ('fish' | 'bug' | 'dish')[] // 這家店收購什麼
  allSeason?: boolean // 不受季節限定（溫室）
}

/** 花的種子只在花店賣，蔬菜種子只在溫室賣 */
export const FLOWER_SEEDS = ['seedTulip', 'seedCosmos', 'seedRose', 'seedPansy']
export const VEGGIE_SEEDS = ['seedCabbage', 'seedTomato', 'seedCorn', 'seedPotato']

// 委託會要求的東西（飯糰、牛奶、餅乾、布丁、拿鐵、水果、雞蛋）與工具、種子都放在「每天都有」
export const SHOPS: Record<ShopId, ShopDef> = {
  store: {
    title: '🏪 喵喵便利商店', buys: ['fish', 'bug', 'dish'],
    items: ['onigiri', 'milk', 'biscuit', 'can', 'pudding', 'rod', 'net', 'letter'],
    perDay: 4, weekly: ['onigiriSalmon', 'sandwich', 'hotdog', 'oden', 'cupNoodle', 'bento', 'chips', 'popcorn', 'lollipop', 'chocoBar', 'cola'],
  },
  cafe: {
    title: '☕ 貓咪咖啡廳', items: ['latte', 'pudding', 'cake'],
    perDay: 3, weekly: ['americano', 'hotCocoa', 'matchaLatte', 'lemonTea', 'tiramisu', 'cheesecake', 'waffle', 'muffin'],
  },
  supermarket: {
    title: '🛒 貓貓超市', items: ['rice', 'egg', 'flour', 'veggie', 'fruit', 'milk'],
    perDay: 5, weekly: ['salmon', 'chicken', 'cheese', 'prawn', 'potato', 'tomato', 'corn', 'mushroom', 'tofu', 'honey', 'chocolate'],
  },
  restaurant: {
    title: '🍽️ 大福食堂', items: ['dishOmeletteR', 'dishGrillFish', 'dishCurry'],
    perDay: 3, weekly: ['ramen', 'sushi', 'tempura', 'hamburg', 'pasta', 'pizza', 'gyoza', 'stew'],
  },
  bar: {
    title: '🍸 月光酒吧', items: ['catnipSoda', 'milkCocktail'],
    perDay: 3, weekly: ['catnipTea', 'berryFizz', 'starryDrink', 'midnightPurr', 'honeyGinger', 'mixedNuts', 'cheesePlate', 'friedSquid'],
  },
  boutique: {
    title: '👗 妮妮服飾', items: [],
    perDay: 6, weekly: ['hatStraw', 'hatBeanie', 'hatBow', 'hatBeret', 'hatSanta', 'hatCrown', 'neckBell', 'neckBandana', 'neckBowtie', 'faceGlasses', 'faceSunglasses', 'hatFlowerCrown', 'hatStrawberry', 'neckScarf', 'neckPearl', 'neckRibbon'],
  },
  post: {
    title: '📮 郵局', items: ['letter'],
    perDay: 2, weekly: ['giftMochi', 'giftPineapple', 'giftTea', 'giftCookie', 'giftCandy', 'giftJam', 'giftCake'],
  },
  florist: {
    title: '💐 小葵花店', items: ['bouquetMini', ...FLOWER_SEEDS],
    perDay: 3, weekly: ['bouquetSun', 'bouquetRose', 'bouquetTulip', 'bouquetLily', 'bouquetBlue', 'bouquetSakura', 'bouquetTropic', 'bouquetWhite', 'bouquetHerb'],
  },
  photo: {
    title: '📷 閃閃照相館', items: ['neckCamera', 'faceHeart', 'hatCap'],
    perDay: 2, weekly: ['hatBunny', 'hatTop', 'hatParty', 'faceStar', 'faceMonocle', 'neckTie', 'neckRibbon'],
  },
  clinic: {
    title: '🩺 白白貓咪診所', items: ['vitamin', 'herbTea'],
    perDay: 2, weekly: ['honeyLemon', 'gingerSoup', 'catGrass', 'chickenSoup', 'yogurt', 'faceMask', 'hatNurse'],
  },
  observatory: {
    title: '🔭 星空天文台', items: ['starCandy'],
    perDay: 3, weekly: ['hatStar', 'neckMoon', 'hatWizard', 'moonCake', 'cometPop', 'planetJelly', 'galaxySoda', 'astroFood'],
  },
  greenhouse: {
    title: '🌱 玻璃溫室', allSeason: true, items: [...VEGGIE_SEEDS, 'herbTea'],
    perDay: 2, weekly: ['fruitBerry', 'fruitMelon', 'fruitMango', 'fruitGrape', 'fruitPine', 'mintTea', 'hatSprout'],
  },
  bath: {
    title: '♨️ 暖暖澡堂', items: ['bathMilk', 'fruitMilk', 'hatTowel'],
    perDay: 2, weekly: ['onsenEgg', 'onsenManju', 'berryMilk', 'barleyTea', 'ramune', 'hatDuck', 'iceMochi'],
  },
  tackle: {
    title: '🎣 阿漁釣具昆蟲屋', items: ['rod', 'net', 'hatFisher'], buys: ['fish', 'bug'],
    perDay: 2, weekly: ['driedSquid', 'fishCracker', 'seaweed', 'fishSausage', 'hatFrog', 'neckWhistle', 'faceGoggles'],
  },
  sweets: {
    title: '🍦 薄荷冰淇淋', items: ['icePark'],
    perDay: 4, weekly: ['iceBerry', 'iceShaved', 'iceSoda', 'iceParfait', 'iceMacaron', 'iceCocoa', 'iceFishCake', 'iceDango', 'iceMatcha', 'iceMochi', 'iceCake', 'iceJelly', 'iceCrepe', 'iceRedBean'],
  },
  snack: {
    title: '🎡 樂園點心車', items: ['cottonCandy', 'popcorn', 'cola'],
    perDay: 1, weekly: ['lollipop', 'chocoBar', 'chips'],
  },
  bakery: {
    title: '🥐 麥麥麵包坊', items: ['breadCroissant', 'breadToast'],
    perDay: 4, weekly: ['breadPaw', 'breadBaguette', 'breadMelon', 'breadRaisin', 'breadCurry', 'breadDonut', 'breadPretzel', 'breadPie', 'breadCupcake', 'breadSandwich'],
  },
}

import { dailySale, inSeason, weeklyPick } from '../systems/daily'
const onShelf = (s: ShopDef, list: string[]) => (s.allSeason ? list : list.filter(inSeason))

/** 星期幾輪到哪些商品（0 = 星期日） */
export function shopWeekday(id: ShopId, weekday: number) {
  const s = SHOPS[id]
  return weeklyPick(onShelf(s, s.weekly), s.perDay, `shop-${id}`, weekday)
}
/** 今天實際上架的商品：today 是今天才有的，items 是全部 */
export function shopToday(id: ShopId) {
  const today = shopWeekday(id, new Date().getDay())
  const items = [...today, ...onShelf(SHOPS[id], SHOPS[id].items)]
  const sale = dailySale(id, items.filter((x) => x !== 'letter' && (!['rod', 'net'].includes(x) || id === 'tackle')))
  return { items, today, sale }
}
