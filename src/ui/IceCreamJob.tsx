import { useEffect, useRef, useState } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { CatModel } from '../cat/CatModel'
import { NPCS, type NpcDef } from '../data/npcs'
import type { IceCreamJobDef } from '../data/jobs'
import { useGame } from '../store/game'
import { useUi } from '../store/ui'
import { sfx } from '../systems/audio'
import {
  addScoop, addTopping, deliver, FLAVORS, MAX_SCOOPS, newShift, sameCone, shiftDone, takeCone, undo,
  type Cone, type Customer, type Flavor, type IceState, type Topping,
} from '../systems/iceCream'
import { JobLevelNote } from './AssemblyJob'

// 整個畫面照示意圖重製：座標就是示意圖的像素（1672 × 941），圖片在 public/icecream
const W = 1672
const H = 941
const SLOT_X = [642, 1146]
const COUNTER_Y = 333 // 出餐檯的後緣，客人在它後面
const TIP = { x: 833, y: 588 } // 甜筒插在底座上的位置
const SEND_MS = 850 // 做好後停一下讓人看清楚，再飛到客人那邊（和 .ic-send 一致）
const STEP = 78 // 疊球的高度
const NAMES: Record<Flavor, string> = { straw: '草莓', vanilla: '香草', mint: '薄荷', choco: '巧克力', blue: '藍莓', milk: '牛奶' }
const pic = (n: string) => `${import.meta.env.BASE_URL}icecream/${n}.webp`

/** 來店裡的客人只會是小鎮居民（不含店長薄荷和旅行商人） */
const RESIDENTS = Object.values(NPCS).filter((n) => n.id !== 'hakka' && !n.visitDays)
const resident = (who: number) => RESIDENTS[who % RESIDENTS.length]

/** 開店時排隊的兩位跟示意圖一樣：三花和灰貓，都是小鎮居民 */
function openShift(): IceState {
  const s = newShift(Math.random, undefined, RESIDENTS.length)
  const who = [
    RESIDENTS.findIndex((n) => n.look.pattern === 'calico' && !n.wear?.hat),
    RESIDENTS.findIndex((n) => n.look.breed === 'mix' && n.look.color1 === '#9aa0a8' && !n.wear),
  ]
  if (who.includes(-1)) return s
  return { ...s, met: who, queue: s.queue.map((c, i) => ({ ...c, who: who[i] })) }
}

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
    <div className="ic-stage" style={{ clipPath: `inset(0 0 ${((1 - COUNTER_Y / H) * 100).toFixed(2)}% 0)` }}>
      <Canvas orthographic resize={{ offsetSize: true }} camera={{ position: [0, 0, 1500], zoom: 1, near: 1, far: 4000 }} dpr={[1, 2]}>
        <ambientLight intensity={1.75} color="#fff0dc" />
        <directionalLight position={[300, 600, 800]} intensity={1.7} color="#fff6ea" />
        <directionalLight position={[-400, 200, -300]} intensity={0.5} />
        {list.map(({ c, slot, leaving: l }) => (
          <Customer3D key={c.id} npc={resident(c.who)} slot={slot} leaving={l} hold={!!leaving && !l} moodId={!l && mood?.slot === slot ? mood.id : null} onLeft={onLeft} />
        ))}
      </Canvas>
    </div>
  )
}

/** 示意圖上的一張小圖，x、y 是左上角 */
const Img = ({ n, x, y, w, h, className }: { n: string; x: number; y: number; w: number; h: number; className?: string }) => (
  <image href={pic(n)} x={x} y={y} width={w} height={h} className={className} />
)

/** 巧克力豆撒在最上面那球：相對球頂的位置、大小、角度 */
const CHIPS = [[-44, 34, 0.7, -24], [-15, 14, 0.75, 8], [20, 10, 0.72, 22], [46, 36, 0.7, 34], [-26, 52, 0.72, -10], [6, 42, 0.8, -6], [30, 62, 0.68, 14]]

/** 手上的甜筒。held：拿起來的時候，露出原本被座子的環遮住的那一段 */
function BigCone({ cone, held }: { cone: Cone; held?: boolean }) {
  const n = cone.scoops.length
  const top = 302 - (n - 1) * STEP
  return (
    <>
      <Img n={n ? (held ? 'cone-held' : 'cone') : 'cone-bare'} x={752} y={405} w={164} h={189} />
      {cone.scoops.map((f, i) => <Img key={i} n={`scoop-${f}`} x={740} y={298 - i * STEP} w={188} h={140} className="ic-drop" />)}
      {cone.topping === 'cherry' && <Img n="cherry" x={808} y={top - 80} w={81.4} h={125.4} className="ic-drop" />}
      {cone.topping === 'chips' && (
        <g className="ic-drop">
          {CHIPS.map(([x, y, s, r], i) => (
            <g key={i} transform={`translate(${833 + x} ${top + y}) rotate(${r}) scale(${s})`}><Img n="chip" x={-24} y={-26} w={48} h={51} /></g>
          ))}
        </g>
      )}
    </>
  )
}

/** 泡泡裡的小訂單 */
function MiniCone({ cone }: { cone: Cone }) {
  const n = cone.scoops.length
  const top = 91 - (n - 1) * 41.5
  return (
    <g transform={n > 2 ? 'translate(888 222) scale(0.8) translate(-888 -222)' : undefined}>
      <Img n="mini-cone" x={847} y={147} w={80} h={81} />
      {cone.scoops.map((f, i) => <Img key={i} n={`mini-${f}`} x={835.6} y={86.5 - i * 41.5} w={105.6} h={80.2} />)}
      {cone.topping === 'cherry' && <Img n="mini-cherry" x={875} y={top - 43} w={47.4} h={69.8} />}
      {cone.topping === 'chips' && CHIPS.map(([x, y, s, r], i) => (
        <g key={i} transform={`translate(${888 + x * 0.53} ${top + y * 0.53}) rotate(${r}) scale(${s})`}><Img n="mini-chip" x={-15} y={-15.8} w={30} h={31.5} /></g>
      ))}
    </g>
  )
}

/** 疊越高，整支就縮小一點，才不會擋到客人的泡泡 */
const FIT = [1, 1, 0.88, 0.76]
const fit = (n: number) => ({ transform: `translate(${TIP.x}px, ${TIP.y}px) scale(${FIT[n] ?? 0.76}) translate(${-TIP.x}px, ${-TIP.y}px)` })

/** 冰盤六格：可以點的範圍 */
const TUBS = FLAVORS.map((f, i) => {
  const c = i % 3
  return i < 3 ? { f, x: [408, 703, 996][c], y: 660, w: [270, 269, 271][c], h: 104 } : { f, x: [380, 696, 1006][c], y: 776, w: [287, 281, 285][c], h: 116 }
})
const BOX: Record<Topping, { x: number; y: number; w: number; h: number; name: string }> = {
  cherry: { x: 102, y: 578, w: 222, h: 168, name: '櫻桃' },
  chips: { x: 78, y: 748, w: 230, h: 158, name: '巧克力豆' },
}

/** 背景圖上一個可以點的東西；on 時亮一圈提示 */
function Spot({ x, y, w, h, name, on, onTap }: { x: number; y: number; w: number; h: number; name: string; on: boolean; onTap: () => void }) {
  return (
    <g className={`ic-spot ${on ? 'on' : ''}`} role="button" aria-label={name} onClick={onTap}>
      <rect className="ic-hit" x={x - 8} y={y - 6} width={w + 16} height={h + 12} />
      <rect className="ic-ring" x={x} y={y} width={w} height={h} rx={34} />
    </g>
  )
}

export function IceCreamJob({ job }: { job: IceCreamJobDef }) {
  const shifts = useGame((s) => s.jobs[job.id]?.shifts ?? 0)
  const [phase, setPhase] = useState<'intro' | 'play' | 'result'>('intro')
  const [st, setSt] = useState<IceState>(openShift)
  const [hint, setHint] = useState<{ text: string; id: number } | null>(null)
  const [mood, setMood] = useState<{ slot: number; kind: 'no'; id: number } | null>(null)
  const [leaving, setLeaving] = useState<{ cust: Customer; id: number } | null>(null)
  const [coins, setCoins] = useState<{ id: number; pay: number }[]>([])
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

  const cone = st.cone
  const n = cone?.scoops.length ?? 0
  const first = st.queue[0]
  // 做得跟泡泡裡一樣，就自動送給第一位客人（前一位還沒走完時先等一下）
  const sending = phase === 'play' && !leaving && !!cone && !!first && sameCone(cone, first.order)
  useEffect(() => {
    if (!sending) return
    const t = setTimeout(() => {
      const s = stRef.current
      const r = deliver(s, 0)
      if (r.result !== 'ok') return
      setLeaving({ cust: s.queue[0], id: Math.random() })
      setCoins((c) => [...c, { id: Math.random(), pay: r.pay }])
      setSt(r.state)
      setHint(null)
      setMood(null)
      sfx('coin')
      if (shiftDone(r.state)) setTimeout(finish, 1300)
    }, SEND_MS)
    return () => clearTimeout(t)
  }, [sending])
  // 該放的都放了卻不一樣：客人搖搖頭，提醒怎麼改
  const wrong = phase === 'play' && !leaving && !!cone && !!first && !sending
    && (cone.scoops.length > first.order.scoops.length || (cone.scoops.length === first.order.scoops.length && (!!cone.topping || !first.order.topping || cone.scoops.some((f, i) => f !== first.order.scoops[i]))))
  useEffect(() => {
    if (!wrong) return
    shake(0)
    say('不太一樣喔，點一下甜筒拿掉最上面的')
    sfx('fail')
  }, [wrong])
  // 第一位客人：用亮框帶著做一次
  const teach = st.served === 0 && phase === 'play' && first ? first.order : null
  const next = !teach || cone?.scoops.some((f, i) => f !== teach.scoops[i]) || (cone?.topping && cone.topping !== teach.topping) ? null
    : !cone ? 'cone'
      : n < teach.scoops.length && n < MAX_SCOOPS ? teach.scoops[n]
        : teach.topping && !cone.topping ? teach.topping : null
  const text = hint?.text
  const tap = (f: () => void) => () => phase === 'play' && !sending && f()

  return (
    <div className="backdrop">
      <div className="ic-wrap">
        <img className="ic-scene" src={pic('bg')} alt="" draggable={false} />

        <CustomerStage queue={st.queue} leaving={leaving} mood={mood} onLeft={() => setLeaving(null)} />

        <svg
          className="ic-scene"
          viewBox={`0 0 ${W} ${H}`}
        >
          {first && !leaving && (
            <g key={first.id} className="ic-bubble">
              <Img n="bubble" x={712} y={0} w={356} h={266} />
              <MiniCone cone={first.order} />
            </g>
          )}

          <text x={147} y={73} textAnchor="middle" className="ic-num">{st.earned}</text>
          {coins.map((c) => (
            <g key={c.id} className="ic-coin" onAnimationEnd={() => setCoins((cs) => cs.filter((x) => x.id !== c.id))}>
              <Img n="coin" x={-36} y={-36} w={72} h={72} />
              <text x={42} y={14} className="ic-plus">+{c.pay}</text>
            </g>
          ))}

          {/* 可以點的東西都已經在背景圖上，這裡只放感應範圍 */}
          {(['cherry', 'chips'] as Topping[]).map((t) => (
            <Spot key={t} {...BOX[t]} on={next === t} onTap={tap(() => apply(addTopping(st, t), 'pour'))} />
          ))}
          <Spot x={1338} y={552} w={262} h={350} name="甜筒盒" on={next === 'cone'} onTap={tap(() => apply(takeCone(st), 'ding'))} />
          {TUBS.map(({ f, ...r }) => (
            <Spot key={f} {...r} name={NAMES[f]} on={next === f} onTap={tap(() => apply(addScoop(st, f), 'pour'))} />
          ))}

          {/* 甜筒座的環：沒有甜筒時平放在底座上 */}
          {(!cone || sending) && (
            <g transform="translate(0 46)">
              <ellipse cx={833} cy={521} rx={49} ry={9.5} fill="none" stroke="#a3d3a2" strokeWidth={10} />
              <Img n="ring" x={774} y={508} w={118} h={46} />
            </g>
          )}
          {cone && (
            <g className={sending ? 'ic-send' : undefined}>
              <g className="ic-cone" style={fit(n)} role="button" aria-label="拿掉最上面那一個" onClick={tap(() => (setSt(undo(st)), setHint(null), sfx('pour')))}>
                <BigCone cone={cone} held={sending} />
                {!sending && <Img n="ring" x={774} y={508} w={118} h={46} />}
              </g>
            </g>
          )}

          {text && (
            <g key={text + (hint?.id ?? '')} className="ic-hint">
              <rect x={1290 - text.length * 14 - 30} y={478} width={text.length * 28 + 60} height={58} rx={29} />
              <text x={1290} y={517} textAnchor="middle">{text}</text>
            </g>
          )}
        </svg>

        <button className="ic-close" aria-label={phase === 'play' ? '下班' : '關閉'} title={phase === 'play' ? '下班' : '關閉'} onClick={() => (phase === 'play' ? finish() : useUi.getState().setModal(null))}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6 18 18M18 6 6 18" stroke="currentColor" strokeWidth="4.5" strokeLinecap="round" /></svg>
        </button>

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
