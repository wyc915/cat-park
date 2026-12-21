// 賽道幾何：控制點 → 等距取樣的中線（含路面高度），以及「現在在賽道的哪裡」
import * as THREE from 'three'
import { DEFAULT_TRACK, trackDef } from '../data/tracks'

export interface TrackSample {
  x: number
  z: number
  y: number // 路面高度（交叉橋或爬坡那段大於 0）
  s: number // 從起點算起的距離
  tx: number // 行進方向（單位向量）
  tz: number
}
export interface Track {
  pts: TrackSample[]
  length: number
  halfWidth: number
  /** 8 字形的交叉點；沒有交叉橋的賽道是 null */
  crossing: { x: number; z: number; sUnder: number; sOver: number } | null
  /** 隧道：[開始, 結束]（從起點算起的距離） */
  tunnel: [number, number] | null
  /** 路面高度是地形（爬坡）：比賽空間的地面要跟著隆起；交叉橋則是架空的 */
  hilly: boolean
}
interface Options {
  step?: number
  halfWidth?: number
  bridgeH?: number
  plateau?: number // 橋面平的那段多長
  ramp?: number // 兩側斜坡多長
  bridge?: boolean // 8 字形、有交叉橋
  hills?: [number, number][] // [比例, 高度]
  tunnel?: [number, number] // [開始比例, 結束比例]
}

/** 護欄離中線的距離 */
export const WALL = 3.4

export function buildTrack(ctrl: [number, number][], { step = 0.5, halfWidth = 2.5, bridgeH = 2.4, plateau = 10, ramp = 22, bridge = true, hills, tunnel }: Options = {}): Track {
  const curve = new THREE.CatmullRomCurve3(ctrl.map(([x, z]) => new THREE.Vector3(x, 0, z)), true, 'centripetal')
  curve.arcLengthDivisions = ctrl.length * 40
  const length = curve.getLength()
  const n = Math.round(length / step)
  const p = curve.getSpacedPoints(n).slice(0, n)
  const pts = p.map((a, i): TrackSample => {
    const b = p[(i + 1) % n]
    const c = p[(i + n - 1) % n]
    const d = Math.hypot(b.x - c.x, b.z - c.z)
    return { x: a.x, z: a.z, y: 0, s: (i / n) * length, tx: (b.x - c.x) / d, tz: (b.z - c.z) / d }
  })
  const crossing = bridge ? findCrossing(pts, length) : null
  for (const q of pts) {
    if (crossing) {
      const d = Math.abs(q.s - crossing.sOver) - plateau / 2
      q.y = bridgeH * (1 - THREE.MathUtils.smoothstep(d, 0, ramp))
    } else if (hills) q.y = heightAt(hills, q.s / length)
  }
  return { pts, length, halfWidth, crossing, tunnel: tunnel ? [tunnel[0] * length, tunnel[1] * length] : null, hilly: !!hills }
}

/** 高度曲線：兩個關鍵點之間用 smoothstep 過渡（頭尾接成一圈） */
export function heightAt(keys: [number, number][], f: number) {
  const n = keys.length
  for (let i = 0; i < n; i++) {
    const [a, ya] = keys[i]
    const [b0, yb] = keys[(i + 1) % n]
    const b = i === n - 1 ? b0 + 1 : b0
    const g = f < a && i === n - 1 ? f + 1 : f
    if (g >= a && g <= b) return ya + (yb - ya) * THREE.MathUtils.smoothstep(g, a, b)
  }
  return keys[0][1]
}

/** 8 字形的交叉點：先經過的在橋下，後經過的在橋上 */
function findCrossing(pts: TrackSample[], length: number) {
  const n = pts.length
  const found: Track['crossing'][] = []
  for (let i = 0; i < n; i++) {
    const a = pts[i], b = pts[(i + 1) % n]
    for (let j = i + 2; j < n; j++) {
      const c = pts[j], d = pts[(j + 1) % n]
      if (d === a || Math.abs(a.x - c.x) > 2 || Math.abs(a.z - c.z) > 2) continue
      const rx = b.x - a.x, rz = b.z - a.z, sx = d.x - c.x, sz = d.z - c.z
      const den = rx * sz - rz * sx
      if (Math.abs(den) < 1e-9) continue
      const t = ((c.x - a.x) * sz - (c.z - a.z) * sx) / den
      const u = ((c.x - a.x) * rz - (c.z - a.z) * rx) / den
      if (t < 0 || t >= 1 || u < 0 || u >= 1) continue
      found.push({ x: a.x + rx * t, z: a.z + rz * t, sUnder: ((i + t) / n) * length, sOver: ((j + u) / n) * length })
    }
  }
  if (found.length !== 1) throw new Error(`賽道應該剛好交叉一次，現在是 ${found.length} 次`)
  return found[0]
}

/** 離 (x, z) 最近的取樣點。只在 hint 前後找，交叉橋上下才不會跳層；hint < 0 時找整條 */
export function nearestIndex(t: Track, x: number, z: number, hint: number, window = 60) {
  const n = t.pts.length
  let best = 0
  let bestD = Infinity
  const from = hint < 0 ? 0 : hint - window
  const to = hint < 0 ? n - 1 : hint + window
  for (let k = from; k <= to; k++) {
    const i = ((k % n) + n) % n
    const d = (t.pts[i].x - x) ** 2 + (t.pts[i].z - z) ** 2
    if (d < bestD) {
      bestD = d
      best = i
    }
  }
  return best
}

/** 離中線多遠：行進方向的右邊為正 */
export const lateral = (t: Track, i: number, x: number, z: number) => {
  const p = t.pts[i]
  return (x - p.x) * -p.tz + (z - p.z) * p.tx
}

const built = new Map<string, Track>()
/** 依賽道 id 建好幾何資料（建一次就快取起來） */
export function trackOf(id: string): Track {
  let t = built.get(id)
  if (!t) {
    const d = trackDef(id)
    built.set(id, (t = buildTrack(d.ctrl, { bridge: !!d.bridge, hills: d.hills, tunnel: d.tunnel })))
  }
  return t
}
/** 目前這場比賽的賽道（live binding：setTrack 之後，import 的地方讀到的就是新的） */
export let TRACK = trackOf(DEFAULT_TRACK)
export let TRACK_ID = DEFAULT_TRACK
export function setTrack(id: string) {
  TRACK_ID = trackDef(id).id
  TRACK = trackOf(TRACK_ID)
}
