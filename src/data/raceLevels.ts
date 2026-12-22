// 居民大賽的難度與獎金。對手怎麼開在 systems/raceField.ts
export type LevelId = 'easy' | 'normal' | 'hard' | 'expert'
export interface RaceLevel {
  id: LevelId
  name: string
  note: string
  /** 第 1、2、3 名的獎金；其餘拿 rest */
  reward: [number, number, number]
  rest: number
}
export const LEVELS: RaceLevel[] = [
  { id: 'easy', name: '簡單', note: '悠閒兜風，對手會等你', reward: [300, 150, 80], rest: 30 },
  { id: 'normal', name: '普通', note: '對手開始會切彎', reward: [450, 220, 120], rest: 40 },
  { id: 'hard', name: '困難', note: '對手走線漂亮，會找空檔超車', reward: [650, 320, 170], rest: 60 },
  { id: 'expert', name: '專家', note: '對手極速和你一樣，幾乎不失誤', reward: [1000, 500, 250], rest: 100 },
]
export const levelOf = (id: string | undefined) => LEVELS.find((l) => l.id === id) ?? LEVELS[0]
export const rewardOf = (level: LevelId, pos: number) => levelOf(level).reward[pos - 1] ?? levelOf(level).rest
