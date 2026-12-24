// 黏土大地圖的版面：世界座標 → 圖上的位置。東西向等比例，南北向分段拉開，才放得下大大的房子和名牌
export const MAP_W = 1000
export const MAP_H = 1440
const X0 = -30
const X1 = 30
/** [世界 z, 圖上 y]，由北到南 */
const ROWS: [number, number][] = [
  [-24.5, 90], [-19, 215], [-13.7, 285], [-11.6, 363], [-8.4, 407], [-3.25, 530], [0, 618], [3.2, 655], [6.3, 737],
  [8.4, 811], [11.6, 855], [15.4, 893], [18.6, 953], [25.05, 1086], [26.9, 1164], [28.4, 1190], [33.05, 1266], [36.5, 1342], [47.5, 1398], [52, 1440],
]
export const mapX = (x: number) => Math.min(MAP_W - 12, Math.max(12, ((x - X0) / (X1 - X0)) * MAP_W))
/** 分段線性：沿著表格 [世界座標, 圖上位置] 走，兩頭不超出去 */
const along = (t: [number, number][], v: number) => {
  if (v <= t[0][0]) return t[0][1]
  for (let i = 1; i < t.length; i++) {
    const [v1, p1] = t[i]
    const [v0, p0] = t[i - 1]
    if (v <= v1) return p0 + ((v - v0) / (v1 - v0)) * (p1 - p0)
  }
  return t[t.length - 1][1]
}
export const mapY = (z: number) => along(ROWS, z)

// 賽車島：正方形的圖，島也是正方形；小樂園和等候區放大一點，空草地縮小
export const RACE_H = 1000
const RACE_COLS: [number, number][] = [[40, 12], [44, 45], [50.5, 135], [54.5, 165], [75.5, 645], [81.8, 716], [92, 905], [96, 955], [100, 988]]
const RACE_ROWS: [number, number][] = [[-17.5, 12], [-13.55, 45], [-7.05, 130], [1.8, 215], [5, 296], [10, 456], [12.45, 512], [17, 622], [22.95, 765], [31.95, 870], [38.45, 955], [42.4, 988]]
export const raceX = (x: number) => along(RACE_COLS, x)
export const raceY = (z: number) => along(RACE_ROWS, z)
