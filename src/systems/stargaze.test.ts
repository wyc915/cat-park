import { describe, expect, it } from 'vitest'
import { SKY, ZODIAC } from '../data/zodiac'
import { drawChart, type SkyCharts } from './stargaze'

const PICTURES = Object.keys(import.meta.glob('/public/zodiac/*.webp'))
const empty: SkyCharts = { day: '', id: null, found: {} }

describe('望遠鏡', () => {
  it('同一天看幾次都是同一張，也不會重複收集', () => {
    const a = drawChart(empty, 'd1')
    expect(a.fresh).toBe(true)
    for (let i = 0; i < 20; i++) {
      const b = drawChart(a.charts, 'd1')
      expect(b.id).toBe(a.id)
      expect(b.fresh).toBe(false)
      expect(b.charts).toBe(a.charts)
    }
  })

  it('隔天一定換一張，十二天收集完；之後也不會連續兩天一樣', () => {
    let c = empty
    let last: string | null = null
    for (let d = 1; d <= 60; d++) {
      const r = drawChart(c, `d${d}`)
      expect(r.id).not.toBe(last)
      expect(r.fresh).toBe(d <= 12)
      last = r.id
      c = r.charts
    }
    expect(Object.keys(c.found)).toHaveLength(12)
  })

  it('第一天看到哪一張是隨機的', () => {
    const seen = new Set(ZODIAC.map((_, i) => drawChart(empty, 'd', () => (i + 0.5) / 12).id))
    expect(seen.size).toBe(12)
    expect(drawChart(empty, 'd', () => 1).id).toBeTruthy()
  })
})

describe('星空圖', () => {
  it.each(ZODIAC.map((z) => [z.name, z] as const))('%s：星星都在貓咪上方的天空裡、連線接得上、有圖片', (_, z) => {
    for (const [x, y] of z.stars) { expect(Math.abs(x - SKY.x)).toBeLessThanOrEqual(SKY.w / 2 + 1e-6); expect(Math.abs(y - SKY.y)).toBeLessThanOrEqual(SKY.h / 2 + 1e-6) }
    expect(new Set(z.paths.flat()).size).toBe(z.stars.length)
    // 每一段線都連在一起，沒有落單的星星
    const seen = new Set(z.paths[0])
    for (let n = 0; n < z.paths.length; n++) for (const p of z.paths) if (p.some((i) => seen.has(i))) p.forEach((i) => seen.add(i))
    expect(seen.size).toBe(z.stars.length)
    expect(z.stars[z.bright]).toBeDefined()
    expect(PICTURES).toContain(`/public/zodiac/${z.id}.webp`)
  })

  it('方向和抬頭看到的一樣：東方在左、北方在上', () => {
    const leo = ZODIAC.find((z) => z.id === 'leo')!
    // 軒轅十四在右、五帝座一（獅子尾巴）在左
    expect(leo.stars[leo.bright][0]).toBeGreaterThan(leo.stars[4][0])
    const sco = ZODIAC.find((z) => z.id === 'sco')!
    // 心宿二在尾巴的上方
    expect(sco.stars[sco.bright][1]).toBeLessThan(sco.stars[10][1])
  })
})
