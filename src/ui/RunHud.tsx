import { useEffect, useState } from 'react'
import { useGame } from '../store/game'
import { LAPS, stopRun, useRun } from '../systems/track'

/** 操場計時：圈數與秒數 */
export function RunHud() {
  const { on, lap, t0 } = useRun()
  const best = useGame((s) => s.stats.trackBest ?? 0)
  const [now, setNow] = useState(0)
  useEffect(() => {
    if (!on) return
    const id = setInterval(() => setNow(performance.now()), 100)
    return () => clearInterval(id)
  }, [on])
  if (!on) return null
  return (
    <div className="run-hud card">
      <span>🏃 第 {lap + 1}／{LAPS} 圈</span>
      <b>{t0 ? Math.max(0, (now - t0) / 1000).toFixed(1) : '0.0'} 秒</b>
      {best > 0 && <small>最佳 {(best / 100).toFixed(2)}</small>}
      <button className="btn small" onClick={() => stopRun('先不跑了，休息一下。')}>不跑了</button>
    </div>
  )
}
