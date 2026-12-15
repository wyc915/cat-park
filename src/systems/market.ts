import { ITEMS } from '../data/items'
import { BUGS, FISH, SEA_FISH, type NatureEntry } from '../data/nature'
import { seedRand } from './daily'
import { todayKey } from './time'

/** 魚蟲行情：收購價每天變動，同一天所有人看到的價格固定。料理與其他東西不受影響 */
export const HOT_RATE = 2
const ALL_FISH = [...FISH, ...SEA_FISH]
const DAY = 86400000
const dayAt = (offset: number) => new Date(Date.now() + offset * DAY)
/** 當地日期的流水號 */
const dayNo = (d: Date) => Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / DAY)

export const hasMarket = (id: string) => (ITEMS[id]?.cat === 'fish' || ITEMS[id]?.cat === 'bug') && id !== 'boot'

/** 今日高價品只從當月抓得到的種類挑，也不挑要等下雨的。每輪重新洗牌、輪流出現，不會連兩天一樣 */
function hotOf(list: NatureEntry[], kind: string, d: Date) {
  const pool = list.filter((e) => hasMarket(e.id) && e.wet !== 'only' && (!e.months || e.months.includes(d.getMonth() + 1)))
  const n = dayNo(d)
  const round = (r: number) => pool.map((e) => ({ id: e.id, k: seedRand(`hot-${kind}-${r}-${e.id}`) })).sort((a, b) => a.k - b.k).map((e) => e.id)
  const r = Math.floor(n / pool.length)
  const order = round(r)
  // 和上一輪最後一個撞到就跟第二個對調（最後一個不動，下一輪才比得準）
  if (order[0] === round(r - 1).at(-1)) [order[0], order[1]] = [order[1], order[0]]
  return order[n % pool.length]
}
/** 當天的高價品：[魚, 蟲]。offset 1 = 明天 */
export const hotPicks = (offset = 0): [string, string] => {
  const d = dayAt(offset)
  return [hotOf(ALL_FISH, 'fish', d), hotOf(BUGS, 'bug', d)]
}

/** 行情倍率：高價品 2 倍；其他以 6～10 天為週期緩慢漲跌，約 0.7～1.3 倍 */
export function marketRate(id: string, offset = 0) {
  if (!hasMarket(id)) return 1
  if (hotPicks(offset).includes(id)) return HOT_RATE
  const d = dayAt(offset)
  const period = 6 + seedRand(`mk-period-${id}`) * 4
  const wave = Math.sin((dayNo(d) / period + seedRand(`mk-phase-${id}`)) * Math.PI * 2)
  return 1 + wave * 0.22 + (seedRand(`${todayKey(d)}-mk-${id}`) - 0.5) * 0.16
}

/** 今天的收購價 */
export const sellPrice = (id: string, offset = 0) => {
  const base = ITEMS[id]?.sell ?? 0
  return base ? Math.max(1, Math.round(base * marketRate(id, offset))) : 0
}

/** 明天會大漲的傳聞：從明天的高價品裡透露一樣 */
export const rumor = () => hotPicks(1)[seedRand(`${todayKey()}-rumor`) < 0.5 ? 0 : 1]
