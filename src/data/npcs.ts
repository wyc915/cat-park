import type { CatLook } from './cat'
import type { Period } from '../systems/time'

export type Personality = 'gentle' | 'lazy' | 'peppy'

export interface NpcDef {
  id: string
  name: string
  title: string
  personality: Personality
  look: CatLook
  likes: string[] // 喜歡的物品 id
}

export const NPCS: Record<string, NpcDef> = {
  coco: {
    id: 'coco', name: '可可', title: '咖啡廳老闆', personality: 'gentle',
    look: { breed: 'fold', pattern: 'solid', color1: '#6f7b8c', color2: '#6f7b8c', eye: '#e0a526' },
    likes: ['pudding', 'milk'],
  },
  afei: {
    id: 'afei', name: '阿肥', title: '便利商店店長', personality: 'lazy',
    look: { breed: 'mix', pattern: 'tabby', color1: '#e8a05a', color2: '#a8582a', eye: '#6cbf5a' },
    likes: ['can', 'onigiri'],
  },
  xiaoxue: {
    id: 'xiaoxue', name: '小雪', title: '愛散步的鄰居', personality: 'peppy',
    look: { breed: 'longhair', pattern: 'pointed', color1: '#f3e6cc', color2: '#6b4a3a', eye: '#58a6e0' },
    likes: ['biscuit', 'latte'],
  },
}

type Lines = Record<Period, string[]>

const LINES: Record<Personality, Lines> = {
  gentle: {
    dawn: ['早安，{name}。這麼早就起床啦？剛烘好的豆子香味最棒了。', '清晨的光從窗戶灑進來，是我最喜歡的時刻。'],
    day: ['今天想喝點什麼呢？慢慢挑，不急喔。', '店裡最近很忙，如果你願意來幫忙，我會很感激的。', '咖啡的祕訣啊……是心情。心情好，拉花就漂亮。'],
    dusk: ['夕陽好美呢。今天辛苦了，{name}。', '傍晚的咖啡要淡一點，晚上才睡得好。'],
    night: ['夜深了……我在整理吧台，明天見喔。', '晚上別喝咖啡，喝杯熱牛奶吧。'],
  },
  lazy: {
    dawn: ['呼啊……好睏……顧大夜班好累喵……', '早……要買早餐嗎？飯糰剛補貨……呼……'],
    day: ['歡迎光臨～（打哈欠）', '罐罐是全世界最偉大的發明，你同意吧？', '我最大的夢想，就是在冷藏櫃旁邊睡一整天。'],
    dusk: ['傍晚了，等一下要補便當……好麻煩喵。', '你知道嗎，晚上的微波爐特別溫暖。'],
    night: ['半夜還醒著的貓，都是好貓。', '24 小時營業……代表我 24 小時都想睡。'],
  },
  peppy: {
    dawn: ['早安早安！晨跑三圈了！{name} 要一起嗎？', '清晨的露水踩起來涼涼的，超舒服！'],
    day: ['今天天氣超好！我要去追蝴蝶！', '{name}！你知道公園的噴水池會發光嗎？晚上去看！', '咖啡廳的可可姊姊人超好的，你去過了嗎？'],
    dusk: ['夕陽把我的毛染成橘色了耶！好看嗎？', '傍晚散步最舒服了～'],
    night: ['星星好多！我在數有幾顆……1、2、3……', '晚上的路燈好像月亮的小孩喔！'],
  },
}

const FRIEND_LINES: Record<Personality, string[]> = {
  gentle: ['{name}，有你在這個小鎮真好。', '下次休息日，要不要來店裡，我請你喝特調？'],
  lazy: ['你是少數不會吵我睡覺的貓……我喜歡你。', '給你看我的祕密午睡地點……算了，好麻煩。'],
  peppy: ['我們是最好的朋友對吧？對吧！', '{name}～下次一起去探險！'],
}

export function pickLine(npc: NpcDef, period: Period, friendship: number, playerName: string) {
  const pool = [...LINES[npc.personality][period]]
  if (friendship >= 20) pool.push(...FRIEND_LINES[npc.personality])
  const line = pool[Math.floor(Math.random() * pool.length)]
  return line.replaceAll('{name}', playerName)
}

export function friendshipHearts(f: number) {
  const n = Math.min(5, Math.floor(f / 10))
  return '♥'.repeat(n) + '♡'.repeat(5 - n)
}
