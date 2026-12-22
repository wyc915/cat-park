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
export function mapY(z: number) {
  if (z <= ROWS[0][0]) return ROWS[0][1]
  for (let i = 1; i < ROWS.length; i++) {
    const [z1, y1] = ROWS[i]
    const [z0, y0] = ROWS[i - 1]
    if (z <= z1) return y0 + ((z - z0) / (z1 - z0)) * (y1 - y0)
  }
  return MAP_H
}
