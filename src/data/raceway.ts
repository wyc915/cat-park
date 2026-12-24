// 賽車島配置：x 往東、z 往南（靠鏡頭）。小鎮在東邊。賽道在另一個場景（比賽空間），島上只有廣場和小樂園
import type { Bounds } from '../scenes/common/types'
import { OUT_CAMS } from '../scenes/common/outdoor'
import { SEA_Y } from './island'

/**
 * 賽道中線的控制點（封閉曲線，順著陣列方向跑）：8 字形，中間有一座立體交叉橋。
 * 改編自 TUMFTM racetrack-database（https://github.com/TUMFTM/racetrack-database）的 Suzuka 中線，
 * 原始資料與這些改編後的點都以 LGPL-3.0 授權。修改這裡時，請同步更新 public/licenses/race-track.txt。
 */
export const RACE_CTRL: [number, number][] = [
  [44.9, -12.6], [47.5, -9.6], [50.1, -6.6], [52.7, -3.6], [55.3, -0.5], [57.9, 2.5], [60.5, 5.5], [63.1, 8.6],
  [65.7, 11.6], [68.3, 14.7], [70.8, 17.7], [73.4, 20.8], [76, 23.8], [78.5, 27], [80.3, 30.5], [80.5, 34.4],
  [78.3, 37.6], [74.6, 38.8], [70.9, 37.4], [68.2, 34.5], [65.7, 31.4], [62.9, 28.6], [59.3, 26.8], [55.6, 25.3],
  [52.6, 22.7], [50.6, 19.3], [48.5, 15.9], [45.5, 13.3], [41.7, 12], [38, 10.6], [35, 8], [33.9, 4.2],
  [34.2, 0.3], [34.4, -3.7], [33.1, -7.4], [30.2, -10], [26.3, -11], [22.4, -10.6], [18.7, -9.2], [15.5, -6.7],
  [12.7, -3.9], [9.5, -1.5], [6, 0.4], [2.4, 2.1], [-1.3, 3.7], [-5.1, 4.9], [-9, 5.2], [-12.6, 3.6],
  [-14.9, 0.4], [-15.7, -3.5], [-15.7, -7.5], [-15.3, -11.5], [-14.8, -15.4], [-14, -19.3], [-13.2, -23.2], [-13, -27.2],
  [-14.4, -30.9], [-17.6, -33], [-21.4, -32.1], [-23.9, -29.1], [-25.7, -25.5], [-27.7, -22.1], [-30.8, -19.6], [-34.7, -18.8],
  [-38.6, -19.6], [-42, -21.5], [-44.9, -24.3], [-47.9, -26.9], [-51.7, -28.2], [-55.6, -28.8], [-59.6, -29.6], [-63, -31.6],
  [-65.5, -34.7], [-67.7, -38], [-70.7, -40.5], [-74.6, -41.1], [-78.1, -39.4], [-79.8, -35.8], [-79, -32], [-76.6, -28.9],
  [-73.6, -26.2], [-70.7, -23.4], [-68.5, -20.1], [-66.8, -16.5], [-64.8, -13], [-62.2, -10], [-59.1, -7.5], [-55.6, -5.7],
  [-51.8, -4.3], [-48, -3.4], [-44, -3.1], [-40, -3.7], [-36.2, -4.9], [-32.4, -6], [-28.4, -6], [-24.6, -4.7],
  [-20.9, -3.3], [-17, -2.6], [-13, -2.8], [-9.1, -3.7], [-5.5, -5.4], [-2.9, -8.4], [-0.8, -11.8], [1.8, -14.8],
  [5, -17.2], [8.6, -18.7], [12.5, -19.9], [16.3, -20.9], [20.3, -21.5], [24.2, -22], [28.2, -22.3], [32.2, -21.8],
  [35.9, -20.4], [39.3, -18.3], [42.2, -15.6],
]

/** 島的中心、半寬、半深（圓角正方形）。東岸在 x ≈ 96，棧橋從那裡接回小鎮；南北中線就是等候區西門的步道 */
export const RACE_ISLAND = { cx: 70, cz: 12.45, hx: 26, hz: 26, r: 9 }

/** 離賽車島海岸線的距離：負的在岸上，正的在海裡（圓角正方形，邊緣微微起伏，比小鎮平緩，看得出是正方形） */
export function raceShoreDist(x: number, z: number) {
  const { cx, cz, hx, hz, r } = RACE_ISLAND
  const qx = Math.abs(x - cx) - hx + r
  const qz = Math.abs(z - cz) - hz + r
  const d = Math.hypot(Math.max(qx, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qz), 0) - r
  return d + Math.sin(x * 0.21 + 2) * 0.25 + Math.sin(z * 0.27 + 1) * 0.25 + Math.sin((x - z) * 0.11) * 0.15
}
/** 地面高度：靠海的沙灘慢慢往下斜，進到水裡更深 */
export function raceGroundY(x: number, z: number) {
  const d = raceShoreDist(x, z)
  if (d < -3.5) return 0
  return d < 0 ? SEA_Y * ((d + 3.5) / 3.5) : Math.max(-2.4, SEA_Y - d * 0.13)
}
/** 草地的邊界（離岸距離）；再往外是沙灘 */
export const RACE_LAWN = -6.5
/** 可以踩進水裡多遠 */
export const RACE_WADE = 1.2

/** 走回小鎮的觸發區 */
export const RACE_EXIT = { x: 95.2, z: 17, w: 5.8, d: 2.6 } // 走出等候區東邊的柵欄口、踏上棧橋就回小鎮
/** 等候區（石板廣場）的範圍；四周圍柵欄，西邊留出口通往小樂園，東邊接棧橋 */
export const RACE_PLAZA = { x0: 81.8, x1: 92, z0: 1.8, z1: 22.2 }
export const PLAZA_GATE = { z0: 11.45, z1: 13.45 } // 西邊出口：寬度對齊往樂園的花圃步道，柵欄兩頭貼著步道邊
export const PIER_GAP = { z0: 15.6, z1: 18.4 } // 東邊接棧橋的開口
/**
 * 舞台牆：等候區的西北角切成一面斜牆，正對斜角鏡頭；報名櫃台和頒獎台並排靠著它。
 * 按「往上」時貓會朝著鏡頭正前方走，剛好面向這兩座
 */
export const STAGE_YAW = Math.atan2(OUT_CAMS.diagonal[0], OUT_CAMS.diagonal[2])
const STAGE_Z = 8.1 // 斜牆從西邊柵欄的這裡開始
/** 斜牆有多長（到北邊柵欄為止） */
export const STAGE_L = (STAGE_Z - RACE_PLAZA.z0) / Math.sin(STAGE_YAW)
/** 沿著斜牆往右 side、離牆往前 front 的位置 */
export const stageAt = (side: number, front: number) => ({
  x: RACE_PLAZA.x0 + Math.cos(STAGE_YAW) * side + Math.sin(STAGE_YAW) * front,
  z: STAGE_Z - Math.sin(STAGE_YAW) * side + Math.cos(STAGE_YAW) * front,
})
/** 等候區的外框（少了西北角的五邊形），順時針從斜牆左端開始 */
export const PLAZA_EDGE: [number, number][] = [
  [RACE_PLAZA.x0, STAGE_Z], [stageAt(STAGE_L, 0).x, RACE_PLAZA.z0], [RACE_PLAZA.x1, RACE_PLAZA.z0], [RACE_PLAZA.x1, RACE_PLAZA.z1], [RACE_PLAZA.x0, RACE_PLAZA.z1],
]
/** 報名櫃台、頒獎台：[沿牆位置, 離牆距離]，都面向鏡頭（STAGE_YAW） */
const KIOSK_AT = [1.95, 1.1] as const
const PODIUM_AT = [6.7, 1.15] as const
export const RACE_KIOSK = stageAt(...KIOSK_AT)
export const RACE_PODIUM = stageAt(...PODIUM_AT)
/** 櫃台、頒獎台正前方 front 公尺、往右 side 公尺的位置 */
export const kioskFront = (front: number, side = 0) => stageAt(KIOSK_AT[0] + side, KIOSK_AT[1] + front)
export const podiumFront = (front: number, side = 0) => stageAt(PODIUM_AT[0] + side, PODIUM_AT[1] + front)
/** 展示的卡丁車：等候區正中間 */
export const RACE_SHOW = { x: (RACE_PLAZA.x0 + RACE_PLAZA.x1) / 2, z: 12.6 }
/** 等候區的長椅：椅背靠西邊柵欄，面向廣場 */
export const RACE_BENCHES: [number, number, number][] = [[82.7, 15.6, Math.PI / 2], [82.7, 19.2, Math.PI / 2]]
/** 從小鎮過來時站的位置（棧橋口，面向報名櫃台；一直往上走就到） */
export const RACE_ARRIVE: [number, number, number] = [91, 16.2, STAGE_YAW - Math.PI]
/** 走路範圍：整座島（實際邊界由海岸線決定，見 systems/racewayWalk.ts） */
const { cx: ICX, cz: ICZ, hx: IHX, hz: IHZ } = RACE_ISLAND
export const RACE_WALK: Bounds = { minX: ICX - IHX - 2, maxX: ICX + IHX + 2, minZ: ICZ - IHZ - 2, maxZ: ICZ + IHZ + 2 }
/** 島的中心（從這裡往外找海岸線） */
export const RACE_CENTER: [number, number] = [ICX, ICZ]

/**
 * 舊存檔：島縮小以前掉在地上的東西，現在可能在海裡。搬到廣場上（排成一排，不疊在一起）。
 * 只動 scene 是 'raceway' 的；回傳新的陣列（沒有要搬的就回傳原本那個）
 */
export function rehomeDrops<T extends { x: number; z: number; scene?: string }>(ground: T[]): T[] {
  let n = 0
  let moved = false
  const out = ground.map((g) => {
    if (g.scene !== 'raceway' || raceShoreDist(g.x, g.z) < RACE_LAWN) return g
    moved = true
    const k = n++
    return { ...g, x: RACE_PLAZA.x0 + 2 + (k % 6) * 1.1, z: RACE_PLAZA.z1 - 2 - Math.floor(k / 6) * 1.1 }
  })
  return moved ? out : ground
}

/** 小鎮這一側：北邊大道盡頭的拱門，以及回來時站的位置 */
export const TOWN_ARCH = { x: -27.6, z: -10 }
export const TOWN_RETURN: [number, number, number] = [-25.8, -10, Math.PI / 2]
