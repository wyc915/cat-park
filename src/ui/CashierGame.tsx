import { useEffect, useRef, useState } from 'react'
import { JobLevelNote } from './AssemblyJob'
import { useGame } from '../store/game'
import { useUi } from '../store/ui'
import { sfx } from '../systems/audio'
import { JOBS } from '../data/jobs'

const GOODS = [
  { icon: '🍙', name: '飯糰', price: 25 }, { icon: '🥛', name: '牛奶', price: 30 }, { icon: '🍪', name: '餅乾', price: 15 },
  { icon: '🥫', name: '罐罐', price: 45 }, { icon: '🍮', name: '布丁', price: 35 }, { icon: '🧃', name: '果汁', price: 20 },
  { icon: '🍞', name: '吐司', price: 40 }, { icon: '🍬', name: '糖果', price: 5 }, { icon: '🧻', name: '衛生紙', price: 55 },
  // 尾數不是 5 的倍數，找零才用得到 1 元硬幣
  { icon: '🥚', name: '茶葉蛋', price: 12 }, { icon: '🍫', name: '巧克力', price: 28 }, { icon: '🥪', name: '三明治', price: 49 },
  { icon: '🍜', name: '杯麵', price: 38 }, { icon: '🍌', name: '香蕉', price: 16 }, { icon: '🧃', name: '豆漿', price: 22 },
  { icon: '🍱', name: '便當', price: 89 }, { icon: '🥤', name: '汽水', price: 29 }, { icon: '🧼', name: '肥皂', price: 33 },
]
const COINS = [100, 50, 10, 5, 1]
const SHIFT = 60
const PAY = 30
const WHO = ['🐱 橘子', '🐈 黑糖', '🐱 湯圓', '🐈 芝麻', '🐱 布丁', '🐈 小卷']

interface Customer {
  who: string
  items: { icon: string; name: string; price: number; scanned: boolean }[]
  paid: number
}

function newCustomer(): Customer {
  const n = 1 + Math.floor(Math.random() * 4)
  const items = Array.from({ length: n }, () => ({ ...GOODS[Math.floor(Math.random() * GOODS.length)], scanned: false }))
  const total = items.reduce((a, b) => a + b.price, 0)
  const bills = [100, 200, 500].filter((b) => b > total)
  // 有時候客人會多給零錢，讓找錢更有變化
  const paid = bills.length ? bills[Math.floor(Math.random() * bills.length)] : Math.ceil(total / 100) * 100
  return { who: WHO[Math.floor(Math.random() * WHO.length)], items, paid }
}

export function CashierGame() {
  const job = JOBS.cashier
  const shifts = useGame((s) => s.jobs.cashier?.shifts ?? 0)
  const [phase, setPhase] = useState<'intro' | 'play' | 'result'>('intro')
  const [time, setTime] = useState(SHIFT)
  const [c, setC] = useState<Customer>(newCustomer)
  const [change, setChange] = useState<number[]>([])
  const [earned, setEarned] = useState(0)
  const [served, setServed] = useState(0)
  const [missed, setMissed] = useState(0)
  const [feedback, setFeedback] = useState<{ text: string; good: boolean; id: number } | null>(null)
  const earnedRef = useRef(0)
  const paidOut = useRef(false)
  const start = useRef(0)

  useEffect(() => {
    if (phase !== 'play') return
    let last = performance.now()
    const id = setInterval(() => {
      const now = performance.now()
      setTime((t) => Math.max(0, t - (now - last) / 1000))
      last = now
    }, 100)
    return () => clearInterval(id)
  }, [phase])
  useEffect(() => {
    if (phase === 'play' && time <= 0) finish()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [time, phase])

  const finish = () => {
    if (paidOut.current) return
    paidOut.current = true
    setPhase('result')
    useGame.getState().finishJob('cashier', earnedRef.current)
    sfx('coin')
  }

  const total = c.items.reduce((a, b) => a + b.price, 0)
  const allScanned = c.items.every((i) => i.scanned)
  const due = c.paid - total
  const given = change.reduce((a, b) => a + b, 0)

  const next = () => {
    setC(newCustomer())
    setChange([])
    start.current = performance.now()
  }
  const submit = () => {
    if (given === due) {
      const secs = (performance.now() - start.current) / 1000
      const tip = Math.max(0, Math.round(20 - secs * 2))
      earnedRef.current += PAY + tip
      setEarned(earnedRef.current)
      setServed((s) => s + 1)
      setFeedback({ text: `找零正確！+${PAY}${tip ? `（小費 +${tip}）` : ''}`, good: true, id: Math.random() })
      sfx('coin')
    } else {
      setMissed((m) => m + 1)
      setFeedback({ text: `找錯了……應該找 ${due}，你給了 ${given}`, good: false, id: Math.random() })
      sfx('fail')
    }
    next()
  }

  return (
    <div className="backdrop">
      <div className="sheet wide barista">
        <div className="sheet-head">
          <h2>{job.title}</h2>
          <button className="btn small" onClick={() => (phase === 'play' ? finish() : useUi.getState().setModal(null))}>{phase === 'play' ? '提早下班' : '✕'}</button>
        </div>
        {phase === 'intro' && (
          <div className="sheet-body">
            <p className="prose" dangerouslySetInnerHTML={{ __html: job.intro }} />
            <p className="muted">一班 {SHIFT} 秒・每位客人 🐟{PAY} + 速度小費・已上班 {shifts} 次</p>
            <button className="btn primary big" onClick={() => { setPhase('play'); next() }}>開始上班！</button>
          </div>
        )}
        {phase === 'play' && (
          <div className="sheet-body">
            <div className="barista-top">
              <span>⏱ {Math.ceil(time)} 秒</span>
              <span>🐟 {earned}</span>
              <span>✔ {served}</span>
            </div>
            <div className="order">
              <div className="order-who">{c.who}</div>
              <div className="order-drink">{allScanned ? <>付了 <b>🐟{c.paid}</b>，請找零</> : '點商品掃描條碼'}</div>
            </div>
            <div className="scan-row">
              {c.items.map((it, i) => (
                <button
                  key={i}
                  className={`btn scan-item ${it.scanned ? 'done' : ''}`}
                  disabled={it.scanned}
                  onClick={() => {
                    setC((cc) => ({ ...cc, items: cc.items.map((x, j) => (j === i ? { ...x, scanned: true } : x)) }))
                    sfx('scan')
                  }}
                >
                  <span className="item-icon">{it.icon}</span>
                  <small>{it.scanned ? `🐟${it.price}` : '▮▯▮▮▯'}</small>
                </button>
              ))}
            </div>
            {allScanned && (
              <>
                <div className="register">
                  <span>合計 <b>{total}</b></span>
                  <span>收 <b>{c.paid}</b></span>
                  <span>已找 <b className={given > due ? 'bad' : ''}>{given}</b></span>
                </div>
                <div className="coins">
                  {COINS.map((v) => (
                    <button key={v} className="btn coin" onClick={() => { setChange((x) => [...x, v]); sfx('click') }}>🪙{v}</button>
                  ))}
                </div>
                <div className="row">
                  <button className="btn" onClick={() => setChange([])}>重找</button>
                  <button className="btn primary grow" onClick={submit}>找零給客人</button>
                </div>
              </>
            )}
            {feedback && <div key={feedback.id} className={`feedback ${feedback.good ? 'good' : 'bad'}`}>{feedback.text}</div>}
          </div>
        )}
        {phase === 'result' && (
          <div className="sheet-body center">
            <div className="result-big">🐟 {earned}</div>
            <JobLevelNote jobId="cashier" />
            <p>服務 {served} 位客人・找錯 {missed} 次</p>
            <p className="prose">阿肥：「{served >= 5 ? '……哇，你比我勤勞一百倍。' : served >= 2 ? '……辛苦了。罐罐分你一個。' : '……沒關係，我第一天也睡著了。'}」</p>
            <button className="btn primary big" onClick={() => useUi.getState().setModal(null)}>下班</button>
          </div>
        )}
      </div>
    </div>
  )
}
