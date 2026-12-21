import { CAT_PRESETS } from '../data/catPresets'
import { BEAN_EYE, BREEDS, EYE_COLORS, FUR_COLORS, PATTERNS, eyesOf, randomName, type CatLook } from '../data/cat'
import { doorSpawn } from '../data/buildings'
import { useCreator } from '../store/creator'
import { useGame } from '../store/game'
import { useUi } from '../store/ui'

export function CreatorPanel() {
  const { name, look, setName, setLook } = useCreator()
  const pattern = PATTERNS.find((p) => p.id === look.pattern)!

  const start = () => {
    const n = name.trim() || randomName()
    useGame.getState().createCat(n, look)
    useUi.getState().goTo('world', doorSpawn('home'))
    setTimeout(
      () =>
        useUi.getState().setModal({
          kind: 'message',
          title: `歡迎來到貓咪小鎮，${n}！`,
          text:
            '電腦：WASD／方向鍵移動，點地面也能走過去，靠近東西按 E 或空白鍵互動。\n手機：左下角搖桿移動，點右下角按鈕互動。\n\n去咖啡廳找可可打工賺魚乾幣，再回家買家具佈置吧！小鎮的時間和你所在的地方同步。',
        }),
      600,
    )
  }

  return (
    <div className="creator">
      <h1 className="creator-title">捏一隻你的貓</h1>
      <p className="creator-hint">拖曳貓咪可以旋轉</p>

      <section>
        <label className="field-label">設定稿花色</label>
        <div style={{display:'flex', flexWrap:'wrap', gap:5}}>
          {CAT_PRESETS.map(([title, preset]) => <button type="button" key={title} className="chip small"
            onClick={() => setLook({...preset})}>{title}</button>)}
        </div>
        <label className="field-label">名字</label>
        <div className="name-row">
          <input value={name} maxLength={8} onChange={(e) => setName(e.target.value)} placeholder="幫貓咪取名字" />
          <button className="btn icon" onClick={() => setName(randomName())} title="隨機取名">🎲</button>
        </div>
      </section>

      <section>
        <label className="field-label">品種</label>
        <div className="chips">
          {BREEDS.map((b) => (
            <button key={b.id} className={`chip ${look.breed === b.id ? 'on' : ''}`} onClick={() => setLook({ breed: b.id })}>
              <b>{b.name}</b>
              <small>{b.desc}</small>
            </button>
          ))}
        </div>
      </section>

      <section>
        <label className="field-label">花色</label>
        <div className="chips row">
          {PATTERNS.map((p) => (
            <button
              key={p.id}
              className={`chip small ${look.pattern === p.id ? 'on' : ''}`}
              onClick={() => setLook({ pattern: p.id, color1: p.defaults[0], color2: p.defaults[1] })}
            >
              {p.name}
            </button>
          ))}
        </div>
      </section>

      <section>
        <label className="field-label">{pattern.color1Label}</label>
        <Swatches value={look.color1} options={FUR_COLORS} onPick={(hex) => setLook({ color1: hex })} />
        {pattern.usesColor2 && (
          <>
            <label className="field-label">{pattern.color2Label}</label>
            <Swatches value={look.color2} options={FUR_COLORS} onPick={(hex) => setLook({ color2: hex })} />
          </>
        )}
        <label className="field-label">小記號</label>
        <TuftToggle on={!!look.tuft} onChange={(tuft) => setLook({ tuft })} />
        <EyePicker look={look} onChange={setLook} />
      </section>

      <button className="btn primary big" onClick={start}>開始生活 →</button>
    </div>
  )
}

/** 額頭一小撮白毛（茶茶的招牌） */
export function TuftToggle({ on, onChange }: { on: boolean; onChange: (v: boolean) => void }) {
  return (
    <div className="chips row">
      <button className={`chip small ${!on ? 'on' : ''}`} onClick={() => onChange(false)}>沒有</button>
      <button className={`chip small ${on ? 'on' : ''}`} onClick={() => onChange(true)}>額頭一撮白毛</button>
    </div>
  )
}

export function Swatches({ value, options, onPick }: { value: string; options: { name: string; hex: string }[]; onPick: (hex: string) => void }) {
  return (
    <div className="swatches">
      {options.map((o) => (
        <button key={o.hex} className={`swatch ${value === o.hex ? 'on' : ''}`} style={{ background: o.hex }} title={o.name} aria-label={o.name} onClick={() => onPick(o.hex)} />
      ))}
    </div>
  )
}

const GOLD = '#f2cf3c'
const BLUE = '#6fb4ef'
/** 剛打開異色瞳：經典的一金一藍（原本是豆豆眼就從金色開始） */
function oddPair(l: string) {
  const eyeL = l === BEAN_EYE ? GOLD : l
  return { eyeL, eyeR: eyeL === BLUE ? GOLD : BLUE }
}
/** 眼睛顏色：兩眼同色，或打開異色瞳分別挑左右眼 */
export function EyePicker({ look, onChange }: { look: CatLook; onChange: (p: Partial<CatLook>) => void }) {
  const [l, r] = eyesOf(look)
  const odd = l !== r
  const both = (hex: string) => onChange({ eyeL: hex === BEAN_EYE ? undefined : hex, eyeR: hex === BEAN_EYE ? undefined : hex })
  return (
    <>
      <div className="field-label">眼睛</div>
      <div className="chips row">
        <button className={`chip small ${!odd ? 'on' : ''}`} onClick={() => both(l)}>兩眼同色</button>
        <button className={`chip small ${odd ? 'on' : ''}`} onClick={() => !odd && onChange(oddPair(l))}>異色瞳</button>
      </div>
      {odd ? (
        <>
          <div className="field-label">左眼</div>
          <Swatches value={l} options={EYE_COLORS} onPick={(hex) => onChange({ eyeL: hex, eyeR: r })} />
          <div className="field-label">右眼</div>
          <Swatches value={r} options={EYE_COLORS} onPick={(hex) => onChange({ eyeL: l, eyeR: hex })} />
        </>
      ) : (
        <Swatches value={l} options={EYE_COLORS} onPick={both} />
      )}
    </>
  )
}
