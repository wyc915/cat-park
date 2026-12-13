import { Color } from 'three'

export type Period = 'dawn' | 'day' | 'dusk' | 'night'

export const PERIOD_LABEL: Record<Period, { name: string; icon: string }> = {
  dawn: { name: '清晨', icon: '🌅' },
  day: { name: '白天', icon: '☀️' },
  dusk: { name: '傍晚', icon: '🌇' },
  night: { name: '夜晚', icon: '🌙' },
}

/** 依裝置所在時區取得目前時間（小時，含小數） */
export function realHour(d = new Date()) {
  return d.getHours() + d.getMinutes() / 60 + d.getSeconds() / 3600
}

export function periodOf(h: number): Period {
  if (h >= 5 && h < 8) return 'dawn'
  if (h >= 8 && h < 16.5) return 'day'
  if (h >= 16.5 && h < 19) return 'dusk'
  return 'night'
}

export function formatHour(h: number) {
  const hh = Math.floor(h) % 24
  const mm = Math.floor((h - Math.floor(h)) * 60)
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`
}

/** 今天的日期字串（本地時區），用來判斷「每天一次」的事件 */
export function todayKey(d = new Date()) {
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`
}

interface Key {
  h: number
  sky: string
  sun: string
  sunI: number
  amb: string
  ambI: number
  fog: string
  lamps: number // 0~1 路燈/窗戶亮度
}

// 一天的光影關鍵影格，之間做漸變
const KEYS: Key[] = [
  { h: 0, sky: '#1d2449', sun: '#7d8cd6', sunI: 0.55, amb: '#7a84c4', ambI: 0.8, fog: '#232a52', lamps: 1 },
  { h: 4.5, sky: '#26305a', sun: '#8a93d6', sunI: 0.55, amb: '#7a84c4', ambI: 0.8, fog: '#2b3360', lamps: 1 },
  { h: 6, sky: '#f3b6a3', sun: '#ffc79a', sunI: 1.0, amb: '#e8b8c8', ambI: 0.7, fog: '#f2c4b4', lamps: 0.4 },
  { h: 8, sky: '#a9d8f2', sun: '#fff1d6', sunI: 1.6, amb: '#dfeaf5', ambI: 0.85, fog: '#c4e4f4', lamps: 0 },
  { h: 12, sky: '#8fcdf2', sun: '#ffffff', sunI: 1.9, amb: '#e6f0fa', ambI: 0.9, fog: '#b8e0f5', lamps: 0 },
  { h: 16, sky: '#a3d1ee', sun: '#fff0d0', sunI: 1.6, amb: '#e8e8f0', ambI: 0.85, fog: '#c4e0f0', lamps: 0 },
  { h: 17.6, sky: '#f5a26b', sun: '#ff9c5a', sunI: 1.3, amb: '#f0b8a0', ambI: 0.7, fog: '#f2ae86', lamps: 0.6 },
  { h: 19, sky: '#5c4a86', sun: '#c48ad6', sunI: 0.6, amb: '#8a78b8', ambI: 0.6, fog: '#5a4a80', lamps: 1 },
  { h: 20.5, sky: '#1f2650', sun: '#7d8cd6', sunI: 0.55, amb: '#7a84c4', ambI: 0.8, fog: '#242b54', lamps: 1 },
  { h: 24, sky: '#1d2449', sun: '#7d8cd6', sunI: 0.55, amb: '#7a84c4', ambI: 0.8, fog: '#232a52', lamps: 1 },
]

export interface Lighting {
  sky: Color
  sun: Color
  sunI: number
  amb: Color
  ambI: number
  fog: Color
  lamps: number
  sunDir: [number, number, number]
}

const ca = new Color()
const cb = new Color()
function mix(a: string, b: string, t: number, out: Color) {
  ca.set(a)
  cb.set(b)
  return out.copy(ca).lerp(cb, t)
}

export function lightingAt(h: number, out?: Lighting): Lighting {
  const o: Lighting = out ?? {
    sky: new Color(), sun: new Color(), amb: new Color(), fog: new Color(),
    sunI: 1, ambI: 1, lamps: 0, sunDir: [1, 1, 1],
  }
  let i = 0
  while (i < KEYS.length - 2 && h >= KEYS[i + 1].h) i++
  const a = KEYS[i]
  const b = KEYS[i + 1]
  const t = Math.min(1, Math.max(0, (h - a.h) / (b.h - a.h)))
  mix(a.sky, b.sky, t, o.sky)
  mix(a.sun, b.sun, t, o.sun)
  mix(a.amb, b.amb, t, o.amb)
  mix(a.fog, b.fog, t, o.fog)
  o.sunI = a.sunI + (b.sunI - a.sunI) * t
  o.ambI = a.ambI + (b.ambI - a.ambI) * t
  o.lamps = a.lamps + (b.lamps - a.lamps) * t
  // 太陽從東（左）升到西（右）；夜晚用月光，固定在高處
  const dayT = (h - 6) / 13 // 6:00 → 0, 19:00 → 1
  if (dayT >= 0 && dayT <= 1) {
    const ang = dayT * Math.PI
    o.sunDir = [-Math.cos(ang) * 10, 4 + Math.sin(ang) * 10, 6]
  } else {
    o.sunDir = [4, 12, 8]
  }
  return o
}
