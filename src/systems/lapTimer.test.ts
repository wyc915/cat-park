import { describe, expect, it } from 'vitest'
import { createLap, startLap, updateLap } from './lapTimer'

const L = 480
/** 從 from 走到 to（可以超過一圈、可以倒退），每單位 80ms */
function drive(st: ReturnType<typeof createLap>, from: number, to: number, clock: { t: number }) {
  const out: number[] = []
  const d = to > from ? 1 : -1
  for (let s = from; s !== to; s += d) {
    clock.t += 80
    const r = updateLap(st, (((s + d) % L) + L) % L, clock.t)
    if (r !== null) out.push(r)
  }
  return out
}

describe('lapTimer', () => {
  it('跑完一圈回傳圈時', () => {
    const st = createLap(L), c = { t: 1000 }
    startLap(st, 0, c.t)
    expect(drive(st, 0, L, c)).toEqual([L * 80])
  })
  it('兩圈回傳兩次', () => {
    const st = createLap(L), c = { t: 1000 }
    startLap(st, 0, c.t)
    expect(drive(st, 0, L * 2, c)).toEqual([L * 80, L * 80])
    expect(st.laps).toHaveLength(2)
  })
  it('跳過檢查點不算圈', () => {
    const st = createLap(L), c = { t: 0 }
    startLap(st, 0, c.t)
    drive(st, 0, 190, c)
    updateLap(st, 300, c.t) // 抄近路
    expect(drive(st, 300, L + 5, c)).toEqual([])
  })
  it('倒車越過起跑線不算圈，也不能來回壓線騙圈', () => {
    const st = createLap(L), c = { t: 0 }
    startLap(st, 5, c.t)
    expect(drive(st, 5, -20, c)).toEqual([])
    expect(drive(st, -20, 10, c)).toEqual([])
    expect(drive(st, 10, L + 5, c)).toHaveLength(1)
  })
  it('快到終點時倒退再前進，仍然算完成', () => {
    const st = createLap(L), c = { t: 0 }
    startLap(st, 0, c.t)
    drive(st, 0, L - 5, c)
    drive(st, L - 5, L - 40, c)
    expect(drive(st, L - 40, L + 2, c)).toHaveLength(1)
  })
  it('檢查點剛好落在取樣點上也不會漏掉', () => {
    const len = 459.187, n = 918
    const st = createLap(len)
    startLap(st, 0, 0)
    let laps = 0
    for (let i = 1; i <= n; i++) if (updateLap(st, ((i % n) / n) * len, i) !== null) laps++
    expect(laps).toBe(1)
  })
  it('還沒開始不計時', () => {
    expect(drive(createLap(L), 0, L + 5, { t: 0 })).toEqual([])
  })
})
