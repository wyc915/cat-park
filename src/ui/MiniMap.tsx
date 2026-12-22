// 左下角的小地圖：小鎮與賽車島。平時收成一顆按鈕，打開後一直顯示（記在設定裡），M 鍵也能開關；
// 點一下小地圖，就在畫面中央放大，並標上店名
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { BUILDINGS, footD, footW } from '../data/buildings'
import { PLAY_BOUNDS, shoreDist } from '../data/island'
import { PIER_GAP, PLAZA_GATE, RACE_CENTER, RACE_EXIT, RACE_ISLAND, RACE_KIOSK, RACE_LAWN, RACE_PLAZA, RACE_PODIUM, TOWN_ARCH, raceShoreDist } from '../data/raceway'
import { AVENUES, BRIDGES, BRIDGE_HALF, CANAL, FOUNTAIN, PATHS, PLAYGROUND, PLAZA, ROAD_HALF, STREETS, TRACK as FIELD } from '../data/townMap'
import { shoreLine } from '../scenes/common/Island'
import { playerPos } from '../scenes/common/Player'
import { RACE_K } from '../scenes/common/outdoor'
import { WHEEL } from '../scenes/raceway/layout'
import { BOOTH, CAROUSEL, CART, FUN_PLAZA } from '../scenes/raceway/FunPark'
import { PATH_LINE, PHOTO_BOARD, RINGTOSS } from '../scenes/raceway/FunGames'
import { useGame } from '../store/game'

type MapScene = 'world' | 'raceway'

const poly = (pts: { x: number; z: number }[]) => pts.map((p) => `${p.x.toFixed(1)},${p.z.toFixed(1)}`).join(' ')
const C = { sea: '#a9d8ec', sand: '#f6e3bd', grass: '#bfe39a', road: '#9c97a3', stone: '#f8ebd9', water: '#7fc4e4', wood: '#d6a97a', house: '#f3a98f', home: '#ef6f87', line: '#5a4636' }

/** 每個場景的地圖範圍（世界座標）與畫面上的貓箭頭大小 */
const VIEW: Record<MapScene, { x0: number; z0: number; x1: number; z1: number; mark: number }> = {
  world: { x0: PLAY_BOUNDS.minX - 3, z0: PLAY_BOUNDS.minZ - 3, x1: PLAY_BOUNDS.maxX + 3, z1: PLAY_BOUNDS.maxZ + 3, mark: 3.2 },
  raceway: { x0: RACE_ISLAND.cx - RACE_ISLAND.hx - 4, z0: RACE_ISLAND.cz - RACE_ISLAND.hz - 4, x1: RACE_ISLAND.cx + RACE_ISLAND.hx + 4, z1: RACE_ISLAND.cz + RACE_ISLAND.hz + 4, mark: 3.2 },
}

function TownMap({ named }: { named?: boolean }) {
  const land = useMemo(() => poly(shoreLine(220, shoreDist, 0)), [])
  const lawn = useMemo(() => poly(shoreLine(220, shoreDist, -6)), [])
  return (
    <>
      <polygon points={land} fill={C.sand} />
      <polygon points={lawn} fill={C.grass} />
      {/* 往賽車島的棧橋 */}
      <rect x={TOWN_ARCH.x - 47} y={TOWN_ARCH.z - 1.7} width={47} height={3.4} fill={C.wood} />
      <rect x={PLAZA.x0} y={PLAZA.z0} width={PLAZA.x1 - PLAZA.x0} height={PLAZA.z1 - PLAZA.z0} fill={C.stone} />
      {PATHS.map(([x, z, w, d], i) => <rect key={i} x={x - w / 2} y={z - d / 2} width={w} height={d} fill={C.stone} />)}
      {AVENUES.map(([z, x0, x1], i) => <rect key={i} x={x0} y={z - ROAD_HALF} width={x1 - x0} height={ROAD_HALF * 2} fill={C.road} />)}
      {STREETS.map(([x, z0, z1], i) => <rect key={i} x={x - ROAD_HALF} y={z0} width={ROAD_HALF * 2} height={z1 - z0} fill={C.road} />)}
      <rect x={CANAL.x0} y={CANAL.z - CANAL.half} width={CANAL.x1 - CANAL.x0} height={CANAL.half * 2} fill={C.water} />
      {BRIDGES.map((x) => <rect key={x} x={x - BRIDGE_HALF} y={CANAL.z - CANAL.half - 0.4} width={BRIDGE_HALF * 2} height={CANAL.half * 2 + 0.8} fill={C.wood} />)}
      <circle cx={FOUNTAIN.x} cy={FOUNTAIN.z} r={FOUNTAIN.r} fill={C.water} />
      <rect x={FIELD.x - FIELD.half - FIELD.outer} y={FIELD.z - FIELD.outer} width={(FIELD.half + FIELD.outer) * 2} height={FIELD.outer * 2} rx={FIELD.outer} fill="#e9a98a" />
      <rect x={FIELD.x - FIELD.half - FIELD.inner} y={FIELD.z - FIELD.inner} width={(FIELD.half + FIELD.inner) * 2} height={FIELD.inner * 2} rx={FIELD.inner} fill={C.grass} />
      <circle cx={PLAYGROUND.x} cy={PLAYGROUND.z} r={1.8} fill="#ffd08a" />
      {!named && BUILDINGS.map((b) => {
        const w = footW(b)
        const d = footD(b)
        return <rect key={b.id} x={b.x - w / 2} y={b.z - d / 2} width={w} height={d} rx={0.5} fill={b.id === 'home' ? C.home : C.house} stroke={C.line} strokeWidth={0.25} />
      })}
    </>
  )
}

function RaceMap() {
  const land = useMemo(() => poly(shoreLine(220, raceShoreDist, 0, RACE_CENTER)), [])
  const lawn = useMemo(() => poly(shoreLine(220, raceShoreDist, RACE_LAWN, RACE_CENTER)), [])
  const { x0, x1, z0, z1 } = RACE_PLAZA
  const pierW = 3.4 * RACE_K
  return (
    <>
      <polygon points={land} fill={C.sand} />
      <polygon points={lawn} fill={C.grass} />
      <rect x={x1 - 0.6} y={RACE_EXIT.z - pierW / 2} width={RACE_ISLAND.cx + RACE_ISLAND.hx + 6 - x1} height={pierW} fill={C.wood} />
      <polyline points={PATH_LINE} fill="none" stroke={C.stone} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
      <rect x={x0} y={z0} width={x1 - x0} height={z1 - z0} fill={C.stone} stroke={C.line} strokeWidth={0.5} />
      {/* 柵欄的出口：西邊往小樂園、東邊往棧橋 */}
      <rect x={x0 - 0.5} y={PLAZA_GATE.z0} width={1} height={PLAZA_GATE.z1 - PLAZA_GATE.z0} fill={C.stone} />
      <rect x={x1 - 0.5} y={PIER_GAP.z0} width={1} height={PIER_GAP.z1 - PIER_GAP.z0} fill={C.stone} />
      <rect x={RACE_KIOSK.x - 1.6} y={RACE_KIOSK.z - 0.7} width={3.2} height={1.4} rx={0.4} fill={C.home} />
      <rect x={RACE_PODIUM.x - 0.95} y={RACE_PODIUM.z - 2.5} width={1.9} height={5} rx={0.4} fill="#ffd08a" />
      <circle cx={FUN_PLAZA.x} cy={FUN_PLAZA.z} r={FUN_PLAZA.r} fill={C.stone} />
      <circle cx={CAROUSEL.x} cy={CAROUSEL.z} r={CAROUSEL.r} fill="#ffd9e0" stroke={C.line} strokeWidth={0.5} />
      <rect x={BOOTH.x - 1} y={BOOTH.z - 1} width={2} height={2} rx={0.5} fill={C.home} />
      <rect x={RINGTOSS.x - 1.7} y={RINGTOSS.z - 1} width={3.4} height={1.8} rx={0.5} fill="#a9cdf0" />
      <rect x={-1.3} y={-0.4} width={2.6} height={0.8} rx={0.3} fill="#ffd08a" transform={`translate(${PHOTO_BOARD.x} ${PHOTO_BOARD.z}) rotate(${(-0.72 * 180) / Math.PI})`} />
      <rect x={CART.x - 1.4} y={CART.z - 0.7} width={2.8} height={1.4} rx={0.5} fill="#a9dcc9" />
      <circle cx={WHEEL.x} cy={WHEEL.z} r={5} fill="none" stroke="#f6a9b8" strokeWidth={1.8} />
      <circle cx={WHEEL.x} cy={WHEEL.z} r={1.2} fill="#f6a9b8" />
    </>
  )
}

/** 貓的位置與面向：每幀直接改 SVG，不經過 React */
function Marker({ size }: { size: number }) {
  const g = useRef<SVGGElement>(null)
  useEffect(() => {
    let id = 0
    const tick = () => {
      g.current?.setAttribute('transform', `translate(${playerPos.x.toFixed(2)} ${playerPos.z.toFixed(2)}) rotate(${((-playerPos.yaw * 180) / Math.PI).toFixed(1)})`)
      id = requestAnimationFrame(tick)
    }
    tick()
    return () => cancelAnimationFrame(id)
  }, [])
  return (
    <g ref={g}>
      <circle r={size * 1.25} fill="#fff" opacity={0.85} />
      <path d={`M0 ${size * 1.5} L${size * 0.95} ${-size * 0.8} L0 ${-size * 0.35} L${-size * 0.95} ${-size * 0.8} Z`} fill="#ef6f87" stroke="#fff" strokeWidth={size * 0.28} strokeLinejoin="round" />
    </g>
  )
}

/** 地圖上的字：最多兩行，置中 */
function Label({ x, z, lines, size, soft }: { x: number; z: number; lines: string[]; size: number; soft?: boolean }) {
  return (
    <text className={`map-label${soft ? ' soft' : ''}`} fontSize={size} textAnchor="middle">
      {lines.map((t, i) => <tspan key={i} x={x} y={z + size * (0.36 + (i - (lines.length - 1) / 2) * 1.08)}>{t}</tspan>)}
    </text>
  )
}
/** 店名太長就拆兩行，才不會和隔壁的店擠在一起（貓咪咖啡廳 → 貓咪／咖啡廳） */
const split = (name: string) => (name.length <= 3 ? [name] : name.length > 6 ? [name.slice(0, 4), name.slice(4)] : [name.slice(0, 2), name.slice(2)])

/** 名牌比房子寬，北邊一排靠得近的店左右挪一點才不會疊在一起 */
const NUDGE: Record<string, number> = { bar: -0.5, clinic: 0.6 }

function Names({ scene }: { scene: MapScene }) {
  if (scene === 'world')
    return (
      <>
        {/* 每間店一塊名牌，邊框是那間店的屋頂色 */}
        {BUILDINGS.map((b) => {
          const lines = split(b.name)
          const w = Math.max(...lines.map((t) => t.length)) * 1.6 + 1
          const h = lines.length * 1.73 + 0.7
          const x = b.x + (NUDGE[b.id] ?? 0)
          return (
            <g key={b.id}>
              <rect className="map-plate" x={x - w / 2} y={b.z - h / 2} width={w} height={h} rx={0.8} fill={b.id === 'home' ? '#ffe3e0' : '#fffaf0'} stroke={b.style.roof} strokeWidth={0.4} />
              <Label x={x} z={b.z} lines={lines} size={1.6} />
            </g>
          )
        })}
        <Label soft x={FOUNTAIN.x} z={FOUNTAIN.z + 2.4} lines={['招財貓噴水池']} size={1.25} />
        <Label soft x={PLAYGROUND.x} z={PLAYGROUND.z + 2.7} lines={['遊樂場']} size={1.25} />
        <Label soft x={FIELD.x} z={FIELD.z} lines={['操場']} size={1.25} />
        <Label soft x={TOWN_ARCH.x + 0.6} z={TOWN_ARCH.z} lines={['往賽車島']} size={1.25} />
      </>
    )
  const spots: [string, { x: number; z: number }, number][] = [
    ['賽車報名', RACE_KIOSK, 0], ['頒獎台', RACE_PODIUM, 0], ['摩天輪', WHEEL, 0], ['旋轉木馬', CAROUSEL, 0],
    ['套圈圈', RINGTOSS, -1.8], ['探頭拍照', PHOTO_BOARD, 1.6], ['點心車', CART, 1.9], ['往小鎮', { x: RACE_PLAZA.x1 + 5, z: RACE_EXIT.z }, 0],
  ]
  return <>{spots.map(([t, p, dz]) => <Label key={t} x={p.x} z={p.z + dz} lines={[t]} size={1.7} />)}</>
}

/** 置中放大的地圖。小螢幕上維持看得清楚的大小，可以拖動，一打開先對準貓的位置 */
function BigMap({ scene, onClose }: { scene: MapScene; onClose: () => void }) {
  const box = useRef<HTMLDivElement>(null)
  const v = VIEW[scene]
  const w = v.x1 - v.x0
  const h = v.z1 - v.z0
  useLayoutEffect(() => {
    const b = box.current
    if (!b) return
    b.scrollLeft = ((playerPos.x - v.x0) / w) * b.scrollWidth - b.clientWidth / 2
    b.scrollTop = ((playerPos.z - v.z0) / h) * b.scrollHeight - b.clientHeight / 2
  }, [v, w, h])
  return createPortal(
    <div className="backdrop" onPointerDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="card bigmap" role="dialog" aria-label={scene === 'world' ? '小鎮地圖' : '賽車島地圖'}>
        <button className="btn round small bigmap-close" onClick={onClose} aria-label="關閉地圖">✕</button>
        <div className="bigmap-view" ref={box}>
          <svg viewBox={`${v.x0} ${v.z0} ${w} ${h}`} style={{ ['--k' as string]: w / h }}>
            <rect x={v.x0} y={v.z0} width={w} height={h} fill={C.sea} />
            {scene === 'world' ? <TownMap named /> : <RaceMap />}
            <Names scene={scene} />
            <Marker size={1.1} />
          </svg>
        </div>
      </div>
    </div>,
    document.body,
  )
}

export function MiniMap({ scene }: { scene: MapScene }) {
  const [big, setBig] = useState(false)
  const open = useGame((s) => s.settings.minimap ?? false)
  const toggle = () => useGame.getState().setSettings({ minimap: !useGame.getState().settings.minimap })
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (big) {
        if (e.code === 'Escape' || e.code === 'KeyM') setBig(false)
        return
      }
      if (e.code !== 'KeyM' || e.repeat || (e.target as HTMLElement)?.closest?.('input, textarea')) return
      toggle()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [big])
  const v = VIEW[scene]
  if (!open)
    return (
      <button className="btn round minimap-btn" onClick={(e) => (e.currentTarget.blur(), toggle())} title="小地圖（M）" aria-label="打開小地圖">
        🗺️
      </button>
    )
  const w = v.x1 - v.x0
  const h = v.z1 - v.z0
  return (
    <div className={`card minimap ${w > h ? 'wide' : 'tall'}`}>
      <button className="minimap-open" onClick={(e) => (e.currentTarget.blur(), setBig(true))} title="放大地圖" aria-label={scene === 'world' ? '放大小鎮地圖' : '放大賽車島地圖'}>
      <svg viewBox={`${v.x0} ${v.z0} ${w} ${h}`} style={{ aspectRatio: `${w} / ${h}` }}>
        <rect x={v.x0} y={v.z0} width={w} height={h} fill={C.sea} />
        {scene === 'world' ? <TownMap /> : <RaceMap />}
        <Marker size={v.mark} />
      </svg>
      </button>
      <button className="minimap-close" onClick={(e) => (e.currentTarget.blur(), toggle())} title="收起小地圖（M）" aria-label="收起小地圖">✕</button>
      {big && <BigMap scene={scene} onClose={() => setBig(false)} />}
    </div>
  )
}
