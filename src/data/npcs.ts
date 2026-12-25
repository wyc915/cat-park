import type { CatLook } from './cat'
import type { Period } from '../systems/time'
import type { WearSlot } from './items'
import type { ShopId } from './shops'
import type { Pose } from '../cat/CatModel'

export type Personality = 'gentle' | 'lazy' | 'peppy' | 'cool' | 'smart'
export type SceneKey =
  | 'world' | 'cafe' | 'store' | 'home' | 'furniture' | 'boutique' | 'restaurant' | 'bar' | 'supermarket'
  | 'post' | 'library' | 'salon' | 'townhall' | 'museum' | 'visit' | 'florist' | 'bakery' | 'sweets'
  | 'photo' | 'clinic' | 'observatory' | 'greenhouse' | 'bath' | 'tackle' | 'raceway' | 'circuit'

export interface ScheduleEntry {
  from: number
  to: number // 可跨午夜（例如 19 → 3）
  scene: SceneKey
  x: number
  z: number
  y?: number
  yaw?: number
  pose?: Pose
  waypoints?: [number, number][]
  /** true：照順序繞路點（晨跑、送信）；否則在路點與附近景點之間自由走動、逗留 */
  loop?: boolean
  /** 在戶外附近自由閒晃（沒有路點時用） */
  roam?: boolean
  note?: string // 對話時提到自己在做什麼
}

export type NpcAction =
  | { kind: 'shop'; shop: ShopId; label: string }
  | { kind: 'job'; job: string; label: string }
  | { kind: 'sell'; label: string }
  | { kind: 'furniture'; label: string }
  | { kind: 'recipe'; label: string }
  | { kind: 'salon'; label: string }
  | { kind: 'museum'; label: string }
  | { kind: 'library'; label: string }
  | { kind: 'post'; label: string }
  | { kind: 'townhall'; label: string }
  | { kind: 'expand'; label: string }
  | { kind: 'homelook'; label: string }
  | { kind: 'merchant'; label: string }

export interface NpcDef {
  id: string
  name: string
  title: string
  personality: Personality
  look: CatLook
  wear?: Partial<Record<WearSlot, string>>
  likes: string[]
  schedule: ScheduleEntry[]
  actions?: NpcAction[]
  hello: string // 第一次見面
  visitDays?: number[] // 只在星期幾出現（0=日），旅行商人用
}

const L = (breed: CatLook['breed'], pattern: CatLook['pattern'], color1: string, color2: string, eye: string): CatLook => ({ breed, pattern, color1, color2, eye })

/** 戶外長椅的椅面高度（和玩家坐下時一樣） */
const BENCH_Y = 0.62

export const NPCS: Record<string, NpcDef> = {
  shan: {
    id: 'shan', name: '閃閃', title: '照相館老闆', personality: 'peppy',
    look: L('fold', 'tortie', '#5b4a44', '#e8a05a', '#e0a526'), wear: { hat: 'hatCap', neck: 'neckCamera' },
    likes: ['starPiece', 'iceMacaron', 'flowerRose'],
    hello: '來來來，笑一個！我是閃閃，小鎮的每個好時刻我都想拍下來！',
    schedule: [
      { from: 9, to: 19, scene: 'photo', x: -1.05, z: -0.6, y: 0 },
      { from: 19, to: 21, scene: 'world', x: 2.3, z: 1.6, roam: true, note: '在廣場找夜景的好角度' },
    ],
    actions: [{ kind: 'job', job: 'photographer', label: '💼 打工：攝影師' }, { kind: 'shop', shop: 'photo', label: '📷 看看商品' }],
  },
  baibai: {
    id: 'baibai', name: '白白', title: '貓咪醫生', personality: 'smart',
    look: L('mix', 'solid', '#f7f3ec', '#f7f3ec', '#6bb2e8'), wear: { face: 'faceGlasses' },
    likes: ['herbTea', 'fishKoi', 'apple'],
    hello: '你好，我是白白醫生。累了、不舒服了就來找我，別硬撐喔。',
    schedule: [
      { from: 8, to: 20, scene: 'clinic', x: 0.05, z: -0.85, y: 0 },
      { from: 20, to: 22, scene: 'bath', x: -0.1, z: -1.95, y: 0.42, yaw: Math.PI, pose: 'sit', note: '下班後泡個湯放鬆' },
    ],
    actions: [{ kind: 'shop', shop: 'clinic', label: '💊 買保健品' }],
  },
  wang: {
    id: 'wang', name: '小望', title: '天文台台長', personality: 'lazy',
    look: L('longhair', 'solid', '#3c4a6b', '#3c4a6b', '#f2c94c'), wear: { hat: 'hatStar' },
    likes: ['starPiece', 'starCandy', 'milk'],
    hello: '呼啊……我是小望。白天都在睡，晚上才看星星。你也喜歡星星嗎？',
    schedule: [
      { from: 18, to: 3, scene: 'observatory', x: 0.1, z: -0.95, y: 0 },
      { from: 10, to: 15, scene: 'world', x: 4.2, z: -19.6, yaw: 0, pose: 'sleep', note: '在天文台旁的草地睡覺' },
    ],
    actions: [{ kind: 'job', job: 'stargazer', label: '💼 打工：星圖記錄員' }, { kind: 'shop', shop: 'observatory', label: '⭐ 看看星星小物' }],
  },
  alu: {
    id: 'alu', name: '阿綠', title: '溫室園丁', personality: 'gentle',
    look: L('munchkin', 'tabby', '#9a8a5a', '#6b5f3c', '#6cbf5a'), wear: { hat: 'hatStraw' },
    likes: ['seedGold', 'flowerTulip', 'clover'],
    hello: '歡迎來到溫室。這裡一年四季都是春天，蔬菜種子一直都有，種在庭院就能採來做菜喔。',
    schedule: [
      { from: 7, to: 18, scene: 'greenhouse', x: 0.75, z: -0.8, y: 0 },
      { from: 18, to: 20, scene: 'world', x: -21, z: 24.8, roam: true, note: '在溫室外面澆花' },
    ],
    actions: [{ kind: 'shop', shop: 'greenhouse', label: '🥕 買蔬菜種子' }],
  },
  nuan: {
    id: 'nuan', name: '阿暖', title: '澡堂老闆', personality: 'gentle',
    look: L('mix', 'calico', '#f5f1ea', '#c98a4e', '#e0a526'), wear: { hat: 'hatTowel' },
    likes: ['bathMilk', 'orange', 'pudding'],
    hello: '歡迎歡迎～我是阿暖。泡個熱水澡，什麼煩惱都會融化的。',
    schedule: [
      { from: 14, to: 2, scene: 'bath', x: -1.15, z: -0.9, y: 0 },
      { from: 9, to: 12, scene: 'world', x: 22, z: 27, roam: true, note: '在澡堂前打掃' },
    ],
    actions: [{ kind: 'job', job: 'bathkeeper', label: '💼 打工：澡堂小幫手' }, { kind: 'shop', shop: 'bath', label: '🥛 買澡堂牛奶' }],
  },
  ayu: {
    id: 'ayu', name: '阿漁', title: '釣具店老闆', personality: 'cool',
    look: L('mix', 'tuxedo', '#4a5560', '#f5f1ea', '#58a6e0'), wear: { hat: 'hatFisher' },
    likes: ['fishKoi', 'fishGlow', 'onigiri'],
    hello: '……阿漁。魚和蟲我都收，價錢公道。釣竿壞了也來找我。',
    schedule: [
      { from: 6, to: 18, scene: 'tackle', x: 0.6, z: -0.8, y: 0 },
      { from: 18, to: 20, scene: 'world', x: 15.5, z: 14.6, yaw: 0, pose: 'sit', note: '在河邊釣晚上的魚' },
    ],
    actions: [{ kind: 'shop', shop: 'tackle', label: '🎣 買釣具・賣魚蟲' }],
  },
  hakka: {
    id: 'hakka', name: '薄荷', title: '甜點店店長', personality: 'cool',
    look: L('longhair', 'pointed', '#f5f1ea', '#9aa6b0', '#5ab0a0'), wear: { neck: 'neckBowtie' },
    likes: ['icePark', 'fruit', 'milk', 'starPiece'],
    hello: '……歡迎。我是薄荷。冰淇淋要趁還沒融化前吃完，這是唯一的規矩。',
    schedule: [
      { from: 11, to: 21, scene: 'sweets', x: 0.1, z: -0.6, y: 0 },
      { from: 21, to: 23, scene: 'bar', x: 2.05, z: -0.85, y: 0.43, yaw: Math.PI, pose: 'sit', note: '下班後來喝一杯月光牛奶' },
    ],
    actions: [
      { kind: 'shop', shop: 'sweets', label: '🍦 買甜點' },
      { kind: 'job', job: 'scooper', label: '💼 打工：冰淇淋師' },
    ],
  },
  hana: {
    id: 'hana', name: '小葵', title: '花店店長', personality: 'gentle',
    look: L('fold', 'calico', '#f0b25a', '#6b5444', '#6cbf5a'), wear: { hat: 'hatStraw' },
    likes: ['flowerRose', 'flowerTulip', 'petal', 'clover'],
    hello: '歡迎光臨～我是小葵。每一朵花都是今天早上剛到的，挑一束喜歡的，也可以帶花的種子回家種喔。',
    schedule: [
      { from: 8, to: 18, scene: 'florist', x: -0.55, z: -0.75, y: 0 },
      { from: 18, to: 20, scene: 'world', x: 11, z: 21, waypoints: [[11, 21], [18.5, 26.5], [18.4, 20.8]], note: '去看看公園的花開了沒' },
    ],
    actions: [
      { kind: 'shop', shop: 'florist', label: '💐 買花和花的種子' },
      { kind: 'job', job: 'florist', label: '💼 打工：花藝師' },
    ],
  },
  mugi: {
    id: 'mugi', name: '麥麥', title: '麵包師傅', personality: 'peppy',
    look: L('munchkin', 'tabby', '#e8c48a', '#c98f4a', '#58a6e0'),
    likes: ['milk', 'egg', 'flour', 'apple'],
    hello: '剛出爐的麵包～好香對不對！我是麵包師傅麥麥，每天四點就起床揉麵團喔！',
    schedule: [
      { from: 6, to: 15, scene: 'bakery', x: 0.9, z: -0.9, y: 0 },
      { from: 15, to: 17, scene: 'world', x: 0, z: 4.35, y: BENCH_Y, yaw: Math.PI, pose: 'sit', note: '收工了，在廣場長椅休息' },
    ],
    actions: [
      { kind: 'shop', shop: 'bakery', label: '🥐 買麵包' },
      { kind: 'job', job: 'baker', label: '💼 打工：麵包師傅' },
    ],
  },
  miaoji: {
    id: 'miaoji', name: '喵吉', title: '旅行商人', personality: 'cool',
    look: L('longhair', 'tabby', '#b07a4a', '#e8d2b0', '#5ab0a0'), wear: { hat: 'hatBeret', neck: 'neckBandana' },
    likes: ['starPiece', 'flowerRose', 'fishKoi'],
    hello: '喲，第一次見面吧？我是旅行商人喵吉，每週三和週日會帶著稀奇貨物路過這裡。',
    visitDays: [0, 3],
    schedule: [{ from: 8, to: 20, scene: 'world', x: -7.5, z: 3.0, yaw: 0, note: '在廣場擺攤' }],
    actions: [{ kind: 'merchant', label: '🧳 看看貨物' }],
  },
  coco: {
    id: 'coco', name: '可可', title: '咖啡廳老闆', personality: 'gentle',
    look: L('fold', 'solid', '#6f7b8c', '#6f7b8c', '#e0a526'), wear: { neck: 'neckBowtie' },
    likes: ['pudding', 'milk', 'cake'],
    hello: '你好，我是可可，這間咖啡廳的老闆。歡迎常來坐坐。',
    schedule: [
      { from: 7, to: 20, scene: 'cafe', x: -0.3, z: -0.75, y: 0 },
      { from: 20, to: 23, scene: 'bar', x: 1.3, z: -0.85, y: 0.43, yaw: Math.PI, pose: 'sit', note: '下班後來喝一杯' },
    ],
    actions: [
      { kind: 'shop', shop: 'cafe', label: '☕ 點飲料' },
      { kind: 'job', job: 'barista', label: '💼 打工：咖啡師' },
    ],
  },
  afei: {
    id: 'afei', name: '阿肥', title: '便利商店店長', personality: 'lazy',
    look: L('mix', 'tabby', '#e8a05a', '#a8582a', '#6cbf5a'),
    likes: ['can', 'onigiri', 'dishGrillFish'],
    hello: '歡迎光臨……我是阿肥……這裡 24 小時營業，所以我 24 小時都很睏。',
    schedule: [{ from: 0, to: 24, scene: 'store', x: -0.55, z: -0.7, y: 0 }],
    actions: [
      { kind: 'shop', shop: 'store', label: '🛒 買東西' },
      { kind: 'sell', label: '💰 賣東西' },
      { kind: 'job', job: 'cashier', label: '💼 打工：收銀員' },
    ],
  },
  xiaoxue: {
    id: 'xiaoxue', name: '小雪', title: '愛散步的鄰居', personality: 'peppy',
    look: L('longhair', 'pointed', '#f3e6cc', '#6b4a3a', '#58a6e0'), wear: { hat: 'hatBow' },
    likes: ['biscuit', 'latte', 'bugSwallow'],
    hello: '嗨嗨！你是新搬來的嗎？我是小雪！這個小鎮的每個角落我都跑過喔！',
    schedule: [
      { from: 5, to: 9, scene: 'world', x: 6.3, z: 29.35, waypoints: [[14.1, 29.35], [16.2, 30.2], [17.1, 32.25], [16.2, 34.3], [14.1, 35.15], [6.3, 35.15], [4.2, 34.3], [3.3, 32.25], [4.2, 30.2], [6.3, 29.35]], loop: true, note: '在操場晨跑中' },
      { from: 9, to: 16.5, scene: 'world', x: 11, z: 21, waypoints: [[11, 21], [10.5, 26.6], [19.5, 26.8], [18.4, 20.8], [15, 20.2]], note: '追蝴蝶中' },
      { from: 16.5, to: 19, scene: 'world', x: 14, z: 13.85, y: BENCH_Y, yaw: 0, pose: 'sit', note: '在河邊長椅看夕陽' },
      { from: 19, to: 5, scene: 'world', x: -14, z: 13.85, y: BENCH_Y, yaw: 0, pose: 'sit', note: '在河邊看星星' },
    ],
  },
  mumu: {
    id: 'mumu', name: '木木', title: '家具店老闆', personality: 'smart',
    look: L('mix', 'solid', '#8a5a3c', '#8a5a3c', '#e0a526'), wear: { face: 'faceGlasses' },
    likes: ['latte', 'cheese'],
    hello: '我是木木。每件家具我都親手挑過，好的家具會讓貓咪睡得更香。',
    schedule: [
      { from: 9, to: 19, scene: 'furniture', x: 0.3, z: -0.8, y: 0 },
      { from: 19, to: 22, scene: 'library', x: -1.4, z: 0.05, y: 0.43, yaw: -Math.PI / 2, pose: 'sit', note: '在讀家具設計的書' },
    ],
    actions: [
      { kind: 'furniture', label: '🛋️ 看家具' },
      { kind: 'recipe', label: '🔨 請教手作' },
      { kind: 'expand', label: '🏠 房屋擴建' },
      { kind: 'homelook', label: '🏡 更換房型' },
    ],
  },
  nini: {
    id: 'nini', name: '妮妮', title: '服飾店店長', personality: 'peppy',
    look: L('fold', 'calico', '#e8a05a', '#2e2a2b', '#6cbf5a'), wear: { hat: 'hatBeret', neck: 'neckBandana' },
    likes: ['cake', 'fruit', 'hatCrown'],
    hello: '哇～你的毛色好好看！我是妮妮！要不要試試看新的帽子？',
    schedule: [
      { from: 10, to: 20, scene: 'boutique', x: 0.15, z: -0.85, y: 0 },
      { from: 20, to: 24, scene: 'bar', x: -2.66, z: -0.8, y: 0.4, yaw: 0.75, pose: 'sit', note: '來酒吧聽音樂' },
    ],
    actions: [{ kind: 'shop', shop: 'boutique', label: '👗 看衣服' }],
  },
  yoruko: {
    id: 'yoruko', name: '夜子', title: '酒吧老闆', personality: 'cool',
    look: L('mix', 'solid', '#2e2a2b', '#2e2a2b', '#e0a526'), wear: { neck: 'neckBell' },
    likes: ['milkCocktail', 'fishGlow', 'bugMoth'],
    hello: '……夜子。這裡晚上七點開門。安靜的貓，我都歡迎。',
    schedule: [
      { from: 19, to: 3, scene: 'bar', x: -0.1, z: -0.6, y: 0 },
      { from: 10, to: 16, scene: 'world', x: 9.6, z: 25.2, yaw: 0, pose: 'sleep', note: '在遊樂場旁的樹下睡午覺' },
    ],
    actions: [
      { kind: 'shop', shop: 'bar', label: '🍸 點一杯' },
      { kind: 'job', job: 'bartender', label: '💼 打工：調酒師' },
    ],
  },
  daifuku: {
    id: 'daifuku', name: '大福', title: '食堂主廚', personality: 'lazy',
    look: L('munchkin', 'tuxedo', '#2e2a2b', '#f5f1ea', '#c46d2c'),
    likes: ['salmon', 'chicken', 'dishSalmonRice'],
    hello: '大福食堂……吃飽了才有力氣睡覺。我是主廚大福。',
    schedule: [{ from: 11, to: 21, scene: 'restaurant', x: -0.7, z: -0.65, y: 0 }],
    actions: [
      { kind: 'shop', shop: 'restaurant', label: '🍽️ 點餐' },
      { kind: 'job', job: 'chef', label: '💼 打工：廚師' },
    ],
  },
  mimi: {
    id: 'mimi', name: '米米', title: '超市店員', personality: 'peppy',
    look: L('munchkin', 'solid', '#f5f1ea', '#f5f1ea', '#58a6e0'),
    likes: ['fruit', 'pudding'],
    hello: '歡迎來到貓貓超市！食材都超新鮮！買回家可以自己做菜喔！',
    schedule: [{ from: 8, to: 22, scene: 'supermarket', x: 0.75, z: -0.75, y: 0 }],
    actions: [{ kind: 'shop', shop: 'supermarket', label: '🛒 買食材' }],
  },
  feifei: {
    id: 'feifei', name: '飛飛', title: '郵差', personality: 'gentle',
    look: L('mix', 'tabby', '#9aa0a8', '#5b5f66', '#6cbf5a'), wear: { hat: 'hatBeanie' },
    likes: ['letter', 'onigiri'],
    hello: '我是郵差飛飛！寫信給朋友，我一定幫你送到。',
    schedule: [
      { from: 8, to: 17, scene: 'post', x: 0.65, z: -0.8, y: 0 },
      { from: 17, to: 19, scene: 'world', x: -12, z: 7.9, waypoints: [[-12, 7.9], [12, 7.9], [12, -7.9], [-12, -7.9]], loop: true, note: '送完最後一批信' },
    ],
    actions: [
      { kind: 'post', label: '✉️ 寄信' },
      { kind: 'shop', shop: 'post', label: '🛒 買信紙' },
    ],
  },
  amo: {
    id: 'amo', name: '阿墨', title: '圖書館管理員', personality: 'smart',
    look: L('longhair', 'solid', '#5b3a2e', '#5b3a2e', '#a3b86c'), wear: { face: 'faceGlasses' },
    likes: ['latte', 'letter'],
    hello: '噓——這裡是圖書館。我是阿墨。書裡有很多料理和家具的秘密。',
    schedule: [{ from: 9, to: 20, scene: 'library', x: 0.7, z: -0.8, y: 0 }],
    actions: [{ kind: 'library', label: '📚 借書來讀' }],
  },
  jianjian: {
    id: 'jianjian', name: '剪剪', title: '美容沙龍設計師', personality: 'cool',
    look: L('longhair', 'tuxedo', '#6f7b8c', '#f5f1ea', '#58a6e0'), wear: { face: 'faceSunglasses' },
    likes: ['hatCrown', 'cake'],
    hello: '剪剪。想換個造型？毛色、花色、眼睛，交給我。',
    schedule: [{ from: 10, to: 19, scene: 'salon', x: 1.0, z: -0.7, y: 0 }],
    actions: [{ kind: 'salon', label: '✂️ 換造型' }],
  },
  laoye: {
    id: 'laoye', name: '老爺', title: '鎮長', personality: 'smart',
    look: L('longhair', 'solid', '#f5f1ea', '#f5f1ea', '#c46d2c'), wear: { hat: 'hatCrown' },
    likes: ['dishFishStew', 'fishKoi', 'pudding'],
    hello: '呵呵，歡迎來到貓咪小鎮。我是鎮長老爺。佈告欄每天都有委託，有空來幫幫大家吧。',
    schedule: [
      { from: 8, to: 20, scene: 'townhall', x: 0.6, z: -0.8, y: 0 },
      { from: 6, to: 8, scene: 'world', x: 3, z: 26.9, yaw: 0, roam: true, note: '在鎮公所前散步' },
    ],
    actions: [{ kind: 'townhall', label: '📋 每日委託' }],
  },
  boshi: {
    id: 'boshi', name: '博士', title: '博物館館長', personality: 'smart',
    look: L('fold', 'tabby', '#9aa0a8', '#5b5f66', '#e0a526'), wear: { face: 'faceGlasses', neck: 'neckBowtie' },
    likes: ['bugSwallow', 'fishTrout'],
    hello: '喔喔！新居民！我是博士。如果你抓到魚或昆蟲，請一定要捐給博物館！',
    schedule: [{ from: 9, to: 18, scene: 'museum', x: 0.75, z: -0.75, y: 0 }],
    actions: [{ kind: 'museum', label: '🏛️ 捐贈' }],
  },
  panghu: {
    id: 'panghu', name: '胖虎', title: '愛睡覺的鄰居', personality: 'lazy',
    look: L('mix', 'tabby', '#9aa0a8', '#4a4e55', '#e0a526'),
    likes: ['can', 'dishCurry'],
    hello: '……嗯？喔，新來的啊。我是胖虎。噴水池旁邊最好睡了。',
    schedule: [
      { from: 6, to: 18, scene: 'world', x: -2.4, z: 1.6, yaw: 0.5, pose: 'sleep', note: '在噴水池邊睡覺' },
      { from: 18, to: 22, scene: 'restaurant', x: -2.3, z: -0.55, y: 0.36, yaw: Math.PI, pose: 'sit', note: '在食堂吃晚餐' },
    ],
  },
  doudou: {
    id: 'doudou', name: '豆豆', title: '好奇的小貓', personality: 'peppy',
    look: L('munchkin', 'calico', '#e8a05a', '#5b3a2e', '#e0a526'), wear: { neck: 'neckBell' },
    likes: ['pudding', 'biscuit', 'bugLadybug'],
    hello: '哇！你好大隻！我是豆豆！我以後也要像你一樣厲害！',
    schedule: [
      { from: 8, to: 12, scene: 'world', x: -18, z: -1.6, waypoints: [[-18, -1.6], [-26.2, -1.6], [-25.2, 1.8], [-18, 2.2]], note: '在探險' },
      { from: 12, to: 18, scene: 'world', x: 10.5, z: 21, waypoints: [[10.5, 21], [11, 26.8], [6, 26.9], [5.2, 21]], note: '在遊樂場玩' },
    ],
  },
}

type Lines = Record<Period, string[]>

const LINES: Record<Personality, Lines> = {
  gentle: {
    dawn: ['早安，{name}。這麼早就起床啦？', '清晨的光從窗戶灑進來，是我最喜歡的時刻。'],
    day: ['今天過得好嗎？慢慢來，不急喔。', '如果你願意來幫忙，我會很感激的。', '心情好，什麼事都會順利的。'],
    dusk: ['夕陽好美呢。今天辛苦了，{name}。', '傍晚的風好舒服。'],
    night: ['夜深了……早點休息喔。', '晚上別喝咖啡，喝杯熱牛奶吧。'],
  },
  lazy: {
    dawn: ['呼啊……好睏……', '早……你也睡不著嗎……'],
    day: ['（打哈欠）你好啊～', '罐罐是全世界最偉大的發明，你同意吧？', '我最大的夢想，就是睡一整天。'],
    dusk: ['傍晚了……晚餐吃什麼好呢……', '你知道嗎，晚上的微波爐特別溫暖。'],
    night: ['半夜還醒著的貓，都是好貓。', '……zzz……啊，我沒睡著。'],
  },
  peppy: {
    dawn: ['早安早安！{name} 要一起晨跑嗎？', '清晨的露水踩起來涼涼的，超舒服！'],
    day: ['今天天氣超好！', '{name}！你知道公園晚上有螢火蟲嗎？', '我今天也超有精神的！'],
    dusk: ['夕陽把我的毛染成橘色了耶！好看嗎？', '傍晚散步最舒服了～'],
    night: ['星星好多！我在數有幾顆……1、2、3……', '晚上的路燈好像月亮的小孩喔！'],
  },
  cool: {
    dawn: ['……這麼早。', '清晨的空氣，還不錯。'],
    day: ['……嗯。', '別太吵，我在想事情。', '風格這種東西，是裝不出來的。'],
    dusk: ['夕陽……很適合發呆。', '要回去了嗎。路上小心。'],
    night: ['夜晚才是我的時間。', '月亮很圓。……你也這麼覺得吧。'],
  },
  smart: {
    dawn: ['早起的貓有魚吃——這是有研究根據的。', '清晨適合思考。'],
    day: ['你知道嗎？貓一天平均睡 14 小時。', '學無止境，{name}。', '我最近在研究一個很有趣的題目。'],
    dusk: ['傍晚的光線角度，最適合觀察影子。', '今天學到了什麼呢？'],
    night: ['夜晚的星空是最大的圖書館。', '該休息了，大腦也需要睡眠。'],
  },
}

const FRIEND_LINES: Record<Personality, string[]> = {
  gentle: ['{name}，有你在這個小鎮真好。', '下次有空，我請你喝特調。'],
  lazy: ['你是少數不會吵我睡覺的貓……我喜歡你。', '給你看我的祕密午睡地點……算了，好麻煩。'],
  peppy: ['我們是最好的朋友對吧？對吧！', '{name}～下次一起去探險！'],
  cool: ['……你，還不錯。', '有事的話，可以來找我。'],
  smart: ['和你聊天總是很有收穫。', '{name}，你是我觀察過最有趣的貓。'],
}

export function pickLine(npc: NpcDef, period: Period, friendship: number, playerName: string, note?: string) {
  const pool = [...LINES[npc.personality][period]]
  if (friendship >= 20) pool.push(...FRIEND_LINES[npc.personality])
  if (note) pool.push(`我現在${note}。`)
  const line = pool[Math.floor(Math.random() * pool.length)]
  return line.replaceAll('{name}', playerName)
}

export function friendshipHearts(f: number) {
  const n = Math.min(5, Math.floor(f / 10))
  return '♥'.repeat(n) + '♡'.repeat(5 - n)
}

export function inRange(h: number, from: number, to: number) {
  return from <= to ? h >= from && h < to : h >= from || h < to
}

/** 店員上班的地方：排班裡第一個室內地點（店長的店）；旅行商人到哪都能做生意 */
export function workScene(npc: NpcDef): SceneKey | null {
  return npc.schedule.find((e) => e.scene !== 'world')?.scene ?? null
}

/** 這位居民現在在這個場景裡，能不能提供店家服務（打工、點餐、買東西） */
export function isAtWork(npc: NpcDef, scene: string) {
  return !!npc.visitDays || (scene !== 'world' && workScene(npc) === scene)
}

export function activeEntry(npc: NpcDef, hour: number) {
  if (npc.visitDays && !npc.visitDays.includes(new Date().getDay())) return null
  return npc.schedule.find((e) => inRange(hour, e.from, e.to)) ?? null
}

export function npcsIn(scene: SceneKey, hour: number) {
  const out: { npc: NpcDef; entry: ScheduleEntry }[] = []
  for (const npc of Object.values(NPCS)) {
    const e = activeEntry(npc, hour)
    if (e && e.scene === scene) out.push({ npc, entry: e })
  }
  return out
}
