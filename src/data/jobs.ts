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
/** 各有專屬玩法的打工：拍照抓時機、控制水溫、記星座 */
export interface MiniJobDef {
  id: string
  kind: 'mini'
  title: string
  npc: string
  energy: number
  openAt?: number // 跨午夜營業的店：幾點開始可以上班
  closeAt: number
  shift: number
  basePay: number
  maxTip: number
  unit: string // 結算時的量詞
  goals: [number, number] // 高、中表現需要完成的數量
  intro: string
  praise: [string, string, string]
}
export type JobDef = AssemblyJobDef | CashierJobDef | MiniJobDef

export const JOB_NAME: Record<string, string> = {
  barista: '咖啡師', cashier: '收銀員', chef: '廚師', bartender: '調酒師', baker: '麵包師傅', florist: '花藝師', scooper: '冰淇淋師',
  photographer: '攝影師', bathkeeper: '澡堂小幫手', stargazer: '星圖記錄員',
}

export const CUSTOMERS = ['🐱 橘子', '🐈 黑糖', '🐱 湯圓', '🐈 芝麻', '🐱 布丁', '🐈 小卷', '🐱 豆花', '🐈 年糕', '🐱 麻糬', '🐈 可樂']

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
      matcha: { name: '抹茶', color: '#9dbb6a', icon: '🍵' },
      ice: { name: '冰塊', color: '#dff2fb', icon: '🧊' },
    },
    recipes: [
      { id: 'americano', name: '美式', steps: ['espresso', 'water'], unlock: 0 },
      { id: 'latte', name: '拿鐵', steps: ['espresso', 'milk'], unlock: 0 },
      { id: 'cappuccino', name: '卡布奇諾', steps: ['espresso', 'milk', 'foam'], unlock: 0 },
      { id: 'cocoa', name: '熱可可', steps: ['choco', 'milk', 'foam'], unlock: 0 },
      { id: 'caramelMilk', name: '焦糖牛奶', steps: ['caramel', 'milk'], unlock: 0 },
      { id: 'matcha', name: '抹茶拿鐵', steps: ['matcha', 'milk'], unlock: 0 },
      { id: 'icedAmericano', name: '冰美式', steps: ['ice', 'water', 'espresso'], unlock: 0 },
      { id: 'mocha', name: '摩卡', steps: ['espresso', 'choco', 'milk'], unlock: 1 },
      { id: 'icedLatte', name: '冰拿鐵', steps: ['ice', 'milk', 'espresso'], unlock: 1 },
      { id: 'conPanna', name: '雲朵濃縮', steps: ['espresso', 'foam'], unlock: 2 },
      { id: 'icedMatcha', name: '冰抹茶歐蕾', steps: ['ice', 'milk', 'matcha'], unlock: 2 },
      { id: 'macchiato', name: '焦糖瑪奇朵', steps: ['caramel', 'milk', 'espresso'], unlock: 3 },
      { id: 'icedCocoa', name: '冰可可', steps: ['ice', 'choco', 'milk'], unlock: 3 },
      { id: 'caramelCloud', name: '焦糖雲朵咖啡', steps: ['espresso', 'milk', 'foam', 'caramel'], unlock: 5 },
      { id: 'matchaChoco', name: '抹茶巧克力', steps: ['choco', 'matcha', 'milk', 'foam'], unlock: 6 },
      { id: 'pawSpecial', name: '貓掌漩渦特調', steps: ['ice', 'caramel', 'milk', 'espresso', 'foam'], unlock: 8 },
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
      { id: 'veggieMiso', name: '蔬菜蛋花湯', steps: ['miso', 'veggie', 'egg'], unlock: 0 },
      { id: 'salad', name: '溫沙拉', steps: ['veggie', 'egg'], unlock: 1 },
      { id: 'curryEgg', name: '咖哩蛋包飯', steps: ['rice', 'egg', 'curry'], unlock: 1 },
      { id: 'tomatoFish', name: '茄汁魚排', steps: ['fish', 'ketchup', 'veggie'], unlock: 2 },
      { id: 'special', name: '大福特餐', steps: ['rice', 'fish', 'egg', 'veggie'], unlock: 3 },
      { id: 'veggieCurry', name: '蔬菜咖哩飯', steps: ['rice', 'veggie', 'curry'], unlock: 3 },
      { id: 'fishCurry', name: '魚排咖哩飯', steps: ['rice', 'fish', 'curry', 'veggie'], unlock: 5 },
      { id: 'feast', name: '大福全席', steps: ['rice', 'fish', 'egg', 'veggie', 'miso'], unlock: 8 },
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
      { id: 'honeySoda', name: '蜂蜜蘇打', steps: ['honey', 'ice', 'soda'], unlock: 0 },
      { id: 'berryMilk', name: '莓果牛奶', steps: ['berry', 'milk'], unlock: 1 },
      { id: 'catnipHoney', name: '暖暖貓薄荷', steps: ['milk', 'catnip', 'honey'], unlock: 1 },
      { id: 'starry', name: '星空特調', steps: ['berry', 'milk', 'catnip'], unlock: 2 },
      { id: 'mintBerry', name: '薄荷莓果', steps: ['ice', 'catnip', 'berry'], unlock: 3 },
      { id: 'midnight', name: '午夜呼嚕', steps: ['ice', 'honey', 'berry', 'soda'], unlock: 4 },
      { id: 'nightFade', name: '夜空漸層', steps: ['ice', 'berry', 'catnip', 'soda'], unlock: 6 },
      { id: 'aurora', name: '極光之夜', steps: ['ice', 'catnip', 'honey', 'berry', 'soda'], unlock: 8 },
    ],
    customers: ['🐈‍⬛ 夜貓', '🐱 月餅', '🐈 星星', '🐱 霧霧', '🐈 小夜', '🐱 灰灰'],
    praise: ['……你的手很穩。下次還來吧。', '還不錯。這是你的份。', '……第一次就這樣，夠了。'],
  },
  baker: {
    id: 'baker', kind: 'assembly', title: '🥐 打工：麵包師傅', npc: 'mugi', scene: 'bakery', energy: 20, closeAt: 14.5,
    shift: 60, patience: 20, basePay: 38, maxTip: 22, vessel: '烤盤', serveLabel: '出爐！',
    intro: '麥麥：「早安早安！照單子的<b>順序</b>把材料放上烤盤，再按『出爐』！手腳快一點，客人就能吃到熱騰騰的麵包喔！」',
    ings: {
      dough: { name: '麵團', color: '#f3e2c0', icon: '🌾' },
      butter: { name: '奶油', color: '#f7dc7a', icon: '🧈' },
      egg: { name: '蛋液', color: '#f2b84b', icon: '🥚' },
      sugar: { name: '砂糖', color: '#ffffff', icon: '🍬' },
      custard: { name: '卡士達', color: '#f5d36a', icon: '🍮' },
      cocoa: { name: '可可粉', color: '#6b3a26', icon: '🍫', dark: true },
    },
    recipes: [
      { id: 'toast', name: '吐司', steps: ['dough', 'butter'], unlock: 0 },
      { id: 'croissant', name: '可頌', steps: ['dough', 'butter', 'egg'], unlock: 0 },
      { id: 'melon', name: '菠蘿麵包', steps: ['dough', 'sugar', 'egg'], unlock: 0 },
      { id: 'cocoaBun', name: '可可麵包', steps: ['dough', 'cocoa'], unlock: 0 },
      { id: 'custardTart', name: '卡士達塔', steps: ['dough', 'custard'], unlock: 0 },
      { id: 'paw', name: '貓掌奶油麵包', steps: ['dough', 'custard', 'egg'], unlock: 1 },
      { id: 'sugarToast', name: '奶油糖吐司', steps: ['dough', 'butter', 'sugar'], unlock: 1 },
      { id: 'doubleCream', name: '巧克力卡士達', steps: ['dough', 'cocoa', 'custard'], unlock: 2 },
      { id: 'chocoRoll', name: '巧克力螺旋捲', steps: ['dough', 'cocoa', 'butter', 'sugar'], unlock: 3 },
      { id: 'brioche', name: '皇冠布里歐', steps: ['dough', 'egg', 'butter', 'sugar'], unlock: 5 },
      { id: 'birthday', name: '生日蛋糕麵包', steps: ['dough', 'egg', 'custard', 'cocoa', 'sugar'], unlock: 8 },
    ],
    customers: CUSTOMERS,
    praise: ['哇——全部都烤得金黃金黃的！你超有天分！', '辛苦啦！這個剛出爐的給你帶回家～', '烤焦一點點也沒關係啦，明天再一起努力！'],
  },
  scooper: {
    id: 'scooper', kind: 'assembly', title: '🍦 打工：冰淇淋師', npc: 'hakka', scene: 'sweets', energy: 15, closeAt: 20.5,
    shift: 60, patience: 15, basePay: 34, maxTip: 30, vessel: '甜筒', serveLabel: '請享用！',
    intro: '薄荷：「……照點單的<b>順序</b>疊上去，最後按『請享用』。動作要快，冰淇淋會融化。」',
    ings: {
      vanilla: { name: '香草', color: '#fbf1d6', icon: '🍦' },
      straw: { name: '草莓', color: '#f4a3b4', icon: '🍓' },
      mint: { name: '薄荷', color: '#a8e0cc', icon: '🌿' },
      choco: { name: '巧克力', color: '#6b3a26', icon: '🍫', dark: true },
      sprinkle: { name: '彩糖', color: '#f2c94c', icon: '✨' },
      cherry: { name: '櫻桃', color: '#d6383f', icon: '🍒', dark: true },
    },
    recipes: [
      { id: 'single', name: '香草單球', steps: ['vanilla', 'sprinkle'], unlock: 0 },
      { id: 'pinkmint', name: '粉紅薄荷', steps: ['straw', 'mint'], unlock: 0 },
      { id: 'chocomint', name: '巧克力薄荷', steps: ['mint', 'choco', 'sprinkle'], unlock: 0 },
      { id: 'cherryBerry', name: '櫻桃草莓', steps: ['straw', 'cherry'], unlock: 0 },
      { id: 'cherryVanilla', name: '香草櫻桃', steps: ['vanilla', 'cherry'], unlock: 0 },
      { id: 'triple', name: '三球甜筒', steps: ['vanilla', 'straw', 'choco'], unlock: 1 },
      { id: 'doubleChoco', name: '雙倍巧克力', steps: ['choco', 'choco', 'cherry'], unlock: 1 },
      { id: 'spring', name: '春日三色', steps: ['straw', 'vanilla', 'mint'], unlock: 2 },
      { id: 'tower', name: '薄荷高塔', steps: ['choco', 'mint', 'straw', 'vanilla', 'cherry'], unlock: 3 },
      { id: 'party', name: '派對甜筒', steps: ['vanilla', 'straw', 'sprinkle', 'cherry'], unlock: 5 },
      { id: 'forest', name: '森林聖代', steps: ['mint', 'choco', 'vanilla', 'sprinkle', 'cherry'], unlock: 8 },
    ],
    customers: CUSTOMERS,
    praise: ['……一滴都沒融。合格。', '辛苦了。冰櫃裡的那球是你的。', '……融了也沒關係，自己吃掉就好。'],
  },
  florist: {
    id: 'florist', kind: 'assembly', title: '💐 打工：花藝師', npc: 'hana', scene: 'florist', energy: 15, closeAt: 17.5,
    shift: 60, patience: 20, basePay: 36, maxTip: 26, vessel: '包裝紙', serveLabel: '包好了！',
    intro: '小葵：「謝謝你來幫忙。客人想要什麼花束，就照<b>順序</b>把花放上包裝紙，最後按『包好了』。慢慢來，花不會跑掉的。」',
    ings: {
      rose: { name: '玫瑰', color: '#e8546a', icon: '🌹', dark: true },
      tulip: { name: '鬱金香', color: '#f29aa8', icon: '🌷' },
      sunflower: { name: '向日葵', color: '#f7c948', icon: '🌻' },
      daisy: { name: '雛菊', color: '#ffffff', icon: '🌼' },
      leaf: { name: '綠葉', color: '#7fbf68', icon: '🌿' },
      ribbon: { name: '緞帶', color: '#c9a4e8', icon: '🎀' },
    },
    recipes: [
      { id: 'mini', name: '小花束', steps: ['daisy', 'leaf', 'ribbon'], unlock: 0 },
      { id: 'sunny', name: '向日葵花束', steps: ['sunflower', 'leaf', 'ribbon'], unlock: 0 },
      { id: 'pink', name: '粉紅花束', steps: ['tulip', 'daisy', 'ribbon'], unlock: 0 },
      { id: 'single', name: '一枝玫瑰', steps: ['rose', 'ribbon'], unlock: 0 },
      { id: 'rosy', name: '玫瑰花束', steps: ['rose', 'leaf', 'ribbon'], unlock: 1 },
      { id: 'tulips', name: '鬱金香小束', steps: ['tulip', 'leaf', 'ribbon'], unlock: 1 },
      { id: 'picnic', name: '野餐花束', steps: ['sunflower', 'daisy', 'leaf'], unlock: 2 },
      { id: 'grand', name: '季節大花束', steps: ['rose', 'sunflower', 'tulip', 'leaf', 'ribbon'], unlock: 3 },
      { id: 'sweetheart', name: '甜心花束', steps: ['rose', 'tulip', 'daisy', 'ribbon'], unlock: 5 },
      { id: 'garden', name: '秘密花園', steps: ['daisy', 'sunflower', 'rose', 'leaf', 'ribbon'], unlock: 8 },
    ],
    customers: CUSTOMERS,
    praise: ['每一束都好漂亮……你很適合做花呢。', '辛苦了，這朵送你，插在家裡吧。', '沒關係，我第一次包花也是歪歪的。'],
  },
  cashier: {
    id: 'cashier', kind: 'cashier', title: '🧾 打工：收銀員', npc: 'afei', energy: 15,
    intro: '阿肥：「……客人拿東西來，你就<b>掃條碼</b>，再<b>找正確的零錢</b>。找錯會被罵……我先睡了。」',
  },
  photographer: {
    id: 'photographer', kind: 'mini', title: '📷 打工：攝影師', npc: 'shan', energy: 15, closeAt: 18.5,
    shift: 60, basePay: 25, maxTip: 20, unit: '張', goals: [12, 6],
    intro: '閃閃：「客人會告訴你想拍哪種<b>表情</b>。等他擺出那個表情、又剛好走到<b>取景框中間</b>，就按下快門！」',
    praise: ['每一張都想掛在牆上！你有攝影師的眼睛！', '拍得不錯嘛！抓到好幾個好瞬間～', '沒關係，我第一卷底片也全糊掉了！'],
  },
  bathkeeper: {
    id: 'bathkeeper', kind: 'mini', title: '♨️ 打工：澡堂小幫手', npc: 'nuan', energy: 15, openAt: 14, closeAt: 1.5,
    shift: 60, basePay: 40, maxTip: 25, unit: '位', goals: [7, 4],
    intro: '阿暖：「每位客人喜歡的水溫不一樣。<b>按住</b>熱水或冷水，讓溫度停在<b>綠色範圍</b>裡，客人就會慢慢放鬆。水放著會自己變涼喔。」',
    praise: ['大家都泡得軟綿綿的，你是溫度的魔法師呢～', '水溫剛剛好，謝謝你幫忙！', '慢慢來，水溫本來就很調皮的。'],
  },
  stargazer: {
    id: 'stargazer', kind: 'mini', title: '🔭 打工：星圖記錄員', npc: 'wang', energy: 15, openAt: 18, closeAt: 2.5,
    shift: 75, basePay: 45, maxTip: 30, unit: '張', goals: [6, 3],
    intro: '小望：「呼啊……星座會<b>一顆一顆亮起來</b>。記住順序，等星星都暗下來，再<b>照順序</b>點一遍，星圖就畫好了。」',
    praise: ['……哇。你比我還清醒。星圖都畫好了。', '……畫得很好。我可以再睡一下了。', '……沒關係，星星明天還會出來。'],
  },
}

/** 是否還能開始上班（跨午夜的酒吧：開門到 closeAt 之間都可以） */
export function canStartJob(job: JobDef, hour: number) {
  if (job.kind === 'cashier') return true
  if (job.kind === 'mini' && job.openAt !== undefined) return hour >= job.openAt || hour < job.closeAt
  if (job.id === 'bartender') return hour >= 19 || hour < job.closeAt
  return hour < job.closeAt
}
