export type FurnitureId =
  | 'bed' | 'box' | 'rug' | 'tower' | 'sofa' | 'table' | 'chair' | 'plant' | 'lamp' | 'shelf' | 'scratcher' | 'yarn'
  | 'stove' | 'luckycat' | 'fishpillow' | 'catlamp' | 'xmasTree' | 'aquarium'
  | 'logStool' | 'workbench' | 'fruitBasket' | 'clayPot' | 'sakuraLamp' | 'stoneLantern' | 'pineTree' | 'ironLamp' | 'wreath' | 'cloverFrame'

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
  cloverFrame: { id: 'cloverFrame', name: '幸運草相框', icon: '🍀', price: 0, w: 1, d: 1, solid: true },
}

export const CATALOG_ORDER: FurnitureId[] = ['box', 'yarn', 'scratcher', 'plant', 'chair', 'rug', 'lamp', 'table', 'shelf', 'bed', 'sofa', 'tower', 'aquarium', 'stove']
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
