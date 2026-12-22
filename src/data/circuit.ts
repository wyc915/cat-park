// 比賽空間的陸地：賽道兩旁一圈沙灘，加上被賽道圍起來的內側；再往外就是海
import * as THREE from 'three'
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
  // 每隔一點取一個頂點；最後一段一定要接回第 0 點（點數是奇數時才不會缺一個口）
  for (let i = 0; i < p.length; i += 2) {
    const a = p[i], b = p[i + 2 < p.length ? i + 2 : 0]
    if (a.z <= z) {
      if (b.z > z && (b.x - a.x) * (z - a.z) - (x - a.x) * (b.z - a.z) > 0) w++
    } else if (b.z <= z && (b.x - a.x) * (z - a.z) - (x - a.x) * (b.z - a.z) < 0) w--
  }
  return w !== 0
}

/** extra：額外要墊成陸地的圓（例如看台後面）；sand：賽道中線往外多遠還是陸地 */
export function circuitLand(t: Track, extra: { x: number; z: number; r: number }[] = [], sand = CIRCUIT_SAND): CircuitLand {
  const xs = t.pts.map((p) => p.x), zs = t.pts.map((p) => p.z)
  const box: CircuitLand['box'] = [Math.floor(Math.min(...xs)) - 40, Math.ceil(Math.max(...xs)) + 40, Math.floor(Math.min(...zs)) - 40, Math.ceil(Math.max(...zs)) + 40]
  const [x0, x1, z0, z1] = box
  const nx = (x1 - x0) / STEP + 1
  const nz = (z1 - z0) / STEP + 1
  const signed = new Float32Array(nx * nz)
  const near = new Float32Array(nx * nz)
  // 有爬坡的賽道：地面跟著路面隆起（遠近路面高度的加權平均），另外記下最近那段路面的高度
  const hill = t.hilly ? new Float32Array(nx * nz) : null
  const roadY = t.hilly ? new Float32Array(nx * nz) : null
  const few = t.pts.filter((_, i) => i % 2 === 0)
  // 大賽道的格子多：先用稀疏的點找大概，再只細查附近，不然進場會卡好幾秒
  const BLOCK = 8
  const rough = few.filter((_, i) => i % BLOCK === 0)
  const roughD = new Float32Array(rough.length)
  /** 一段裡離稀疏點最遠多遠（中線距離） */
  const reach = (t.length / t.pts.length) * 2 * BLOCK
  const wide = t.length > 700 ? few.filter((_, i) => i % 4 === 0) : few
  let wasIn = false
  let wasD = 0
  for (let j = 0; j < nz; j++) {
    for (let i = 0; i < nx; i++) {
      const x = x0 + i * STEP, z = z0 + j * STEP
      let d2 = Infinity
      let ny = 0
      let near0 = Infinity
      for (let k = 0; k < rough.length; k++) near0 = Math.min(near0, (roughD[k] = Math.hypot(rough[k].x - x, rough[k].z - z)))
      for (let k = 0; k < rough.length; k++) {
        if (roughD[k] > near0 + reach) continue
        for (let m = k * BLOCK; m < Math.min(few.length, (k + 1) * BLOCK); m++) {
          const p = few[m]
          const e = (p.x - x) ** 2 + (p.z - z) ** 2
          if (e < d2) {
            d2 = e
            ny = p.y
          }
        }
      }
      if (hill && roadY) {
        let wy = 0
        let w = 0
        for (const p of wide) {
          const e = (p.x - x) ** 2 + (p.z - z) ** 2 + 4
          const k = 1 / (e * Math.sqrt(e))
          wy += k * p.y
          w += k
        }
        hill[j * nx + i] = wy / w
        roadY[j * nx + i] = ny
      }
      const d = Math.sqrt(d2)
      // 和左邊那格之間沒有隔著賽道的話，裡外一定相同，不用重算
      if (i === 0 || d <= STEP || wasD <= STEP) wasIn = insideTrack(t, x, z)
      wasD = d
      let s = wasIn ? -(sand + d) : d - sand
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
  const toTrack = (x: number, z: number) => lerp(near, x, z, 99)
  const beach = (d: number) => (d < -3.5 ? 0 : d < 0 ? SEA_Y * ((d + 3.5) / 3.5) : Math.max(-2.4, SEA_Y - d * 0.13))
  const OUTER = WALL + 0.5
  const ground = (x: number, z: number) => {
    const d = dist(x, z)
    if (!hill || !roadY || d > -1) return beach(d)
    // 山坡：越靠海越低，到海邊剛好接回沙灘
    let h = lerp(hill, x, z, 0) * (1 - THREE.MathUtils.smoothstep(d, -7, -1))
    // 路肩旁邊貼齊路面（稍微低一點），不會冒出來蓋住路肩
    const y = lerp(roadY, x, z, 0) - 0.06
    h = y + (h - y) * THREE.MathUtils.smoothstep(toTrack(x, z), OUTER + 0.1, OUTER + 1.6)
    return Math.max(h, beach(d))
  }
  return { dist, ground, toTrack, box }
}
