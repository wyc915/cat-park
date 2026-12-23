export type FurnitureId =
  | 'bed' | 'box' | 'rug' | 'tower' | 'sofa' | 'table' | 'chair' | 'plant' | 'lamp' | 'shelf' | 'scratcher' | 'yarn'
  | 'stove' | 'luckycat' | 'fishpillow' | 'catlamp' | 'xmasTree' | 'aquarium'
  | 'logStool' | 'workbench' | 'fruitBasket' | 'clayPot' | 'sakuraLamp' | 'stoneLantern' | 'pineTree' | 'ironLamp' | 'wreath' | 'cloverFrame' | 'raceTrophy'
  | 'trophySeabreezeHard' | 'trophySeabreezeExpert' | 'trophyMonacoNormal' | 'trophyMonacoHard' | 'trophyMonacoExpert' | 'trophySpaNormal' | 'trophySpaHard' | 'trophySpaExpert'
  | 'kotatsu' | 'beanbag' | 'hammock' | 'tent' | 'tunnel' | 'bathtub' | 'piano' | 'tv' | 'fireplace' | 'fridge' | 'gramophone' | 'clock' | 'desk' | 'dresser' | 'globe' | 'easel' | 'vase' | 'cactus' | 'rugPaw' | 'rugStripe'

export interface FurnitureDef {
  id: FurnitureId
  name: string
  icon: string
  price: number
  w: number // 佔格（x）
  d: number // 佔格（z）
  solid: boolean // 會擋路
}

export const FURNITURE: Record<FurnitureId, FurnitureDef> = {
  bed: { id: 'bed', name: '貓咪床', icon: '🛏️', price: 300, w: 2, d: 2, solid: true },
  box: { id: 'box', name: '紙箱', icon: '📦', price: 30, w: 1, d: 1, solid: true },
  rug: { id: 'rug', name: '圓地毯', icon: '🟠', price: 150, w: 2, d: 2, solid: false },
  tower: { id: 'tower', name: '貓跳台', icon: '🗼', price: 450, w: 1, d: 1, solid: true },
  sofa: { id: 'sofa', name: '小沙發', icon: '🛋️', price: 380, w: 2, d: 1, solid: true },
  table: { id: 'table', name: '圓木桌', icon: '🍵', price: 220, w: 1, d: 1, solid: true },
  chair: { id: 'chair', name: '木椅', icon: '💺', price: 120, w: 1, d: 1, solid: true },
  plant: { id: 'plant', name: '盆栽', icon: '🌿', price: 90, w: 1, d: 1, solid: true },
  lamp: { id: 'lamp', name: '立燈', icon: '💡', price: 160, w: 1, d: 1, solid: true },
  shelf: { id: 'shelf', name: '書櫃', icon: '📚', price: 260, w: 2, d: 1, solid: true },
  scratcher: { id: 'scratcher', name: '貓抓板', icon: '🐾', price: 60, w: 1, d: 1, solid: false },
  yarn: { id: 'yarn', name: '毛線球', icon: '🧶', price: 25, w: 1, d: 1, solid: false },
  stove: { id: 'stove', name: '小廚房', icon: '🍳', price: 650, w: 2, d: 1, solid: true },
  aquarium: { id: 'aquarium', name: '小魚缸', icon: '🐠', price: 520, w: 1, d: 1, solid: true },
  luckycat: { id: 'luckycat', name: '招財貓', icon: '🐱', price: 0, w: 1, d: 1, solid: true },
  fishpillow: { id: 'fishpillow', name: '小魚抱枕', icon: '🐟', price: 0, w: 1, d: 1, solid: false },
  catlamp: { id: 'catlamp', name: '貓咪夜燈', icon: '🌙', price: 0, w: 1, d: 1, solid: true },
  xmasTree: { id: 'xmasTree', name: '聖誕樹', icon: '🎄', price: 0, w: 1, d: 1, solid: true },
  // 一週輪替的家具（模型在 MoreFurniture）
  kotatsu: { id: 'kotatsu', name: '暖桌', icon: '🍊', price: 680, w: 2, d: 2, solid: true },
  beanbag: { id: 'beanbag', name: '懶骨頭', icon: '🔵', price: 200, w: 1, d: 1, solid: true },
  hammock: { id: 'hammock', name: '吊床', icon: '🏝️', price: 420, w: 2, d: 1, solid: true },
  tent: { id: 'tent', name: '貓咪帳篷', icon: '⛺', price: 560, w: 2, d: 2, solid: true },
  tunnel: { id: 'tunnel', name: '貓隧道', icon: '🌀', price: 180, w: 2, d: 1, solid: true },
  bathtub: { id: 'bathtub', name: '貓腳浴缸', icon: '🛁', price: 620, w: 2, d: 1, solid: true },
  piano: { id: 'piano', name: '小鋼琴', icon: '🎹', price: 980, w: 2, d: 1, solid: true },
  tv: { id: 'tv', name: '復古電視', icon: '📺', price: 540, w: 2, d: 1, solid: true },
  fireplace: { id: 'fireplace', name: '壁爐', icon: '🔥', price: 880, w: 2, d: 1, solid: true },
  fridge: { id: 'fridge', name: '薄荷冰箱', icon: '🧊', price: 480, w: 1, d: 1, solid: true },
  gramophone: { id: 'gramophone', name: '留聲機', icon: '🎶', price: 460, w: 1, d: 1, solid: true },
  clock: { id: 'clock', name: '貓耳落地鐘', icon: '🕰️', price: 430, w: 1, d: 1, solid: true },
  desk: { id: 'desk', name: '書桌', icon: '📝', price: 360, w: 2, d: 1, solid: true },
  dresser: { id: 'dresser', name: '貓耳梳妝台', icon: '💄', price: 400, w: 1, d: 1, solid: true },
  globe: { id: 'globe', name: '地球儀', icon: '🌍', price: 240, w: 1, d: 1, solid: true },
  easel: { id: 'easel', name: '畫架', icon: '🖼️', price: 260, w: 1, d: 1, solid: true },
  vase: { id: 'vase', name: '插花小桌', icon: '💐', price: 190, w: 1, d: 1, solid: true },
  cactus: { id: 'cactus', name: '仙人掌', icon: '🌵', price: 110, w: 1, d: 1, solid: true },
  rugPaw: { id: 'rugPaw', name: '貓掌地毯', icon: '🐾', price: 220, w: 2, d: 2, solid: false },
  rugStripe: { id: 'rugStripe', name: '條紋地毯', icon: '🟦', price: 200, w: 2, d: 2, solid: false },
  // 手作家具（不在商店販售）
  logStool: { id: 'logStool', name: '木頭凳', icon: '🌳', price: 0, w: 1, d: 1, solid: true },
  workbench: { id: 'workbench', name: '手作台', icon: '🔨', price: 0, w: 2, d: 1, solid: true },
  fruitBasket: { id: 'fruitBasket', name: '水果籃', icon: '🧺', price: 0, w: 1, d: 1, solid: true },
  clayPot: { id: 'clayPot', name: '陶土盆栽', icon: '🏺', price: 0, w: 1, d: 1, solid: true },
  sakuraLamp: { id: 'sakuraLamp', name: '櫻花燈', icon: '🌸', price: 0, w: 1, d: 1, solid: true },
  stoneLantern: { id: 'stoneLantern', name: '石燈籠', icon: '🏮', price: 0, w: 1, d: 1, solid: true },
  pineTree: { id: 'pineTree', name: '松果小樹', icon: '🌲', price: 0, w: 1, d: 1, solid: true },
  ironLamp: { id: 'ironLamp', name: '鐵藝立燈', icon: '🕯️', price: 0, w: 1, d: 1, solid: true },
  wreath: { id: 'wreath', name: '橡實花圈', icon: '🌰', price: 0, w: 1, d: 1, solid: false },
  // 居民大賽的冠軍獎盃（data/trophies.ts）：不賣，只能贏
  raceTrophy: { id: 'raceTrophy', name: '鈴喵海岸獎盃・普通', icon: '🏆', price: 0, w: 1, d: 1, solid: true },
  trophySeabreezeHard: { id: 'trophySeabreezeHard', name: '鈴喵海岸獎盃・困難', icon: '🏆', price: 0, w: 1, d: 1, solid: true },
  trophySeabreezeExpert: { id: 'trophySeabreezeExpert', name: '鈴喵海岸獎盃・專家', icon: '🏆', price: 0, w: 1, d: 1, solid: true },
  trophyMonacoNormal: { id: 'trophyMonacoNormal', name: '蒙地貓羅獎盃・普通', icon: '🏆', price: 0, w: 1, d: 1, solid: true },
  trophyMonacoHard: { id: 'trophyMonacoHard', name: '蒙地貓羅獎盃・困難', icon: '🏆', price: 0, w: 1, d: 1, solid: true },
  trophyMonacoExpert: { id: 'trophyMonacoExpert', name: '蒙地貓羅獎盃・專家', icon: '🏆', price: 0, w: 1, d: 1, solid: true },
  trophySpaNormal: { id: 'trophySpaNormal', name: '斯帕喵獎盃・普通', icon: '🏆', price: 0, w: 1, d: 1, solid: true },
  trophySpaHard: { id: 'trophySpaHard', name: '斯帕喵獎盃・困難', icon: '🏆', price: 0, w: 1, d: 1, solid: true },
  trophySpaExpert: { id: 'trophySpaExpert', name: '斯帕喵獎盃・專家', icon: '🏆', price: 0, w: 1, d: 1, solid: true },
  cloverFrame: { id: 'cloverFrame', name: '幸運草相框', icon: '🍀', price: 0, w: 1, d: 1, solid: true },
}

export const CATALOG_ORDER: FurnitureId[] = [
  'box', 'yarn', 'scratcher', 'plant', 'chair', 'rug', 'lamp', 'table', 'shelf', 'bed', 'sofa', 'tower', 'aquarium', 'stove',
  'kotatsu', 'beanbag', 'hammock', 'tent', 'tunnel', 'bathtub', 'piano', 'tv', 'fireplace', 'fridge',
  'gramophone', 'clock', 'desk', 'dresser', 'globe', 'easel', 'vase', 'cactus', 'rugPaw', 'rugStripe',
]
/** 家具店每天都有的（任務需要小廚房） */
export const STORE_ALWAYS: FurnitureId[] = ['stove']
/** 家具店輪替的：每天 8 樣，一週輪完整本型錄 */
export const STORE_WEEKLY = CATALOG_ORDER.filter((id) => !STORE_ALWAYS.includes(id))
export const STORE_PER_DAY = 8
export const GACHA_POOL: { id: FurnitureId; w: number }[] = [
  { id: 'yarn', w: 30 }, { id: 'box', w: 25 }, { id: 'fishpillow', w: 18 }, { id: 'catlamp', w: 15 }, { id: 'plant', w: 8 }, { id: 'luckycat', w: 4 },
]

export const WALLPAPERS = [
  { name: '奶油', hex: '#f4e6cf' },
  { name: '薄荷', hex: '#cfe8d8' },
  { name: '天空', hex: '#cfe0f0' },
  { name: '櫻花', hex: '#f3d3d8' },
  { name: '燕麥', hex: '#e3d6c0' },
]
export const FLOORS = [
  { name: '原木', hex: '#c99a6b' },
  { name: '胡桃', hex: '#8f6446' },
  { name: '灰磚', hex: '#b9b3aa' },
  { name: '青草', hex: '#a8c48a' },
]

/** 房屋等級：格子大小與擴建費用 */
export const HOME_LEVELS = [
  { size: 8, name: '小套房', cost: 0 },
  { size: 10, name: '溫馨小屋', cost: 5000 },
  { size: 12, name: '寬敞洋房', cost: 15000 },
]
export const homeSize = (lv: number) => HOME_LEVELS[Math.min(lv, HOME_LEVELS.length - 1)].size
