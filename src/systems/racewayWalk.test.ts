import { describe, expect, it } from 'vitest'
import { TRACK, WALL } from './raceTrack'
import { TIRE_H, walkHeight } from './racewayWalk'

const P = TRACK.pts
const at = (s: number, lat: number) => {
  const p = P[Math.round(((s % TRACK.length) / TRACK.length) * P.length) % P.length]
  return { x: p.x - p.tz * lat, z: p.z + p.tx * lat }
}
/** 沿著一條路線一步一步走，回傳每一步的高度（走不過去就停在原地） */
function walk(path: { x: number; z: number }[], y0 = 0) {
  let y = y0
  const out: (number | null)[] = []
  let from = path[0]
  for (const q of path) {
    for (let k = 1; k <= 10; k++) {
      const x = from.x + ((q.x - from.x) * k) / 10, z = from.z + ((q.z - from.z) * k) / 10
      const h = walkHeight(x, z, y)
      out.push(h)
      if (h === null) return out
      y = h
    }
    from = q
  }
  return out
}

describe('賽車島走路', () => {
  it('草地和賽道上都走得到，跨過輪胎牆時會踩上去再下來', () => {
    const hs = walk([at(100, -WALL - 3), at(100, 0), at(100, WALL + 3)])
    expect(hs.every((h) => h !== null)).toBe(true)
    expect(Math.max(...(hs as number[]))).toBeGreaterThan(TIRE_H * 0.8)
    expect(hs.at(-1)).toBeCloseTo(0, 1)
  })
  it('沿著賽道可以走上交叉橋，再從另一頭下來', () => {
    const { sOver } = TRACK.crossing
    const path = Array.from({ length: 41 }, (_, i) => at(sOver - 40 + i * 2, 0))
    const hs = walk(path)
    expect(hs.every((h) => h !== null)).toBe(true)
    expect(Math.max(...(hs as number[]))).toBeGreaterThan(2)
  })
  it('沿著下層的路可以從橋洞底下穿過', () => {
    const { sUnder } = TRACK.crossing
    const hs = walk(Array.from({ length: 11 }, (_, i) => at(sUnder - 10 + i * 2, 0)))
    expect(hs.every((h) => h !== null && h < 0.5)).toBe(true)
  })
  it('從旁邊不能爬上斜坡的側牆，在橋上也不能直接跳下去', () => {
    const s = TRACK.crossing.sOver - 14 // 斜坡中段，已經有一公尺多高
    expect(walk([at(s, WALL + 3), at(s, 0)]).at(-1)).toBeNull()
    const top = at(TRACK.crossing.sOver - 3, 0)
    const y = walkHeight(top.x, top.z, 2.43)!
    expect(walk([top, at(TRACK.crossing.sOver - 3, WALL + 3)], y).at(-1)).toBeNull()
  })
  it('只能踩進淺水，不能一直往海裡走', () => {
    expect(walkHeight(0, 54.5, 0)).toBeNull()
    expect(walkHeight(0, 49.8, 0)).not.toBeNull()
  })
})
