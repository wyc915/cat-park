// 賽道清單：每條賽道一份資料。新增賽道就加在 TRACKS，報名選單會自動多一張卡片
import { RACE_CTRL } from './raceway'

export interface TrackDef {
  id: string
  name: string
  /** 中線控制點（封閉曲線，順著陣列方向跑） */
  ctrl: [number, number][]
}

export const TRACKS: TrackDef[] = [{ id: 'seabreeze', name: '海風賽道', ctrl: RACE_CTRL}]
export const DEFAULT_TRACK = TRACKS[0].id
export const trackDef = (id: string) => TRACKS.find((t) => t.id === id) ?? TRACKS[0]

/** 存最佳單圈的 stats 欄位：海風賽道沿用舊的 raceBest，舊存檔的紀錄不用搬 */
export const bestKey = (id: string) => (id === DEFAULT_TRACK ? 'raceBest' : `raceBest_${id}`)
/** 這條賽道的最佳單圈（百分之一秒）；0 = 還沒有紀錄 */
export const bestOf = (stats: Record<string, number>, id: string) => stats[bestKey(id)] ?? 0
