// 難度與車型：在每條賽道上實際跑，確認難度遞增、沒有車卡住出界、快速賽車過得了每個彎
import { describe, expect, it } from 'vitest'
import type { Personality } from '../data/npcs'
import { LEVELS, type LevelId } from '../data/raceLevels'
import { TRACKS } from '../data/tracks'
import { CARS, FORMULA, KART, gridKart, stepKart, type CarSpec } from './kart'
import { aheadOf, makeField, steerTo, stepField } from './raceField'
import { limitOf, lineOf } from './raceLine'
import { TRACK, lateral, setTrack } from './raceTrack'

const PEOPLE: Personality[] = ['peppy', 'cool', 'smart', 'gentle', 'lazy', 'peppy', 'gentle']
const npcs = PEOPLE.map((personality, i) => ({ id: `n${i}`, personality }))
const DT = 1 / 60

/** 只有居民在跑（玩家的車停在最後面不動）：回傳跑最快的居民完賽時間 */
function winnerTime(level: LevelId, car: CarSpec) {
  let seed = 9
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const f = makeField(npcs, rnd, level, car)
  const rivals = f.slice(0, 7)
  // 玩家一直跟在領先的居民旁邊，追趕和等待都不會啟動
  const me = f[7]
  const moved = rivals.map(() => 0)
  let t = 0
  let out = 0
  let stuck = 0
  while (rivals.some((r) => r.finish === null) && t < 400) {
    t += DT
    me.finish = 0
    me.dist = Math.max(...rivals.map((r) => r.dist))
    stepField(f, { steer: 0, brake: false }, t, DT)
    rivals.forEach((r, i) => {
      out = Math.max(out, Math.abs(lateral(TRACK, r.kart.i, r.kart.x, r.kart.z)))
      if (r.kart.speed > 3 || r.finish !== null) moved[i] = t
      else if (t > 3) stuck = Math.max(stuck, t - moved[i])
    })
  }
  return { best: Math.min(...rivals.map((r) => r.finish ?? Infinity)) / 1000, all: rivals.every((r) => r.finish !== null), out, stuck }
}

describe.each(TRACKS.map((t) => t.id))('難度與車型：%s', (id) => {
  it.each(['kart', 'formula'] as const)('%s：難度越高，第一名越快；沒有車卡住或出界', (car) => {
    setTrack(id)
    const runs = LEVELS.map((l) => winnerTime(l.id, CARS[car]))
    for (const r of runs) {
      expect(r.all).toBe(true)
      expect(r.out).toBeLessThan(KART.wall + 0.9)
      expect(r.stuck).toBeLessThan(4)
    }
    for (let i = 1; i < runs.length; i++) expect(runs[i].best).toBeLessThan(runs[i - 1].best)
  })
  it('方程式照最佳走線跑兩圈：每個彎都過得去，不壓草地、不撞護欄，比卡丁車快 1.5 倍以上', () => {
    setTrack(id)
    const { best } = lineOf(TRACK)
    const lap = (car: CarSpec) => {
      const k = gridKart(3, 0, car)
      const limit = limitOf(TRACK, best, car)
      const L = TRACK.length, n = TRACK.pts.length
      let t = 0, d = -3, one = 0, off = 0, hit = 0, top = 0
      while (d < 2 * L && t < 200) {
        t += DT
        const a = aheadOf(k), s0 = TRACK.pts[k.i].s
        stepKart(k, { steer: steerTo(k, best.lane[(k.i + a) % n], a), brake: false, top: Math.min(1, limit[(k.i + 2) % n] / (car.max * (1 - car.scrub * Math.abs(k.steer)))) }, DT)
        d += ((TRACK.pts[k.i].s - s0 + L * 1.5) % L) - L / 2
        if (d < L) one = t
        if (k.off) off += DT
        hit = Math.max(hit, k.bump)
        top = Math.max(top, k.speed)
      }
      return { time: t - one, off, hit, top }
    }
    const slow = lap(KART), fast = lap(FORMULA)
    expect(fast.off).toBeLessThan(0.3)
    expect(fast.hit).toBe(0)
    expect(fast.top).toBeGreaterThan(KART.max * 1.9)
    expect(slow.time / fast.time).toBeGreaterThan(1.5)
  })
  it('普通以上每個居民整場都會失誤，難度越高失誤越少', () => {
    setTrack(id)
    let seed = 3
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647
    const count = (l: LevelId) => {
      let sum = 0
      for (let g = 0; g < 40; g++) for (const r of makeField(npcs, rnd, l).slice(0, 7)) {
        expect(r.slips.length).toBeGreaterThan(0)
        sum += r.slips.length
      }
      return sum
    }
    const [normal, hard, expert] = [count('normal'), count('hard'), count('expert')]
    expect(hard).toBeLessThan(normal)
    expect(expert).toBeLessThan(hard)
  })
  it('居民的極速不會超過玩家開的同款車', () => {
    setTrack(id)
    for (const l of LEVELS)
      for (const car of [KART, FORMULA]) {
        const f = makeField(npcs, () => 0.99, l.id, car)
        for (let t = 0; t < 40; t += DT) {
          stepField(f, { steer: 0, brake: true }, t, DT)
          for (const r of f) expect(r.kart.speed).toBeLessThanOrEqual(car.max)
        }
      }
  })
})
