import { describe, expect, it } from 'vitest'
import { addScoop, addTopping, deliver, newShift, orderPay, takeCone, undo, type IceState } from './iceCream'

const fixed = () => 0.5
/** 照順序做一支甜筒 */
const build = (s: IceState, scoops: Parameters<typeof addScoop>[1][], topping?: Parameters<typeof addTopping>[1]) => {
  let st = takeCone(s).state
  for (const f of scoops) st = addScoop(st, f).state
  if (topping) st = addTopping(st, topping).state
  return st
}

describe('冰淇淋打工', () => {
  it('第一張單固定是草莓 → 香草 → 櫻桃', () => {
    const s = newShift(fixed)
    expect(s.queue[0].order).toEqual({ scoops: ['straw', 'vanilla'], topping: 'cherry' })
    expect(s.queue.length).toBe(2)
  })

  it('草莓 → 香草 → 櫻桃 送給第一位客人：收錢並換下一位', () => {
    const s0 = newShift(fixed)
    const firstId = s0.queue[0].id
    const r = deliver(build(s0, ['straw', 'vanilla'], 'cherry'), 0, fixed)
    expect(r.result).toBe('ok')
    expect(r.pay).toBe(14)
    expect(r.state.earned).toBe(14)
    expect(r.state.served).toBe(1)
    expect(r.state.cone).toBeNull()
    expect(r.state.queue[0].id).not.toBe(firstId)
    expect(r.state.queue.length).toBe(2)
  })

  it('香草 → 草莓 → 櫻桃 順序錯：不收錢，訂單和甜筒都留著', () => {
    const s = build(newShift(fixed), ['vanilla', 'straw'], 'cherry')
    const r = deliver(s, 0, fixed)
    expect(r.result).toBe('wrong')
    expect(r.state.earned).toBe(0)
    expect(r.state.queue[0].id).toBe(s.queue[0].id)
    expect(r.state.cone).toEqual({ scoops: ['vanilla', 'straw'], topping: 'cherry' })
  })

  it('少一球、配料錯、沒配料都不收錢', () => {
    const s0 = newShift(fixed)
    expect(deliver(build(s0, ['straw'], 'cherry'), 0, fixed).result).toBe('wrong')
    expect(deliver(build(s0, ['straw', 'vanilla'], 'chips'), 0, fixed).result).toBe('wrong')
    expect(deliver(build(s0, ['straw', 'vanilla']), 0, fixed).result).toBe('wrong')
    expect(deliver(build(s0, ['straw', 'vanilla', 'mint'], 'cherry'), 0, fixed).state.earned).toBe(0)
  })

  it('送給第二隻貓不收錢，甜筒留在手上', () => {
    const s = build(newShift(fixed), ['straw', 'vanilla'], 'cherry')
    const r = deliver(s, 1, fixed)
    expect(r.result).toBe('notFirst')
    expect(r.state.earned).toBe(0)
    expect(r.state.cone).toEqual(s.cone)
  })

  it('沒拿甜筒不能挖冰淇淋，會提示先拿甜筒', () => {
    const r = addScoop(newShift(fixed), 'straw')
    expect(r.ok).toBe(false)
    expect(r.hint).toBe('先拿甜筒')
    expect(r.state.cone).toBeNull()
  })

  it('撤銷移除最後一項，之後可以繼續完成同一張單', () => {
    let s = build(newShift(fixed), ['straw', 'mint'])
    s = undo(s)
    expect(s.cone?.scoops).toEqual(['straw'])
    s = addScoop(s, 'vanilla').state
    s = addTopping(s, 'chips').state
    s = undo(s)
    expect(s.cone).toEqual({ scoops: ['straw', 'vanilla'], topping: null })
    s = addTopping(s, 'cherry').state
    expect(deliver(s, 0, fixed).result).toBe('ok')
  })

  it('同一張單只結算一次：交完再送一次不會多拿錢', () => {
    const r1 = deliver(build(newShift(fixed), ['straw', 'vanilla'], 'cherry'), 0, fixed)
    const r2 = deliver(r1.state, 0, fixed)
    expect(r2.result).toBe('noCone')
    expect(r2.state.earned).toBe(14)
    expect(r2.state.served).toBe(1)
  })

  it('一班十位客人，招呼完就沒有人排隊', () => {
    let s = newShift(fixed)
    for (let i = 0; i < 10; i++) {
      const o = s.queue[0].order
      s = deliver(build(s, o.scoops, o.topping ?? undefined), 0, fixed).state
    }
    expect(s.queue.length).toBe(0)
    expect(deliver(build(s, ['mint']), 0, fixed).state.served).toBe(10)
  })

  it('客人都是小鎮居民：一班裡不會重複，居民不夠時排隊的兩位也不同', () => {
    let seed = 11
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647
    const run = (cast: number) => {
      let s = newShift(rnd, 10, cast)
      const seen: number[] = []
      while (s.queue.length) {
        expect(s.queue.every((c) => c.who >= 0 && c.who < cast)).toBe(true)
        if (s.queue.length === 2) expect(s.queue[0].who).not.toBe(s.queue[1].who)
        seen.push(s.queue[0].who)
        const o = s.queue[0].order
        s = deliver(build(s, o.scoops, o.topping ?? undefined), 0, rnd).state
      }
      return seen
    }
    expect(new Set(run(20)).size).toBe(10)
    expect(run(3).length).toBe(10)
  })

  it('價錢：單球 8、雙球 12、三球 16，有配料 +2', () => {
    expect(orderPay({ scoops: ['mint'], topping: null })).toBe(8)
    expect(orderPay({ scoops: ['mint', 'choco'], topping: null })).toBe(12)
    expect(orderPay({ scoops: ['mint', 'choco', 'milk'], topping: 'chips' })).toBe(18)
  })

  it('接下來先單球、再慢慢出現雙球，球數不超過三球', () => {
    let seed = 7
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647
    let s = newShift(rnd, 30)
    const sizes: number[] = []
    for (let i = 0; i < 30; i++) {
      const o = s.queue[0].order
      sizes.push(o.scoops.length)
      s = deliver(build(s, o.scoops, o.topping ?? undefined), 0, rnd).state
    }
    expect(s.served).toBe(30)
    expect(s.queue.length).toBe(0)
    expect(sizes.slice(1, 3).every((n) => n === 1)).toBe(true)
    expect(sizes.every((n) => n >= 1 && n <= 3)).toBe(true)
    expect(sizes.slice(3).some((n) => n >= 2)).toBe(true)
  })
})
