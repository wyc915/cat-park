import { Suspense, useEffect, type JSX } from 'react'
import { Canvas } from '@react-three/fiber'
import * as THREE from 'three'
import { useGame, requestPersistentStorage } from './store/game'
import { useUi } from './store/ui'
import { installKeyboard } from './systems/input'
import { realHour } from './systems/time'
import { CreatorScene } from './scenes/CreatorScene'
import { WorldScene } from './scenes/WorldScene'
import { CafeScene } from './scenes/interiors/CafeScene'
import { StoreScene } from './scenes/interiors/StoreScene'
import {
  BarScene, BoutiqueScene, FurnitureStoreScene, LibraryScene, MuseumScene, PostScene, RestaurantScene, SalonScene, SupermarketScene, TownhallScene,
} from './scenes/interiors/MoreInteriors'
import { HomeScene } from './scenes/home/HomeScene'
import { initAudio, setVolumes } from './systems/audio'
import { todayKey } from './systems/time'
import { makeDailyMail, makeDailyTasks } from './data/progress'
import type { SceneId } from './store/ui'
import { CreatorPanel } from './ui/CreatorPanel'
import { Fade, Hud, Toast } from './ui/Hud'
import { Modals } from './ui/Modals'

const SCENES: Record<Exclude<SceneId, 'creator'>, () => JSX.Element> = {
  world: WorldScene, cafe: CafeScene, store: StoreScene, home: HomeScene, furniture: FurnitureStoreScene, boutique: BoutiqueScene,
  restaurant: RestaurantScene, bar: BarScene, supermarket: SupermarketScene, post: PostScene, library: LibraryScene, salon: SalonScene,
  townhall: TownhallScene, museum: MuseumScene,
}

/** 換日：產生今天的委託與居民來信 */
function refreshDay() {
  const g = useGame.getState()
  if (!g.profile) return
  const today = todayKey()
  if (g.daily.day !== today) g.setDaily({ day: today, tasks: makeDailyTasks(today, g) })
  if (g.mailDay !== today) {
    if (!g.mailDay) g.addMail({ from: 'laoye', title: '歡迎信', text: '歡迎搬來貓貓小鎮！有空來鎮公所看看佈告欄，大家都需要你的幫忙。附上一點心意。', gift: 'pudding', day: today })
    else for (const m of makeDailyMail(g)) g.addMail({ ...m, day: today })
    g.setMailDay(today)
  }
}

/** 每秒同步一次裝置時間（或除錯用的指定時間） */
function useClock() {
  useEffect(() => {
    const tick = () => {
      const ui = useUi.getState()
      ui.setHour(ui.hourOverride ?? realHour())
      useGame.getState().tickEnergy()
      refreshDay()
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

  // 讀到存檔後，決定要捏貓還是直接進小鎮
  useEffect(() => {
    if (!hydrated) return
    const ui = useUi.getState()
    if (hasProfile && ui.scene === 'creator') useUi.setState({ scene: 'world', spawn: [0, 7.6, 0] })
    if (!hasProfile && ui.scene !== 'creator') useUi.setState({ scene: 'creator' })
  }, [hydrated, hasProfile])

  if (!hydrated) return <div className="loading">🐾 讀取中…</div>

  const isMobile = matchMedia('(pointer: coarse)').matches
  return (
    <div className={`app scene-${scene}`}>
      <Canvas
        shadows
        dpr={[1, isMobile ? 1.5 : 2]}
        camera={{ fov: 38, near: 0.1, far: 120, position: [0, 10, 12] }}
        gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.05 }}
      >
        <Suspense fallback={null}>
          {scene === 'creator' ? <CreatorScene /> : <ActiveScene scene={scene} />}
        </Suspense>
      </Canvas>
      {scene === 'creator' ? <CreatorPanel /> : <Hud />}
      <Modals />
      <Toast />
      <Fade />
    </div>
  )
}

function ActiveScene({ scene }: { scene: Exclude<SceneId, 'creator'> }) {
  const S = SCENES[scene]
  return <S />
}
