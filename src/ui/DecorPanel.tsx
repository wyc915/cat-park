import { FURNITURE, FLOORS, WALLPAPERS, type FurnitureId } from '../data/furniture'
import { useGame } from '../store/game'
import { useUi } from '../store/ui'
import { canPlace, gridSize, useDecorGhost } from '../scenes/home/homeGrid'
import { confirmPlace } from '../scenes/home/HomeScene'
import { Swatches } from './CreatorPanel'
import { PrizeArt } from './PrizeArt'

export function DecorPanel() {
  const storage = useGame((s) => s.storage)
  const placed = useGame((s) => s.placed)
  const wallpaper = useGame((s) => s.wallpaper)
  const floor = useGame((s) => s.floor)
  const pick = useUi((s) => s.decorPick)
  const selected = useUi((s) => s.decorSelected)
  const ghost = useDecorGhost((s) => s.ghost)
  const rot = useDecorGhost((s) => s.rot)
  const ui = useUi.getState()
  const dg = useDecorGhost.getState()
  const owned = (Object.keys(storage) as FurnitureId[]).filter((k) => (storage[k] ?? 0) > 0)
  const sel = placed.find((p) => p.uid === selected)

  const startNew = (type: FurnitureId) => {
    ui.setDecorSelected(null)
    ui.setDecorPick({ mode: 'new', type })
    dg.setRot(0)
    dg.setGhost({ x: Math.floor(gridSize() / 2) - 1, z: Math.floor(gridSize() / 2) - 1 })
  }

  if (pick) {
    return (
      <div className="decor card">
        <div className="decor-title">把家具放到想要的位置</div>
        <p className="muted">電腦：移動滑鼠後點一下放置。手機：點地板移動預覽，再按「放置」。</p>
        <div className="decor-actions">
          <button className="btn" onClick={() => dg.setRot(((rot + 1) % 4) as 0 | 1 | 2 | 3)}>↻ 旋轉</button>
          <button className="btn primary" disabled={!ghost} onClick={() => confirmPlace()}>✔ 放置</button>
          <button className="btn" onClick={() => { ui.setDecorPick(null); dg.setGhost(null) }}>✖ 取消</button>
        </div>
      </div>
    )
  }

  if (sel) {
    return (
      <div className="decor card">
        <div className="decor-title"><PrizeArt id={sel.type} icon={FURNITURE[sel.type].icon} /> {FURNITURE[sel.type].name}</div>
        <div className="decor-actions">
          <button
            className="btn"
            onClick={() => {
              const r = ((sel.rot + 1) % 4) as 0 | 1 | 2 | 3
              if (canPlace(sel.type, sel.x, sel.z, r, placed, sel.uid)) useGame.getState().updatePlaced(sel.uid, { rot: r })
              else ui.showToast('空間不夠，轉不過去')
            }}
          >↻ 旋轉</button>
          <button className="btn" onClick={() => { ui.setDecorPick({ mode: 'move', uid: sel.uid }); dg.setRot(sel.rot); dg.setGhost({ x: sel.x, z: sel.z }) }}>✥ 移動</button>
          <button className="btn" onClick={() => { useGame.getState().storePlaced(sel.uid); ui.setDecorSelected(null) }}>📦 收起</button>
          <button className="btn" onClick={() => ui.setDecorSelected(null)}>完成</button>
        </div>
      </div>
    )
  }

  return (
    <div className="decor card">
      <div className="decor-title">佈置模式 <button className="btn small" onClick={() => ui.setDecor(false)}>結束佈置</button></div>
      <p className="muted">點房間裡的家具可以旋轉、移動或收起。</p>
      <div className="field-label">收納中的家具</div>
      {owned.length === 0 ? (
        <p className="muted">沒有收納的家具。按 📖 家具型錄購買吧！</p>
      ) : (
        <div className="item-grid">
          {owned.map((k) => (
            <button key={k} className="item" onClick={() => startNew(k)}>
              <span className="item-icon"><PrizeArt id={k} icon={FURNITURE[k].icon} /></span>
              <span>{FURNITURE[k].name}</span>
              <em>×{storage[k]}</em>
            </button>
          ))}
        </div>
      )}
      <div className="field-label">壁紙</div>
      <Swatches value={wallpaper} options={WALLPAPERS} onPick={(h) => useGame.getState().setWallpaper(h)} />
      <div className="field-label">地板</div>
      <Swatches value={floor} options={FLOORS} onPick={(h) => useGame.getState().setFloor(h)} />
    </div>
  )
}
