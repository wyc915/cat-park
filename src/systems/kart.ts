// 卡丁車的駕駛手感（純計算，不碰畫面）：自動油門，只要轉向和煞車
import type { CarId } from '../data/cars'
import { TRACK, WALL, lateral, nearestIndex } from './raceTrack'

export const KART = {
  max: 13, // 極速
  accel: 9,
  brake: 18,
  reverse: 3.5,
  grass: 7, // 壓到草地的速度上限
  turn: 2.4, // 轉向速率（弧度／秒）
  scrub: 0.22, // 打滿方向時極速少多少
  driftTurn: 1.45, // 甩尾時轉得更急
  driftMin: 5.5, // 多快以上才甩得起來
  driftBrake: 5, // 甩尾時只慢慢掉速度
  /** 車頭最多偏離賽道方向多少（弧度）：超過就被帶回來，起步打太多方向也不會變成逆向 */
  maxOff: 1.25,
  /** 車子中心最多離中線多遠（護欄內緣再扣掉半個車寬） */
  wall: WALL - 0.65,
  /** 兩台車的中心至少離多遠：並排、前後 */
  gap: 1.45,
  gapLong: 1.45,
}
export type CarSpec = typeof KART
/** 方程式賽車：極速快很多，下壓力大所以轉得急；打滿方向時會自己掉比較多速度，急彎前還是要煞車 */
export const FORMULA: CarSpec = { ...KART, max: 26, accel: 13, brake: 34, grass: 9, turn: 2.9, scrub: 0.42, driftMin: 10, driftBrake: 13, gap: 1.62, gapLong: 3.2 }
export const CARS: Record<CarId, CarSpec> = { kart: KART, formula: FORMULA }

export interface Kart {
  car: CarSpec
  x: number
  z: number
  y: number
  yaw: number // 0 = 朝 +z，往右轉變小
  speed: number
  steer: number // 平滑後的方向盤 -1（左）~ 1（右）
  i: number // 目前在賽道的第幾個取樣點
  off: boolean // 壓到草地
  bump: number // 這一幀撞護欄的力道（0 = 沒撞）
  drift: number // 已經連續甩尾幾秒（0 = 沒有）
}

/** 起跑格：起跑線後面一點點；side = 偏離中線多少（右邊為正） */
export const GRID_BACK = 3
export function gridKart(back = GRID_BACK, side = 0, car: CarSpec = KART): Kart {
  const n = TRACK.pts.length
  const i = n - Math.round((back / TRACK.length) * n)
  const p = TRACK.pts[i]
  return { car, x: p.x - p.tz * side, z: p.z + p.tx * side, y: p.y, yaw: Math.atan2(p.tx, p.tz), speed: 0, steer: 0, i, off: false, bump: 0, drift: 0 }
}

/** 從 a 轉到 b 最近要轉多少（-π ~ π） */
export function turnTo(a: number, b: number) {
  return Math.atan2(Math.sin(b - a), Math.cos(b - a))
}

export function stepKart(k: Kart, input: { steer: number; brake: boolean; top?: number }, dt: number) {
  const C = k.car
  k.steer += (input.steer - k.steer) * Math.min(1, dt * 10)

  // 速度：平常加速到上限；超過上限（轉彎、草地）就快速降下來
  // top 是居民車的速度係數；煞車時同時打大方向 = 甩尾
  const drifting = input.brake && !k.off && k.speed > C.driftMin && Math.abs(k.steer) > 0.5
  k.drift = drifting ? k.drift + dt : 0
  const cap = (input.top ?? 1) * (k.off ? C.grass : C.max) * (1 - C.scrub * Math.abs(k.steer))
  if (drifting) k.speed -= C.driftBrake * dt
  else if (input.brake) k.speed = Math.max(-C.reverse, k.speed - C.brake * dt * (k.speed > 0 ? 1 : 0.4))
  else if (k.speed < cap) k.speed = Math.min(cap, k.speed + C.accel * dt * (k.speed < 0 ? 2 : 1))
  else k.speed = Math.max(cap, k.speed - C.brake * dt)

  // 停著的時候轉不動；倒車時方向相反
  const grip = Math.max(-1, Math.min(1, k.speed / 4))
  k.yaw -= k.steer * C.turn * (drifting ? C.driftTurn : 1) * grip * dt
  const road = TRACK.pts[k.i]
  const away = turnTo(k.yaw, Math.atan2(road.tx, road.tz))
  if (Math.abs(away) > C.maxOff) k.yaw += Math.sign(away) * Math.min(Math.abs(away) - C.maxOff, dt * 4.5)
  k.x += Math.sin(k.yaw) * k.speed * dt
  k.z += Math.cos(k.yaw) * k.speed * dt

  k.i = nearestIndex(TRACK, k.x, k.z, k.i, 12) // 一步最多走 1.3，前後 12 個取樣點（6）夠用
  const p = TRACK.pts[k.i]
  const lat = lateral(TRACK, k.i, k.x, k.z)
  k.bump = 0
  if (Math.abs(lat) > C.wall) {
    // 推回護欄內，車頭順著賽道轉回來，撞得越正速度掉越多
    const over = lat - Math.sign(lat) * C.wall
    k.x += p.tz * over
    k.z -= p.tx * over
    const dir = k.speed < 0 ? -1 : 1
    const into = (Math.sin(k.yaw) * -p.tz + Math.cos(k.yaw) * p.tx) * Math.sign(lat) * dir
    if (into > 0) {
      k.yaw += turnTo(k.yaw, Math.atan2(p.tx, p.tz)) * Math.min(1, dt * 7)
      k.bump = into * Math.abs(k.speed)
      k.speed *= Math.max(0, 1 - into * dt * 6)
    }
  }
  k.off = Math.abs(lat) > TRACK.halfWidth - 0.05
  // 高度在兩個取樣點之間內插，上下坡才不會一格一格跳
  const n = TRACK.pts.length
  const along = (k.x - p.x) * p.tx + (k.z - p.z) * p.tz
  const q = TRACK.pts[(k.i + (along > 0 ? 1 : n - 1)) % n]
  k.y = p.y + (q.y - p.y) * Math.min(1, Math.abs(along) / (TRACK.length / n))
}
