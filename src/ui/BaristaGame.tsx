import { useEffect, useMemo, useRef, useState } from 'react'
import { useGame } from '../store/game'
import { useUi } from '../store/ui'

type Ing = 'espresso' | 'water' | 'milk' | 'foam' | 'choco' | 'caramel'

const INGS: Record<Ing, { name: string; color: string; icon: string }> = {
  espresso: { name: '濃縮', color: '#4a2c20', icon: '☕' },
  water: { name: '熱水', color: '#bcdcec', icon: '💧' },
  milk: { name: '牛奶', color: '#f6efe2', icon: '🥛' },
  foam: { name: '奶泡', color: '#ffffff', icon: '☁️' },
  choco: { name: '巧克力', color: '#6b3a26', icon: '🍫' },
  caramel: { name: '焦糖', color: '#d9913a', icon: '🍯' },
}

interface Recipe {
  id: string
  name: string
  steps: Ing[]
  unlock: number // 需要的上班次數
}
const RECIPES: Recipe[] = [
  { id: 'americano', name: '美式', steps: ['espresso', 'water'], unlock: 0 },
  { id: 'latte', name: '拿鐵', steps: ['espresso', 'milk'], unlock: 0 },
  { id: 'cappuccino', name: '卡布奇諾', steps: ['espresso', 'milk', 'foam'], unlock: 0 },
  { id: 'mocha', name: '摩卡', steps: ['espresso', 'choco', 'milk'], unlock: 1 },
  { id: 'macchiato', name: '焦糖瑪奇朵', steps: ['caramel', 'milk', 'espresso'], unlock: 3 },
]
const CUSTOMERS = ['🐱 橘子', '🐈 黑糖', '🐱 湯圓', '🐈 芝麻', '🐱 布丁', '🐈 小卷', '🐱 豆花', '🐈 年糕']

const SHIFT = 60
const PATIENCE = 18
const BASE_PAY = 35
const MAX_TIP = 25

interface Order {
  recipe: Recipe
  who: string
  left: number
}

export function BaristaGame() {
  const shifts = useGame((s) => s.barista.shifts)
  const pool = useMemo(() => RECIPES.filter((r) => shifts >= r.unlock), [shifts])
  const [phase, setPhase] = useState<'intro' | 'play' | 'result'>('intro')
  const [time, setTime] = useState(SHIFT)
  const [order, setOrder] = useState<Order | null>(null)
  const [cup, setCup] = useState<Ing[]>([])
  const [earned, setEarned] = useState(0)
  const [served, setServed] = useState(0)
  const [missed, setMissed] = useState(0)
  const [feedback, setFeedback] = useState<{ text: string; good: boolean; id: number } | null>(null)
  const [showRecipes, setShowRecipes] = useState(shifts < 3)
  const paid = useRef(false)
  const earnedRef = useRef(0)

  const newOrder = () => {
    const recipe = pool[Math.floor(Math.random() * pool.length)]
    setOrder({ recipe, who: CUSTOMERS[Math.floor(Math.random() * CUSTOMERS.length)], left: PATIENCE })
    setCup([])
  }

  useEffect(() => {
    if (phase !== 'play') return
    let last = performance.now()
    const id = setInterval(() => {
      const now = performance.now()
      const dt = (now - last) / 1000
      last = now
      setTime((t) => Math.max(0, t - dt))
      setOrder((o) => (o ? { ...o, left: o.left - dt } : o))
    }, 100)
    return () => clearInterval(id)
  }, [phase])

  useEffect(() => {
    if (phase === 'play' && time <= 0) finish()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [time, phase])

  useEffect(() => {
    if (phase === 'play' && order && order.left <= 0) {
      setMissed((m) => m + 1)
      flash(`${order.who} 等太久，走掉了…`, false)
      newOrder()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [order, phase])

  const flash = (text: string, good: boolean) => setFeedback({ text, good, id: Math.random() })

  const finish = () => {
    if (paid.current) return
    paid.current = true
    setPhase('result')
    useGame.getState().finishBaristaShift(earnedRef.current)
  }

  const serve = () => {
    if (!order) return
    const ok = cup.length === order.recipe.steps.length && cup.every((c, i) => c === order.recipe.steps[i])
    if (ok) {
      const tip = Math.round((Math.max(0, order.left) / PATIENCE) * MAX_TIP)
      earnedRef.current += BASE_PAY + tip
      setEarned(earnedRef.current)
      setServed((s) => s + 1)
      flash(`完美的${order.recipe.name}！+${BASE_PAY}${tip ? `（小費 +${tip}）` : ''}`, true)
    } else {
      setMissed((m) => m + 1)
      flash(`這不是${order.recipe.name}啦……`, false)
    }
    newOrder()
  }

  const close = () => {
    if (phase === 'play') finish()
    else useUi.getState().setModal(null)
  }

  return (
    <div className="backdrop">
      <div className="sheet wide barista">
        <div className="sheet-head">
          <h2>☕ 打工：咖啡師</h2>
          <button className="btn small" onClick={close}>{phase === 'play' ? '提早下班' : '✕'}</button>
        </div>

        {phase === 'intro' && (
          <div className="sheet-body">
            <p className="prose">
              可可：「謝謝你來幫忙！客人點什麼，就照食譜的<b>順序</b>把材料加進杯子，再按『出杯』。動作越快小費越多喔。」
            </p>
            <p className="muted">一班 {SHIFT} 秒・每杯 🐟{BASE_PAY} + 最多 🐟{MAX_TIP} 小費・已上班 {shifts} 次{shifts < 3 ? '（上班 3 次解鎖焦糖瑪奇朵）' : ''}</p>
            <RecipeList pool={pool} />
            <button className="btn primary big" onClick={() => { setPhase('play'); newOrder() }}>開始上班！</button>
          </div>
        )}

        {phase === 'play' && order && (
          <div className="sheet-body">
            <div className="barista-top">
              <span>⏱ {Math.ceil(time)} 秒</span>
              <span>🐟 {earned}</span>
              <span>✔ {served}</span>
            </div>
            <div className="order">
              <div>
                <div className="order-who">{order.who}</div>
                <div className="order-drink">「一杯<b>{order.recipe.name}</b>，謝謝！」</div>
              </div>
              <div className="patience"><i style={{ width: `${Math.max(0, order.left / PATIENCE) * 100}%` }} /></div>
            </div>
            <div className="bench">
              <div className="cup">
                {cup.length === 0 && <span className="cup-empty">空杯</span>}
                {cup.map((c, i) => (
                  <div key={i} className="cup-layer" style={{ background: INGS[c].color, color: c === 'espresso' || c === 'choco' ? '#fff' : '#5a4636' }}>
                    {INGS[c].name}
                  </div>
                ))}
              </div>
              <div className="ings">
                {(Object.keys(INGS) as Ing[]).map((k) => (
                  <button key={k} className="btn ing" disabled={cup.length >= 4} onClick={() => setCup((c) => [...c, k])}>
                    <span>{INGS[k].icon}</span>
                    {INGS[k].name}
                  </button>
                ))}
              </div>
            </div>
            <div className="row">
              <button className="btn" onClick={() => setCup([])}>🗑 倒掉重做</button>
              <button className="btn primary grow" disabled={cup.length === 0} onClick={serve}>出杯！</button>
            </div>
            {feedback && (
              <div key={feedback.id} className={`feedback ${feedback.good ? 'good' : 'bad'}`}>
                {feedback.text}
              </div>
            )}
            <button className="btn small link" onClick={() => setShowRecipes((v) => !v)}>{showRecipes ? '收起食譜' : '看食譜'}</button>
            {showRecipes && <RecipeList pool={pool} />}
          </div>
        )}

        {phase === 'result' && (
          <div className="sheet-body center">
            <div className="result-big">🐟 {earned}</div>
            <p>做了 {served} 杯・失誤 {missed} 次</p>
            <p className="prose">可可：「{served >= 6 ? '太厲害了！你天生就是咖啡師！' : served >= 3 ? '辛苦了！做得很好喔。' : '第一次難免手忙腳亂，下次會更好的！'}」</p>
            <button className="btn primary big" onClick={() => useUi.getState().setModal(null)}>下班</button>
          </div>
        )}
      </div>
    </div>
  )
}

function RecipeList({ pool }: { pool: Recipe[] }) {
  return (
    <div className="recipes">
      {pool.map((r) => (
        <div key={r.id} className="recipe">
          <b>{r.name}</b>
          <span>{r.steps.map((s) => `${INGS[s].icon}${INGS[s].name}`).join(' → ')}</span>
        </div>
      ))}
    </div>
  )
}
