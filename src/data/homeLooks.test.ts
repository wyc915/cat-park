import { beforeEach, expect, it, vi } from 'vitest'
import { migrate, useGame } from '../store/game'
import { HOME_LOOKS } from './homeLooks'

vi.mock('idb-keyval', () => ({ get: async () => undefined, set: async () => {}, del: async () => {} }))

const g = () => useGame.getState()
beforeEach(() => useGame.setState({ money: 5500, homeLook: 'shack', homeLooks: ['shack'] }))

it('五種房型由便宜到貴，第一種免費', () => {
  expect(HOME_LOOKS.map((h) => h.cost)).toEqual([0, 1000, 5000, 10000, 15000])
  expect(HOME_LOOKS[0].id).toBe('shack')
})

it('買房型：扣錢、馬上換上；錢不夠或已擁有就不扣', () => {
  expect(g().buyHomeLook('garden')).toBe(true)
  expect([g().money, g().homeLook, g().homeLooks]).toEqual([500, 'garden', ['shack', 'garden']])
  expect(g().buyHomeLook('garden')).toBe(false)
  expect(g().buyHomeLook('tower')).toBe(false)
  expect([g().money, g().homeLook]).toEqual([500, 'garden'])
})

it('擁有的房型可以免費換回來，沒買的不行', () => {
  g().buyHomeLook('cottage')
  expect(g().setHomeLook('shack')).toBe(true)
  expect([g().money, g().homeLook]).toEqual([4500, 'shack'])
  expect(g().setHomeLook('castle')).toBe(false)
  expect(g().homeLook).toBe('shack')
})

it('新玩家住小木屋；舊存檔保留溫馨小屋，新版存檔不會被改掉', () => {
  expect(useGame.getInitialState().homeLook).toBe('shack')
  expect(migrate({ money: 1 }, 3)).toMatchObject({ homeLook: 'cottage', homeLooks: ['shack', 'cottage'] })
  expect(migrate({ homeLook: 'tower', homeLooks: ['shack', 'tower'] }, 4)).toMatchObject({ homeLook: 'tower', homeLooks: ['shack', 'tower'] })
})

it('每種房型都有商店圖和大地圖圖', () => {
  const files = Object.keys(import.meta.glob('/public/{shop,map}/home-*.webp'))
  for (const h of HOME_LOOKS) for (const d of ['shop', 'map']) expect(files).toContain(`/public/${d}/home-${h.id}.webp`)
})
