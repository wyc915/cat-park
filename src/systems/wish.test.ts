import { describe, expect, it } from 'vitest'
import { reachDist } from '../scenes/common/types'
import { wishReturn } from './wish'

describe('許願池回禮', () => {
  it('偶爾會回魚乾幣，但平均拿回來的比丟進去的少（不能一直丟來賺錢）', () => {
    let seed = 3
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647
    let total = 0
    let hits = 0
    const N = 20000
    for (let i = 0; i < N; i++) {
      const n = wishReturn(rnd)
      expect(n).toBeGreaterThanOrEqual(0)
      total += n
      if (n > 0) hits++
    }
    expect(hits / N).toBeGreaterThan(0.1)
    expect(hits / N).toBeLessThan(0.25)
    expect(total / N).toBeLessThan(1)
  })
  it('回禮至少 2 枚（比丟進去的多才有驚喜感）', () => {
    expect(wishReturn(() => 0)).toBeGreaterThanOrEqual(2)
    expect(wishReturn(() => 0.999)).toBe(0)
  })
})

describe('互動範圍', () => {
  it('一般的互動：離中心多遠', () => {
    expect(reachDist({ pos: { x: 0, z: 0 } }, 3, 4)).toBeCloseTo(5)
  })
  it('圓環形的互動（像許願池）：離池邊多遠，繞一圈每個位置都一樣', () => {
    const it = { pos: { x: 0, z: 0 }, ring: 2 }
    for (let a = 0; a < Math.PI * 2; a += 0.3) expect(reachDist(it, Math.cos(a) * 2.3, Math.sin(a) * 2.3)).toBeCloseTo(0.3)
  })
})
