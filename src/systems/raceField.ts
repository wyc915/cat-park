// 居民大賽的純邏輯：發車位置、居民怎麼開、互相推擠、名次與完賽時間
import type { Personality } from '../data/npcs'
import { gridKart, stepKart, turnTo, type Kart } from './kart'
import { TRACK, lateral } from './raceTrack'

export const RACE_LAPS = 3
export const RACE_REWARD = [300, 150, 80]
export const RACE_CONSOLATION = 30
export const rewardOf = (pos: number) => RACE_REWARD[pos - 1] ?? RACE_CONSOLATION

/** 各個性的速度係數、走線偏移、左右晃動幅度 */
const STYLE: Record<Personality, { top: number; corner: number; lane: number; sway: number }> = {
  peppy: { top: 0.97, corner: -0.04, lane: 0.6, sway: 0.5 }, // 直線快、彎道毛躁
  cool: { top: 0.945, corner: 0, lane: 0.3, sway: 0.1 }, // 穩
  smart: { top: 0.925, corner: 0.06, lane: 0.2, sway: 0.15 }, // 過彎好
  gentle: { top: 0.915, corner: 0, lane: 0.5, sway: 0.25 },
  lazy: { top: 0.885, corner: 0, lane: 0.9, sway: 0.4 },
}

export interface Racer {
  id: string // 'player' 或居民 id
  no: number // 車號
  kart: Kart
  dist: number // 從起跑線算起跑了多遠（發車時是負的）
  finish: number | null // 完賽時間（毫秒）
  personality: Personality | null // null = 玩家
  grid: number // 發車時的左右位置
  lane: number // 平常走線的左右位置
  top: number
  phase: number
}

/** 發車格：4 排 × 2 列，0 = 最前面 */
export const gridSlot = (i: number) => ({ back: 3 + Math.floor(i / 2) * 3.4 + (i % 2) * 1.3, side: i % 2 ? 1.2 : -1.2 })

/** 排好 8 台車：居民依序從前面排，玩家在最後 */
export function makeField(npcs: { id: string; personality: Personality }[], rnd: () => number = Math.random): Racer[] {
  const make = (id: string, personality: Personality | null, slot: number): Racer => {
    const g = gridSlot(slot)
    const st = personality && STYLE[personality]
    return {
      id, personality, no: slot + 1, kart: gridKart(g.back, g.side), dist: -g.back, finish: null, grid: g.side,
      lane: st ? st.lane * (rnd() < 0.5 ? -1 : 1) : 0, top: st ? st.top + (rnd() - 0.5) * 0.02 : 1, phase: rnd() * 10,
    }
  }
  return [...npcs.map((n, i) => make(n.id, n.personality, i)), make('player', null, npcs.length)]
}

/** 看著前方的中線（加上左右偏移）打方向 */
export function steerTo(k: Kart, lane: number) {
  const n = TRACK.pts.length
  const p = TRACK.pts[(k.i + 12) % n]
  const x = p.x - p.tz * lane
  const z = p.z + p.tx * lane
  return Math.max(-1, Math.min(1, -turnTo(k.yaw, Math.atan2(x - k.x, z - k.z)) * 3))
}

/** 居民這一幀怎麼開 */
function drive(r: Racer, field: Racer[], lead: number, t: number) {
  const st = STYLE[r.personality ?? 'gentle']
  let lane = r.lane + Math.sin(t * 0.6 + r.phase) * st.sway
  // 起跑先照自己的格子直直走，再慢慢切進平常的走線
  const merge = Math.max(0, Math.min(1, r.dist / 45))
  lane = r.grid + (lane - r.grid) * merge
  const lat = lateral(TRACK, r.kart.i, r.kart.x, r.kart.z)
  let block = 0
  for (const o of field) {
    const gap = o.dist - r.dist
    if (o === r || gap <= 0.2 || gap > 5 || o.kart.speed > r.kart.speed + 0.4) continue
    const ol = lateral(TRACK, o.kart.i, o.kart.x, o.kart.z)
    if (Math.abs(ol - lat) > 1.5) continue
    block = ol > 0 ? -1.5 : 1.5 // 前面有慢車，往比較空的那邊超
  }
  if (block && merge > 0.3) lane = block
  const steer = steerTo(r.kart, Math.max(-1.7, Math.min(1.7, lane)))
  // 溫和的追趕：落後玩家的快一點，領先太多的等一下
  const band = Math.max(-0.12, Math.min(0.03, (lead - r.dist) / 600))
  const top = r.finish !== null ? 0.75 : r.top + st.corner * Math.abs(steer) + band
  return { steer, brake: false, top }
}

/** 車子互相推開，後車不會硬鑽；橋上橋下的車不會互撞 */
function bumpKarts(field: Racer[], dt: number) {
  for (let a = 0; a < field.length; a++) {
    for (let b = a + 1; b < field.length; b++) {
      const A = field[a], B = field[b]
      if (A.finish !== null || B.finish !== null || Math.abs(A.kart.y - B.kart.y) > 1) continue
      const dx = B.kart.x - A.kart.x, dz = B.kart.z - A.kart.z
      const d = Math.hypot(dx, dz)
      const min = 1.45
      if (d >= min) continue
      const push = ((min - d) / 2) * (1 - 0.5 ** (dt * 60)) // 依時間換算，更新率不同手感也一樣
      const nx = d > 1e-4 ? dx / d : 1, nz = d > 1e-4 ? dz / d : 0
      A.kart.x -= nx * push
      A.kart.z -= nz * push
      B.kart.x += nx * push
      B.kart.z += nz * push
      const [front, rear] = A.dist > B.dist ? [A, B] : [B, A]
      const p = TRACK.pts[rear.kart.i]
      const inline = Math.abs(nx * p.tx + nz * p.tz) // 1 = 正後方追撞，0 = 並排
      if (inline > 0.7 && rear.kart.speed > front.kart.speed) {
        rear.kart.bump = Math.max(rear.kart.bump, rear.kart.speed - front.kart.speed)
        rear.kart.speed = Math.max(front.kart.speed, rear.kart.speed * 0.96 ** (dt * 60))
      }
    }
  }
}

/** 前進一幀。player 是玩家的操作；玩家完賽後改由電腦繼續開。掉幀時拆成小步，難度才不會跟著變 */
export function stepField(field: Racer[], player: { steer: number; brake: boolean }, time: number, dt: number) {
  const n = Math.max(1, Math.ceil(dt * 60 - 0.1))
  const bump = field.map(() => 0)
  for (let i = 1; i <= n; i++) {
    step(field, player, time - dt + (dt * i) / n, dt / n)
    field.forEach((r, j) => (bump[j] = Math.max(bump[j], r.kart.bump)))
  }
  field.forEach((r, j) => (r.kart.bump = bump[j]))
}

function step(field: Racer[], player: { steer: number; brake: boolean }, time: number, dt: number) {
  const L = TRACK.length
  const me = field.find((r) => !r.personality)
  for (const r of field) {
    const s0 = TRACK.pts[r.kart.i].s
    stepKart(r.kart, r.personality || r.finish !== null ? drive(r, field, me?.dist ?? r.dist, time) : player, dt)
    r.dist += ((TRACK.pts[r.kart.i].s - s0 + L * 1.5) % L) - L / 2
    if (r.finish === null && r.dist >= RACE_LAPS * L) r.finish = time * 1000
  }
  bumpKarts(field, dt)
}

/** 目前的排名（第 1 名在最前面）：先完賽的在前，其餘看誰跑得遠 */
export const standings = (field: Racer[]) =>
  [...field].sort((a, b) => (a.finish ?? Infinity) - (b.finish ?? Infinity) || b.dist - a.dist)

/** 正在跑第幾圈（1 ~ RACE_LAPS） */
export const lapOf = (r: Racer) => Math.max(1, Math.min(RACE_LAPS, Math.floor(r.dist / TRACK.length) + 1))

/** 完賽時間；還沒跑完的依目前速度估計 */
export function finalTime(r: Racer, time: number) {
  if (r.finish !== null) return r.finish
  const speed = Math.max(4, r.dist / Math.max(1, time))
  return (time + (RACE_LAPS * TRACK.length - r.dist) / speed) * 1000
}
