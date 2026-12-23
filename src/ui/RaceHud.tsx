import { useEffect, useMemo, useRef } from 'react'
import { NPCS } from '../data/npcs'
import { FURNITURE } from '../data/furniture'
import { ITEMS } from '../data/items'
import { levelOf } from '../data/raceLevels'
import { bestOf } from '../data/tracks'
import { useGame } from '../store/game'
import { useUi } from '../store/ui'
import { RACE_LAPS } from '../systems/raceField'
import { trackOf } from '../systems/raceTrack'
import { KART_COLORS, lapTime, leaveRace, race, startRace, useRace, type RaceResult } from '../systems/raceway'
import { useIsTouch } from './Hud'
import { PrizeArt } from './PrizeArt'

const sec = (ms: number) => (ms / 1000).toFixed(2)
/** 總時間：1:23.45 */
const clock = (ms: number) => `${Math.floor(ms / 60000)}:${((ms % 60000) / 1000).toFixed(2).padStart(5, '0')}`
/** 小地圖：賽道線、起點、範圍（外框多留一點邊） */
function mapOf(id: string) {
  const pts = trackOf(id).pts
  const xs = pts.map((p) => p.x), zs = pts.map((p) => p.z)
  const [x0, x1, z0, z1] = [Math.min(...xs) - 9, Math.max(...xs) + 9, Math.min(...zs) - 9, Math.max(...zs) + 9]
  return { line: pts.filter((_, i) => i % 8 === 0).map((p) => `${p.x.toFixed(1)},${p.z.toFixed(1)}`).join(' '), start: pts[0], box: `${x0} ${z0} ${x1 - x0} ${z1 - z0}`, tall: z1 - z0 > x1 - x0 }
}

/** 開車時的畫面：小地圖、計時與名次、倒數、煞車鈕；比完後是成績表 */
export function RaceHud() {
  const { driving, mode, track, car, level, countdown, lap, pos, last, diff, quitting, done, result } = useRace()
  const best = useGame((s) => bestOf(s.stats, track, car))
  const map = useMemo(() => mapOf(track), [track])
  const color = useGame((s) => s.settings.raceColor ?? KART_COLORS[0])
  const modal = useUi((s) => !!s.modal)
  const touch = useIsTouch()
  const time = useRef<HTMLElement>(null)
  const dots = useRef<(SVGCircleElement | null)[]>([])
  const isRace = mode === 'race'
  useEffect(() => {
    if (!driving) return
    let id = 0
    const tick = () => {
      if (time.current) time.current.textContent = isRace ? clock(lapTime()) : sec(lapTime())
      const karts = isRace ? race.field.map((r) => r.kart) : [race.kart]
      karts.forEach((k, i) => {
        dots.current[i]?.setAttribute('cx', k.x.toFixed(1))
        dots.current[i]?.setAttribute('cy', k.z.toFixed(1))
      })
      id = requestAnimationFrame(tick)
    }
    tick()
    return () => cancelAnimationFrame(id)
  }, [driving, isRace])
  useEffect(() => {
    if (!quitting) return
    const esc = (e: KeyboardEvent) => e.code === 'Escape' && useRace.setState({ quitting: false, brake: false })
    window.addEventListener('keydown', esc)
    return () => window.removeEventListener('keydown', esc)
  }, [quitting])
  if (result) return <Result r={result} />
  if (!driving) return null
  const brake = (on: boolean) => useRace.setState({ brake: on })
  const rivals = KART_COLORS.filter((c) => c !== color)

  return (
    <div className="race-hud">
      <svg className={`race-map card${map.tall ? ' tall' : ''}`} viewBox={map.box} role="img" aria-label="賽道小地圖">
        <polygon points={map.line} fill="none" stroke="#8d8693" strokeWidth={7} strokeLinejoin="round" />
        <polygon points={map.line} fill="none" stroke="#fffaf0" strokeWidth={3.4} strokeLinejoin="round" />
        <circle cx={map.start.x} cy={map.start.z} r={3.4} fill="#5a4636" />
        {isRace && race.field.slice(0, -1).map((r, i) => <circle key={r.id} ref={(e) => void (dots.current[i] = e)} r={4.2} fill={rivals[i % rivals.length]} stroke="#5a4636" strokeWidth={1.4} />)}
        <circle ref={(e) => void (dots.current[isRace ? race.field.length - 1 : 0] = e)} r={6.4} fill="#ef6f87" stroke="#fff" strokeWidth={2.6} />
      </svg>
      <div className="race-time card">
        {isRace ? (
          <>
            <div className="race-pos"><small>第</small><b>{pos}</b><small>名／8</small></div>
            <div className="race-row"><span>難度</span><b>{levelOf(level).name}</b></div>
            <div className="race-row"><span>圈數</span><b>{lap}／{RACE_LAPS}</b></div>
            <div className="race-row"><span>時間</span><b ref={time}>0:00.00</b></div>
          </>
        ) : (
          <>
            <div className="race-now"><small>第 {lap} 圈</small><b ref={time}>0.00</b></div>
            <div className="race-row"><span>上一圈</span><b>{last === null ? '—' : sec(last)}</b></div>
            {diff !== null && <div className={`race-diff ${diff <= 0 ? 'fast' : 'slow'}`}>{diff < 0 ? '−' : diff > 0 ? '+' : '±'}{sec(Math.abs(diff))}</div>}
            <div className="race-row"><span>最佳</span><b>{best ? (best / 100).toFixed(2) : '—'}</b></div>
          </>
        )}
        {!done && <button className="btn small" onClick={(e) => (e.currentTarget.blur(), isRace ? useRace.setState({ quitting: true }) : leaveRace())}>離開</button>}
      </div>
      {done ? <div className="race-count end" key="end">{pos === 1 ? '冠軍！' : '完賽！'}</div> : countdown > 0 ? <div className="race-count" key={countdown}>{countdown}</div> : lap === 1 && <div className="race-count go" key="go">GO!</div>}
      {countdown > 0 && <div className="race-tip card">{touch ? '油門會自動踩，用搖桿左右轉彎；邊轉邊煞車會甩尾' : '油門會自動踩，← → 轉彎，空白鍵煞車（邊轉邊按會甩尾）'}</div>}
      {touch && !done && !modal && (
        <button
          className="btn race-brake"
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId)
            brake(true)
          }}
          onPointerUp={() => brake(false)}
          onPointerCancel={() => brake(false)}
          onContextMenu={(e) => e.preventDefault()}
        >
          煞車
          <small>甩尾</small>
        </button>
      )}
      {quitting && (
        <div className="race-quit">
          <div className="card" role="dialog" aria-label="放棄比賽">
            <b>要放棄這場比賽嗎？</b>
            <p>現在離開就沒有獎金喔。</p>
            <div className="row">
              <button className="btn primary" autoFocus onClick={() => useRace.setState({ quitting: false, brake: false })}>繼續比賽</button>
              <button className="btn" onClick={leaveRace}>放棄</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

const MEDAL = ['🥇', '🥈', '🥉']
function Result({ r }: { r: RaceResult }) {
  const me = useGame((s) => s.profile?.name ?? '我')
  return (
    <div className="race-hud">
      <div className="race-result card" role="dialog" aria-label="比賽成績">
        <h2>{r.pos <= 3 ? `${MEDAL[r.pos - 1]} 第 ${r.pos} 名！` : `第 ${r.pos} 名，辛苦了！`}</h2>
        <div className="race-reward">{levelOf(r.level).name}難度・獎金 +🐟 {r.reward}</div>
        {r.prize && (
          <div className="race-prize">
            <PrizeArt id={r.prize.id} />
            <span>
              <b>獲得{r.prize.kind === 'medal' ? ITEMS[r.prize.id].name : FURNITURE[r.prize.id].name}！</b>
              <small>{r.prize.kind === 'medal' ? '已放進背包，可以戴在脖子上當吊飾' : '已送到家裡的收納'}</small>
            </span>
          </div>
        )}
        <ol>
          {r.table.map((t, i) => (
            <li key={t.id} className={t.id === 'player' ? 'me' : ''}>
              <span>{i + 1}</span>
              <b>{t.id === 'player' ? me : NPCS[t.id].name}</b>
              <span>{clock(t.time)}</span>
            </li>
          ))}
        </ol>
        <div className="row">
          <button className="btn primary" onClick={() => startRace(useRace.getState().track)}>再比一場</button>
          <button className="btn" onClick={leaveRace}>回到櫃台</button>
        </div>
      </div>
    </div>
  )
}
