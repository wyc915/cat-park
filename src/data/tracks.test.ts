import { describe, expect, it } from 'vitest'
import { trackOf } from '../systems/raceTrack'
import { TRACKS, bestOf } from './tracks'

describe('tracks', () => {
  it('每條賽道都建得起來、id 不重複', () => {
    for (const t of TRACKS) expect(trackOf(t.id).pts.length).toBeGreaterThan(100)
    expect(new Set(TRACKS.map((t) => t.id)).size).toBe(TRACKS.length)
  })
  it('鈴喵海岸賽道讀得到舊存檔的最佳單圈', () => {
    expect(bestOf({ raceBest: 1234 }, 'seabreeze')).toBe(1234)
    expect(bestOf({}, 'seabreeze')).toBe(0)
  })
})
