import { useEffect, useState, type CSSProperties, type ReactNode } from 'react'
import { useGame } from '../store/game'
import { useUi } from '../store/ui'
import { sfx } from '../systems/audio'
import { WEEKDAYS } from '../systems/daily'

/** 菜單上的一樣商品 */
export interface Ware {
  id: string // 也是黏土圖的檔名（public/shop/<id>.webp）
  name: string
  icon: string // 圖片讀不到時用的表情符號
  desc?: string
  note?: string // 名稱下面的小標籤：體力 +58、2×2 格……
  price: number
  was?: number // 特價前的價格
  tag?: '今日限定' | '今日特價'
  done?: string // 不能再買了：已擁有、賣完了
  use?: { label: string; run: () => void } // 已經擁有，點了直接換上（不用錢）
  buy: () => boolean
}

/** 招牌：圓頂玻璃的顏色和小圖 */
export interface ShopSign {
  name: string
  art: string
  icon: string
  glass: string
}

const art = (id: string) => `${import.meta.env.BASE_URL}shop/${id}.webp`

export function ClayArt({ id, icon, className = '' }: { id: string; icon: string; className?: string }) {
  const [bad, setBad] = useState(false)
  if (bad) return <span className={`clay-emoji ${className}`}>{icon}</span>
  return <img className={className} src={art(id)} width={400} height={300} alt="" loading="lazy" decoding="async" draggable={false} onError={() => setBad(true)} />
}
const Fish = () => <ClayArt id="signFish" icon="🐟" className="fish" />

function Price({ ware, money, onBuy, big }: { ware: Ware; money: number; onBuy: () => void; big?: boolean }) {
  if (ware.done) return <span className="menu-price done">{ware.done}</span>
  if (ware.use) return <button className={`menu-price use ${big ? 'big' : ''}`} onClick={() => { sfx('press'); ware.use!.run() }}>{ware.use.label}</button>
  const poor = money < ware.price
  return (
    <button
      className={`menu-price ${ware.tag ? 'hot' : ''} ${poor ? 'poor' : ''} ${big ? 'big' : ''}`}
      aria-label={`買${ware.name}，${ware.price} 小魚乾${poor ? '，錢不夠' : ''}`}
      onClick={onBuy}
    >
      {ware.was !== undefined && <s>{ware.was.toLocaleString()}</s>}
      <Fish />
      <b>{ware.price.toLocaleString()}</b>
    </button>
  )
}

/** 所有商店共用的菜單：兩欄大卡片，點卡片看介紹，點價錢付款 */
export function ShopMenu({ sign, wares, plan, tools, hint }: {
  sign: ShopSign
  wares: Ware[]
  plan?: (weekday: number) => { id: string; name: string; icon: string }[]
  tools?: ReactNode
  hint?: ReactNode
}) {
  const money = useGame((s) => s.money)
  const [week, setWeek] = useState(false)
  const [open, setOpen] = useState<string | null>(null)
  const [bought, setBought] = useState({ id: '', n: 0 })
  const shown = wares.find((w) => w.id === open)
  const close = () => useUi.getState().setModal(null)

  useEffect(() => {
    if (!open) return
    const esc = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      e.stopImmediatePropagation()
      setOpen(null)
    }
    window.addEventListener('keydown', esc, true)
    return () => window.removeEventListener('keydown', esc, true)
  }, [open])

  const buy = (w: Ware) => {
    sfx('press')
    if (money < w.price) {
      sfx('fail')
      return useUi.getState().showToast(`魚乾幣不夠，還差 🐟${(w.price - money).toLocaleString()}`)
    }
    if (!w.buy()) return
    sfx('pay')
    setBought((b) => ({ id: w.id, n: b.n + 1 }))
  }
  const look = (id: string | null) => {
    sfx('press')
    setOpen(id)
  }
  const today = new Date().getDay()
  return (
    <div className="backdrop" onPointerDown={(e) => e.target === e.currentTarget && close()}>
      <div className="menu" role="dialog" aria-label={sign.name} style={{ '--glass': sign.glass } as CSSProperties}>
        <div className="menu-head">
          <div className="menu-sign">
            <svg className="menu-dome" viewBox="0 0 300 74" aria-hidden="true">
              <path d="M6 74A144 68 0 0 1 294 74Z" fill="var(--glass)" />
              <path d="M6 74A144 68 0 0 1 294 74M78 74C84 38 112 12 150 7M222 74C216 38 188 12 150 7M150 5V74" fill="none" stroke="#fdebd8" strokeWidth="11" strokeLinecap="round" />
            </svg>
            <div className="menu-board">
              <i className="menu-win" />
              <ClayArt id={sign.art} icon={sign.icon} />
              <h2>{sign.name}</h2>
              <i className="menu-win right" />
            </div>
          </div>
          <div className="menu-side">
            <span className="menu-money" key={bought.n} aria-label={`持有 ${money} 小魚乾`}><Fish /><b>{money.toLocaleString()}</b></span>
            <button className="menu-x" onClick={() => { sfx('press'); close() }} aria-label="關閉">
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5 19 19M19 5 5 19" stroke="currentColor" strokeWidth="6" strokeLinecap="round" /></svg>
            </button>
            {plan && <button className="menu-week" aria-expanded={week} onClick={() => { sfx('press'); setWeek(!week) }}>{week ? '回到菜單' : '本週商品表'}</button>}
          </div>
        </div>
        <div className="menu-body">
          {(tools || hint) && <div className="menu-tools">{hint && <p className="muted grow">{hint}</p>}{tools}</div>}
          {week && plan ? (
            <div className="menu-days">
              {[1, 2, 3, 4, 5, 6, 0].map((d) => (
                <div key={d} className={`menu-day ${d === today ? 'on' : ''}`}>
                  <b>{d === today ? '今天' : `週${WEEKDAYS[d]}`}</b>
                  <span>{plan(d).map((x) => <i key={x.id}><ClayArt id={x.id} icon={x.icon} />{x.name}</i>)}</span>
                </div>
              ))}
            </div>
          ) : (
            <div className="menu-grid">
              {wares.map((w) => (
                <div key={w.id} className={`menu-card ${w.done ? 'off' : ''}`}>
                  {w.tag && <em className={`menu-tag ${w.tag === '今日特價' ? 'sale' : ''}`}>{w.tag}</em>}
                  <button className="menu-item" onClick={() => look(w.id)} aria-label={`看看${w.name}`}>
                    <span key={bought.id === w.id ? bought.n : 0} className={bought.id === w.id ? 'menu-art hop' : 'menu-art'}><ClayArt id={w.id} icon={w.icon} /></span>
                    <b>{w.name}</b>
                    {w.note && <small>{w.note}</small>}
                  </button>
                  <Price ware={w} money={money} onBuy={() => buy(w)} />
                </div>
              ))}
            </div>
          )}
        </div>
        {shown && (
          <div className="menu-look" onPointerDown={(e) => e.target === e.currentTarget && look(null)}>
            <div className="menu-card" role="dialog" aria-label={shown.name}>
              {shown.tag && <em className={`menu-tag ${shown.tag === '今日特價' ? 'sale' : ''}`}>{shown.tag}</em>}
              <span key={bought.n} className={bought.id === shown.id ? 'menu-art hop' : 'menu-art'}><ClayArt id={shown.id} icon={shown.icon} /></span>
              <b>{shown.name}</b>
              {shown.note && <small>{shown.note}</small>}
              {shown.desc && <p>{shown.desc}</p>}
              <Price ware={shown} money={money} onBuy={() => buy(shown)} big />
              <button className="menu-back" onClick={() => look(null)}>再看看別的</button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
