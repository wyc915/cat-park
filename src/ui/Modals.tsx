import { Component, Suspense, lazy, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { BGMS, bgmOf } from '../data/bgm'
import { CATALOG_ORDER, FURNITURE, STORE_ALWAYS, STORE_PER_DAY, STORE_WEEKLY } from '../data/furniture'
import { CAT_LABEL, ITEMS, type ItemCat, type WearSlot } from '../data/items'
import { JOBS, JOB_NAME, canStartJob } from '../data/jobs'
import { NPCS, friendshipHearts, isAtWork, type NpcAction } from '../data/npcs'
import { SHOPS, shopToday, shopWeekday, type ShopId } from '../data/shops'
import { SALE_RATE, dailySale, weeklyPick } from '../systems/daily'
import { hotPicks, marketRate } from '../systems/market'
import { prizeById } from '../data/trophies'
import { PriceTag } from './PriceTag'
import { PrizeArt } from './PrizeArt'
import { RaceMenu } from './RaceMenu'
import { ShopMenu, type Ware } from './ShopMenu'
import { RingToss } from './RingToss'
import { useGame } from '../store/game'
import { useUi } from '../store/ui'
import { setVolumes, sfx, voice } from '../systems/audio'
import { openNpcDialog, voicePitch } from '../systems/npc'
import { teachRecipe } from '../systems/crafting'
import { canVisit, isBirthday, openRequest, thanksText } from '../systems/residents'
import { festivalOf } from '../systems/festival'
import { playerPos } from '../scenes/common/Player'
import { emote, talking } from '../systems/playerAction'
import { formatHour } from '../systems/time'
import { QUALITY_LABEL, autoTier } from '../systems/quality'
import { CAM_LABEL } from '../scenes/common/outdoor'
import { SEASON_LABEL, WEATHER_LABEL, type Season, type Weather } from '../systems/weather'
// 小遊戲與活動視窗延後載入
const AssemblyJob = lazy(() => import('./AssemblyJob').then((m) => ({ default: m.AssemblyJob })))
const IceCreamJob = lazy(() => import('./IceCreamJob').then((m) => ({ default: m.IceCreamJob })))
const CashierGame = lazy(() => import('./CashierGame').then((m) => ({ default: m.CashierGame })))
const MiniJob = lazy(() => import('./MiniJobs').then((m) => ({ default: m.MiniJob })))
type ActMod = typeof import('./ActivityModals')
const act = <K extends keyof ActMod>(k: K) => lazy(() => import('./ActivityModals').then((m) => ({ default: m[k] as ActMod[K] })))
const CatchGame = act('CatchGame')
const CookSheet = act('CookSheet')
const CraftSheet = act('CraftSheet')
const CalendarSheet = act('CalendarSheet')
const MarketSheet = act('MarketSheet')
const YardSheet = act('YardSheet')
const MerchantSheet = act('MerchantSheet')
const ExpandSheet = act('ExpandSheet')
const Gacha = act('Gacha')
const LibrarySheet = act('LibrarySheet')
const StarChart = lazy(() => import('./StarChart').then((m) => ({ default: m.StarChart })))
const SkyAlbum = lazy(() => import('./StarChart').then((m) => ({ default: m.SkyAlbum })))
const TownGuide = lazy(() => import('./TownGuide').then((m) => ({ default: m.TownGuide })))
const CatCard = lazy(() => import('./CatCard').then((m) => ({ default: m.CatCard })))
const Mailbox = act('Mailbox')
const MuseumSheet = act('MuseumSheet')
const PostSheet = act('PostSheet')
const QuestSheet = act('QuestSheet')
const SalonSheet = act('SalonSheet')
const TownhallSheet = act('TownhallSheet')

export function Sheet({ title, children, onClose, wide, dock, side }: { title: ReactNode; children: ReactNode; onClose?: () => void; wide?: boolean; dock?: boolean; side?: boolean }) {
  const close = onClose ?? (() => useUi.getState().setModal(null))
  return (
    <div className={`backdrop ${dock ? 'dock' : ''} ${side ? 'side' : ''}`} onPointerDown={(e) => e.target === e.currentTarget && close()}>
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

/** 某個視窗出錯時只關掉那個視窗，不要讓整個遊戲變成白畫面 */
class ModalGuard extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  componentDidCatch() {
    useUi.getState().setModal(null)
    useUi.getState().showToast('這個視窗打不開，請再試一次。')
  }
  render() {
    return this.state.failed ? null : this.props.children
  }
}

export function Modals() {
  const modal = useUi((s) => s.modal)
  if (!modal) return null
  return (
    <ModalGuard>
      <Suspense fallback={<div className="backdrop" />}>
        <ModalBody />
      </Suspense>
    </ModalGuard>
  )
}

function ModalBody() {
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
    case 'sell':
      return <SellSheet />
    case 'bag':
      return <Bag start={modal.tab} />
    case 'starChart':
      return <StarChart id={modal.id} fresh={modal.fresh} back={modal.back} />
    case 'catalog':
      return <Catalog store={modal.store} />
    case 'settings':
      return <Settings />
    case 'job': {
      const job = JOBS[modal.job]
      if (job.kind === 'mini') return <MiniJob job={job} />
      if (job.kind === 'icecream') return <IceCreamJob job={job} />
      return job.kind === 'cashier' ? <CashierGame /> : <AssemblyJob job={job} />
    }
    case 'catch':
      return <CatchGame mode={modal.mode} bug={modal.bug} spot={modal.spot} />
    case 'gacha':
      return <Gacha />
    case 'ringtoss':
      return <RingToss />
    case 'guide':
      return <TownGuide />
    case 'catCard':
      return <CatCard npcId={modal.npcId} />
    case 'race':
      return <RaceMenu />
    case 'quests':
      return <QuestSheet />
    case 'cook':
      return <CookSheet />
    case 'craft':
      return <CraftSheet />
    case 'calendar':
      return <CalendarSheet />
    case 'market':
      return <MarketSheet />
    case 'yard':
      return <YardSheet slot={modal.slot} />
    case 'merchant':
      return <MerchantSheet />
    case 'expand':
      return <ExpandSheet />
    case 'salon':
      return <SalonSheet />
    case 'museum':
      return <MuseumSheet />
    case 'library':
      return <LibrarySheet />
    case 'post':
      return <PostSheet />
    case 'mailbox':
      return <Mailbox />
    case 'townhall':
      return <TownhallSheet />
  }
}

function runAction(npcId: string, a: NpcAction) {
  const ui = useUi.getState()
  switch (a.kind) {
    case 'shop':
      return ui.setModal({ kind: 'shop', shopId: a.shop })
    case 'merchant':
      return ui.setModal({ kind: 'merchant' })
    case 'sell':
      return ui.setModal({ kind: 'sell' })
    case 'job':
      return startJob(a.job)
    case 'furniture':
      return ui.setModal({ kind: 'catalog', store: true })
    case 'expand':
      return ui.setModal({ kind: 'expand' })
    case 'salon':
      return ui.setModal({ kind: 'salon' })
    case 'museum':
      return ui.setModal({ kind: 'museum' })
    case 'library':
      return ui.setModal({ kind: 'library' })
    case 'post':
      return ui.setModal({ kind: 'post' })
    case 'townhall':
      return ui.setModal({ kind: 'townhall' })
    case 'recipe':
      return teachRecipe()
  }
  void npcId
}

/** 逐字顯示對話，每個字配一聲貓語；點一下直接顯示全部 */
function TypeText({ text, npcId }: { text: string; npcId: string }) {
  const [n, setN] = useState(0)
  const chars = useMemo(() => Array.from(text), [text])
  const pitch = useMemo(() => voicePitch(NPCS[npcId]), [npcId])
  useEffect(() => {
    if (n >= chars.length) {
      talking.until = 0
      return
    }
    const ch = chars[n]
    const pause = /[，。！？…～、]/.test(ch) ? 140 : /\s/.test(ch) ? 20 : 38
    talking.id = npcId
    talking.until = performance.now() + 400
    const t = window.setTimeout(() => {
      if (n % 2 === 0 && !/[\s，。！？…～、「」（）]/.test(ch)) voice(pitch, ch)
      setN(n + 1)
    }, pause)
    return () => clearTimeout(t)
  }, [n, chars, npcId, pitch])
  const done = n >= chars.length
  return (
    <p className="dialog-text" onPointerDown={() => setN(chars.length)}>
      {chars.slice(0, n).join('')}
      <span className="ghost">{chars.slice(n).join('')}</span>
      {done && <i className="dialog-next">▼</i>}
    </p>
  )
}

function NpcDialog({ npcId, text }: { npcId: string; text: string }) {
  const npc = NPCS[npcId]
  const f = useGame((s) => s.friendship[npcId] ?? 0)
  const scene = useUi((s) => s.scene)
  const ui = useUi.getState()
  // 店員只有在自己店裡才提供店家服務（去別家店當客人時不會）
  const atWork = isAtWork(npc, scene)
  const actions = atWork ? npc.actions ?? [] : []
  const inv = useGame((s) => s.inventory)
  const asked = useGame((s) => s.stats)
  const req = openRequest(npcId)
  const showReq = req && asked[`asked:${req.key}`]
  const visitable = scene === 'world' && canVisit(npcId, useUi.getState().hour)
  const deliver = () => {
    if (!req) return
    const g = useGame.getState()
    if (!g.removeItem(req.item)) return
    g.bump(req.key)
    g.bump('requestsDone')
    g.addMoney(req.reward)
    g.addFriendship(npcId, 6)
    sfx('sparkle')
    emote(npcId, '♥')
    ui.setModal({ kind: 'dialog', npcId, text: `${thanksText(npc, g.profile?.name ?? '')}（+🐟${req.reward}）` })
  }
  return (
    <div className="dialog-wrap" onPointerDown={(e) => e.target === e.currentTarget && ui.setModal(null)}>
      <div className="dialog">
        <div className="dialog-name">
          {npc.name}
          {isBirthday(npcId) && ' 🎂'}
          <small>{npc.title}</small>
          <span className="hearts">{friendshipHearts(f)}</span>
        </div>
        <TypeText key={text} text={text} npcId={npcId} />
        <div className="dialog-options">
          <button className="btn" onClick={() => openNpcDialog(npcId)}>💬 聊天</button>
          <button className="btn" onClick={() => ui.setModal({ kind: 'gift', npcId })}>🎁 送禮</button>
          {showReq && (
            <button className="btn primary" disabled={!(inv[req.item] > 0)} onClick={deliver}>
              📦 交給{npc.name}{ITEMS[req.item].icon}{ITEMS[req.item].name}{inv[req.item] > 0 ? '' : '（還沒有）'}
            </button>
          )}
          {visitable && (
            <button className="btn" onClick={() => useUi.getState().startVisit(npcId, [playerPos.x, playerPos.z, Math.PI])}>🏠 去你家玩</button>
          )}
          {actions.map((a) => (
            <button key={a.label} className={`btn ${a.kind === 'job' ? 'primary' : ''}`} onClick={() => runAction(npcId, a)}>{a.label}</button>
          ))}
          <button className="btn" onClick={() => ui.setModal(null)}>👋 再見</button>
        </div>
      </div>
    </div>
  )
}

export function startJob(jobId: string) {
  const ui = useUi.getState()
  const job = JOBS[jobId]
  const boss = NPCS[job.npc]
  if (!canStartJob(job, ui.hour)) return ui.setModal({ kind: 'message', title: '快打烊了', text: `${boss.name}：「${formatHour(ui.hour)} 了，今天的班就到這裡，下次再來幫忙吧。」` })
  if (!useGame.getState().useEnergy(job.energy)) {
    return ui.setModal({ kind: 'message', title: '體力不夠', text: `打工需要 ⚡${job.energy} 體力。吃點東西，或回家睡一覺吧。` })
  }
  ui.setModal({ kind: 'job', job: jobId })
}

function GiftPicker({ npcId }: { npcId: string }) {
  const inv = useGame((s) => s.inventory)
  const npc = NPCS[npcId]
  const ids = Object.keys(inv).filter((k) => inv[k] > 0 && ITEMS[k] && ITEMS[k].cat !== 'tool' && !prizeById(k)) // 獎牌只有一枚，不能送出去
  const give = (id: string) => {
    const liked = npc.likes.includes(id)
    const r = useGame.getState().giftTo(npcId, id, liked)
    const ui = useUi.getState()
    if (r === 'already') return ui.setModal({ kind: 'dialog', npcId, text: '今天已經收過你的禮物了，謝謝你～' })
    if (r === 'none') return
    // 每日委託：送指定物品給指定居民
    const daily = useGame.getState().daily
    const t = daily.tasks.find((q) => q.kind === 'deliver' && !q.done && q.npc === npcId && q.target === id)
    if (t) useGame.getState().setDaily({ ...daily, tasks: daily.tasks.map((q) => (q === t ? { ...q, done: true } : q)) })
    const bday = isBirthday(npcId)
    const fest = festivalOf()
    if (bday || fest?.key === 'valentine') useGame.getState().addFriendship(npcId, liked ? 8 : 4)
    if (bday) {
      sfx('sparkle')
      emote(npcId, '🎂')
      return ui.setModal({ kind: 'dialog', npcId, text: `生日禮物！${ITEMS[id].name}……謝謝你記得我的生日，我好開心！♥` })
    }
    sfx('sparkle')
    emote(npcId, liked ? '♥' : '♪')
    ui.setModal({
      kind: 'dialog',
      npcId,
      text: liked ? `哇！是${ITEMS[id].name}！我最喜歡這個了，謝謝你！♥` : `${ITEMS[id].name}？謝謝你，我會好好珍惜的。`,
    })
    ui.showToast(t ? '完成委託！回鎮公所領獎勵吧' : liked ? `${npc.name}超開心！好感度大幅提升 ♥♥` : `${npc.name}收下了禮物 ♥`)
  }
  return (
    <Sheet title={`送禮給${npc.name}`} onClose={() => openNpcDialog(npcId)}>
      <p className="muted">{npc.name}喜歡：{npc.likes.map((l) => ITEMS[l]?.icon).join(' ')}</p>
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

/** 招牌的小圖和圓頂顏色（跟各店建築的顏色一樣） */
const SIGNS: Record<ShopId, [art: string, glass: string]> = {
  store: ['onigiri', '#a5cd8c'], cafe: ['latte', '#9cc7a6'], supermarket: ['veggie', '#f7bd79'], restaurant: ['signBowl', '#8fcfb8'], bar: ['signMoon', '#8f93c9'],
  boutique: ['neckRibbon', '#9db4e6'], post: ['letter', '#fbd277'], florist: ['bouquetTulip', '#93d3aa'], bakery: ['breadCroissant', '#f79bb0'], sweets: ['icePark', '#98dac8'],
  photo: ['neckCamera', '#ec9a8d'], clinic: ['vitamin', '#a5d0ee'], observatory: ['hatStar', '#cba4ea'], greenhouse: ['hatSprout', '#a9dcbe'], bath: ['bathMilk', '#86b4d4'], tackle: ['rod', '#83bdae'], snack: ['popcorn', '#f7a8b8'],
}

function Shop({ shopId }: { shopId: ShopId }) {
  const inv = useGame((s) => s.inventory)
  const wear = useGame((s) => s.profile?.wear)
  const shop = SHOPS[shopId]
  const today = useMemo(() => shopToday(shopId), [shopId])
  const [art, glass] = SIGNS[shopId]
  const [icon, name] = shop.title.split(' ')
  const wares = today.items.map((id): Ware => {
    const it = ITEMS[id]
    const sale = id === today.sale
    const price = sale ? Math.round(it.price * SALE_RATE) : it.price
    const has = (inv[id] ?? 0) > 0
    const owned = (it.cat === 'tool' && has) || (it.cat === 'wear' && (has || Object.values(wear ?? {}).includes(id)))
    return {
      id, name: it.name, icon: it.icon, desc: it.desc, price,
      note: it.energy ? `體力 +${it.energy}` : it.slot ? WEAR_NOTE[it.slot] : CAT_LABEL[it.cat],
      was: sale ? it.price : undefined,
      tag: sale ? '今日特價' : today.today.includes(id) ? '今日限定' : undefined,
      done: owned ? '已擁有' : undefined,
      buy: () => {
        const g = useGame.getState()
        if (!g.spend(price)) return false
        g.addItem(id)
        g.bump('bought')
        useUi.getState().showToast(`買了 ${it.icon} ${it.name}，放進背包了`)
        return true
      },
    }
  })
  return (
    <ShopMenu
      sign={{ name, icon, art, glass }}
      wares={wares}
      plan={(d) => shopWeekday(shopId, d).map((id) => ITEMS[id])}
      tools={shop.buys && (
        <>
          {shop.buys.includes('fish') && <button className="btn small" onClick={() => (sfx('press'), useUi.getState().setModal({ kind: 'market' }))}>📈 行情</button>}
          <button className="btn small" onClick={() => (sfx('press'), useUi.getState().setModal({ kind: 'sell' }))}>💰 賣東西</button>
        </>
      )}
    />
  )
}
const WEAR_NOTE: Record<WearSlot, string> = { hat: '戴在頭上', neck: '戴在脖子', face: '戴在臉上' }

function SellSheet() {
  const inv = useGame((s) => s.inventory)
  const hot = hotPicks()
  // 今天賣最划算的排前面
  const ids = Object.keys(inv)
    .filter((k) => inv[k] > 0 && ITEMS[k]?.sell)
    .sort((a, b) => marketRate(b) - marketRate(a))
  return (
    <Sheet title="💰 賣東西">
      <p className="muted">
        魚蟲的收購價每天變動，今天{hot.map((id) => `${ITEMS[id].icon}${ITEMS[id].name}`).join('、')}價格加倍！
        <button className="btn small link" onClick={() => useUi.getState().setModal({ kind: 'market' })}>看今日行情</button>
      </p>
      {ids.length === 0 ? (
        <p className="muted">沒有可以賣的東西。去公園釣魚、抓蟲吧！</p>
      ) : (
        <div className="list">
          {ids.map((id) => (
            <div key={id} className="list-row">
              <span className="item-icon">{ITEMS[id].icon}</span>
              <div className="grow">
                <b>{ITEMS[id].name} ×{inv[id]}</b>
                <PriceTag id={id} />
              </div>
              <button
                className="btn small"
                onClick={() => {
                  const got = useGame.getState().sellItem(id)
                  sfx('coin')
                  useUi.getState().showToast(`賣出 ${ITEMS[id].name}，+🐟${got}`)
                }}
              >賣 1 個</button>
              {inv[id] > 1 && (
                <button
                  className="btn small"
                  onClick={() => {
                    const got = useGame.getState().sellItem(id, inv[id])
                    sfx('coin')
                    useUi.getState().showToast(`全部賣出，+🐟${got}`)
                  }}
                >全賣</button>
              )}
            </div>
          ))}
        </div>
      )}
    </Sheet>
  )
}

const BAG_ORDER: ItemCat[] = ['food', 'dish', 'ingredient', 'fish', 'bug', 'wear', 'tool', 'letter']
const SLOT_LABEL: Record<WearSlot, string> = { hat: '頭', neck: '脖子', face: '臉' }

function Bag({ start }: { start?: 'sky' }) {
  const inv = useGame((s) => s.inventory)
  const wear = useGame((s) => s.profile?.wear) ?? {}
  const [tab, setTab] = useState<ItemCat | 'all' | 'sky'>(start ?? 'all')
  const ids = Object.keys(inv)
    .filter((k) => inv[k] > 0 && ITEMS[k] && (tab === 'all' || ITEMS[k].cat === tab))
    .sort((a, b) => BAG_ORDER.indexOf(ITEMS[a].cat) - BAG_ORDER.indexOf(ITEMS[b].cat))
  const cats = BAG_ORDER.filter((c) => Object.keys(inv).some((k) => inv[k] > 0 && ITEMS[k]?.cat === c))
  const g = useGame.getState()

  const putOn = (id: string) => {
    const slot = ITEMS[id].slot!
    const prev = wear[slot]
    g.removeItem(id)
    if (prev) g.addItem(prev)
    g.equip(slot, id)
    sfx('sparkle')
  }
  const takeOff = (slot: WearSlot) => {
    const id = wear[slot]
    if (!id) return
    g.equip(slot, null)
    g.addItem(id)
  }

  return (
    <Sheet title="🎒 背包">
      {tab !== 'sky' && Object.keys(wear).length > 0 && (
        <>
          <div className="field-label">穿戴中</div>
          <div className="row wrap">
            {(Object.keys(wear) as WearSlot[]).map((slot) => (
              <button key={slot} className="btn small" onClick={() => takeOff(slot)}>
                {SLOT_LABEL[slot]}：<PrizeArt id={wear[slot]!} icon={ITEMS[wear[slot]!]?.icon} /> {ITEMS[wear[slot]!]?.name} ✕
              </button>
            ))}
          </div>
        </>
      )}
      <div className="chips row tabs">
        <button className={`chip small ${tab === 'all' ? 'on' : ''}`} onClick={() => setTab('all')}>全部</button>
        {cats.length > 1 && cats.map((c) => (
          <button key={c} className={`chip small ${tab === c ? 'on' : ''}`} onClick={() => setTab(c)}>{CAT_LABEL[c]}</button>
        ))}
        <button className={`chip small ${tab === 'sky' ? 'on' : ''}`} onClick={() => setTab('sky')}>🌌 星空圖</button>
      </div>
      {tab === 'sky' ? <Suspense fallback={null}><SkyAlbum /></Suspense> : ids.length === 0 ? (
        <p className="muted">背包空空的。</p>
      ) : (
        <div className="list">
          {ids.map((id) => {
            const it = ITEMS[id]
            return (
              <div key={id} className="list-row">
                <span className="item-icon"><PrizeArt id={id} icon={it.icon} /></span>
                <div className="grow">
                  <b>{it.name} ×{inv[id]}</b>
                  <small>{it.desc}</small>
                </div>
                {it.energy ? (
                  <button
                    className="btn small"
                    onClick={() => {
                      g.eat(id)
                      sfx('bite')
                      useUi.getState().showToast(`好吃！體力 +${it.energy}`)
                    }}
                  >吃掉</button>
                ) : null}
                {it.cat === 'wear' && <button className="btn small primary" onClick={() => putOn(id)}>穿上</button>}
              </div>
            )
          })}
        </div>
      )}
    </Sheet>
  )
}

function Catalog({ store }: { store?: boolean }) {
  const storage = useGame((s) => s.storage)
  const today = catalogWeekday(new Date().getDay())
  const wares = (store ? catalogToday() : CATALOG_ORDER).map((id): Ware => {
    const f = FURNITURE[id]
    const sale = store && id === catalogSale()
    const price = store ? Math.round(f.price * (sale ? SALE_RATE : 1)) : Math.round(f.price * 1.1)
    return {
      id, name: f.name, icon: f.icon, price,
      note: `${f.w}×${f.d} 格${storage[id] ? `・收納 ${storage[id]}` : ''}`,
      desc: '買了會送到家裡的收納，回家按 🛠️ 佈置來擺放。',
      was: sale ? f.price : undefined,
      tag: sale ? '今日特價' : store && today.includes(id) ? '今日限定' : undefined,
      buy: () => {
        if (!useGame.getState().buyFurniture(id, price)) return false
        useUi.getState().showToast(`${f.name} 已送到收納！`)
        return true
      },
    }
  })
  return (
    <ShopMenu
      sign={store ? { name: '木木家具', icon: '🛋️', art: 'sofa', glass: '#b9d09a' } : { name: '家具型錄', icon: '📖', art: 'shelf', glass: '#f0c79a' }}
      wares={wares}
      plan={store ? (d) => catalogWeekday(d).map((id) => FURNITURE[id]) : undefined}
      hint={store ? '想早點買到別天的家具，可以用家裡的型錄郵購。' : '型錄郵購要多收 10% 運費，去家具店買比較划算。'}
    />
  )
}

const catalogWeekday = (d: number) => weeklyPick(STORE_WEEKLY, STORE_PER_DAY, 'furniture', d)
const catalogToday = () => [...catalogWeekday(new Date().getDay()), ...STORE_ALWAYS]
const catalogSale = () => dailySale('furniture', catalogToday())

function Settings() {
  const override = useUi((s) => s.hourOverride)
  const weatherO = useUi((s) => s.weatherOverride)
  const seasonO = useUi((s) => s.seasonOverride)
  const skyO = useUi((s) => s.skyOverride)
  const jobs = useGame((s) => s.jobs)
  const settings = useGame((s) => s.settings)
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
  const vol = (k: 'bgm' | 'sfx', v: number) => {
    useGame.getState().setSettings({ [k]: v })
    const s = useGame.getState().settings
    setVolumes(s.bgm, s.sfx)
  }

  return (
    <Sheet title="⚙️ 設定" wide>
      <div className="field-label">音量</div>
      <label className="row">
        <span>🎵 音樂</span>
        <input type="range" min={0} max={1} step={0.05} value={settings.bgm} onChange={(e) => vol('bgm', Number(e.target.value))} className="grow" />
      </label>
      <label className="row">
        <span>🔔 音效</span>
        <input type="range" min={0} max={1} step={0.05} value={settings.sfx} onChange={(e) => vol('sfx', Number(e.target.value))} onPointerUp={() => sfx('ding')} className="grow" />
      </label>

      <div className="field-label">小鎮常駐音樂</div>
      <div className="bgm-list">
        {BGMS.map((b) => (
          <button key={b.id} className={bgmOf(settings.bgmTrack).id === b.id ? 'on' : ''} aria-pressed={bgmOf(settings.bgmTrack).id === b.id} onClick={() => useGame.getState().setSettings({ bgmTrack: b.id })}>
            <b>{b.name}</b>
            <small>{b.note}</small>
          </button>
        ))}
      </div>
      <p className="muted">點一下就會換歌。比賽時會放賽道自己的配樂。</p>

      <div className="field-label">畫質</div>
      <div className="chips row">
        {(['auto', 'high', 'mid', 'low'] as const).map((k) => (
          <button key={k} className={`chip small ${(settings.quality ?? 'auto') === k ? 'on' : ''}`} onClick={() => useGame.getState().setSettings({ quality: k })}>
            {QUALITY_LABEL[k]}
          </button>
        ))}
      </div>
      <p className="muted">
        {(settings.quality ?? 'auto') === 'auto' ? `目前自動選擇「${QUALITY_LABEL[autoTier()]}」，卡頓時會自動降低解析度。` : '省電模式會關掉陰影、降低解析度，手機比較不會發燙。'}
      </p>

      <div className="field-label">小鎮鏡頭視角</div>
      <div className="chips row">
        {(['diagonal', 'straight'] as const).map((k) => (
          <button key={k} className={`chip small ${(settings.camView ?? 'diagonal') === k ? 'on' : ''}`} onClick={() => useGame.getState().setSettings({ camView: k })}>
            {CAM_LABEL[k]}
          </button>
        ))}
      </div>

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

      <div className="field-label">天氣與季節預覽（除錯用）</div>
      <div className="chips row nowrap">
        <button className={`chip small ${weatherO === null ? 'on' : ''}`} onClick={() => useUi.getState().setWeatherOverride(null)}>跟現實</button>
        {(Object.keys(WEATHER_LABEL) as Weather[]).map((w) => (
          <button key={w} className={`chip small ${weatherO === w ? 'on' : ''}`} onClick={() => useUi.getState().setWeatherOverride(w)}>{WEATHER_LABEL[w].icon} {WEATHER_LABEL[w].name}</button>
        ))}
      </div>
      <div className="chips row nowrap" style={{ marginTop: 6 }}>
        <button className={`chip small ${seasonO === null ? 'on' : ''}`} onClick={() => useUi.getState().setSeasonOverride(null)}>跟現實</button>
        {(Object.keys(SEASON_LABEL) as Season[]).map((k) => (
          <button key={k} className={`chip small ${seasonO === k ? 'on' : ''}`} onClick={() => useUi.getState().setSeasonOverride(k)}>{SEASON_LABEL[k].icon} {SEASON_LABEL[k].name}</button>
        ))}
      </div>
      <div className="chips row nowrap" style={{ marginTop: 6 }}>
        {([[null, '跟現實'], ['rainbow', '🌈 彩虹'], ['meteor', '🌠 流星'], ['off', '關閉']] as const).map(([k, label]) => (
          <button key={label} className={`chip small ${skyO === k ? 'on' : ''}`} onClick={() => useUi.getState().setSkyOverride(k)}>{label}</button>
        ))}
      </div>

      <div className="field-label">打工紀錄</div>
      {Object.keys(jobs).length === 0 ? (
        <p className="muted">還沒打過工。</p>
      ) : (
        Object.entries(jobs).map(([id, r]) => (
          <p key={id} className="muted">{JOB_NAME[id] ?? id}：上班 {r.shifts} 次・累計 🐟 {r.earned}・單次最高 🐟 {r.best}</p>
        ))
      )}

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
