/** 冰淇淋打工的規則：拿甜筒 → 挖球 → 加配料 → 交給排第一的客人 */

export type Flavor = 'straw' | 'vanilla' | 'mint' | 'choco' | 'blue' | 'milk'
export type Topping = 'cherry' | 'chips'

/** 冰桶的擺法：上排草莓、香草、薄荷，下排巧克力、藍莓、牛奶 */
export const FLAVORS: Flavor[] = ['straw', 'vanilla', 'mint', 'choco', 'blue', 'milk']
export const TOPPINGS: Topping[] = ['cherry', 'chips']
export const MAX_SCOOPS = 3
/** 一班招呼幾位客人 */
export const SHIFT_CUSTOMERS = 10

export interface Cone {
  scoops: Flavor[]
  topping: Topping | null
}
export type Order = Cone
export interface Customer {
  id: number
  order: Order
  /** 第幾位小鎮居民 */
  who: number
}
export interface IceState {
  cone: Cone | null
  /** 排隊的客人，第一位才有訂單泡泡 */
  queue: Customer[]
  /** 已經做過的訂單數（決定下一張單的難度） */
  made: number
  /** 這班總共幾位客人 */
  total: number
  /** 小鎮居民有幾位可以來當客人 */
  cast: number
  /** 這班來過的居民 */
  met: number[]
  nextId: number
  served: number
  earned: number
  /** 已經結過帳的訂單，防止重複收錢 */
  paid: number[]
}
export interface Step {
  state: IceState
  ok: boolean
  hint?: string
}

export const orderPay = (o: Order) => 8 + (o.scoops.length - 1) * 4 + (o.topping ? 2 : 0)

/** 第 k 張單：第一張固定，接著先單球，再慢慢出現雙球、三球 */
export function makeOrder(k: number, rnd: () => number): Order {
  if (k === 0) return { scoops: ['straw', 'vanilla'], topping: 'cherry' }
  const r = rnd()
  const n = k < 3 ? 1 : k < 7 ? (r < 0.5 ? 1 : 2) : r < 0.3 ? 1 : r < 0.75 ? 2 : 3
  const scoops = Array.from({ length: n }, () => FLAVORS[Math.floor(rnd() * FLAVORS.length)])
  const topping = rnd() < 0.45 ? TOPPINGS[Math.floor(rnd() * TOPPINGS.length)] : null
  return { scoops, topping }
}

function enqueue(s: IceState, rnd: () => number): IceState {
  const queue = [...s.queue]
  const met = [...s.met]
  let { made, nextId } = s
  while (queue.length < 2 && made < s.total) {
    queue.push({ id: nextId++, order: makeOrder(made, rnd), who: pickResident(s.cast, met, queue, rnd) })
    met.push(queue[queue.length - 1].who)
    made++
  }
  return { ...s, queue, made, nextId, met }
}

/** 挑一位這班還沒來過的居民；都來過了就挑不是正在排隊的 */
function pickResident(cast: number, met: number[], queue: Customer[], rnd: () => number) {
  const all = Array.from({ length: cast }, (_, i) => i)
  const busy = queue.map((c) => c.who)
  let pool = all.filter((i) => !met.includes(i))
  if (!pool.length) pool = all.filter((i) => !busy.includes(i))
  if (!pool.length) pool = all
  return pool[Math.floor(rnd() * pool.length)]
}

/** cast：小鎮居民有幾位，客人只會從裡面挑 */
export function newShift(rnd: () => number = Math.random, total = SHIFT_CUSTOMERS, cast = 20): IceState {
  return enqueue({ cone: null, queue: [], made: 0, total, cast, met: [], nextId: 1, served: 0, earned: 0, paid: [] }, rnd)
}

export function takeCone(s: IceState): Step {
  if (s.cone) return { state: s, ok: false, hint: '手上已經有甜筒了' }
  return { state: { ...s, cone: { scoops: [], topping: null } }, ok: true }
}

export function addScoop(s: IceState, f: Flavor): Step {
  if (!s.cone) return { state: s, ok: false, hint: '先拿甜筒' }
  if (s.cone.topping) return { state: s, ok: false, hint: '配料已經放上去了' }
  if (s.cone.scoops.length >= MAX_SCOOPS) return { state: s, ok: false, hint: '最多疊三球喔' }
  return { state: { ...s, cone: { ...s.cone, scoops: [...s.cone.scoops, f] } }, ok: true }
}

export function addTopping(s: IceState, t: Topping): Step {
  if (!s.cone) return { state: s, ok: false, hint: '先拿甜筒' }
  if (s.cone.scoops.length === 0) return { state: s, ok: false, hint: '先挖冰淇淋' }
  if (s.cone.topping) return { state: s, ok: false, hint: '已經有配料了' }
  return { state: { ...s, cone: { ...s.cone, topping: t } }, ok: true }
}

/** 拿掉最後放上去的東西：配料 → 最上面那球 → 空甜筒 */
export function undo(s: IceState): IceState {
  const c = s.cone
  if (!c) return s
  if (c.topping) return { ...s, cone: { ...c, topping: null } }
  if (c.scoops.length) return { ...s, cone: { ...c, scoops: c.scoops.slice(0, -1) } }
  return { ...s, cone: null }
}

export const sameCone = (a: Cone, b: Order) =>
  a.scoops.length === b.scoops.length && a.scoops.every((f, i) => f === b.scoops[i]) && a.topping === b.topping

export interface Delivery {
  state: IceState
  result: 'ok' | 'wrong' | 'notFirst' | 'noCone' | 'empty'
  pay: number
}

/** 把手上的甜筒交給排在第 slot 位的客人 */
export function deliver(s: IceState, slot: number, rnd: () => number = Math.random): Delivery {
  const c = s.cone
  if (!c) return { state: s, result: 'noCone', pay: 0 }
  if (c.scoops.length === 0) return { state: s, result: 'empty', pay: 0 }
  const cust = s.queue[slot]
  if (!cust) return { state: s, result: 'noCone', pay: 0 }
  if (slot !== 0) return { state: s, result: 'notFirst', pay: 0 }
  if (!sameCone(c, cust.order)) return { state: s, result: 'wrong', pay: 0 }
  if (s.paid.includes(cust.id)) return { state: s, result: 'noCone', pay: 0 }
  const pay = orderPay(cust.order)
  const next: IceState = {
    ...s,
    cone: null,
    queue: s.queue.slice(1),
    served: s.served + 1,
    earned: s.earned + pay,
    paid: [...s.paid, cust.id],
  }
  return { state: enqueue(next, rnd), result: 'ok', pay }
}

/** 今天的客人都招呼完了 */
export const shiftDone = (s: IceState) => s.queue.length === 0
