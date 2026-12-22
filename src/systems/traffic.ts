// 小鎮車流：雙向車道、路口隨機轉彎、路底迴轉、公車靠站、送貨車臨停。
// 路口同一時間只放一台車進去，而且出口要有空位才放行，所以不會塞死。
import { BUS_STOP, STREETS } from '../data/townMap'

type P = { x: number; z: number }
/** 車道中線離路中央多遠（靠右行駛） */
export const LANE = 0.84
/** 停止線離路口中心多遠 */
const STOP = 2.1
/** 車子和前車至少留多少空隙 */
const GAP = 1.1

const NODES: Record<string, P & { end?: boolean }> = {
  nw: { x: STREETS[0][0], z: -10 }, ne: { x: STREETS[1][0], z: -10 },
  sw: { x: STREETS[0][0], z: 10 }, se: { x: STREETS[1][0], z: 10 },
  // 路底：小車在這裡迴轉（西北邊是賽車島拱門，早一點轉回來）
  wn: { x: -21.5, z: -10, end: true }, en: { x: 23.5, z: -10, end: true },
  ws: { x: -23.5, z: 10, end: true }, es: { x: 23.5, z: 10, end: true },
}
const ROADS: [string, string][] = [['nw', 'ne'], ['sw', 'se'], ['nw', 'sw'], ['ne', 'se'], ['nw', 'wn'], ['ne', 'en'], ['sw', 'ws'], ['se', 'es']]

/** 一段路：車道（直線）或路口裡的轉彎 */
export interface Piece {
  id: string
  pts: P[]
  len: number
  /** 車道才有：從哪個路口到哪個路口 */
  from?: string
  to?: string
}
const lengthOf = (pts: P[]) => pts.slice(1).reduce((s, p, i) => s + Math.hypot(p.x - pts[i].x, p.z - pts[i].z), 0)

export const LANES: Piece[] = ROADS.flatMap(([a, b]) => [[a, b], [b, a]]).map(([from, to]) => {
  const A = NODES[from], B = NODES[to]
  const l = Math.hypot(B.x - A.x, B.z - A.z)
  const dx = (B.x - A.x) / l, dz = (B.z - A.z) / l
  const at = (n: P, d: number) => ({ x: n.x + dx * d - dz * LANE, z: n.z + dz * d + dx * LANE })
  const pts = [at(A, A.end ? 0 : STOP), at(B, B.end ? 0 : -STOP)]
  return { id: `${from}>${to}`, from, to, pts, len: lengthOf(pts) }
})
const lane = (id: string) => LANES.find((l) => l.id === id)!

const turns = new Map<string, Piece>()
/** 從一條車道接到下一條車道的彎（路底就是迴轉） */
export function turnOf(a: Piece, b: Piece) {
  const id = `${a.id}|${b.id}`
  let t = turns.get(id)
  if (t) return t
  const p0 = a.pts[1], p3 = b.pts[0]
  const dir = (p: Piece) => ({ x: (p.pts[1].x - p.pts[0].x) / p.len, z: (p.pts[1].z - p.pts[0].z) / p.len })
  const da = dir(a), db = dir(b)
  const k = a.from === b.to ? 2 : Math.hypot(p3.x - p0.x, p3.z - p0.z) * 0.39
  const p1 = { x: p0.x + da.x * k, z: p0.z + da.z * k }
  const p2 = { x: p3.x - db.x * k, z: p3.z - db.z * k }
  const pts = Array.from({ length: 17 }, (_, i) => {
    const u = i / 16, v = 1 - u
    const w = [v * v * v, 3 * v * v * u, 3 * v * u * u, u * u * u]
    return { x: w[0] * p0.x + w[1] * p1.x + w[2] * p2.x + w[3] * p3.x, z: w[0] * p0.z + w[1] * p1.z + w[2] * p2.z + w[3] * p3.z }
  })
  t = { id, pts, len: lengthOf(pts) }
  turns.set(id, t)
  return t
}

export type VehicleKind = 'bus' | 'truck' | 'car' | 'taxi' | 'icecream' | 'mail' | 'pickup'
export interface Vehicle {
  kind: VehicleKind
  color: string
  len: number
  speed: number
  /** 後面、現在、接下來的路段（車道和彎交錯） */
  prev: Piece | null
  cur: Piece
  next: Piece
  /** 彎之後要走的車道 */
  after: Piece
  s: number
  v: number
  /** 臨停：這條車道上要停的位置、還要停幾秒 */
  stopAt: number | null
  wait: number
}

/** 車隊：[車種, 顏色, 車長, 車速, 出發車道, 位置（0～1）] */
const FLEET: [VehicleKind, string, number, number, string, number][] = [
  ['bus', '#ffd45c', 4.5, 2.5, 'sw>se', 0.12],
  ['car', '#ffa3b8', 2.6, 3.3, 'sw>se', 0.75],
  ['taxi', '#ffc94a', 2.6, 3.7, 'se>sw', 0.3],
  ['icecream', '#ffb3c7', 3.3, 2.1, 'se>sw', 0.8],
  ['truck', '#ff9d8e', 3.3, 2.7, 'nw>ne', 0.35],
  ['car', '#93e6d2', 2.6, 3.2, 'ne>nw', 0.25],
  ['mail', '#f0786c', 3.3, 2.9, 'ne>nw', 0.7],
  ['pickup', '#8fbdf0', 3.3, 3, 'ne>se', 0.6],
  ['car', '#c9b1f2', 2.6, 3.5, 'nw>sw', 0.5],
]
/** 送貨車會停在店門口附近（避開斑馬線）：[車道, 世界座標 x] */
const DROPS: [string, number][] = [['nw>ne', -10], ['nw>ne', 4], ['ne>nw', 10], ['ne>nw', -4], ['sw>se', 10.4], ['se>sw', 3.5], ['se>sw', -10.4]]
const DELIVERY: VehicleKind[] = ['truck', 'mail', 'icecream', 'pickup']

export function makeTraffic(rnd: () => number = Math.random) {
  const cars: Vehicle[] = FLEET.map(([kind, color, len, speed, id, at]) => {
    const cur = lane(id)
    const v = { kind, color, len, speed, prev: null, cur, s: cur.len * at, v: 0, stopAt: null, wait: 0 } as unknown as Vehicle
    plan(v)
    enterLane(v)
    // 出發位置已經過了停靠點，這一趟就不停
    if (v.stopAt !== null && v.stopAt <= v.s) v.stopAt = null
    return v
  })
  /** 誰正在路口裡 */
  const owner = new Map<string, Vehicle>()

  /** 決定下一個路口往哪走 */
  function plan(v: Vehicle) {
    const l = v.cur
    const out = LANES.filter((o) => o.from === l.to)
    const ok = NODES[l.to!].end
      ? out
      : out.filter((o) => o.to !== l.from && !(NODES[o.to!].end && v.len > 4))
    v.after = ok[Math.floor(rnd() * ok.length)]
    v.next = turnOf(l, v.after)
  }
  /** 開進新車道時決定要不要臨停 */
  function enterLane(v: Vehicle) {
    v.stopAt = null
    const l = v.cur
    const along = (x: number) => Math.abs(x - l.pts[0].x)
    if (v.kind === 'bus' && l.id === 'sw>se') v.stopAt = along(BUS_STOP.x)
    else if (DELIVERY.includes(v.kind) && rnd() < 0.55) {
      const d = DROPS.filter(([id]) => id === l.id)
      if (d.length) v.stopAt = along(d[Math.floor(rnd() * d.length)][1])
    }
  }

  /** 沿著路線往前（或往後）d 公尺的位置 */
  function ahead(v: Vehicle, d: number, out: P) {
    let s = v.s + d
    let piece = v.cur
    if (s < 0) {
      if (v.prev) {
        s += v.prev.len
        piece = v.prev
      }
    } else if (s > piece.len) {
      s -= piece.len
      piece = v.cur.from ? v.next : v.after
      if (s > piece.len && v.cur.from) {
        s -= piece.len
        piece = v.after
      }
    }
    for (let i = 1; i < piece.pts.length; i++) {
      const a = piece.pts[i - 1], b = piece.pts[i]
      const l = Math.hypot(b.x - a.x, b.z - a.z)
      if (s <= l || i === piece.pts.length - 1) {
        out.x = a.x + ((b.x - a.x) * s) / l
        out.z = a.z + ((b.z - a.z) * s) / l
        return out
      }
      s -= l
    }
    return out
  }

  /** 前方還能開多遠 */
  function room(v: Vehicle) {
    const onLane = !!v.cur.from
    const target = onLane ? v.cur : v.after
    const base = onLane ? 0 : v.cur.len
    let free = Infinity
    for (const o of cars) {
      if (o === v) continue
      let at = -1
      if (o.cur === target) at = base + o.s
      // 前車剛開進彎，車尾還在車道上
      else if (onLane && o.prev === target && !o.cur.from) at = target.len + o.s
      if (at > v.s) free = Math.min(free, at - v.s - (o.len + v.len) / 2 - GAP)
    }
    if (onLane) {
      if (v.stopAt !== null) free = Math.min(free, v.stopAt - v.s)
      const line = v.cur.len - v.len / 2 - v.s
      if (line < 1.5 && !owner.has(v.cur.to!) && exitClear(v)) owner.set(v.cur.to!, v)
      if (owner.get(v.cur.to!) !== v) free = Math.min(free, line)
    }
    return free
  }
  /** 出口車道塞得下這台車 */
  const exitClear = (v: Vehicle) => cars.every((o) => o === v || o.cur !== v.after || o.s - o.len / 2 > v.len + GAP + 0.3)

  const probe = { x: 0, z: 0 }
  /** people：路上的貓，擋在車前就停下來等 */
  function step(dt: number, people: Iterable<P>) {
    const list = [...people]
    for (const v of cars) {
      let free = room(v)
      if (v.wait > 0) {
        v.wait -= dt
        free = 0
      } else if (v.stopAt !== null && v.stopAt - v.s < 0.12) {
        v.wait = v.kind === 'bus' ? 4 : 3 + rnd() * 3
        v.stopAt = null
        free = 0
      }
      for (const d of [0.5, 1.4, 2.4]) {
        ahead(v, v.len / 2 + d, probe)
        for (const p of list) if (Math.hypot(p.x - probe.x, p.z - probe.z) < 1.25) free = Math.min(free, d - 0.5)
      }
      // 彎道裡慢一點，快到障礙前平順減速
      const cap = v.cur.from ? (v.cur.len - v.s < 3 ? 2.2 : v.speed) : 1.9
      const want = free <= 0.03 ? 0 : Math.min(cap, v.speed, Math.sqrt(2 * 2.4 * free) + 0.05)
      v.v += Math.max(-7 * dt, Math.min(1.8 * dt, want - v.v))
      if (free <= 0.03) v.v = Math.min(v.v, 0.2) * (free <= 0 ? 0 : 1)
      v.s += Math.min(Math.max(0, v.v * dt), Math.max(0, free))
      if (v.s >= v.cur.len) {
        v.s -= v.cur.len
        v.prev = v.cur
        if (v.cur.from) v.cur = v.next
        else {
          v.cur = v.after
          plan(v)
          enterLane(v)
        }
      }
      // 車尾離開路口才讓下一台進去
      if (v.cur.from && v.s > v.len / 2 && owner.get(v.cur.from) === v) owner.delete(v.cur.from)
    }
  }
  return { cars, step, ahead }
}
