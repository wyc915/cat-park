// 第三條賽道「斯帕喵森林」：形狀、高低起伏、樹林
import { beforeAll, describe, expect, it } from 'vitest'
import { circuitLand } from '../data/circuit'
import { TRACK, WALL, setTrack } from './raceTrack'
import { FOREST_SAND, TREE_CLEAR, forestLayout } from '../scenes/raceway/Forest'

beforeAll(() => setTrack('spa'))

describe('斯帕喵森林賽道', () => {
  it('一圈約 800，沒有交叉橋，路段之間不會擠在一起', () => {
    expect(TRACK.length).toBeGreaterThan(780)
    expect(TRACK.length).toBeLessThan(820)
    expect(TRACK.crossing).toBeNull()
    const P = TRACK.pts.filter((_, k) => k % 3 === 0)
    let min = Infinity
    for (const a of P)
      for (const b of P) {
        const ds = Math.abs(a.s - b.s)
        if (Math.min(ds, TRACK.length - ds) > 30) min = Math.min(min, Math.hypot(a.x - b.x, a.z - b.z))
      }
    expect(min).toBeGreaterThan(WALL * 2 + 1)
  })
  it('最急的彎半徑大於護欄寬度', () => {
    const n = TRACK.pts.length
    let min = Infinity
    for (let i = 0; i < n; i++) {
      const a = TRACK.pts[i], b = TRACK.pts[(i + 4) % n]
      const turn = Math.abs(Math.asin(Math.max(-1, Math.min(1, a.tx * b.tz - a.tz * b.tx))))
      if (turn > 1e-4) min = Math.min(min, 2 / turn)
    }
    expect(min).toBeGreaterThan(3.8)
  })
  it('高低差約 10，坡度不會太陡，頭尾接得起來', () => {
    const ys = TRACK.pts.map((p) => p.y)
    expect(Math.min(...ys)).toBeGreaterThan(0.3)
    expect(Math.max(...ys) - Math.min(...ys)).toBeGreaterThan(9)
    const n = TRACK.pts.length
    for (let i = 0; i < n; i++) {
      const a = TRACK.pts[i], b = TRACK.pts[(i + 1) % n]
      expect(Math.abs(b.y - a.y) / Math.hypot(b.x - a.x, b.z - a.z)).toBeLessThan(0.2)
    }
  })
  it('兩旁有很多樹，但都離護欄有一段距離；路面高過旁邊的地', () => {
    const land = circuitLand(TRACK, [], FOREST_SAND)
    const { trees } = forestLayout(TRACK, land, { x: 999, z: 999, r: 1 })
    expect(trees.length).toBeGreaterThan(1200)
    for (const p of trees) expect(land.toTrack(p.x, p.z)).toBeGreaterThanOrEqual(TREE_CLEAR)
    for (let i = 0; i < TRACK.pts.length; i += 4) {
      const p = TRACK.pts[i]
      expect(land.ground(p.x, p.z)).toBeLessThan(p.y + 0.05)
    }
  })
})
