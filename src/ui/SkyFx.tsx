import { useEffect, useState } from 'react'
import { useGame } from '../store/game'
import { useUi } from '../store/ui'
import { sfx } from '../systems/audio'
import { useRace } from '../systems/raceway'

/** 天空的特別景象（固定俯視鏡頭看不到天空，所以畫在畫面上緣） */
export function SkyFx() {
  const sky = useUi((s) => s.sky)
  const scene = useUi((s) => s.scene)
  if ((scene !== 'world' && scene !== 'raceway') || !sky) return null
  return sky === 'rainbow' ? <div className="sky-rainbow" /> : <Meteors />
}

const MAX_WISH = 3

function Meteors() {
  const [stars, setStars] = useState<{ id: number; x: number; y: number }[]>([])
  const [canWish, setCanWish] = useState(false)
  const racing = useRace((s) => s.driving || !!s.result) // 比賽和頒獎時只看流星，不放按鈕
  useEffect(() => {
    let id = 0
    let timer = 0
    const spawn = () => {
      const s = { id: ++id, x: 20 + Math.random() * 70, y: Math.random() * 12 }
      setStars((l) => [...l.slice(-3), s])
      setCanWish(true)
      window.setTimeout(() => setCanWish(false), 1800)
      timer = window.setTimeout(spawn, 3500 + Math.random() * 6000)
    }
    timer = window.setTimeout(spawn, 1500)
    return () => window.clearTimeout(timer)
  }, [])
  const wish = () => {
    const g = useGame.getState()
    const ui = useUi.getState()
    const n = [0, 1, 2].filter((i) => g.gathered(`wish-${i}`)).length
    if (n >= MAX_WISH) return ui.showToast('今晚已經許了好多願望了')
    g.gatherOnce(`wish-${n}`)
    g.bump('wishes')
    sfx('sparkle')
    setCanWish(false)
    // 星星碎片隔天早上會出現在家門口（存到明天的地上物品）
    g.setPendingStars((g.pendingStars ?? 0) + 1)
    ui.showToast('🌠 許好願了……明天早上家門口好像會有好事')
  }
  return (
    <>
      <div className="sky-night">
        {stars.map((s) => (
          <span key={s.id} className="meteor" style={{ left: `${s.x}%`, top: `${s.y}%` }} />
        ))}
      </div>
      {canWish && !racing && (
        <button className="btn primary wish-btn" onClick={wish}>
          🌠 許願
        </button>
      )}
    </>
  )
}
