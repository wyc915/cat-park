import { ZODIAC, zodiacArt, zodiacOf, type Zodiac, type ZodiacId } from '../data/zodiac'
import { useGame } from '../store/game'
import { useUi } from '../store/ui'
import { sfx } from '../systems/audio'
import { Sheet } from './Modals'

/** 最亮那顆：紙剪的五角星 */
const STAR = `M${Array.from({ length: 10 }, (_, i) => { const a = ((i * 36 - 90) * Math.PI) / 180, r = i % 2 ? 1 : 2; return `${(Math.cos(a) * r).toFixed(2)} ${(Math.sin(a) * r).toFixed(2)}` }).join('L')}Z`

/** 貓咪上方夜空裡的星星與連線 */
function Stars({ z, draw }: { z: Zodiac; draw?: boolean }) {
  let n = 0
  return (
    <svg className={`star-lines ${draw ? 'draw' : ''}`} viewBox="0 0 100 100" style={{ color: z.ink }} aria-hidden>
      {z.paths.flatMap((p, k) => p.slice(1).map((b, i) => {
        const [x1, y1] = z.stars[p[i]], [x2, y2] = z.stars[b]
        return <line key={`${k}-${i}`} x1={x1} y1={y1} x2={x2} y2={y2} pathLength={1} style={{ animationDelay: `${0.5 + n++ * 0.09}s` }} />
      }))}
      {z.stars.map(([x, y], i) => {
        const big = i === z.bright
        return (
          <g key={i} className="star" style={{ animationDelay: `${(i * 0.37) % 2.6}s` }}>
            {big ? <path d={STAR} transform={`translate(${x} ${y})`} /> : <circle cx={x} cy={y} r={0.75} />}
          </g>
        )
      })}
    </svg>
  )
}

/** 望遠鏡裡的星空圖；fresh = 第一次看到，back = 從背包點進來的 */
export function StarChart({ id, fresh, back }: { id: ZodiacId; fresh?: boolean; back?: boolean }) {
  const found = useGame((s) => s.skyCharts.found)
  const z = zodiacOf(id)!
  const album = () => useUi.getState().setModal({ kind: 'bag', tab: 'sky' })
  return (
    <Sheet title={back ? `${z.symbol}\uFE0E ${z.name}` : '🔭 今晚的星空'} onClose={back ? album : undefined}>
      <div className={`star-chart ${back ? '' : 'scope'}`}>
        <img src={zodiacArt(z.id)} alt={`${z.name}的星空圖`} draggable={false} />
        <Stars z={z} draw={!back} />
      </div>
      <div className="star-info">
        {fresh && <span className="star-new">✨ 新的星空圖！</span>}
        {!back && <h3>{z.symbol}{'\uFE0E'} {z.name}</h3>}
        <small>{z.dates}・最亮的星：{z.star}{back && found[id] ? `・${found[id]} 收集` : ''}</small>
        <p>{z.text}</p>
      </div>
      {back ? (
        <button className="btn primary big" onClick={album}>回到星空圖</button>
      ) : (
        <>
          <p className="muted center">{fresh ? '已經收進背包的「星空圖」。' : ''}今天的望遠鏡都對著這個星座，明天再來看別的吧。</p>
          <button className="btn primary big" onClick={album}>看看收集（{Object.keys(found).length}／{ZODIAC.length}）</button>
        </>
      )}
    </Sheet>
  )
}

/** 背包的「星空圖」分頁 */
export function SkyAlbum() {
  const found = useGame((s) => s.skyCharts.found)
  const n = Object.keys(found).length
  return (
    <>
      <p className="muted">
        已收集 {n}／{ZODIAC.length} 張。{n === ZODIAC.length ? '十二貓星座全部到齊了！' : '晚上到星空天文台看望遠鏡，每天會看到一張。'}
      </p>
      <div className="sky-album">
        {ZODIAC.map((z) => found[z.id] ? (
          <button key={z.id} onClick={() => { sfx('press'); useUi.getState().setModal({ kind: 'starChart', id: z.id, back: true }) }}>
            <span className="star-chart"><img src={zodiacArt(z.id)} alt="" loading="lazy" draggable={false} /><Stars z={z} /></span>
            <b>{z.name}</b>
          </button>
        ) : (
          <div key={z.id} className="locked" aria-label="還沒收集到的星空圖">
            <span className="star-chart"><i>?</i></span>
            <b>？？？</b>
          </div>
        ))}
      </div>
    </>
  )
}
