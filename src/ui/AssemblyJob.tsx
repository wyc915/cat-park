import { useEffect, useMemo, useRef, useState } from 'react'
import type { AssemblyJobDef, JobRecipe } from '../data/jobs'
import { jobLevel, nextLevelAt, payRate, pickRegular } from '../systems/jobLevel'
import { useGame } from '../store/game'
import { useUi } from '../store/ui'
import { sfx } from '../systems/audio'

interface Order {
  recipe: JobRecipe
  who: string
  left: number
  regular?: string // 熟客說的話（小費加倍）
}

/** 下班後顯示等級加給與升級資訊 */
export function JobLevelNote({ jobId }: { jobId: string }) {
  const shifts = useGame((s) => s.jobs[jobId]?.shifts ?? 0)
  const lv = jobLevel(shifts)
  const next = nextLevelAt(shifts)
  return (
    <p className="muted">
      {JOB_TITLE_LV[lv - 1]} Lv{lv}{lv > 1 && `・薪水 +${Math.round((payRate(lv) - 1) * 100)}%`}
      {next !== undefined ? `・再上 ${next - shifts} 次班升級` : '・已經是最高等級'}
    </p>
  )
}
const JOB_TITLE_LV = ['見習生', '新手店員', '熟練店員', '店裡的王牌', '傳說店員']

/** 通用的組裝型打工：咖啡師、廚師、調酒師都用這個 */
export function AssemblyJob({ job }: { job: AssemblyJobDef }) {
  const shifts = useGame((s) => s.jobs[job.id]?.shifts ?? 0)
  const pool = useMemo(() => job.recipes.filter((r) => shifts >= r.unlock), [shifts, job])
  // 下一批解鎖的食譜（同一個次數可能解鎖好幾道）
  const nextAt = Math.min(...job.recipes.filter((r) => shifts < r.unlock).map((r) => r.unlock))
  const nextUnlock = job.recipes.filter((r) => r.unlock === nextAt)
  // 容器最多放到這份工作最長的食譜為止
  const maxSteps = Math.max(...job.recipes.map((r) => r.steps.length))
  const [phase, setPhase] = useState<'intro' | 'play' | 'result'>('intro')
  const [time, setTime] = useState(job.shift)
  const [order, setOrder] = useState<Order | null>(null)
  const [cup, setCup] = useState<string[]>([])
  const [earned, setEarned] = useState(0)
  const [served, setServed] = useState(0)
  const [missed, setMissed] = useState(0)
  const [feedback, setFeedback] = useState<{ text: string; good: boolean; id: number } | null>(null)
  const [showRecipes, setShowRecipes] = useState(shifts < 3)
  const paid = useRef(false)
  const earnedRef = useRef(0)
  const servedRef = useRef(0)

  const newOrder = () => {
    // 不要連續兩位客人點一樣的
    const rest = pool.filter((r) => r.id !== order?.recipe.id)
    const recipe = rest[Math.floor(Math.random() * rest.length)]
    const reg = pickRegular(job.id, jobLevel(shifts))
    setOrder({ recipe, who: reg?.name ?? job.customers[Math.floor(Math.random() * job.customers.length)], left: job.patience, regular: reg?.line })
    setCup([])
    sfx('ding')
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
      sfx('fail')
      newOrder()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [order, phase])

  const flash = (text: string, good: boolean) => setFeedback({ text, good, id: Math.random() })

  const finish = () => {
    if (paid.current) return
    paid.current = true
    setPhase('result')
    useGame.getState().finishJob(job.id, earnedRef.current)
    useGame.getState().bump(`served:${job.id}`, servedRef.current)
    sfx('coin')
  }

  const serve = () => {
    if (!order) return
    const ok = cup.length === order.recipe.steps.length && cup.every((c, i) => c === order.recipe.steps[i])
    if (ok) {
      const tip = Math.round((Math.max(0, order.left) / job.patience) * job.maxTip) * (order.regular ? 2 : 1)
      earnedRef.current += job.basePay + tip
      servedRef.current += 1
      setEarned(earnedRef.current)
      setServed((s) => s + 1)
      flash(`完美的${order.recipe.name}！+${job.basePay}${tip ? `（小費 +${tip}）` : ''}`, true)
      sfx('coin')
    } else {
      setMissed((m) => m + 1)
      flash(`這不是${order.recipe.name}啦……`, false)
      sfx('fail')
    }
    newOrder()
  }

  const close = () => {
    if (phase === 'play') finish()
    else useUi.getState().setModal(null)
  }

  const ingKeys = Object.keys(job.ings)
  return (
    <div className="backdrop">
      <div className="sheet wide barista">
        <div className="sheet-head">
          <h2>{job.title}</h2>
          <button className="btn small" onClick={close}>{phase === 'play' ? '提早下班' : '✕'}</button>
        </div>

        {phase === 'intro' && (
          <div className="sheet-body">
            <p className="prose" dangerouslySetInnerHTML={{ __html: job.intro }} />
            <p className="muted">
              一班 {job.shift} 秒・每份 🐟{job.basePay} + 最多 🐟{job.maxTip} 小費・已上班 {shifts} 次
              {nextUnlock.length ? `（上班 ${nextAt} 次解鎖${nextUnlock.map((r) => r.name).join('、')}）` : ''}
            </p>
            <RecipeList job={job} pool={pool} />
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
                {order.regular && <div className="order-regular">「{order.regular}」小費加倍！</div>}
                <div className="order-drink">「一份<b>{order.recipe.name}</b>，謝謝！」</div>
              </div>
              <div className="patience"><i style={{ width: `${Math.max(0, order.left / job.patience) * 100}%` }} /></div>
            </div>
            <div className="bench">
              <div className="cup">
                {cup.length === 0 && <span className="cup-empty">{job.vessel}</span>}
                {cup.map((c, i) => (
                  <div key={i} className="cup-layer" style={{ background: job.ings[c].color, color: job.ings[c].dark ? '#fff' : '#5a4636' }}>
                    {job.ings[c].name}
                  </div>
                ))}
              </div>
              <div className="ings">
                {ingKeys.map((k) => (
                  <button
                    key={k}
                    className="btn ing"
                    disabled={cup.length >= maxSteps}
                    onClick={() => {
                      setCup((c) => [...c, k])
                      sfx('pour')
                    }}
                  >
                    <span>{job.ings[k].icon}</span>
                    {job.ings[k].name}
                  </button>
                ))}
              </div>
            </div>
            <div className="row">
              <button className="btn" onClick={() => setCup([])}>🗑 重做</button>
              <button className="btn primary grow" disabled={cup.length === 0} onClick={serve}>{job.serveLabel}</button>
            </div>
            {feedback && (
              <div key={feedback.id} className={`feedback ${feedback.good ? 'good' : 'bad'}`}>
                {feedback.text}
              </div>
            )}
            <button className="btn small link" onClick={() => setShowRecipes((v) => !v)}>{showRecipes ? '收起食譜' : '看食譜'}</button>
            {showRecipes && <RecipeList job={job} pool={pool} />}
          </div>
        )}

        {phase === 'result' && (
          <div className="sheet-body center">
            <div className="result-big">🐟 {earned}</div>
            <JobLevelNote jobId={job.id} />
            <p>完成 {served} 份・失誤 {missed} 次</p>
            <p className="prose">「{served >= 6 ? job.praise[0] : served >= 3 ? job.praise[1] : job.praise[2]}」</p>
            <button className="btn primary big" onClick={() => useUi.getState().setModal(null)}>下班</button>
          </div>
        )}
      </div>
    </div>
  )
}

function RecipeList({ job, pool }: { job: AssemblyJobDef; pool: JobRecipe[] }) {
  return (
    <div className="recipes">
      {pool.map((r) => (
        <div key={r.id} className="recipe">
          <b>{r.name}</b>
          <span>{r.steps.map((s) => `${job.ings[s].icon}${job.ings[s].name}`).join(' → ')}</span>
        </div>
      ))}
    </div>
  )
}
