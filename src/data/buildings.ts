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

// Dimensions also drive collision and door triggers. Keep all entrances centred.
function miniature(w:number,d:number,h:number,wall:string,roof:string,door:string,icon:BuildingIcon,stripe?:string): BuildingStyle {
  return {w,d,h,wall,roof,door,icon,trim:'#ffebcf',miniature:true,awning:stripe?[stripe,'#fff4e1']:undefined}
}

export const BUILDINGS: BuildingDef[] = [
  // 北邊一排（面向北邊大道）
  { id: 'furniture', scene: 'furniture', name: '木木家具', x: -20, z: -15.25, open: [9, 19], style: shop('#f3e6d1', '#a9c08a', '#b98a62', 'chair', undefined, { w: 6.4, roofType: 'barn', doorStyle: 'barn', extras: ['planks'] }) },
  { id: 'cafe', scene: 'cafe', name: '貓咪咖啡廳', x: -22, z: -4.8, open: [7, 20], style: miniature(6,5,3.85,'#f69e85','#91b99b','#bf8152','cup','#94bd86') },
  { id: 'store', scene: 'store', name: '喵喵便利商店', x: 7, z: -4.8, open: null, style: miniature(6,5,3.6,'#ffdeaf','#99bf7f','#a0c2cc','basket') },
  { id: 'boutique', scene: 'boutique', name: '妮妮服飾', x: 22, z: -4.8, open: [10, 20], style: miniature(6,5,4.35,'#a2bdeb','#839bd6','#849cd4','hanger','#fff0dc') },
  { id: 'restaurant', scene: 'restaurant', name: '大福食堂', x: -7, z: -15.25, open: [11, 21], style: shop('#f8eadb', '#e58f6e', '#b07055', 'bowl', undefined, { roofType: 'mansard', extras: ['noren'] }) },
  { id: 'supermarket', scene: 'supermarket', name: '貓貓超市', x: 7, z: -15.25, open: [8, 22], style: miniature(8,5,3.9,'#ffc37b','#a4c083','#ae734d','fruit','#a5bf79') },
  { id: 'bar', scene: 'bar', name: '月光酒吧', x: 20, z: -15.25, open: [19, 3], style: shop('#7a7ca3', '#4b4e7a', '#3e4066', 'moon', undefined, { trim: '#efe2b8', badge: '#3e4066', flowers: false, roofType: 'flat', doorStyle: 'double', extras: ['lanterns'] }) },
  { id: 'library', scene: 'library', name: '小鎮圖書館', x: -7, z: -4.8, open: [9, 20], style: miniature(6,5,5,'#a7aee7','#808ec8','#9a81bf','book') },
  { id: 'home', scene: 'home', name: '我的家', x: -24, z: 4.94, open: null, style: miniature(5,4.4,3.65,'#ffe1b7','#f58177','#9296d1','home') },
  { id: 'post', scene: 'post', name: '郵局', x: 7, z: 4.75, open: [8, 17], style: miniature(6,5,4,'#ffcb64','#ffd36f','#bc8054','letter') },
  { id: 'salon', scene: 'salon', name: '剪剪沙龍', x: 22, z: 4.75, open: [10, 19], style: miniature(6,5,4,'#d2a6e8','#c492de','#f47d80','scissors','#ff879e') },
  { id: 'bakery', scene: 'bakery', name: '麥麥麵包坊', x: -13.5, z: -15.25, open: [6, 15], style: miniature(5.4,5,3.95,'#ff9ba7','#f87491','#e5ae76','bread','#ff7893') },
  { id: 'photo', scene: 'photo', name: '閃閃照相館', x: -26, z: -15.25, open: [9, 19], style: shop('#f7e3dc', '#d9776a', '#5d6a7a', 'camera', ['#e9786a', C], { w: 5, extras: ['tripod'] }) },
  { id: 'clinic', scene: 'clinic', name: '白白貓咪診所', x: 26, z: -15.25, open: [8, 20], style: shop('#f7fbfb', '#9cc9e8', '#8fc4f0', 'cross', undefined, { w: 5, roofType: 'hip', extras: ['clinic'] }) },
  // 北邊小山丘
  { id: 'observatory', scene: 'observatory', name: '星空天文台', x: 0, z: -20.5, open: [18, 3], style: miniature(5,5,3.5,'#c49ae2','#cb9dea','#a879cf','star') },
  { id: 'sweets', scene: 'sweets', name: '薄荷冰淇淋', x: 13.5, z: -15.25, open: [11, 21], style: shop('#eaf7f1', '#8fd3c0', '#f4a3b4', 'icecream', ['#a8e0cc', C], { w: 5.4, roofType: 'round', extras: ['cone'] }) },
  { id: 'florist', scene: 'florist', name: '小葵花店', x: -7, z: 4.75, open: [8, 18], style: miniature(6.2,5,3.8,'#9cdbb0','#86c99e','#e2af75','flower','#8ed4a4') },
  // 運河南岸
  { id: 'museum', scene: 'museum', name: '小鎮博物館', x: -15, z: 23.5, open: [9, 18], style: shop('#f1ece3', '#dcd3c6', '#6f8fc4', 'telescope', undefined, { w: 7, dome: '#8fb4dc' }) },
  { id: 'greenhouse', scene: 'greenhouse', name: '玻璃溫室', x: -24, z: 23.5, open: [7, 18], style: shop('#e2f3ec', '#c4e8d8', '#7fbf68', 'leaf', undefined, { roofType: 'steep', windows: 'wide', doorStyle: 'double', extras: ['glass'] }) },
  { id: 'tackle', scene: 'tackle', name: '阿漁釣具昆蟲屋', x: 23.5, z: 31.5, open: [6, 18], style: shop('#e2cfae', '#5f9e8f', '#7a5a40', 'fish', ['#6fa8d6', C], { w: 5, extras: ['nets'] }) },
  { id: 'bath', scene: 'bath', name: '暖暖澡堂', x: 24, z: 23.5, open: [14, 2], style: shop('#f6ead8', '#5f8fb0', '#5f7fb0', 'bath', undefined, { w: 6.4, roofType: 'hip', extras: ['noren', 'steam'] }) },
  { id: 'townhall', scene: 'townhall', name: '鎮公所', x: 0, z: 23.5, open: [8, 20], style: miniature(7,5,5.25,'#ffd599','#98b683','#b4744f','clock') },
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
