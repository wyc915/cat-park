import { describe, expect, it, vi } from 'vitest'
import { CATALOG_ORDER, FURNITURE, type FurnitureId } from './furniture'
import { ITEMS } from './items'
import { LEVELS } from './raceLevels'
import { SHOPS } from './shops'
import { TRACKS } from './tracks'
import { migrate } from '../store/game'
import { PRIZES, prizeKey, prizeOf } from './trophies'

// 測試環境沒有瀏覽器的資料庫
vi.mock('idb-keyval', () => ({ get: async () => undefined, set: async () => {}, del: async () => {} }))

const PICTURES = Object.keys(import.meta.glob('/public/prize/*.webp')).map((p) => p.split('/').pop()!.replace('.webp', ''))

describe('居民大賽的獎牌與獎盃', () => {
  it('每條賽道的每種難度都有一個，而且都不一樣', () => {
    const all = TRACKS.flatMap((t) => LEVELS.map((l) => prizeOf(t.id, l.id)!))
    expect(all).toHaveLength(12)
    expect(new Set(all.map((p) => p.id)).size).toBe(12)
    expect(new Set(all.map(prizeKey)).size).toBe(12)
  })
  it('簡單是可以戴的獎牌，其餘是家具；都有圖，而且買不到', () => {
    const goods = [...Object.values(SHOPS).flatMap((s) => [...s.items, ...s.weekly]), ...CATALOG_ORDER] as string[]
    for (const p of PRIZES) {
      expect(p.kind).toBe(p.level === 'easy' ? 'medal' : 'trophy')
      if (p.kind === 'medal') expect(ITEMS[p.id].slot).toBe('neck')
      else expect(FURNITURE[p.id as FurnitureId]).toBeTruthy()
      expect(goods).not.toContain(p.id)
    }
    expect(PICTURES.sort()).toEqual(PRIZES.map((p) => p.id as string).sort())
  })
  it('舊存檔已經拿過那座獎盃的，不會再送一次海岸「普通」；沒贏過的照常能拿', () => {
    const key = prizeKey(prizeOf('seabreeze', 'normal')!)
    const old = migrate({ stats: { raceWins: 2 }, storage: { raceTrophy: 1 } }, 2)
    expect(old.stats![key]).toBe(1)
    expect(old.storage!.raceTrophy).toBe(1)
    expect(migrate({ stats: { raceRuns: 3 } }, 2).stats![key]).toBeUndefined()
    // 新版存檔重讀時不再補記
    expect(migrate({ stats: { raceWins: 1 } }, 3).stats![key]).toBeUndefined()
  })
})
