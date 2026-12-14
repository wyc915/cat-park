import { ITEMS } from '../data/items'
import { NPCS, type NpcDef } from '../data/npcs'
import { useGame } from '../store/game'
import { dailyPick, seedRand } from './daily'
import { todayKey } from './time'

/** 居民生日 [月, 日] */
export const BIRTHDAYS: Record<string, [number, number]> = {
  coco: [3, 21], afei: [8, 8], xiaoxue: [1, 15], mumu: [10, 3], nini: [5, 20], yoruko: [11, 30], daifuku: [9, 12],
  mimi: [4, 4], feifei: [6, 18], amo: [2, 9], jianjian: [7, 27], laoye: [12, 14], boshi: [12, 2], panghu: [2, 22], doudou: [6, 1], hana: [4, 18], mugi: [9, 23], hakka: [7, 14], shan: [3, 3], baibai: [11, 11], wang: [8, 12], alu: [5, 5], nuan: [1, 26], ayu: [10, 10],
}
export function isBirthday(id: string, d = new Date()) {
  const b = BIRTHDAYS[id]
  return !!b && b[0] === d.getMonth() + 1 && b[1] === d.getDate()
}
export const birthdayNpcs = (d = new Date()) => Object.keys(BIRTHDAYS).filter((id) => isBirthday(id, d))

// ---------------- 居民主動委託 ----------------
/** 居民會請你幫忙找的東西（都是自己採集或抓得到的） */
const WANTS = ['branch', 'stone', 'clay', 'apple', 'orange', 'peach', 'fishSmall', 'fishCrucian', 'fishCarp', 'bugAnt', 'bugPillbug', 'acorn', 'pinecone', 'petal', 'iron']

const ASK: Record<NpcDef['personality'], string> = {
  peppy: '欸欸，{name}！我好想要{item}喔～幫我找一個好不好？拜託拜託！',
  gentle: '{name}，不好意思……如果你有{item}，可以分我一個嗎？我會好好答謝你的。',
  lazy: '呼啊……{name}，我想要{item}，可是懶得自己去找……你有的話給我嘛。',
  smart: '{name}，我正在做一個小研究，需要一個{item}。可以麻煩你嗎？',
  cool: '……{name}，幫我弄一個{item}來。不急，但我會記得你的好。',
}
const THANKS: Record<NpcDef['personality'], string> = {
  peppy: '哇！就是這個！{name}你最棒了！！',
  gentle: '真的幫我找來了……謝謝你，{name}。這是一點心意。',
  lazy: '喔～太好了，這樣我就可以繼續躺著了。謝啦。',
  smart: '完美的樣本！研究可以繼續了，謝謝你。',
  cool: '……謝了。這個收下吧。',
}

/** 今天有委託的居民（只會找已經認識的居民） */
export function requesters(day = todayKey()) {
  const { stats, friendship } = useGame.getState()
  const met = Object.keys(NPCS).filter((id) => id !== 'miaoji').filter((id) => (stats[`met:${id}`] ?? 0) > 0 || (friendship[id] ?? 0) > 0)
  return dailyPick(met, Math.min(2, met.length), 'req', day)
}
export function requestOf(npcId: string, day = todayKey()) {
  const item = WANTS[Math.floor(seedRand(`${day}-want-${npcId}`) * WANTS.length)]
  const reward = 120 + (ITEMS[item].sell ?? 20) * 3
  return { item, reward, key: `req:${day}:${npcId}` }
}
/** 這位居民現在有沒有還沒完成的委託 */
export function openRequest(npcId: string) {
  if (!requesters().includes(npcId)) return null
  const r = requestOf(npcId)
  if ((useGame.getState().stats[r.key] ?? 0) > 0) return null
  return r
}
export function askText(npc: NpcDef, item: string, name: string) {
  return ASK[npc.personality].replaceAll('{item}', `${ITEMS[item].icon}${ITEMS[item].name}`).replaceAll('{name}', name)
}
export function thanksText(npc: NpcDef, name: string) {
  return THANKS[npc.personality].replaceAll('{name}', name)
}

// ---------------- 拜訪居民的家 ----------------
export const VISIT_FRIENDSHIP = 30
export const canVisit = (npcId: string, hour: number) => (useGame.getState().friendship[npcId] ?? 0) >= VISIT_FRIENDSHIP && hour >= 9 && hour < 20 && npcId !== 'laoye' && npcId !== 'miaoji'
