import { periodOf, type Period } from './time'

/**
 * 全部用 WebAudio 即時合成：不需要任何音檔。
 * - sfx()：短音效
 * - 背景音樂：依時段換調性與速度的輕柔自動作曲
 */
let ctx: AudioContext | null = null
let bgmGain: GainNode
let sfxGain: GainNode
let vol = { bgm: 0.5, sfx: 0.7 }
let getHour: () => number = () => 12

export function setVolumes(bgm: number, sfx: number) {
  vol = { bgm, sfx }
  if (!ctx) return
  bgmGain.gain.setTargetAtTime(bgm * 0.22, ctx.currentTime, 0.2)
  sfxGain.gain.setTargetAtTime(sfx * 0.5, ctx.currentTime, 0.05)
}

export function initAudio(hourGetter: () => number) {
  getHour = hourGetter
  if (ctx) return
  const start = () => {
    if (ctx) return
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
    ctx = new AC()
    bgmGain = ctx.createGain()
    sfxGain = ctx.createGain()
    // 簡單殘響：延遲回授
    const delay = ctx.createDelay()
    delay.delayTime.value = 0.28
    const fb = ctx.createGain()
    fb.gain.value = 0.28
    const lp = ctx.createBiquadFilter()
    lp.type = 'lowpass'
    lp.frequency.value = 2200
    bgmGain.connect(lp)
    lp.connect(ctx.destination)
    lp.connect(delay)
    delay.connect(fb)
    fb.connect(delay)
    delay.connect(ctx.destination)
    sfxGain.connect(ctx.destination)
    setVolumes(vol.bgm, vol.sfx)
    startBgm()
    window.removeEventListener('pointerdown', start)
    window.removeEventListener('keydown', start)
  }
  window.addEventListener('pointerdown', start)
  window.addEventListener('keydown', start)
}

function tone(freq: number, t: number, dur: number, type: OscillatorType, gain: number, dest: AudioNode, glideTo?: number) {
  if (!ctx) return
  const o = ctx.createOscillator()
  const g = ctx.createGain()
  o.type = type
  o.frequency.setValueAtTime(freq, t)
  if (glideTo) o.frequency.exponentialRampToValueAtTime(glideTo, t + dur)
  g.gain.setValueAtTime(0.0001, t)
  g.gain.exponentialRampToValueAtTime(gain, t + 0.015)
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
  o.connect(g)
  g.connect(dest)
  o.start(t)
  o.stop(t + dur + 0.05)
}

function noise(t: number, dur: number, gain: number, freq: number) {
  if (!ctx) return
  const len = Math.floor(ctx.sampleRate * dur)
  const buf = ctx.createBuffer(1, len, ctx.sampleRate)
  const d = buf.getChannelData(0)
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len)
  const src = ctx.createBufferSource()
  src.buffer = buf
  const f = ctx.createBiquadFilter()
  f.type = 'bandpass'
  f.frequency.value = freq
  const g = ctx.createGain()
  g.gain.value = gain
  src.connect(f)
  f.connect(g)
  g.connect(sfxGain)
  src.start(t)
}

export type Sfx = 'click' | 'coin' | 'buy' | 'splash' | 'bite' | 'catch' | 'fail' | 'meow' | 'door' | 'pour' | 'ding' | 'sparkle' | 'scan' | 'place'

export function sfx(name: Sfx) {
  if (!ctx || vol.sfx <= 0) return
  const t = ctx.currentTime
  const d = sfxGain
  switch (name) {
    case 'click': tone(880, t, 0.06, 'triangle', 0.25, d); break
    case 'place': tone(330, t, 0.1, 'triangle', 0.4, d); tone(495, t + 0.06, 0.12, 'triangle', 0.3, d); break
    case 'scan': tone(1568, t, 0.08, 'square', 0.12, d); break
    case 'coin': tone(988, t, 0.08, 'square', 0.15, d); tone(1319, t + 0.07, 0.25, 'square', 0.15, d); break
    case 'buy': tone(659, t, 0.1, 'triangle', 0.35, d); tone(880, t + 0.08, 0.1, 'triangle', 0.35, d); tone(1175, t + 0.16, 0.2, 'triangle', 0.3, d); break
    case 'ding': tone(1319, t, 0.5, 'sine', 0.35, d); break
    case 'sparkle': [1568, 2093, 2637].forEach((f, i) => tone(f, t + i * 0.07, 0.3, 'sine', 0.2, d)); break
    case 'splash': noise(t, 0.35, 0.8, 900); break
    case 'pour': noise(t, 0.25, 0.4, 2200); break
    case 'bite': tone(440, t, 0.08, 'square', 0.2, d); tone(440, t + 0.12, 0.08, 'square', 0.2, d); break
    case 'catch': [523, 659, 784, 1047].forEach((f, i) => tone(f, t + i * 0.08, 0.25, 'triangle', 0.3, d)); break
    case 'fail': tone(392, t, 0.18, 'triangle', 0.3, d, 262); break
    case 'door': tone(220, t, 0.12, 'sine', 0.4, d); tone(330, t + 0.1, 0.15, 'sine', 0.3, d); break
    case 'meow': {
      const base = 600 + Math.random() * 200
      tone(base, t, 0.35, 'sawtooth', 0.08, d, base * 1.4)
      tone(base * 1.4, t + 0.12, 0.3, 'sine', 0.12, d, base * 0.8)
      break
    }
  }
}

// ---------- 背景音樂 ----------
const SCALES: Record<Period, { root: number; steps: number[]; bpm: number; wave: OscillatorType }> = {
  dawn: { root: 69, steps: [0, 2, 4, 7, 9, 12, 14], bpm: 78, wave: 'sine' }, // A 大調五聲
  day: { root: 72, steps: [0, 2, 4, 7, 9, 12, 14, 16], bpm: 96, wave: 'triangle' }, // C 大調五聲
  dusk: { root: 65, steps: [0, 2, 4, 7, 9, 12, 14], bpm: 84, wave: 'triangle' }, // F 大調五聲
  night: { root: 69, steps: [0, 3, 5, 7, 10, 12, 15], bpm: 66, wave: 'sine' }, // A 小調五聲
}
const midi = (n: number) => 440 * Math.pow(2, (n - 69) / 12)

let nextTime = 0
let step = 0
let idx = 2
function startBgm() {
  if (!ctx) return
  nextTime = ctx.currentTime + 0.2
  const loop = () => {
    if (!ctx) return
    while (nextTime < ctx.currentTime + 0.5) scheduleStep()
  }
  setInterval(loop, 120)
}

function scheduleStep() {
  if (!ctx) return
  const p = periodOf(getHour())
  const s = SCALES[p]
  const beat = 60 / s.bpm / 2 // 八分音符
  const bar = step % 16
  // 低音：每小節第一拍與第九拍
  if (bar === 0 || bar === 8) {
    const prog = [0, 5, 3, 4][Math.floor(step / 16) % 4]
    const bassNote = s.root - 24 + [0, 7, 5, 7][prog % 4]
    tone(midi(bassNote), nextTime, beat * 7, 'sine', 0.5, bgmGain)
    tone(midi(bassNote + 12 + (p === 'night' ? 3 : 4)), nextTime, beat * 7, 'sine', 0.12, bgmGain)
  }
  // 旋律：隨機漫步，有時休止
  if (Math.random() < (p === 'night' ? 0.4 : 0.6) && bar % 2 === 0) {
    idx = Math.max(0, Math.min(s.steps.length - 1, idx + Math.floor(Math.random() * 5) - 2))
    tone(midi(s.root + s.steps[idx]), nextTime, beat * (Math.random() < 0.3 ? 3 : 1.6), s.wave, 0.28, bgmGain)
  }
  // 小點綴
  if (bar === 14 && Math.random() < 0.5) tone(midi(s.root + 24 + s.steps[Math.floor(Math.random() * 4)]), nextTime, beat * 2, 'sine', 0.08, bgmGain)
  nextTime += beat
  step++
}
