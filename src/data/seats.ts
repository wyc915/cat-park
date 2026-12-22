import type { SceneKey } from './npcs'

/** 店裡可以坐的位子與桌椅組（座標是室內地面；貓面向 +z 時 yaw = 0） */
export interface ShopSeat {
  id: string
  x: number
  z: number
  y: number // 坐下時貓的高度（椅面）
  yaw: number
  /** 互動點往座位前方挪多遠（靠牆的長椅、沙發比較深，站在前面才點得到） */
  front?: number
}
export interface TableSet {
  x: number
  z: number
  /** 圓桌半徑；方桌改用 w、d */
  r: number
  w?: number
  d?: number
  seats: ShopSeat[]
}

export const STOOL_Y = 0.42
export const CHAIR_Y = 0.36

/** 一張桌子配兩張椅子：都面向桌子 */
function set(id: string, x: number, z: number, at: [number, number][], o: { r?: number; w?: number; d?: number; y?: number } = {}): TableSet {
  return { x, z, r: o.r ?? 0.4, w: o.w, d: o.d, seats: at.map(([sx, sz], i) => ({ id: `${id}-${i + 1}`, x: sx, z: sz, y: o.y ?? STOOL_Y, yaw: Math.atan2(x - sx, z - sz) })) }
}
/** 前場的兩組：左右各一，中間留走道給門口 */
const LEFT_AT = { x: -2.15, z: 1.25 }
const RIGHT_AT = { x: 2.15, z: 0.95 }
const front = (id: string, o: Parameters<typeof set>[4] = {}, left = LEFT_AT): TableSet[] => [
  set(`${id}-2`, left.x, left.z, [[left.x - 0.78, left.z + 0.1], [left.x + 0.78, left.z - 0.1]], o),
  set(`${id}-3`, RIGHT_AT.x, RIGHT_AT.z, [[RIGHT_AT.x - 0.78, RIGHT_AT.z + 0.1], [RIGHT_AT.x + 0.74, RIGHT_AT.z - 0.1]], o),
]

/** 有桌椅的店：一律 3 組，每張椅子都能坐 */
export const TABLE_SETS: Partial<Record<SceneKey, TableSet[]>> = {
  cafe: [set('cafe-1', -2.15, -1.25, [[-1.6, -0.6], [-2.72, -1.05], [-1.5, -2.05]], { r: 0.38 }), ...front('cafe', { r: 0.38 })],
  restaurant: [
    set('restaurant-1', -2.3, -1.2, [[-2.3, -1.85], [-2.3, -0.55]], { w: 0.85, d: 0.7, y: CHAIR_Y }),
    ...front('restaurant', { w: 0.85, d: 0.7, y: CHAIR_Y }),
  ],
  // 第一組是窗邊的單人沙發＋蘑菇燈小桌，再配一張凳子
  bar: [set('bar-1', -2.05, -1.55, [[-2.66, -0.8], [-1.25, -1.0]], { r: 0.3 }), ...front('bar', { r: 0.38 }, { x: -2.15, z: 1.4 })],
  bakery: [set('bakery-1', -2.5, -0.6, [[-2.95, -0.1], [-2.0, -0.05]], { r: 0.36 }), ...front('bakery', { r: 0.36 }, { x: -2.15, z: 1.35 })],
  sweets: [set('sweets-1', -2.4, -1.0, [[-2.85, -0.35], [-1.9, -0.4]], { r: 0.42 }), ...front('sweets', { r: 0.42 })],
  library: [set('library-1', -2.15, 0.05, [[-1.4, 0.05], [-2.88, -0.05]]), ...front('library', {}, { x: -2.15, z: 1.6 })],
}
/** 咖啡廳第一組：一張凳子＋窗邊 L 形卡座的兩個位子（卡座由店家自己畫） */
export const BOOTH = ['cafe-1-2', 'cafe-1-3']
/** 酒吧的單人沙發椅面和朝向跟凳子不同 */
Object.assign(TABLE_SETS.bar![0].seats[0], { y: 0.4, yaw: 0.75, front: 0.3 })

/** 桌椅組以外也能坐的地方：吧台凳、長椅、沙發 */
export const EXTRA_SEATS: Partial<Record<SceneKey, ShopSeat[]>> = {
  bar: [
    { id: 'bar-stool-1', x: 1.3, z: -0.85, y: 0.43, yaw: Math.PI },
    { id: 'bar-stool-2', x: 2.05, z: -0.85, y: 0.43, yaw: Math.PI },
  ],
  sweets: [{ id: 'sweets-bench', x: 2.3, z: -2.05, y: 0.37, yaw: 0, front: 0.3 }],
  store: [{ id: 'store-bench', x: -2.82, z: 0.0, y: 0.37, yaw: Math.PI / 2, front: 0.3 }],
  clinic: [{ id: 'clinic-bench', x: -2.82, z: 0.38, y: 0.37, yaw: Math.PI / 2, front: 0.3 }],
  observatory: [{ id: 'observatory-stool', x: -2.82, z: -0.3, y: 0.38, yaw: Math.PI / 2, front: 0.3 }],
  furniture: [{ id: 'furniture-sofa', x: -2.66, z: 0.1, y: 0.36, yaw: Math.PI / 2, front: 0.3 }],
}

export const seatsIn = (scene: SceneKey): ShopSeat[] => [...(TABLE_SETS[scene] ?? []).flatMap((t) => t.seats), ...(EXTRA_SEATS[scene] ?? [])]
