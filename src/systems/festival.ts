export interface Festival {
  id: string
  name: string
  desc: string
  snow?: boolean
  tree?: boolean
  lanterns?: boolean
  gift: string // 鎮長發的節慶禮物（物品 id 或 furniture:xxx）
}

/** 依今天日期決定節慶（跟現實日曆同步） */
export function festivalOf(d = new Date()): Festival | null {
  const m = d.getMonth() + 1
  const day = d.getDate()
  if (m === 12) return { id: `winter-${d.getFullYear()}`, name: '冬日祭', desc: '廣場立起了聖誕樹，鎮上飄著雪。去鎮公所找老爺領禮物吧！', snow: true, tree: true, gift: 'furniture:xmasTree' }
  if (m === 1 && day <= 7) return { id: `newyear-${d.getFullYear()}`, name: '新年祭', desc: '新年快樂！路上掛起了紅燈籠。去鎮公所領紅包吧！', lanterns: true, snow: true, gift: 'money:888' }
  if (m === 2 && day === 14) return { id: `valentine-${d.getFullYear()}`, name: '情人節', desc: '今天送禮給居民，好感度加倍！', gift: 'pudding' }
  if ((m === 7 || m === 8) && (d.getDay() === 6 || d.getDay() === 0)) return { id: `summer-${d.getFullYear()}-${m}-${day}`, name: '夏日祭', desc: '週末夏日祭！公園的螢火蟲特別多，晚上記得去看看。', lanterns: true, gift: 'hatStraw' }
  if (m === 10 && day >= 25) return { id: `halloween-${d.getFullYear()}`, name: '萬聖節', desc: '南瓜燈點亮了小鎮！', lanterns: true, gift: 'can' }
  if (m === 4 && day <= 10) return { id: `spring-${d.getFullYear()}`, name: '春日花祭', desc: '花開滿了小鎮。', gift: 'fruit' }
  return null
}
