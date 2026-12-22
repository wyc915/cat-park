import { describe, expect, it } from 'vitest'
import { LANES, makeTraffic } from './traffic'
import { ROAD_HALF, AVENUES, STREETS } from '../data/townMap'

const seeded = (n: number) => () => ((n = (n * 16807) % 2147483647) - 1) / 2147483646
const P = { x: 0, z: 0 }

describe('小鎮車流', () => {
  it('開十分鐘：不塞死、不互撞、不開出馬路，而且每台走的路都不一樣', () => {
    for (const seed of [3, 77, 2026]) {
      const t = makeTraffic(seeded(seed))
      const seen = t.cars.map(() => new Set<string>())
      const still = t.cars.map(() => 0)
      let worst = 0
      let off = 0
      let near = 99
      for (let f = 0; f < 600 * 30; f++) {
        t.step(1 / 30, [])
        t.cars.forEach((v, i) => {
          if (v.cur.from) seen[i].add(v.cur.id)
          still[i] = v.v < 0.05 ? still[i] + 1 / 30 : 0
          worst = Math.max(worst, still[i])
        })
        if (f % 5) continue
        const mid = t.cars.map((v) => ({ ...t.ahead(v, 0, P) }))
        mid.forEach((a, i) => {
          if (!AVENUES.some(([z]) => Math.abs(a.z - z) < ROAD_HALF) && !STREETS.some(([x]) => Math.abs(a.x - x) < ROAD_HALF)) off++
          for (let j = i + 1; j < mid.length; j++) near = Math.min(near, Math.hypot(a.x - mid[j].x, a.z - mid[j].z))
        })
      }
      expect(off).toBe(0)
      expect(near).toBeGreaterThan(1.4)
      expect(worst).toBeLessThan(45)
      seen.forEach((s, i) => expect(s.size).toBeGreaterThan(t.cars[i].kind === 'bus' ? 3 : 5))
      // 公車只走主要道路；全部車道都有車經過
      const all = new Set(seen.flatMap((s) => [...s]))
      expect(all.size).toBe(LANES.length)
    }
  })

  it('貓擋在車前就停下來，走開後繼續開', () => {
    const t = makeTraffic(seeded(5))
    const v = t.cars[1]
    const cat = { ...t.ahead(v, v.len / 2 + 5, P) }
    for (let f = 0; f < 300; f++) t.step(1 / 30, [cat])
    expect(v.v).toBe(0)
    expect(Math.hypot(t.ahead(v, 0, P).x - cat.x, P.z - cat.z)).toBeGreaterThan(v.len / 2 + 0.5)
    const s = v.s
    for (let f = 0; f < 60; f++) t.step(1 / 30, [])
    expect(v.s === s && v.v === 0).toBe(false)
  })
})
