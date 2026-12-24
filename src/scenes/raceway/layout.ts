// 賽車島與比賽空間上大型設施的位置（場景與小地圖共用）
import { PLAZA_GATE } from '../../data/raceway'
import { WALL, type Track } from '../../systems/raceTrack'

/** 小樂園的圓形石板廣場：在等候區正西邊，出西門直直往左走就到正中心 */
export const FUN_PLAZA = { x: 65, z: (PLAZA_GATE.z0 + PLAZA_GATE.z1) / 2, r: 10.5 }
/** 樂園裡的位置：從廣場中心算起。高的（摩天輪、木馬）放北邊、矮攤位放南邊，鏡頭才看得到站在中心的貓；中間和東邊入口留空 */
const funAt = (x: number, z: number) => ({ x: x + FUN_PLAZA.x, z: z + FUN_PLAZA.z })
/** 摩天輪：放在樂園左後方 */
export const WHEEL = funAt(-7.5, -4)
/** 旋轉木馬、點心車、套圈圈 */
export const CAROUSEL = { ...funAt(4.4, -5), r: 3.3 }
export const CART = funAt(7, 4.6)
export const RINGTOSS = funAt(0.8, 6.2)
/** 拍照板在摩天輪南邊，正面朝鏡頭（斜角視角從東南往西北看），拍起來背景就是摩天輪 */
export const PHOTO_BOARD = funAt(-5.8, 6)
/** 主直線外側的看台，面向賽道；長 STAND_L */
export function standOf(t: Track) {
  const p = t.pts[Math.round((26 / t.length) * t.pts.length)]
  return { position: [p.x + p.tz * (WALL + 1.4), p.y, p.z - p.tx * (WALL + 1.4)] as [number, number, number], yaw: Math.atan2(-p.tz, p.tx) }
}
export const STAND_L = 17
