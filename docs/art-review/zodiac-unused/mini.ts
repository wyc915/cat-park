import type { Zodiac } from '../../data/zodiac'

/** 把整個星座等比縮放，放進中心 (cx, cy)、最大 w×h 的框裡 */
export function miniStars(z: Zodiac, cx: number, cy: number, w: number, h: number): [number, number][] {
  const xs = z.stars.map((s) => s[0]), ys = z.stars.map((s) => s[1])
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys)
  const k = Math.min(w / (x1 - x0), h / (y1 - y0))
  return z.stars.map(([x, y]) => [cx + (x - (x0 + x1) / 2) * k, cy + (y - (y0 + y1) / 2) * k])
}
