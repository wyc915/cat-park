import { describe, expect, it } from 'vitest'
import type { Personality } from '../data/npcs'
import { LEVELS, rewardOf } from '../data/raceLevels'
import { KART } from './kart'
import { RACE_LAPS, finalTime, lapOf, makeField, standings, steerTo, stepField, type Racer } from './raceField'
import { TRACK, lateral } from './raceTrack'

const PEOPLE: Personality[] = ['peppy', 'cool', 'smart', 'gentle', 'lazy', 'peppy', 'gentle']
const npcs = PEOPLE.map((personality, i) => ({ id: `n${i}`, personality }))
let seed = 5
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647
const DT = 1 / 30

/** 玩家用 skill 的功力沿中線開完整場；回傳每台車 */
function runRace(skill: number, each?: (f: Racer[], t: number) => void) {
  const f = makeField(npcs, rnd)
  const me = f[f.length - 1]
  let t = 0
  while (me.finish === null && t < 600) {
    t += DT
    // 功力差一點的玩家：每 4 秒有一段時間在煞車
    stepField(f, { steer: steerTo(me.kart, 0.8), brake: t % 4 > 4 * skill }, t, DT)
    each?.(f, t)
  }
  return { f, me, t }
}

describe('居民大賽', () => {
  it('8 台車排 4 排，玩家在最後，彼此不重疊', () => {
    const f = makeField(npcs, rnd)
    expect(f).toHaveLength(8)
    expect(standings(f)[7].id).toBe('player')
    for (const a of f) for (const b of f) if (a !== b) expect(Math.hypot(a.kart.x - b.kart.x, a.kart.z - b.kart.z)).toBeGreaterThan(2)
  })
  it('跑滿 3 圈才算完賽；途中沒有車出界、卡住或疊在一起', () => {
    const moved = new Map<string, number>()
    let overlap = 0
    const { f, me, t } = runRace(1, (field, now) => {
      for (const r of field) {
        expect(Math.abs(lateral(TRACK, r.kart.i, r.kart.x, r.kart.z))).toBeLessThan(KART.wall + 0.9)
        if (r.kart.speed > 3) moved.set(r.id, now)
        else if (now > 3) expect(now - (moved.get(r.id) ?? 0)).toBeLessThan(4)
      }
      for (const a of field) for (const b of field)
        if (a !== b && a.finish === null && b.finish === null && Math.abs(a.kart.y - b.kart.y) < 1 && Math.hypot(a.kart.x - b.kart.x, a.kart.z - b.kart.z) < 0.7) overlap++
    })
    expect(me.finish).not.toBeNull()
    expect(me.dist).toBeGreaterThanOrEqual(RACE_LAPS * TRACK.length)
    // 一圈約 36～40 秒
    expect(t).toBeGreaterThan(RACE_LAPS * 30)
    expect(t).toBeLessThan(RACE_LAPS * 52)
    expect(overlap).toBeLessThan(30)
    for (const r of f) expect(r.dist).toBeGreaterThan((RACE_LAPS - 1.5) * TRACK.length)
  })
  it('開得好可以上頒獎台，常常踩煞車就會落後，但不會差到天邊', () => {
    const pos = (k: number) => {
      const { f, me } = runRace(k)
      return { p: standings(f).indexOf(me) + 1, gap: f.reduce((m, r) => Math.max(m, r.dist), 0) - me.dist }
    }
    const good = [1, 2, 3].map(() => pos(1).p)
    expect(Math.max(...good)).toBeLessThanOrEqual(3)
    const bad = pos(0.8)
    expect(bad.p).toBeGreaterThan(3)
    expect(bad.gap).toBeLessThan(TRACK.length * 1.2)
  })
  it('名次：先完賽的在前面，其餘看跑多遠；時間也照名次遞增', () => {
    const { f, t } = runRace(0.95)
    const s = standings(f)
    const times = s.map((r) => finalTime(r, t))
    for (let i = 1; i < s.length; i++) expect(times[i]).toBeGreaterThanOrEqual(times[i - 1])
  })
  it('圈數顯示在 1～RACE_LAPS 之間', () => {
    const r = makeField(npcs, rnd)[0]
    expect(lapOf(r)).toBe(1)
    expect(lapOf({ ...r, dist: TRACK.length * 1.5 })).toBe(2)
    expect(lapOf({ ...r, dist: TRACK.length * (RACE_LAPS + 0.2) })).toBe(RACE_LAPS)
  })
  it('獎金：簡單維持 300、150、80、30；專家冠軍 1000；難度越高每個名次都越多', () => {
    expect([1, 2, 3, 4, 8].map((p) => rewardOf('easy', p))).toEqual([300, 150, 80, 30, 30])
    expect(rewardOf('expert', 1)).toBe(1000)
    for (let i = 1; i < LEVELS.length; i++) for (const p of [1, 2, 3, 8]) expect(rewardOf(LEVELS[i].id, p)).toBeGreaterThan(rewardOf(LEVELS[i - 1].id, p))
  })
})
