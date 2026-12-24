import { useEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { CatModel } from '../cat/CatModel'
import ART from '../data/counterArt.json'
import { COUNTER, type Box } from '../data/counterJobs'
import type { CounterJobDef } from '../data/jobs'
import type { NpcDef } from '../data/npcs'
import { useGame } from '../store/game'
import { sfx } from '../systems/audio'
import { addFinish, addItem, deliver, isWrong, layers, newShift, nextTap, sameDish, takeBase, undo, type CounterState, type Dish } from '../systems/counterJob'
import { H, JobFrame, residents, Spot, useAutoSend, useShift, W } from './JobStage'

// 九家店共用的櫃檯打工，版面和冰淇淋打工相同；每家店一張背景、一張零件圖集（public/jobs）
type Cell = number[] // 圖集裡的 x, y, 寬, 高，和畫面上的 x, y
interface Art { w: number; h: number; held: Record<string, Cell>; order: Record<string, Cell>; window?: { held: number[]; order: number[] } }
const ARTS = ART as unknown as Record<string, Art>
const Q = 1.5 // 圖集比畫面細多少（和 dev/clay/jobArt 一致）
const pic = (n: string) => `${import.meta.env.BASE_URL}${n}.webp`

/** 六格材料可以點的範圍 */
const WELLS: Box[] = [0, 1, 2, 3, 4, 5].map((i) => ({ x: 368 + (i % 3) * 320, y: i < 3 ? 652 : 766, w: 296, h: i < 3 ? 104 : 104 }))

/** 圖集裡的一張小圖 */
function Part({ art, set, n, src, drop }: { art: Art; set: 'held' | 'order'; n: string; src: string; drop?: boolean }) {
  const c = art[set][n]
  if (!c) return null
  const [x, y, w, h, px, py] = c
  return (
    <g className={drop ? 'ic-drop' : undefined}>
      <svg x={px} y={py} width={w / Q} height={h / Q} viewBox={`${x} ${y} ${w} ${h}`}>
        <image href={src} width={art.w} height={art.h} />
      </svg>
    </g>
  )
}

const SLOT: Record<string, 'hat' | 'face' | 'neck'> = { faceHeart: 'face', neckBowtie: 'neck' }
const wearOf = (items: string[]) => Object.fromEntries(items.map((id) => [SLOT[id] ?? 'hat', id]))
const SHOT_W = 440
const SHOT_H = 220
/** 照相館：把小鎮的貓模型拍成小圖，放進拍立得（左邊是訂單、右邊是手上這張）。用 key 重生，剛出生的貓不會眨眼，照片才不會閉眼 */
function CatShot({ npc, order, held, onShot }: { npc: NpcDef; order: string[]; held: string[]; onShot: (url: string) => void }) {
  return (
    <div className="ic-shot" aria-hidden="true">
      <div>
        <Canvas orthographic dpr={2} resize={{ offsetSize: true }} gl={{ preserveDrawingBuffer: true, alpha: true }} camera={{ position: [0, 0, 1500], zoom: 1, near: 1, far: 4000 }}>
          <ambientLight intensity={1.75} color="#fff0dc" />
          <directionalLight position={[300, 600, 800]} intensity={1.7} color="#fff6ea" />
          <directionalLight position={[-400, 200, -300]} intensity={0.5} />
          <group position={[-110, -96, 0]} scale={168}><CatModel key={npc.id + order} look={npc.look} wear={wearOf(order)} /></group>
          <group position={[110, -96, 0]} scale={168}><CatModel key={npc.id + held} look={npc.look} wear={wearOf(held)} /></group>
          <Snap k={npc.id + order + '|' + held} onShot={onShot} />
        </Canvas>
      </div>
    </div>
  )
}
function Snap({ k, onShot }: { k: string; onShot: (url: string) => void }) {
  const gl = useThree((s) => s.gl)
  const scene = useThree((s) => s.scene)
  const camera = useThree((s) => s.camera)
  const wait = useRef(0)
  const last = useRef('')
  // 換了貓或道具，等模型長好再拍一張
  useFrame(() => {
    if (last.current !== k) {
      last.current = k
      wait.current = 3
    }
    if (wait.current > 0 && --wait.current === 0) {
      gl.render(scene, camera)
      onShot(gl.domElement.toDataURL())
    }
  })
  return null
}

function openShift(id: string, cast: NpcDef[]): CounterState {
  const r = COUNTER[id]
  const s = newShift(r, Math.random, undefined, cast.length)
  const who = r.guests.map((g) => cast.findIndex((n) => n.id === g))
  return who.includes(-1) ? s : { ...s, met: who, queue: s.queue.map((c, i) => ({ ...c, who: who[i] })) }
}

export function CounterJob({ job }: { job: CounterJobDef }) {
  const r = COUNTER[job.id]
  const art = ARTS[r.art]
  const src = pic(`jobs/${r.art}`)
  const cast = useMemo(() => residents(job.npc), [job.npc])
  const shifts = useGame((s) => s.jobs[job.id]?.shifts ?? 0)
  const shift = useShift<CounterState>(job.id, () => openShift(job.id, cast))
  const { phase, st, setSt, setHint, leaving, say, shake, apply } = shift
  const [flash, setFlash] = useState(0)
  const [cats, setCats] = useState('')

  const dish = st.dish
  const first = st.queue[0]
  // 做得跟泡泡裡一樣，就自動送給第一位客人（前一位還沒走完時先等一下）
  const sending = phase === 'play' && !leaving && !!dish && !!first && sameDish(r, dish, first.order)
  useAutoSend(shift, sending, (s) => {
    const d = deliver(r, s)
    return d.ok ? d : null
  })
  const wrong = phase === 'play' && !leaving && !!dish && !!first && isWrong(r, dish, first.order)
  const size = dish ? dish.items.length + dish.finish.length : 0
  const lastSize = useRef(0)
  useEffect(() => {
    const grew = size >= lastSize.current
    lastSize.current = size
    if (!wrong) return
    shake()
    say(dish && dish.base !== first.order.base ? `${r.hold}不一樣喔，點一下手上的放回去` : `不太一樣喔，點一下手上的${r.done}拿掉最後一樣`)
    if (grew) sfx('fail') // 正在一樣一樣拿掉時不用再響
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [wrong, dish])

  // 第一位客人用亮框帶著做一次；結帳和快門在泡泡裡看不出來，每次都提醒
  const tapNext = phase === 'play' && first && !leaving && !sending ? nextTap(r, dish, first.order) : null
  const next = st.served === 0 || (r.must && tapNext?.startsWith('f-')) ? tapNext : null
  const tap = (f: () => void) => () => phase === 'play' && !sending && f()
  const shutter = (id: string) => {
    const ok = apply(addFinish(r, st, id), r.art === 'store' ? 'scan' : r.photo ? 'click' : 'place')
    if (ok && r.photo) setFlash((n) => n + 1)
  }
  const stack = (set: 'held' | 'order', d: Dish, o: Dish) => (
    <>
      {layers(r, d, o).map((n, i) => <Part key={n + i} art={art} set={set} n={n} src={src} drop={set === 'held' && n !== 'front'} />)}
      {r.photo && cats && art.window && <CatIn box={art.window[set]} src={cats} right={set === 'held'} />}
    </>
  )

  return (
    <JobFrame
      job={job}
      shift={shift}
      bg={pic(`jobs/${r.art}-bg`)}
      cast={cast}
      extra={r.photo && first && <CatShot npc={cast[first.who % cast.length]} order={first.order.items} held={dish?.items ?? []} onShot={setCats} />}
      notes={(
        <>
          <p className="muted">不用趕時間，做錯了就點一下手上的{r.done}，會拿掉最後放的那一樣</p>
          <p className="muted">每位 🐟{r.pay[r.min - 1]}～{r.pay[r.max - 1] + r.finishPay * r.maxFinish}・今天有 {st.total} 位客人・已上班 {shifts} 次</p>
        </>
      )}
      under={(
        <>
          {/* 先把圖集載好，點下去才不會等 */}
          <image href={src} width={1} height={1} opacity={0} />
          {first && !leaving && (
            <g key={first.id} className="ic-bubble">
              <image href={pic('icecream/bubble')} x={712} y={0} width={356} height={266} />
              {stack('order', first.order, first.order)}
            </g>
          )}

          <rect className="ic-pill" x={22} y={16} width={182} height={78} rx={39} />
          <image href={pic('icecream/coin')} x={28} y={20} width={70} height={70} />
        </>
      )}
    >
      {/* 東西都已經在背景圖上，這裡只放感應範圍 */}
      {r.finishes.map((f) => <Spot key={f.id} {...f.box!} name={f.name} on={next === `f-${f.id}`} onTap={tap(() => shutter(f.id))} />)}
      {r.bases.map((b) => <Spot key={b.id} {...b.box!} name={b.name} on={next === `b-${b.id}`} onTap={tap(() => apply(takeBase(r, st, b.id), 'ding'))} />)}
      {r.items.map((it, i) => <Spot key={it.id} {...WELLS[i]} name={it.name} on={next === `i-${it.id}`} onTap={tap(() => apply(addItem(r, st, it.id), 'pour'))} />)}

      {dish && (
        <g className={sending ? 'ic-send' : undefined}>
          <g className="ic-cone" role="button" aria-label="拿掉最後放的那一樣" onClick={tap(() => (setSt(undo(st)), setHint(null), sfx('pour')))}>
            <rect className="ic-hit" x={716} y={390} width={240} height={236} />
            {stack('held', dish, first?.order ?? dish)}
          </g>
        </g>
      )}
      {flash > 0 && <rect key={`flash${flash}`} className="ic-flash" width={W} height={H} />}
    </JobFrame>
  )
}

/** 拍立得裡的貓：box 是窗的左、上、右、下 */
function CatIn({ box: [x0, y0, x1, y1], src, right }: { box: number[]; src: string; right: boolean }) {
  return (
    <svg x={x0} y={y0} width={x1 - x0} height={y1 - y0} viewBox={`${right ? SHOT_W / 2 : 0} 0 ${SHOT_W / 2} ${SHOT_H}`} preserveAspectRatio="xMidYMax slice">
      <image href={src} width={SHOT_W} height={SHOT_H} />
    </svg>
  )
}
