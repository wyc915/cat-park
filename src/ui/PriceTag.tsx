import { ITEMS } from '../data/items'
import { HOT_RATE, hasMarket, marketRate, sellPrice } from '../systems/market'

/** 今天的收購價；魚蟲會標出比平常高或低多少 */
export function PriceTag({ id }: { id: string }) {
  if (!hasMarket(id)) return <small>每個 🐟{ITEMS[id].sell}</small>
  const pct = Math.round((marketRate(id) - 1) * 100)
  if (marketRate(id) === HOT_RATE) return <small>每個 🐟{sellPrice(id)} <em className="tag sale">今日高價</em></small>
  return (
    <small>
      每個 🐟{sellPrice(id)} {pct !== 0 && <span className={pct > 0 ? 'mk-up' : 'mk-down'}>{pct > 0 ? '▲' : '▼'}{Math.abs(pct)}%</span>}
    </small>
  )
}
