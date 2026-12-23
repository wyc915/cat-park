// 小鎮的常駐背景音樂（設定裡選）。全部是 CC0 授權，來源見 docs/CREDITS.md
export interface Bgm {
  id: string
  name: string
  note: string
  /** public/music/ 底下的檔名（ogg 和 mp3 各一份） */
  file: string
}
export const BGMS: Bgm[] = [
  { id: 'town', name: '小鎮散步', note: '原本的小鎮音樂，輕快鋼琴', file: 'loop-town' },
  { id: 'cozy', name: '午後毛線球', note: '不疾不徐，節奏和原曲最接近', file: 'town-cozy' },
  { id: 'stroll', name: '今天去哪玩', note: '腳步再輕快一點', file: 'town-stroll' },
  { id: 'cider', name: '蘋果汁時光', note: '低音厚實、暖暖的', file: 'town-cider' },
  { id: 'spring', name: '溫泉小鎮', note: '悠閒的度假感', file: 'town-spring' },
  { id: 'catmint', name: '貓薄荷', note: '最安靜，適合放空', file: 'town-catmint' },
]
export const bgmOf = (id: string | undefined) => BGMS.find((b) => b.id === id) ?? BGMS[0]
