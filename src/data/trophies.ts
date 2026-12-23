// 居民大賽的冠軍獎勵：每條賽道、每種難度第一次拿第 1 名各送一次。簡單是可以戴在脖子上的獎牌，其餘是擺在家裡的獎盃
import type { FurnitureId } from './furniture'
import { LEVELS, type LevelId } from './raceLevels'

export type TrophyTrack = 'seabreeze' | 'monaco' | 'spa'
/** 'raceTrophy' 是最早唯一的那座獎盃，現在是海岸賽道「普通」；id 不改，舊存檔擺在家裡的才不會不見 */
export type TrophyId = 'raceTrophy' | 'trophySeabreezeHard' | 'trophySeabreezeExpert' | 'trophyMonacoNormal' | 'trophyMonacoHard' | 'trophyMonacoExpert' | 'trophySpaNormal' | 'trophySpaHard' | 'trophySpaExpert'
export type MedalId = 'medalSeabreeze' | 'medalMonaco' | 'medalSpa'
export type Prize = { kind: 'medal'; id: MedalId; track: TrophyTrack; level: LevelId } | { kind: 'trophy'; id: TrophyId & FurnitureId; track: TrophyTrack; level: LevelId }

const IDS: Record<TrophyTrack, [MedalId, TrophyId, TrophyId, TrophyId]> = {
  seabreeze: ['medalSeabreeze', 'raceTrophy', 'trophySeabreezeHard', 'trophySeabreezeExpert'],
  monaco: ['medalMonaco', 'trophyMonacoNormal', 'trophyMonacoHard', 'trophyMonacoExpert'],
  spa: ['medalSpa', 'trophySpaNormal', 'trophySpaHard', 'trophySpaExpert'],
}
export const PRIZES: Prize[] = (Object.keys(IDS) as TrophyTrack[]).flatMap((track) =>
  LEVELS.map((l, i) => ({ kind: i ? 'trophy' : 'medal', id: IDS[track][i], track, level: l.id }) as Prize),
)
export const prizeById = (id: string) => PRIZES.find((p) => p.id === id)
export const prizeOf = (track: string, level: LevelId) => PRIZES.find((p) => p.track === track && p.level === level)
/** 記錄「這個獎領過了」的統計欄位 */
export const prizeKey = (p: Prize) => `prize:${p.track}:${p.level}`
