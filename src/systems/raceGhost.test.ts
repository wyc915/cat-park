import { expect, it } from 'vitest'
import { ghostAt, recordGhost, type GhostPath } from './raceGhost'

it('照時間重播，中間的位置會內插，跑完就消失', () => {
  const path: GhostPath = []
  for (let t = 0; t <= 1000; t += 16) recordGhost(path, t, { x: t / 100, z: 0, y: 0, yaw: 0 })
  expect(ghostAt(path, 550)!.x).toBeCloseTo(5.5, 0)
  expect(ghostAt(path, 5000)).toBeNull()
})
it('掉幀很嚴重時時間仍然對得上', () => {
  const path: GhostPath = []
  for (let t = 0; t <= 2000; t += 400) recordGhost(path, t, { x: t / 100, z: 0, y: 0, yaw: 0 })
  expect(path.length / 4).toBe(21)
})
it('車頭角度跨過 ±180 度時走近的那邊', () => {
  const a = ghostAt([0, 0, 0, 3.1, 0, 0, 0, -3.1], 50)!.yaw
  expect(Math.cos(a)).toBeLessThan(-0.99)
})
