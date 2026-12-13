export type ItemCat = 'food' | 'fish' | 'bug' | 'tool' | 'ingredient' | 'dish' | 'wear' | 'letter'
export type WearSlot = 'hat' | 'neck' | 'face'

export interface ItemDef {
  id: string
  name: string
  icon: string
  cat: ItemCat
  price: number // 商店售價（0 = 不販售）
  sell?: number // 收購價
  energy?: number // 吃下回復的體力
  slot?: WearSlot
  desc: string
}

const list: ItemDef[] = [
  // 食物
  { id: 'onigiri', name: '鮪魚飯糰', icon: '🍙', cat: 'food', price: 45, energy: 30, desc: '便利商店的招牌，吃了很有力氣' },
  { id: 'milk', name: '鮮奶', icon: '🥛', cat: 'food', price: 35, energy: 15, desc: '貓用無乳糖鮮奶' },
  { id: 'biscuit', name: '貓草餅乾', icon: '🍪', cat: 'food', price: 40, energy: 20, desc: '酥酥脆脆，帶點貓草香' },
  { id: 'can', name: '罐罐', icon: '🥫', cat: 'food', price: 80, energy: 45, desc: '大家都愛的罐罐' },
  { id: 'pudding', name: '布丁', icon: '🍮', cat: 'food', price: 55, energy: 20, desc: '甜甜的，適合當禮物' },
  { id: 'latte', name: '外帶拿鐵', icon: '☕', cat: 'food', price: 70, energy: 15, desc: '咖啡廳的拿鐵，暖呼呼' },
  { id: 'cake', name: '草莓蛋糕', icon: '🍰', cat: 'food', price: 90, energy: 25, desc: '咖啡廳的人氣甜點' },
  { id: 'catnipSoda', name: '木天蓼汽水', icon: '🍹', cat: 'food', price: 85, energy: 20, desc: '酒吧特調，喝了會有點飄飄然' },
  { id: 'milkCocktail', name: '月光牛奶', icon: '🥂', cat: 'food', price: 95, energy: 25, desc: '酒吧的招牌，加了蜂蜜的溫牛奶' },
  // 工具
  { id: 'rod', name: '釣竿', icon: '🎣', cat: 'tool', price: 300, desc: '在池塘或河邊按互動就能釣魚' },
  { id: 'net', name: '捕蟲網', icon: '🥅', cat: 'tool', price: 280, desc: '靠近蝴蝶或蟲按互動就能捕捉' },
  // 魚
  { id: 'fishSmall', name: '小魚', icon: '🐟', cat: 'fish', price: 0, sell: 25, energy: 10, desc: '隨處可見的小魚' },
  { id: 'fishCrucian', name: '鯽魚', icon: '🐟', cat: 'fish', price: 0, sell: 60, desc: '池塘的常客' },
  { id: 'fishTrout', name: '虹鱒', icon: '🐠', cat: 'fish', price: 0, sell: 130, desc: '身上有彩虹色的光澤' },
  { id: 'fishKoi', name: '錦鯉', icon: '🎏', cat: 'fish', price: 0, sell: 320, desc: '據說會帶來好運的稀有魚' },
  { id: 'fishGlow', name: '夜光魚', icon: '✨', cat: 'fish', price: 0, sell: 260, desc: '只在晚上出現，會發出淡淡藍光' },
  { id: 'fishSunrise', name: '朝霞魚', icon: '🌅', cat: 'fish', price: 0, sell: 220, desc: '只在清晨出現，鱗片是粉橘色的' },
  { id: 'boot', name: '舊靴子', icon: '👢', cat: 'fish', price: 0, sell: 5, desc: '……這不是魚' },
  // 蟲
  { id: 'bugWhite', name: '紋白蝶', icon: '🦋', cat: 'bug', price: 0, sell: 40, desc: '白天在花叢間飛舞' },
  { id: 'bugSwallow', name: '鳳蝶', icon: '🦋', cat: 'bug', price: 0, sell: 150, desc: '翅膀很大很漂亮' },
  { id: 'bugBee', name: '蜜蜂', icon: '🐝', cat: 'bug', price: 0, sell: 80, desc: '小心別被叮到' },
  { id: 'bugLadybug', name: '瓢蟲', icon: '🐞', cat: 'bug', price: 0, sell: 60, desc: '紅底黑點，很幸運的蟲' },
  { id: 'bugFirefly', name: '螢火蟲', icon: '✨', cat: 'bug', price: 0, sell: 200, desc: '只在晚上的公園出現' },
  { id: 'bugMoth', name: '月蛾', icon: '🦋', cat: 'bug', price: 0, sell: 180, desc: '淡綠色的大蛾，晚上才看得到' },
  // 食材（超市）
  { id: 'rice', name: '白米', icon: '🍚', cat: 'ingredient', price: 30, desc: '料理的基本' },
  { id: 'egg', name: '雞蛋', icon: '🥚', cat: 'ingredient', price: 20, desc: '新鮮雞蛋' },
  { id: 'flour', name: '麵粉', icon: '🌾', cat: 'ingredient', price: 25, desc: '做麵包和鬆餅' },
  { id: 'veggie', name: '蔬菜', icon: '🥬', cat: 'ingredient', price: 25, desc: '當季蔬菜' },
  { id: 'salmon', name: '鮭魚', icon: '🍣', cat: 'ingredient', price: 70, desc: '油花漂亮的鮭魚' },
  { id: 'chicken', name: '雞肉', icon: '🍗', cat: 'ingredient', price: 55, desc: '嫩雞肉' },
  { id: 'cheese', name: '起司', icon: '🧀', cat: 'ingredient', price: 45, desc: '貓咪的秘密最愛' },
  { id: 'fruit', name: '水果', icon: '🍓', cat: 'ingredient', price: 35, desc: '甜甜的莓果' },
  // 料理（自己做）
  { id: 'dishOmurice', name: '蛋包飯', icon: '🍳', cat: 'dish', price: 0, sell: 160, energy: 50, desc: '自己做的蛋包飯' },
  { id: 'dishSalmonRice', name: '鮭魚茶泡飯', icon: '🍲', cat: 'dish', price: 0, sell: 220, energy: 60, desc: '暖胃又暖心' },
  { id: 'dishPancake', name: '莓果鬆餅', icon: '🥞', cat: 'dish', price: 0, sell: 180, energy: 45, desc: '早餐的幸福' },
  { id: 'dishSalad', name: '雞肉沙拉', icon: '🥗', cat: 'dish', price: 0, sell: 170, energy: 40, desc: '清爽健康' },
  { id: 'dishFishStew', name: '鮮魚湯', icon: '🥣', cat: 'dish', price: 0, sell: 140, energy: 55, desc: '用自己釣的魚煮的湯' },
  { id: 'dishCheeseToast', name: '起司吐司', icon: '🧇', cat: 'dish', price: 0, sell: 150, energy: 40, desc: '牽絲的起司' },
  { id: 'dishOmeletteR', name: '餐廳歐姆蛋', icon: '🍳', cat: 'food', price: 120, energy: 45, desc: '大福主廚的拿手菜' },
  { id: 'dishGrillFish', name: '鹽烤秋刀魚', icon: '🐟', cat: 'food', price: 140, energy: 55, desc: '香噴噴的烤魚定食' },
  { id: 'dishCurry', name: '貓咪咖哩', icon: '🍛', cat: 'food', price: 130, energy: 50, desc: '有貓臉形狀的白飯' },
  // 穿戴（服飾店）
  { id: 'hatStraw', name: '草帽', icon: '👒', cat: 'wear', slot: 'hat', price: 380, desc: '夏天的必備品' },
  { id: 'hatBeanie', name: '毛線帽', icon: '🧢', cat: 'wear', slot: 'hat', price: 260, desc: '溫暖的毛線帽' },
  { id: 'hatBow', name: '大蝴蝶結', icon: '🎀', cat: 'wear', slot: 'hat', price: 220, desc: '戴在耳朵旁邊的蝴蝶結' },
  { id: 'hatCrown', name: '小皇冠', icon: '👑', cat: 'wear', slot: 'hat', price: 1200, desc: '今天開始你就是貓王' },
  { id: 'hatBeret', name: '貝雷帽', icon: '🎨', cat: 'wear', slot: 'hat', price: 340, desc: '藝術家的氣質' },
  { id: 'hatSanta', name: '聖誕帽', icon: '🎅', cat: 'wear', slot: 'hat', price: 300, desc: '冬季限定' },
  { id: 'neckBell', name: '鈴鐺項圈', icon: '🔔', cat: 'wear', slot: 'neck', price: 180, desc: '走路叮叮噹噹' },
  { id: 'neckBandana', name: '格紋領巾', icon: '🧣', cat: 'wear', slot: 'neck', price: 240, desc: '帥氣的三角領巾' },
  { id: 'neckBowtie', name: '紳士領結', icon: '🎩', cat: 'wear', slot: 'neck', price: 260, desc: '正式場合用' },
  { id: 'faceGlasses', name: '圓框眼鏡', icon: '👓', cat: 'wear', slot: 'face', price: 300, desc: '看起來很聰明' },
  { id: 'faceSunglasses', name: '太陽眼鏡', icon: '🕶️', cat: 'wear', slot: 'face', price: 350, desc: '酷貓必備' },
  // 信件
  { id: 'letter', name: '信紙', icon: '✉️', cat: 'letter', price: 20, desc: '在郵局可以寫信寄給居民' },
]

export const ITEMS: Record<string, ItemDef> = Object.fromEntries(list.map((i) => [i.id, i]))

export const CAT_LABEL: Record<ItemCat, string> = {
  food: '食物', fish: '魚', bug: '昆蟲', tool: '工具', ingredient: '食材', dish: '料理', wear: '穿戴', letter: '信件',
}
