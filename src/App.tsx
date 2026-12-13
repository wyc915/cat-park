import { Suspense, useEffect } from 'react'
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
import { HomeScene } from './scenes/home/HomeScene'
import { CreatorPanel } from './ui/CreatorPanel'
import { Fade, Hud, Toast } from './ui/Hud'
import { Modals } from './ui/Modals'

/** 每秒同步一次裝置時間（或除錯用的指定時間） */
function useClock() {
  useEffect(() => {
    const tick = () => {
      const ui = useUi.getState()
      ui.setHour(ui.hourOverride ?? realHour())
      useGame.getState().tickEnergy()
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
  }, [])

  // 讀到存檔後，決定要捏貓還是直接進小鎮
  useEffect(() => {
    if (!hydrated) return
    const ui = useUi.getState()
    if (hasProfile && ui.scene === 'creator') useUi.setState({ scene: 'world', spawn: [0, 5.5, 0] })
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
          {scene === 'creator' && <CreatorScene />}
          {scene === 'world' && <WorldScene />}
          {scene === 'cafe' && <CafeScene />}
          {scene === 'store' && <StoreScene />}
          {scene === 'home' && <HomeScene />}
        </Suspense>
      </Canvas>
      {scene === 'creator' ? <CreatorPanel /> : <Hud />}
      <Modals />
      <Toast />
      <Fade />
    </div>
  )
}
