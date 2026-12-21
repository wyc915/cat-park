import { useMemo, useState } from 'react'
import { TRACKS, bestOf, type TrackDef } from '../data/tracks'
import { useGame } from '../store/game'
import { sfx } from '../systems/audio'
import { RACE_LAPS, RACE_CONSOLATION, RACE_REWARD } from '../systems/raceField'
import { trackOf } from '../systems/raceTrack'
import { KART_COLORS, startRace, startTrial } from '../systems/raceway'
import { Sheet } from './Modals'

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
  const ghost = useGame((s) => s.settings.raceGhost !== false)
  const set = useGame((s) => s.setSettings)
  // 第一頁顯示所有賽道裡最快的那一圈；每條賽道各自的紀錄在下一頁
  const best = Math.min(...TRACKS.map((t) => bestOf(stats, t.id) || Infinity))
  return (
    <Sheet title="🏁 賽車報名">
      <button className="race-pick" onClick={() => pick('race')}>
        <b>🏆 居民大賽</b>
        <span>和 7 位居民比 {RACE_LAPS} 圈，你從最後一排出發</span>
        <small>獎金 🐟 {RACE_REWARD.join('／')}，其餘 {RACE_CONSOLATION}{stats.raceWins ? `・已拿過 ${stats.raceWins} 次第 1 名` : '・第一次拿第 1 名送冠軍獎盃'}</small>
      </button>
      <button className="race-pick" onClick={() => pick('trial')}>
        <b>⏱️ 單圈計時</b>
        <span>自己練習，想跑幾圈都可以</span>
        <small>{best < Infinity ? `最佳單圈 ${(best / 100).toFixed(2)} 秒` : '還沒有紀錄'}</small>
      </button>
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

/** 第二頁：選賽道。每條賽道一張卡片，點下去就出發 */
function TrackPick({ mode, back }: { mode: Mode; back: () => void }) {
  const stats = useGame((s) => s.stats)
  const go = (id: string) => (mode === 'race' ? startRace(id) : startTrial(id))
  return (
    <Sheet title={mode === 'race' ? '🏆 居民大賽：選賽道' : '⏱️ 單圈計時：選賽道'}>
      <button className="btn small race-back" onClick={back}>← 回上一步</button>
      {TRACKS.map((t) => {
        const best = bestOf(stats, t.id)
        return (
          <button key={t.id} className="race-pick race-track" onClick={() => go(t.id)}>
            <TrackThumb t={t} />
            <span className="race-track-info">
              <b>{t.name}</b>
              <span>{mode === 'race' ? `${RACE_LAPS} 圈` : '不限圈數'}・一圈約 {Math.round(trackOf(t.id).length)} 公尺</span>
              <small>{best ? `最佳單圈 ${(best / 100).toFixed(2)} 秒` : '還沒有紀錄'}</small>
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
  const { line, box, start } = useMemo(() => {
    const pts = trackOf(t.id).pts
    const xs = pts.map((p) => p.x), zs = pts.map((p) => p.z)
    const pad = 8
    const [x0, z0] = [Math.min(...xs) - pad, Math.min(...zs) - pad]
    return {
      line: pts.filter((_, i) => i % 6 === 0).map((p) => `${p.x.toFixed(1)},${p.z.toFixed(1)}`).join(' '),
      box: `${x0} ${z0} ${Math.max(...xs) + pad - x0} ${Math.max(...zs) + pad - z0}`,
      start: pts[0],
    }
  }, [t.id])
  return (
    <svg className="race-thumb" viewBox={box} aria-hidden="true">
      <polygon points={line} fill="none" stroke="#8d8693" strokeWidth={8} strokeLinejoin="round" />
      <polygon points={line} fill="none" stroke="#fffaf0" strokeWidth={3.6} strokeLinejoin="round" />
      <circle cx={start.x} cy={start.z} r={5} fill="#ef6f87" stroke="#fff" strokeWidth={2} />
    </svg>
  )
}
