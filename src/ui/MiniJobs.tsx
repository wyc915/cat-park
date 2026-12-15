import { useEffect, useRef, useState, type KeyboardEvent, type MouseEvent, type PointerEvent, type ReactNode } from 'react'
import { CONSTELLATIONS } from '../data/constellations'
import { CUSTOMERS, type MiniJobDef } from '../data/jobs'
import { jobLevel, pickRegular } from '../systems/jobLevel'
import { useGame } from '../store/game'
import { useUi } from '../store/ui'
import { sfx, starNote } from '../systems/audio'
import { JobLevelNote } from './AssemblyJob'

const pick = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)]

/** 小遊戲回報結果用的介面 */
interface Shift {
  job: MiniJobDef
  shifts: number
  /** quality 0~1 決定小費；double = 熟客加倍 */
  good: (text: string, quality: number, double?: boolean) => void
  miss: (text: string) => void
  /** 只提示，不算失誤 */
  note: (text: string) => void
}

/** 每 33ms 跑一次；dt 設上限，避免切換分頁後一次跳太多 */
function useTick(fn: (dt: number) => void) {
  const ref = useRef(fn)
  useEffect(() => {
    ref.current = fn
  })
  useEffect(() => {
    let last = performance.now()
    const id = setInterval(() => {
      const now = performance.now()
      const dt = Math.min(0.2, (now - last) / 1000)
      last = now
      ref.current(dt)
    }, 33)
    return () => clearInterval(id)
  }, [])
}

const GAMES: Record<string, (p: { shift: Shift }) => ReactNode> = { photographer: PhotoGame, bathkeeper: BathGame, stargazer: StarGame }

/** 共用外框：說明 → 上班計時 → 結算 */
export function MiniJob({ job }: { job: MiniJobDef }) {
  const shifts = useGame((s) => s.jobs[job.id]?.shifts ?? 0)
  const [phase, setPhase] = useState<'intro' | 'play' | 'result'>('intro')
  const [time, setTime] = useState(job.shift)
  const [earned, setEarned] = useState(0)
  const [served, setServed] = useState(0)
  const [missed, setMissed] = useState(0)
  const [feedback, setFeedback] = useState<{ text: string; good: boolean; id: number } | null>(null)
  const tally = useRef({ earned: 0, served: 0, paid: false })
  const Game = GAMES[job.id]

  const finish = () => {
    if (tally.current.paid) return
    tally.current.paid = true
    setPhase('result')
    useGame.getState().finishJob(job.id, tally.current.earned)
    useGame.getState().bump(`served:${job.id}`, tally.current.served)
    sfx('coin')
  }

  useEffect(() => {
    if (phase !== 'play') return
    const end = performance.now() + job.shift * 1000
    const id = setInterval(() => {
      const left = (end - performance.now()) / 1000
      setTime(Math.max(0, left))
      if (left <= 0) finish()
    }, 100)
    return () => clearInterval(id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase])

  const say = (text: string, good: boolean) => setFeedback({ text, good, id: Math.random() })
  const shift: Shift = {
    job,
    shifts,
    good: (text, quality, double) => {
      const tip = Math.round(Math.max(0, Math.min(1, quality)) * job.maxTip) * (double ? 2 : 1)
      tally.current.earned += job.basePay + tip
      tally.current.served += 1
      setEarned(tally.current.earned)
      setServed(tally.current.served)
      say(`${text} +${job.basePay}${tip ? `（小費 +${tip}）` : ''}`, true)
      sfx('coin')
    },
    miss: (text) => {
      setMissed((m) => m + 1)
      say(text, false)
      sfx('fail')
    },
    note: (text) => say(text, false),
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
            <p className="muted">一班 {job.shift} 秒・每{job.unit} 🐟{job.basePay} + 最多 🐟{job.maxTip} 小費・已上班 {shifts} 次</p>
            <button className="btn primary big" onClick={() => setPhase('play')}>開始上班！</button>
          </div>
        )}
        {phase === 'play' && (
          <div className="sheet-body">
            <div className="barista-top">
              <span>⏱ {Math.ceil(time)} 秒</span>
              <span>🐟 {earned}</span>
              <span>✔ {served}</span>
            </div>
            <Game shift={shift} />
            <div className="mini-feedback">
              {feedback && <div key={feedback.id} className={`feedback ${feedback.good ? 'good' : 'bad'}`}>{feedback.text}</div>}
            </div>
          </div>
        )}
        {phase === 'result' && (
          <div className="sheet-body center">
            <div className="result-big">🐟 {earned}</div>
            <JobLevelNote jobId={job.id} />
            <p>完成 {served} {job.unit}・失誤 {missed} 次</p>
            <p className="prose">「{job.praise[served >= job.goals[0] ? 0 : served >= job.goals[1] ? 1 : 2]}」</p>
            <button className="btn primary big" onClick={() => useUi.getState().setModal(null)}>下班</button>
          </div>
        )}
      </div>
    </div>
  )
}

function Guest({ who, line, left, regular }: { who: string; line: ReactNode; left: number; regular?: string }) {
  return (
    <div className="order">
      <div className="order-who">{who}</div>
      {regular && <div className="order-regular">「{regular}」小費加倍！</div>}
      <div className="order-drink">{line}</div>
      <div className="patience"><i style={{ width: `${Math.max(0, left) * 100}%` }} /></div>
    </div>
  )
}
function newGuest(shift: Shift) {
  const reg = pickRegular(shift.job.id, jobLevel(shift.shifts))
  return { who: reg?.name ?? pick(CUSTOMERS), regular: reg?.line }
}

// ---------------- 畫面用的麻糬貓臉 ----------------
type Face = 'smile' | 'wink' | 'wow' | 'sleepy' | 'tongue'
const FACE_NAME: Record<Face, string> = { smile: '笑瞇瞇', wink: '眨眼睛', wow: '嚇一跳', sleepy: '想睡覺', tongue: '吐舌頭' }
const FUR = [['#f0b27a', '#d98a4e'], ['#f4ead8', '#e3cfae'], ['#a9b2c2', '#8791a5'], ['#b98a62', '#946744'], ['#c9c4c0', '#a39c98']]

function CatFace({ face, fur }: { face: Face; fur: string[] }) {
  const ink = '#4a342c'
  const line = { fill: 'none', stroke: ink, strokeWidth: 3, strokeLinecap: 'round' as const }
  const arcEye = (x: number) => <path d={`M${x - 6} 52 q6 -8 12 0`} {...line} />
  const dotEye = (x: number) => <ellipse cx={x} cy={51} rx={4.5} ry={5.4} fill={ink} />
  return (
    <g>
      <path d="M16 42 L22 10 L46 26 Z M84 42 L78 10 L54 26 Z" fill={fur[0]} stroke={fur[0]} strokeWidth={6} strokeLinejoin="round" />
      <path d="M24 30 L27 19 L36 26 Z M76 30 L73 19 L64 26 Z" fill="#f6b9b4" />
      <ellipse cx={50} cy={54} rx={42} ry={33} fill={fur[0]} />
      <path d="M42 25 v8 M50 23 v11 M58 25 v8" stroke={fur[1]} strokeWidth={5} strokeLinecap="round" />
      <ellipse cx={50} cy={66} rx={17} ry={12} fill="#fffaf0" />
      <ellipse cx={22} cy={64} rx={6} ry={4} fill="#f4a3a0" opacity={0.7} />
      <ellipse cx={78} cy={64} rx={6} ry={4} fill="#f4a3a0" opacity={0.7} />
      {face === 'smile' && <>{arcEye(32)}{arcEye(68)}</>}
      {face === 'wink' && <>{dotEye(32)}<path d="M72 47 l-9 5 l9 5" {...line} strokeLinejoin="round" /></>}
      {face === 'wow' && [32, 68].map((x) => <g key={x}><circle cx={x} cy={50} r={9} fill="#fff" /><circle cx={x} cy={50} r={4} fill={ink} /></g>)}
      {face === 'sleepy' && <><path d="M26 52 h12 M62 52 h12" {...line} /><text x={84} y={22} fontSize={18} fontWeight={800} fill="#6f86b8">z</text></>}
      {face === 'tongue' && <>{dotEye(32)}{dotEye(68)}</>}
      <path d="M47 60 h6 l-3 3.5 Z" fill="#e58a86" stroke="#e58a86" strokeLinejoin="round" />
      {face === 'wow' ? <ellipse cx={50} cy={71} rx={4} ry={5} fill="#b5564f" /> : <path d="M42 66 q4 5 8 0 q4 5 8 0" {...line} strokeWidth={2.5} />}
      {face === 'tongue' && <path d="M46 69 v5 a4 4 0 0 0 8 0 v-5 Z" fill="#f07c8a" />}
    </g>
  )
}

// ---------------- 攝影師：抓表情與位置 ----------------
const PHOTO_PATIENCE = 14
/** 離中央多近算拍到（0 = 正中央，1 = 最遠） */
const FRAME_OK = 0.35
function PhotoGame({ shift }: { shift: Shift }) {
  const faces: Face[] = shift.shifts >= 3 ? ['smile', 'wink', 'wow', 'sleepy', 'tongue'] : ['smile', 'wink', 'wow', 'sleepy']
  const speed = 1.3 + (jobLevel(shift.shifts) - 1) * 0.15
  const fresh = () => {
    const want = pick(faces)
    return { ...newGuest(shift), want, face: pick(faces.filter((f) => f !== want)), hold: 1.4, left: PHOTO_PATIENCE, t: Math.random() * 6, fur: pick(FUR), dud: 0 }
  }
  const [g, setG] = useState(fresh)
  const [flash, setFlash] = useState(0)
  const x = Math.sin(g.t * speed)
  const off = Math.abs(x)

  useTick((dt) => {
    if (g.left <= 0) {
      shift.miss(`${g.who} 等太久，走掉了…`)
      return setG(fresh())
    }
    const n = { ...g, t: g.t + dt, left: g.left - dt, hold: g.hold - dt }
    if (n.hold <= 0) {
      // 想拍的表情最多隔兩個別的表情就會出現
      const show = g.face !== g.want && (g.dud >= 1 || Math.random() < 0.45)
      n.face = show ? g.want : pick(faces.filter((f) => f !== g.face && f !== g.want))
      n.dud = show ? 0 : g.dud + 1
      n.hold = show ? 1.9 : 0.8
    }
    setG(n)
  })

  const shoot = () => {
    setFlash((f) => f + 1)
    if (g.face !== g.want) shift.miss(`拍到「${FACE_NAME[g.face]}」了，客人要的是「${FACE_NAME[g.want]}」`)
    else if (off > FRAME_OK) shift.miss('啊，客人跑出取景框了！')
    else shift.good(off < 0.15 ? '完美的一張！' : '拍得很好！', (1 - off / FRAME_OK) * 0.6 + (g.left / PHOTO_PATIENCE) * 0.4, !!g.regular)
    setG(fresh())
  }

  return (
    <>
      <Guest who={g.who} regular={g.regular} left={g.left / PHOTO_PATIENCE} line={<>「想拍一張<b>{FACE_NAME[g.want]}</b>的照片！」</>} />
      <svg className="mini-stage" viewBox="0 0 320 150" role="img" aria-label={`客人現在${FACE_NAME[g.face]}`}>
        <rect width={320} height={150} fill="#cfe3f2" />
        <rect y={112} width={320} height={38} fill="#f6d6dc" />
        <g transform={`translate(${110 + x * 105} ${34 - Math.abs(Math.sin(g.t * 6)) * 5})`}>
          <ellipse cx={50} cy={102} rx={30} ry={22} fill={g.fur[0]} />
          <CatFace face={g.face} fur={g.fur} />
        </g>
        <path d="M100 34 v-16 h16 M204 18 h16 v16 M220 118 v16 h-16 M116 134 h-16 v-16" fill="none" stroke={off <= FRAME_OK ? '#4faa6a' : '#ffffff'} strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" />
        {flash > 0 && <rect key={flash} className="mini-flash" width={320} height={150} fill="#fff" />}
      </svg>
      <button className="btn primary big" onClick={shoot}>📸 按快門</button>
    </>
  )
}

// ---------------- 澡堂：控制水溫 ----------------
const BATH_PATIENCE = 15
const SOAK = 3.2 // 在舒服範圍裡待幾秒才算泡好
const T_MIN = 32
const T_MAX = 48
const WISH = [
  { text: '溫溫的', mid: 37 },
  { text: '剛剛好的', mid: 40 },
  { text: '熱呼呼的', mid: 43.5 },
]
function BathGame({ shift }: { shift: Shift }) {
  const lv = jobLevel(shift.shifts)
  const half = 1.5 - (lv - 1) * 0.12
  const fresh = (prev?: string) => ({
    ...newGuest(shift),
    wish: pick(WISH.filter((w) => w.text !== prev)),
    left: BATH_PATIENCE,
    soak: 0,
    fur: pick(FUR),
    // Lv2 起偶爾有人倒冷水：剩下幾秒時發生（0 = 不會）
    bucket: lv >= 2 && Math.random() < 0.35 ? 9 + Math.random() * 4 : 0,
  })
  const [g, setG] = useState(() => fresh())
  const [temp, setTemp] = useState(38)
  const [hold, setHold] = useState(0) // 1 = 加熱水，-1 = 加冷水
  const vel = useRef(0)
  const inZone = Math.abs(temp - g.wish.mid) <= half

  useTick((dt) => {
    // 水溫有慣性：放開後還會再變一點；不管它就慢慢變涼
    vel.current += (hold * 4.2 - 0.5 - vel.current) * Math.min(1, dt * 3.5)
    let t = temp + vel.current * dt
    const n = { ...g, left: g.left - dt, soak: Math.max(0, g.soak + (inZone ? dt : -dt * 0.4)) }
    if (g.bucket > 0 && n.left <= g.bucket) {
      t -= 2.5
      n.bucket = 0
      sfx('splash')
      shift.note('💦 有客人倒了一桶冷水進來！')
    }
    setTemp(Math.max(T_MIN, Math.min(T_MAX, t)))
    if (n.soak >= SOAK) {
      shift.good(`${g.who} 泡得好舒服～`, n.left / (BATH_PATIENCE - SOAK), !!g.regular)
      return setG(fresh(g.wish.text))
    }
    if (n.left <= 0) {
      shift.miss(`${g.who} 覺得水溫不對，先走了…`)
      return setG(fresh(g.wish.text))
    }
    setG(n)
  })

  const pct = (t: number) => ((t - T_MIN) / (T_MAX - T_MIN)) * 100
  const press = (dir: number) => ({
    onPointerDown: (e: PointerEvent<HTMLButtonElement>) => {
      e.currentTarget.setPointerCapture(e.pointerId)
      setHold(dir)
      sfx('pour')
    },
    onPointerUp: () => setHold(0),
    onPointerCancel: () => setHold(0),
    onLostPointerCapture: () => setHold(0),
    onKeyDown: (e: KeyboardEvent) => (e.key === ' ' || e.key === 'Enter') && setHold(dir),
    onKeyUp: () => setHold(0),
    onBlur: () => setHold(0),
    onContextMenu: (e: MouseEvent) => e.preventDefault(),
  })
  return (
    <>
      <Guest who={g.who} regular={g.regular} left={g.left / BATH_PATIENCE} line={<>「我想泡<b>{g.wish.text}</b>水～」</>} />
      <svg className="mini-stage" viewBox="0 0 320 130" role="img" aria-label={inZone ? '客人泡得很舒服' : '水溫還不對'}>
        <rect width={320} height={130} fill="#f6ecdc" />
        <path d="M20 80 L85 20 L150 80 Z" fill="#a9c8dc" />
        <path d="M67 37 L85 20 L103 37 L94 43 L85 37 L76 43 Z" fill="#fff" />
        <g transform="translate(110 6)">
          <CatFace face={inZone ? 'smile' : temp > g.wish.mid ? 'wow' : 'sleepy'} fur={g.fur} />
          <rect x={34} y={14} width={32} height={10} rx={4} fill="#fff" stroke="#8fc4f0" strokeWidth={2} />
        </g>
        <rect x={20} y={84} width={280} height={60} rx={12} fill="#c99a74" />
        <rect x={30} y={80} width={260} height={24} rx={10} fill={temp > 42 ? '#f2b8a0' : temp < 38.5 ? '#a5d3ea' : '#a8e0cc'} />
        {temp > 39 && [50, 240, 275].map((sx, i) => <path key={sx} className="mini-steam" style={{ animationDelay: `${i * 0.4}s` }} d={`M${sx} 72 q-6 -8 0 -16 q6 -8 0 -16`} fill="none" stroke="#fff" strokeWidth={5} strokeLinecap="round" />)}
        <rect x={110} y={112} width={100} height={9} rx={4.5} fill="#8a6448" />
        <rect x={110} y={112} width={Math.min(1, g.soak / SOAK) * 100} height={9} rx={4.5} fill="#8fd6a0" />
      </svg>
      <div className="meter mini-meter">
        <div className="zone" style={{ left: `${pct(g.wish.mid - half)}%`, width: `${pct(T_MIN + half * 2)}%` }} />
        <div className="needle" style={{ left: `${pct(temp)}%` }} />
      </div>
      <div className="center"><b>{temp.toFixed(1)}°C</b></div>
      <div className="row">
        <button className="btn grow hold cold" {...press(-1)}>🧊 加冷水</button>
        <button className="btn grow hold hot" {...press(1)}>🔥 加熱水</button>
      </div>
    </>
  )
}

// ---------------- 星圖記錄員：記住順序 ----------------
function newSky(round: number, prev?: string) {
  const maxLen = 5 + Math.floor(round / 2)
  const c = pick(CONSTELLATIONS.filter((q) => q.name !== prev && q.stars.length <= maxLen))
  // 幾顆不屬於星座的星星混在裡面，彼此保持距離才好點
  const decoys: [number, number][] = []
  for (let i = 0; i < 200 && decoys.length < Math.min(5, 2 + round); i++) {
    const p: [number, number] = [6 + Math.random() * 88, 6 + Math.random() * 52]
    if ([...c.stars, ...decoys].every((q) => Math.hypot(q[0] - p[0], q[1] - p[1]) >= 13)) decoys.push(p)
  }
  // 一半的機會從另一頭開始亮，避免背答案
  return { c, stars: Math.random() < 0.5 ? c.stars : [...c.stars].reverse(), decoys }
}
function StarGame({ shift }: { shift: Shift }) {
  const round = useRef(0)
  const [sky, setSky] = useState(() => newSky(0))
  const [stage, setStage] = useState<'show' | 'draw' | 'done'>('show')
  const [lit, setLit] = useState(0) // 示範或已經點到第幾顆
  const [wrong, setWrong] = useState<number | null>(null)
  const startAt = useRef(0)
  const stars = sky.stars
  const step = 620 - jobLevel(shift.shifts) * 40

  useEffect(() => {
    if (stage === 'draw') return
    if (stage === 'show') {
      const id = setTimeout(() => {
        if (lit < stars.length) {
          starNote(lit)
          setLit(lit + 1)
        } else {
          setLit(0)
          startAt.current = performance.now()
          setStage('draw')
        }
      }, lit === 0 ? 700 : lit < stars.length ? step : 900)
      return () => clearTimeout(id)
    }
    const id = setTimeout(() => {
      round.current += 1
      setSky(newSky(round.current, sky.c.name))
      setWrong(null)
      setLit(0)
      setStage('show')
    }, 1300)
    return () => clearTimeout(id)
  }, [stage, lit, stars, step, sky])

  const all = [...stars, ...sky.decoys]
  const tap = (i: number) => {
    if (stage !== 'draw' || i < lit) return
    if (i !== lit) {
      setWrong(i)
      setLit(stars.length)
      setStage('done')
      return shift.miss(`順序不對……這是${sky.c.name}喔`)
    }
    starNote(i)
    setLit(i + 1)
    if (i + 1 === stars.length) {
      const secs = (performance.now() - startAt.current) / 1000
      shift.good(`畫好了${sky.c.name}！`, 1 - Math.max(0, secs - stars.length * 0.6) / 8)
      setStage('done')
    }
  }

  return (
    <>
      <div className="order">
        <div className="order-drink">{stage === 'show' ? <>👀 <b>記住</b>星星亮起的順序</> : stage === 'draw' ? <>✏️ 照順序點星星（{lit}/{stars.length}）</> : <>✨ <b>{sky.c.name}</b></>}</div>
      </div>
      <svg className="mini-stage" viewBox="0 0 100 64" style={{ background: '#2f3a5c' }}>
        <rect width={100} height={64} fill="#2f3a5c" />
        <polyline points={stars.slice(0, lit).map((p) => p.join(',')).join(' ')} fill="none" stroke={wrong !== null ? '#f2a49a' : '#f2c94c'} strokeLinecap="round" strokeLinejoin="round" opacity={0.85} />
        {all.map(([x, y], i) => {
          const on = i < lit && i < stars.length
          return (
            <g key={i} className={stage === 'draw' ? 'tap' : ''} onPointerDown={() => tap(i)}>
              <circle cx={x} cy={y} r={6.4} fill="transparent" />
              <circle cx={x} cy={y} r={on ? 2.8 : 1.8} fill={wrong === i ? '#ef7a6a' : on ? '#ffe9a0' : '#c9d0ea'} />
            </g>
          )
        })}
      </svg>
    </>
  )
}
