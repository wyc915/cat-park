// 最佳走線：外側進彎、切彎心、外側出彎。每條賽道算一次，困難以上的居民照這條線開
import { turnTo, type CarSpec } from './kart'
import type { Track } from './raceTrack'

/** 走線最多離中線多遠（輪子不會壓到草地） */
const EDGE = 1.85
/** 每隔幾個取樣點放一個節點（2 公尺） */
const STEP = 4

export interface RaceLine {
  /** 每個取樣點的左右位置（右邊為正） */
  lane: Float32Array
  /** 每個取樣點的走線曲率（1／半徑） */
  curve: Float32Array
}

const mod = (i: number, n: number) => ((i % n) + n) % n

/** 在路寬裡找最平順的一條線：每個節點往「讓曲率變小」的位置移動，重複到穩定 */
function solve(t: Track): RaceLine {
  const N = t.pts.length
  const n = Math.floor(N / STEP)
  const P = Array.from({ length: n }, (_, i) => t.pts[Math.round((i / n) * N)])
  const o = new Float64Array(n)
  const X = (i: number) => P[i].x - P[i].tz * o[i]
  const Z = (i: number) => P[i].z + P[i].tx * o[i]
  for (let it = 0; it < 1600; it++) {
    for (let i = 0; i < n; i++) {
      const a = mod(i - 1, n), b = mod(i + 1, n), a2 = mod(i - 2, n), b2 = mod(i + 2, n)
      // 八成看曲率、兩成看路程短
      const x = (0.8 * (4 * (X(a) + X(b)) - X(a2) - X(b2))) / 6 + 0.1 * (X(a) + X(b))
      const z = (0.8 * (4 * (Z(a) + Z(b)) - Z(a2) - Z(b2))) / 6 + 0.1 * (Z(a) + Z(b))
      const want = (x - P[i].x) * -P[i].tz + (z - P[i].z) * P[i].tx
      o[i] = Math.max(-EDGE, Math.min(EDGE, want))
    }
  }
  const lane = new Float32Array(N)
  for (let i = 0; i < N; i++) {
    const f = (i / N) * n
    const a = Math.floor(f) % n
    lane[i] = o[a] + (o[(a + 1) % n] - o[a]) * (f - Math.floor(f))
  }
  return { lane, curve: curveOf(t, lane) }
}

/** 沿著某條走線的曲率（前後各看 2 公尺） */
function curveOf(t: Track, lane: ArrayLike<number>) {
  const N = t.pts.length
  const at = (i: number): [number, number] => {
    const p = t.pts[mod(i, N)], l = lane[mod(i, N)]
    return [p.x - p.tz * l, p.z + p.tx * l]
  }
  const out = new Float32Array(N)
  for (let i = 0; i < N; i++) {
    const [ax, az] = at(i - 4), [bx, bz] = at(i), [cx, cz] = at(i + 4)
    const d = (Math.hypot(bx - ax, bz - az) + Math.hypot(cx - bx, cz - bz)) / 2
    out[i] = Math.abs(turnTo(Math.atan2(bx - ax, bz - az), Math.atan2(cx - bx, cz - bz))) / d
  }
  return out
}

/** 每個取樣點能開多快：彎道看轉得過去的速度，再往回推提早多久收油 */
function speedOf(t: Track, curve: Float32Array, car: CarSpec) {
  const N = t.pts.length
  const ds = t.length / N
  const v = new Float32Array(N)
  for (let i = 0; i < N; i++) v[i] = Math.min(car.max, (car.turn * 0.86) / Math.max(1e-4, curve[i]))
  for (let k = N * 2 - 1; k >= 0; k--) {
    const i = k % N
    v[i] = Math.min(v[i], Math.sqrt(v[(i + 1) % N] ** 2 + 2 * car.brake * 0.6 * ds))
  }
  return v
}

const lines = new Map<Track, { best: RaceLine; mid: RaceLine }>()
const speeds = new Map<RaceLine, Map<CarSpec, Float32Array>>()
/** 最佳走線 best、路中央 mid */
export function lineOf(t: Track) {
  let l = lines.get(t)
  if (!l) {
    const lane = new Float32Array(t.pts.length)
    lines.set(t, (l = { best: solve(t), mid: { lane, curve: curveOf(t, lane) } }))
  }
  return l
}
export function limitOf(t: Track, line: RaceLine, car: CarSpec) {
  let m = speeds.get(line)
  if (!m) speeds.set(line, (m = new Map()))
  let v = m.get(car)
  if (!v) m.set(car, (v = speedOf(t, line.curve, car)))
  return v
}
