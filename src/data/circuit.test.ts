import { describe, expect, it } from 'vitest'
import { contourLoop } from '../systems/contour'
import { trackOf } from '../systems/raceTrack'
import { circuitLand, insideTrack } from './circuit'

const T = trackOf('seabreeze')
const land = circuitLand(T)

describe('比賽空間的陸地', () => {
  it('賽道上每一點都在岸上，而且離海至少 4', () => {
    for (const p of T.pts) expect(land.dist(p.x, p.z)).toBeLessThan(-4)
  })
  it('8 字形兩個圈的內側都是陸地', () => {
    // 圈內離賽道最遠的地方大約 10，用 > 7 找內側的點：西半、東半都要有
    const deep: { x: number; z: number }[] = []
    for (let x = land.box[0]; x < land.box[1]; x += 2)
      for (let z = land.box[2]; z < land.box[3]; z += 2) if (insideTrack(T, x, z) && land.toTrack(x, z) > 7) deep.push({ x, z })
    expect(deep.some((p) => p.x < -20)).toBe(true)
    expect(deep.some((p) => p.x > 20)).toBe(true)
    for (const p of deep) expect(land.dist(p.x, p.z)).toBeLessThan(0)
  })
  it('離賽道遠的外側是海', () => {
    const [x0, x1, z0, z1] = land.box
    for (const [x, z] of [[x0 + 5, z0 + 5], [x1 - 5, z1 - 5], [(x0 + x1) / 2, z0 + 3], [x0 - 20, 0]]) expect(land.dist(x, z)).toBeGreaterThan(5)
  })
  it('海岸線串得成一整圈', () => {
    const loop = contourLoop(land.dist, land.box, 1)
    expect(loop.length).toBeGreaterThan(300)
    const a = loop[0], b = loop[loop.length - 1]
    expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeLessThan(2)
  })
  it('取樣點是奇數個的賽道（蒙地貓羅）也算得對：起跑線左右兩邊遠處不是賽道內側', () => {
    const M = trackOf('monaco')
    expect(M.pts.length % 2).toBe(1)
    const z = M.pts[0].z
    const xs = M.pts.map((p) => p.x)
    expect(insideTrack(M, Math.min(...xs) - 30, z)).toBe(false)
    expect(insideTrack(M, Math.max(...xs) + 30, z)).toBe(false)
  })
})
