// 第二條賽道「蒙地貓羅」：沒有交叉橋、有爬坡和隧道。這個檔案整個切到這條賽道上測
import { beforeAll, describe, expect, it } from 'vitest'
import type { Personality } from '../data/npcs'
import { trackDef } from '../data/tracks'
import { KART, gridKart, stepKart, type Kart } from './kart'
import { createLap, startLap, updateLap } from './lapTimer'
import { RACE_LAPS, makeField, steerTo, stepField } from './raceField'
import { TRACK, TRACK_ID, lateral, setTrack } from './raceTrack'

beforeAll(() => setTrack('monaco'))

describe('蒙地貓羅賽道：形狀', () => {
  it('有登記在賽道清單裡，切得過去', () => {
    expect(trackDef('monaco').id).toBe('monaco')
    expect(TRACK_ID).toBe('monaco')
  })
  it('一圈約 500～560，沒有交叉橋', () => {
    expect(TRACK.length).toBeGreaterThan(500)
    expect(TRACK.length).toBeLessThan(560)
    expect(TRACK.crossing).toBeNull()
  })
  it('不同路段中線至少相距 7.8，護欄不會疊在一起', () => {
    const P = TRACK.pts.filter((_, k) => k % 3 === 0)
    let min = Infinity
    for (const a of P)
      for (const b of P) {
        const ds = Math.abs(a.s - b.s)
        if (Math.min(ds, TRACK.length - ds) > 30) min = Math.min(min, Math.hypot(a.x - b.x, a.z - b.z))
      }
    expect(min).toBeGreaterThanOrEqual(7.8)
  })
  it('最急的彎（髮夾彎）半徑還是大於護欄寬度', () => {
    const n = TRACK.pts.length
    let min = Infinity
    for (let i = 0; i < n; i++) {
      const a = TRACK.pts[i]
      const b = TRACK.pts[(i + 4) % n]
      const turn = Math.abs(Math.asin(Math.max(-1, Math.min(1, a.tx * b.tz - a.tz * b.tx))))
      if (turn > 1e-4) min = Math.min(min, 2 / turn)
    }
    expect(min).toBeGreaterThan(3.6)
    expect(min).toBeLessThan(6) // 真的有一個很急的彎
  })
  it('起點在平地，賭場那段爬到 4 公尺左右，坡度不會太陡', () => {
    expect(TRACK.pts[0].y).toBe(0)
    const top = Math.max(...TRACK.pts.map((p) => p.y))
    expect(top).toBeGreaterThan(3.5)
    expect(top).toBeLessThan(5)
    const n = TRACK.pts.length
    for (let i = 0; i < n; i++) {
      const a = TRACK.pts[i], b = TRACK.pts[(i + 1) % n]
      expect(Math.abs(b.y - a.y) / Math.hypot(b.x - a.x, b.z - a.z)).toBeLessThan(0.2)
    }
  })
  it('隧道在平地那段，長 30 以上', () => {
    const t = TRACK.tunnel!
    expect(t).toBeTruthy()
    expect(t[1] - t[0]).toBeGreaterThan(30)
    for (const p of TRACK.pts) if (p.s >= t[0] && p.s <= t[1]) expect(p.y).toBeLessThan(0.3)
  })
})

const DT = 1 / 60
/** 看著前方幾公尺的中線開 */
function autopilot(k: Kart) {
  const n = TRACK.pts.length
  const p = TRACK.pts[(k.i + 12) % n]
  let d = Math.atan2(p.x - k.x, p.z - k.z) - k.yaw
  d = Math.atan2(Math.sin(d), Math.cos(d))
  return Math.max(-1, Math.min(1, -d * 3))
}

describe('蒙地貓羅賽道：開得完', () => {
  it('沿著中線可以跑完兩圈，圈時 30～60 秒，不出界', () => {
    const k = gridKart()
    const lap = createLap(TRACK.length)
    startLap(lap, TRACK.pts[k.i].s, 0)
    let t = 0
    while (lap.laps.length < 2 && t < 150) {
      stepKart(k, { steer: autopilot(k), brake: false }, DT)
      t += DT
      expect(Math.abs(lateral(TRACK, k.i, k.x, k.z))).toBeLessThanOrEqual(KART.wall + 0.05)
      updateLap(lap, TRACK.pts[k.i].s, t * 1000)
    }
    expect(lap.laps).toHaveLength(2)
    expect(lap.laps[1]).toBeGreaterThan(30_000)
    expect(lap.laps[1]).toBeLessThan(60_000)
  })
  it('居民大賽 8 台車都跑得完 3 圈，沒有車卡住或出界', () => {
    const PEOPLE: Personality[] = ['peppy', 'cool', 'smart', 'gentle', 'lazy', 'peppy', 'gentle']
    let seed = 7
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647
    const f = makeField(PEOPLE.map((personality, i) => ({ id: `n${i}`, personality })), rnd)
    const me = f[f.length - 1]
    const moved = new Map<string, number>()
    let t = 0
    const dt = 1 / 30
    while (f.some((r) => r.finish === null) && t < 400) {
      t += dt
      stepField(f, { steer: steerTo(me.kart, 0.8), brake: false }, t, dt)
      for (const r of f) {
        expect(Math.abs(lateral(TRACK, r.kart.i, r.kart.x, r.kart.z))).toBeLessThan(KART.wall + 0.9)
        if (r.kart.speed > 3 || r.finish !== null) moved.set(r.id, t)
        else if (t > 3) expect(t - (moved.get(r.id) ?? 0)).toBeLessThan(4)
      }
    }
    for (const r of f) expect(r.finish).not.toBeNull()
    expect(me.dist).toBeGreaterThanOrEqual(RACE_LAPS * TRACK.length)
  })
})
