import { RunHud } from './ui/RunHud'
import { RaceHud } from './ui/RaceHud'
import { Suspense, lazy, useEffect, useState, type ComponentType, type JSX } from 'react'
import { PerformanceMonitor } from '@react-three/drei'
import { Canvas } from '@react-three/fiber'
import * as THREE from 'three'
import { useGame, requestPersistentStorage } from './store/game'
import { useUi } from './store/ui'
import { installKeyboard } from './systems/input'
import { realHour } from './systems/time'
import { CreatorScene } from './scenes/CreatorScene'
import { WorldScene } from './scenes/WorldScene'
import { useQuality } from './systems/quality'
import { setThreeGetter } from './systems/capture'
import { HomeScene } from './scenes/home/HomeScene'
import { ambient, initAudio, setTownMusic, setVolumes } from './systems/audio'
import { todayKey } from './systems/time'
import { makeDailyMail, makeDailyTasks } from './data/progress'
import type { SceneId } from './store/ui'
import { CreatorPanel } from './ui/CreatorPanel'
import { Fade, Hud, Toast } from './ui/Hud'
import { Modals } from './ui/Modals'
import { SkyFx } from './ui/SkyFx'
import { placeGround } from './store/world'
import { doorSpawn } from './data/buildings'
import { tickTutorial } from './systems/tutorial'

// 較少去的室內場景延後載入，第一次開啟更快
/** 打工店家（模型屋室內） */
const townScene = <K extends string>(name: K) =>
  lazy(() => import('./scenes/interiors/TownShops').then((m) => ({ default: (m as unknown as Record<K, () => JSX.Element>)[name] })))
const shopScene = <K extends string>(name: K) =>
  lazy(() => import('./scenes/interiors/Shops').then((m) => ({ default: (m as unknown as Record<K, () => JSX.Element>)[name] })))
const FurnitureStoreScene = townScene('FurnitureStoreScene')
const BoutiqueScene = townScene('BoutiqueScene')
const RestaurantScene = shopScene('RestaurantScene')
const BarScene = shopScene('BarScene')
const SupermarketScene = townScene('SupermarketScene')
const PostScene = townScene('PostScene')
const LibraryScene = townScene('LibraryScene')
const SalonScene = townScene('SalonScene')
const TownhallScene = townScene('TownhallScene')
const MuseumScene = townScene('MuseumScene')
const FloristScene = shopScene('FloristScene')
const BakeryScene = shopScene('BakeryScene')
const SweetsScene = shopScene('SweetsScene')
const CafeScene = shopScene('CafeScene')
const StoreScene = shopScene('StoreScene')
const PhotoScene = shopScene('PhotoScene')
const ClinicScene = townScene('ClinicScene')
const ObservatoryScene = shopScene('ObservatoryScene')
const GreenhouseScene = townScene('GreenhouseScene')
const BathScene = shopScene('BathScene')
const TackleScene = townScene('TackleScene')
const VisitScene = lazy(() => import('./scenes/interiors/VisitScene').then((m) => ({ default: m.VisitScene })))

const RacewayScene = lazy(() => import('./scenes/raceway/RacewayScene').then((m) => ({ default: m.RacewayScene })))
const CircuitScene = lazy(() => import('./scenes/raceway/CircuitScene').then((m) => ({ default: m.CircuitScene })))

const SCENES: Record<Exclude<SceneId, 'creator'>, ComponentType> = {
  world: WorldScene, cafe: CafeScene, store: StoreScene, home: HomeScene, furniture: FurnitureStoreScene, boutique: BoutiqueScene,
  restaurant: RestaurantScene, bar: BarScene, supermarket: SupermarketScene, post: PostScene, library: LibraryScene, salon: SalonScene,
  townhall: TownhallScene, museum: MuseumScene, visit: VisitScene, florist: FloristScene, bakery: BakeryScene, sweets: SweetsScene,
  photo: PhotoScene, clinic: ClinicScene, observatory: ObservatoryScene, greenhouse: GreenhouseScene, bath: BathScene, tackle: TackleScene, raceway: RacewayScene, circuit: CircuitScene,
}

import { birthdayNpcs } from './systems/residents'
import { NPCS } from './data/npcs'

/** 換日：產生今天的委託與居民來信 */
function refreshDay() {
  const g = useGame.getState()
  if (!g.profile) return
  const today = todayKey()
  if (g.daily.day !== today) g.setDaily({ day: today, tasks: makeDailyTasks(today, g) })
  if (g.mailDay !== today) {
    if (!g.mailDay) g.addMail({ from: 'laoye', title: '歡迎信', text: '歡迎搬來貓咪小鎮！有空來鎮公所看看佈告欄，大家都需要你的幫忙。附上一點心意。', gift: 'pudding', day: today })
    else for (const m of makeDailyMail(g)) g.addMail({ ...m, day: today })
    for (const id of birthdayNpcs()) {
      const n = NPCS[id]
      g.addMail({ from: 'laoye', title: `今天是${n.name}的生日`, text: `今天是${n.name}的生日！找到${n.name}的話，送份禮物祝他生日快樂吧，他一定會很高興的。（生日當天送禮，好感度加倍）`, day: today })
    }
    g.setMailDay(today)
  }
  // 昨晚許的願：早上家門口出現星星碎片
  if (g.pendingStars > 0 && g.starDay !== todayKey(new Date(Date.now() - 4 * 3600_000)) && new Date().getHours() >= 5) {
    const n = g.pendingStars
    const [hx, hz] = doorSpawn('home')
    for (let i = 0; i < n; i++) placeGround('starPiece', hx - 0.7 + i * 0.7, hz)
    useGame.setState({ pendingStars: 0 })
  }
}

/** 每秒同步一次裝置時間（或除錯用的指定時間） */
function useClock() {
  useEffect(() => {
    const tick = () => {
      const ui = useUi.getState()
      ui.setHour(ui.hourOverride ?? realHour())
      useUi.getState().refreshWeather()
      ambient.weather = useUi.getState().weather
      useGame.getState().tickEnergy()
      refreshDay()
      tickTutorial()
    }
    tick()
    const id = setInterval(tick, 1000)
    const unsub = useUi.subscribe((s, p) => s.hourOverride !== p.hourOverride && tick())
    return () => {
      clearInterval(id)
      unsub()
    }
  }, [])
}

export default function App() {
  const hydrated = useGame((s) => s.hydrated)
  const hasProfile = useGame((s) => !!s.profile)
  const scene = useUi((s) => s.scene)
  const quality = useQuality()
  const auto = useGame((s) => (s.settings.quality ?? 'auto') === 'auto')
  const [dprCap, setDprCap] = useState(quality.dpr[1])
  useEffect(() => setDprCap(quality.dpr[1]), [quality.dpr])
  useClock()

  useEffect(() => {
    installKeyboard()
    requestPersistentStorage()
    initAudio(() => useUi.getState().hour)
  }, [])

  useEffect(() => {
    if (!hydrated) return
    const st = useGame.getState().settings
    setVolumes(st.bgm, st.sfx)
  }, [hydrated])

  const bgmTrack = useGame((s) => s.settings.bgmTrack)
  useEffect(() => {
    if (hydrated) setTownMusic(bgmTrack)
  }, [hydrated, bgmTrack])

  // 讀到存檔後，決定要捏貓還是直接進小鎮
  useEffect(() => {
    if (!hydrated) return
    const ui = useUi.getState()
    if (hasProfile && ui.scene === 'creator') useUi.setState({ scene: 'world', spawn: [0, 7.6, 0] })
    if (!hasProfile && ui.scene !== 'creator') useUi.setState({ scene: 'creator' })
  }, [hydrated, hasProfile])

  if (!hydrated) return <div className="loading">🐾 讀取中…</div>

  return (
    <div className={`app scene-${scene}`}>
      <Canvas
        shadows="percentage"
        dpr={[quality.dpr[0], dprCap]}
        camera={{ fov: 38, near: 0.1, far: 120, position: [0, 10, 12] }}
        gl={{ antialias: true, toneMapping: THREE.NeutralToneMapping, toneMappingExposure: 1.05 }}
        onCreated={({ gl, scene, get }) => {
          setThreeGetter(get)
          if (import.meta.env.DEV) Object.assign(window, { __gl: gl, __scene: scene, __three: get })
        }}
      >
        {auto && (
          // 自動畫質：掉幀時降低解析度，順暢時再慢慢拉回來
          <PerformanceMonitor
            onDecline={() => setDprCap((d) => Math.max(quality.dpr[0], +(d - 0.25).toFixed(2)))}
            onIncline={() => setDprCap((d) => Math.min(quality.dpr[1], +(d + 0.25).toFixed(2)))}
          />
        )}
        <Suspense fallback={null}>
          {scene === 'creator' ? <CreatorScene /> : <ActiveScene scene={scene} />}
        </Suspense>
      </Canvas>
      {scene === 'creator' ? <CreatorPanel /> : <Hud />}
      {scene === 'world' && <RunHud />}
      {(scene === 'raceway' || scene === 'circuit') && <RaceHud />}
      <Modals />
      <SkyFx />
      <Toast />
      <Fade />
    </div>
  )
}

function ActiveScene({ scene }: { scene: Exclude<SceneId, 'creator'> }) {
  const S = SCENES[scene]
  return <S />
}
