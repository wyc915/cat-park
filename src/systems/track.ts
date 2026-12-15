import { create } from 'zustand'
import { TRACK } from '../data/townMap'
import { useGame } from '../store/game'
import { useUi } from '../store/ui'
import { sfx } from './audio'
import { emote } from './playerAction'
import { todayKey } from './time'

/** 操場的計時跑：沿著跑道跑完三圈（順時針、逆時針都可以） */
export const LAPS = 3
/** 每天第一次跑完的獎金 */
export const RUN_REWARD = 60

interface RunState {
  on: boolean
  lap: number // 已經跑完幾圈
  t0: number // 起跑時間（0 = 還沒離開起跑線）
}
export const useRun = create<RunState>(() => ({ on: false, lap: 0, t0: 0 }))

let last = 0 // 上一次的角度
let turned = 0 // 累積跑了多少角度（有正負）
let readyAt = 0

/** 離跑道中軸線多遠（操場是兩個半圓夾一段直線） */
export const trackDist = (x: number, z: number) => Math.hypot(Math.max(Math.abs(x - TRACK.x) - TRACK.half, 0), z - TRACK.z)
const angleAt = (x: number, z: number) => Math.atan2(z - TRACK.z, (x - TRACK.x) / 2)
const toast = (t: string) => useUi.getState().showToast(t)

export function startRun(x: number, z: number) {
  last = angleAt(x, z)
  turned = 0
  readyAt = performance.now()
  useRun.setState({ on: true, lap: 0, t0: 0 })
  sfx('ding')
  toast(`預備——跑！沿著跑道跑 ${LAPS} 圈（按住 Shift 或把搖桿推到底可以跑步）`)
}
export function stopRun(why?: string) {
  if (!useRun.getState().on) return
  useRun.setState({ on: false, lap: 0, t0: 0 })
  if (why) {
    sfx('fail')
    toast(why)
  }
}

/** 每幀更新：playerPos 由場景傳進來 */
export function tickRun(x: number, z: number) {
  const s = useRun.getState()
  if (!s.on) return
  const now = performance.now()
  const a = angleAt(x, z)
  let d = a - last
  if (d > Math.PI) d -= Math.PI * 2
  if (d < -Math.PI) d += Math.PI * 2
  last = a
  turned += d
  // 開始移動才計時
  if (!s.t0) {
    if (Math.abs(turned) > 0.04) useRun.setState({ t0: now })
    else if (now - readyAt > 30_000) stopRun('站太久了，下次再跑吧。')
    return
  }
  const r = trackDist(x, z)
  if (r < TRACK.inner - 0.5 || r > TRACK.outer + 0.6) return stopRun('跑出跑道了，這次不算！')
  if (now - s.t0 > 120_000) return stopRun('慢慢走也很好，這次就當散步吧。')
  const lap = Math.floor(Math.abs(turned) / (Math.PI * 2))
  if (lap <= s.lap) return
  if (lap < LAPS) {
    useRun.setState({ lap })
    sfx('ding')
    return
  }
  // 跑完了：紀錄以百分之一秒存在統計裡（越小越好）
  const cs = Math.round((now - s.t0) / 10)
  stopRun()
  const g = useGame.getState()
  const best = g.stats.trackBest ?? 0
  const record = !best || cs < best
  if (record) useGame.setState({ stats: { ...g.stats, trackBest: cs } })
  g.bump('trackRuns')
  const day = `track:${todayKey()}`
  const first = !g.stats[day]
  if (first) {
    g.bump(day)
    g.addMoney(RUN_REWARD)
  }
  sfx('catch')
  emote('player', record ? '🏅' : '♪')
  toast(`${LAPS} 圈 ${(cs / 100).toFixed(2)} 秒！${record ? '新紀錄！' : `最佳 ${(best / 100).toFixed(2)} 秒`}${first ? `（今日獎金 +🐟${RUN_REWARD}）` : ''}`)
}
