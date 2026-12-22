import { useRef, useState, type PointerEvent as RPointerEvent } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { CatModel } from '../cat/CatModel'
import { NPCS, type NpcDef } from '../data/npcs'
import type { IceCreamJobDef } from '../data/jobs'
import { useGame } from '../store/game'
import { useUi } from '../store/ui'
import { sfx } from '../systems/audio'
import {
  addScoop, addTopping, deliver, FLAVORS, MAX_SCOOPS, newShift, shiftDone, takeCone, undo,
  type Customer, type IceState, type Topping,
} from '../systems/iceCream'
import { JobLevelNote } from './AssemblyJob'
import { ChipBowl, CherryBowl, ConeArt, ConeRack, IceDefs, SCOOP, StandBack, StandFront, Tub } from './IceCreamArt'

const SLOT_X = [760, 1065]
const BASE_Y = 425
const COUNTER = { x: 92, y: 52 }

/** 來店裡的客人只會是小鎮居民（不含店長哈卡和旅行商人） */
const RESIDENTS = Object.values(NPCS).filter((n) => n.id !== 'hakka' && !n.visitDays)
const resident = (who: number) => RESIDENTS[who % RESIDENTS.length]

const CAT_H = 290 // 第一位客人在畫面上大約多高（viewBox 單位）
const FEET_Y = 414 // 腳踩在出餐檯前的地上，剛好在檯面後面
const YAW = -0.4 // 面向店員、微微側身，看得到四隻腳

/** 一位客人：直接用小鎮裡的 3D 貓模型，造型完全不改 */
function Customer3D({ npc, slot, leaving, moodId, onLeft }: { npc: NpcDef; slot: number; leaving: boolean; moodId: number | null; onLeft: () => void }) {
  const outer = useRef<THREE.Group>(null)
  const inner = useRef<THREE.Group>(null)
  const size = useThree((s) => s.size)
  const k = size.width / 1600
  const fit = useRef(0)
  const foot = useRef(0)
  const mid = useRef(0)
  const x = useRef<number | null>(null)
  const t = useRef(0)
  const shakeAt = useRef(-9)
  const lastMood = useRef<number | null>(null)
  const gone = useRef(false)
  useFrame((_, dt) => {
    const o = outer.current
    const n = inner.current
    if (!o || !n) return
    t.current += dt
    if (!fit.current) {
      o.scale.setScalar(1)
      o.position.set(0, 0, 0)
      n.rotation.y = YAW
      o.updateWorldMatrix(true, true)
      const b = new THREE.Box3().setFromObject(n)
      const h = b.max.y - b.min.y
      if (h < 0.01) return
      fit.current = 1 / h
      foot.current = b.min.y / h
      mid.current = (b.min.x + b.max.x) / 2 / h
    }
    if (moodId !== lastMood.current) {
      lastMood.current = moodId
      if (moodId !== null) shakeAt.current = t.current
    }
    const target = leaving ? -900 : SLOT_X[slot]
    if (x.current === null) x.current = leaving ? SLOT_X[0] : SLOT_X[slot] + 520
    x.current += (target - x.current) * Math.min(1, dt * (leaving ? 2.6 : 4))
    if (leaving && x.current < -500 && !gone.current) {
      gone.current = true
      onLeft()
    }
    const s = CAT_H * k * fit.current * (slot === 1 && !leaving ? 0.86 : 1)
    o.scale.setScalar(s)
    const hop = leaving ? Math.abs(Math.sin(t.current * 9)) * 26 : 0
    o.position.set((x.current - 800) * k - mid.current * s, (450 - FEET_Y + hop) * k - foot.current * s, 0)
    const st = t.current - shakeAt.current
    const wob = st < 0.7 ? Math.sin(st * 28) * 0.35 * (1 - st / 0.7) : 0
    n.rotation.y = (leaving ? -1.2 : YAW) + wob
  })
  return (
    <group ref={outer} rotation-x={0.15}>
      <group ref={inner}>
        <CatModel look={npc.look} wear={npc.wear} />
      </group>
    </group>
  )
}

/** 排隊的客人：一個透明的 3D 小舞台，疊在牆和出餐檯之間 */
function CustomerStage({ queue, leaving, mood, onLeft }: {
  queue: Customer[]
  leaving: { cust: Customer; id: number } | null
  mood: { slot: number; id: number } | null
  onLeft: () => void
}) {
  const list = [
    ...(leaving ? [{ c: leaving.cust, slot: 0, leaving: true }] : []),
    ...queue.map((c, i) => ({ c, slot: i, leaving: false })),
  ]
  return (
    <div className="ic-stage">
      <Canvas orthographic resize={{ offsetSize: true }} camera={{ position: [0, 0, 1500], zoom: 1, near: 1, far: 4000 }} dpr={[1, 2]}>
        <ambientLight intensity={1.6} />
        <directionalLight position={[300, 600, 800]} intensity={1.7} />
        <directionalLight position={[-400, 200, -300]} intensity={0.5} />
        {list.map(({ c, slot, leaving: l }) => (
          <Customer3D key={c.id} npc={resident(c.who)} slot={slot} leaving={l} moodId={!l && mood?.slot === slot ? mood.id : null} onLeft={onLeft} />
        ))}
      </Canvas>
    </div>
  )
}

/** 魚乾幣：和小鎮其他地方一樣用 🐟 */
function FishCoin({ r = 22 }: { r?: number }) {
  return (
    <text y={r * 0.62} textAnchor="middle" fontSize={r * 1.8}>
      🐟
    </text>
  )
}

const TUB_POS = FLAVORS.map((f, i) => ({ f, x: 620 + (i % 3) * 180, y: 784 + Math.floor(i / 3) * 78 }))

export function IceCreamJob({ job }: { job: IceCreamJobDef }) {
  const shifts = useGame((s) => s.jobs[job.id]?.shifts ?? 0)
  const [phase, setPhase] = useState<'intro' | 'play' | 'result'>('intro')
  const [st, setSt] = useState<IceState>(() => newShift(Math.random, undefined, RESIDENTS.length))
  const [hint, setHint] = useState<{ text: string; id: number } | null>(null)
  const [mood, setMood] = useState<{ slot: number; kind: 'no'; id: number } | null>(null)
  const [leaving, setLeaving] = useState<{ cust: Customer; id: number } | null>(null)
  const [coins, setCoins] = useState<{ id: number; pay: number }[]>([])
  const [drag, setDrag] = useState<{ x: number; y: number; moved: boolean } | null>(null)
  const svg = useRef<SVGSVGElement>(null)
  const paid = useRef(false)
  const stRef = useRef(st)
  stRef.current = st

  const say = (text: string) => setHint({ text, id: Math.random() })
  const shake = (slot: number) => {
    const id = Math.random()
    setMood({ slot, kind: 'no', id })
    setTimeout(() => setMood((m) => (m?.id === id ? null : m)), 900)
  }
  const apply = (r: { state: IceState; ok: boolean; hint?: string }, sound: Parameters<typeof sfx>[0]) => {
    if (!r.ok) {
      if (r.hint) say(r.hint)
      sfx('fail')
      return
    }
    setSt(r.state)
    setHint(null)
    sfx(sound)
  }

  const finish = () => {
    if (paid.current) return
    paid.current = true
    setPhase('result')
    useGame.getState().finishJob(job.id, stRef.current.earned)
    useGame.getState().bump(`served:${job.id}`, stRef.current.served)
    sfx('coin')
  }

  const hand = (slot: number) => {
    const s = stRef.current
    const first = s.queue[0]
    const r = deliver(s, slot)
    if (r.result === 'ok') {
      setLeaving({ cust: first, id: Math.random() })
      setCoins((c) => [...c, { id: Math.random(), pay: r.pay }])
      setSt(r.state)
      setHint(null)
      setMood(null)
      sfx('coin')
      if (shiftDone(r.state)) setTimeout(finish, 1300)
    } else if (r.result === 'wrong') {
      shake(0)
      say('不是這個喔，再看看泡泡裡的樣子')
      sfx('fail')
    } else if (r.result === 'notFirst') {
      shake(1)
      say('先給排第一的客人')
      sfx('fail')
    } else if (r.result === 'empty') say('先挖冰淇淋')
  }

  const toSvg = (e: RPointerEvent) => {
    const m = svg.current?.getScreenCTM()
    if (!m) return { x: 0, y: 0 }
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse())
    return { x: p.x, y: p.y }
  }
  const onConeDown = (e: RPointerEvent) => {
    if (!st.cone || phase !== 'play') return
    e.stopPropagation()
    try {
      svg.current?.setPointerCapture(e.pointerId)
    } catch {
      // 有些裝置拿不到指標，拖曳照樣可以用
    }
    const p = toSvg(e)
    setDrag({ x: p.x, y: p.y, moved: false })
  }
  const onMove = (e: RPointerEvent) => {
    if (!drag) return
    const p = toSvg(e)
    setDrag({ x: p.x, y: p.y, moved: drag.moved || Math.hypot(p.x - 800, p.y - 640) > 30 })
  }
  const onUp = (e: RPointerEvent) => {
    if (!drag) return
    const p = toSvg(e)
    setDrag(null)
    const slot = SLOT_X.findIndex((x) => Math.abs(p.x - x) < 135 && p.y > 110 && p.y < 470)
    if (slot >= 0 && st.queue[slot]) hand(slot)
    else if (!drag.moved && st.cone && st.cone.scoops.length) say('把甜筒拖到客人身上')
  }

  const cone = st.cone
  const canScoop = !!cone && !cone.topping && cone.scoops.length < MAX_SCOOPS
  const canTop = !!cone && cone.scoops.length > 0 && !cone.topping
  const canGive = !!cone && cone.scoops.length > 0
  const first = st.queue[0]
  const guide =
    st.served === 0 && phase === 'play'
      ? !cone
        ? '點右邊的甜筒架，拿一支甜筒'
        : cone.scoops.length < 2
          ? '照泡泡裡的順序，從下往上點冰淇淋桶'
          : !cone.topping
            ? '最後點左邊的櫻桃'
            : '把甜筒拖到第一位客人身上'
      : null

  return (
    <div className="backdrop">
      <div className="ic-wrap">
        <svg className="ic-scene ic-back" viewBox="0 0 1600 900" aria-hidden>
          <defs>
            <radialGradient id="icHalo">
              <stop offset="0.45" stopColor="#fff6c8" stopOpacity={0.95} />
              <stop offset="1" stopColor="#fff6c8" stopOpacity={0} />
            </radialGradient>
            <linearGradient id="icSky" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#8fcdf2" />
              <stop offset="1" stopColor="#cfeefc" />
            </linearGradient>
            <linearGradient id="icWall" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#fff4e6" />
              <stop offset="1" stopColor="#fbe6d2" />
            </linearGradient>
          </defs>

          {/* 牆、窗、店徽、盆栽 */}
          <rect width={1600} height={430} fill="url(#icWall)" />
          <rect y={330} width={1600} height={100} fill="#d9f1e6" />
          <path d="M0 330 h1600" stroke="#bfe5d3" strokeWidth={6} />
          <g>
            <path d="M90 360 V 170 A 125 125 0 0 1 340 170 V 360 Z" fill="#7fb3dd" />
            <path d="M108 350 V 172 A 107 107 0 0 1 322 172 V 350 Z" fill="url(#icSky)" />
            <ellipse cx={170} cy={200} rx={40} ry={16} fill="#fff" opacity={0.9} />
            <ellipse cx={262} cy={262} rx={34} ry={13} fill="#fff" opacity={0.85} />
            <path d="M215 66 V 350 M108 220 H 322" stroke="#7fb3dd" strokeWidth={12} />
            <rect x={78} y={350} width={274} height={22} rx={11} fill="#a9cfe9" />
          </g>
          <g transform="translate(1290 150)">
            <circle r={72} fill="#bfe9d6" stroke="#93d2b6" strokeWidth={8} />
            <g transform="translate(0 52) scale(0.42)">
              <ConeArt cone={{ scoops: ['straw'], topping: 'cherry' }} />
            </g>
          </g>
          <g transform="translate(1480 425)">
            <path d="M-44 0 L -54 -86 H 54 L 44 0 Z" fill="#f2a98e" />
            <rect x={-60} y={-100} width={120} height={22} rx={11} fill="#f6bba4" />
            {[-60, -25, 10, 45].map((a, i) => (
              <ellipse key={i} cx={Math.sin((a * Math.PI) / 180) * 70} cy={-150 - Math.cos((a * Math.PI) / 180) * 50} rx={26} ry={58} fill={i % 2 ? '#8fd0a0' : '#76c08c'} transform={`rotate(${a} ${Math.sin((a * Math.PI) / 180) * 70} ${-150 - Math.cos((a * Math.PI) / 180) * 50})`} />
            ))}
          </g>

          {/* 可以交貨的客人身後有柔光 */}
          {first && canGive && <ellipse className="ic-halo" cx={SLOT_X[0]} cy={BASE_Y - 120} rx={190} ry={170} fill="url(#icHalo)" />}
        </svg>

        {/* 排隊的客人：小鎮居民本來的 3D 模樣，四腳站在出餐檯前 */}
        <CustomerStage queue={st.queue} leaving={leaving} mood={mood} onLeft={() => setLeaving(null)} />

        <svg
          ref={svg}
          className="ic-scene ic-front"
          viewBox="0 0 1600 900"
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerCancel={() => setDrag(null)}
        >
          <defs>
            <linearGradient id="icBench" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#f7e3c8" />
              <stop offset="1" stopColor="#efd2ad" />
            </linearGradient>
          </defs>
          <IceDefs />
          {first && !leaving && (
            <g key={first.id} className="ic-bubble">
              <path d="M420 40 H 600 Q 625 40 625 65 V 200 L 668 236 L 625 236 V 306 Q 625 330 600 330 H 420 Q 395 330 395 306 V 65 Q 395 40 420 40 Z" fill="#f1faf5" stroke="#cfe9dc" strokeWidth={5} strokeLinejoin="round" />
              <g transform="translate(510 312) scale(0.55)">
                <ConeArt cone={first.order} />
              </g>
            </g>
          )}

          {/* 出餐檯 */}
          <rect y={405} width={1600} height={50} fill="#bfe6d2" />
          <rect y={405} width={1600} height={12} fill="#d8f2e5" />
          <rect y={455} width={1600} height={445} fill="url(#icBench)" />
          {st.queue.map((c, i) => (
            <g key={c.id} className="ic-slot ic-name" style={{ transform: `translate(${SLOT_X[i]}px, 430px) scale(${i ? 0.86 : 1})` }}>
              <rect x={-74} y={-22} width={148} height={42} rx={21} fill="#fff" opacity={0.94} stroke="#cfe9dc" strokeWidth={3} />
              <text y={10} textAnchor="middle">{resident(c.who).name}</text>
            </g>
          ))}

          {/* 收入 */}
          <g transform={`translate(${COUNTER.x} ${COUNTER.y})`}>
            <rect x={-46} y={-30} width={200} height={60} rx={30} fill="#fff" opacity={0.92} stroke="#f0dcc4" strokeWidth={4} />
            <FishCoin />
            <text x={34} y={12} className="ic-num">{st.earned}</text>
          </g>
          {coins.map((c) => (
            <g key={c.id} className="ic-coin" onAnimationEnd={() => setCoins((cs) => cs.filter((x) => x.id !== c.id))}>
              <FishCoin r={26} />
              <text x={34} y={10} className="ic-plus">+{c.pay}</text>
            </g>
          ))}

          {/* 配料 */}
          {(['cherry', 'chips'] as Topping[]).map((t, i) => (
            <g
              key={t}
              transform={`translate(${210 + i * 190} 800)`}
              className={`ic-btn ${canTop ? 'ic-glow' : ''}`}
              role="button"
              aria-label={t === 'cherry' ? '櫻桃' : '巧克力碎片'}
              onClick={() => phase === 'play' && apply(addTopping(st, t), 'pour')}
            >
              {t === 'cherry' ? <CherryBowl /> : <ChipBowl />}
            </g>
          ))}

          {/* 甜筒架 */}
          <g
            transform="translate(1310 770)"
            className={`ic-btn ${!cone ? 'ic-glow' : ''}`}
            role="button"
            aria-label="甜筒架"
            onClick={() => phase === 'play' && apply(takeCone(st), 'ding')}
          >
            <ConeRack />
          </g>

          {/* 冰淇淋桶 */}
          {TUB_POS.map(({ f, x, y }) => (
            <g
              key={f}
              transform={`translate(${x} ${y})`}
              className={`ic-btn ${canScoop ? 'ic-glow' : ''}`}
              role="button"
              aria-label={SCOOP[f].name}
              onClick={() => phase === 'play' && apply(addScoop(st, f), 'pour')}
            >
              <g transform="scale(0.9)">
                <Tub f={f} />
              </g>
            </g>
          ))}

          {/* 甜筒座和手上的甜筒 */}
          <g transform="translate(800 612)">
            <StandBack />
          </g>
          {cone && !drag && (
            <g transform="translate(800 662) scale(0.95)" className={`ic-btn ${canGive ? 'ic-glow' : ''}`} onPointerDown={onConeDown}>
              <ConeArt cone={cone} />
            </g>
          )}
          <g transform="translate(800 612)">
            <StandFront />
          </g>
          {cone && drag && (
            <g transform={`translate(${drag.x} ${drag.y + 90}) scale(0.95)`} className="ic-drag">
              <ConeArt cone={cone} />
            </g>
          )}

          {/* 撤銷 */}
          <g
            transform="translate(990 640)"
            className={`ic-btn ${cone ? '' : 'ic-off'}`}
            role="button"
            aria-label="撤銷"
            onClick={() => phase === 'play' && cone && (setSt(undo(st)), sfx('pour'))}
          >
            <circle r={36} fill="#fff" stroke="#e6d3bf" strokeWidth={4} />
            <path d="M-14 -10 H 6 A 14 14 0 0 1 6 18 H -8" stroke="#8a6a55" strokeWidth={6} fill="none" strokeLinecap="round" />
            <path d="M-6 -22 L -20 -10 L -6 2" stroke="#8a6a55" strokeWidth={6} fill="none" strokeLinecap="round" strokeLinejoin="round" />
          </g>

          {(hint || guide) && (
            <g key={hint?.id ?? guide ?? ''} className="ic-hint" transform="translate(1200 520)">
              <rect x={-270} y={-28} width={540} height={56} rx={28} fill={hint ? '#fff1ee' : '#ffffff'} stroke={hint ? '#f1b9ad' : '#e7d7c6'} strokeWidth={3} />
              <text y={11} textAnchor="middle" className="ic-hint-t">{hint?.text ?? guide}</text>
            </g>
          )}
        </svg>

        <div className="ic-top">
          <span className="ic-left">{st.served}/{st.total}</span>
          <button className="btn small" onClick={() => (phase === 'play' ? finish() : useUi.getState().setModal(null))}>
            {phase === 'play' ? '下班' : '✕'}
          </button>
        </div>

        {phase === 'intro' && (
          <div className="ic-card">
            <h2>{job.title}</h2>
            <p className="prose" dangerouslySetInnerHTML={{ __html: job.intro }} />
            <p className="muted">單球 🐟8・雙球 🐟12・三球 🐟16・加配料 +2・今天有 {st.total} 位客人・已上班 {shifts} 次</p>
            <button className="btn primary big" onClick={() => setPhase('play')}>開始上班！</button>
          </div>
        )}
        {phase === 'result' && (
          <div className="ic-card">
            <div className="result-big">🐟 {st.earned}</div>
            <JobLevelNote jobId={job.id} />
            <p>招呼了 {st.served} 位客人</p>
            <p className="prose">「{st.served >= 8 ? job.praise[0] : st.served >= 4 ? job.praise[1] : job.praise[2]}」</p>
            <button className="btn primary big" onClick={() => useUi.getState().setModal(null)}>下班</button>
          </div>
        )}
      </div>
    </div>
  )
}
