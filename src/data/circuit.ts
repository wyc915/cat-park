// 比賽空間的陸地：賽道兩旁一圈沙灘，加上被賽道圍起來的內側；再往外就是海
import { WALL, type Track } from '../systems/raceTrack'
import { SEA_Y } from './island'

/** 賽道中線往外多遠還是沙灘 */
export const CIRCUIT_SAND = WALL + 8
/** 格點間距：陸地資料先算在格點上，之後查詢用內插 */
const STEP = 1

export interface CircuitLand {
  /** 離岸距離：負的在岸上、正的在海裡 */
  dist: (x: number, z: number) => number
  ground: (x: number, z: number) => number
  /** 離中線多遠 */
  toTrack: (x: number, z: number) => number
  box: [number, number, number, number]
}

/** (x, z) 在不在賽道圍出來的範圍裡（8 字形兩個圈都算） */
export function insideTrack(t: Track, x: number, z: number) {
  let w = 0
  const p = t.pts
  for (let i = 0; i < p.length; i += 2) {
    const a = p[i], b = p[(i + 2) % p.length]
    if (a.z <= z) {
      if (b.z > z && (b.x - a.x) * (z - a.z) - (x - a.x) * (b.z - a.z) > 0) w++
    } else if (b.z <= z && (b.x - a.x) * (z - a.z) - (x - a.x) * (b.z - a.z) < 0) w--
  }
  return w !== 0
}

/** extra：額外要墊成陸地的圓（例如看台後面） */
export function circuitLand(t: Track, extra: { x: number; z: number; r: number }[] = []): CircuitLand {
  const xs = t.pts.map((p) => p.x), zs = t.pts.map((p) => p.z)
  const box: CircuitLand['box'] = [Math.floor(Math.min(...xs)) - 40, Math.ceil(Math.max(...xs)) + 40, Math.floor(Math.min(...zs)) - 40, Math.ceil(Math.max(...zs)) + 40]
  const [x0, x1, z0, z1] = box
  const nx = (x1 - x0) / STEP + 1
  const nz = (z1 - z0) / STEP + 1
  const signed = new Float32Array(nx * nz)
  const near = new Float32Array(nx * nz)
  const few = t.pts.filter((_, i) => i % 2 === 0)
  for (let j = 0; j < nz; j++) {
    for (let i = 0; i < nx; i++) {
      const x = x0 + i * STEP, z = z0 + j * STEP
      let d2 = Infinity
      for (const p of few) d2 = Math.min(d2, (p.x - x) ** 2 + (p.z - z) ** 2)
      const d = Math.sqrt(d2)
      let s = insideTrack(t, x, z) ? -(CIRCUIT_SAND + d) : d - CIRCUIT_SAND
      for (const e of extra) s = Math.min(s, Math.hypot(x - e.x, z - e.z) - e.r)
      signed[j * nx + i] = s
      near[j * nx + i] = d
    }
  }
  const lerp = (grid: Float32Array, x: number, z: number, outside: number) => {
    const fx = (x - x0) / STEP, fz = (z - z0) / STEP
    if (fx < 0 || fz < 0 || fx >= nx - 1 || fz >= nz - 1) return outside
    const i = Math.floor(fx), j = Math.floor(fz)
    const u = fx - i, v = fz - j
    const k = j * nx + i
    return (grid[k] * (1 - u) + grid[k + 1] * u) * (1 - v) + (grid[k + nx] * (1 - u) + grid[k + nx + 1] * u) * v
  }
  // 邊緣微微起伏，和小鎮、賽車島的海岸一樣
  const wave = (x: number, z: number) => Math.sin(x * 0.21 + 2) * 0.45 + Math.sin(z * 0.27 + 1) * 0.4 + Math.sin((x - z) * 0.11) * 0.4
  const dist = (x: number, z: number) => lerp(signed, x, z, 40) + wave(x, z)
  const ground = (x: number, z: number) => {
    const d = dist(x, z)
    if (d < -3.5) return 0
    return d < 0 ? SEA_Y * ((d + 3.5) / 3.5) : Math.max(-2.4, SEA_Y - d * 0.13)
  }
  return { dist, ground, toTrack: (x, z) => lerp(near, x, z, 99), box }
}
