// 櫃檯打工共用的東西：一班的流程、整個畫面的外框、排隊的居民、可以點的範圍
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { CatModel } from '../cat/CatModel'
import { NPCS, type NpcDef } from '../data/npcs'
import { jobLevel, nextLevelAt, payRate } from '../systems/jobLevel'
import { useGame } from '../store/game'
import { useUi } from '../store/ui'
import { sfx } from '../systems/audio'

// 畫面座標：示意圖的像素
export const W = 1672
export const H = 941
const SLOT_X = [642, 1146]
const COUNTER_Y = 333 // 出餐檯的後緣，客人在它後面
const SEND_MS = 850 // 做好後停一下讓人看清楚，再飛到客人那邊（和 .ic-send 一致）

/** 排隊的一位：who 是第幾位居民 */
interface Waiting { id: number; who: number }
/** 來店裡的客人只會是小鎮居民（不含店長和旅行商人） */
export const residents = (boss: string) => Object.values(NPCS).filter((n) => n.id !== boss && !n.visitDays)

const CAT_SCALE = 292 // 一單位的貓在畫面上多大
const CAT_FOOT = 376 // 腳的位置：在檯面後面，被檯子遮住
const HIDE = 260 // 躲到檯子下面要降多少

/** 一位客人：直接用小鎮裡的 3D 貓模型，造型完全不改，正面趴在出餐檯後 */
function Customer3D({ npc, slot, leaving, hold, moodId, onLeft }: { npc: NpcDef; slot: number; leaving: boolean; hold: boolean; moodId: number | null; onLeft: () => void }) {
  const outer = useRef<THREE.Group>(null)
  const inner = useRef<THREE.Group>(null)
  const size = useThree((s) => s.size)
  const k = size.width / W
  const x = useRef(SLOT_X[slot])
  const down = useRef(HIDE)
  const t = useRef(Math.random() * 6)
  const left = useRef(0)
  const shakeAt = useRef(-9)
  const lastMood = useRef<number | null>(null)
  const gone = useRef(false)
  useFrame((_, dt) => {
    const o = outer.current
    const n = inner.current
    if (!o || !n) return
    t.current += dt
    if (moodId !== lastMood.current) {
      lastMood.current = moodId
      if (moodId !== null) shakeAt.current = t.current
    }
    // 前一位還沒走完就先等著，不要擠在一起
    if (!hold) x.current += (SLOT_X[slot] - x.current) * Math.min(1, dt * 4)
    let hop = 0
    if (leaving) {
      // 拿到冰淇淋先開心跳兩下，再縮到檯子下面離開
      left.current += dt
      if (left.current < 0.7) hop = Math.abs(Math.sin(left.current * 9)) * 26
      else down.current += dt * 620
      if (down.current > HIDE && !gone.current) {
        gone.current = true
        onLeft()
      }
    } else if (!hold) down.current += (0 - down.current) * Math.min(1, dt * 7)
    const breathe = 1 + Math.sin(t.current * 2.2) * 0.008
    const s = CAT_SCALE * k
    o.scale.set(s, s * breathe, s)
    o.position.set((x.current - W / 2) * k, (H / 2 - CAT_FOOT - down.current + hop) * k, 0)
    const st = t.current - shakeAt.current
    n.rotation.y = st < 0.7 ? Math.sin(st * 28) * 0.35 * (1 - st / 0.7) : 0
  })
  return (
    <group ref={outer}>
      <group ref={inner}>
        <CatModel look={npc.look} wear={npc.wear} />
      </group>
    </group>
  )
}

/** 排隊的客人：一個透明的 3D 小舞台，疊在牆前面，下緣切在出餐檯的後緣 */
function CustomerStage({ cast, queue, leaving, mood, onLeft }: {
  cast: NpcDef[]
  queue: Waiting[]
  leaving: { cust: Waiting; id: number } | null
  mood: { slot: number; id: number } | null
  onLeft: () => void
}) {
  const list = [
    ...(leaving ? [{ c: leaving.cust, slot: 0, leaving: true }] : []),
    ...queue.map((c, i) => ({ c, slot: i, leaving: false })),
  ]
  return (
    <div className="ic-stage" style={{ clipPath: `inset(0 0 ${((1 - COUNTER_Y / H) * 100).toFixed(2)}% 0)` }}>
      <Canvas orthographic resize={{ offsetSize: true }} camera={{ position: [0, 0, 1500], zoom: 1, near: 1, far: 4000 }} dpr={[1, 2]}>
        <ambientLight intensity={1.75} color="#fff0dc" />
        <directionalLight position={[300, 600, 800]} intensity={1.7} color="#fff6ea" />
        <directionalLight position={[-400, 200, -300]} intensity={0.5} />
        {list.map(({ c, slot, leaving: l }) => (
          <Customer3D key={c.id} npc={cast[c.who % cast.length]} slot={slot} leaving={l} hold={!!leaving && !l} moodId={!l && mood?.slot === slot ? mood.id : null} onLeft={onLeft} />
        ))}
      </Canvas>
    </div>
  )
}

/** 背景圖上一個可以點的東西；on 時亮一圈提示 */
export function Spot({ x, y, w, h, name, on, onTap }: { x: number; y: number; w: number; h: number; name: string; on: boolean; onTap: () => void }) {
  return (
    <g className={`ic-spot ${on ? 'on' : ''}`} role="button" aria-label={name} onClick={onTap}>
      <rect className="ic-hit" x={x - 8} y={y - 6} width={w + 16} height={h + 12} />
      <rect className="ic-ring" x={x} y={y} width={w} height={h} rx={34} />
    </g>
  )
}

/** 下班後顯示等級加給與升級資訊 */
function JobLevelNote({ jobId }: { jobId: string }) {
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

interface ShiftState { queue: Waiting[]; served: number; earned: number; total: number }
type Sound = Parameters<typeof sfx>[0]

/** 一班的流程：開始、提示、客人搖頭、收錢、下班結算 */
export function useShift<S extends ShiftState>(jobId: string, open: () => S) {
  const [phase, setPhase] = useState<'intro' | 'play' | 'result'>('intro')
  const [st, setSt] = useState<S>(open)
  const [hint, setHint] = useState<{ text: string; id: number } | null>(null)
  const [mood, setMood] = useState<{ slot: number; id: number } | null>(null)
  const [leaving, setLeaving] = useState<{ cust: Waiting; id: number } | null>(null)
  const [coins, setCoins] = useState<{ id: number; pay: number }[]>([])
  const paid = useRef(false)
  const stRef = useRef(st)
  stRef.current = st

  const say = (text: string) => setHint({ text, id: Math.random() })
  /** 第一位客人搖搖頭 */
  const shake = () => {
    const id = Math.random()
    setMood({ slot: 0, id })
    setTimeout(() => setMood((m) => (m?.id === id ? null : m)), 900)
  }
  const apply = (step: { state: S; ok: boolean; hint?: string }, sound: Sound) => {
    if (!step.ok) {
      if (step.hint) say(step.hint)
      sfx('fail')
      return false
    }
    setSt(step.state)
    setHint(null)
    sfx(sound)
    return true
  }
  const finish = () => {
    if (paid.current) return
    paid.current = true
    setPhase('result')
    useGame.getState().finishJob(jobId, stRef.current.earned)
    useGame.getState().bump(`served:${jobId}`, stRef.current.served)
    sfx('coin')
  }
  /** 送給第一位客人；serve 回傳 null 表示還不能送 */
  const send = (serve: (s: S) => { state: S; pay: number } | null) => {
    const s = stRef.current
    const r = serve(s)
    if (!r) return
    setLeaving({ cust: s.queue[0], id: Math.random() })
    setCoins((c) => [...c, { id: Math.random(), pay: r.pay }])
    setSt(r.state)
    setHint(null)
    setMood(null)
    sfx('coin')
    if (!r.state.queue.length) setTimeout(finish, 1300)
  }
  return { phase, setPhase, st, setSt, hint, setHint, mood, leaving, setLeaving, coins, setCoins, say, shake, apply, finish, send }
}
type Shift<S extends ShiftState> = ReturnType<typeof useShift<S>>

/** 做得跟泡泡裡一樣，就自動送給第一位客人 */
export function useAutoSend<S extends ShiftState>(shift: Shift<S>, sending: boolean, serve: (s: S) => { state: S; pay: number } | null) {
  useEffect(() => {
    if (!sending) return
    const t = setTimeout(() => shift.send(serve), SEND_MS)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sending])
}

const COIN = `${import.meta.env.BASE_URL}icecream/coin.webp`

/** 打工的整個畫面：背景、客人、收入、提示、關閉鈕、開始與結算卡片。under 畫在收入數字後面，children 是可以點的東西和手上的成品 */
export function JobFrame<S extends ShiftState>({ job, shift, bg, cast, extra, under, notes, children }: {
  job: { id: string; title: string; intro: string; praise: readonly string[] }
  shift: Shift<S>
  bg: string
  cast: NpcDef[]
  extra?: ReactNode
  under: ReactNode
  notes: ReactNode
  children: ReactNode
}) {
  const { phase, st, hint, coins } = shift
  const text = hint?.text
  const cx = text ? Math.min(1290, W - 24 - text.length * 14 - 30) : 0 // 字多時往左移，不要超出畫面
  const quit = phase === 'play' ? '下班' : '關閉'
  const close = () => useUi.getState().setModal(null)
  return (
    <div className="backdrop">
      <div className="ic-wrap">
        <img className="ic-scene" src={bg} alt="" draggable={false} />
        <CustomerStage cast={cast} queue={st.queue} leaving={shift.leaving} mood={shift.mood} onLeft={() => shift.setLeaving(null)} />
        {extra}

        <svg className="ic-scene" viewBox={`0 0 ${W} ${H}`}>
          {under}
          <text x={147} y={73} textAnchor="middle" className="ic-num">{st.earned}</text>
          {coins.map((c) => (
            <g key={c.id} className="ic-coin" onAnimationEnd={() => shift.setCoins((cs) => cs.filter((x) => x.id !== c.id))}>
              <image href={COIN} x={-36} y={-36} width={72} height={72} />
              <text x={42} y={14} className="ic-plus">+{c.pay}</text>
            </g>
          ))}
          {children}
          {text && (
            <g key={text + hint.id} className="ic-hint">
              <rect x={cx - text.length * 14 - 30} y={478} width={text.length * 28 + 60} height={58} rx={29} />
              <text x={cx} y={517} textAnchor="middle">{text}</text>
            </g>
          )}
        </svg>

        <button className="ic-close" aria-label={quit} title={quit} onClick={() => (phase === 'play' ? shift.finish() : close())}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6 18 18M18 6 6 18" stroke="currentColor" strokeWidth="4.5" strokeLinecap="round" /></svg>
        </button>

        {phase === 'intro' && (
          <div className="ic-card">
            <h2>{job.title}</h2>
            <p className="prose" dangerouslySetInnerHTML={{ __html: job.intro }} />
            {notes}
            <button className="btn primary big" onClick={() => shift.setPhase('play')}>開始上班！</button>
          </div>
        )}
        {phase === 'result' && (
          <div className="ic-card">
            <div className="result-big">🐟 {st.earned}</div>
            <JobLevelNote jobId={job.id} />
            <p>招呼了 {st.served} 位客人</p>
            <p className="prose">「{st.served >= 8 ? job.praise[0] : st.served >= 4 ? job.praise[1] : job.praise[2]}」</p>
            <button className="btn primary big" onClick={close}>下班</button>
          </div>
        )}
      </div>
    </div>
  )
}
