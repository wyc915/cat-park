/** 組裝型打工（咖啡師、廚師、調酒師）：照食譜順序把材料放進容器 */
export interface Ing {
  name: string
  color: string
  icon: string
  dark?: boolean
}
export interface JobRecipe {
  id: string
  name: string
  steps: string[]
  unlock: number // 需要的上班次數
}
export interface AssemblyJobDef {
  id: string
  kind: 'assembly'
  title: string
  npc: string
  scene: string
  energy: number
  closeAt: number // 幾點以後不能再開始上班（可跨午夜時用 lastStart 判斷）
  shift: number
  patience: number
  basePay: number
  maxTip: number
  vessel: string // 空容器的名稱
  serveLabel: string
  intro: string
  ings: Record<string, Ing>
  recipes: JobRecipe[]
  customers: string[]
  praise: [string, string, string] // 高、中、低表現
}
export interface CashierJobDef {
  id: string
  kind: 'cashier'
  title: string
  npc: string
  energy: number
  intro: string
}
export type JobDef = AssemblyJobDef | CashierJobDef

const CUSTOMERS = ['🐱 橘子', '🐈 黑糖', '🐱 湯圓', '🐈 芝麻', '🐱 布丁', '🐈 小卷', '🐱 豆花', '🐈 年糕', '🐱 麻糬', '🐈 可樂']

export const JOBS: Record<string, JobDef> = {
  barista: {
    id: 'barista', kind: 'assembly', title: '☕ 打工：咖啡師', npc: 'coco', scene: 'cafe', energy: 20, closeAt: 19.5,
    shift: 60, patience: 18, basePay: 35, maxTip: 25, vessel: '空杯', serveLabel: '出杯！',
    intro: '可可：「謝謝你來幫忙！客人點什麼，就照食譜的<b>順序</b>把材料加進杯子，再按『出杯』。動作越快小費越多喔。」',
    ings: {
      espresso: { name: '濃縮', color: '#4a2c20', icon: '☕', dark: true },
      water: { name: '熱水', color: '#bcdcec', icon: '💧' },
      milk: { name: '牛奶', color: '#f6efe2', icon: '🥛' },
      foam: { name: '奶泡', color: '#ffffff', icon: '☁️' },
      choco: { name: '巧克力', color: '#6b3a26', icon: '🍫', dark: true },
      caramel: { name: '焦糖', color: '#d9913a', icon: '🍯' },
    },
    recipes: [
      { id: 'americano', name: '美式', steps: ['espresso', 'water'], unlock: 0 },
      { id: 'latte', name: '拿鐵', steps: ['espresso', 'milk'], unlock: 0 },
      { id: 'cappuccino', name: '卡布奇諾', steps: ['espresso', 'milk', 'foam'], unlock: 0 },
      { id: 'mocha', name: '摩卡', steps: ['espresso', 'choco', 'milk'], unlock: 1 },
      { id: 'macchiato', name: '焦糖瑪奇朵', steps: ['caramel', 'milk', 'espresso'], unlock: 3 },
    ],
    customers: CUSTOMERS,
    praise: ['太厲害了！你天生就是咖啡師！', '辛苦了！做得很好喔。', '第一次難免手忙腳亂，下次會更好的！'],
  },
  chef: {
    id: 'chef', kind: 'assembly', title: '🍳 打工：廚師', npc: 'daifuku', scene: 'restaurant', energy: 25, closeAt: 20.5,
    shift: 70, patience: 22, basePay: 45, maxTip: 25, vessel: '空盤', serveLabel: '上菜！',
    intro: '大福：「……照單子做菜。順序<b>不能錯</b>。做好按『上菜』。……我去躺一下。」',
    ings: {
      rice: { name: '白飯', color: '#fbf8ef', icon: '🍚' },
      egg: { name: '蛋', color: '#f7d65a', icon: '🥚' },
      fish: { name: '烤魚', color: '#c98d5a', icon: '🐟' },
      curry: { name: '咖哩', color: '#c9862a', icon: '🍛', dark: true },
      veggie: { name: '蔬菜', color: '#8fd06b', icon: '🥬' },
      ketchup: { name: '番茄醬', color: '#d6383f', icon: '🍅', dark: true },
      miso: { name: '味噌湯', color: '#b98a52', icon: '🥣', dark: true },
    },
    recipes: [
      { id: 'omurice', name: '蛋包飯', steps: ['rice', 'egg', 'ketchup'], unlock: 0 },
      { id: 'grill', name: '烤魚定食', steps: ['rice', 'fish', 'miso'], unlock: 0 },
      { id: 'curry', name: '咖哩飯', steps: ['rice', 'curry'], unlock: 0 },
      { id: 'salad', name: '溫沙拉', steps: ['veggie', 'egg'], unlock: 1 },
      { id: 'special', name: '大福特餐', steps: ['rice', 'fish', 'egg', 'veggie'], unlock: 3 },
    ],
    customers: CUSTOMERS,
    praise: ['……不錯。比我還快。', '辛苦了。員工餐在冰箱。', '……慢慢來。我也是這樣過來的。'],
  },
  bartender: {
    id: 'bartender', kind: 'assembly', title: '🍸 打工：調酒師', npc: 'yoruko', scene: 'bar', energy: 20, closeAt: 2.5,
    shift: 60, patience: 16, basePay: 40, maxTip: 35, vessel: '空杯', serveLabel: '送上！',
    intro: '夜子：「……照酒單順序調。夜晚的客人比較挑剔，但小費也多。」',
    ings: {
      ice: { name: '冰塊', color: '#dff2fb', icon: '🧊' },
      milk: { name: '牛奶', color: '#f6efe2', icon: '🥛' },
      catnip: { name: '貓薄荷', color: '#8fd06b', icon: '🌿' },
      soda: { name: '氣泡水', color: '#bce6f4', icon: '🫧' },
      berry: { name: '莓果', color: '#c9386a', icon: '🍓', dark: true },
      honey: { name: '蜂蜜', color: '#f2b84b', icon: '🍯' },
    },
    recipes: [
      { id: 'catnipSoda', name: '貓薄荷蘇打', steps: ['ice', 'catnip', 'soda'], unlock: 0 },
      { id: 'milkCocktail', name: '月光牛奶', steps: ['ice', 'milk', 'honey'], unlock: 0 },
      { id: 'berryFizz', name: '莓果氣泡', steps: ['ice', 'berry', 'soda'], unlock: 0 },
      { id: 'starry', name: '星空特調', steps: ['berry', 'milk', 'catnip'], unlock: 2 },
      { id: 'midnight', name: '午夜呼嚕', steps: ['ice', 'honey', 'berry', 'soda'], unlock: 4 },
    ],
    customers: ['🐈‍⬛ 夜貓', '🐱 月餅', '🐈 星星', '🐱 霧霧', '🐈 小夜', '🐱 灰灰'],
    praise: ['……你的手很穩。下次還來吧。', '還不錯。這是你的份。', '……第一次就這樣，夠了。'],
  },
  cashier: {
    id: 'cashier', kind: 'cashier', title: '🧾 打工：收銀員', npc: 'afei', energy: 15,
    intro: '阿肥：「……客人拿東西來，你就<b>掃條碼</b>，再<b>找正確的零錢</b>。找錯會被罵……我先睡了。」',
  },
}

/** 是否還能開始上班（跨午夜的酒吧：開門到 closeAt 之間都可以） */
export function canStartJob(job: JobDef, hour: number) {
  if (job.kind !== 'assembly') return true
  if (job.id === 'bartender') return hour >= 19 || hour < job.closeAt
  return hour < job.closeAt
}
