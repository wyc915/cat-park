/** 櫃檯打工的規則：拿容器 → 放材料 → 收尾 → 自動送給排第一的客人（九家店共用） */
import type { CounterRules } from '../data/counterJobs'
import { SHIFT_CUSTOMERS } from './iceCream'

export interface Dish { base: string; items: string[]; finish: string[] }
export interface Guest { id: number; order: Dish; who: number }
export interface CounterState {
  dish: Dish | null
  queue: Guest[]
  made: number
  total: number
  cast: number
  met: number[]
  nextId: number
  served: number
  earned: number
}
export interface Step { state: CounterState; ok: boolean; hint?: string }
type Rnd = () => number

const any = <T,>(list: T[], rnd: Rnd) => list[Math.floor(rnd() * list.length)]
const groupOf = (r: CounterRules, id: string) => r.group?.[id] ?? id
const rank = (r: CounterRules, id: string) => r.items.findIndex((i) => i.id === id)

export const orderPay = (r: CounterRules, o: Dish) => r.pay[o.items.length - 1] + o.finish.length * r.finishPay

/** 第 k 張單：第一張跟設計圖一樣，接著從簡單的開始，慢慢變多 */
export function makeOrder(r: CounterRules, k: number, rnd: Rnd): Dish {
  if (k === 0) return { base: r.first.base, items: [...r.first.items], finish: [...r.first.finish] }
  const grow = k < 3 ? 0 : k < 7 ? (rnd() < 0.5 ? 0 : 1) : Math.floor(rnd() * (r.max - r.min + 1))
  const n = Math.min(r.max, r.min + grow)
  const items: string[] = []
  while (items.length < n) {
    const pool = r.items.map((i) => i.id).filter((id) => (r.repeat ? items.filter((x) => x === id).length < 2 : !items.some((x) => groupOf(r, x) === groupOf(r, id))))
    items.push(any(pool, rnd))
  }
  if (!r.ordered) items.sort((a, b) => rank(r, a) - rank(r, b))
  let finish: string[] = []
  if (r.must || rnd() < 0.5) finish = [any(r.finishes, rnd).id]
  if (r.maxFinish > 1 && finish.length && rnd() < 0.35) finish = r.finishes.slice(0, r.maxFinish).map((f) => f.id)
  // 深色的碎片撒在深色的飲料上看不出來，換成別種收尾
  const top = items[items.length - 1]
  const seen = r.finishes.map((f) => f.id).filter((f) => !r.hidden?.[f]?.includes(top))
  if (finish.length === 1 && !seen.includes(finish[0])) finish = seen.slice(0, 1)
  return { base: any(r.bases, rnd).id, items, finish }
}

function pickResident(s: { cast: number }, met: number[], queue: Guest[], rnd: Rnd) {
  const all = Array.from({ length: s.cast }, (_, i) => i)
  const busy = queue.map((c) => c.who)
  const fresh = all.filter((i) => !met.includes(i))
  const free = all.filter((i) => !busy.includes(i))
  return any(fresh.length ? fresh : free.length ? free : all, rnd)
}
function enqueue(r: CounterRules, s: CounterState, rnd: Rnd): CounterState {
  const queue = [...s.queue]
  const met = [...s.met]
  let { made, nextId } = s
  while (queue.length < 2 && made < s.total) {
    const who = pickResident(s, met, queue, rnd)
    queue.push({ id: nextId++, order: makeOrder(r, made++, rnd), who })
    met.push(who)
  }
  return { ...s, queue, met, made, nextId }
}

export const newShift = (r: CounterRules, rnd: Rnd = Math.random, total = SHIFT_CUSTOMERS, cast = 20): CounterState =>
  enqueue(r, { dish: null, queue: [], made: 0, total, cast, met: [], nextId: 1, served: 0, earned: 0 }, rnd)

const no = (state: CounterState, hint: string): Step => ({ state, ok: false, hint })
const put = (s: CounterState, dish: Dish | null): Step => ({ state: { ...s, dish }, ok: true })

export function takeBase(r: CounterRules, s: CounterState, id: string): Step {
  if (s.dish) return no(s, `已經有${r.hold}了`)
  return put(s, { base: id, items: [], finish: [] })
}
export function addItem(r: CounterRules, s: CounterState, id: string): Step {
  const d = s.dish
  if (!d) return no(s, `先拿右邊的${r.hold}`)
  if (d.finish.length) return no(s, '最後一步已經做好了')
  if (!r.ordered && !r.repeat) {
    const same = d.items.find((x) => groupOf(r, x) === groupOf(r, id))
    if (same) return no(s, same === id ? '這個已經放過了' : '頭上已經戴一個了')
  }
  if (d.items.length >= r.max) return no(s, `最多放 ${r.max} 樣喔`)
  return put(s, { ...d, items: [...d.items, id] })
}
export function addFinish(r: CounterRules, s: CounterState, id: string): Step {
  const d = s.dish
  if (!d) return no(s, `先拿右邊的${r.hold}`)
  if (d.items.length < r.min) return no(s, d.items.length ? '材料還不夠喔' : '先放中間的材料')
  if (d.finish.includes(id)) return no(s, '這個已經放過了')
  if (d.finish.length >= r.maxFinish) return no(s, '最後一步已經做好了')
  const at = (x: string) => r.finishes.findIndex((f) => f.id === x)
  if (d.finish.some((x) => at(x) > at(id))) return no(s, `${r.finishes[at(id)].name}要先放喔`)
  return put(s, { ...d, finish: [...d.finish, id] })
}
/** 拿掉最後放上去的東西 */
export function undo(s: CounterState): CounterState {
  const d = s.dish
  if (!d) return s
  if (d.finish.length) return { ...s, dish: { ...d, finish: d.finish.slice(0, -1) } }
  if (d.items.length) return { ...s, dish: { ...d, items: d.items.slice(0, -1) } }
  return { ...s, dish: null }
}

const equal = (a: string[], b: string[]) => a.length === b.length && a.every((x, i) => x === b[i])
export const sameItems = (r: CounterRules, a: string[], b: string[]) => (r.ordered ? equal(a, b) : equal([...a].sort(), [...b].sort()))
export const sameDish = (r: CounterRules, a: Dish, b: Dish) => a.base === b.base && sameItems(r, a.items, b.items) && equal(a.finish, b.finish)

/** 已經不可能只靠「再加東西」變成客人要的樣子 */
export function isWrong(r: CounterRules, d: Dish, o: Dish) {
  if (d.base !== o.base || d.items.length > o.items.length) return true
  if (d.finish.length) return !sameItems(r, d.items, o.items) || !equal(d.finish, o.finish.slice(0, d.finish.length))
  // 照順序的店看有沒有接對，其他店看有沒有多放客人沒點的
  if (r.ordered) return !equal(d.items, o.items.slice(0, d.items.length))
  const count = (list: string[], id: string) => list.filter((x) => x === id).length
  return d.items.some((id) => count(d.items, id) > count(o.items, id))
}
/** 下一步該點什麼；做錯時回傳 null */
export function nextTap(r: CounterRules, d: Dish | null, o: Dish): string | null {
  if (!d) return `b-${o.base}`
  if (isWrong(r, d, o)) return null
  if (d.items.length < o.items.length) {
    if (r.ordered) return equal(d.items, o.items.slice(0, d.items.length)) ? `i-${o.items[d.items.length]}` : null
    const rest = [...o.items]
    for (const x of d.items) {
      const i = rest.indexOf(x)
      if (i < 0) return null
      rest.splice(i, 1)
    }
    return `i-${rest[0]}`
  }
  return d.finish.length < o.finish.length ? `f-${o.finish[d.finish.length]}` : null
}

export function deliver(r: CounterRules, s: CounterState, rnd: Rnd = Math.random): { state: CounterState; ok: boolean; pay: number } {
  const first = s.queue[0]
  if (!s.dish || !first || !sameDish(r, s.dish, first.order)) return { state: s, ok: false, pay: 0 }
  const pay = orderPay(r, first.order)
  return { state: enqueue(r, { ...s, dish: null, queue: s.queue.slice(1), served: s.served + 1, earned: s.earned + pay }, rnd), ok: true, pay }
}
export const shiftDone = (s: CounterState) => s.queue.length === 0

/** 每樣材料放在第幾個位置：不看順序的店，照客人訂單的位置放，做好才會和泡泡一樣 */
function places(r: CounterRules, items: string[], order: string[]) {
  const loose = (l: string[]) => l.filter((x) => !r.flat?.includes(x))
  const mine = loose(items)
  if (r.ordered) return mine.map((id, slot) => ({ id, slot }))
  const want = loose(order)
  const used = new Set<number>()
  const out = mine.map((id) => {
    const slot = want.findIndex((x, i) => x === id && !used.has(i))
    if (slot >= 0) used.add(slot)
    return { id, slot }
  })
  for (const o of out) if (o.slot < 0) {
    let k = Array.from({ length: r.max }, (_, i) => i).find((i) => !used.has(i) && i >= want.length)
    k ??= Array.from({ length: r.max }, (_, i) => i).find((i) => !used.has(i)) ?? 0
    used.add(k)
    o.slot = k
  }
  return out
}
/** 由後到前要疊哪幾張圖 */
export function layers(r: CounterRules, d: Dish, order: Dish = d): string[] {
  const n = d.items.length
  const out = [`b-${d.base}`]
  if (!r.photo) {
    for (const f of r.flat ?? []) if (d.items.includes(f)) out.push(`i-${f}-0`)
    if (r.lines) for (let i = 1; i < n; i++) out.push(`x-${i}`)
    const at = places(r, d.items, order.items)
    if (r.depth) at.sort((a, b) => r.depth!.indexOf(a.slot) - r.depth!.indexOf(b.slot))
    for (const { id, slot } of at) out.push(`i-${id}-${slot}`)
    const last = d.items[n - 1]
    if (last && r.tops?.includes(last)) out.push(`t-${last}-${n - 1}`)
  }
  const fin = r.must ? [] : d.finish.map((f, i) => `f-${f}-${r.tall ? n : 0}${i ? 'b' : ''}`)
  if (r.finishOver) return [...out, 'front', ...fin]
  return [...out, ...fin, 'front']
}
