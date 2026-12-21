// 套圈圈：一次三個圈，看準擺動的圈圈丟到柱子上，套中就把那個獎品帶回家
import { useEffect, useRef, useState } from 'react'
import { FURNITURE, type FurnitureId } from '../data/furniture'
import { ITEMS } from '../data/items'
import { useGame } from '../store/game'
import { sfx } from '../systems/audio'
import { emote } from '../systems/playerAction'
import { Sheet } from './Modals'

export const RING_PRICE = 15
/** 五根柱子：位置（0~1）、套中範圍、獎品。中間的招財貓最難套 */
const PEGS: { at: number; w: number; prize: { item: string } | { furniture: FurnitureId } }[] = [
  { at: 0.1, w: 0.05, prize: { item: 'lollipop' } },
  { at: 0.3, w: 0.04, prize: { furniture: 'yarn' } },
  { at: 0.5, w: 0.022, prize: { furniture: 'luckycat' } },
  { at: 0.7, w: 0.04, prize: { furniture: 'fishpillow' } },
  { at: 0.9, w: 0.05, prize: { item: 'cottonCandy' } },
]
const icon = (p: (typeof PEGS)[number]['prize']) => ('item' in p ? ITEMS[p.item].icon : FURNITURE[p.furniture].icon)
const name = (p: (typeof PEGS)[number]['prize']) => ('item' in p ? ITEMS[p.item].name : FURNITURE[p.furniture].name)

export function RingToss() {
  const money = useGame((s) => s.money)
  const [rings, setRings] = useState(0) // 手上還有幾個圈
  const [landed, setLanded] = useState<{ x: number; hit: number }[]>([]) // 丟出去的圈落在哪、套中哪根（-1 沒中）
  const [msg, setMsg] = useState('一次 3 個圈。圈圈會左右擺，按「丟！」把它丟出去。')
  const marker = useRef(0.5)
  const flying = useRef(false)
  const [, force] = useState(0)

  useEffect(() => {
    if (!rings) return
    let raf = 0
    const t0 = performance.now()
    const loop = (t: number) => {
      if (!flying.current) marker.current = (Math.sin(((t - t0) / 1000) * 1.9 * Math.PI - Math.PI / 2) + 1) / 2
      force((x) => x + 1)
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [rings])

  const buy = () => {
    if (!useGame.getState().spend(RING_PRICE)) return setMsg('魚乾幣不夠……')
    sfx('coin')
    setLanded([])
    setRings(3)
    setMsg('看準柱子再丟！中間的招財貓最難套。')
  }
  const toss = () => {
    if (!rings || flying.current) return
    flying.current = true
    const x = marker.current
    sfx('click')
    window.setTimeout(() => {
      flying.current = false
      const hit = PEGS.findIndex((p) => Math.abs(p.at - x) < p.w)
      const next = [...landed, { x, hit }]
      setLanded(next)
      const left = rings - 1
      setRings(left)
      const g = useGame.getState()
      if (hit >= 0) {
        const p = PEGS[hit].prize
        if ('item' in p) g.addItem(p.item)
        else g.addFurniture(p.furniture)
        sfx('sparkle')
        emote('player', '🎉')
        setMsg(`套中了！得到 ${icon(p)} ${name(p)}${'furniture' in p ? '（送到家裡的收納）' : ''}`)
      } else {
        sfx('fail')
        setMsg(left ? '叮！圈圈彈開了，再試一次。' : '叮！圈圈彈開了……')
      }
      if (!left && next.every((l) => l.hit < 0)) {
        // 三個都沒中：老闆送一支棒棒糖安慰
        g.addItem('lollipop')
        setMsg('三個都沒套中，老闆送你一支 🍭 棒棒糖當參加獎！')
      }
    }, 450)
  }

  return (
    <Sheet title="🎯 套圈圈">
      <p className="muted">一次 🐟{RING_PRICE}（3 個圈）・持有 🐟 {money.toLocaleString()}</p>
      <div className="ringtoss">
        <div className="ringtoss-lane">
          {PEGS.map((p, i) => (
            <div key={i} className={`ringtoss-peg ${landed.some((l) => l.hit === i) ? 'won' : ''}`} style={{ left: `${p.at * 100}%` }}>
              <span className="ringtoss-prize">{icon(p.prize)}</span>
              <span className="ringtoss-stick" />
            </div>
          ))}
          {landed.map((l, i) => (
            <span key={i} className={`ringtoss-ring landed ${l.hit >= 0 ? 'hit' : 'miss'}`} style={{ left: `${(l.hit >= 0 ? PEGS[l.hit].at : l.x) * 100}%` }} />
          ))}
        </div>
        {rings > 0 && <span className={`ringtoss-ring aim ${flying.current ? 'fly' : ''}`} style={{ left: `${marker.current * 100}%` }} />}
      </div>
      <p className="center">{msg}</p>
      {rings > 0 ? (
        <button className="btn primary big" onClick={toss}>丟！（剩 {rings} 個圈）</button>
      ) : (
        <button className="btn primary big" disabled={money < RING_PRICE} onClick={buy}>{landed.length ? '再玩一次' : '買 3 個圈'}（🐟{RING_PRICE}）</button>
      )}
    </Sheet>
  )
}
