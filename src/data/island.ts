// 小島地形：北邊是山，東、西、南是沙灘和海。只有南邊的沙灘可以走
import type { Bounds } from '../scenes/common/types'
import { BOUNDS } from './townMap'

/** 玩家可以走的範圍：小鎮 ＋ 南邊沙灘（踩得到淺水） */
export const PLAY_BOUNDS: Bounds = { ...BOUNDS, maxZ: 50 }

/** 海平面高度 */
export const SEA_Y = -0.24
/** 海岸線（圓角長方形）。北邊是山，海岸在畫面外 */
const SHORE = { minX: -34.5, maxX: 34.5, minZ: -72, maxZ: 47.5, r: 11 }

/** 離海岸線的距離：負的在岸上，正的在海裡 */
export function shoreDist(x: number, z: number) {
  const cx = (SHORE.minX + SHORE.maxX) / 2
  const cz = (SHORE.minZ + SHORE.maxZ) / 2
  const qx = Math.abs(x - cx) - (SHORE.maxX - SHORE.minX) / 2 + SHORE.r
  const qz = Math.abs(z - cz) - (SHORE.maxZ - SHORE.minZ) / 2 + SHORE.r
  const d = Math.hypot(Math.max(qx, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qz), 0) - SHORE.r
  return d + Math.sin(x * 0.33 + 1) * 0.35 + Math.sin(z * 0.29) * 0.4 + Math.sin((x + z) * 0.13) * 0.35
}

/** 地面高度：沙灘靠海的地方慢慢往下斜，進到水裡更深一點 */
export function groundY(x: number, z: number) {
  const d = shoreDist(x, z)
  if (d < -3.5) return 0
  return d < 0 ? SEA_Y * ((d + 3.5) / 3.5) : Math.max(-2.4, SEA_Y - d * 0.13)
}

/** 南邊的小鎮入口（圍籬缺口的中心與寬度） */
export const GATE = { x: 0, z: BOUNDS.maxZ, w: 3.4 }

/** 海灘躺椅（附陽傘），面向大海 */
export const LOUNGERS: [number, number, string][] = [
  [-12.5, 41.2, '#ee8a78'], [-8.5, 41.6, '#f5c84f'], [8.5, 41.6, '#8fd3c0'], [12.5, 41.2, '#8fb4dc'],
]
/** 椰子樹：[x, z, 大小]（只有 |x| < 28 而且在南邊的走得到） */
export const PALMS: [number, number, number][] = [
  [-4.6, 38.6, 1], [4.8, 38.8, 1.1], [-19, 39.4, 1.15], [18.5, 39.2, 1], [-25.6, 41, 0.95], [25.4, 40.6, 1.1],
  [-31, 31, 1], [-31.2, 4.5, 1.1], [-30.6, -15.5, 0.95], [31.2, 29, 1.05], [31, 2, 1], [30.8, -16.5, 1.1],
]
/** 擋住沙灘兩側的礁石：[x, z, 大小] */
export const REEF: [number, number, number][] = [-1, 1].flatMap((s) =>
  ([[29.2, 37.6, 1.1], [29.5, 39.9, 1.35], [29.2, 42.3, 1.15], [29.6, 44.7, 1.4], [29.1, 47, 1.1], [29.5, 49.1, 1.2]] as const).map(([x, z, r]): [number, number, number] => [s * x, z, r]),
)

/** 海釣點：岸邊任何一處都能釣，共用三片水域的魚 */
export const SEA_SPOTS = [-17, 0, 17].map((x, i) => ({ id: `sea${i + 1}`, x, z: 52.6, r: 1.7, sx: 4, y: SEA_Y, sea: true }))
export const SEA_STANDS = [-7.5, -4.5, -1.5, 1.5, 4.5, 7.5]
export const SEA_STAND_Z = 48.4

/** 每天會沖上岸的東西可能出現的位置 */
export const BEACH_SPOTS: [number, number][] = [
  [-24, 43.5], [-21.5, 38.4], [-16, 42.6], [-14.6, 38.2], [-5.6, 42.4], [-2.6, 40], [2.8, 42.8], [6.2, 40.4],
  [15.4, 42.8], [15.6, 38], [21.8, 43], [23, 38.4], [-10.4, 44.2], [10.6, 44],
]
