import { describe, expect, it } from 'vitest'
import { RACE_CTRL } from '../data/raceway'
import { TRACK, buildTrack, lateral, nearestIndex } from './raceTrack'

const at = (s: number) => Math.round((s / TRACK.length) * TRACK.pts.length) % TRACK.pts.length

describe('raceTrack', () => {
  it('一圈長度約 485', () => {
    expect(TRACK.length).toBeGreaterThan(440)
    expect(TRACK.length).toBeLessThan(530)
  })
  it('恰好一個交叉點，橋上那次在後半圈', () => {
    expect(TRACK.crossing!.sOver).toBeGreaterThan(TRACK.length / 2)
    expect(TRACK.crossing!.sUnder).toBeLessThan(TRACK.length / 2)
  })
  it('交叉點：橋上高 2.4、橋下高 0，而且不會跳層', () => {
    const { x, z, sUnder, sOver } = TRACK.crossing!
    const u = TRACK.pts[nearestIndex(TRACK, x, z, at(sUnder))]
    const o = TRACK.pts[nearestIndex(TRACK, x, z, at(sOver))]
    expect(u.y).toBe(0)
    expect(o.y).toBeCloseTo(2.4)
    expect(Math.abs(u.s - sUnder)).toBeLessThan(3)
    expect(Math.abs(o.s - sOver)).toBeLessThan(3)
  })
  it('不同路段中線至少相距 7（交叉點附近除外）', () => {
    const P = TRACK.pts.filter((_, k) => k % 4 === 0)
    const far = (p: { x: number; z: number }) => Math.hypot(p.x - TRACK.crossing!.x, p.z - TRACK.crossing!.z) > 12
    let min = Infinity
    for (const a of P)
      for (const b of P) {
        const ds = Math.abs(a.s - b.s)
        if (Math.min(ds, TRACK.length - ds) > 30 && far(a) && far(b)) min = Math.min(min, Math.hypot(a.x - b.x, a.z - b.z))
      }
    expect(min).toBeGreaterThanOrEqual(7)
  })
  it('彎道半徑都大於護欄寬度，內側路緣不會打結', () => {
    const n = TRACK.pts.length
    let min = Infinity
    for (let i = 0; i < n; i++) {
      const a = TRACK.pts[i]
      const b = TRACK.pts[(i + 4) % n]
      const turn = Math.abs(Math.asin(Math.max(-1, Math.min(1, a.tx * b.tz - a.tz * b.tx))))
      if (turn > 1e-4) min = Math.min(min, 2 / turn)
    }
    expect(min).toBeGreaterThan(3.6)
  })
  it('lateral 右側為正', () => {
    const p = TRACK.pts[100]
    expect(lateral(TRACK, 100, p.x - p.tz * 2, p.z + p.tx * 2)).toBeCloseTo(2)
  })
  it('起點路面高度為 0，重建結果一致', () => {
    expect(TRACK.pts[0].y).toBe(0)
    expect(buildTrack(RACE_CTRL).length).toBeCloseTo(TRACK.length)
  })
})
