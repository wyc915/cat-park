import { expect, it } from 'vitest'
import { BUILDINGS, footD } from './buildings'
import { MAP_H, MAP_W, mapX, mapY, RACE_H, raceX, raceY } from './clayMap'
import { PLAY_BOUNDS } from './island'
import { RACE_ISLAND } from './raceway'

it('往南走，大地圖上的圖釘一定往下，而且不會跑出圖外', () => {
  let last = 0
  for (let z = PLAY_BOUNDS.minZ - 2; z <= PLAY_BOUNDS.maxZ + 2; z += 0.25) {
    const y = mapY(z)
    expect(y).toBeGreaterThanOrEqual(last)
    expect(y).toBeLessThanOrEqual(MAP_H)
    last = y
  }
  for (const x of [-80, PLAY_BOUNDS.minX, 0, PLAY_BOUNDS.maxX, 80]) expect(mapX(x)).toBeGreaterThan(0), expect(mapX(x)).toBeLessThan(MAP_W)
})

it('大地圖上每間店都有自己的位置，彼此隔得開', () => {
  const at = BUILDINGS.map((b) => [mapX(b.x), mapY(b.z + footD(b) / 2)])
  at.forEach(([x, y], i) => at.slice(i + 1).forEach(([u, v]) => expect(Math.abs(x - u) > 90 || Math.abs(y - v) > 65).toBe(true)))
})

it('賽車島大地圖：往東一定往右、往南一定往下，整座島都在圖裡', () => {
  const { cx, cz, hx, hz } = RACE_ISLAND
  for (const [f, c, h, max] of [[raceX, cx, hx, MAP_W], [raceY, cz, hz, RACE_H]] as const) {
    for (let v = c - h; v < c + h; v += 0.5) expect(f(v + 0.5)).toBeGreaterThan(f(v))
    for (const v of [c - h - 30, c + h + 30]) expect(f(v)).toBeGreaterThan(0), expect(f(v)).toBeLessThan(max)
  }
})
