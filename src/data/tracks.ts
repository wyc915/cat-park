// 賽道清單：每條賽道一份資料。新增賽道就加在 TRACKS，報名選單會自動多一張卡片
import { MONACO_CTRL, MONACO_HILLS, MONACO_TUNNEL } from './monaco'
import { RACE_CTRL } from './raceway'

export interface TrackDef {
  id: string
  name: string
  /** 中線控制點（封閉曲線，順著陣列方向跑） */
  ctrl: [number, number][]
  /** 8 字形、中間有一座立體交叉橋 */
  bridge?: boolean
  /** 路面高度：[這一圈的比例 0～1, 高度]，兩點之間平滑過渡；沒給就是平地 */
  hills?: [number, number][]
  /** 隧道：[開始比例, 結束比例] */
  tunnel?: [number, number]
  /** 比賽空間的佈置：沙灘椰子樹，或港灣小鎮 */
  theme: 'beach' | 'harbor'
  /** 賽道形狀的出處（報名選單最下面的小字）與授權檔 */
  credit: { text: string; href: string }
}

export const TRACKS: TrackDef[] = [
  {
    id: 'seabreeze', name: '海風賽道', ctrl: RACE_CTRL, bridge: true, theme: 'beach',
    credit: { text: '改編自 TUMFTM racetrack-database（LGPL-3.0）', href: '/licenses/race-track.txt' },
  },
  {
    id: 'monaco', name: '蒙地貓羅賽道', ctrl: MONACO_CTRL, hills: MONACO_HILLS, tunnel: MONACO_TUNNEL, theme: 'harbor',
    credit: { text: '改編自 bacinger/f1-circuits 的摩納哥賽道（MIT）', href: '/licenses/monaco-track.txt' },
  },
]
export const DEFAULT_TRACK = TRACKS[0].id
export const trackDef = (id: string) => TRACKS.find((t) => t.id === id) ?? TRACKS[0]

/** 存最佳單圈的 stats 欄位：海風賽道沿用舊的 raceBest，舊存檔的紀錄不用搬 */
export const bestKey = (id: string) => (id === DEFAULT_TRACK ? 'raceBest' : `raceBest_${id}`)
/** 這條賽道的最佳單圈（百分之一秒）；0 = 還沒有紀錄 */
export const bestOf = (stats: Record<string, number>, id: string) => stats[bestKey(id)] ?? 0
