/**
 * 天氣與季節：季節跟現實月份同步（北半球），
 * 天氣用日期當種子決定，每天上午、下午各一種，所有人同一天看到的一樣。
 */
export type Season = 'spring' | 'summer' | 'autumn' | 'winter'
export type Weather = 'sunny' | 'cloudy' | 'rain' | 'snow'

export const SEASON_LABEL: Record<Season, { name: string; icon: string }> = {
  spring: { name: '春', icon: '🌸' },
  summer: { name: '夏', icon: '🌻' },
  autumn: { name: '秋', icon: '🍁' },
  winter: { name: '冬', icon: '⛄' },
}
export const WEATHER_LABEL: Record<Weather, { name: string; icon: string }> = {
  sunny: { name: '晴天', icon: '☀️' },
  cloudy: { name: '多雲', icon: '☁️' },
  rain: { name: '下雨', icon: '🌧️' },
  snow: { name: '下雪', icon: '❄️' },
}

export function seasonOfMonth(m: number): Season {
  if (m >= 3 && m <= 5) return 'spring'
  if (m >= 6 && m <= 8) return 'summer'
  if (m >= 9 && m <= 11) return 'autumn'
  return 'winter'
}
export const seasonOf = (d = new Date()) => seasonOfMonth(d.getMonth() + 1)

function hash(s: string) {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return ((h >>> 0) % 10000) / 10000
}

const ODDS: Record<Season, [Weather, number][]> = {
  spring: [['sunny', 0.5], ['cloudy', 0.25], ['rain', 0.25]],
  summer: [['sunny', 0.58], ['cloudy', 0.14], ['rain', 0.28]],
  autumn: [['sunny', 0.55], ['cloudy', 0.27], ['rain', 0.18]],
  winter: [['sunny', 0.4], ['cloudy', 0.28], ['snow', 0.32]],
}

export function weatherOf(d = new Date(), hour = d.getHours()): Weather {
  const season = seasonOf(d)
  const key = `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}-${hour < 12 ? 'am' : 'pm'}`
  let r = hash(key)
  // 十二月偏愛下雪
  if (d.getMonth() === 11 && r < 0.2) return 'snow'
  for (const [w, p] of ODDS[season]) {
    r -= p
    if (r <= 0) return w
  }
  return 'sunny'
}

/** 下雨或下雪（不適合蝴蝶飛、適合某些魚） */
export const isWet = (w: Weather) => w === 'rain' || w === 'snow'

export type SkyEvent = 'rainbow' | 'meteor' | null
/** 天空特別景象：上午下雨、下午放晴就有彩虹；晴朗的夜晚偶爾有流星雨 */
export function skyEventOf(d = new Date(), hour = d.getHours() + d.getMinutes() / 60): SkyEvent {
  const pm = weatherOf(d, 13)
  if (hour >= 12 && hour < 16.5 && weatherOf(d, 9) === 'rain' && (pm === 'sunny' || pm === 'cloudy')) return 'rainbow'
  // 夜晚算到隔天清晨：凌晨看前一天晚上的天氣
  const night = hour >= 20 ? d : hour < 4 ? new Date(d.getFullYear(), d.getMonth(), d.getDate() - 1) : null
  if (night && weatherOf(night, 20) === 'sunny' && hash(`meteor-${night.toDateString()}`) < 0.22) return 'meteor'
  return null
}
