import { describe, expect, it, vi } from 'vitest'
import { NPCS, workScene } from './npcs'
import { EXTRA_SEATS, TABLE_SETS, seatsIn } from './seats'
import { SHOPS } from './shops'
import { ITEMS } from './items'
import { CROP_OF, isVeg, stageName } from '../systems/yard'
import { inSeason } from '../systems/daily'
import { setColliders, standSpot } from '../scenes/interiors/seating'
import { PLAYER_R, edgeDist } from '../scenes/common/types'
import type { SceneKey } from './npcs'

// 測試環境沒有 indexedDB：存檔換成空的
vi.mock('idb-keyval', () => ({ get: async () => undefined, set: async () => {}, del: async () => {} }))

const scenes = Object.keys(TABLE_SETS) as SceneKey[]

describe('店裡的桌椅', () => {
  it.each(scenes)('%s 有 3 組桌椅，每組至少兩張椅子', (scene) => {
    expect(TABLE_SETS[scene]).toHaveLength(3)
    for (const t of TABLE_SETS[scene]!) expect(t.seats.length).toBeGreaterThanOrEqual(2)
  })
  it.each(scenes)('%s 的座位不重疊、不擋住門口，站起來有空地', (scene) => {
    const cols = setColliders(scene)
    const seats = TABLE_SETS[scene]!.flatMap((t) => t.seats)
    for (const s of seats) {
      expect(Math.abs(s.x) < 0.95 && s.z > 0.6).toBe(false)
      for (const o of seats) if (o !== s) expect(Math.hypot(o.x - s.x, o.z - s.z)).toBeGreaterThan(0.7)
      const p = standSpot(s, cols)
      for (const c of cols) expect(edgeDist(c, p.x, p.z)).toBeGreaterThanOrEqual(PLAYER_R - 1e-6)
    }
  })
  it('座位代號不重複', () => {
    const ids = [...new Set([...scenes, ...Object.keys(EXTRA_SEATS)] as SceneKey[])].flatMap((s) => seatsIn(s).map((x) => x.id))
    expect(new Set(ids).size).toBe(ids.length)
  })
  it('來作客的居民坐在真的椅子上', () => {
    for (const npc of Object.values(NPCS)) for (const e of npc.schedule) {
      if (e.pose !== 'sit' || !TABLE_SETS[e.scene]) continue
      expect(seatsIn(e.scene).some((s) => Math.hypot(s.x - e.x, s.z - e.z) < 0.1), `${npc.id} 在 ${e.scene}`).toBe(true)
    }
  })
})

describe('店員的位置', () => {
  const staff = Object.values(NPCS).flatMap((n) => {
    const e = n.schedule.find((x) => x.scene === workScene(n))
    return e && e.scene !== 'world' && !n.visitDays && e.pose !== 'sit' && n.actions?.length ? [[n.id, e] as const] : []
  })
  it('二十一間店都有店員', () => expect(new Set(staff.map(([, e]) => e.scene)).size).toBe(21))
  it.each(staff)('%s 站在店中間，不在角落', (_, e) => {
    expect(Math.abs(e.x)).toBeLessThanOrEqual(1.2)
    expect(e.z).toBeGreaterThanOrEqual(-1)
    expect(e.z).toBeLessThan(0)
    for (const c of setColliders(e.scene)) expect(edgeDist(c, e.x, e.z)).toBeGreaterThan(0.4)
  })
})

describe('種子', () => {
  const seedsOf = (id: 'florist' | 'greenhouse' | 'supermarket') => [...SHOPS[id].items, ...SHOPS[id].weekly].filter((x) => ITEMS[x].cat === 'seed')
  it('花店只賣花的種子、溫室只賣蔬菜種子、超市不賣種子', () => {
    expect(seedsOf('florist').length).toBeGreaterThan(0)
    expect(seedsOf('florist').every((s) => !isVeg(s))).toBe(true)
    expect(seedsOf('greenhouse').length).toBeGreaterThan(0)
    expect(seedsOf('greenhouse').every(isVeg)).toBe(true)
    expect(seedsOf('supermarket')).toEqual([])
  })
  it('每種種子都種得出東西，蔬菜種子四季都買得到', () => {
    for (const it of Object.values(ITEMS)) if (it.cat === 'seed') expect(ITEMS[CROP_OF[it.id].item]).toBeTruthy()
    expect(seedsOf('greenhouse').every(inSeason)).toBe(true)
    expect(stageName('seedTomato', 3)).toBe('可以採收了！')
    expect(stageName('seedTulip', 3)).toBe('開花了！')
  })
})
