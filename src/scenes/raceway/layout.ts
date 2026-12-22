// 賽車島與比賽空間上大型設施的位置（場景與小地圖共用）
import { WALL, type Track } from '../../systems/raceTrack'

/**
 * 小樂園整組的位移：樂園裡各設施的位置寫成「原本的座標 + FUN_SHIFT」，彼此的相對位置不變。
 * 放在廣場西南邊，入口朝東北，步道從廣場西門走過去
 */
export const FUN_SHIFT = { x: 65.9, z: -4.7 }
export const funAt = (x: number, z: number) => ({ x: x + FUN_SHIFT.x, z: z + FUN_SHIFT.z })
/** 摩天輪：放在樂園最左後方，不擋住從步道走進來的路 */
export const WHEEL = funAt(-1.5, 29.5)
/** 小樂園的圓形石板廣場、旋轉木馬、點心車、套圈圈 */
export const FUN_PLAZA = { ...funAt(6, 33.5), r: 10 }
export const CAROUSEL = { ...funAt(7, 37.5), r: 3.3 }
export const CART = funAt(14, 38.5)
export const RINGTOSS = funAt(13, 31)
/** 拍照板在摩天輪南邊，正面朝鏡頭（斜角視角從東南往西北看），拍起來背景就是摩天輪 */
export const PHOTO_BOARD = funAt(2, 41.5)
/** 主直線外側的看台，面向賽道；長 STAND_L */
export function standOf(t: Track) {
  const p = t.pts[Math.round((26 / t.length) * t.pts.length)]
  return { position: [p.x + p.tz * (WALL + 1.4), p.y, p.z - p.tx * (WALL + 1.4)] as [number, number, number], yaw: Math.atan2(-p.tz, p.tx) }
}
export const STAND_L = 17
