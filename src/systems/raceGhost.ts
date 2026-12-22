// 影子車：記下最佳單圈的路線，之後照同樣的時間重播。存在瀏覽器裡，不放進存檔（檔案會變大，丟了也沒關係）
import type { CarId } from '../data/cars'
import { DEFAULT_TRACK } from '../data/tracks'
import { turnTo } from './kart'

/** 每隔多久記一點（毫秒） */
export const GHOST_STEP = 100
const KEY = 'cat-town-race-ghost'
type Pose = { x: number; z: number; y: number; yaw: number }

/** 平鋪的 [x, z, y, yaw, …] */
export type GhostPath = number[]

export function recordGhost(path: GhostPath, lapMs: number, p: Pose) {
  // 掉幀時補上同一個位置，索引才會永遠對得上時間
  while ((path.length / 4) * GHOST_STEP <= lapMs) for (const v of [p.x, p.z, p.y, p.yaw]) path.push(Math.round(v * 100) / 100)
}

export function ghostAt(path: GhostPath, lapMs: number): Pose | null {
  const n = path.length / 4
  const f = lapMs / GHOST_STEP
  const i = Math.floor(f)
  if (i < 0 || i >= n - 1) return null
  const k = f - i
  const a = path.slice(i * 4, i * 4 + 8)
  const mix = (j: number) => a[j] + (a[j + 4] - a[j]) * k
  return { x: mix(0), z: mix(1), y: mix(2), yaw: a[3] + turnTo(a[3], a[7]) * k }
}

/** best 是這條路線的圈時（百分之一秒）；和存檔的最佳紀錄對不上就不用 */
const keyOf = (track: string, car: CarId) => (track === DEFAULT_TRACK ? KEY : `${KEY}:${track}`) + (car === 'kart' ? '' : `:${car}`)
export function saveGhost(track: string, car: CarId, best: number, path: GhostPath) {
  try {
    localStorage.setItem(keyOf(track, car), JSON.stringify({ best, path }))
  } catch {
    // 空間滿了或不給存：沒有影子車而已
  }
}
export function loadGhost(track: string, car: CarId, best: number): GhostPath | null {
  try {
    const d = JSON.parse(localStorage.getItem(keyOf(track, car)) ?? 'null') as { best: number; path: GhostPath } | null
    return d && d.best === best && Array.isArray(d.path) ? d.path : null
  } catch {
    return null
  }
}
