// 賽車島上大型設施的位置（場景與小地圖共用）
import { TRACK, WALL } from '../../systems/raceTrack'

/** 摩天輪 */
export const WHEEL = { x: 12, z: 33 }
/** 主直線外側的看台，面向賽道；長 STAND_L */
export const STAND = (() => {
  const p = TRACK.pts[Math.round((26 / TRACK.length) * TRACK.pts.length)]
  return { position: [p.x + p.tz * (WALL + 1.4), 0, p.z - p.tx * (WALL + 1.4)] as [number, number, number], yaw: Math.atan2(-p.tz, p.tx) }
})()
export const STAND_L = 17
