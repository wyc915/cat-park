import { BGMS, bgmOf } from '../data/bgm'
import { periodOf, type Period } from './time'

/**
 * 音效用 WebAudio 即時合成；背景音樂放 public/music 的檔案，讀不到時才改用合成的。
 * - sfx()：短音效
 * - 合成的背景音樂：依時段換調性與速度的輕柔自動作曲
 */
let ctx: AudioContext | null = null
let bgmGain: GainNode
let sfxGain: GainNode
let ambGain: GainNode
let vol = { bgm: 0.5, sfx: 0.7 }
let getHour: () => number = () => 12

/** 開發測試用：網址加上 ?mute 就完全靜音 */
const MUTED = import.meta.env.DEV && typeof location !== 'undefined' && new URLSearchParams(location.search).has('mute')

export function setVolumes(bgm: number, sfx: number) {
  if (MUTED) bgm = sfx = 0
  vol = { bgm, sfx }
  if (!ctx) return
  bgmGain.gain.setTargetAtTime(bgm * 0.22, ctx.currentTime, 0.2)
  sfxGain.gain.setTargetAtTime(sfx * 0.5, ctx.currentTime, 0.05)
  ambGain.gain.setTargetAtTime(sfx * 0.35, ctx.currentTime, 0.2)
  // 賽道配樂開始放之後，小鎮音樂（含讀檔失敗時的合成音樂）才淡出，下載中不會一片安靜
  if (race) bgmGain.gain.setTargetAtTime(0, ctx.currentTime, 0.2)
  musicGain?.gain.setTargetAtTime(race || musicMode === 'off' ? 0 : bgm * 0.55, ctx.currentTime, 0.2)
  race?.gain.gain.setTargetAtTime(bgm * 0.5, ctx.currentTime, 0.2)
}

// ---------- 背景音樂 ----------
let musicGain: GainNode | null = null
let musicEl: HTMLAudioElement | null = null
let town = BGMS[0]
/** 點唱機：normal 原曲、mellow 放慢變低沉（慵懶版）、off 安靜 */
export type MusicMode = 'normal' | 'mellow' | 'off'
let musicMode: MusicMode = 'normal'
export function setMusicMode(m: MusicMode) {
  musicMode = m
  setRate()
  setVolumes(vol.bgm, vol.sfx)
}
function setRate() {
  if (!musicEl) return
  musicEl.preservesPitch = false
  // 換歌重新讀檔時，瀏覽器會改用 defaultPlaybackRate
  musicEl.defaultPlaybackRate = musicEl.playbackRate = musicMode === 'mellow' ? 0.8 : 1
}
// Safari 不一定能播 ogg，那時改用 mp3
const EXT = typeof Audio !== 'undefined' && new Audio().canPlayType('audio/ogg; codecs="vorbis"') ? 'ogg' : 'mp3'
const musicUrl = (name: string, ext = EXT) => `${import.meta.env.BASE_URL}music/${name}.${ext}`

/** 換小鎮的常駐音樂（設定裡選的） */
export function setTownMusic(id: string | undefined) {
  const next = bgmOf(id)
  if (next === town) return
  town = next
  if (!musicEl) return
  synthOn = false
  musicEl.src = musicUrl(town.file)
  setRate()
  keepPlaying()
}

/** 該有聲音卻停住時接著放：瀏覽器擋下自動播放、來電或拔耳機後被系統暫停、分頁切回來 */
function keepPlaying() {
  if (!ctx || document.hidden) return
  if (ctx.state !== 'running' && !MUTED) void ctx.resume().catch(() => {})
  if (!race && musicEl?.paused && !synthOn) void musicEl.play().catch(() => {}) // 被擋下就等下一次觸碰再試
}

// 賽道配樂（CC0，MintoDog）：居民大賽 Fever Stadium、最後一圈是它的加速版、單圈計時 Sunny City。進賽道才下載。
// 整首解碼後用 WebAudio 播，不會被系統單獨暫停，最後一圈自動換歌也不會被手機瀏覽器擋下
export type RaceTune = 'race' | 'final' | 'trial'
const TUNES: Record<RaceTune, string> = { race: 'race', final: 'race-final', trial: 'trial' }
/** 正在放的賽道配樂 */
let race: { gain: GainNode; src: AudioBufferSourceNode } | null = null
let asked = 0 // 第幾次要求換歌：下載完發現已經換別首（或離開）就不放
const loaded = new Map<RaceTune, Promise<AudioBuffer>>()
function loadTune(ac: AudioContext, tune: RaceTune) {
  const had = loaded.get(tune)
  if (had) return had
  const get = async (ext: string) => {
    const res = await fetch(musicUrl(TUNES[tune], ext))
    if (!res.ok) throw new Error(`music ${res.status}`)
    return ac.decodeAudioData(await res.arrayBuffer())
  }
  // 第一種格式讀不到或解不開就換另一種；都失敗就忘掉，下一場再試
  const p = get(EXT).catch(() => get(EXT === 'ogg' ? 'mp3' : 'ogg'))
  loaded.set(tune, p)
  p.catch(() => loaded.get(tune) === p && loaded.delete(tune))
  return p
}
function stopRace() {
  if (!race || !ctx) return
  race.gain.gain.setTargetAtTime(0, ctx.currentTime, 0.25)
  race.src.stop(ctx.currentTime + 1.5)
  race = null
}
/** 換賽道配樂（從頭放）；null = 離開賽道，小鎮音樂從剛才的地方接著放 */
export function raceMusic(tune: RaceTune | null) {
  if (!ctx) return
  const ac = ctx
  const mine = ++asked
  keepPlaying()
  if (!tune) {
    stopRace()
    loaded.clear() // 解碼後的音樂很佔記憶體，離開賽道就放掉
    setVolumes(vol.bgm, vol.sfx)
    keepPlaying()
    return
  }
  // 準備好之前，原本的音樂繼續放；讀不到就一直放原本的
  loadTune(ac, tune).then(
    (buffer) => {
      if (mine !== asked) return
      stopRace()
      const gain = ac.createGain()
      gain.gain.value = 0
      gain.connect(ac.destination)
      const src = ac.createBufferSource()
      src.buffer = buffer
      src.loop = true
      src.connect(gain)
      src.onended = () => gain.disconnect()
      src.start()
      race = { gain, src }
      setVolumes(vol.bgm, vol.sfx)
      setTimeout(() => race && musicEl?.pause(), 1500) // 小鎮音樂淡出後先停著
      if (tune === 'race') void loadTune(ac, 'final').catch(() => {}) // 先備好最後一圈的
    },
    () => {},
  )
}
function startTrack() {
  if (!ctx || !musicGain) return
  const el = new Audio(musicUrl(town.file))
  musicEl = el
  el.loop = true
  setRate()
  // 檔案讀不到時，改回合成的音樂
  el.addEventListener('error', () => {
    synthOn = true
    startBgm()
  })
  ctx.createMediaElementSource(el).connect(musicGain)
  keepPlaying()
  // 分頁切到背景時全部暫停，回來再播
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) return keepPlaying()
    el.pause()
    void ctx?.suspend().catch(() => {})
  })
  // 手機要等手指放開才算「使用者操作」，pointerdown 時還會被擋下，所以每次操作都確認一下
  for (const e of ['pointerup', 'touchend', 'click', 'keydown'] as const) window.addEventListener(e, keepPlaying, { passive: true })
}

export function initAudio(hourGetter: () => number) {
  getHour = hourGetter
  if (ctx) return
  const start = () => {
    if (ctx) return
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
    ctx = new AC()
    if (MUTED) void ctx.suspend()
    // 分頁切到背景時畫面不再更新，引擎聲要自己熄掉；回來後下一幀會重新發動
    document.addEventListener('visibilitychange', () => document.hidden && engine(null))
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
    ambGain = ctx.createGain()
    ambGain.connect(ctx.destination)
    musicGain = ctx.createGain()
    musicGain.connect(ctx.destination)
    setVolumes(vol.bgm, vol.sfx)
    startTrack()
    startAmbient()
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

function noise(t: number, dur: number, gain: number, freq: number, q = 1, dest?: AudioNode) {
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
  f.Q.value = q
  const g = ctx.createGain()
  g.gain.value = gain
  src.connect(f)
  f.connect(g)
  g.connect(dest ?? sfxGain)
  src.start(t)
}

export type Sfx = 'click' | 'press' | 'pay' | 'coin' | 'splash' | 'bite' | 'catch' | 'fail' | 'meow' | 'door' | 'pour' | 'ding' | 'sparkle' | 'scan' | 'place' | 'rustle' | 'knock' | 'pick' | 'thud' | 'craft' | 'boom' | 'beep' | 'go' | 'cheer'

export function sfx(name: Sfx) {
  if (!ctx || vol.sfx <= 0) return
  const t = ctx.currentTime
  const d = sfxGain
  switch (name) {
    case 'click': tone(880, t, 0.06, 'triangle', 0.25, d); break
    case 'place': tone(330, t, 0.1, 'triangle', 0.4, d); tone(495, t + 0.06, 0.12, 'triangle', 0.3, d); break
    case 'scan': tone(1568, t, 0.08, 'square', 0.12, d); break
    case 'coin': tone(988, t, 0.08, 'square', 0.15, d); tone(1319, t + 0.07, 0.25, 'square', 0.15, d); break
    case 'press':
      // 按下軟軟的黏土按鈕：短短一聲「啵」
      tone(300, t, 0.09, 'sine', 0.5, d, 620)
      noise(t, 0.03, 0.3, 1800, 1.5)
      break
    case 'pay':
      // 一把硬幣叮叮噹噹落下，最後收銀機「叮」一聲
      for (let i = 0; i < 6; i++) {
        const f = 2300 + Math.random() * 1300
        const s = t + 0.05 + i * 0.055 + Math.random() * 0.015
        tone(f, s, 0.14, 'sine', 0.16, d)
        tone(f * 1.52, s, 0.09, 'sine', 0.08, d)
        noise(s, 0.025, 0.2, 6200, 3)
      }
      tone(1568, t + 0.42, 0.6, 'sine', 0.26, d)
      tone(2349, t + 0.42, 0.75, 'sine', 0.16, d)
      break
    case 'ding': tone(1319, t, 0.5, 'sine', 0.35, d); break
    case 'sparkle': [1568, 2093, 2637].forEach((f, i) => tone(f, t + i * 0.07, 0.3, 'sine', 0.2, d)); break
    case 'splash': noise(t, 0.35, 0.8, 900); break
    case 'pour': noise(t, 0.25, 0.4, 2200); break
    case 'bite': tone(440, t, 0.08, 'square', 0.2, d); tone(440, t + 0.12, 0.08, 'square', 0.2, d); break
    case 'catch': [523, 659, 784, 1047].forEach((f, i) => tone(f, t + i * 0.08, 0.25, 'triangle', 0.3, d)); break
    case 'fail': tone(392, t, 0.18, 'triangle', 0.3, d, 262); break
    case 'door': tone(220, t, 0.12, 'sine', 0.4, d); tone(330, t + 0.1, 0.15, 'sine', 0.3, d); break
    case 'rustle':
      for (let i = 0; i < 4; i++) noise(t + i * 0.07, 0.12, 0.5, 3000 + Math.random() * 1500, 0.7)
      break
    case 'knock':
      tone(160, t, 0.1, 'sine', 0.6, d, 90)
      noise(t, 0.05, 0.4, 1200, 2)
      break
    case 'pick':
      tone(784, t, 0.07, 'triangle', 0.3, d)
      tone(1175, t + 0.06, 0.12, 'triangle', 0.25, d)
      break
    case 'beep': tone(523, t, 0.22, 'triangle', 0.4, d); break
    case 'go': tone(1047, t, 0.55, 'triangle', 0.4, d); break
    case 'cheer':
      // 看台的掌聲和幾聲喵
      for (let i = 0; i < 14; i++) noise(t + Math.random() * 1.1, 0.05, 0.16, 1400 + Math.random() * 1400, 1.5)
      for (let i = 0; i < 4; i++) {
        const f = 560 + Math.random() * 320
        tone(f, t + i * 0.2, 0.3, 'triangle', 0.09, d, f * 0.7)
      }
      break
    case 'boom':
      tone(90, t, 0.6, 'sine', 0.7, d, 40)
      noise(t, 0.5, 0.5, 400, 0.6)
      for (let i = 0; i < 6; i++) noise(t + 0.25 + i * 0.06, 0.05, 0.15, 3000, 2)
      break
    case 'thud':
      tone(220, t, 0.08, 'sine', 0.35, d, 140)
      break
    case 'craft':
      for (let i = 0; i < 3; i++) {
        tone(260, t + i * 0.16, 0.08, 'sine', 0.5, d, 150)
        noise(t + i * 0.16, 0.05, 0.4, 1500, 2)
      }
      ;[784, 988, 1319].forEach((f, i) => tone(f, t + 0.55 + i * 0.08, 0.25, 'triangle', 0.28, d))
      break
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
let synthOn = false // 音樂檔讀不到，正在放合成的
let synthTimer = 0
function startBgm() {
  if (!ctx || synthTimer) return
  nextTime = ctx.currentTime + 0.2
  const loop = () => {
    if (!ctx) return
    if (!synthOn) return clearInterval(synthTimer), void (synthTimer = 0)
    while (nextTime < ctx.currentTime + 0.5) scheduleStep()
  }
  synthTimer = window.setInterval(loop, 120)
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

/** 星圖打工：第 i 顆星的音（五聲音階往上） */
export function starNote(i: number) {
  if (!ctx || vol.sfx <= 0) return
  tone(midi(72 + [0, 2, 4, 7, 9, 12, 14][i % 7]), ctx.currentTime, 0.35, 'sine', 0.3, sfxGain)
}

// ---------- 貓語（對話逐字的聲音） ----------
/** pitch 約 0.7~1.4；每個字一聲短短的「喵」 */
export function voice(pitch: number, ch: string) {
  if (!ctx || vol.sfx <= 0) return
  const t = ctx.currentTime
  const code = ch.charCodeAt(0)
  const base = 380 * pitch * (1 + ((code % 7) - 3) * 0.05)
  const dur = 0.06 + (code % 3) * 0.012
  tone(base, t, dur, 'triangle', 0.16, sfxGain, base * (code % 2 ? 1.25 : 0.85))
  tone(base * 2.02, t, dur * 0.8, 'sine', 0.05, sfxGain)
}

// ---------- 腳步聲 ----------
// ---------- 卡丁車引擎：低沉柔和的嗡嗡聲，跟著車速變高 ----------
let motor: { a: OscillatorNode; b: OscillatorNode; g: GainNode } | null = null
/** speed 0～1；null = 熄火。pitch：賽車的引擎聲比較高 */
export function engine(speed: number | null, pitch = 1) {
  if (!ctx) return
  if (speed === null) {
    if (!motor) return
    const { a, b, g } = motor
    motor = null
    g.gain.setTargetAtTime(0, ctx.currentTime, 0.08)
    a.stop(ctx.currentTime + 0.5)
    b.stop(ctx.currentTime + 0.5)
    return
  }
  if (!motor) {
    const a = ctx.createOscillator()
    const b = ctx.createOscillator()
    const f = ctx.createBiquadFilter()
    const g = ctx.createGain()
    a.type = 'triangle'
    b.type = 'sawtooth'
    f.type = 'lowpass'
    f.frequency.value = 320
    g.gain.value = 0
    a.connect(f)
    b.connect(f)
    f.connect(g)
    g.connect(sfxGain)
    a.start()
    b.start()
    motor = { a, b, g }
  }
  const t = ctx.currentTime
  motor.a.frequency.setTargetAtTime((62 + speed * 70) * pitch, t, 0.08)
  motor.b.frequency.setTargetAtTime((31 + speed * 35) * pitch, t, 0.08)
  motor.g.gain.setTargetAtTime(0.05 + speed * 0.07, t, 0.1)
}

export type Surface = 'grass' | 'stone' | 'wood'
export function footstep(surface: Surface, run: boolean) {
  if (!ctx || vol.sfx <= 0) return
  const t = ctx.currentTime
  const g = run ? 1.25 : 1
  // 草地：很輕、偏低的沙沙聲（原本太吵）
  if (surface === 'grass') noise(t, 0.05, 0.05 * g, 900 + Math.random() * 300, 0.7)
  else if (surface === 'stone') {
    // 石板路：輕輕的肉球踩地聲（原本太吵）
    noise(t, 0.05, 0.13 * g, 600 + Math.random() * 150, 0.9)
    tone(150 + Math.random() * 20, t, 0.05, 'sine', 0.08 * g, sfxGain)
  } else {
    noise(t, 0.05, 0.22 * g, 700 + Math.random() * 150, 3)
    tone(170 + Math.random() * 30, t, 0.06, 'sine', 0.12 * g, sfxGain)
  }
}

// ---------- 環境音 ----------
/** 由場景設定：是否在戶外、離噴水池多遠 */
export const ambient = { outdoor: false, fountain: 99, weather: 'sunny' as string }
let waterGain: GainNode | null = null
let rainGain: GainNode | null = null

function startAmbient() {
  if (!ctx) return
  // 噴水池：持續的濾波噪音，音量依距離調整
  const len = ctx.sampleRate * 2
  const buf = ctx.createBuffer(1, len, ctx.sampleRate)
  const d = buf.getChannelData(0)
  for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1
  const src = ctx.createBufferSource()
  src.buffer = buf
  src.loop = true
  const f = ctx.createBiquadFilter()
  // 噴水池：低一點、窄一點的頻帶，聽起來是水流而不是一片沙沙聲（太寬會像下雨）
  f.type = 'bandpass'
  f.frequency.value = 650
  f.Q.value = 1.4
  waterGain = ctx.createGain()
  waterGain.gain.value = 0
  src.connect(f)
  f.connect(waterGain)
  waterGain.connect(ambGain)
  src.start()
  // 雨聲：同一段噪音走低通，室內小聲一點
  const rf = ctx.createBiquadFilter()
  rf.type = 'lowpass'
  rf.frequency.value = 1100
  rainGain = ctx.createGain()
  rainGain.gain.value = 0
  src.connect(rf)
  rf.connect(rainGain)
  rainGain.connect(ambGain)

  setInterval(() => {
    if (!ctx || !waterGain || !rainGain) return
    const t = ctx.currentTime
    // 只有走到噴水池旁才聽得到，音量也輕；偶爾加一兩聲水滴
    const near = ambient.outdoor ? Math.max(0, 1 - ambient.fountain / 6) ** 2 : 0
    waterGain.gain.setTargetAtTime(near * (0.16 + Math.random() * 0.06), t, 0.3)
    if (near > 0.15 && !document.hidden && Math.random() < 0.5) {
      const f0 = 700 + Math.random() * 500
      tone(f0, t + Math.random() * 0.2, 0.09, 'sine', 0.05 * near, ambGain!, f0 * 1.6)
    }
    rainGain.gain.setTargetAtTime(ambient.weather === 'rain' ? (ambient.outdoor ? 0.7 : 0.25) : 0, t, 0.8)
    if (ambient.weather === 'rain') return // 下雨天沒有鳥叫蟲鳴
    if (!ambient.outdoor || document.hidden) return
    const p = periodOf(getHour())
    if ((p === 'dawn' || p === 'day') && Math.random() < (p === 'dawn' ? 0.12 : 0.07)) chirp(t)
    if ((p === 'night' || p === 'dusk') && Math.random() < (p === 'night' ? 0.35 : 0.12)) cricket(t)
  }, 250)
}

function chirp(t: number) {
  const base = 2600 + Math.random() * 1600
  const n = 2 + Math.floor(Math.random() * 4)
  for (let i = 0; i < n; i++) {
    const s = t + i * (0.07 + Math.random() * 0.05)
    tone(base * (1 + Math.random() * 0.15), s, 0.06, 'sine', 0.18, ambGain, base * (Math.random() < 0.5 ? 1.35 : 0.8))
  }
}
function cricket(t: number) {
  const f = 4200 + Math.random() * 500
  for (let i = 0; i < 3; i++) tone(f, t + i * 0.045, 0.03, 'square', 0.03, ambGain)
}
