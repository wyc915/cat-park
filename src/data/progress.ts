import type { SaveData, DailyTask } from '../store/game'
import { NPCS } from './npcs'
import { MAIL_RECIPES } from './crafting'
import { ITEMS } from './items'
import { JOB_NAME } from './jobs'

// ---------------- 新手任務 ----------------
export interface Quest {
  id: string
  title: string
  hint: string
  check: (s: SaveData) => boolean
  reward: { money?: number; item?: string; furniture?: string }
}
const st = (s: SaveData, k: string) => s.stats[k] ?? 0

export const QUESTS: Quest[] = [
  { id: 'talk', title: '跟鄰居打招呼', hint: '找任何一位居民說話', check: (s) => st(s, 'talked') >= 1, reward: { money: 100 } },
  { id: 'eat', title: '吃點東西', hint: '打開 🎒 背包，吃掉飯糰', check: (s) => st(s, 'eaten') >= 1, reward: { item: 'milk' } },
  { id: 'job', title: '第一次打工', hint: '去咖啡廳跟可可說話，選「打工」', check: (s) => st(s, 'shifts') >= 1, reward: { money: 150 } },
  { id: 'place', title: '佈置房間', hint: '回家按 🛠️，擺一件家具', check: (s) => st(s, 'furniturePlaced') >= 1, reward: { furniture: 'plant' } },
  { id: 'gift', title: '送禮物', hint: '對居民選「🎁 送禮」', check: (s) => st(s, 'gifts') >= 1, reward: { money: 120 } },
  { id: 'fish', title: '釣到一條魚', hint: '在便利商店買釣竿，到運河邊或海邊釣魚', check: (s) => st(s, 'fished') >= 1, reward: { item: 'can' } },
  { id: 'bug', title: '抓到一隻蟲', hint: '買捕蟲網，在公園靠近蝴蝶', check: (s) => st(s, 'bugs') >= 1, reward: { money: 150 } },
  { id: 'sell', title: '賣東西賺錢', hint: '在便利商店跟阿肥選「賣東西」', check: (s) => st(s, 'sold') >= 1, reward: { money: 80 } },
  { id: 'wear', title: '打扮一下', hint: '在服飾店買配件，從背包穿上', check: (s) => st(s, 'equipped') >= 1, reward: { item: 'neckBell' } },
  { id: 'cook', title: '自己做料理', hint: '買「小廚房」家具和超市食材，在家做菜', check: (s) => st(s, 'cooked') >= 1, reward: { money: 300 } },
  { id: 'donate', title: '捐贈博物館', hint: '把魚或蟲捐給博物館的博士', check: (s) => st(s, 'donated') >= 1, reward: { money: 200 } },
  { id: 'friends', title: '交到好朋友', hint: '和任一位居民好感度達到 ♥♥', check: (s) => Object.values(s.friendship).some((f) => f >= 20), reward: { furniture: 'luckycat' } },
]

// ---------------- 家庭料理 ----------------
export interface CookRecipe {
  id: string // 產出的 dish id
  needs: Record<string, number>
  book?: string // 需要先讀過的書
}
export const COOK_RECIPES: CookRecipe[] = [
  { id: 'dishOmurice', needs: { rice: 1, egg: 1 } },
  { id: 'dishCheeseToast', needs: { flour: 1, cheese: 1 } },
  { id: 'dishFishStew', needs: { fishSmall: 1, veggie: 1 } },
  { id: 'dishCornSoup', needs: { corn: 1, milk: 1 } },
  { id: 'dishMushroomRice', needs: { rice: 1, mushroom: 1 } },
  { id: 'dishTofuSoup', needs: { tofu: 1, veggie: 1 } },
  { id: 'dishTempura', needs: { prawn: 1, flour: 1, egg: 1 } },
  { id: 'dishGratin', needs: { potato: 2, cheese: 1, milk: 1 } },
  { id: 'dishTomatoPasta', needs: { tomato: 2, flour: 1, chicken: 1 } },
  { id: 'dishHoneyToast', needs: { honey: 1, flour: 1, milk: 1 } },
  { id: 'dishChocoCake', needs: { chocolate: 1, flour: 1, egg: 1 } },
  { id: 'dishFruitPie', needs: { apple: 2, flour: 1 } },
  { id: 'dishSalad', needs: { chicken: 1, veggie: 1 }, book: 'bookHealthy' },
  { id: 'dishPancake', needs: { flour: 1, egg: 1, fruit: 1 }, book: 'bookSweets' },
  { id: 'dishSalmonRice', needs: { rice: 1, salmon: 1 }, book: 'bookJapanese' },
]

// ---------------- 圖書館 ----------------
export interface Book {
  id: string
  title: string
  icon: string
  text: string
  unlocks?: string
  recipe?: string // 讀了學會的手作配方
}
export const BOOKS: Book[] = [
  { id: 'bookHealthy', title: '健康貓的一週菜單', icon: '📗', text: '「雞肉加上新鮮蔬菜，就是最營養的一餐。」\n\n學會了：雞肉沙拉', unlocks: 'dishSalad' },
  { id: 'bookSweets', title: '甜點的魔法', icon: '📕', text: '「麵粉、雞蛋、水果——攪一攪，煎一煎，鬆餅就會笑。」\n\n學會了：莓果鬆餅', unlocks: 'dishPancake' },
  { id: 'bookJapanese', title: '深夜食堂的秘密', icon: '📘', text: '「熱騰騰的白飯放上鮭魚，倒入熱茶……深夜最需要的味道。」\n\n學會了：鮭魚茶泡飯', unlocks: 'dishSalmonRice' },
  { id: 'bookHistory', title: '貓咪小鎮的歷史', icon: '📙', text: '很久很久以前，一隻迷路的三花貓在噴水池旁睡著了。醒來時，身邊多了好多貓……這就是小鎮的開始。' },
  { id: 'bookStars', title: '星座與貓', icon: '📓', text: '冬天的夜空，可以看到「大貓座」。據說對著它許願，隔天會釣到錦鯉。' },
  { id: 'bookStone', title: '石頭與光', icon: '📔', text: '「把石頭疊起來，中間留一個小窗，放進一盞燈——夜晚的路就不怕黑了。」\n\n學會了手作配方：石燈籠', recipe: 'stoneLantern' },
  { id: 'bookWinter', title: '冬天的小手作', icon: '📕', text: '「冬天的樹下有好多松果。把它們一顆一顆黏起來，就是一棵不會掉葉子的小樹。」\n\n學會了手作配方：松果小樹', recipe: 'pineTree' },
  { id: 'bookBugs', title: '昆蟲圖鑑', icon: '📒', text: '螢火蟲只在晚上出現，紋白蝶喜歡白天的花叢，月蛾則在黃昏後才會飛出來。' },
]

// ---------------- 每日委託 ----------------
function rand<T>(arr: T[], r: () => number) {
  return arr[Math.floor(r() * arr.length)]
}
function seeded(seed: string) {
  let h = 2166136261
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619)
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507)
    h = Math.imul(h ^ (h >>> 13), 3266489909)
    return ((h ^= h >>> 16) >>> 0) / 4294967296
  }
}

export function makeDailyTasks(day: string, s: SaveData): DailyTask[] {
  const r = seeded(day)
  const npcIds = Object.keys(NPCS)
  const deliverItem = rand(['onigiri', 'milk', 'biscuit', 'pudding', 'latte', 'fruit', 'egg'], r)
  const npc = rand(npcIds, r)
  const job = rand(['barista', 'cashier', 'chef', 'bartender', 'baker', 'florist', 'scooper', 'photographer', 'bathkeeper', 'stargazer'], r)
  const talkN = 3 + Math.floor(r() * 3)
  return [
    { id: 'd1', kind: 'deliver', text: `${NPCS[npc].name}想要一個${ITEMS[deliverItem].name}`, target: deliverItem, npc, need: 1, base: 0, reward: 150, done: false },
    { id: 'd2', kind: 'fish', text: '釣 2 條魚', stat: 'fished', need: 2, base: s.stats.fished ?? 0, reward: 120, done: false },
    { id: 'd3', kind: 'bug', text: '抓 2 隻蟲', stat: 'bugs', need: 2, base: s.stats.bugs ?? 0, reward: 120, done: false },
    { id: 'd4', kind: 'job', text: `打工當一次${JOB_NAME[job]}`, stat: `job:${job}`, need: 1, base: s.stats[`job:${job}`] ?? 0, reward: 100, done: false },
    { id: 'd5', kind: 'talk', text: `和 ${talkN} 位居民聊天`, stat: 'talked', need: talkN, base: s.stats.talked ?? 0, reward: 80, done: false },
  ]
}

// ---------------- 每日信件 ----------------
const MAIL_LINES: Record<string, string[]> = {
  gentle: ['最近好嗎？天氣變冷了，記得多喝溫牛奶喔。', '謝謝你常來店裡，看到你就覺得很安心。'],
  lazy: ['……寫信好累。總之，你好。', '我昨天睡了十四個小時。你呢？'],
  peppy: ['今天也要元氣滿滿喔！！', '我發現公園有一棵超好爬的樹！下次帶你去！'],
  cool: ['……沒什麼事。只是想寫。', '月亮很圓的晚上，來酒吧坐坐。'],
  smart: ['我讀到一本有趣的書，推薦給你：《星座與貓》。', '觀察是學習的開始。今天你觀察到了什麼？'],
}

export function makeDailyMail(s: SaveData) {
  // 好感度最高的兩位居民會寫信，偶爾附禮物
  const ranked = Object.entries(s.friendship).sort((a, b) => b[1] - a[1]).slice(0, 2)
  return ranked
    .filter(([, f]) => f >= 6)
    .map(([id, f]) => {
      const npc = NPCS[id]
      const lines = MAIL_LINES[npc.personality]
      const gift = f >= 20 ? npc.likes[Math.floor(Math.random() * npc.likes.length)] : undefined
      const known = s.recipes ?? []
      const rcp = f >= 12 && Math.random() < 0.35 ? MAIL_RECIPES.find((r) => !known.includes(r)) : undefined
      if (rcp) return { from: id, title: `來自${npc.name}的信`, text: `${lines[Math.floor(Math.random() * lines.length)]}\n\n對了，我抄了一份手作配方給你，試試看吧！`, recipe: rcp }
      return { from: id, title: `來自${npc.name}的信`, text: lines[Math.floor(Math.random() * lines.length)], gift: gift && ITEMS[gift] ? gift : undefined }
    })
}
