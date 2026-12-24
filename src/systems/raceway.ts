// 賽車島：單圈計時與居民大賽的狀態、倒數、名次、獎勵
import { create } from 'zustand'
import { carOf, type CarId } from '../data/cars'
import { NPCS } from '../data/npcs'
import { levelOf, rewardOf, type LevelId } from '../data/raceLevels'
import { STAGE_YAW, kioskFront, podiumFront } from '../data/raceway'
import { bestKey, bestOf } from '../data/tracks'
import { prizeKey, prizeOf, type Prize } from '../data/trophies'
import { useGame } from '../store/game'
import { useUi } from '../store/ui'
import { engine, raceMusic, sfx } from './audio'
import { input } from './input'
import { CARS, GRID_BACK, gridKart, stepKart } from './kart'
import { createLap, startLap, updateLap } from './lapTimer'
import { RACE_LAPS, finalTime, lapOf, makeField, standings, stepField, type Racer } from './raceField'
import { ghostAt, loadGhost, recordGhost, saveGhost, type GhostPath } from './raceGhost'
import { TRACK, TRACK_ID, setTrack } from './raceTrack'

/** 卡丁車顏色：玩家在櫃台選一個，居民用其餘的 */
export const KART_COLORS = ['#f6a9b8', '#a9cdf0', '#ffd08a', '#a9dcc9', '#cdb4ee', '#f2857c', '#fff0c9', '#9fd47f']

export interface RaceResult {
  level: LevelId
  pos: number
  reward: number
  prize: Prize | null // 第一次在這條賽道、這個難度拿冠軍的獎牌或獎盃
  table: { id: string; no: number; time: number }[]
}
interface RaceState {
  driving: boolean
  mode: 'trial' | 'race'
  track: string // 這場（或上一場）比賽的賽道 id
  car: CarId // 這場開哪一款車
  level: LevelId // 居民大賽的難度
  countdown: number // 3、2、1；0 = 已經開跑
  lap: number // 正在跑第幾圈
  pos: number // 目前名次（居民大賽）
  last: number | null // 上一圈（毫秒）
  diff: number | null // 上一圈和當時最佳紀錄的差距（負 = 破紀錄）
  brake: boolean // 手機煞車鈕
  quitting: boolean // 正在問要不要放棄比賽（比賽暫停）
  done: boolean // 已經衝過終點，等頒獎
  result: RaceResult | null // 不是 null = 頒獎畫面
}
const IDLE: Omit<RaceState, 'track' | 'car' | 'level'> = { driving: false, mode: 'trial', countdown: 0, lap: 1, pos: 8, last: null, diff: null, brake: false, quitting: false, done: false, result: null }
export const useRace = create<RaceState>(() => ({ ...IDLE, track: TRACK_ID, car: 'kart', level: 'easy' }))

/** 每幀變動的資料（不觸發 React 重繪）；time 是比賽時鐘，開視窗時會暫停 */
export const race = {
  kart: gridKart(),
  lap: createLap(TRACK.length),
  time: 0,
  wait: 0,
  live: false, // 這一幀有沒有在跑（開視窗、詢問放棄時是 false）
  field: [] as Racer[],
  ghost: null as GhostPath | null,
  path: [] as GhostPath,
  ending: 0,
  pending: null as RaceResult | null,
}

/** 會來參賽或看比賽的居民（旅行商人不算） */
const LOCALS = Object.values(NPCS).filter((n) => !n.visitDays)
export function pickLocals(n: number, skip: string[] = []) {
  const pool = LOCALS.filter((r) => !skip.includes(r.id))
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[pool[i], pool[j]] = [pool[j], pool[i]]
  }
  return pool.slice(0, n)
}

/** 進比賽空間時車子停的位置（場景切換用；實際位置由 race.kart 決定） */
const gridSpawn = (): [number, number, number] => [race.kart.x, race.kart.z, race.kart.yaw]

function begin(mode: RaceState['mode']) {
  race.lap = createLap(TRACK.length)
  race.time = 0
  race.wait = 3
  race.path = []
  race.ending = 0
  race.pending = null
  input.target = null
  useUi.setState({ nearby: null, modal: null })
  useRace.setState({ ...IDLE, mode, track: TRACK_ID, driving: true, countdown: 3 })
  sfx('beep')
  raceMusic(mode)
  // 已經在比賽空間（再跑一次）就不用換場景；倒數會等淡入完成才開始
  if (useUi.getState().scene !== 'circuit') useUi.getState().goTo('circuit', gridSpawn())
}

export function startTrial(track: string) {
  const g = useGame.getState()
  setTrack(track)
  const car = carOf(g.settings.raceCar)
  useRace.setState({ car })
  race.kart = gridKart(GRID_BACK, 0, CARS[car])
  race.field = []
  race.ghost = g.settings.raceGhost === false ? null : loadGhost(TRACK_ID, car, bestOf(g.stats, TRACK_ID, car))
  begin('trial')
}

export function startRace(track: string) {
  const { raceCar, raceLevel } = useGame.getState().settings
  const car = carOf(raceCar)
  const level = levelOf(raceLevel).id
  setTrack(track)
  useRace.setState({ car, level })
  race.field = makeField(pickLocals(7).map(({ id, personality }) => ({ id, personality })), Math.random, level, CARS[car])
  race.kart = race.field[race.field.length - 1].kart
  race.ghost = null
  begin('race')
}

/** 回賽車島時站的地方：報名櫃台前 */
export const KIOSK_SPAWN: [number, number, number] = [kioskFront(2).x, kioskFront(2).z, STAGE_YAW]
/** 下車（或離開頒獎台），回到賽車島的報名櫃台前 */
export function leaveRace() {
  const s = useRace.getState()
  if (!s.driving && !s.result) return
  resetRace()
  const ui = useUi.getState()
  if (ui.scene === 'raceway') useUi.setState({ spawn: KIOSK_SPAWN })
  else ui.goTo('raceway', KIOSK_SPAWN)
}
export function resetRace() {
  engine(null)
  raceMusic(null)
  useRace.setState(IDLE)
}

/** 這一圈已經跑多久（毫秒）；居民大賽是總時間 */
export const lapTime = () => (useRace.getState().mode === 'race' ? (race.pending ? race.pending.table[race.pending.pos - 1].time : race.time * 1000) : race.lap.t0 === null ? 0 : race.time * 1000 - race.lap.t0)

/** 影子車現在的位置 */
export const ghostPose = () => (race.ghost && race.wait <= 0 ? ghostAt(race.ghost, lapTime()) : null)

function controls(brake: boolean) {
  const key = input.keys
  const left = key.has('KeyA') || key.has('ArrowLeft') ? 1 : 0
  const right = key.has('KeyD') || key.has('ArrowRight') ? 1 : 0
  return {
    steer: Math.max(-1, Math.min(1, input.joy.x * 1.25 + right - left)),
    brake: brake || key.has('KeyS') || key.has('ArrowDown') || key.has('Space'),
  }
}

/** 每幀更新 */
export function tickRace(dt: number) {
  race.live = false
  const s = useRace.getState()
  const ui = useUi.getState()
  if (!s.driving) return
  if (ui.modal || ui.fading || s.quitting) return engine(null)
  race.live = true
  engine(Math.abs(race.kart.speed) / race.kart.car.max, s.car === 'formula' ? 1.9 : 1)
  if (race.wait > 0) {
    race.wait -= dt
    const c = Math.max(0, Math.ceil(race.wait))
    if (c !== s.countdown) {
      useRace.setState({ countdown: c })
      sfx(c ? 'beep' : 'go')
    }
    if (race.wait > 0) return
    startLap(race.lap, TRACK.pts[race.kart.i].s, 0)
  }
  race.time += dt
  if (s.mode === 'race') tickField(s, dt)
  else tickTrial(s, dt)
}

function tickTrial(s: RaceState, dt: number) {
  const k = race.kart
  recordGhost(race.path, lapTime(), k)
  stepKart(k, controls(s.brake), dt)
  const done = updateLap(race.lap, TRACK.pts[k.i].s, race.time * 1000)
  if (done === null) return
  const best = bestOf(useGame.getState().stats, TRACK_ID, s.car)
  const cs = Math.round(done / 10)
  const record = !best || cs < best
  if (record) {
    useGame.setState((g) => ({ stats: { ...g.stats, [bestKey(TRACK_ID, s.car)]: cs } }))
    saveGhost(TRACK_ID, s.car, cs, race.path)
    if (useGame.getState().settings.raceGhost !== false) race.ghost = race.path
  }
  race.path = []
  useRace.setState({ lap: s.lap + 1, last: done, diff: best ? (cs - best) * 10 : null })
  sfx(record ? 'catch' : 'ding')
  useUi.getState().showToast(record ? `🏁 新紀錄！${(cs / 100).toFixed(2)} 秒` : `🏁 這一圈 ${(cs / 100).toFixed(2)} 秒`)
}

function tickField(s: RaceState, dt: number) {
  const me = race.field[race.field.length - 1]
  stepField(race.field, controls(s.brake), race.time, dt)
  if (race.pending) {
    // 衝線後讓車子自己滑行一下，再回賽車島上頒獎
    race.ending -= dt
    if (race.ending > 0) return
    const result = race.pending
    resetRace()
    useUi.setState({ toast: null })
    useRace.setState({ result })
    useUi.getState().goTo('raceway', [podiumFront(3).x, podiumFront(3).z, STAGE_YAW - Math.PI])
    sfx('cheer')
    return
  }
  const order = standings(race.field)
  const pos = order.indexOf(me) + 1
  const lap = lapOf(me)
  if (lap > s.lap) {
    sfx(lap === RACE_LAPS ? 'catch' : 'ding')
    sfx('cheer')
    if (lap === RACE_LAPS) raceMusic('final')
    if (lap === RACE_LAPS) useUi.getState().showToast('🏁 最後一圈！')
  }
  if (pos !== s.pos || lap !== s.lap) useRace.setState({ pos, lap })
  if (me.finish !== null) finishRace(order, pos)
}

/** 衝線的當下就結算，之後就算提早離開也拿得到獎勵 */
function finishRace(order: Racer[], pos: number) {
  const g = useGame.getState()
  const level = useRace.getState().level
  const reward = rewardOf(level, pos)
  const won = pos === 1 ? prizeOf(useRace.getState().track, level) : undefined
  const prize = won && !g.stats[prizeKey(won)] ? won : null
  g.addMoney(reward)
  g.bump('raceRuns')
  if (pos === 1) g.bump('raceWins')
  if (prize) {
    g.bump(prizeKey(prize))
    if (prize.kind === 'medal') g.addItem(prize.id)
    else g.addFurniture(prize.id)
  }
  race.pending = { level, pos, reward, prize, table: order.map((r) => ({ id: r.id, no: r.no, time: finalTime(r, race.time) })) }
  race.ending = 2.6
  useRace.setState({ done: true, pos })
  sfx(pos <= 3 ? 'catch' : 'ding')
  sfx('cheer')
}
