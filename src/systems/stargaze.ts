import { ZODIAC, type ZodiacId } from '../data/zodiac'

export interface SkyCharts {
  day: string
  id: ZodiacId | null
  found: Partial<Record<ZodiacId, string>>
}

/**
 * 看望遠鏡：同一天永遠是同一張；換日後從還沒收集到的裡面隨機挑，
 * 全部收集完之後就隨機輪流，但不會和前一次一樣。
 */
export function drawChart(charts: SkyCharts, today: string, rand = Math.random): { charts: SkyCharts; id: ZodiacId; fresh: boolean } {
  if (charts.day === today && charts.id) return { charts, id: charts.id, fresh: false }
  const missing = ZODIAC.filter((z) => !charts.found[z.id])
  const pool = missing.length ? missing : ZODIAC.filter((z) => z.id !== charts.id)
  const { id } = pool[Math.min(pool.length - 1, Math.floor(rand() * pool.length))]
  const fresh = !charts.found[id]
  return { charts: { day: today, id, found: fresh ? { ...charts.found, [id]: today } : charts.found }, id, fresh }
}
