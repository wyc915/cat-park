// 居民大賽的純邏輯：發車位置、居民怎麼開、互相推擠、名次與完賽時間
import type { Personality } from '../data/npcs'
import { type LevelId } from '../data/raceLevels'
import { KART, gridKart, stepKart, turnTo, type CarSpec, type Kart } from './kart'
import { limitOf, lineOf, type RaceLine } from './raceLine'
import { TRACK, lateral } from './raceTrack'

export const RACE_LAPS = 3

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
  level: LevelId
  /** 走線功力 0～1（普通以上才用到） */
  skill: number
  /** 會在跑到哪些距離時失誤（普通以上） */
  slips: number[]
}

/**
 * 普通以上的居民怎麼開。車速上限都不超過玩家，也沒有落後加速；變難靠的是走線和少失誤。
 * line：多貼近最佳走線；top：極速係數；sway：左右晃動；hold：領先玩家時最多放慢多少（玩家從最後一排出發，要追得到）；
 * slip：平均每圈失誤幾次（開太外側、掉速）。
 * [功力最差的, 功力最好的]
 */
const DRIVE: Record<Exclude<LevelId, 'easy'>, { line: [number, number]; top: [number, number]; sway: number; hold: number; slip: [number, number] }> = {
  normal: { line: [0.5, 0.75], top: [0.92, 0.955], sway: 0.4, hold: 0.09, slip: [1.6, 1.1] },
  hard: { line: [0.7, 0.9], top: [0.94, 0.97], sway: 0.2, hold: 0.08, slip: [1.4, 1] },
  expert: { line: [0.9, 1], top: [0.96, 0.985], sway: 0.08, hold: 0.07, slip: [1.1, 0.8] },
}
/** 各個性的走線功力 */
const SKILL: Record<Personality, number> = { smart: 1, cool: 0.8, peppy: 0.6, gentle: 0.35, lazy: 0 }
/** 卡丁車全程油門到底，玩家沒有煞車技術可以拉開差距，居民要再慢一點才追得到 */
const SLOW: Record<LevelId, number> = { easy: 0.9, normal: 0.96, hard: 0.95, expert: 0.932 }
/**
 * 快速賽車很難開到極限，居民也不會每個彎都開滿：top 是整體速度、corner 是過彎速度的係數。
 * 專家的直線極速只比玩家慢一點點
 */
const FAST: Record<LevelId, { top: number; corner: number }> = {
  easy: { top: 0.91, corner: 0.79 },
  normal: { top: 0.965, corner: 0.87 },
  hard: { top: 0.98, corner: 0.89 },
  expert: { top: 0.99, corner: 0.95 },
}
/** 這個位置能開多快（極速的幾倍），打方向時掉的速度也算進去 */
function cornerTop(k: Kart, line: RaceLine, level: LevelId) {
  const v = limitOf(TRACK, line, k.car)[(k.i + 2) % TRACK.pts.length] / (k.car.max * (1 - k.car.scrub * Math.abs(k.steer)))
  return k.car === KART ? v : v * FAST[level].corner
}
/** 一次失誤持續幾秒、速度剩幾成 */
const SLIP = { time: 1, top: 0.6 }
/** 整場比賽在哪些距離失誤：起跑後跑一小段才開始，間隔有長有短 */
function slipsOf(perLap: number, rnd: () => number) {
  const out: number[] = []
  const gap = TRACK.length / perLap
  for (let d = 40 + gap * rnd(); d < TRACK.length * RACE_LAPS; d += gap * (0.5 + rnd())) out.push(d)
  return out
}
const mix = ([a, b]: [number, number], k: number) => a + (b - a) * k

/** 發車格：4 排 × 2 列，0 = 最前面 */
export const gridSlot = (i: number) => ({ back: 3 + Math.floor(i / 2) * 3.4 + (i % 2) * 1.3, side: i % 2 ? 1.2 : -1.2 })

/** 排好 8 台車：居民依序從前面排，玩家在最後 */
export function makeField(npcs: { id: string; personality: Personality }[], rnd: () => number = Math.random, level: LevelId = 'easy', car: CarSpec = KART): Racer[] {
  const make = (id: string, personality: Personality | null, slot: number): Racer => {
    const g = gridSlot(slot)
    const st = personality && STYLE[personality]
    const skill = personality ? Math.max(0, Math.min(1, SKILL[personality] + (rnd() - 0.5) * 0.2)) : 1
    return {
      id, personality, no: slot + 1, kart: gridKart(g.back, g.side, car), dist: -g.back, finish: null, grid: g.side,
      lane: st ? st.lane * (rnd() < 0.5 ? -1 : 1) : 0, top: st ? st.top + (rnd() - 0.5) * 0.02 : 1, phase: rnd() * 10,
      level, skill, slips: personality && level !== 'easy' ? slipsOf(mix(DRIVE[level].slip, skill), rnd) : [],
    }
  }
  return [...npcs.map((n, i) => make(n.id, n.personality, i)), make('player', null, npcs.length)]
}

/** 看著前方的中線（加上左右偏移）打方向 */
export function steerTo(k: Kart, lane: number, ahead = 12) {
  const n = TRACK.pts.length
  const p = TRACK.pts[(k.i + ahead) % n]
  const x = p.x - p.tz * lane
  const z = p.z + p.tx * lane
  return Math.max(-1, Math.min(1, -turnTo(k.yaw, Math.atan2(x - k.x, z - k.z)) * 3))
}

/** 看多遠（取樣點數）：車越快看越遠 */
export const aheadOf = (k: Kart) => Math.round(Math.max(8, Math.min(20, 3 + k.speed * 0.55)))

/** 普通以上：照最佳走線開，前面有慢車就換到空的那邊超過去 */
function driveLine(r: Racer, field: Racer[], lead: number, t: number, level: Exclude<LevelId, 'easy'>) {
  const d = DRIVE[level]
  const k = r.kart
  const { best } = lineOf(TRACK)
  const n = TRACK.pts.length
  const ahead = aheadOf(k)
  let lane = best.lane[(k.i + ahead) % n] * mix(d.line, r.skill) + Math.sin(t * 0.6 + r.phase) * d.sway
  const merge = Math.max(0, Math.min(1, r.dist / 45))
  lane = r.grid + (lane - r.grid) * merge
  const block = merge > 0.3 ? passLane(r, field) : 0
  if (block) lane = block
  // 失誤：方向打晚了滑到外側，速度掉下來，過一會兒才回到走線
  const long = k.car.max * SLIP.time * SLIP.top
  const slip = r.slips.some((d) => r.dist >= d && r.dist < d + long)
  if (slip) lane = lane > 0 ? -1.8 : 1.8
  const steer = steerTo(k, Math.max(-1.9, Math.min(1.9, lane)), ahead)
  const hold = Math.max(-d.hold, Math.min(0, (lead - r.dist) / (k.car.max * 23)))
  const top = r.finish !== null ? 0.75 : slip ? SLIP.top : Math.min((mix(d.top, r.skill) + hold) * (k.car === KART ? SLOW[level] : FAST[level].top), cornerTop(k, best, level))
  return { steer, brake: false, top }
}

/** 前面有慢車時要換去的左右位置；0 = 前面沒車 */
function passLane(r: Racer, field: Racer[]) {
  const lat = lateral(TRACK, r.kart.i, r.kart.x, r.kart.z)
  const reach = r.kart.car === KART ? 5 : 8
  let block = 0
  for (const o of field) {
    const gap = o.dist - r.dist
    if (o === r || gap <= 0.2 || gap > reach || o.kart.speed > r.kart.speed + 0.4) continue
    const ol = lateral(TRACK, o.kart.i, o.kart.x, o.kart.z)
    if (Math.abs(ol - lat) > 1.5) continue
    block = ol > 0 ? -1.5 : 1.5 // 往比較空的那邊超
  }
  return block
}

/** 居民這一幀怎麼開 */
function drive(r: Racer, field: Racer[], lead: number, t: number) {
  if (r.level !== 'easy') return driveLine(r, field, lead, t, r.level)
  const st = STYLE[r.personality ?? 'gentle']
  let lane = r.lane + Math.sin(t * 0.6 + r.phase) * st.sway
  // 起跑先照自己的格子直直走，再慢慢切進平常的走線
  const merge = Math.max(0, Math.min(1, r.dist / 45))
  lane = r.grid + (lane - r.grid) * merge
  const block = passLane(r, field)
  const fast = r.kart.car !== KART
  if (block && merge > 0.3) lane = block
  const steer = steerTo(r.kart, Math.max(-1.7, Math.min(1.7, lane)), fast ? aheadOf(r.kart) : 12)
  // 溫和的追趕：落後玩家的快一點，領先太多的等一下
  const band = Math.max(-0.12, Math.min(0.03, (lead - r.dist) / 600))
  let top = r.finish !== null ? 0.75 : r.top + st.corner * Math.abs(steer) + band
  // 快速賽車進急彎前要先收油
  top = fast ? Math.min(top * FAST.easy.top, cornerTop(r.kart, lineOf(TRACK).mid, 'easy')) : top * SLOW.easy
  return { steer, brake: false, top }
}

/** 車子互相推開，後車不會硬鑽；橋上橋下的車不會互撞 */
function bumpKarts(field: Racer[], dt: number) {
  for (let a = 0; a < field.length; a++) {
    for (let b = a + 1; b < field.length; b++) {
      const A = field[a], B = field[b]
      if (A.finish !== null || B.finish !== null || Math.abs(A.kart.y - B.kart.y) > 1) continue
      const dx = B.kart.x - A.kart.x, dz = B.kart.z - A.kart.z
      const { gap, gapLong } = A.kart.car
      const [front, rear] = A.dist > B.dist ? [A, B] : [B, A]
      const p = TRACK.pts[rear.kart.i]
      // 車身比較長的車用橢圓判斷：前後離得比並排遠（卡丁車前後左右一樣，就是圓）
      const along = (dx * p.tx + dz * p.tz) / gapLong, side = (dz * p.tx - dx * p.tz) / gap
      const e = Math.hypot(along, side)
      if (e >= 1) continue
      const push = ((gap * (1 - e)) / 2) * (1 - 0.5 ** (dt * 60)) // 依時間換算，更新率不同手感也一樣
      const ga = along / gapLong, gs = side / gap
      const g = Math.hypot(ga, gs)
      const nx = g > 1e-4 ? (ga * p.tx - gs * p.tz) / g : 1, nz = g > 1e-4 ? (ga * p.tz + gs * p.tx) / g : 0
      A.kart.x -= nx * push
      A.kart.z -= nz * push
      B.kart.x += nx * push
      B.kart.z += nz * push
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
