import { TUTORIAL } from '../systems/tutorial'
import { useEffect, useState } from 'react'
import { MAX_ENERGY, useGame } from '../store/game'
import { triggerInteract, useUi } from '../store/ui'
import { useRace } from '../systems/raceway'
import { useQuestBadge } from './questBadge'
import { PERIOD_LABEL, formatHour, periodOf } from '../systems/time'
import { Joystick } from './Joystick'
import { DecorPanel } from './DecorPanel'
import { PhotoMode } from './PhotoMode'
import { ZoomBar } from './ZoomBar'
import { MiniMap } from './MiniMap'
import { SEASON_LABEL, WEATHER_LABEL } from '../systems/weather'

export function useIsTouch() {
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
  const questBadge = useQuestBadge()
  const unread = useGame((s) => s.mail.some((m) => !m.read))
  const period = PERIOD_LABEL[periodOf(hour)]
  const weather = useUi((s) => s.weather)
  const season = useUi((s) => s.season)
  const photo = useUi((s) => s.photo)
  const orbit = useUi((s) => s.orbit)
  const driving = useRace((s) => s.driving)
  const podium = useRace((s) => !!s.result)
  if (photo) return <PhotoMode />
  if (orbit) return <OrbitBar />
  // 開車時畫面交給 RaceHud，這裡只留搖桿
  if (podium) return null
  if (driving) return <div className="hud">{!modal && touch && <Joystick />}</div>

  return (
    <div className="hud">
      <div className="hud-top">
        <div className="card status">
          <div className="status-name">{profile?.name}</div>
          <div className="status-row">
            <span title="時間">{period.icon} {period.name} {formatHour(hour)}{override !== null && <em className="tag">預覽</em>}</span>
          </div>
          <div className="status-row muted-row">
            <span title="季節與天氣">{SEASON_LABEL[season].icon} {SEASON_LABEL[season].name}・{WEATHER_LABEL[weather].icon} {WEATHER_LABEL[weather].name}</span>
          </div>
          <div className="status-row">
            <span className="money">🐟 {money.toLocaleString()}</span>
            <span className="energy" title="體力">
              ⚡<i className="bar"><i style={{ width: `${(energy / MAX_ENERGY) * 100}%` }} /></i>
              {Math.floor(energy)}
            </span>
          </div>
          <TutorialGoal />
        </div>
        <div className="hud-right">
          <div className="hud-btns">
            {scene === 'home' && (
              <>
                <button className="btn round" onClick={() => useUi.getState().setModal({ kind: 'catalog' })} title="家具型錄">📖</button>
                <button className={`btn round ${decor ? 'on' : ''}`} onClick={() => useUi.getState().setDecor(!decor)} title="佈置模式">🛠️</button>
                <button className="btn round" onClick={() => useUi.getState().setOrbit(true)} title="環繞視角">🔄</button>
              </>
            )}
            <button className="btn round" onClick={() => useUi.getState().setModal({ kind: 'guide' })} title="小鎮說明">🐱</button>
            <button className="btn round badge-wrap" onClick={() => useUi.getState().setModal({ kind: 'quests' })} title="生活指南">📋{questBadge && <i className="badge" />}</button>
            <button className="btn round badge-wrap" onClick={() => useUi.getState().setModal({ kind: 'mailbox' })} title="信箱">✉️{unread && <i className="badge" />}</button>
            <button className="btn round" onClick={() => useUi.getState().setPhoto(true)} title="拍照">📷</button>
            <button className="btn round" onClick={() => useUi.getState().setModal({ kind: 'bag' })} title="背包">🎒</button>
            <button className="btn round" onClick={() => useUi.getState().setModal({ kind: 'settings' })} title="設定">⚙️</button>
          </div>
        </div>
      </div>

      {decor && <DecorPanel />}

      {!decor && (scene === 'world' || scene === 'raceway') && <MiniMap scene={scene} />}
      {!modal && !decor && <ZoomBar />}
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

function TutorialGoal() {
  const step = useGame((s) => s.tutorial)
  if (step < 0 || step >= TUTORIAL.length) return null
  return (
    <div className="tut-goal">
      🧭 新手引導 {step + 1}/{TUTORIAL.length}
      <b>{TUTORIAL[step].goal}</b>
    </div>
  )
}

/** 環繞視角時只留一條提示和返回鈕（Esc 也可以返回） */
function OrbitBar() {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Escape') useUi.getState().setOrbit(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
  return (
    <div className="hud">
      <div className="orbit-bar">
        <span>拖曳旋轉・滾輪或雙指縮放</span>
        <button className="btn" onClick={() => useUi.getState().setOrbit(false)}>返回</button>
      </div>
    </div>
  )
}
