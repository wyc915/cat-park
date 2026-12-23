import { describe, expect, it } from 'vitest'
import art from '../data/counterArt.json'
import { COUNTER } from '../data/counterJobs'
import { JOBS } from '../data/jobs'
import { NPCS } from '../data/npcs'
import { addFinish, addItem, deliver, isWrong, layers, makeOrder, newShift, nextTap, orderPay, sameDish, shiftDone, takeBase, undo, type CounterState } from './counterJob'

const FILES = Object.keys(import.meta.glob('/public/jobs/*.webp'))
const seeded = (seed: number) => () => (seed = (seed * 16807) % 2147483647) / 2147483647
const shops = Object.entries(COUNTER)
const tap = (id: string, s: CounterState, key: string) => {
  const r = COUNTER[id]
  const k = key.slice(2)
  return key[0] === 'b' ? takeBase(r, s, k) : key[0] === 'i' ? addItem(r, s, k) : addFinish(r, s, k)
}

describe.each(shops)('櫃檯打工 %s', (id, r) => {
  it('照提示一步一步點，十位客人都能完成並收到正確薪水', () => {
    const rnd = seeded(5)
    let s = newShift(r, rnd)
    let sum = 0
    while (!shiftDone(s)) {
      const o = s.queue[0].order
      for (let i = 0; !s.dish || !sameDish(r, s.dish, o); i++) {
        const step = tap(id, s, nextTap(r, s.dish, o)!)
        expect(step.ok, step.hint).toBe(true)
        s = step.state
        expect(i).toBeLessThan(9)
      }
      sum += orderPay(r, o)
      s = deliver(r, s, rnd).state
    }
    expect(s.served).toBe(10)
    expect(s.earned).toBe(sum)
    expect(sum).toBeGreaterThan(220)
    expect(sum).toBeLessThan(480)
  })

  it('沒做完不能送，也不會收錢', () => {
    const s = newShift(r, seeded(3))
    expect(deliver(r, s).ok).toBe(false)
    const b = takeBase(r, s, s.queue[0].order.base).state
    expect(deliver(r, b).state.earned).toBe(0)
  })

  it('沒拿容器不能放材料；撤銷會一樣一樣拿掉', () => {
    let s = newShift(r, seeded(3))
    expect(addItem(r, s, r.items[0].id).ok).toBe(false)
    expect(addFinish(r, s, r.finishes[0].id).ok).toBe(false)
    s = takeBase(r, s, r.bases[0].id).state
    expect(addFinish(r, s, r.finishes[0].id).ok).toBe(false)
    s = addItem(r, s, r.items[0].id).state
    s = undo(s)
    expect(s.dish).toEqual({ base: r.bases[0].id, items: [], finish: [] })
    expect(undo(s).dish).toBeNull()
  })

  it('訂單合規：數量、同組不重複，圖也都有', () => {
    const rnd = seeded(9)
    const have = (art as unknown as Record<string, { held: object; order: object }>)[r.art]
    for (let k = 0; k < 400; k++) {
      const o = makeOrder(r, k % 10, rnd)
      expect(o.items.length).toBeGreaterThanOrEqual(r.min)
      expect(o.items.length).toBeLessThanOrEqual(r.max)
      if (r.group) expect(o.items.filter((x) => r.group![x]).length).toBeLessThanOrEqual(1)
      if (r.must) expect(o.finish.length).toBe(1)
      expect(isWrong(r, o, o)).toBe(false)
      // 亂放的樣子也要有圖
      const mess = { ...o, items: Array.from({ length: r.max }, () => r.items[Math.floor(rnd() * 6)].id) }
      for (const n of [...layers(r, o), ...layers(r, r.ordered || r.repeat ? mess : o, makeOrder(r, 5, rnd))]) {
        if (n === 'front') continue
        expect(have.order, n).toHaveProperty([n])
        expect(have.held, n).toHaveProperty([n])
      }
    }
  })

  it('圖檔、店長、排隊的客人都存在', () => {
    expect(FILES).toContain(`/public/jobs/${r.art}-bg.webp`)
    expect(FILES).toContain(`/public/jobs/${r.art}.webp`)
    expect(JOBS[id].kind).toBe('counter')
    for (const g of r.guests) {
      expect(NPCS[g]).toBeTruthy()
      expect(g).not.toBe(JOBS[id].npc)
    }
  })
})

describe('順序', () => {
  it('咖啡要照順序，順序錯會被發現', () => {
    const r = COUNTER.barista
    const d = { base: 'glass', items: ['espresso', 'milk', 'caramel'], finish: [] }
    expect(isWrong(r, d, makeOrder(r, 0, Math.random))).toBe(true)
  })
  it('咖啡的碎片要在鮮奶油之後', () => {
    const r = COUNTER.barista
    let s = newShift(r)
    s = takeBase(r, s, 'glass').state
    s = addItem(r, addItem(r, s, 'milk').state, 'cocoa').state
    expect(addFinish(r, addFinish(r, s, 'choco').state, 'cream').ok).toBe(false)
    expect(addFinish(r, addFinish(r, s, 'cream').state, 'choco').ok).toBe(true)
  })
  it('食堂、花店不管順序，做好的樣子和泡泡一樣', () => {
    for (const id of ['chef', 'florist']) {
      const r = COUNTER[id]
      const o = makeOrder(r, 0, Math.random)
      const d = { ...o, items: [...o.items].reverse() }
      expect(sameDish(r, d, o)).toBe(true)
      expect(layers(r, d, o)).toEqual(layers(r, o))
    }
  })
  it('巧克力碎片不會直接撒在深色飲料上，免得看不出來', () => {
    const r = COUNTER.barista
    for (let i = 0; i < 400; i++) {
      const o = makeOrder(r, 1 + (i % 9), Math.random)
      if (o.finish.join() === 'choco') expect(['espresso', 'cocoa']).not.toContain(o.items[o.items.length - 1])
    }
  })
  it('放錯一樣就馬上知道，不用等放滿', () => {
    for (const [id, r] of Object.entries(COUNTER)) {
      const o = makeOrder(r, 0, Math.random)
      const bad = r.items.find((i) => !o.items.includes(i.id))!.id
      expect(isWrong(r, { base: o.base, items: [bad], finish: [] }, o), id).toBe(true)
      expect(isWrong(r, { base: o.base, items: [o.items[0]], finish: [] }, o), id).toBe(false)
    }
  })
  it('包裝紙顏色拿錯，馬上會知道', () => {
    const r = COUNTER.florist
    expect(isWrong(r, { base: 'blue', items: [], finish: [] }, makeOrder(r, 0, Math.random))).toBe(true)
  })
  it('照相館頭上只能戴一個', () => {
    const r = COUNTER.photographer
    const s = addItem(r, takeBase(r, newShift(r), 'star').state, 'hatCrown').state
    expect(addItem(r, s, 'hatStraw').ok).toBe(false)
    expect(addItem(r, s, 'faceHeart').ok).toBe(true)
  })
})
