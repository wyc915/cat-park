// 左下角的小地圖：小鎮與賽車島。平時收成一顆按鈕，打開後一直顯示（記在設定裡），M 鍵也能開關
import { useEffect, useMemo, useRef } from 'react'
import { BUILDINGS, footD, footW } from '../data/buildings'
import { PLAY_BOUNDS, shoreDist } from '../data/island'
import { PIER_GAP, PLAZA_GATE, RACE_EXIT, RACE_ISLAND, RACE_KIOSK, RACE_LAWN, RACE_PLAZA, RACE_PODIUM, TOWN_ARCH, raceShoreDist } from '../data/raceway'
import { AVENUES, BRIDGES, BRIDGE_HALF, CANAL, FOUNTAIN, PATHS, PLAYGROUND, PLAZA, ROAD_HALF, STREETS, TRACK as FIELD } from '../data/townMap'
import { shoreLine } from '../scenes/common/Island'
import { playerPos } from '../scenes/common/Player'
import { RACE_K } from '../scenes/common/outdoor'
import { STAND, STAND_L, WHEEL } from '../scenes/raceway/layout'
import { BOOTH, CAROUSEL, CART, FUN_PLAZA } from '../scenes/raceway/FunPark'
import { PATH_LINE, PHOTO_BOARD, RINGTOSS } from '../scenes/raceway/FunGames'
import { useGame } from '../store/game'
import { TRACK } from '../systems/raceTrack'

type MapScene = 'world' | 'raceway'

const poly = (pts: { x: number; z: number }[]) => pts.map((p) => `${p.x.toFixed(1)},${p.z.toFixed(1)}`).join(' ')
const C = { sea: '#a9d8ec', sand: '#f6e3bd', grass: '#bfe39a', road: '#9c97a3', stone: '#f8ebd9', water: '#7fc4e4', wood: '#d6a97a', house: '#f3a98f', home: '#ef6f87', line: '#5a4636' }

/** 每個場景的地圖範圍（世界座標）與畫面上的貓箭頭大小 */
const VIEW: Record<MapScene, { x0: number; z0: number; x1: number; z1: number; mark: number }> = {
  world: { x0: PLAY_BOUNDS.minX - 3, z0: PLAY_BOUNDS.minZ - 3, x1: PLAY_BOUNDS.maxX + 3, z1: PLAY_BOUNDS.maxZ + 3, mark: 3.2 },
  raceway: { x0: -RACE_ISLAND.hx - 4, z0: -RACE_ISLAND.hz - 4, x1: RACE_ISLAND.hx + 4, z1: RACE_ISLAND.hz + 4, mark: 7 },
}

function TownMap() {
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
      {BUILDINGS.map((b) => {
        const w = footW(b)
        const d = footD(b)
        return <rect key={b.id} x={b.x - w / 2} y={b.z - d / 2} width={w} height={d} rx={0.5} fill={b.id === 'home' ? C.home : C.house} stroke={C.line} strokeWidth={0.25} />
      })}
    </>
  )
}

function RaceMap() {
  const land = useMemo(() => poly(shoreLine(220, raceShoreDist, 0)), [])
  const lawn = useMemo(() => poly(shoreLine(220, raceShoreDist, RACE_LAWN)), [])
  const track = useMemo(() => poly(TRACK.pts.filter((_, i) => i % 6 === 0)), [])
  const { x0, x1, z0, z1 } = RACE_PLAZA
  const pierW = 3.4 * RACE_K
  const sd = STAND.yaw * (180 / Math.PI)
  return (
    <>
      <polygon points={land} fill={C.sand} />
      <polygon points={lawn} fill={C.grass} />
      <rect x={x1 - 0.6} y={RACE_EXIT.z - pierW / 2} width={RACE_ISLAND.hx + 6 - x1} height={pierW} fill={C.wood} />
      <polyline points={PATH_LINE} fill="none" stroke={C.stone} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
      <polygon points={track} fill="none" stroke={C.road} strokeWidth={8} strokeLinejoin="round" />
      <polygon points={track} fill="none" stroke="#fffaf0" strokeWidth={2.4} strokeLinejoin="round" strokeDasharray="5 4" />
      <rect x={x0} y={z0} width={x1 - x0} height={z1 - z0} fill={C.stone} stroke={C.line} strokeWidth={0.5} />
      {/* 柵欄的出口：西邊往賽道、東邊往棧橋 */}
      <rect x={x0 - 0.5} y={PLAZA_GATE.z0} width={1} height={PLAZA_GATE.z1 - PLAZA_GATE.z0} fill={C.stone} />
      <rect x={x1 - 0.5} y={PIER_GAP.z0} width={1} height={PIER_GAP.z1 - PIER_GAP.z0} fill={C.stone} />
      <rect x={RACE_KIOSK.x - 1.6} y={RACE_KIOSK.z - 0.7} width={3.2} height={1.4} rx={0.4} fill={C.home} />
      <rect x={RACE_PODIUM.x - 0.95} y={RACE_PODIUM.z - 2.5} width={1.9} height={5} rx={0.4} fill="#ffd08a" />
      <g transform={`translate(${STAND.position[0]} ${STAND.position[2]}) rotate(${-sd}) translate(0 -2.3)`}>
        <rect x={-STAND_L / 2} y={-2.4} width={STAND_L} height={4.8} rx={0.8} fill={C.house} stroke={C.line} strokeWidth={0.5} />
      </g>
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

export function MiniMap({ scene }: { scene: MapScene }) {
  const open = useGame((s) => s.settings.minimap ?? false)
  const toggle = () => useGame.getState().setSettings({ minimap: !useGame.getState().settings.minimap })
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code !== 'KeyM' || e.repeat || (e.target as HTMLElement)?.closest?.('input, textarea')) return
      toggle()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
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
      <svg viewBox={`${v.x0} ${v.z0} ${w} ${h}`} style={{ aspectRatio: `${w} / ${h}` }} role="img" aria-label={scene === 'world' ? '小鎮小地圖' : '賽車島小地圖'}>
        <rect x={v.x0} y={v.z0} width={w} height={h} fill={C.sea} />
        {scene === 'world' ? <TownMap /> : <RaceMap />}
        <Marker size={v.mark} />
      </svg>
      <button className="minimap-close" onClick={(e) => (e.currentTarget.blur(), toggle())} title="收起小地圖（M）" aria-label="收起小地圖">✕</button>
    </div>
  )
}
