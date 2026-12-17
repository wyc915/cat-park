import { useEffect, useState } from 'react'
import { shootPortraits } from '../cat/portrait'
import { buildingOf } from '../data/buildings'
import { BREEDS, PATTERNS } from '../data/cat'
import { ITEMS } from '../data/items'
import { BIOS, PERSONALITY } from '../data/npcBios'
import { NPCS, activeEntry, friendshipHearts, type NpcDef, type ScheduleEntry } from '../data/npcs'
import { useGame } from '../store/game'
import { useUi } from '../store/ui'
import { BIRTHDAYS, isBirthday } from '../systems/residents'
import { formatHour } from '../systems/time'
import { Sheet } from './Modals'

const WEEK = ['日', '一', '二', '三', '四', '五', '六']
const placeOf = (e: ScheduleEntry) => (e.scene === 'world' ? '戶外' : buildingOf(e.scene)?.name ?? '')
const cats = Object.values(NPCS)

/** 小鎮說明：所有居民的名單，點一隻看牠的個性、喜好與作息 */
export function TownGuide() {
  const [photos, setPhotos] = useState<Record<string, string>>({})
  const [pick, setPick] = useState<string | null>(null)
  const stats = useGame((s) => s.stats)
  const friendship = useGame((s) => s.friendship)
  useEffect(() => shootPortraits(setPhotos), [])

  const met = (id: string) => (stats[`met:${id}`] ?? 0) > 0 || (friendship[id] ?? 0) > 0
  if (pick) return <CatPage npc={NPCS[pick]} photo={photos[pick]} met={met(pick)} back={() => setPick(null)} />

  return (
    <Sheet title="🐾 小鎮說明" wide>
      <p className="muted">小鎮裡住著 {cats.length} 隻貓，你已經認識 {cats.filter((n) => met(n.id)).length} 隻。點一隻看看牠的個性和喜好。</p>
      <div className="cat-grid">
        {cats.map((n) => (
          <button key={n.id} className="cat-card" onClick={() => setPick(n.id)}>
            <Face src={photos[n.id]} />
            <b>{n.name}</b>
            <small>{n.title}</small>
            <em className={met(n.id) ? 'pal' : ''}>{met(n.id) ? friendshipHearts(friendship[n.id] ?? 0) : '還沒認識'}</em>
          </button>
        ))}
      </div>
    </Sheet>
  )
}

function Face({ src, big }: { src?: string; big?: boolean }) {
  return <span className={`cat-face ${big ? 'big' : ''}`}>{src ? <img src={src} alt="" /> : '🐾'}</span>
}

function CatPage({ npc, photo, met, back }: { npc: NpcDef; photo?: string; met: boolean; back: () => void }) {
  const f = useGame((s) => s.friendship[npc.id] ?? 0)
  const hour = useUi((s) => s.hour)
  const now = activeEntry(npc, hour)
  const p = PERSONALITY[npc.personality]
  const bday = BIRTHDAYS[npc.id]
  const breed = BREEDS.find((b) => b.id === npc.look.breed)!.name
  const pattern = PATTERNS.find((q) => q.id === npc.look.pattern)!.name
  return (
    <Sheet title={`${npc.name}${isBirthday(npc.id) ? ' 🎂' : ''}`} wide>
      <button className="btn small" onClick={back}>← 所有貓咪</button>
      <div className="cat-intro">
        <Face src={photo} big />
        <div className="grow">
          <b>{npc.title}</b>
          <small>{breed}・{pattern}</small>
          <small className={met ? 'pal' : ''}>{met ? friendshipHearts(f) : '還沒認識'}</small>
          <small>📍 {now ? `現在在${placeOf(now)}${now.note ? `，${now.note}` : ''}` : '現在休息中'}</small>
        </div>
      </div>
      <p className="cat-bio">{BIOS[npc.id]}</p>

      <div className="field-label">個性</div>
      <p className="cat-line"><span className="cat-tag">{p.label}</span>{p.desc}</p>

      <div className="field-label">喜歡的東西（送禮會特別開心）</div>
      <div className="cat-likes">
        {npc.likes.filter((id) => ITEMS[id]).map((id) => <span key={id} className="cat-tag">{ITEMS[id].icon} {ITEMS[id].name}</span>)}
      </div>

      <div className="field-label">平常在哪裡{npc.visitDays && `（只有星期${npc.visitDays.map((d) => WEEK[d]).join('、')}會來）`}</div>
      {npc.schedule.map((e) => (
        <p key={e.from} className="cat-line">
          <b>{e.from === 0 && e.to === 24 ? '全天' : `${formatHour(e.from)}–${formatHour(e.to)}`}</b>
          {placeOf(e)}{e.note && `・${e.note}`}
        </p>
      ))}

      {bday && (
        <>
          <div className="field-label">生日</div>
          <p className="cat-line">🎂 {bday[0]} 月 {bday[1]} 日</p>
        </>
      )}
    </Sheet>
  )
}
