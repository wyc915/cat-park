import { describe, expect, it } from 'vitest'
import { PLAZA_GATE, RACE_EXIT, RACE_ISLAND, RACE_KIOSK, RACE_PLAZA, RACE_PODIUM, raceShoreDist, rehomeDrops } from '../data/raceway'
import { CAROUSEL, CART, FUN_PLAZA, PHOTO_BOARD, RINGTOSS, WHEEL } from '../scenes/raceway/layout'
import { walkHeight } from './racewayWalk'

describe('縮小後的賽車島', () => {
  it('廣場、櫃台、頒獎台、小樂園的設施都在草地上', () => {
    const spots = [
      { x: RACE_PLAZA.x0, z: RACE_PLAZA.z0 }, { x: RACE_PLAZA.x0, z: RACE_PLAZA.z1 }, { x: RACE_PLAZA.x1, z: RACE_PLAZA.z0 }, { x: RACE_PLAZA.x1, z: RACE_PLAZA.z1 },
      RACE_KIOSK, RACE_PODIUM, WHEEL, CAROUSEL, CART, RINGTOSS, PHOTO_BOARD,
    ]
    for (const p of spots) expect(raceShoreDist(p.x, p.z)).toBeLessThan(-3)
    // 小樂園的圓形廣場整個在島上
    for (let a = 0; a < 6.28; a += 0.3) expect(raceShoreDist(FUN_PLAZA.x + Math.cos(a) * FUN_PLAZA.r, FUN_PLAZA.z + Math.sin(a) * FUN_PLAZA.r)).toBeLessThan(-2)
  })
  it('西門口走得到，棧橋口在東岸', () => {
    expect(walkHeight(RACE_PLAZA.x0 - 1, (PLAZA_GATE.z0 + PLAZA_GATE.z1) / 2)).not.toBeNull()
    expect(raceShoreDist(RACE_PLAZA.x1 + 1, RACE_EXIT.z)).toBeLessThan(0)
    expect(raceShoreDist(RACE_EXIT.x + 3, RACE_EXIT.z)).toBeGreaterThan(0)
  })
  it('海裡太深走不過去', () => {
    expect(walkHeight(RACE_EXIT.x + 30, RACE_EXIT.z)).toBeNull()
  })
  it('舊存檔掉在海裡的東西搬到廣場，小鎮的不動', () => {
    const ground = [
      { uid: 'a', item: 'x', x: -40, z: 10, scene: 'raceway' as const },
      { uid: 'b', item: 'x', x: -40, z: 10 },
      { uid: 'c', item: 'x', x: RACE_KIOSK.x, z: RACE_KIOSK.z + 3, scene: 'raceway' as const },
    ]
    const out = rehomeDrops(ground)
    expect(raceShoreDist(out[0].x, out[0].z)).toBeLessThan(-3)
    expect(out[1]).toBe(ground[1])
    expect(out[2]).toBe(ground[2])
    expect(rehomeDrops(out)).toBe(out)
  })
})

describe('正方形的賽車島', () => {
  it('島是正方形', () => expect(RACE_ISLAND.hx).toBe(RACE_ISLAND.hz))
  it('從西門直直往左走，一路沒有東西擋著，走到小樂園正中心', () => {
    expect((PLAZA_GATE.z0 + PLAZA_GATE.z1) / 2).toBeCloseTo(FUN_PLAZA.z)
    // [設施, 占地半徑]；留 1 公尺給貓走
    const near = [[CAROUSEL, CAROUSEL.r + 0.2], [CART, 1.7], [RINGTOSS, 2.1], [PHOTO_BOARD, 1.4], [WHEEL, 5.2]] as const
    for (let x = RACE_PLAZA.x0; x >= FUN_PLAZA.x; x -= 0.25)
      for (const [p, r] of near) expect(Math.hypot(p.x - x, p.z - FUN_PLAZA.z) - r).toBeGreaterThan(1)
  })
})
