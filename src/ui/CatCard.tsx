import { Canvas } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import { CatModel } from '../cat/CatModel'
import { buildingOf } from '../data/buildings'
import { BEAN_EYE, BREEDS, EYE_COLORS, PATTERNS, eyesOf, type CatLook } from '../data/cat'
import type { WearSlot } from '../data/items'
import { ITEMS } from '../data/items'
import { BIOS, PERSONALITY } from '../data/npcBios'
import { NPCS, activeEntry, friendshipHearts, type ScheduleEntry } from '../data/npcs'
import { useGame } from '../store/game'
import { useUi } from '../store/ui'
import { input } from '../systems/input'
import { BIRTHDAYS, isBirthday } from '../systems/residents'
import { npcPositions } from '../scenes/common/Npc'

const placeOf = (e: ScheduleEntry) => (e.scene === 'world' ? '戶外' : buildingOf(e.scene)?.name ?? '')

const eyeName = (hex: string) => EYE_COLORS.find((c) => c.hex === hex)?.name ?? '彩色'
function eyeText(look: CatLook) {
  const [l, r] = eyesOf(look)
  if (l === r) return l === BEAN_EYE ? '豆豆眼' : `${eyeName(l)}色眼睛`
  return `異色瞳（${eyeName(l)}・${eyeName(r)}）`
}

/** 可以拖曳旋轉的 3D 貓 */
function Stage({ look, wear }: { look: CatLook; wear?: Partial<Record<WearSlot, string>> }) {
  return (
    <div className="catcard-stage">
      <Canvas camera={{ position: [0, 0.75, 2.6], fov: 32 }} dpr={[1, 2]}>
        <ambientLight intensity={1.6} />
        <directionalLight position={[2, 3, 2.5]} intensity={1.6} />
        <directionalLight position={[-2, 1.5, -2]} intensity={0.5} />
        <group position-y={-0.45}>
          <CatModel look={look} wear={wear} />
          <mesh rotation-x={-Math.PI / 2} position-y={-0.005}>
            <circleGeometry args={[0.62, 40]} />
            <meshBasicMaterial color="#ffffff" transparent opacity={0.55} />
          </mesh>
        </group>
        <OrbitControls enableZoom={false} enablePan={false} autoRotate autoRotateSpeed={1.2} minPolarAngle={0.9} maxPolarAngle={1.55} target={[0, 0.1, 0]} />
      </Canvas>
      <span className="catcard-hint">↔ 拖曳旋轉</span>
    </div>
  )
}

/** 自己的角色卡 */
function PlayerCard() {
  const profile = useGame((s) => s.profile)
  const money = useGame((s) => s.money)
  const friends = useGame((s) => Object.values(s.friendship).filter((v) => v > 0).length)
  const close = () => useUi.getState().setModal(null)
  if (!profile) return null
  const { look } = profile
  const days = Math.max(1, Math.ceil((Date.now() - profile.createdAt) / 86400000))
  return (
    <div className="backdrop" onPointerDown={(e) => e.target === e.currentTarget && close()}>
      <div className="catcard">
        <button className="btn round small catcard-x" onClick={close} aria-label="關閉">✕</button>
        <Stage look={look} wear={profile.wear} />
        <div className="catcard-info">
          <div className="catcard-name">
            <b>{profile.name}</b>
            <span className="cat-tag">就是你</span>
          </div>
          <dl className="catcard-stats">
            <dt>品種</dt><dd>{BREEDS.find((b) => b.id === look.breed)!.name}</dd>
            <dt>花色</dt><dd>{PATTERNS.find((q) => q.id === look.pattern)!.name}</dd>
            <dt>眼睛</dt><dd>{eyeText(look)}</dd>
            <dt>來小鎮</dt><dd>第 {days} 天</dd>
            <dt>好朋友</dt><dd>{friends} 隻貓</dd>
            <dt>魚乾幣</dt><dd>🐟{money}</dd>
          </dl>
          <p className="catcard-bio">想換毛色或眼睛顏色，可以去剪剪沙龍找剪剪。</p>
          <div className="row catcard-btns">
            <button className="btn grow" onClick={() => useUi.getState().setModal({ kind: 'guide' })}>🐾 所有貓咪</button>
          </div>
        </div>
      </div>
    </div>
  )
}

/** 點小鎮裡的貓跳出來的角色卡：左邊是可以拖曳旋轉的貓，右邊是牠的資料 */
export function CatCard({ npcId }: { npcId: string }) {
  if (npcId === 'player') return <PlayerCard />
  return <NpcCard npcId={npcId} />
}

function NpcCard({ npcId }: { npcId: string }) {
  const npc = NPCS[npcId]
  const f = useGame((s) => s.friendship[npcId] ?? 0)
  const met = useGame((s) => (s.stats[`met:${npcId}`] ?? 0) > 0 || (s.friendship[npcId] ?? 0) > 0)
  const hour = useUi((s) => s.hour)
  if (!npc) return null
  const close = () => useUi.getState().setModal(null)
  const now = activeEntry(npc, hour)
  const p = PERSONALITY[npc.personality]
  const bday = BIRTHDAYS[npcId]
  const breed = BREEDS.find((b) => b.id === npc.look.breed)!.name
  const pattern = PATTERNS.find((q) => q.id === npc.look.pattern)!.name
  const likes = npc.likes.filter((id) => ITEMS[id])
  const walkTo = () => {
    const at = npcPositions.get(npcId)
    if (at) input.target = { x: at.x, z: at.z + 0.9 }
    close()
  }
  return (
    <div className="backdrop" onPointerDown={(e) => e.target === e.currentTarget && close()}>
      <div className="catcard">
        <button className="btn round small catcard-x" onClick={close} aria-label="關閉">✕</button>
        <Stage look={npc.look} wear={npc.wear} />
        <div className="catcard-info">
          <div className="catcard-name">
            <b>{npc.name}{isBirthday(npcId) ? ' 🎂' : ''}</b>
            <span className="cat-tag">{npc.title}</span>
          </div>
          <div className={`catcard-hearts ${met ? 'pal' : ''}`}>{met ? friendshipHearts(f) : '還沒認識'}</div>
          <dl className="catcard-stats">
            <dt>品種</dt><dd>{breed}</dd>
            <dt>花色</dt><dd>{pattern}</dd>
            <dt>眼睛</dt><dd>{eyeText(npc.look)}</dd>
            <dt>個性</dt><dd>{p.label}</dd>
            {bday && (<><dt>生日</dt><dd>{bday[0]} 月 {bday[1]} 日</dd></>)}
            <dt>現在</dt><dd>{now ? `${placeOf(now)}${now.note ? `・${now.note}` : ''}` : '休息中'}</dd>
          </dl>
          <p className="catcard-bio">{BIOS[npcId]}</p>
          {likes.length > 0 && (
            <>
              <div className="field-label">喜歡的東西</div>
              <div className="cat-likes">
                {likes.map((id) => <span key={id} className="cat-tag">{ITEMS[id].icon} {ITEMS[id].name}</span>)}
              </div>
            </>
          )}
          <div className="row catcard-btns">
            <button className="btn grow" onClick={() => useUi.getState().setModal({ kind: 'guide' })}>🐾 所有貓咪</button>
            {npcPositions.has(npcId) && <button className="btn primary grow" onClick={walkTo}>走過去打招呼</button>}
          </div>
        </div>
      </div>
    </div>
  )
}
