import { describe, expect, it } from 'vitest'
import { KART, gridKart, stepKart, type Kart } from './kart'
import { createLap, startLap, updateLap } from './lapTimer'
import { TRACK, lateral } from './raceTrack'

const DT = 1 / 60
/** 看著前方幾公尺的中線開 */
function autopilot(k: Kart) {
  const n = TRACK.pts.length
  const p = TRACK.pts[(k.i + 12) % n]
  let d = Math.atan2(p.x - k.x, p.z - k.z) - k.yaw
  d = Math.atan2(Math.sin(d), Math.cos(d))
  return Math.max(-1, Math.min(1, -d * 3))
}

describe('kart', () => {
  it('沿著中線可以跑完兩圈，圈時 28～50 秒，不出界', () => {
    const k = gridKart()
    const lap = createLap(TRACK.length)
    startLap(lap, TRACK.pts[k.i].s, 0)
    let t = 0
    let maxLat = 0
    let top = 0
    while (lap.laps.length < 2 && t < 120) {
      stepKart(k, { steer: autopilot(k), brake: false }, DT)
      t += DT
      maxLat = Math.max(maxLat, Math.abs(lateral(TRACK, k.i, k.x, k.z)))
      top = Math.max(top, k.y)
      updateLap(lap, TRACK.pts[k.i].s, t * 1000)
    }
    expect(lap.laps).toHaveLength(2)
    expect(lap.laps[1]).toBeGreaterThan(28_000)
    expect(lap.laps[1]).toBeLessThan(50_000)
    expect(maxLat).toBeLessThan(TRACK.halfWidth)
    expect(top).toBeCloseTo(2.4, 1)
  })
  it('完全不轉彎也不會穿過護欄或卡死', () => {
    const k = gridKart()
    for (let t = 0; t < 60; t += DT) {
      stepKart(k, { steer: 0, brake: false }, DT)
      expect(Math.abs(lateral(TRACK, k.i, k.x, k.z))).toBeLessThanOrEqual(KART.wall + 0.05)
    }
    expect(k.speed).toBeGreaterThan(1)
  })
  it('往同一邊一直打死也不會穿出去', () => {
    for (const steer of [-1, 1]) {
      const k = gridKart()
      for (let t = 0; t < 40; t += DT) {
        stepKart(k, { steer, brake: false }, 0.05)
        expect(Math.abs(lateral(TRACK, k.i, k.x, k.z))).toBeLessThanOrEqual(KART.wall + 0.05)
      }
    }
  })
  it('往右打方向，車頭往右轉', () => {
    const k = gridKart()
    const p = TRACK.pts[k.i]
    for (let t = 0; t < 0.6; t += DT) stepKart(k, { steer: 1, brake: false }, DT)
    expect(lateral(TRACK, k.i, k.x, k.z)).toBeGreaterThan(0)
    expect(p.tx * Math.cos(k.yaw) - p.tz * Math.sin(k.yaw)).toBeGreaterThan(0)
  })
  it('煞車會停下來，再按住會慢慢倒車', () => {
    const k = gridKart()
    for (let t = 0; t < 2; t += DT) stepKart(k, { steer: 0, brake: false }, DT)
    const v = k.speed
    for (let t = 0; t < 0.5; t += DT) stepKart(k, { steer: 0, brake: true }, DT)
    expect(k.speed).toBeLessThan(v - 5)
    for (let t = 0; t < 2; t += DT) stepKart(k, { steer: 0, brake: true }, DT)
    expect(k.speed).toBeCloseTo(-KART.reverse)
  })
  it('一起步就打死方向再放開，也不會變成逆向', () => {
    for (const steer of [-1, 1])
      for (let i = 0; i < TRACK.pts.length; i += 40)
        for (const hold of [0.8, 1.4, 2.5]) {
          const p = TRACK.pts[i]
          const k = { ...gridKart(), x: p.x, z: p.z, i, yaw: Math.atan2(p.tx, p.tz) }
          for (let t = 0; t < hold + 2; t += DT) stepKart(k, { steer: t < hold ? steer : 0, brake: false }, DT)
          const q = TRACK.pts[k.i]
          expect(Math.sin(k.yaw) * q.tx + Math.cos(k.yaw) * q.tz).toBeGreaterThan(0)
        }
  })
  it('上橋時高度是平順的，不會一格一格跳', () => {
    const k = gridKart()
    let jump = 0
    let same = 0
    for (let t = 0; t < 45; t += DT) {
      const y = k.y
      stepKart(k, { steer: autopilot(k), brake: false }, DT)
      jump = Math.max(jump, Math.abs(k.y - y))
      if (y > 0.5 && y < 2 && k.y === y) same++
    }
    expect(jump).toBeLessThan(0.06)
    expect(same).toBe(0)
  })
  it('煞車加打大方向會甩尾：轉得更急，速度掉得比煞車慢', () => {
    const run = (steer: number, brake: boolean) => {
      const k = { ...gridKart(), speed: 13, steer }
      const yaw = k.yaw
      for (let t = 0; t < 0.3; t += DT) stepKart(k, { steer, brake }, DT)
      return { turned: Math.abs(k.yaw - yaw), speed: k.speed, drift: k.drift }
    }
    const drift = run(1, true)
    expect(drift.drift).toBeGreaterThan(0.2)
    expect(drift.turned).toBeGreaterThan(run(1, false).turned)
    expect(drift.speed).toBeGreaterThan(run(0, true).speed)
    expect(run(0, true).drift).toBe(0)
  })
  it('壓到路邊草地速度會掉到 7 以下', () => {
    const k = gridKart()
    k.speed = 15
    const p = TRACK.pts[k.i]
    k.x = p.x - p.tz * 2.6
    k.z = p.z + p.tx * 2.6
    for (let t = 0; t < 0.6; t += DT) stepKart(k, { steer: 0, brake: false }, DT)
    expect(k.off).toBe(true)
    expect(k.speed).toBeLessThanOrEqual(7.01)
  })
})
