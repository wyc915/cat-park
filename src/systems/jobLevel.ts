import { NPCS } from '../data/npcs'

/** 打工等級：依上班次數 */
export const JOB_LEVELS = [0, 3, 8, 15, 25]
export const jobLevel = (shifts: number) => JOB_LEVELS.filter((n) => shifts >= n).length
export const nextLevelAt = (shifts: number) => JOB_LEVELS.find((n) => shifts < n)
/** 每升一級，薪水多 10% */
export const payRate = (lv: number) => 1 + (lv - 1) * 0.1
export const UNIFORM_LEVEL = 3
/** 升到 Lv3 拿到的制服 */
export const UNIFORMS: Record<string, string> = { barista: 'hatBarista', cashier: 'neckApron', chef: 'hatChef', bartender: 'neckBartender', baker: 'hatBaker', florist: 'neckFlorist', scooper: 'hatScoop', photographer: 'hatFlash', bathkeeper: 'neckHappi', stargazer: 'hatNightcap' }

/** 熟客：常來店裡的居民（Lv2 起會出現，小費加倍） */
const REGULARS: Record<string, string[]> = {
  barista: ['feifei', 'xiaoxue', 'boshi', 'amo'],
  chef: ['afei', 'panghu', 'doudou', 'mimi'],
  bartender: ['yoruko', 'jianjian', 'nini', 'mumu'],
  baker: ['coco', 'xiaoxue', 'doudou', 'feifei'],
  florist: ['nini', 'amo', 'boshi', 'laoye'],
  scooper: ['nini', 'doudou', 'panghu', 'mimi'],
  photographer: ['nini', 'mimi', 'hana', 'doudou'],
  bathkeeper: ['baibai', 'laoye', 'panghu', 'mumu'],
}
const REGULAR_LINES = ['老樣子，麻煩你了！', '今天也是你在啊，真好。', '你做的特別好喝……不對，特別好吃！', '我是專程來找你的喔。']
export function pickRegular(jobId: string, lv: number) {
  const list = REGULARS[jobId]
  if (!list || lv < 2 || Math.random() > 0.22) return null
  const npc = NPCS[list[Math.floor(Math.random() * list.length)]]
  return { name: `⭐ ${npc.name}`, line: REGULAR_LINES[Math.floor(Math.random() * REGULAR_LINES.length)] }
}
