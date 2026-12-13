import type { BuildingStyle } from '../scenes/common/Building'
import type { SceneId } from '../store/ui'

export interface BuildingDef {
  id: 'cafe' | 'store' | 'home'
  scene: SceneId
  name: string
  x: number
  z: number
  open: [number, number] | null // 營業時間（小時），null = 24 小時
  style: BuildingStyle
}

export const BUILDINGS: BuildingDef[] = [
  {
    id: 'cafe', scene: 'cafe', name: '貓咪咖啡廳', x: -7, z: -7, open: [7, 20],
    style: { w: 6, d: 5, h: 3.4, wall: '#f6e3c8', roof: '#b5654a', trim: '#8a5a44', door: '#7a4c36', sign: '咖啡廳', signBg: '#5a3b2e', signFg: '#ffe9c7', awning: ['#e8846b', '#fff4e6'] },
  },
  {
    id: 'store', scene: 'store', name: '喵喵便利商店', x: 7, z: -7, open: null,
    style: { w: 6, d: 5, h: 3.4, wall: '#ffffff', roof: '#5aa0c8', trim: '#3f7fa8', door: '#cfe8f4', sign: '便利商店', signBg: '#3f9a6a', signFg: '#ffffff', awning: ['#3f9a6a', '#ffffff'] },
  },
  {
    id: 'home', scene: 'home', name: '我的家', x: -8, z: 6, open: null,
    style: { w: 5, d: 4.4, h: 3.2, wall: '#fff3dc', roof: '#e89a8a', trim: '#b98a6a', door: '#8fc0a0', sign: '我的家', signBg: '#fff9ee', signFg: '#a0685a', chimney: true },
  },
]

export function isOpen(b: BuildingDef, hour: number) {
  if (!b.open) return true
  return hour >= b.open[0] && hour < b.open[1]
}

/** 從室內回到戶外時的出生點（門口外） */
export function doorSpawn(id: BuildingDef['id']): [number, number, number] {
  const b = BUILDINGS.find((q) => q.id === id)!
  return [b.x, b.z + b.style.d / 2 + 1.4, 0]
}
