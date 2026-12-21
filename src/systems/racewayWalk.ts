// 賽車島上走路：整座島都能逛，可以走上賽道、從交叉橋上面或下面過、跨過輪胎牆
import { RACE_WADE, raceGroundY, raceShoreDist } from '../data/raceway'
import { TRACK, WALL } from './raceTrack'

/** 橋面兩側的範圍（和 TrackMesh 一致） */
const OUTER = WALL + 0.5
/** 交叉點前後多遠是空的橋洞（和 TrackMesh 的 OPEN 一致） */
const OPEN = 5.2
/** 輪胎牆的高度（貓咪會踩上去再下來） */
export const TIRE_H = 0.4
/** 一步最多能爬多高；再高就是牆 */
const CLIMB = 0.6

const RAISED = TRACK.pts.filter((p) => p.y > 0.02)
const LOW = TRACK.pts.filter((p) => p.y <= 0.3)

/** 離 (x, z) 最近的取樣點，以及橫向、縱向距離 */
function nearest(list: typeof TRACK.pts, x: number, z: number) {
  let best = list[0]
  let bd = Infinity
  for (const p of list) {
    const d = (p.x - x) ** 2 + (p.z - z) ** 2
    if (d < bd) {
      bd = d
      best = p
    }
  }
  return { p: best, lat: (x - best.x) * -best.tz + (z - best.z) * best.tx, along: (x - best.x) * best.tx + (z - best.z) * best.tz }
}
/** 輪胎牆的隆起 */
const tire = (lat: number) => TIRE_H * Math.max(0, 1 - ((Math.abs(lat) - WALL) / 0.55) ** 2)

/**
 * 走到 (x, z) 時腳下的高度；走不過去（海裡太深、橋的側牆、從橋上跳下去）回傳 null。
 * prevY 是上一步的高度：交叉橋那裡同一個位置有上下兩層，靠它決定是在橋上還是橋下。
 */
export function walkHeight(x: number, z: number, prevY: number): number | null {
  if (raceShoreDist(x, z) > RACE_WADE) return null
  const up = nearest(RAISED, x, z)
  if (Math.abs(up.lat) <= OUTER && Math.abs(up.along) < 0.6) {
    const deck = up.p.y + 0.03
    if (Math.abs(prevY - deck) < CLIMB + TIRE_H) return deck + tire(up.lat)
    // 橋洞底下可以穿過去；斜坡兩側是實心的牆
    return prevY < CLIMB && Math.abs(up.p.s - TRACK.crossing.sOver) < OPEN ? raceGroundY(x, z) + groundTire(x, z) : null
  }
  if (prevY > CLIMB + TIRE_H) return null // 在橋上：兩側當作欄杆，不能直接跳下去
  return raceGroundY(x, z) + groundTire(x, z)
}
function groundTire(x: number, z: number) {
  const low = nearest(LOW, x, z)
  return Math.abs(low.along) < 0.6 ? tire(low.lat) : 0
}

/** 腳步聲：路面和廣場是石頭，其他是草地和沙 */
export function onRoad(x: number, z: number) {
  return Math.abs(nearest(TRACK.pts, x, z).lat) < TRACK.halfWidth + 0.3
}
