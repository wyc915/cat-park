import { useEffect, useState } from 'react'
import { useGame } from '../store/game'
import { useUi } from '../store/ui'
import { sfx } from '../systems/audio'
import { capturePhoto } from '../systems/capture'
import { snapZoom, useZoom } from '../systems/zoom'
import { act } from '../systems/playerAction'
import { buildingOf } from '../data/buildings'

const POSES = [
  { id: 'stand', label: '站好' },
  { id: 'sit', label: '坐下' },
  { id: 'sleep', label: '趴著' },
] as const

/** 拍照模式：藏起介面，選姿勢、拉近鏡頭，拍一張有相框的照片 */
export function PhotoMode() {
  const [pose, setPose] = useState<'stand' | 'sit' | 'sleep'>(act.photoPose ?? 'stand')
  const [look, setLook] = useState(act.lookAtCam)
  const zoom = useZoom((s) => s.photo)
  const setZoom = useZoom((s) => s.setZoom)
  const [shot, setShot] = useState<string | null>(null)
  const [flash, setFlash] = useState(0)

  // 每次進入拍照都從原始鏡位開始，離開後主畫面的鏡位不受影響
  useEffect(() => setZoom('photo', 0), [setZoom])

  const exit = () => {
    act.photoPose = null
    act.lookAtCam = false
    useUi.getState().setPhoto(false)
  }
  const choosePose = (p: typeof pose) => {
    act.photoPose = p
    setPose(p)
  }
  const shoot = () => {
    const name = useGame.getState().profile?.name ?? ''
    const scene = useUi.getState().scene
    const place = scene === 'world' ? '貓咪小鎮' : scene === 'raceway' ? '賽車島' : buildingOf(scene)?.name ?? '我的家'
    const d = new Date()
    const date = `${d.getFullYear()}/${d.getMonth() + 1}/${d.getDate()}`
    const url = capturePhoto(`${name}・${place}・${date}`)
    sfx('scan')
    setFlash((f) => f + 1)
    if (url) setTimeout(() => setShot(url), 250)
  }

  if (shot) {
    const d = new Date()
    const file = `cat-town-${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}-${String(d.getHours()).padStart(2, '0')}${String(d.getMinutes()).padStart(2, '0')}.png`
    return (
      <div className="backdrop" onPointerDown={(e) => e.target === e.currentTarget && setShot(null)}>
        <div className="sheet wide photo-preview">
          <img src={shot} alt="拍好的照片" />
          <p className="muted center">手機可以長按照片儲存</p>
          <div className="row">
            <a className="btn primary grow" href={shot} download={file}>💾 儲存照片</a>
            <button className="btn grow" onClick={() => setShot(null)}>再拍一張</button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="hud photo">
      {flash > 0 && <div key={flash} className="photo-flash" />}
      <div className="photo-frame" />
      <div className="photo-bar card">
        <div className="chips">
          {POSES.map((p) => (
            <button key={p.id} className={`chip small ${pose === p.id ? 'on' : ''}`} onClick={() => choosePose(p.id)}>{p.label}</button>
          ))}
          <button
            className={`chip small ${look ? 'on' : ''}`}
            onClick={() => {
              act.lookAtCam = !look
              setLook(!look)
            }}
          >
            看鏡頭
          </button>
        </div>
        <label className="photo-zoom">
          🔍
          <input
            type="range" min={-1} max={1} step={0.01} value={zoom} aria-label="鏡頭遠近"
            onChange={(e) => setZoom('photo', snapZoom(Number(e.target.value)))}
          />
        </label>
        <div className="row">
          <button className="btn grow" onClick={exit}>✕ 結束</button>
          <button className="btn primary grow shutter" onClick={shoot}>📷 拍照</button>
        </div>
      </div>
    </div>
  )
}
