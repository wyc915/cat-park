// 左下角的小地圖：小鎮與賽車島。平時收成一顆按鈕，打開後一直顯示（記在設定裡），M 鍵也能開關；
// 點一下小地圖，就在畫面中央放大，並標上店名
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { BUILDINGS, footD, footW } from '../data/buildings'
import type { HomeLookId } from '../data/homeLooks'
import { MAP_H, MAP_W, mapX, mapY, RACE_H, raceX, raceY } from '../data/clayMap'
import { PLAY_BOUNDS, shoreDist } from '../data/island'
import { PIER_GAP, PLAZA_EDGE, PLAZA_GATE, RACE_CENTER, RACE_EXIT, RACE_ISLAND, RACE_KIOSK, RACE_LAWN, RACE_PLAZA, RACE_PODIUM, STAGE_YAW, TOWN_ARCH, raceShoreDist } from '../data/raceway'
import { AVENUES, BRIDGES, BRIDGE_HALF, CANAL, FOUNTAIN, PATHS, PLAYGROUND, PLAZA, ROAD_HALF, STREETS, TRACK as FIELD } from '../data/townMap'
import { shoreLine } from '../scenes/common/Island'
import { playerPos } from '../scenes/common/Player'
import { RACE_K } from '../scenes/common/outdoor'
import { WHEEL } from '../scenes/raceway/layout'
import { BOOTH, CAROUSEL, CART, FUN_PLAZA } from '../scenes/raceway/FunPark'
import { PATH_LINE, PHOTO_BOARD, RINGTOSS } from '../scenes/raceway/FunGames'
import { useGame } from '../store/game'
import { sfx } from '../systems/audio'

type MapScene = 'world' | 'raceway'

const poly = (pts: { x: number; z: number }[]) => pts.map((p) => `${p.x.toFixed(1)},${p.z.toFixed(1)}`).join(' ')
const C = { sea: '#a9d8ec', sand: '#f6e3bd', grass: '#bfe39a', road: '#9c97a3', stone: '#f8ebd9', water: '#7fc4e4', wood: '#d6a97a', house: '#f3a98f', home: '#ef6f87', line: '#5a4636' }

/** 每個場景的地圖範圍（世界座標）與畫面上的貓箭頭大小 */
const VIEW: Record<MapScene, { x0: number; z0: number; x1: number; z1: number; mark: number }> = {
  world: { x0: PLAY_BOUNDS.minX - 3, z0: PLAY_BOUNDS.minZ - 3, x1: PLAY_BOUNDS.maxX + 3, z1: PLAY_BOUNDS.maxZ + 3, mark: 3.2 },
  raceway: { x0: RACE_ISLAND.cx - RACE_ISLAND.hx - 4, z0: RACE_ISLAND.cz - RACE_ISLAND.hz - 4, x1: RACE_ISLAND.cx + RACE_ISLAND.hx + 4, z1: RACE_ISLAND.cz + RACE_ISLAND.hz + 4, mark: 3.2 },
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
  const land = useMemo(() => poly(shoreLine(220, raceShoreDist, 0, RACE_CENTER)), [])
  const lawn = useMemo(() => poly(shoreLine(220, raceShoreDist, RACE_LAWN, RACE_CENTER)), [])
  const { x0, x1 } = RACE_PLAZA
  /** 報名櫃台、頒獎台：斜斜地正對鏡頭 */
  const turn = (p: { x: number; z: number }) => `translate(${p.x} ${p.z}) rotate(${(-STAGE_YAW * 180) / Math.PI})`
  const pierW = 3.4 * RACE_K
  return (
    <>
      <polygon points={land} fill={C.sand} />
      <polygon points={lawn} fill={C.grass} />
      <rect x={x1 - 0.6} y={RACE_EXIT.z - pierW / 2} width={RACE_ISLAND.cx + RACE_ISLAND.hx + 6 - x1} height={pierW} fill={C.wood} />
      <polyline points={PATH_LINE} fill="none" stroke={C.stone} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
      <polygon points={PLAZA_EDGE.map((p) => p.join()).join(' ')} fill={C.stone} stroke={C.line} strokeWidth={0.5} strokeLinejoin="round" />
      {/* 柵欄的出口：西邊往小樂園、東邊往棧橋 */}
      <rect x={x0 - 0.5} y={PLAZA_GATE.z0} width={1} height={PLAZA_GATE.z1 - PLAZA_GATE.z0} fill={C.stone} />
      <rect x={x1 - 0.5} y={PIER_GAP.z0} width={1} height={PIER_GAP.z1 - PIER_GAP.z0} fill={C.stone} />
      <rect x={-1.6} y={-0.7} width={3.2} height={1.4} rx={0.4} fill={C.home} transform={turn(RACE_KIOSK)} />
      <rect x={-2.5} y={-0.95} width={5} height={1.9} rx={0.4} fill="#ffd08a" transform={turn(RACE_PODIUM)} />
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
function Label({ x, z, lines, size }: { x: number; z: number; lines: string[]; size: number }) {
  return (
    <text className="map-label" fontSize={size} textAnchor="middle">
      {lines.map((t, i) => <tspan key={i} x={x} y={z + size * (0.36 + (i - (lines.length - 1) / 2) * 1.08)}>{t}</tspan>)}
    </text>
  )
}
/** 店名太長就拆兩行，才不會和隔壁的店擠在一起（貓咪咖啡廳 → 貓咪／咖啡廳） */
const split = (name: string) => (name.length <= 3 ? [name] : name.length > 6 ? [name.slice(0, 4), name.slice(4)] : [name.slice(0, 2), name.slice(2)])

const pic = (name: string) => `${import.meta.env.BASE_URL}map/${name}.webp`

/** 黏土名牌：y 是上緣 */
function Plate({ x, y, lines, size = 25 }: { x: number; y: number; lines: string[]; size?: number }) {
  const w = Math.max(...lines.map((t) => t.length)) * size * 1.02 + size * 0.75
  const h = lines.length * size * 1.1 + size * 0.42
  return (
    <g className="map-plate">
      <rect x={x - w / 2} y={y} width={w} height={h} rx={size * 0.55} />
      <Label x={x} z={y + h / 2} lines={lines} size={size} />
    </g>
  )
}

/** 黏土圖釘：每幀跟著貓走，下面的小箭頭是面向 */
function Pin({ x, y }: { x: (v: number) => number; y: (v: number) => number }) {
  const pin = useRef<SVGGElement>(null)
  const arrow = useRef<SVGGElement>(null)
  useEffect(() => {
    let id = 0
    const tick = () => {
      pin.current?.setAttribute('transform', `translate(${x(playerPos.x).toFixed(1)} ${y(playerPos.z).toFixed(1)})`)
      arrow.current?.setAttribute('transform', `rotate(${((-playerPos.yaw * 180) / Math.PI).toFixed(1)})`)
      id = requestAnimationFrame(tick)
    }
    tick()
    return () => cancelAnimationFrame(id)
  }, [x, y])
  return (
    <g ref={pin}>
      <g ref={arrow}><path d="M0 40 L15 19 Q0 27 -15 19 Z" fill="#ec6f6a" stroke="#fff" strokeWidth={4} strokeLinejoin="round" /></g>
      <circle r={11} fill="#fff" opacity={0.9} />
      <image className="map-pin" href={pic('pin')} x={-57} y={-81} width={114} height={85.5} />
    </g>
  )
}

/** 我的家：現在的房型。圖都是 560×420，房子左右置中、底邊在 401、高 372；這裡是各房型在圖上的寬 */
const HOME_WIDE: Record<HomeLookId, number> = { shack: 321, cottage: 299, garden: 271, castle: 231, tower: 147 }
const HOME = BUILDINGS.find((b) => b.id === 'home')!
function HomePic() {
  const look = useGame((s) => s.homeLook)
  // 高的房子縮小一點，才不會蓋到北邊的咖啡廳
  const k = Math.min(124 / HOME_WIDE[look], 132 / 372)
  return <image href={pic(`home-${look}`)} x={mapX(HOME.x) - 280 * k} y={mapY(HOME.z + footD(HOME) / 2) - 401 * k + 4} width={560 * k} height={420 * k} />
}

/** 小鎮大地圖：預先算好的黏土圖＋名牌 */
function ClayTown() {
  return (
    <>
      <image href={pic('town')} width={MAP_W} height={MAP_H} />
      <HomePic />
      {BUILDINGS.map((b) => <Plate key={b.id} x={mapX(b.x) + (b.id === 'bar' ? -5 : 0)} y={mapY(b.z + footD(b) / 2) + 5} lines={split(b.name)} />)}
      <Plate x={mapX(FOUNTAIN.x)} y={mapY(FOUNTAIN.z) + 42} lines={['招財貓噴水池']} size={16} />
      <Plate x={mapX(PLAYGROUND.x)} y={1093} lines={['遊樂場']} size={20} />
      <Plate x={mapX(FIELD.x)} y={(mapY(FIELD.z - FIELD.outer) + mapY(FIELD.z + FIELD.outer)) / 2 - 17} lines={['操場']} size={24} />
      <Plate x={60} y={370} lines={['←賽車島']} size={20} />
    </>
  )
}

/** 賽車島大地圖：[名字, 設施, 名牌往右, 名牌往下]（圖上的距離） */
const RACE_SPOTS: [string, { x: number; z: number }, number, number][] = [
  ['賽車報名', RACE_KIOSK, 13, 28], ['頒獎台', RACE_PODIUM, 14, 4], ['摩天輪', WHEEL, 0, 42], ['旋轉木馬', CAROUSEL, 0, 40],
  ['套圈圈', RINGTOSS, 0, 12], ['探頭拍照', PHOTO_BOARD, 0, 16], ['點心車', CART, 0, 18],
]
function ClayRace() {
  return (
    <>
      <image href={pic('race')} width={MAP_W} height={RACE_H} />
      {RACE_SPOTS.map(([t, p, dx, dy]) => <Plate key={t} x={raceX(p.x) + dx} y={raceY(p.z) + dy} lines={[t]} size={22} />)}
      <Plate x={raceX(BOOTH.x) + 10} y={raceY(BOOTH.z) + 22} lines={['售票亭']} size={18} />
      {[92, 910].map((y) => <Plate key={y} x={358} y={y} lines={['海釣']} size={20} />)}
      <Plate x={944} y={raceY(RACE_EXIT.z) + 40} lines={['往小鎮→']} size={20} />
    </>
  )
}

/** 大地圖的尺寸與座標換算 */
const BIG = {
  world: { title: '貓咪小鎮', w: MAP_W, h: MAP_H, x: mapX, y: mapY },
  raceway: { title: '賽車島', w: MAP_W, h: RACE_H, x: raceX, y: raceY },
}

/** 置中放大的地圖。小螢幕上維持看得清楚的大小，可以拖動，一打開先對準貓的位置 */
function BigMap({ scene, onClose }: { scene: MapScene; onClose: () => void }) {
  const box = useRef<HTMLDivElement>(null)
  const { title, w, h, x, y } = BIG[scene]
  useLayoutEffect(() => {
    const b = box.current
    if (!b) return
    b.scrollLeft = (x(playerPos.x) / w) * b.scrollWidth - b.clientWidth / 2
    b.scrollTop = (y(playerPos.z) / h) * b.scrollHeight - b.clientHeight / 2
  }, [w, h, x, y])
  return createPortal(
    <div className="backdrop" onPointerDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="bigmap" role="dialog" aria-label={`${title}地圖`}>
        <h2 className="bigmap-title"><img src={pic('pin')} alt="" width={400} height={300} />{title}</h2>
        <button className="bigmap-close" onClick={() => (sfx('press'), onClose())} aria-label="關閉地圖">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6 18 18M18 6 6 18" stroke="currentColor" strokeWidth="4.5" strokeLinecap="round" /></svg>
        </button>
        <div className="bigmap-view" ref={box}>
          <svg className="bigmap-art" viewBox={`0 0 ${w} ${h}`} style={{ ['--k' as string]: w / h }}>
            {scene === 'world' ? <ClayTown /> : <ClayRace />}
            <Pin x={x} y={y} />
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
      <button className="minimap-open" onClick={(e) => (e.currentTarget.blur(), sfx('press'), setBig(true))} title="放大地圖" aria-label={scene === 'world' ? '放大小鎮地圖' : '放大賽車島地圖'}>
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
