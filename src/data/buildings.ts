import type { BuildingIcon, BuildingStyle } from '../scenes/common/Building'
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

const C = '#fffaf0' // 奶油白飾邊
const shop = (wall: string, roof: string, door: string, icon: BuildingIcon, awning?: [string, string], extra: Partial<BuildingStyle> = {}): BuildingStyle => ({
  w: 6, d: 5, h: 4, wall, roof, trim: C, door, icon, awning, ...extra,
})

export const BUILDINGS: BuildingDef[] = [
  // 北邊一排（面向北邊大道）
  { id: 'furniture', scene: 'furniture', name: '木木家具', x: -20, z: -15.25, open: [9, 19], style: shop('#f3e6d1', '#a9c08a', '#b98a62', 'chair', undefined, { w: 6.4, roofType: 'barn', doorStyle: 'barn', extras: ['planks'] }) },
  { id: 'cafe', scene: 'cafe', name: '貓咪咖啡廳', x: -7, z: -4.8, open: [7, 20], style: shop('#f6e2c9', '#d98a6c', '#a8735a', 'cup', ['#ec9a86', C], { extras: ['terrace'] }) },
  { id: 'store', scene: 'store', name: '喵喵便利商店', x: 7, z: -4.8, open: null, style: shop('#f5f8f2', '#8fc4cf', '#a9d6dd', 'basket', ['#8fcfb0', C], { h: 3.6, roofType: 'flat', windows: 'wide', doorStyle: 'double', flowers: false, extras: ['ac'] }) },
  { id: 'boutique', scene: 'boutique', name: '妮妮服飾', x: 22, z: -4.8, open: [10, 20], style: shop('#fbe7ea', '#e7a2b6', '#f0b8c6', 'hanger', ['#f2b3c3', C], { h: 4.4, extras: ['turret'] }) },
  { id: 'restaurant', scene: 'restaurant', name: '大福食堂', x: -7, z: -15.25, open: [11, 21], style: shop('#f8eadb', '#e58f6e', '#b07055', 'bowl', undefined, { roofType: 'mansard', extras: ['noren'] }) },
  { id: 'supermarket', scene: 'supermarket', name: '貓貓超市', x: 7, z: -15.25, open: [8, 22], style: shop('#f7f0db', '#9ccc8a', '#c6e3b8', 'fruit', ['#9ccc8a', C], { w: 8, h: 3.7, roofType: 'flat', windows: 'wide', doorStyle: 'double', flowers: false, extras: ['crates'] }) },
  { id: 'bar', scene: 'bar', name: '月光酒吧', x: 20, z: -15.25, open: [19, 3], style: shop('#7a7ca3', '#4b4e7a', '#3e4066', 'moon', undefined, { trim: '#efe2b8', badge: '#3e4066', flowers: false, roofType: 'flat', doorStyle: 'double', extras: ['lanterns'] }) },
  { id: 'library', scene: 'library', name: '小鎮圖書館', x: -22, z: -4.8, open: [9, 20], style: shop('#efe7da', '#8f95cf', '#7a72a8', 'book', undefined, { h: 5.4, roofType: 'steep', extras: ['upper', 'columns'] }) },
  { id: 'home', scene: 'home', name: '我的家', x: -24, z: 4.94, open: null, style: { w: 5, d: 4.4, h: 3.8, wall: '#f8ecda', roof: '#ec8f7c', trim: C, door: '#8cc5b0', icon: 'home', chimney: true } },
  { id: 'post', scene: 'post', name: '郵局', x: 7, z: 4.75, open: [8, 17], style: shop('#fbe8b5', '#e9967e', '#e9967e', 'letter', undefined, { roofType: 'hip', extras: ['mailbox'] }) },
  { id: 'salon', scene: 'salon', name: '剪剪沙龍', x: 22, z: 4.75, open: [10, 19], style: shop('#e4f3ef', '#7fc3b4', '#f6d2d8', 'scissors', ['#7fc3b4', C], { roofType: 'round', extras: ['pole'] }) },
  { id: 'bakery', scene: 'bakery', name: '麥麥麵包坊', x: -13.5, z: -15.25, open: [6, 15], style: shop('#fbecd2', '#c98a4e', '#9a6a44', 'bread', ['#f0c27a', C], { w: 5.4, chimney: true, extras: ['breads'] }) },
  { id: 'photo', scene: 'photo', name: '閃閃照相館', x: -26, z: -15.25, open: [9, 19], style: shop('#f7e3dc', '#d9776a', '#5d6a7a', 'camera', ['#e9786a', C], { w: 5, extras: ['tripod'] }) },
  { id: 'clinic', scene: 'clinic', name: '白白貓咪診所', x: 26, z: -15.25, open: [8, 20], style: shop('#f7fbfb', '#9cc9e8', '#8fc4f0', 'cross', undefined, { w: 5, roofType: 'hip', extras: ['clinic'] }) },
  // 北邊小山丘
  { id: 'observatory', scene: 'observatory', name: '星空天文台', x: 0, z: -20.5, open: [18, 3], style: shop('#e8e6f2', '#5c6a9a', '#3c4a6b', 'star', undefined, { w: 5, h: 3.2, roofType: 'flat', flowers: false, extras: ['observatory'] }) },
  { id: 'sweets', scene: 'sweets', name: '薄荷冰淇淋', x: 13.5, z: -15.25, open: [11, 21], style: shop('#eaf7f1', '#8fd3c0', '#f4a3b4', 'icecream', ['#a8e0cc', C], { w: 5.4, roofType: 'round', extras: ['cone'] }) },
  { id: 'florist', scene: 'florist', name: '小葵花店', x: -7, z: 4.75, open: [8, 18], style: shop('#eef6e6', '#f2a7b6', '#8cc5b0', 'flower', undefined, { w: 6.2, roofType: 'steep', extras: ['flowerstand'] }) },
  // 運河南岸
  { id: 'museum', scene: 'museum', name: '小鎮博物館', x: -15, z: 23.5, open: [9, 18], style: shop('#f1ece3', '#dcd3c6', '#6f8fc4', 'telescope', undefined, { w: 7, dome: '#8fb4dc' }) },
  { id: 'greenhouse', scene: 'greenhouse', name: '玻璃溫室', x: -24, z: 23.5, open: [7, 18], style: shop('#e2f3ec', '#c4e8d8', '#7fbf68', 'leaf', undefined, { roofType: 'steep', windows: 'wide', doorStyle: 'double', extras: ['glass'] }) },
  { id: 'tackle', scene: 'tackle', name: '阿漁釣具昆蟲屋', x: 23.5, z: 31.5, open: [6, 18], style: shop('#e2cfae', '#5f9e8f', '#7a5a40', 'fish', ['#6fa8d6', C], { w: 5, extras: ['nets'] }) },
  { id: 'bath', scene: 'bath', name: '暖暖澡堂', x: 24, z: 23.5, open: [14, 2], style: shop('#f6ead8', '#5f8fb0', '#5f7fb0', 'bath', undefined, { w: 6.4, roofType: 'hip', extras: ['noren', 'steam'] }) },
  { id: 'townhall', scene: 'townhall', name: '鎮公所', x: 0, z: 23.5, open: [8, 20], style: shop('#f4ecdc', '#9cbf98', '#a8805e', 'clock', undefined, { w: 7, tower: true }) },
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
