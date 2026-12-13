import { periodOf, type Period } from '../systems/time'

interface Entry {
  id: string
  w: number // 權重
  periods?: Period[]
}

const FISH: Entry[] = [
  { id: 'fishSmall', w: 40 },
  { id: 'fishCrucian', w: 28 },
  { id: 'fishTrout', w: 12 },
  { id: 'fishKoi', w: 3 },
  { id: 'fishGlow', w: 10, periods: ['night'] },
  { id: 'fishSunrise', w: 12, periods: ['dawn'] },
  { id: 'boot', w: 6 },
]

const BUGS: Entry[] = [
  { id: 'bugWhite', w: 40, periods: ['dawn', 'day'] },
  { id: 'bugSwallow', w: 10, periods: ['day', 'dusk'] },
  { id: 'bugBee', w: 20, periods: ['day'] },
  { id: 'bugLadybug', w: 25, periods: ['dawn', 'day', 'dusk'] },
  { id: 'bugFirefly', w: 40, periods: ['night'] },
  { id: 'bugMoth', w: 15, periods: ['night', 'dusk'] },
]

function roll(list: Entry[], hour: number) {
  const p = periodOf(hour)
  const pool = list.filter((e) => !e.periods || e.periods.includes(p))
  const total = pool.reduce((a, e) => a + e.w, 0)
  let r = Math.random() * total
  for (const e of pool) {
    r -= e.w
    if (r <= 0) return e.id
  }
  return pool[0].id
}

export const rollFish = (hour: number) => roll(FISH, hour)
export const rollBug = (hour: number) => roll(BUGS, hour)

/** 可在博物館收藏的清單 */
export const COLLECTIBLE_FISH = FISH.filter((f) => f.id !== 'boot').map((f) => f.id)
export const COLLECTIBLE_BUGS = BUGS.map((b) => b.id)
