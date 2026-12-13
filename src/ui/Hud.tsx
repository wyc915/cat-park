import { useEffect, useState } from 'react'
import { MAX_ENERGY, useGame } from '../store/game'
import { triggerInteract, useUi } from '../store/ui'
import { PERIOD_LABEL, formatHour, periodOf } from '../systems/time'
import { Joystick } from './Joystick'
import { DecorPanel } from './DecorPanel'

const SCENE_NAME = { world: '貓貓小鎮', cafe: '貓咪咖啡廳', store: '喵喵便利商店', home: '我的家', creator: '' }

function useIsTouch() {
  const [touch, setTouch] = useState(() => matchMedia('(pointer: coarse)').matches)
  useEffect(() => {
    const on = () => setTouch(true)
    window.addEventListener('touchstart', on, { once: true })
    return () => window.removeEventListener('touchstart', on)
  }, [])
  return touch
}

export function Hud() {
  const profile = useGame((s) => s.profile)
  const money = useGame((s) => s.money)
  const energy = useGame((s) => s.energy)
  const hour = useUi((s) => s.hour)
  const override = useUi((s) => s.hourOverride)
  const scene = useUi((s) => s.scene)
  const nearby = useUi((s) => s.nearby)
  const modal = useUi((s) => s.modal)
  const decor = useUi((s) => s.decor)
  const touch = useIsTouch()
  const period = PERIOD_LABEL[periodOf(hour)]

  return (
    <div className="hud">
      <div className="hud-top">
        <div className="card status">
          <div className="status-name">{profile?.name}</div>
          <div className="status-row">
            <span title="時間">{period.icon} {period.name} {formatHour(hour)}{override !== null && <em className="tag">預覽</em>}</span>
          </div>
          <div className="status-row">
            <span className="money">🐟 {money.toLocaleString()}</span>
            <span className="energy" title="體力">
              ⚡<i className="bar"><i style={{ width: `${(energy / MAX_ENERGY) * 100}%` }} /></i>
              {Math.floor(energy)}
            </span>
          </div>
        </div>
        <div className="hud-right">
          <div className="card place">{SCENE_NAME[scene]}</div>
          <div className="hud-btns">
            {scene === 'home' && (
              <>
                <button className="btn round" onClick={() => useUi.getState().setModal({ kind: 'catalog' })} title="家具型錄">📖</button>
                <button className={`btn round ${decor ? 'on' : ''}`} onClick={() => useUi.getState().setDecor(!decor)} title="佈置模式">🛠️</button>
              </>
            )}
            <button className="btn round" onClick={() => useUi.getState().setModal({ kind: 'bag' })} title="背包">🎒</button>
            <button className="btn round" onClick={() => useUi.getState().setModal({ kind: 'settings' })} title="設定">⚙️</button>
          </div>
        </div>
      </div>

      {decor && <DecorPanel />}

      {!modal && !decor && touch && <Joystick />}
      {!modal && !decor && nearby && (
        <button className="btn interact" onClick={triggerInteract}>
          {nearby.label}
          {!touch && <kbd>E</kbd>}
        </button>
      )}
    </div>
  )
}

export function Toast() {
  const toast = useUi((s) => s.toast)
  if (!toast) return null
  return (
    <div className="toast" key={toast.id}>
      {toast.text}
    </div>
  )
}

export function Fade() {
  const fading = useUi((s) => s.fading)
  return <div className={`fade ${fading ? 'on' : ''}`} />
}
