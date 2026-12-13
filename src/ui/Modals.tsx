import { useRef, useState, type ReactNode } from 'react'
import { CATALOG_ORDER, FURNITURE } from '../data/furniture'
import { ITEMS, STORE_STOCK } from '../data/items'
import { NPCS, friendshipHearts } from '../data/npcs'
import { useGame } from '../store/game'
import { useUi } from '../store/ui'
import { openNpcDialog } from '../systems/npc'
import { formatHour } from '../systems/time'
import { BaristaGame } from './BaristaGame'

function Sheet({ title, children, onClose, wide }: { title: ReactNode; children: ReactNode; onClose?: () => void; wide?: boolean }) {
  const close = onClose ?? (() => useUi.getState().setModal(null))
  return (
    <div className="backdrop" onPointerDown={(e) => e.target === e.currentTarget && close()}>
      <div className={`sheet ${wide ? 'wide' : ''}`}>
        <div className="sheet-head">
          <h2>{title}</h2>
          <button className="btn round small" onClick={close} aria-label="關閉">✕</button>
        </div>
        <div className="sheet-body">{children}</div>
      </div>
    </div>
  )
}

export function Modals() {
  const modal = useUi((s) => s.modal)
  if (!modal) return null
  switch (modal.kind) {
    case 'message':
      return (
        <Sheet title={modal.title}>
          <p className="prose">{modal.text}</p>
          <button className="btn primary" onClick={() => useUi.getState().setModal(null)}>好</button>
        </Sheet>
      )
    case 'dialog':
      return <NpcDialog npcId={modal.npcId} text={modal.text} />
    case 'gift':
      return <GiftPicker npcId={modal.npcId} />
    case 'shop':
      return <Shop shopId={modal.shopId} />
    case 'bag':
      return <Bag />
    case 'catalog':
      return <Catalog />
    case 'settings':
      return <Settings />
    case 'barista':
      return <BaristaGame />
  }
}

function NpcDialog({ npcId, text }: { npcId: string; text: string }) {
  const npc = NPCS[npcId]
  const f = useGame((s) => s.friendship[npcId] ?? 0)
  const ui = useUi.getState()
  return (
    <div className="dialog-wrap" onPointerDown={(e) => e.target === e.currentTarget && ui.setModal(null)}>
      <div className="dialog">
        <div className="dialog-name">
          {npc.name}
          <small>{npc.title}</small>
          <span className="hearts">{friendshipHearts(f)}</span>
        </div>
        <p className="dialog-text">{text}</p>
        <div className="dialog-options">
          <button className="btn" onClick={() => openNpcDialog(npcId)}>💬 聊天</button>
          <button className="btn" onClick={() => ui.setModal({ kind: 'gift', npcId })}>🎁 送禮</button>
          {npcId === 'coco' && (
            <>
              <button className="btn" onClick={() => ui.setModal({ kind: 'shop', shopId: 'cafe' })}>☕ 點飲料</button>
              <button className="btn primary" onClick={startBarista}>💼 打工：咖啡師</button>
            </>
          )}
          {npcId === 'afei' && (
            <>
              <button className="btn" onClick={() => ui.setModal({ kind: 'shop', shopId: 'store' })}>🛒 買東西</button>
              <button className="btn" onClick={() => ui.setModal({ kind: 'message', title: '收銀員招募中', text: '阿肥：「收銀員的工作……下個版本再說吧……（呼）」' })}>🧾 打工：收銀員</button>
            </>
          )}
          <button className="btn" onClick={() => ui.setModal(null)}>👋 再見</button>
        </div>
      </div>
    </div>
  )
}

const BARISTA_COST = 20
function startBarista() {
  const ui = useUi.getState()
  const h = ui.hour
  if (h >= 19.5) return ui.setModal({ kind: 'message', title: '快打烊了', text: `可可：「${formatHour(h)} 了，今天的班就到這裡，明天再來幫忙吧。」` })
  if (!useGame.getState().useEnergy(BARISTA_COST)) {
    return ui.setModal({ kind: 'message', title: '體力不夠', text: `打工需要 ⚡${BARISTA_COST} 體力。吃點東西，或回家睡一覺吧。` })
  }
  ui.setModal({ kind: 'barista' })
}

function GiftPicker({ npcId }: { npcId: string }) {
  const inv = useGame((s) => s.inventory)
  const npc = NPCS[npcId]
  const ids = Object.keys(inv).filter((k) => inv[k] > 0 && ITEMS[k])
  const give = (id: string) => {
    const liked = npc.likes.includes(id)
    const r = useGame.getState().giftTo(npcId, id, liked)
    const ui = useUi.getState()
    if (r === 'already') return ui.setModal({ kind: 'dialog', npcId, text: '今天已經收過你的禮物了，謝謝你～' })
    if (r === 'none') return
    ui.setModal({
      kind: 'dialog',
      npcId,
      text: liked ? `哇！是${ITEMS[id].name}！我最喜歡這個了，謝謝你！♥` : `${ITEMS[id].name}？謝謝你，我會好好珍惜的。`,
    })
    ui.showToast(liked ? `${npc.name}超開心！好感度大幅提升 ♥♥` : `${npc.name}收下了禮物 ♥`)
  }
  return (
    <Sheet title={`送禮給${npc.name}`} onClose={() => openNpcDialog(npcId)}>
      {ids.length === 0 ? (
        <p className="muted">背包裡沒有可以送的東西。去便利商店買點什麼吧！</p>
      ) : (
        <div className="item-grid">
          {ids.map((id) => (
            <button key={id} className="item" onClick={() => give(id)}>
              <span className="item-icon">{ITEMS[id].icon}</span>
              <span>{ITEMS[id].name}</span>
              <em>×{inv[id]}</em>
            </button>
          ))}
        </div>
      )}
    </Sheet>
  )
}

function Shop({ shopId }: { shopId: 'store' | 'cafe' }) {
  const money = useGame((s) => s.money)
  const stock = shopId === 'store' ? STORE_STOCK : ['latte', 'pudding']
  const buy = (id: string) => {
    const it = ITEMS[id]
    if (!useGame.getState().spend(it.price)) return useUi.getState().showToast('魚乾幣不夠……')
    useGame.getState().addItem(id)
    useUi.getState().showToast(`買了 ${it.icon} ${it.name}，放進背包了`)
  }
  return (
    <Sheet title={shopId === 'store' ? '🏪 喵喵便利商店' : '☕ 咖啡廳菜單'}>
      <p className="muted">持有 🐟 {money.toLocaleString()}</p>
      <div className="list">
        {stock.map((id) => {
          const it = ITEMS[id]
          return (
            <div key={id} className="list-row">
              <span className="item-icon">{it.icon}</span>
              <div className="grow">
                <b>{it.name}</b>
                <small>{it.desc}・體力 +{it.energy}</small>
              </div>
              <button className="btn primary small" disabled={money < it.price} onClick={() => buy(id)}>🐟 {it.price}</button>
            </div>
          )
        })}
      </div>
    </Sheet>
  )
}

function Bag() {
  const inv = useGame((s) => s.inventory)
  const ids = Object.keys(inv).filter((k) => inv[k] > 0 && ITEMS[k])
  return (
    <Sheet title="🎒 背包">
      {ids.length === 0 ? (
        <p className="muted">背包空空的。</p>
      ) : (
        <div className="list">
          {ids.map((id) => (
            <div key={id} className="list-row">
              <span className="item-icon">{ITEMS[id].icon}</span>
              <div className="grow">
                <b>{ITEMS[id].name} ×{inv[id]}</b>
                <small>{ITEMS[id].desc}</small>
              </div>
              <button
                className="btn small"
                onClick={() => {
                  useGame.getState().eat(id)
                  useUi.getState().showToast(`好吃！體力 +${ITEMS[id].energy}`)
                }}
              >吃掉</button>
            </div>
          ))}
        </div>
      )}
    </Sheet>
  )
}

function Catalog() {
  const money = useGame((s) => s.money)
  const storage = useGame((s) => s.storage)
  return (
    <Sheet title="📖 家具型錄" wide>
      <p className="muted">持有 🐟 {money.toLocaleString()}・買的家具會送到收納，按 🛠️ 佈置來擺放。</p>
      <div className="item-grid catalog">
        {CATALOG_ORDER.map((id) => {
          const f = FURNITURE[id]
          return (
            <div key={id} className="item">
              <span className="item-icon">{f.icon}</span>
              <span>{f.name}</span>
              <small className="muted">{f.w}×{f.d} 格{storage[id] ? `・收納 ${storage[id]}` : ''}</small>
              <button
                className="btn primary small"
                disabled={money < f.price}
                onClick={() => {
                  if (useGame.getState().buyFurniture(id, f.price)) useUi.getState().showToast(`${f.name} 已送到收納！`)
                }}
              >🐟 {f.price}</button>
            </div>
          )
        })}
      </div>
    </Sheet>
  )
}

function Settings() {
  const override = useUi((s) => s.hourOverride)
  const barista = useGame((s) => s.barista)
  const [code, setCode] = useState('')
  const [confirmReset, setConfirmReset] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)

  const download = () => {
    const data = useGame.getState().exportSave()
    const blob = new Blob([data], { type: 'text/plain' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `cat-town-${new Date().toISOString().slice(0, 10)}.catsave`
    a.click()
    URL.revokeObjectURL(a.href)
  }
  const doImport = (text: string) => {
    if (useGame.getState().importSave(text)) {
      useUi.getState().goTo('world', [0, 5, 0])
      useUi.getState().showToast('存檔讀取成功！')
    } else useUi.getState().showToast('存檔格式不正確')
  }

  return (
    <Sheet title="⚙️ 設定">
      <div className="field-label">時間預覽（除錯用）</div>
      <label className="row">
        <input type="checkbox" checked={override !== null} onChange={(e) => useUi.getState().setHourOverride(e.target.checked ? useUi.getState().hour : null)} />
        指定時間，不跟現實同步
      </label>
      {override !== null && (
        <div className="row">
          <input type="range" min={0} max={23.99} step={0.05} value={override} onChange={(e) => useUi.getState().setHourOverride(Number(e.target.value))} className="grow" />
          <span>{formatHour(override)}</span>
        </div>
      )}

      <div className="field-label">打工紀錄</div>
      <p className="muted">咖啡師：上班 {barista.shifts} 次・累計賺 🐟 {barista.earned}・單次最高 🐟 {barista.best}</p>

      <div className="field-label">存檔</div>
      <p className="muted">存檔會自動存在這個瀏覽器裡。換裝置或清除瀏覽器資料前，請先匯出備份。</p>
      <div className="row wrap">
        <button className="btn" onClick={download}>⬇️ 匯出存檔檔案</button>
        <button className="btn" onClick={() => fileRef.current?.click()}>⬆️ 匯入存檔檔案</button>
        <input
          ref={fileRef}
          type="file"
          accept=".catsave,text/plain"
          hidden
          onChange={async (e) => {
            const f = e.target.files?.[0]
            if (f) doImport(await f.text())
            e.target.value = ''
          }}
        />
      </div>
      <div className="row">
        <input className="grow" placeholder="或貼上存檔碼" value={code} onChange={(e) => setCode(e.target.value)} />
        <button className="btn" disabled={!code} onClick={() => doImport(code)}>讀取</button>
        <button
          className="btn"
          onClick={async () => {
            await navigator.clipboard?.writeText(useGame.getState().exportSave())
            useUi.getState().showToast('存檔碼已複製')
          }}
        >複製存檔碼</button>
      </div>

      <div className="field-label">重新開始</div>
      {!confirmReset ? (
        <button className="btn danger" onClick={() => setConfirmReset(true)}>刪除存檔，重新捏貓</button>
      ) : (
        <div className="row wrap">
          <span>確定嗎？目前的進度會全部消失，無法復原。</span>
          <button
            className="btn danger"
            onClick={() => {
              useGame.getState().resetAll()
              useUi.getState().goTo('creator', [0, 0, 0])
            }}
          >確定刪除</button>
          <button className="btn" onClick={() => setConfirmReset(false)}>取消</button>
        </div>
      )}
    </Sheet>
  )
}
