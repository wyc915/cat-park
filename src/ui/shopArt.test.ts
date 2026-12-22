import { expect, it } from 'vitest'
import { CATALOG_ORDER, FURNITURE } from '../data/furniture'
import { ITEMS } from '../data/items'
import { SHOPS } from '../data/shops'

const PICTURES = new Set(Object.keys(import.meta.glob('/public/shop/*.webp')).map((p) => p.split('/').pop()!.replace('.webp', '')))

it('每樣能買的商品都有黏土圖', () => {
  const goods = [...Object.values(SHOPS).flatMap((s) => [...s.items, ...s.weekly]), ...CATALOG_ORDER]
  // 旅行商人的貨、招牌和小魚乾圖示
  const extra = ['luckycat', 'fishpillow', 'catlamp', 'sakuraLamp', 'stoneLantern', 'ironLamp', 'cloverFrame', 'seedGold', 'iron', 'signFish', 'signBowl', 'signMoon', 'signCase']
  const missing = [...new Set([...goods, ...extra])].filter((id) => !PICTURES.has(id))
  expect(missing).toEqual([])
  expect(goods.filter((id) => !(id in ITEMS) && !(id in FURNITURE))).toEqual([])
})
