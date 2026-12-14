import type { BuildingStyle } from '../scenes/common/Building'
import type { SceneId } from '../store/ui'
import { inRange } from './npcs'

export interface BuildingDef {
  id: string
  scene: SceneId
  name: string
  x: number
  z: number
  open: [number, number] | null // 營業時間（小時，可跨午夜），null = 24 小時
  style: BuildingStyle
}

const shop = (wall: string, roof: string, trim: string, door: string, sign: string, signBg: string, signFg: string, awning?: [string, string]): BuildingStyle => ({
  w: 6, d: 5, h: 3.4, wall, roof, trim, door, sign, signBg, signFg, awning,
})

export const BUILDINGS: BuildingDef[] = [
  // 北一排
  { id: 'furniture', scene: 'furniture', name: '木木家具', x: -19, z: -7, open: [9, 19], style: shop('#efe0c8', '#7a9a5a', '#6a5040', '#a87a52', '家具', '#6a5040', '#fff1d6', ['#7a9a5a', '#f4ecd8']) },
  { id: 'cafe', scene: 'cafe', name: '貓咪咖啡廳', x: -7, z: -7, open: [7, 20], style: shop('#f6e3c8', '#b5654a', '#8a5a44', '#7a4c36', '咖啡廳', '#5a3b2e', '#ffe9c7', ['#e8846b', '#fff4e6']) },
  { id: 'store', scene: 'store', name: '喵喵便利商店', x: 7, z: -7, open: null, style: shop('#ffffff', '#5aa0c8', '#3f7fa8', '#cfe8f4', '便利商店', '#3f9a6a', '#ffffff', ['#3f9a6a', '#ffffff']) },
  { id: 'boutique', scene: 'boutique', name: '妮妮服飾', x: 19, z: -7, open: [10, 20], style: shop('#fbe4ea', '#d97a9a', '#a85a74', '#f2c0cf', '服飾', '#d97a9a', '#ffffff', ['#f2a7bd', '#ffffff']) },
  // 北二排
  { id: 'restaurant', scene: 'restaurant', name: '大福食堂', x: -14, z: -19, open: [11, 21], style: shop('#f4ead8', '#c9563c', '#7a4030', '#8a4a34', '食堂', '#c9563c', '#fff3e0', ['#c9563c', '#fff3e0']) },
  { id: 'supermarket', scene: 'supermarket', name: '貓貓超市', x: 0, z: -19, open: [8, 22], style: { ...shop('#fff8e6', '#e8a03a', '#b07a2a', '#d7ecf5', '超市', '#e8a03a', '#ffffff', ['#e8a03a', '#ffffff']), w: 8 } },
  { id: 'bar', scene: 'bar', name: '月光酒吧', x: 14, z: -19, open: [19, 3], style: shop('#4a4560', '#2e2a40', '#8a7ab0', '#6a5a8a', '酒吧', '#2e2a40', '#ffd56b') },
  // 南一排
  { id: 'library', scene: 'library', name: '小鎮圖書館', x: -19, z: 7, open: [9, 20], style: shop('#e6dccb', '#5a6a8a', '#4a4a5a', '#6a5040', '圖書館', '#4a4a5a', '#f0e6d0') },
  { id: 'home', scene: 'home', name: '我的家', x: -8, z: 6, open: null, style: { w: 5, d: 4.4, h: 3.2, wall: '#fff3dc', roof: '#e89a8a', trim: '#b98a6a', door: '#8fc0a0', sign: '我的家', signBg: '#fff9ee', signFg: '#a0685a', chimney: true } },
  { id: 'post', scene: 'post', name: '郵局', x: 7, z: 7, open: [8, 17], style: shop('#fff4e0', '#d9534f', '#9a3a36', '#d9534f', '郵局', '#d9534f', '#ffffff', ['#d9534f', '#ffffff']) },
  { id: 'salon', scene: 'salon', name: '剪剪沙龍', x: 19, z: 7, open: [10, 19], style: shop('#e8f2f0', '#5ab0a0', '#3a8070', '#bfe3dc', '沙龍', '#3a8070', '#ffffff', ['#5ab0a0', '#ffffff']) },
  // 南二排
  { id: 'museum', scene: 'museum', name: '小鎮博物館', x: -14, z: 20, open: [9, 18], style: { ...shop('#ece6da', '#8a8478', '#6a645a', '#8a6a4a', '博物館', '#6a645a', '#fff6e0'), w: 7 } },
  { id: 'townhall', scene: 'townhall', name: '鎮公所', x: 0, z: 20, open: [8, 20], style: { ...shop('#f2ead8', '#4a7a5a', '#3a5a44', '#8a6a4a', '鎮公所', '#3a5a44', '#fff6e0'), w: 7 } },
]

export function isOpen(b: BuildingDef, hour: number) {
  if (!b.open) return true
  return inRange(hour, b.open[0], b.open[1])
}

export function buildingOf(scene: SceneId) {
  return BUILDINGS.find((b) => b.scene === scene)
}

/** 從室內回到戶外時的出生點（門口外） */
/** 小鎮上的建築縮小比例（室內大小不變） */
export const BUILDING_SCALE = 0.62
export const footW = (b: { style: { w: number } }) => b.style.w * BUILDING_SCALE
export const footD = (b: { style: { d: number } }) => b.style.d * BUILDING_SCALE

export function doorSpawn(id: string): [number, number, number] {
  const b = BUILDINGS.find((q) => q.id === id)!
  return [b.x, b.z + footD(b) / 2 + 1.6, 0]
}
