/** 計圈：依序往前通過三個檢查點，再越過起跑線，才算跑完一圈 */
export interface LapState {
  length: number
  next: number // 下一個要過的檢查點（0~2），3 = 只差起跑線
  t0: number | null // 這一圈的起點時間
  lastS: number
  laps: number[]
}
const CHECKS = [0.25, 0.5, 0.75]
/** 一幀往前超過這個距離就當成瞬移，不算通過 */
const MAX_JUMP = 40

export const createLap = (length: number): LapState => ({ length, next: 0, t0: null, lastS: 0, laps: [] })

export function startLap(st: LapState, s: number, now: number) {
  st.next = 0
  st.t0 = now
  st.lastS = s
  st.laps = []
}

/** 每幀更新；跑完一圈時回傳圈時（毫秒） */
export function updateLap(st: LapState, s: number, now: number): number | null {
  if (st.t0 === null) return null
  const L = st.length
  const from = st.lastS
  const step = ((s - from + L * 1.5) % L) - L / 2 // 帶方向的最短位移
  st.lastS = s
  if (step <= 0 || step > MAX_JUMP) return null
  // 用實際的 s 比較（不要用 from + step，浮點誤差會剛好漏掉落在取樣點上的檢查點）
  const to = s < from ? s + L : s
  const gate = st.next < 3 ? CHECKS[st.next] * L : L
  if (from >= gate || to < gate) return null
  if (st.next < 3) {
    st.next++
    return null
  }
  const lap = now - st.t0
  st.next = 0
  st.t0 = now
  st.laps.push(lap)
  return lap
}
