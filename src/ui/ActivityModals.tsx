import { useEffect, useRef, useState } from 'react'
import { BREEDS, FUR_COLORS, PATTERNS, type CatLook } from '../data/cat'
import { FURNITURE, GACHA_POOL, HOME_LEVELS, type FurnitureId } from '../data/furniture'
import { HOME_LOOKS } from '../data/homeLooks'
import { CAT_LABEL, ITEMS } from '../data/items'
import { BUGS, COLLECTIBLE_BUGS, COLLECTIBLE_FISH, FISH, RIVER_FISH_IDS, SEA_FISH, SEA_FISH_IDS, availableNow, nowWhen, whenText } from '../data/nature'
import { NPCS } from '../data/npcs'
import { BOOKS, COOK_RECIPES, QUESTS } from '../data/progress'
import { useGame } from '../store/game'
import { useUi } from '../store/ui'
import { useWorld } from '../store/world'
import { sfx } from '../systems/audio'
import { act, emote, setPhase as setAct, setTool, splashAt } from '../systems/playerAction'
import { calendar, festivalOf } from '../systems/festival'
import { dailyPick } from '../systems/daily'
import { HOT_RATE, hasMarket, hotPicks, marketRate, rumor, sellPrice } from '../systems/market'
import { ShopMenu, type Ware } from './ShopMenu'
import { PriceTag } from './PriceTag'
import { BLOOM, CROP_OF, isVeg, outdoorOk, pick, plant, stageName, stageOf, water } from '../systems/yard'
import { todayKey } from '../systems/time'
import { shiftForExpand } from '../scenes/home/homeGrid'
import { Swatches, EyePicker, TuftToggle } from './CreatorPanel'
import { RECIPES } from '../data/crafting'
import { craft, learn, recipeIcon, recipeName } from '../systems/crafting'
import { Sheet } from './Modals'

const close = () => useUi.getState().setModal(null)
const toast = (t: string) => useUi.getState().showToast(t)

// ======================= 釣魚 / 捕蟲 =======================
export function CatchGame({ mode, bug, spot }: { mode: 'fish' | 'bug'; bug?: string; spot: string }) {
  const tool = mode === 'fish' ? 'rod' : 'net'
  const hasTool = useGame((s) => (s.inventory[tool] ?? 0) > 0)
  const cost = mode === 'fish' ? 3 : 2
  const [phase, setPhase] = useState<'ready' | 'wait' | 'reel' | 'win' | 'lose'>('ready')
  const [target, setTarget] = useState<string>(bug ?? '')
  const [msg, setMsg] = useState('')
  const marker = useRef(0)
  const [, force] = useState(0)
  const waitTimer = useRef<number>(0)

  const zone = (() => {
    const sell = ITEMS[target]?.sell ?? 40
    const w = Math.max(0.1, Math.min(0.34, 0.36 - sell / 1100))
    return { from: 0.5 - w / 2, to: 0.5 + w / 2 }
  })()
  const speed = 0.9 + (ITEMS[target]?.sell ?? 40) / 250

  useEffect(() => {
    if (phase !== 'reel') return
    let raf = 0
    const t0 = performance.now()
    const loop = (t: number) => {
      marker.current = (Math.sin(((t - t0) / 1000) * speed * Math.PI) + 1) / 2
      force((x) => x + 1)
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [phase, speed])
  useEffect(() => () => clearTimeout(waitTimer.current), [])
  // 角色手上的工具：打開時拿出來，關掉時收起
  useEffect(() => {
    if (!hasTool) return
    setTool(tool)
    return () => {
      setTool(null)
      act.hook = null
    }
  }, [hasTool, tool])

  if (!hasTool)
    return (
      <Sheet title={mode === 'fish' ? '🎣 釣魚' : '🥅 捕蟲'}>
        <p className="prose">{mode === 'fish' ? '需要釣竿才能釣魚。便利商店有賣喔！' : '需要捕蟲網才能抓蟲。便利商店有賣喔！'}</p>
        <button className="btn primary" onClick={close}>好</button>
      </Sheet>
    )

  const start = () => {
    if (!useGame.getState().useEnergy(cost)) return setMsg(`體力不夠（需要 ⚡${cost}）`)
    if (mode === 'fish') {
      // 從池塘裡的魚影挑一條來咬鉤
      const fish = useWorld.getState().pondFish[spot] ?? []
      if (!fish.length) {
        useGame.getState().restoreEnergy(cost)
        return setMsg('水裡暫時看不到魚影，等一下再來吧。')
      }
      const f = fish[Math.floor(Math.random() * fish.length)]
      act.hook = f.key
      const id = f.id
      setTarget(id)
      setPhase('wait')
      setAct('cast')
      window.setTimeout(() => {
        sfx('splash')
        splashAt(act.bobber.x, act.bobber.z)
        setAct('wait')
      }, 600)
      waitTimer.current = window.setTimeout(() => {
        setPhase('reel')
        setAct('bite')
        splashAt(act.bobber.x, act.bobber.z)
        emote('player', '！')
        sfx('bite')
      }, 1800 + Math.random() * 2600)
    } else setPhase('reel')
  }
  const hit = () => {
    setAct(mode === 'fish' ? 'reel' : 'swing')
    if (phase === 'wait') {
      clearTimeout(waitTimer.current)
      act.hook = null
      emote('player', '💦')
      setMsg('太早拉竿，魚被嚇跑了……')
      sfx('fail')
      return setPhase('lose')
    }
    const m = marker.current
    if (mode === 'fish' && act.hook !== null) {
      useWorld.getState().takeFish(spot, act.hook)
      act.hook = null
    }
    if (m >= zone.from && m <= zone.to) {
      useGame.getState().addItem(target)
      useGame.getState().bump(mode === 'fish' ? 'fished' : 'bugs')
      useGame.getState().bump(`got:${target}`)
      setMsg(`抓到了 ${ITEMS[target].icon} ${ITEMS[target].name}！`)
      sfx('catch')
      emote('player', ITEMS[target].icon)
      const fest = festivalOf()
      if (fest?.contest === mode && target !== 'boot') {
        const k = `contest:${fest.contestId}`
        const v = ITEMS[target].sell ?? 0
        const cur = useGame.getState().stats[k] ?? 0
        if (v > cur) {
          useGame.getState().bump(k, v - cur)
          const pool = mode === 'fish' ? COLLECTIBLE_FISH : COLLECTIBLE_BUGS
          const ik = `contestItem:${fest.contestId}`
          useGame.getState().bump(ik, pool.indexOf(target) + 1 - (useGame.getState().stats[ik] ?? 0))
          toast(`🏆 大賽新紀錄：${ITEMS[target].name} ${v} 分！`)
        }
      }
      if (mode === 'fish') splashAt(act.bobber.x, act.bobber.z, true)
      setPhase('win')
    } else {
      setMsg(mode === 'fish' ? '啊，魚跑掉了……' : '揮空了！蟲飛走了……')
      sfx('fail')
      emote('player', '💦')
      setPhase('lose')
    }
    if (mode === 'bug') useWorld.getState().setGone(spot)
  }
  const isNew = target && !useGame.getState().museum.includes(target) && (useGame.getState().stats[`got:${target}`] ?? 0) === 1

  return (
    <Sheet title={mode === 'fish' ? '🎣 釣魚' : '🥅 捕蟲'} dock>
      {phase === 'ready' && (
        <>
          <p className="prose">{mode === 'fish' ? '甩竿後等浮標動，再在指針進入綠色區域時按「收竿」。' : `有一隻${ITEMS[target]?.name ?? '蟲'}！在指針進入綠色區域時揮網。`}</p>
          <p className="muted">消耗 ⚡{cost}</p>
          {msg && <p className="bad">{msg}</p>}
          <button className="btn primary big" onClick={start}>{mode === 'fish' ? '甩竿！' : '準備！'}</button>
        </>
      )}
      {(phase === 'wait' || phase === 'reel') && (
        <>
          <p className="prose center">{phase === 'wait' ? '……浮標靜靜地漂著……' : mode === 'fish' ? '有魚上鉤了！' : '瞄準！'}</p>
          <div className="meter">
            <i className="zone" style={{ left: `${zone.from * 100}%`, width: `${(zone.to - zone.from) * 100}%` }} />
            {phase === 'reel' && <b className="needle" style={{ left: `${marker.current * 100}%` }} />}
          </div>
          <button className="btn primary big" onPointerDown={hit}>{mode === 'fish' ? '收竿！' : '揮網！'}</button>
        </>
      )}
      {(phase === 'win' || phase === 'lose') && (
        <>
          <p className={`prose center ${phase === 'win' ? '' : 'muted'}`}>{msg}</p>
          {phase === 'win' && <p className="center muted">{ITEMS[target].desc}・今天可賣 🐟{sellPrice(target)}{isNew ? '・✨新發現！可以捐給博物館' : ''}</p>}
          <div className="row">
            {mode === 'fish' && <button className="btn primary grow" onClick={() => { setMsg(''); setPhase('ready'); setAct('hold') }}>再釣一次</button>}
            <button className="btn grow" onClick={close}>{mode === 'fish' ? '收工' : '好'}</button>
          </div>
        </>
      )}
    </Sheet>
  )
}

// ======================= 扭蛋 =======================
const GACHA_COST = 100
export function Gacha() {
  const money = useGame((s) => s.money)
  const [state, setState] = useState<'idle' | 'spin' | FurnitureId>('idle')
  const spin = () => {
    if (!useGame.getState().spend(GACHA_COST)) return toast('魚乾幣不夠……')
    setState('spin')
    sfx('pay')
    setTimeout(() => {
      const total = GACHA_POOL.reduce((a, p) => a + p.w, 0)
      let r = Math.random() * total
      const got = GACHA_POOL.find((p) => (r -= p.w) <= 0)?.id ?? 'yarn'
      useGame.getState().addFurniture(got)
      useGame.getState().bump('gacha')
      sfx('sparkle')
      setState(got)
    }, 1100)
  }
  return (
    <Sheet title="🎰 扭蛋機">
      <p className="muted">一次 🐟{GACHA_COST}・扭到的小家具會送到家裡的收納。持有 🐟 {money.toLocaleString()}</p>
      <div className={`gacha ${state === 'spin' ? 'spin' : ''}`}>
        {state === 'idle' && <span>🎱</span>}
        {state === 'spin' && <span>🎱</span>}
        {state !== 'idle' && state !== 'spin' && (
          <div className="center">
            <span className="item-icon big">{FURNITURE[state].icon}</span>
            <p>扭到了 <b>{FURNITURE[state].name}</b>！</p>
          </div>
        )}
      </div>
      <p className="muted center">可能扭到：{GACHA_POOL.map((p) => FURNITURE[p.id].icon).join(' ')}（招財貓超稀有！）</p>
      <button className="btn primary big" disabled={state === 'spin' || money < GACHA_COST} onClick={spin}>轉一次（🐟{GACHA_COST}）</button>
    </Sheet>
  )
}

// ======================= 新手任務 =======================
export function QuestSheet() {
  const s = useGame()
  const claim = (id: string) => {
    const q = QUESTS.find((x) => x.id === id)!
    const g = useGame.getState()
    if (q.reward.money) g.addMoney(q.reward.money)
    if (q.reward.item) g.addItem(q.reward.item)
    if (q.reward.furniture) g.addFurniture(q.reward.furniture as FurnitureId)
    g.setQuest(id, 'claimed')
    sfx('coin')
    toast(`領取獎勵：${rewardText(q.reward)}`)
  }
  const doneCount = QUESTS.filter((q) => s.quests[q.id] === 'claimed').length
  return (
    <Sheet title={`📋 小鎮生活指南（${doneCount}/${QUESTS.length}）`}>
      <div className="list">
        {QUESTS.map((q) => {
          const claimed = s.quests[q.id] === 'claimed'
          const ok = claimed || q.check(s)
          return (
            <div key={q.id} className={`list-row ${claimed ? 'faded' : ''}`}>
              <span className="item-icon">{claimed ? '✅' : ok ? '🎁' : '⬜'}</span>
              <div className="grow">
                <b>{q.title}</b>
                <small>{q.hint}・獎勵 {rewardText(q.reward)}</small>
              </div>
              {!claimed && ok && <button className="btn primary small" onClick={() => claim(q.id)}>領取</button>}
            </div>
          )
        })}
      </div>
    </Sheet>
  )
}
function rewardText(r: { money?: number; item?: string; furniture?: string }) {
  if (r.money) return `🐟${r.money}`
  if (r.item) return `${ITEMS[r.item].icon}${ITEMS[r.item].name}`
  if (r.furniture) return `${FURNITURE[r.furniture as FurnitureId].icon}${FURNITURE[r.furniture as FurnitureId].name}`
  return ''
}
// ======================= 料理 =======================
export function CookSheet() {
  const inv = useGame((s) => s.inventory)
  const books = useGame((s) => s.readBooks)
  const cook = (id: string, needs: Record<string, number>) => {
    const g = useGame.getState()
    for (const [k, n] of Object.entries(needs)) g.removeItem(k, n)
    g.addItem(id)
    g.bump('cooked')
    sfx('sparkle')
    toast(`做好了 ${ITEMS[id].icon} ${ITEMS[id].name}！`)
  }
  return (
    <Sheet title="🍳 小廚房">
      <p className="muted">食材在超市買，魚自己釣。去圖書館讀食譜書能學到新料理。</p>
      <div className="list">
        {COOK_RECIPES.map((r) => {
          const locked = r.book && !books.includes(r.book)
          const can = !locked && Object.entries(r.needs).every(([k, n]) => (inv[k] ?? 0) >= n)
          const dish = ITEMS[r.id]
          return (
            <div key={r.id} className={`list-row ${locked ? 'faded' : ''}`}>
              <span className="item-icon">{locked ? '🔒' : dish.icon}</span>
              <div className="grow">
                <b>{locked ? '？？？' : dish.name}</b>
                <small>
                  {locked
                    ? `讀了《${BOOKS.find((b) => b.id === r.book)!.title}》就能學會`
                    : Object.entries(r.needs).map(([k, n]) => `${ITEMS[k].icon}${ITEMS[k].name}×${n}（有 ${inv[k] ?? 0}）`).join('、')}
                </small>
              </div>
              {!locked && <button className="btn primary small" disabled={!can} onClick={() => cook(r.id, r.needs)}>做菜</button>}
            </div>
          )
        })}
      </div>
    </Sheet>
  )
}

// ======================= 房屋擴建 =======================
export function ExpandSheet() {
  const level = useGame((s) => s.homeLevel)
  const money = useGame((s) => s.money)
  const next = HOME_LEVELS[level + 1]
  const upgrade = () => {
    const g = useGame.getState()
    if (!next || !g.spend(next.cost)) return
    const oldS = HOME_LEVELS[level].size
    useGame.setState({ placed: shiftForExpand(g.placed, oldS, next.size), homeLevel: level + 1 })
    sfx('pay')
    sfx('sparkle')
    toast(`房子擴建成「${next.name}」了！`)
    close()
  }
  return (
    <Sheet title="🏠 房屋擴建">
      <p className="prose">木木：「現在是 <b>{HOME_LEVELS[level].name}</b>（{HOME_LEVELS[level].size}×{HOME_LEVELS[level].size} 格）。」</p>
      {next ? (
        <>
          <p className="prose">擴建成 <b>{next.name}</b>（{next.size}×{next.size} 格），費用 🐟{next.cost.toLocaleString()}。家具會自動往中間挪。</p>
          <button className="btn primary big" disabled={money < next.cost} onClick={upgrade}>擴建！</button>
          {money < next.cost && <p className="muted center">還差 🐟{(next.cost - money).toLocaleString()}</p>}
        </>
      ) : (
        <p className="prose">已經是最大的房子了，真氣派！</p>
      )}
    </Sheet>
  )
}

// ======================= 更換房型 =======================
export function HomeLookMenu() {
  const now = useGame((s) => s.homeLook)
  const owned = useGame((s) => s.homeLooks)
  const wares = HOME_LOOKS.map((h): Ware => ({
    id: `home-${h.id}`, name: h.name, icon: h.icon, note: h.note, desc: h.desc, price: h.cost,
    done: h.id === now ? '目前住這間' : undefined,
    use: owned.includes(h.id) ? { label: '換成這間', run: () => { if (useGame.getState().setHomeLook(h.id)) { sfx('sparkle'); toast(`換成「${h.name}」了，回家看看吧！`) } } } : undefined,
    buy: () => {
      if (!useGame.getState().buyHomeLook(h.id)) return false
      sfx('sparkle')
      toast(`搬進「${h.name}」了，回家看看吧！`)
      return true
    },
  }))
  return <ShopMenu sign={{ name: '更換房型', art: 'home-cottage', icon: '🏡', glass: '#a3d3ee' }} wares={wares} hint="只換房子的外觀，室內空間和家具都不變。買過的房型可以隨時免費換回來。" />
}

// ======================= 美容沙龍 =======================
const SALON_COST = 300
export function SalonSheet() {
  const original = useRef<CatLook | null>(useGame.getState().profile?.look ?? null)
  const look = useGame((s) => s.profile!.look)
  const money = useGame((s) => s.money)
  const pattern = PATTERNS.find((p) => p.id === look.pattern)!
  const set = (p: Partial<CatLook>) => useGame.getState().setLook({ ...look, ...p })
  const cancel = () => {
    if (original.current) useGame.getState().setLook(original.current)
    close()
  }
  const apply = () => {
    if (!useGame.getState().spend(SALON_COST)) return toast('魚乾幣不夠……')
    useGame.getState().bump('salon')
    sfx('pay')
    sfx('sparkle')
    toast('剪剪：「……很適合你。」')
    original.current = null
    close()
  }
  return (
    <Sheet title="✂️ 剪剪沙龍" onClose={cancel} side>
      <p className="muted">點選項就會直接換在你身上，看看畫面中間的自己吧！滿意再付款：🐟{SALON_COST}</p>
      <div className="field-label">體型</div>
      <div className="chips row">
        {BREEDS.map((b) => (
          <button key={b.id} className={`chip small ${look.breed === b.id ? 'on' : ''}`} onClick={() => set({ breed: b.id })}>{b.name}</button>
        ))}
      </div>
      <div className="field-label">花色</div>
      <div className="chips row">
        {PATTERNS.map((p) => (
          <button key={p.id} className={`chip small ${look.pattern === p.id ? 'on' : ''}`} onClick={() => set({ pattern: p.id, color1: p.defaults[0], color2: p.defaults[1] })}>{p.name}</button>
        ))}
      </div>
      <div className="field-label">{pattern.color1Label}</div>
      <Swatches value={look.color1} options={FUR_COLORS} onPick={(hex) => set({ color1: hex })} />
      {pattern.usesColor2 && (
        <>
          <div className="field-label">{pattern.color2Label}</div>
          <Swatches value={look.color2} options={FUR_COLORS} onPick={(hex) => set({ color2: hex })} />
        </>
      )}
      <div className="field-label">小記號</div>
      <TuftToggle on={!!look.tuft} onChange={(tuft) => set({ tuft })} />
      <EyePicker look={look} onChange={set} />
      <div className="row">
        <button className="btn grow" onClick={cancel}>不用了</button>
        <button className="btn primary grow" disabled={money < SALON_COST} onClick={apply}>就這樣！（🐟{SALON_COST}）</button>
      </div>
    </Sheet>
  )
}

// ======================= 博物館 =======================
export function MuseumSheet() {
  const museum = useGame((s) => s.museum)
  const inv = useGame((s) => s.inventory)
  const hour = useUi((s) => s.hour)
  const weather = useUi((s) => s.weather)
  const when = nowWhen(hour, weather)
  const donate = (id: string) => {
    if (!useGame.getState().donate(id)) return
    useGame.getState().addMoney(50)
    useGame.getState().addFriendship('boshi', 3)
    sfx('sparkle')
    toast(`捐贈了 ${ITEMS[id].name}！博士送你 🐟50 謝禮`)
  }
  const section = (title: string, ids: string[]) => (
    <>
      <div className="field-label">{title}（{ids.filter((i) => museum.includes(i)).length}/{ids.length}）</div>
      <div className="item-grid">
        {ids.map((id) => {
          const has = museum.includes(id)
          const can = !has && (inv[id] ?? 0) > 0
          return (
            <div key={id} className={`item ${has ? '' : 'faded'}`}>
              <span className="item-icon">{has || can ? ITEMS[id].icon : '❔'}</span>
              <span>{has || can ? ITEMS[id].name : '？？？'}</span>
              {can && <button className="btn primary small" onClick={() => donate(id)}>捐贈</button>}
              {has && <small className="muted">已展示</small>}
              <small className="when">{whenText(id)}</small>
              {availableNow(id, when) && <small className="now">現在出沒</small>}
            </div>
          )
        })}
      </div>
    </>
  )
  const total = COLLECTIBLE_FISH.length + COLLECTIBLE_BUGS.length
  return (
    <Sheet title="🏛️ 小鎮博物館" wide>
      <p className="muted">博士：「每一種生物都值得被記錄！」季節、時段和天氣不同，出現的生物也不一樣。收藏 {museum.length}/{total}{museum.length >= total ? '・🎉 全部收集完成！' : ''}</p>
      {section('🐟 運河的魚', RIVER_FISH_IDS)}
      {section('🌊 海裡的魚', SEA_FISH_IDS)}
      {section('🦋 昆蟲', COLLECTIBLE_BUGS)}
    </Sheet>
  )
}

// ======================= 圖書館 =======================
export function LibrarySheet() {
  const read = useGame((s) => s.readBooks)
  const [open, setOpen] = useState<string | null>(null)
  const book = BOOKS.find((b) => b.id === open)
  if (book)
    return (
      <Sheet title={`${book.icon} ${book.title}`} onClose={() => setOpen(null)}>
        <p className="prose">{book.text}</p>
        <button className="btn primary" onClick={() => setOpen(null)}>闔上書</button>
      </Sheet>
    )
  return (
    <Sheet title="📚 小鎮圖書館">
      <p className="muted">阿墨：「看完的書，知識就是你的了。」</p>
      <div className="list">
        {BOOKS.map((b) => (
          <div key={b.id} className="list-row">
            <span className="item-icon">{b.icon}</span>
            <div className="grow">
              <b>{b.title}</b>
              <small>{read.includes(b.id) ? '已讀' : b.unlocks ? '食譜書・讀了可以學會新料理' : b.recipe ? '手作書・讀了可以學會配方' : '讀物'}</small>
            </div>
            <button
              className="btn small"
              onClick={() => {
                if (!read.includes(b.id)) {
                  useGame.getState().markBook(b.id)
                  useGame.getState().bump('read')
                  if (b.unlocks) toast(`學會了新料理：${ITEMS[b.unlocks].name}`)
                  if (b.recipe) learn(b.recipe)
                }
                sfx('click')
                setOpen(b.id)
              }}
            >閱讀</button>
          </div>
        ))}
      </div>
    </Sheet>
  )
}

// ======================= 郵局 =======================
export function PostSheet() {
  const inv = useGame((s) => s.inventory)
  const friendship = useGame((s) => s.friendship)
  const [to, setTo] = useState<string>('')
  const [gift, setGift] = useState<string>('')
  const letters = inv.letter ?? 0
  const giftable = Object.keys(inv).filter((k) => inv[k] > 0 && ITEMS[k] && !['tool', 'letter'].includes(ITEMS[k].cat))
  const send = () => {
    const g = useGame.getState()
    if (!to || !g.removeItem('letter')) return
    let bonus = 5
    if (gift && g.removeItem(gift)) bonus += NPCS[to].likes.includes(gift) ? 6 : 3
    g.addFriendship(to, bonus)
    g.bump('letters')
    sfx('ding')
    toast(`信寄給${NPCS[to].name}了！好感度 +${bonus}`)
    close()
  }
  return (
    <Sheet title="✉️ 寄信">
      <p className="muted">需要一張信紙（持有 {letters}）。可以附上一件禮物。</p>
      {letters === 0 ? (
        <p className="prose">沒有信紙了，跟飛飛買一張吧。</p>
      ) : (
        <>
          <div className="field-label">寄給誰</div>
          <div className="chips row">
            {Object.values(NPCS).filter((n) => (friendship[n.id] ?? 0) > 0).map((n) => (
              <button key={n.id} className={`chip small ${to === n.id ? 'on' : ''}`} onClick={() => setTo(n.id)}>{n.name}</button>
            ))}
          </div>
          <div className="field-label">附上禮物（可不選）</div>
          <div className="chips row">
            <button className={`chip small ${gift === '' ? 'on' : ''}`} onClick={() => setGift('')}>不附</button>
            {giftable.map((k) => (
              <button key={k} className={`chip small ${gift === k ? 'on' : ''}`} onClick={() => setGift(k)}>{ITEMS[k].icon}{ITEMS[k].name}</button>
            ))}
          </div>
          <button className="btn primary big" disabled={!to} onClick={send}>寄出</button>
        </>
      )}
    </Sheet>
  )
}

export function Mailbox() {
  const mail = useGame((s) => s.mail)
  const [open, setOpen] = useState<string | null>(null)
  const m = mail.find((x) => x.id === open)
  if (m)
    return (
      <Sheet title={m.title} onClose={() => setOpen(null)}>
        <p className="prose">{m.text}</p>
        <p className="muted">—— {m.from === 'system' ? '貓咪小鎮' : NPCS[m.from]?.name}・{m.day}</p>
        {m.gift && (
          <button
            className="btn primary"
            onClick={() => {
              useGame.getState().takeMailGift(m.id)
              sfx('sparkle')
              toast(`收下了 ${ITEMS[m.gift!].icon}${ITEMS[m.gift!].name}`)
            }}
          >收下附件 {ITEMS[m.gift].icon}</button>
        )}
        {m.recipe && (
          <button
            className="btn primary"
            onClick={() => {
              learn(m.recipe!)
              useGame.getState().takeMailGift(m.id)
            }}
          >收下配方 📜</button>
        )}
        <button className="btn" onClick={() => setOpen(null)}>返回</button>
      </Sheet>
    )
  return (
    <Sheet title="📬 信箱">
      {mail.length === 0 ? (
        <p className="muted">沒有信。和居民變熟之後，他們會寫信給你。</p>
      ) : (
        <div className="list">
          {mail.map((x) => (
            <button
              key={x.id}
              className={`list-row btn-row ${x.read ? 'faded' : ''}`}
              onClick={() => {
                useGame.getState().readMail(x.id)
                setOpen(x.id)
              }}
            >
              <span className="item-icon">{x.read ? '📭' : '✉️'}</span>
              <div className="grow">
                <b>{x.title}</b>
                <small>{x.day}{x.gift ? '・附禮物 🎁' : ''}</small>
              </div>
            </button>
          ))}
        </div>
      )}
    </Sheet>
  )
}

// ======================= 鎮公所 =======================
export function TownhallSheet() {
  const s = useGame()
  const fest = festivalOf()
  const festKey = fest ? `fest:${fest.id}` : ''
  const festClaimed = fest ? (s.stats[festKey] ?? 0) > 0 : true
  const progress = (t: (typeof s.daily.tasks)[number]) => (t.kind === 'deliver' ? (t.done ? 1 : 0) : Math.min(t.need, (s.stats[t.stat!] ?? 0) - t.base))
  const claim = (id: string) => {
    const g = useGame.getState()
    const t = g.daily.tasks.find((x) => x.id === id)
    if (!t) return
    g.addMoney(t.reward)
    g.setDaily({ ...g.daily, tasks: g.daily.tasks.map((x) => (x.id === id ? { ...x, done: true, reward: 0 } : x)) })
    g.bump('dailyDone')
    sfx('coin')
    toast(`委託完成！+🐟${t.reward}`)
  }
  const claimFest = () => {
    if (!fest?.gift || festClaimed) return
    const g = useGame.getState()
    const [kind, val] = fest.gift.includes(':') ? fest.gift.split(':') : ['item', fest.gift]
    if (kind === 'furniture') g.addFurniture(val as FurnitureId)
    else if (kind === 'money') g.addMoney(Number(val))
    else g.addItem(val)
    g.bump(festKey)
    sfx('sparkle')
    toast('收到節慶禮物！')
  }
  return (
    <Sheet title="📋 鎮公所佈告欄">
      {fest && (
        <div className="festival-card">
          <b>{fest.icon} {fest.name}</b>
          <p>{fest.desc}</p>
          {fest.gift && (festClaimed ? <small className="muted">已領取節慶禮物</small> : <button className="btn primary small" onClick={claimFest}>領取節慶禮物</button>)}
          {fest.contest && <ContestCard fest={fest} />}
        </div>
      )}
      <MarketNews />
      <div className="row">
        <button className="btn small" onClick={() => useUi.getState().setModal({ kind: 'calendar' })}>📅 小鎮行事曆</button>
        <button className="btn small" onClick={() => useUi.getState().setModal({ kind: 'market' })}>📈 魚蟲行情</button>
      </div>
      <div className="field-label">今日委託・{s.daily.day || todayKey()}</div>
      <div className="list">
        {s.daily.tasks.map((t) => {
          const p = progress(t)
          const finished = t.reward === 0
          const ready = !finished && p >= t.need
          return (
            <div key={t.id} className={`list-row ${finished ? 'faded' : ''}`}>
              <span className="item-icon">{finished ? '✅' : ready ? '🎁' : '📌'}</span>
              <div className="grow">
                <b>{t.text}</b>
                <small>{t.kind === 'deliver' ? (t.done ? '已送達' : `用「送禮」交給${NPCS[t.npc!].name}`) : `進度 ${Math.max(0, p)}/${t.need}`}{!finished && `・獎勵 🐟${t.reward}`}</small>
              </div>
              {ready && <button className="btn primary small" onClick={() => claim(t.id)}>領取</button>}
            </div>
          )
        })}
      </div>
      <p className="muted">委託每天早上更新。</p>
    </Sheet>
  )
}

// ======================= 魚蟲行情 =======================
function MarketNews() {
  const inv = useGame((s) => s.inventory)
  const tip = rumor()
  return (
    <div className="market-card">
      <b>📈 今日高價收購（{HOT_RATE} 倍）</b>
      <div className="market-hot">
        {hotPicks().map((id) => (
          <div key={id}>
            <span className="item-icon">{ITEMS[id].icon}</span>
            <div>
              <b>{ITEMS[id].name}{inv[id] ? ` ×${inv[id]}` : ''}</b>
              <small>🐟{sellPrice(id)}<s>{ITEMS[id].sell}</s></small>
            </div>
          </div>
        ))}
      </div>
      <small className="muted">🗞️ 傳聞：明天{ITEMS[tip].name}的價格會大漲，有的話不妨先留著。</small>
    </div>
  )
}
export function MarketSheet() {
  const inv = useGame((s) => s.inventory)
  const month = new Date().getMonth() + 1
  const hot = hotPicks()
  const byRate = (a: string, b: string) => marketRate(b) - marketRate(a)
  const rest = (ids: string[]) => ids.filter((id) => !hot.includes(id)).sort(byRate)
  const mine = rest([...COLLECTIBLE_FISH, ...COLLECTIBLE_BUGS].filter((id) => (inv[id] ?? 0) > 0))
  const season = (list: typeof FISH) => rest(list.filter((e) => hasMarket(e.id) && !mine.includes(e.id) && (!e.months || e.months.includes(month))).map((e) => e.id))
  const groups: [string, string[]][] = [['🎒 你背包裡的', mine], ['🎣 這個月運河的魚', season(FISH)], ['🌊 這個月的海水魚', season(SEA_FISH)], ['🦋 這個月的蟲', season(BUGS)]]
  return (
    <Sheet title="📈 今日魚蟲行情">
      <MarketNews />
      {groups.map(([title, ids]) => ids.length > 0 && (
        <div key={title}>
          <div className="field-label">{title}</div>
          <div className="market-grid">
            {ids.map((id) => (
              <div key={id} className="list-row">
                <span className="item-icon">{ITEMS[id].icon}</span>
                <div className="grow">
                  <b>{ITEMS[id].name}{inv[id] ? ` ×${inv[id]}` : ''}</b>
                  <PriceTag id={id} />
                </div>
              </div>
            ))}
          </div>
        </div>
      ))}
      <p className="muted">價格每天更新。便利商店和釣具昆蟲屋的收購價一樣。</p>
    </Sheet>
  )
}

// ======================= 大賽 =======================
const CONTEST_TIERS = [
  { min: 300, name: '金牌', icon: '🥇', money: 1500 },
  { min: 150, name: '銀牌', icon: '🥈', money: 700 },
  { min: 1, name: '銅牌', icon: '🥉', money: 300 },
]
function ContestCard({ fest }: { fest: NonNullable<ReturnType<typeof festivalOf>> }) {
  const best = useGame((s) => s.stats[`contest:${fest.contestId}`] ?? 0)
  const bestItem = useGame((s) => s.stats[`contestItem:${fest.contestId}`])
  const claimed = useGame((s) => (s.stats[`contestClaimed:${fest.contestId}`] ?? 0) > 0)
  const tier = CONTEST_TIERS.find((t) => best >= t.min)
  const what = fest.contest === 'fish' ? '魚' : '蟲'
  const pool = fest.contest === 'fish' ? COLLECTIBLE_FISH : COLLECTIBLE_BUGS
  const item = bestItem ? pool[bestItem - 1] : undefined
  return (
    <div className="contest">
      <p>目前成績：{item ? `${ITEMS[item].icon} ${ITEMS[item].name}（${best} 分）` : `還沒有${what}`}</p>
      <small className="muted">金牌 300 分以上・銀牌 150 分以上・分數 = 價值</small>
      {claimed ? (
        <small className="muted">已登記，獎品已領取</small>
      ) : (
        <button
          className="btn primary small"
          disabled={!tier}
          onClick={() => {
            if (!tier) return
            const g = useGame.getState()
            g.addMoney(tier.money)
            g.bump(`contestClaimed:${fest.contestId}`)
            g.bump('contestWins')
            sfx('catch')
            toast(`${tier.icon} 拿到${tier.name}！獎金 🐟${tier.money}`)
          }}
        >登記成績{tier ? `（${tier.icon}${tier.name}）` : ''}</button>
      )}
    </div>
  )
}

// ======================= 行事曆 =======================
export function CalendarSheet() {
  const list = calendar()
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  return (
    <Sheet title="📅 小鎮行事曆">
      <p className="muted">節慶跟現實日期同步，按照下一次舉辦的時間排列。</p>
      <div className="list">
        {list.map((e) => {
          const days = e.next ? Math.round((e.next.getTime() - today.getTime()) / 86400000) : null
          return (
            <div key={e.key} className={`list-row ${days === 0 ? 'on' : ''}`}>
              <span className="item-icon">{e.icon}</span>
              <div className="grow">
                <b>{e.name}</b>
                <small>{e.when}</small>
              </div>
              <span className="tag">{days === 0 ? '今天！' : days !== null ? `${days} 天後` : ''}</span>
            </div>
          )
        })}
      </div>
    </Sheet>
  )
}

// ======================= 手作台 =======================
export function CraftSheet() {
  const known = useGame((s) => s.recipes)
  const inv = useGame((s) => s.inventory)
  const list = [...RECIPES].sort((a, b) => Number(!known.includes(a.id)) - Number(!known.includes(b.id)))
  return (
    <Sheet title="🔨 貓爪工坊（手作台）" wide>
      <p className="muted">搖樹、敲石頭、撿地上的東西收集素材，就能做出家具和工具。做好的家具會放進家裡的收納。</p>
      <div className="list">
        {list.map((r) => {
          const has = known.includes(r.id)
          const ok = has && Object.entries(r.needs).every(([id, n]) => (inv[id] ?? 0) >= n)
          return (
            <div key={r.id} className={`list-row ${has ? '' : 'faded'}`}>
              <span className="item-icon">{has ? recipeIcon(r) : '📜'}</span>
              <div className="grow">
                <b>{has ? recipeName(r) : '？？？'}</b>
                {has ? (
                  <small className="needs">
                    {Object.entries(r.needs).map(([id, n]) => (
                      <span key={id} className={(inv[id] ?? 0) >= n ? 'ok' : 'lack'}>
                        {ITEMS[id].icon}{ITEMS[id].name} {inv[id] ?? 0}/{n}
                      </span>
                    ))}
                  </small>
                ) : (
                  <small>取得方式：{r.hint}</small>
                )}
              </div>
              {has && (
                <button
                  className="btn primary small"
                  disabled={!ok}
                  onClick={() => {
                    if (craft(r)) toast(`做好了 ${recipeIcon(r)} ${recipeName(r)}！${r.result.kind === 'furniture' ? '（已放進收納）' : ''}`)
                  }}
                >做</button>
              )}
            </div>
          )
        })}
      </div>
    </Sheet>
  )
}

// ======================= 庭院 =======================
export function YardSheet({ slot }: { slot: number }) {
  const s = useGame((g) => g.yard[slot])
  const inv = useGame((g) => g.inventory)
  const storage = useGame((g) => g.storage)
  const seeds = Object.keys(inv).filter((k) => inv[k] > 0 && ITEMS[k]?.cat === 'seed')
  const furn = (Object.keys(storage) as FurnitureId[]).filter((k) => (storage[k] ?? 0) > 0 && outdoorOk(k))
  const clear = () => {
    const g = useGame.getState()
    if (s?.kind === 'furniture') g.addFurniture(s.id)
    g.setYard(slot, null)
    sfx('place')
    useUi.getState().setModal(null)
  }
  if (s?.kind === 'flower') {
    const st = stageOf(s)
    const watered = s.last === todayKey()
    return (
      <Sheet title={`${ITEMS[CROP_OF[s.seed].item].icon} ${isVeg(s.seed) ? '菜園' : '花圃'}`}>
        <p>{ITEMS[s.seed].name.replace('種子', '')}・{stageName(s.seed, st)}{st < BLOOM && `（還要澆 ${BLOOM - st} 天水）`}</p>
        <p className="muted">{watered ? '今天已經澆過水了。' : '今天還沒澆水。'}下雨天會自動澆水。</p>
        <div className="row">
          {st < BLOOM && <button className="btn primary" disabled={watered} onClick={() => water(slot)}>💧 澆水</button>}
          {st >= BLOOM && <button className="btn primary" onClick={() => pick(slot)}>{isVeg(s.seed) ? '🧺 採收' : '✂️ 摘一朵'}</button>}
          <button className="btn" onClick={clear}>鏟掉</button>
        </div>
      </Sheet>
    )
  }
  if (s?.kind === 'furniture') {
    const f = FURNITURE[s.id]
    return (
      <Sheet title={`${f.icon} ${f.name}`}>
        <div className="row">
          <button className="btn" onClick={() => useGame.getState().setYard(slot, { ...s, rot: s.rot + Math.PI / 2 })}>🔄 轉向</button>
          <button className="btn" onClick={clear}>📦 收回收納</button>
        </div>
      </Sheet>
    )
  }
  return (
    <Sheet title="🌱 整理花圃">
      <div className="field-label">種花、種菜</div>
      {seeds.length ? (
        <div className="list">
          {seeds.map((id) => (
            <div key={id} className="list-row">
              <span className="item-icon">{ITEMS[CROP_OF[id].item].icon}</span>
              <div className="grow"><b>{ITEMS[id].name}</b><small>持有 {inv[id]}</small></div>
              <button className="btn primary small" onClick={() => plant(slot, id)}>種下</button>
            </div>
          ))}
        </div>
      ) : (
        <p className="muted">沒有種子。小葵花店賣花的種子（依季節不同），玻璃溫室賣蔬菜種子。</p>
      )}
      <div className="field-label">擺戶外家具</div>
      {furn.length ? (
        <div className="list">
          {furn.map((id) => (
            <div key={id} className="list-row">
              <span className="item-icon">{FURNITURE[id].icon}</span>
              <div className="grow"><b>{FURNITURE[id].name}</b><small>收納 {storage[id]}</small></div>
              <button
                className="btn small"
                onClick={() => {
                  const g = useGame.getState()
                  g.useStored(id)
                  g.setYard(slot, { kind: 'furniture', id, rot: 0 })
                  sfx('place')
                  useUi.getState().setModal(null)
                }}
              >擺這裡</button>
            </div>
          ))}
        </div>
      ) : (
        <p className="muted">收納裡沒有適合放在戶外的家具。</p>
      )}
    </Sheet>
  )
}

// ======================= 旅行商人 =======================
type Good = { kind: 'furniture'; id: FurnitureId; price: number } | { kind: 'item'; id: string; price: number }
const WARES: Good[] = [
  { kind: 'furniture', id: 'luckycat', price: 1200 },
  { kind: 'furniture', id: 'fishpillow', price: 600 },
  { kind: 'furniture', id: 'catlamp', price: 900 },
  { kind: 'furniture', id: 'sakuraLamp', price: 800 },
  { kind: 'furniture', id: 'stoneLantern', price: 700 },
  { kind: 'furniture', id: 'ironLamp', price: 900 },
  { kind: 'furniture', id: 'cloverFrame', price: 750 },
  { kind: 'item', id: 'seedGold', price: 480 },
  { kind: 'item', id: 'iron', price: 160 },
]
export function MerchantSheet() {
  // 選擇器一定要回傳原本的物件：每次回傳新的 [] 會讓畫面無限重畫而當掉
  const gather = useGame((s) => s.gather)
  const bought = gather.day === todayKey() ? gather.used : []
  const today = dailyPick(WARES.slice(0, 7), 3, 'merchant').concat(WARES.slice(7))
  const wares = today.map((w, i): Ware => {
    const def = w.kind === 'furniture' ? FURNITURE[w.id] : ITEMS[w.id]
    return {
      id: w.id, name: def.name, icon: def.icon, price: w.price,
      note: w.kind === 'furniture' ? '稀有家具' : CAT_LABEL[ITEMS[w.id].cat],
      desc: w.kind === 'furniture' ? '別的地方買不到，買了會送到家裡的收納。' : ITEMS[w.id].desc,
      tag: i < 3 ? '今日限定' : undefined,
      done: bought.includes(`merchant-${i}`) ? '賣完了' : undefined,
      buy: () => {
        const g = useGame.getState()
        if (g.gathered(`merchant-${i}`) || !g.spend(w.price)) return false
        g.gatherOnce(`merchant-${i}`)
        if (w.kind === 'furniture') g.addFurniture(w.id)
        else g.addItem(w.id)
        g.bump('merchantBought')
        toast(w.kind === 'furniture' ? `${def.name} 已送到收納！` : `買了 ${def.icon}${def.name}`)
        return true
      },
    }
  })
  return <ShopMenu sign={{ name: '喵吉的旅行貨攤', icon: '🧳', art: 'signCase', glass: '#eab184' }} wares={wares} hint="每件貨今天只有一個，下次來會換別的。" />
}
