export type FurnitureId =
  | 'bed' | 'box' | 'rug' | 'tower' | 'sofa' | 'table' | 'chair' | 'plant' | 'lamp' | 'shelf' | 'scratcher' | 'yarn'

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
}

export const CATALOG_ORDER: FurnitureId[] = ['box', 'yarn', 'scratcher', 'plant', 'chair', 'rug', 'lamp', 'table', 'shelf', 'bed', 'sofa', 'tower']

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

export const HOME_GRID = 8 // 8x8 格
