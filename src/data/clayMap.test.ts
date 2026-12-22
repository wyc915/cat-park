import { expect, it } from 'vitest'
import { BUILDINGS, footD } from './buildings'
import { MAP_H, MAP_W, mapX, mapY } from './clayMap'
import { PLAY_BOUNDS } from './island'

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
