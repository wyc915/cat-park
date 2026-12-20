import { useGame } from '../store/game'
import { sfx } from '../systems/audio'
import { RACE_LAPS, RACE_CONSOLATION, RACE_REWARD } from '../systems/raceField'
import { KART_COLORS, startRace, startTrial } from '../systems/raceway'
import { Sheet } from './Modals'

const COLOR_NAMES = ['粉紅', '天藍', '蜜橘', '薄荷', '薰衣草', '珊瑚紅', '奶油', '草綠']

/** 報名櫃台：選比賽、選車色 */
export function RaceMenu() {
  const stats = useGame((s) => s.stats)
  const color = useGame((s) => s.settings.raceColor ?? KART_COLORS[0])
  const ghost = useGame((s) => s.settings.raceGhost !== false)
  const set = useGame((s) => s.setSettings)
  const best = stats.raceBest ?? 0
  return (
    <Sheet title="🏁 賽車報名">
      <button className="race-pick" onClick={startRace}>
        <b>🏆 居民大賽</b>
        <span>和 7 位居民比 {RACE_LAPS} 圈，你從最後一排出發</span>
        <small>獎金 🐟 {RACE_REWARD.join('／')}，其餘 {RACE_CONSOLATION}{stats.raceWins ? `・已拿過 ${stats.raceWins} 次第 1 名` : '・第一次拿第 1 名送冠軍獎盃'}</small>
      </button>
      <button className="race-pick" onClick={startTrial}>
        <b>⏱️ 單圈計時</b>
        <span>自己練習，想跑幾圈都可以</span>
        <small>{best ? `最佳單圈 ${(best / 100).toFixed(2)} 秒` : '還沒有紀錄'}</small>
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
      <p className="race-credit">
        賽道形狀改編自 TUMFTM racetrack-database（LGPL-3.0）・
        <a href="/licenses/race-track.txt" target="_blank" rel="noopener">出處與授權</a>
      </p>
    </Sheet>
  )
}
