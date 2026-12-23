import { useMemo, useState } from 'react'
import { CAR_LIST, carOf, type CarId } from '../data/cars'
import { LEVELS, levelOf } from '../data/raceLevels'
import { TRACKS, bestOf, type TrackDef } from '../data/tracks'
import { PRIZES, prizeKey, prizeOf } from '../data/trophies'
import { useGame } from '../store/game'
import { sfx } from '../systems/audio'
import { RACE_LAPS } from '../systems/raceField'
import { trackOf } from '../systems/raceTrack'
import { KART_COLORS, startRace, startTrial } from '../systems/raceway'
import { Sheet } from './Modals'
import { PrizeArt } from './PrizeArt'

const COLOR_NAMES = ['粉紅', '天藍', '蜜橘', '薄荷', '薰衣草', '珊瑚紅', '奶油', '草綠']

type Mode = 'race' | 'trial'

/** 報名櫃台：先選比賽、車色，再選賽道 */
export function RaceMenu() {
  const [mode, setMode] = useState<Mode | null>(null)
  const pick = (m: Mode) => (setMode(m), sfx('click'))
  if (mode) return <TrackPick mode={mode} back={() => (setMode(null), sfx('click'))} />
  return <ModePick pick={pick} />
}

function ModePick({ pick }: { pick: (m: Mode) => void }) {
  const stats = useGame((s) => s.stats)
  const color = useGame((s) => s.settings.raceColor ?? KART_COLORS[0])
  const car = useGame((s) => carOf(s.settings.raceCar))
  const ghost = useGame((s) => s.settings.raceGhost !== false)
  const set = useGame((s) => s.setSettings)
  // 第一頁顯示這款車在所有賽道裡最快的那一圈；每條賽道各自的紀錄在下一頁
  const best = Math.min(...TRACKS.map((t) => bestOf(stats, t.id, car) || Infinity))
  return (
    <Sheet title="🏁 賽車報名">
      <button className="race-pick" onClick={() => pick('race')}>
        <b>🏆 居民大賽</b>
        <span>和 7 位居民比 {RACE_LAPS} 圈，你從最後一排出發</span>
        <small>四種難度，冠軍獎金 🐟 {LEVELS[0].reward[0]}～{LEVELS[LEVELS.length - 1].reward[0]}・獎牌獎盃收集 {PRIZES.filter((p) => stats[prizeKey(p)]).length}／{PRIZES.length}</small>
      </button>
      <button className="race-pick" onClick={() => pick('trial')}>
        <b>⏱️ 單圈計時</b>
        <span>自己練習，想跑幾圈都可以</span>
        <small>{best < Infinity ? `最佳單圈 ${(best / 100).toFixed(2)} 秒` : '還沒有紀錄'}</small>
      </button>
      <div className="field-label">車型（居民也會開同一款）</div>
      <div className="race-cars">
        {CAR_LIST.map((c) => (
          <button key={c.id} className={c.id === car ? 'on' : ''} aria-pressed={c.id === car} onClick={() => (set({ raceCar: c.id }), sfx('click'))}>
            <CarIcon id={c.id} color={color} />
            <b>{c.name}</b>
            <small>{c.note}</small>
          </button>
        ))}
      </div>
      <div className="field-label">我的車色</div>
      <div className="race-colors">
        {KART_COLORS.map((c, i) => (
          <button key={c} className={c === color ? 'on' : ''} style={{ background: c }} aria-label={COLOR_NAMES[i]} aria-pressed={c === color} onClick={() => (set({ raceColor: c }), sfx('click'))} />
        ))}
      </div>
      <label className="row">
        <input type="checkbox" checked={ghost} onChange={(e) => set({ raceGhost: e.target.checked })} />
        單圈計時時顯示影子車（重播你的最佳單圈）
      </label>
    </Sheet>
  )
}

/** 車子側面的小圖 */
function CarIcon({ id, color }: { id: CarId; color: string }) {
  const wheel = (x: number, r: number) => (
    <g key={x}>
      <circle cx={x} cy={34 - r} r={r} fill="#6f6770" />
      <circle cx={x} cy={34 - r} r={r * 0.5} fill="#fff3e2" />
    </g>
  )
  return (
    <svg viewBox="0 0 96 38" aria-hidden="true">
      {id === 'kart' ? (
        <>
          <rect x="27" y="7" width="8" height="16" rx="4" fill="#fff3e2" stroke="#d9c3a5" />
          <path d="M20 27 q0 -9 9 -9 h26 q17 0 20 9 q0 3 -4 3 h-47 q-4 0 -4 -3z" fill={color} />
          {wheel(32, 8)}
          {wheel(64, 7)}
        </>
      ) : (
        <>
          <path d="M5 6 h14 v4 h-5 l3 12 h-5 l-3 -12 h-4z" fill="#5f5a63" />
          <path d="M10 27 q2 -10 16 -12 l12 -5 q5 0 6 5 l8 1 q20 3 36 11 q2 3 -2 3 h-72 q-4 0 -4 -3z" fill={color} />
          <rect x="78" y="29" width="16" height="3" rx="1.5" fill="#5f5a63" />
          {wheel(24, 9)}
          {wheel(72, 8)}
        </>
      )}
    </svg>
  )
}

/** 第二頁：選賽道。每條賽道一張卡片，點下去就出發 */
function TrackPick({ mode, back }: { mode: Mode; back: () => void }) {
  const stats = useGame((s) => s.stats)
  const car = useGame((s) => carOf(s.settings.raceCar))
  const level = useGame((s) => levelOf(s.settings.raceLevel))
  const set = useGame((s) => s.setSettings)
  const go = (id: string) => (mode === 'race' ? startRace(id) : startTrial(id))
  return (
    <Sheet title={mode === 'race' ? '🏆 居民大賽：選賽道' : '⏱️ 單圈計時：選賽道'}>
      <button className="btn small race-back" onClick={back}>← 回上一步</button>
      {mode === 'race' && (
        <>
          <div className="field-label">難度</div>
          <div className="race-levels">
            {LEVELS.map((l) => (
              <button key={l.id} className={l.id === level.id ? 'on' : ''} aria-pressed={l.id === level.id} onClick={() => (set({ raceLevel: l.id }), sfx('click'))}>
                <b>{l.name}</b>
                <small>🐟 {l.reward[0]}</small>
              </button>
            ))}
          </div>
          <p className="race-level-note">{level.note}。獎金 {level.reward.join('／')}，其餘 {level.rest}。每條賽道第一次拿冠軍，送{level.id === 'easy' ? '可以戴的獎牌' : '獎盃'}</p>
        </>
      )}
      {TRACKS.map((t) => {
        const best = bestOf(stats, t.id, car)
        return (
          <button key={t.id} className="race-pick race-track" onClick={() => go(t.id)}>
            <TrackThumb t={t} />
            <span className="race-track-info">
              <b>{t.name}</b>
              <span>{mode === 'race' ? `${RACE_LAPS} 圈` : '不限圈數'}・一圈約 {Math.round(trackOf(t.id).length)} 公尺</span>
              <small>{best ? `最佳單圈 ${(best / 100).toFixed(2)} 秒` : '還沒有紀錄'}</small>
              {mode === 'race' && (
                <span className="race-prizes">
                  {LEVELS.map((l) => {
                    const p = prizeOf(t.id, l.id)!
                    const got = !!stats[prizeKey(p)]
                    return <i key={l.id} className={`${got ? 'got' : ''} ${l.id === level.id ? 'now' : ''}`} title={`${l.name}${got ? '：已獲得' : '：還沒拿到'}`}><PrizeArt id={p.id} /></i>
                  })}
                </span>
              )}
            </span>
          </button>
        )
      })}
      <p className="race-credit">
        {TRACKS.map((t) => (
          <span key={t.id}>
            {t.name}：{t.credit.text}・<a href={t.credit.href} target="_blank" rel="noopener">出處與授權</a>
            <br />
          </span>
        ))}
      </p>
    </Sheet>
  )
}

/** 賽道外形的小縮圖（起點畫一個小圓點） */
function TrackThumb({ t }: { t: TrackDef }) {
  const { line, box, start, k } = useMemo(() => {
    const pts = trackOf(t.id).pts
    const xs = pts.map((p) => p.x), zs = pts.map((p) => p.z)
    const pad = 8
    const [x0, z0] = [Math.min(...xs) - pad, Math.min(...zs) - pad]
    return {
      // 縮圖框約 104 × 60：線條粗細換算成賽道座標，每條賽道看起來一樣粗
      k: Math.max((Math.max(...xs) + pad - x0) / 104, (Math.max(...zs) + pad - z0) / 60),
      line: pts.filter((_, i) => i % 6 === 0).map((p) => `${p.x.toFixed(1)},${p.z.toFixed(1)}`).join(' '),
      box: `${x0} ${z0} ${Math.max(...xs) + pad - x0} ${Math.max(...zs) + pad - z0}`,
      start: pts[0],
    }
  }, [t.id])
  return (
    <svg className="race-thumb" viewBox={box} aria-hidden="true">
      <polygon points={line} fill="none" stroke="#8d8693" strokeWidth={5 * k} strokeLinejoin="round" />
      <polygon points={line} fill="none" stroke="#fffaf0" strokeWidth={2.3 * k} strokeLinejoin="round" />
      <circle cx={start.x} cy={start.z} r={3.2 * k} fill="#ef6f87" stroke="#fff" strokeWidth={1.2 * k} />
    </svg>
  )
}
