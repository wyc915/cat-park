export interface Festival {
  id: string
  key: string
  name: string
  icon: string
  desc: string
  tree?: boolean
  lanterns?: boolean
  fireworks?: boolean // 晚上放煙火
  moon?: boolean // 夜空的大月亮
  contest?: 'fish' | 'bug' // 大賽：當天釣到／抓到的最高價值
  contestId?: string // 大賽每天一場，成績用這個 id 記錄
  gift?: string // 鎮長發的節慶禮物（物品 id、furniture:xxx 或 money:n）
}

interface Rule {
  key: string
  match: (d: Date) => boolean
  make: (d: Date) => Omit<Festival, 'id' | 'key'>
  when: string // 行事曆上的日期說明
}

/** 第 n 個星期 w（0=日）在這個月的哪一天 */
function nthWeekday(y: number, m: number, w: number, n: number) {
  const first = new Date(y, m - 1, 1).getDay()
  return 1 + ((w - first + 7) % 7) + (n - 1) * 7
}
const weekend = (d: Date) => d.getDay() === 0 || d.getDay() === 6

/** 由上往下比對，先符合的優先 */
const RULES: Rule[] = [
  { key: 'countdown', when: '12/31', match: (d) => d.getMonth() === 11 && d.getDate() === 31, make: () => ({ name: '跨年夜', icon: '🎆', desc: '今晚 19 點後廣場會放煙火，一起倒數迎接新年！', tree: true, fireworks: true, gift: 'cake' }) },
  { key: 'winter', when: '12/1–12/30', match: (d) => d.getMonth() === 11, make: () => ({ name: '冬日祭', icon: '🎄', desc: '廣場立起了聖誕樹。去鎮公所找老爺領禮物吧！', tree: true, gift: 'furniture:xmasTree' }) },
  { key: 'newyear', when: '1/1–1/7', match: (d) => d.getMonth() === 0 && d.getDate() <= 7, make: () => ({ name: '新年祭', icon: '🧧', desc: '新年快樂！路上掛起了紅燈籠。去鎮公所領紅包吧！', lanterns: true, gift: 'money:888' }) },
  { key: 'valentine', when: '2/14', match: (d) => d.getMonth() === 1 && d.getDate() === 14, make: () => ({ name: '情人節', icon: '💝', desc: '今天送禮給居民，好感度加倍！', gift: 'pudding' }) },
  { key: 'flower', when: '4/1–4/10', match: (d) => d.getMonth() === 3 && d.getDate() <= 10, make: () => ({ name: '春日花祭', icon: '🌸', desc: '花開滿了小鎮，櫻花瓣隨風飄落。', gift: 'fruit' }) },
  {
    key: 'fishing', when: '每月第 2 個星期六',
    match: (d) => d.getDay() === 6 && d.getDate() === nthWeekday(d.getFullYear(), d.getMonth() + 1, 6, 2),
    make: () => ({ name: '釣魚大賽', icon: '🎣', desc: '今天釣到的魚中，價值最高的那條就是你的成績！傍晚前到鎮公所登記領獎。', contest: 'fish' }),
  },
  {
    key: 'bugoff', when: '6–9 月第 3 個星期六',
    match: (d) => d.getMonth() >= 5 && d.getMonth() <= 8 && d.getDay() === 6 && d.getDate() === nthWeekday(d.getFullYear(), d.getMonth() + 1, 6, 3),
    make: () => ({ name: '捕蟲大賽', icon: '🦋', desc: '今天抓到的蟲中，價值最高的那隻就是你的成績！到鎮公所登記領獎。', contest: 'bug' }),
  },
  { key: 'summer', when: '7–8 月的週末', match: (d) => (d.getMonth() === 6 || d.getMonth() === 7) && weekend(d), make: () => ({ name: '夏日祭', icon: '🏮', desc: '週末夏日祭！晚上有煙火，公園的螢火蟲也特別多。', lanterns: true, fireworks: true, gift: 'hatStraw' }) },
  { key: 'moon', when: '9/15–9/17', match: (d) => d.getMonth() === 8 && d.getDate() >= 15 && d.getDate() <= 17, make: () => ({ name: '賞月祭', icon: '🎑', desc: '今晚的月亮又大又圓。晚上到外面看看吧！', moon: true, lanterns: true, gift: 'biscuit' }) },
  { key: 'halloween', when: '10/25–10/31', match: (d) => d.getMonth() === 9 && d.getDate() >= 25, make: () => ({ name: '萬聖節', icon: '🎃', desc: '南瓜燈點亮了小鎮！', lanterns: true, gift: 'can' }) },
  { key: 'harvest', when: '11 月第 4 個星期四', match: (d) => d.getMonth() === 10 && d.getDay() === 4 && d.getDate() === nthWeekday(d.getFullYear(), 11, 4, 4), make: () => ({ name: '豐收祭', icon: '🌾', desc: '感謝這一年的收穫！今天搖果樹會有好心情。', gift: 'apple' }) },
]

/** 依今天日期決定節慶（跟現實日曆同步） */
export function festivalOf(d = new Date()): Festival | null {
  const hits = RULES.filter((r) => r.match(d)).map((r) => ({ key: r.key, id: `${r.key}-${d.getFullYear()}`, ...r.make(d) }))
  const contest = hits.find((h) => h.contest)
  const base = hits.find((h) => !h.contest)
  if (contest) contest.contestId = `${contest.key}-${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`
  // 大賽和節慶同一天：保留節慶的佈置，加上大賽
  if (contest && base) return { ...base, contest: contest.contest, contestId: contest.contestId, name: `${base.name}・${contest.name}`, desc: `${contest.desc}${base.desc}` }
  return base ?? contest ?? null
}

/** 行事曆：今年每個節慶的日期說明，以及接下來最近的一次 */
export function calendar(from = new Date()) {
  const list = RULES.map((r) => {
    const sample = r.make(from)
    let next: Date | null = null
    for (let i = 0; i < 400 && !next; i++) {
      const d = new Date(from.getFullYear(), from.getMonth(), from.getDate() + i)
      if (r.match(d)) next = d
    }
    return { key: r.key, name: sample.name, icon: sample.icon, when: r.when, next }
  })
  return list.sort((a, b) => (a.next?.getTime() ?? Infinity) - (b.next?.getTime() ?? Infinity))
}
