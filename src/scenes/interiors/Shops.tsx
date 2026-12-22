import { useEffect, useMemo, type ReactNode } from 'react'
import * as THREE from 'three'
import { RoundedBox } from '@react-three/drei'
import { useUi } from '../../store/ui'
import { MAX_ENERGY, useGame } from '../../store/game'
import { setMusicMode, sfx, type MusicMode } from '../../systems/audio'
import { emote, playAnim, sitAt } from '../../systems/playerAction'
import { seedRand } from '../../systems/daily'
import { todayKey } from '../../systems/time'
import { CONSTELLATIONS } from '../../data/constellations'
import { tm } from '../common/Props'
import { glowMats } from '../common/SceneLighting'
import type { Collider, Interactable } from '../common/types'
import { BACK, LEFT, OnBackWall, Puck, ShopInterior, WALL_H, WarmLight, type ShopLook } from './Diorama'
import { COUNTER_H, ClayBench, ClayChair, ClayCounter, ClayMug, ClayPlant, ClayStool, ClayTable, ConeProp, GlassHood, Register, SquareTable } from './ClayKit'
import { msgInteract } from './Interior'
import {
  BasketEmblem, Blob, CameraEmblem, CoffeeCupEmblem, CroissantEmblem, GlowBulb, MoonEmblem, OnsenEmblem, PlanetEmblem, Relief, RiceBowlEmblem,
  SteamPuffs, SunflowerEmblem, starShape,
} from './ShopProps'

/**
 * 十間打工店家的模型屋室內（依 2026-12 定稿）。
 * 房間：x -3.2 ~ 3.2、z -2.5（後牆）~ 2.5（入口），後牆＋左牆，入口地墊在前方正中。
 * 店員站在工作台側邊的地面（不站上櫃檯）；位置寫在 data/npcs.ts。
 */

const open = (m: Parameters<ReturnType<typeof useUi.getState>['setModal']>[0]) => () => useUi.getState().setModal(m)
const say = (title: string, text: string) => useUi.getState().setModal({ kind: 'message', title, text })
const CREAM = '#fbecd8'
/** 朝向某點的 yaw（貓面向 +z 為 0） */
const face = (fx: number, fz: number, tx: number, tz: number) => Math.atan2(tx - fx, tz - fz)

function healFull(price: number, title: string, done: string, full: string) {
  return () => {
    const g = useGame.getState()
    if (g.energy >= MAX_ENERGY) return say(title, full)
    if (!g.spend(price)) return say(title, `需要 ${price} 小魚乾，錢好像不太夠……`)
    g.restoreEnergy(MAX_ENERGY)
    sfx('pay')
    sfx('sparkle')
    say(title, done)
  }
}

/** 坐到凳子上（面向 target），站起來回到 back */
function sitOn(x: number, z: number, y: number, tx: number, tz: number, msg: string) {
  return () => {
    const yaw = face(x, z, tx, tz)
    sitAt({ x, z, y, yaw, pose: 'sit', back: { x: x - Math.sin(yaw) * 0.6, z: z - Math.cos(yaw) * 0.6 } })
    emote('player', '♪')
    useUi.getState().showToast(msg)
  }
}

// =====================================================================
// 1. 貓咪咖啡廳｜鼠尾草綠＋蜜桃
// =====================================================================
const SAGE = '#a8cf9a'
const PEACH = '#f2a88e'
const CAFE_LOOK: ShopLook = { wall: '#f9dcc0', mat: PEACH, dome: { x: 1.0, glass: '#b7dab0', frame: CREAM } }

function EspressoMachine({ x, y, z }: { x: number; y: number; z: number }) {
  return (
    <group position={[x, y, z]}>
      <RoundedBox args={[0.5, 0.5, 0.42]} radius={0.08} position-y={0.25} castShadow material={tm(SAGE)} />
      <RoundedBox args={[0.5, 0.08, 0.2]} radius={0.03} position={[0, 0.04, 0.24]} material={tm('#fdf1e2')} />
      {[-0.13, 0, 0.13].map((kx) => (
        <mesh key={kx} position={[kx, 0.4, 0.22]} rotation-x={Math.PI / 2} material={tm('#fdf1e2')}>
          <cylinderGeometry args={[0.04, 0.04, 0.04, 14]} />
        </mesh>
      ))}
      <Puck r={0.05} h={0.1} x={0} y={0.14} z={0.2} color="#5b6a5a" />
    </group>
  )
}

export function CafeScene() {
  const inter = useMemo<Interactable[]>(
    () => [
      { id: 'cafe-seat', label: '坐下來發呆', pos: { x: -1.6, z: -0.55 }, r: 0.9, action: sitOn(-1.6, -0.6, 0.42, -2.15, -1.25, '咖啡香和輕輕的音樂……尾巴慢慢地晃。（移動就會站起來）') },
    ],
    [],
  )
  const col = useMemo<Collider[]>(
    () => [
      { kind: 'box', x: 0.95, z: -1.75, w: 2.6, d: 0.85 },
      { kind: 'box', x: -2.85, z: -1.6, w: 0.75, d: 1.7 },
      { kind: 'box', x: -2.2, z: -2.15, w: 2.0, d: 0.7 },
      { kind: 'circle', x: -2.15, z: -1.25, r: 0.4 },
      { kind: 'circle', x: -1.6, z: -0.6, r: 0.24 },
      { kind: 'circle', x: -2.75, z: -0.45, r: 0.24 },
      { kind: 'circle', x: 2.95, z: -2.2, r: 0.24 },
    ],
    [],
  )
  return (
    <ShopInterior scene="cafe" buildingId="cafe" look={CAFE_LOOK} colliders={col} interactables={inter}>
      <OnBackWall x={0.95} y={1.45} s={0.8}>
        <CoffeeCupEmblem />
      </OnBackWall>
      <ClayCounter x={0.95} z={-1.75} w={2.4} d={0.7} body={SAGE} />
      <Register x={0.0} y={COUNTER_H + 0.02} z={-1.8} />
      <ClayMug x={0.75} y={COUNTER_H + 0.02} z={-1.7} />
      <ClayMug x={1.08} y={COUNTER_H + 0.02} z={-1.72} />
      <EspressoMachine x={1.75} y={COUNTER_H + 0.02} z={-1.85} />
      {/* 窗邊 L 形卡座＋蜜桃色圓桌 */}
      {[[-2.85, -1.55, 0.62, 1.55], [-2.2, -2.15, 1.75, 0.6]].map(([x, z, w, d], i) => (
        <group key={i}>
          <RoundedBox args={[w, 0.24, d]} radius={0.08} position={[x, 0.12, z]} castShadow material={tm(CREAM)} />
          <RoundedBox args={[w - 0.04, 0.16, d - 0.04]} radius={0.07} position={[x, 0.32, z]} castShadow material={tm(SAGE)} />
        </group>
      ))}
      {[[-2.95, -1.95], [-2.95, -1.2], [-1.8, -2.22]].map(([x, z], i) => (
        <RoundedBox key={i} args={i < 2 ? [0.2, 0.42, 0.68] : [0.68, 0.42, 0.2]} radius={0.08} position={[x + (i < 2 ? -0.15 : 0), 0.58, z + (i < 2 ? 0 : -0.15)]} castShadow material={tm(SAGE)} />
      ))}
      <ClayTable x={-2.15} z={-1.25} top={PEACH} base="#e8957c" r={0.38} />
      <ClayStool x={-1.6} z={-0.6} legs={CREAM} />
      <ClayStool x={-2.75} z={-0.45} legs={CREAM} />
      <ClayPlant x={2.95} z={-2.2} pot={PEACH} leaf="#8ccf7a" s={1.05} />
    </ShopInterior>
  )
}

// =====================================================================
// 2. 大福食堂｜杏橘＋藍綠
// =====================================================================
const APRICOT = '#f2a35a'
const TEAL = '#8fd0c0'
const WOOD = '#e6a666'
const RESTAURANT_LOOK: ShopLook = { wall: '#f9dcc0', mat: APRICOT, dome: { x: 1.0, glass: TEAL, frame: CREAM } }

function KitchenAlcove() {
  const arch = useMemo(() => {
    const w = 2.9
    const h = 2.05
    const r = 0.7
    const s = new THREE.Shape()
    s.moveTo(-w / 2 - 0.14, 0)
    s.lineTo(-w / 2 - 0.14, h - r)
    s.quadraticCurveTo(-w / 2 - 0.14, h + 0.14, -w / 2 + r, h + 0.14)
    s.lineTo(w / 2 - r, h + 0.14)
    s.quadraticCurveTo(w / 2 + 0.14, h + 0.14, w / 2 + 0.14, h - r)
    s.lineTo(w / 2 + 0.14, 0)
    s.lineTo(w / 2, 0)
    s.lineTo(w / 2, h - r)
    s.quadraticCurveTo(w / 2, h, w / 2 - r, h)
    s.lineTo(-w / 2 + r, h)
    s.quadraticCurveTo(-w / 2, h, -w / 2, h - r)
    s.lineTo(-w / 2, 0)
    s.closePath()
    return s
  }, [])
  return (
    <group position={[1.0, 0, BACK + 0.01]}>
      <mesh position={[0, 1.0, 0.005]} material={tm('#f6d2b2')}>
        <planeGeometry args={[2.9, 2.0]} />
      </mesh>
      <Relief shape={arch} color="#fdf1e2" depth={0.1} />
      {/* 抽油煙機 */}
      <RoundedBox args={[0.8, 0.12, 0.5]} radius={0.05} position={[-0.75, 1.6, 0.3]} castShadow material={tm(APRICOT)} />
      <mesh position={[-0.75, 1.75, 0.22]} castShadow material={tm(APRICOT)}>
        <cylinderGeometry args={[0.18, 0.36, 0.22, 4, 1, false, Math.PI / 4]} />
      </mesh>
      {/* 爐台、中間白櫃、水槽 */}
      <RoundedBox args={[0.85, 0.62, 0.5]} radius={0.06} position={[-0.75, 0.31, 0.3]} castShadow material={tm(TEAL)} />
      <RoundedBox args={[0.9, 0.06, 0.54]} radius={0.03} position={[-0.75, 0.64, 0.3]} material={tm(CREAM)} />
      {[-0.95, -0.55].map((x) => (
        <mesh key={x} position={[x, 0.68, 0.3]} material={tm('#6c6c74')}>
          <cylinderGeometry args={[0.13, 0.13, 0.03, 18]} />
        </mesh>
      ))}
      {[-0.95, -0.75, -0.55].map((x) => (
        <mesh key={x} position={[x, 0.42, 0.56]} rotation-x={Math.PI / 2} material={tm(CREAM)}>
          <cylinderGeometry args={[0.045, 0.045, 0.03, 14]} />
        </mesh>
      ))}
      {/* 平底鍋 */}
      <group position={[-0.95, 0.7, 0.3]}>
        <Puck r={0.14} h={0.05} color="#5d5f66" b={0.02} />
        <RoundedBox args={[0.3, 0.035, 0.05]} radius={0.015} position={[0.26, 0.03, 0]} material={tm('#b8743c')} />
      </group>
      <RoundedBox args={[0.7, 0.62, 0.5]} radius={0.06} position={[0.05, 0.31, 0.3]} castShadow material={tm('#fdf1e2')} />
      <RoundedBox args={[0.85, 0.62, 0.5]} radius={0.06} position={[0.85, 0.31, 0.3]} castShadow material={tm(TEAL)} />
      <RoundedBox args={[0.9, 0.06, 0.54]} radius={0.03} position={[0.85, 0.64, 0.3]} material={tm(CREAM)} />
      <mesh position={[0.85, 0.72, 0.12]} material={tm('#e8edf0')}>
        <torusGeometry args={[0.1, 0.025, 8, 16, Math.PI]} />
      </mesh>
      {[0.65, 1.05].map((x) => (
        <mesh key={x} position={[x, 0.42, 0.56]} rotation-x={Math.PI / 2} material={tm(CREAM)}>
          <cylinderGeometry args={[0.04, 0.04, 0.03, 14]} />
        </mesh>
      ))}
    </group>
  )
}

export function RestaurantScene() {
  const inter = useMemo<Interactable[]>(() => [msgInteract('rs-menu', '看菜單', 0.6, -0.95, '今日菜單', '歐姆蛋 🐟120\n鹽烤秋刀魚 🐟140\n貓咪咖哩 🐟130\n\n跟大福主廚點餐吧！', 1.0)], [])
  const col = useMemo<Collider[]>(
    () => [
      { kind: 'box', x: 1.0, z: -1.45, w: 2.75, d: 0.85 },
      { kind: 'box', x: 1.0, z: -2.2, w: 2.9, d: 0.6 },
      { kind: 'box', x: -2.3, z: -1.2, w: 0.95, d: 0.8 },
      { kind: 'circle', x: -2.3, z: -1.85, r: 0.28 },
      { kind: 'circle', x: -2.3, z: -0.55, r: 0.28 },
      { kind: 'circle', x: 2.95, z: -1.5, r: 0.24 },
    ],
    [],
  )
  return (
    <ShopInterior scene="restaurant" buildingId="restaurant" look={RESTAURANT_LOOK} colliders={col} interactables={inter}>
      <OnBackWall x={-1.25} y={1.45} s={0.75}>
        <RiceBowlEmblem />
      </OnBackWall>
      <KitchenAlcove />
      {/* 木頭出餐台（直條木紋） */}
      <ClayCounter x={1.0} z={-1.45} w={2.6} d={0.7} body={WOOD} top="#f2c48a" />
      {Array.from({ length: 11 }, (_, i) => (
        <RoundedBox key={i} args={[0.03, COUNTER_H - 0.22, 0.02]} radius={0.01} position={[-0.15 + i * 0.23, (COUNTER_H - 0.08) / 2, -1.08]} material={tm('#d08f52')} />
      ))}
      <group position={[0.75, COUNTER_H + 0.02, -1.45]}>
        <Puck r={0.17} h={0.12} color={TEAL} b={0.04} />
        <Puck r={0.12} h={0.02} y={0.12} color="#fffaf0" b={0.01} />
        <Puck r={0.05} h={0.02} y={0.135} color="#f6c43c" b={0.01} />
      </group>
      {/* 窗邊雙人桌椅 */}
      <SquareTable x={-2.3} z={-1.2} top="#fdf1e2" leg={APRICOT} w={0.85} d={0.7} />
      <ClayPlant x={-2.3} z={-1.2} y={0.6} pot="#fdf1e2" leaf="#8ccf7a" kind="sprout" s={0.6} />
      <ClayChair x={-2.3} z={-1.85} rot={0} color={APRICOT} />
      <ClayChair x={-2.3} z={-0.55} rot={Math.PI} color={APRICOT} />
      <ClayPlant x={2.95} z={-1.5} pot="#fdf1e2" leaf="#7cc47a" s={1.15} />
      <Puck r={0.175} h={0.09} x={2.95} z={-1.5} y={0.02} color={TEAL} />
    </ShopInterior>
  )
}

// =====================================================================
// 3. 月光酒吧｜灰紫吧台、奶油凳面、暖燈
// =====================================================================
const BAR_PURPLE = '#7f82b4'
const LILAC = '#b9a3dc'
const BAR_LOOK: ShopLook = { wall: '#f6d9c0', mat: LILAC, window: { glass: 'night', z: -1.15 } }

const JUKE: [MusicMode, string][] = [
  ['normal', '小鎮散步'],
  ['mellow', '月光下的貓尾巴（慵懶版）'],
  ['off', ''],
]
const juke = { i: 0 }

function Bottle({ x, y, z, color }: { x: number; y: number; z: number; color: string }) {
  return (
    <group position={[x, y, z]}>
      <Puck r={0.1} h={0.22} color={color} b={0.05} />
      <Puck r={0.04} h={0.12} y={0.2} color={color} b={0.015} />
    </group>
  )
}
function Coupe({ x, y, z }: { x: number; y: number; z: number }) {
  return (
    <group position={[x, y, z]}>
      <Puck r={0.06} h={0.015} color="#fdf1e2" b={0.006} />
      <Puck r={0.012} h={0.14} color="#fdf1e2" b={0.005} />
      <mesh position-y={0.18} rotation-x={Math.PI} material={tm('#fdf1e2')}>
        <coneGeometry args={[0.08, 0.08, 16, 1, true]} />
      </mesh>
    </group>
  )
}

export function BarScene() {
  useEffect(() => () => {
    juke.i = 0
    setMusicMode('normal')
  }, [])
  const inter = useMemo<Interactable[]>(
    () => [
      {
        id: 'bar-juke', label: '收音機換歌', pos: { x: -2.05, z: -1.55 }, r: 1.0,
        action: () => {
          playAnim('paw', -2.05, -1.1, Math.PI, 1.0)
          juke.i = (juke.i + 1) % JUKE.length
          const [mode, name] = JUKE[juke.i]
          setMusicMode(mode)
          sfx('click')
          emote('player', mode === 'off' ? '…' : '♪')
          useUi.getState().showToast(mode === 'off' ? '收音機停了，酒吧安靜下來。' : `收音機換歌：「${name}」`)
        },
      },
      {
        id: 'bar-dart', label: '射飛鏢', pos: { x: -2.6, z: 0.05 }, r: 1.0,
        action: () => {
          playAnim('paw', -2.7, 0.05, -Math.PI / 2, 1.0)
          setTimeout(() => {
            const pts = [3, 5, 8, 10, 20, 50][Math.floor(Math.random() * 6)]
            sfx('thud')
            useUi.getState().showToast(pts === 50 ? '咻——正中紅心！50 分！' : `咻——射中了 ${pts} 分。`)
          }, 450)
        },
      },
    ],
    [],
  )
  const col = useMemo<Collider[]>(
    () => [
      { kind: 'box', x: 1.0, z: -1.6, w: 2.75, d: 0.85 },
      { kind: 'circle', x: 1.3, z: -0.85, r: 0.25 },
      { kind: 'circle', x: 2.05, z: -0.85, r: 0.25 },
      { kind: 'circle', x: -2.7, z: -0.85, r: 0.42 },
      { kind: 'circle', x: -2.05, z: -1.55, r: 0.3 },
      { kind: 'circle', x: -1.35, z: -2.2, r: 0.24 },
    ],
    [],
  )
  return (
    <ShopInterior
      scene="bar"
      buildingId="bar"
      look={BAR_LOOK}
      colliders={col}
      interactables={inter}
      live={
        <>
          <GlowBulb x={-2.05} y={0.78} z={-1.55} r={0.17} sy={0.75} />
          <WarmLight x={-2.05} y={1.1} z={-1.4} i={1.6} d={3.2} />
          <WarmLight x={2.2} y={1.9} z={-2.1} i={1.1} d={2.6} />
          <WarmLight x={-0.6} y={1.9} z={-2.0} color="#ffe3a0" i={0.9} d={2.6} />
          <OnBackWall x={-0.55} y={1.75} s={0.8}>
            <MoonEmblem />
          </OnBackWall>
        </>
      }
    >
      {/* 酒瓶壁龕：拱形凹槽、暖光底、四支瓶子 */}
      <OnBackWall x={2.15} y={1.45}>
        <RoundedBox args={[1.35, 0.72, 0.12]} radius={0.12} position={[0, 0.25, 0.02]} material={tm('#fdf1e2')} />
        <mesh position={[0, 0.25, 0.09]} material={glowMats.bulb}>
          <planeGeometry args={[1.12, 0.5]} />
        </mesh>
        <RoundedBox args={[1.2, 0.05, 0.22]} radius={0.02} position={[0, 0.02, 0.13]} material={tm('#fdf1e2')} />
        {['#c89ad6', '#8f86c4', '#f6dcae', '#b78fd0'].map((c, i) => (
          <Bottle key={i} x={-0.42 + i * 0.28} y={0.05} z={0.15} color={c} />
        ))}
      </OnBackWall>
      <ClayCounter x={1.0} z={-1.6} w={2.6} d={0.7} body={BAR_PURPLE} />
      <group position={[0.15, COUNTER_H + 0.02, -1.65]}>
        <Puck r={0.08} h={0.2} color="#c9ccd8" b={0.03} />
        <Puck r={0.05} h={0.08} y={0.19} color="#b0b4c4" b={0.02} />
      </group>
      <Coupe x={1.75} y={COUNTER_H + 0.02} z={-1.5} />
      <Coupe x={2.0} y={COUNTER_H + 0.02} z={-1.55} />
      <ClayStool x={1.3} z={-0.85} seat={CREAM} legs={LILAC} s={1.05} />
      <ClayStool x={2.05} z={-0.85} seat={CREAM} legs={LILAC} s={1.05} />
      {/* 左邊：單人沙發、蘑菇燈小桌、紫葉盆栽 */}
      <group position={[-2.7, 0, -0.85]} rotation-y={0.75}>
        <RoundedBox args={[0.75, 0.34, 0.7]} radius={0.12} position-y={0.24} castShadow material={tm('#c3a2e0')} />
        <RoundedBox args={[0.8, 0.55, 0.22]} radius={0.11} position={[0, 0.5, -0.27]} castShadow material={tm('#c3a2e0')} />
        {[-1, 1].map((s) => (
          <RoundedBox key={s} args={[0.18, 0.42, 0.62]} radius={0.08} position={[s * 0.34, 0.38, 0]} castShadow material={tm('#c3a2e0')} />
        ))}
        {[-1, 1].flatMap((sx) => [-1, 1].map((sz) => <Puck key={`${sx}${sz}`} r={0.04} h={0.08} x={sx * 0.28} z={sz * 0.26} color={CREAM} b={0.015} />))}
      </group>
      <ClayTable x={-2.05} z={-1.55} top="#7a80b4" base={CREAM} r={0.3} h={0.48} />
      <Puck r={0.05} h={0.28} x={-2.05} y={0.5} z={-1.55} color={CREAM} />
      <group position={[-1.88, 0.53, -1.42]}>
        <RoundedBox args={[0.2, 0.12, 0.1]} radius={0.03} castShadow material={tm('#f6dcae')} />
      </group>
      <ClayPlant x={-1.35} z={-2.2} pot={CREAM} leaf="#7f84bc" s={1.1} />
      {/* 左牆前段的飛鏢靶 */}
      <group position={[LEFT + 0.04, 1.3, 0.05]} rotation-y={Math.PI / 2}>
        <Puck r={0.26} h={0.06} color="#fdf1e2" />
      </group>
      <group position={[LEFT + 0.1, 1.3, 0.05]} rotation-z={Math.PI / 2}>
        <Puck r={0.17} h={0.02} color={LILAC} />
        <Puck r={0.07} h={0.03} color="#e86b7a" />
      </group>
    </ShopInterior>
  )
}

// =====================================================================
// 4. 麥麥麵包坊｜草莓粉＋麥芽黃
// =====================================================================
const BERRY = '#f39aa8'
const MALT = '#f2c46e'
const BAKERY_LOOK: ShopLook = { wall: '#f9dcc0', mat: '#f08f9e', dome: { x: -1.15, glass: '#a9d3f2', frame: CREAM } }

function Bread({ x, y, z, kind }: { x: number; y: number; z: number; kind: 0 | 1 | 2 }) {
  if (kind === 0)
    return (
      <group position={[x, y, z]}>
        {[-1, 0, 1].map((i) => (
          <mesh key={i} position={[i * 0.09, 0.05 - Math.abs(i) * 0.012, Math.abs(i) * 0.03]} rotation-y={i * 0.5} scale={[1.2, 0.8, 0.9]} castShadow material={tm(i ? '#e99a4c' : '#f2ae5c')}>
            <sphereGeometry args={[0.07 - Math.abs(i) * 0.012, 12, 10]} />
          </mesh>
        ))}
      </group>
    )
  if (kind === 1)
    return (
      <mesh position={[x, y + 0.05, z]} scale={[1, 0.7, 1]} castShadow material={tm('#e9a55a')}>
        <sphereGeometry args={[0.12, 16, 12]} />
      </mesh>
    )
  return (
    <mesh position={[x, y + 0.05, z]} rotation-z={Math.PI / 2} rotation-y={0.3} scale={[0.75, 1, 0.75]} castShadow material={tm('#e99a4c')}>
      <capsuleGeometry args={[0.07, 0.22, 6, 12]} />
    </mesh>
  )
}

function Oven({ x, z }: { x: number; z: number }) {
  const arch = useMemo(() => {
    const s = new THREE.Shape()
    s.moveTo(-0.6, 0)
    s.lineTo(0.6, 0)
    s.lineTo(0.6, 0.45)
    s.absarc(0, 0.45, 0.6, 0, Math.PI, false)
    s.lineTo(-0.6, 0)
    return s
  }, [])
  const mouth = useMemo(() => {
    const s = new THREE.Shape()
    s.moveTo(-0.36, 0)
    s.lineTo(0.36, 0)
    s.lineTo(0.36, 0.22)
    s.absarc(0, 0.22, 0.36, 0, Math.PI, false)
    s.lineTo(-0.36, 0)
    return s
  }, [])
  return (
    <group position={[x, 0, z]}>
      <RoundedBox args={[1.3, 0.42, 0.9]} radius={0.1} position-y={0.21} castShadow material={tm(BERRY)} />
      <group position={[0, 0.4, -0.38]}>
        <Relief shape={arch} color="#fdf1e2" depth={0.72} bevel={0.06} />
        <mesh position={[0, 0.1, 0.79]} material={glowMats.bulb}>
          <shapeGeometry args={[mouth, 20]} />
        </mesh>
        <Bread x={-0.14} y={0.1} z={0.72} kind={0} />
        <Bread x={0.14} y={0.1} z={0.72} kind={0} />
      </group>
      <RoundedBox args={[0.78, 0.07, 0.22]} radius={0.03} position={[0, 0.48, 0.48]} castShadow material={tm('#fdf1e2')} />
      {/* 煙囪一路通到圓頂 */}
      <Puck r={0.16} h={WALL_H - 1.45} x={0} y={1.45} z={-0.15} color={BERRY} />
      <Puck r={0.22} h={0.14} x={0} y={1.42} z={-0.15} color="#fdf1e2" />
    </group>
  )
}

export function BakeryScene() {
  const shop = open({ kind: 'shop', shopId: 'bakery' })
  const inter = useMemo<Interactable[]>(
    () => [
      { id: 'bk-case', label: '看看今天的麵包', pos: { x: 2.05, z: -1.2 }, r: 1.1, action: shop },
      msgInteract('bk-oven', '看看烤爐', -1.15, -1.2, '石窯烤爐', '烤爐裡暖呼呼的，麵包正在慢慢膨脹。麥麥說每天早上六點會有第一批出爐。', 1.0),
    ],
    [shop],
  )
  const col = useMemo<Collider[]>(
    () => [
      { kind: 'box', x: -1.15, z: -2.0, w: 1.35, d: 0.95 },
      { kind: 'box', x: 0.45, z: -1.95, w: 1.25, d: 0.85 },
      { kind: 'box', x: 2.05, z: -1.95, w: 1.5, d: 0.85 },
      { kind: 'circle', x: -2.2, z: -2.15, r: 0.22 },
      { kind: 'circle', x: -2.5, z: -0.6, r: 0.4 },
      { kind: 'circle', x: -2.95, z: -0.1, r: 0.24 },
      { kind: 'circle', x: -2.0, z: -0.05, r: 0.24 },
    ],
    [],
  )
  return (
    <ShopInterior scene="bakery" buildingId="bakery" look={BAKERY_LOOK} colliders={col} interactables={inter} live={<><group position={[2.05, COUNTER_H - 0.1, -1.95]}><GlassHood w={1.3} d={0.62} /></group><WarmLight x={-1.15} y={0.8} z={-1.4} color="#ffb86a" i={1.2} d={2.4} /></>}>
      <OnBackWall x={1.35} y={1.5} s={0.95}>
        <CroissantEmblem />
      </OnBackWall>
      <Oven x={-1.15} z={-2.0} />
      <ClayPlant x={-2.2} z={-2.15} pot={BERRY} leaf="#7cc47a" kind="sprout" s={1.25} />
      {/* 揉麵台 */}
      <ClayCounter x={0.45} z={-1.95} w={1.1} d={0.7} h={0.62} body={MALT} />
      <RoundedBox args={[0.42, 0.04, 0.34]} radius={0.015} position={[0.55, 0.65, -1.95]} material={tm('#e8a04c')} />
      <mesh position={[0.55, 0.73, -1.95]} scale={[1, 0.7, 1]} castShadow material={tm('#fff6e6')}>
        <sphereGeometry args={[0.11, 16, 12]} />
      </mesh>
      <group position={[0.1, 0.7, -2.0]} rotation-y={0.35}>
        <mesh rotation-z={Math.PI / 2} castShadow material={tm('#fbe6cc')}>
          <cylinderGeometry args={[0.045, 0.045, 0.42, 14]} />
        </mesh>
        {[-1, 1].map((s) => (
          <mesh key={s} position-x={s * 0.27} rotation-z={Math.PI / 2} material={tm('#f08f9e')}>
            <cylinderGeometry args={[0.025, 0.025, 0.12, 10]} />
          </mesh>
        ))}
      </group>
      {/* 玻璃麵包櫃 */}
      <ClayCounter x={2.05} z={-1.95} w={1.35} d={0.7} h={0.6} body={BERRY} />
      <Bread x={1.7} y={0.6} z={-1.95} kind={0} />
      <Bread x={2.05} y={0.6} z={-1.95} kind={1} />
      <Bread x={2.42} y={0.6} z={-1.95} kind={2} />
      {/* 窗邊一桌兩凳 */}
      <ClayTable x={-2.5} z={-0.6} top={BERRY} base="#e8828f" r={0.36} />
      <ClayStool x={-2.95} z={-0.1} legs={CREAM} seat={CREAM} />
      <ClayStool x={-2.0} z={-0.05} legs={CREAM} seat={CREAM} />
    </ShopInterior>
  )
}

// =====================================================================
// 5. 薄荷冰淇淋（整套的尺度基準）
// =====================================================================
const MINT = '#9edca8'
const STRAWBERRY = '#f4a0b4'
const SWEETS_LOOK: ShopLook = { wall: '#f9dcc0', mat: '#f08fa6' }

function IceCreamEmblem() {
  const cone = useMemo(() => {
    const s = new THREE.Shape()
    s.moveTo(-0.34, 0)
    s.quadraticCurveTo(0, 0.06, 0.34, 0)
    s.lineTo(0.03, -0.78)
    s.quadraticCurveTo(0, -0.84, -0.03, -0.78)
    s.lineTo(-0.34, 0)
    return s
  }, [])
  return (
    <group>
      <Relief shape={cone} color="#f2b65c" depth={0.08} />
      {[-0.3, -0.1, 0.1, 0.3].map((x, i) => <Blob key={i} x={x} y={0.06} r={0.15} color="#fff3df" flat={0.45} />)}
      {[-0.32, -0.12, 0.1, 0.3].map((x, i) => <Blob key={i} x={x} y={0.28 + (i % 2) * 0.03} r={0.17} color={STRAWBERRY} flat={0.5} />)}
      <Blob x={0} y={0.4} r={0.3} color={STRAWBERRY} flat={0.5} sx={1.05} />
    </group>
  )
}

export function SweetsScene() {
  const shop = open({ kind: 'shop', shopId: 'sweets' })
  const inter = useMemo<Interactable[]>(
    () => [
      { id: 'sw-case', label: '看看冰淇淋櫃', pos: { x: 0.95, z: -1.0 }, r: 1.2, area: [{ kind: 'box', x: 0.95, z: -1.6, w: 1.7, d: 0.85 }], action: shop },
      // 和冰淇淋櫃同一座長櫃台：左半邊看菜單，右半邊點冰
      { ...msgInteract('sw-menu', '看看今天的季節菜單', -0.75, -1.0, '季節菜單', '薄荷說：夏天有芒果刨冰和冰淇淋蘇打，秋冬會換成熱可可和小魚燒。香草甜筒和聖代一年四季都有。', 1.0), area: [{ kind: 'box', x: -0.75, z: -1.6, w: 1.7, d: 0.85 }] },
    ],
    [shop],
  )
  const col = useMemo<Collider[]>(
    () => [
      { kind: 'box', x: 0.1, z: -1.6, w: 3.4, d: 0.85 },
      { kind: 'circle', x: -2.4, z: -1.0, r: 0.45 },
      { kind: 'circle', x: -2.85, z: -0.35, r: 0.26 },
      { kind: 'circle', x: -1.9, z: -0.4, r: 0.26 },
      { kind: 'box', x: 2.4, z: -2.1, w: 1.05, d: 0.5 },
      { kind: 'circle', x: 2.98, z: -2.2, r: 0.22 },
    ],
    [],
  )
  return (
    <ShopInterior scene="sweets" buildingId="sweets" look={SWEETS_LOOK} colliders={col} interactables={inter} live={<group position={[0.95, COUNTER_H + 0.03, -1.6]}><GlassHood w={1.6} d={0.56} /></group>}>
      <OnBackWall x={2.0} y={1.55} s={0.85}>
        <IceCreamEmblem />
      </OnBackWall>
      <ClayCounter x={-0.75} z={-1.6} w={1.3} d={0.72} body={MINT} />
      <ClayCounter x={0.95} z={-1.6} w={1.95} d={0.72} body={MINT} />
      <Register x={-0.95} y={COUNTER_H + 0.02} z={-1.65} />
      <group position={[0.95, COUNTER_H + 0.03, -1.6]}>
        <RoundedBox args={[1.75, 0.06, 0.54]} radius={0.02} material={tm('#fffaf2')} />
        {['#f4a0b4', '#f6dc6e', '#9edca8', '#c7a6ea'].map((c, i) => (
          <mesh key={i} position={[-0.6 + i * 0.4, 0.1, 0]} scale={[1, 0.85, 1]} castShadow material={tm(c)}>
            <sphereGeometry args={[0.15, 16, 12]} />
          </mesh>
        ))}
      </group>
      <ClayTable x={-2.4} z={-1.0} top={STRAWBERRY} base="#ec8aa0" />
      <ConeProp x={-2.4} y={0.6} z={-1.0} scoops={['#fff3df', STRAWBERRY]} s={0.9} />
      <ClayStool x={-2.85} z={-0.35} legs={CREAM} />
      <ClayStool x={-1.9} z={-0.4} legs={CREAM} />
      <ClayBench x={2.4} z={-2.1} w={1.0} />
      <ClayPlant x={2.98} z={-2.2} pot={STRAWBERRY} leaf="#8ccf7a" kind="succulent" s={0.95} />
    </ShopInterior>
  )
}

// =====================================================================
// 6. 小葵花店｜薄荷綠＋奶油黃
// =====================================================================
const LEAF_GREEN = '#a6d88e'
const BUTTER = '#f6d46a'
const FLORIST_LOOK: ShopLook = { wall: '#f9dcc0', mat: BUTTER, dome: { x: 1.55, glass: '#b6d8ee', frame: CREAM } }

function Sunflower({ x, y, z, s = 1 }: { x: number; y: number; z: number; s?: number }) {
  return (
    <group position={[x, y, z]} scale={s}>
      <Puck r={0.015} h={0.2} color="#6fae5a" />
      <group position-y={0.26} rotation-x={-0.35}>
        {Array.from({ length: 10 }, (_, i) => {
          const a = (i / 10) * Math.PI * 2
          return (
            <mesh key={i} position={[Math.cos(a) * 0.1, Math.sin(a) * 0.1, 0]} scale={[1, 1, 0.4]} material={tm('#f6cf4a')}>
              <sphereGeometry args={[0.055, 10, 8]} />
            </mesh>
          )
        })}
        <mesh position-z={0.02} rotation-x={Math.PI / 2} material={tm('#a8683c')}>
          <cylinderGeometry args={[0.065, 0.065, 0.04, 16]} />
        </mesh>
      </group>
      {[-1, 1].map((k) => (
        <mesh key={k} position={[k * 0.08, 0.12, 0]} rotation-z={k * -0.8} scale={[1, 0.5, 0.3]} material={tm('#7fbf6a')}>
          <sphereGeometry args={[0.07, 10, 8]} />
        </mesh>
      ))}
    </group>
  )
}
function Blooms({ x, y, z, color, n = 3, tulip }: { x: number; y: number; z: number; color: string; n?: number; tulip?: boolean }) {
  return (
    <group position={[x, y, z]}>
      {Array.from({ length: n }, (_, i) => {
        const a = (i / n) * Math.PI * 2 + 0.4
        const r = n > 1 ? 0.07 : 0
        return (
          <group key={i} position={[Math.cos(a) * r, 0, Math.sin(a) * r]}>
            <Puck r={0.012} h={0.16 + (i % 2) * 0.03} color="#6fae5a" />
            {tulip ? (
              <mesh position-y={0.2 + (i % 2) * 0.03} scale={[1, 1.25, 1]} material={tm(color)}>
                <sphereGeometry args={[0.055, 12, 10]} />
              </mesh>
            ) : (
              <group position-y={0.2 + (i % 2) * 0.03}>
                {Array.from({ length: 6 }, (_, k) => (
                  <mesh key={k} position={[Math.cos((k / 6) * Math.PI * 2) * 0.045, 0, Math.sin((k / 6) * Math.PI * 2) * 0.045]} scale={[1, 0.45, 1]} material={tm(color)}>
                    <sphereGeometry args={[0.03, 8, 6]} />
                  </mesh>
                ))}
                <mesh position-y={0.01} material={tm('#f6cf4a')}>
                  <sphereGeometry args={[0.022, 8, 6]} />
                </mesh>
              </group>
            )}
          </group>
        )
      })}
    </group>
  )
}

export function FloristScene() {
  const shop = open({ kind: 'shop', shopId: 'florist' })
  const inter = useMemo<Interactable[]>(
    () => [
      { id: 'fl-buckets', label: '挑選花束', pos: { x: -2.3, z: -1.3 }, r: 1.1, action: shop },
      { id: 'fl-seeds', label: '看看種子', pos: { x: 2.0, z: -1.15 }, r: 1.0, action: shop },
    ],
    [shop],
  )
  const col = useMemo<Collider[]>(
    () => [
      { kind: 'box', x: -2.75, z: -1.45, w: 0.85, d: 2.0 },
      { kind: 'box', x: 1.0, z: -1.75, w: 2.95, d: 0.85 },
    ],
    [],
  )
  return (
    <ShopInterior scene="florist" buildingId="florist" look={FLORIST_LOOK} colliders={col} interactables={inter}>
      <OnBackWall x={1.55} y={1.5} s={0.85}>
        <SunflowerEmblem />
      </OnBackWall>
      {/* 分層花架（窗邊）：木頭兩層台，三盆花 */}
      <RoundedBox args={[0.75, 0.16, 1.9]} radius={0.05} position={[-2.75, 0.08, -1.45]} castShadow material={tm('#e8a95a')} />
      <RoundedBox args={[0.42, 0.18, 1.5]} radius={0.05} position={[-2.92, 0.25, -1.55]} castShadow material={tm('#f0bf72')} />
      <ClayPlant x={-2.62} z={-0.85} y={0.16} pot={LEAF_GREEN} leaf="#7fbf6a" kind="sprout" s={0.95} />
      <Sunflower x={-2.62} y={0.48} z={-0.85} s={1.4} />
      <ClayPlant x={-2.8} z={-1.4} y={0.34} pot={CREAM} leaf="#7fbf6a" kind="sprout" s={0.9} />
      <Blooms x={-2.8} y={0.6} z={-1.4} color="#f2786e" n={3} tulip />
      <ClayPlant x={-2.95} z={-1.98} y={0.34} pot={BUTTER} leaf="#7fbf6a" kind="sprout" s={0.95} />
      <Blooms x={-2.95} y={0.62} z={-1.98} color="#fffaf0" n={4} />
      {/* 包裝台：包裝紙捲、花束、黃色小盒 */}
      <ClayCounter x={1.0} z={-1.75} w={2.75} d={0.7} body={LEAF_GREEN} />
      <group position={[-0.05, COUNTER_H + 0.02, -1.85]}>
        {[-1, 1].map((s) => (
          <RoundedBox key={s} args={[0.08, 0.42, 0.3]} radius={0.04} position={[s * 0.3, 0.21, 0]} castShadow material={tm('#fdf1e2')} />
        ))}
        {[0.12, 0.32].map((y, i) => (
          <mesh key={y} position={[0, y, i ? -0.03 : 0.05]} rotation-z={Math.PI / 2} castShadow material={tm(i ? '#a6d88e' : BUTTER)}>
            <cylinderGeometry args={[0.1, 0.1, 0.52, 18]} />
          </mesh>
        ))}
      </group>
      <RoundedBox args={[0.7, 0.03, 0.4]} radius={0.015} position={[1.0, COUNTER_H + 0.04, -1.72]} material={tm('#8fcf86')} />
      <group position={[1.0, COUNTER_H + 0.1, -1.72]} rotation-z={-1.25}>
        <mesh castShadow material={tm('#f6e6c6')}>
          <coneGeometry args={[0.13, 0.42, 16, 1, true]} />
        </mesh>
        <Blooms x={0} y={0.12} z={0} color="#f2786e" n={3} tulip />
      </group>
      <RoundedBox args={[0.42, 0.24, 0.34]} radius={0.05} position={[2.05, COUNTER_H + 0.14, -1.75]} castShadow material={tm(BUTTER)} />
      <RoundedBox args={[0.3, 0.06, 0.22]} radius={0.02} position={[2.05, COUNTER_H + 0.25, -1.75]} material={tm('#e8bc4c')} />
    </ShopInterior>
  )
}

// =====================================================================
// 7. 喵喵便利商店｜薄荷綠、杏橘、奶油白
// =====================================================================
const STORE_LOOK: ShopLook = { wall: '#fbe6cf', stripes: ['#c6e6b0', '#fbe6cf', '#f9cba6', '#fbe6cf'], mat: '#f29aa8', dome: { x: 0.2, glass: '#a9d3f2', frame: CREAM } }
const STORE_MINT = '#a8d98e'
const STORE_APRICOT = '#f6b98a'

export function StoreScene() {
  const inter = useMemo<Interactable[]>(
    () => [
      { id: 'shelf-a', label: '逛逛貨架', pos: { x: 2.3, z: -1.25 }, r: 1.1, action: () => useUi.getState().setModal({ kind: 'shop', shopId: 'store' }) },
      { id: 'fridge', label: '看看冷藏櫃', pos: { x: -2.35, z: -1.3 }, r: 1.0, action: () => useUi.getState().setModal({ kind: 'shop', shopId: 'store' }) },
      { id: 'gacha', label: '轉扭蛋（🐟100）', pos: { x: -2.6, z: 0.05 }, r: 1.0, action: () => useUi.getState().setModal({ kind: 'gacha' }) },
    ],
    [],
  )
  const col = useMemo<Collider[]>(
    () => [
      { kind: 'box', x: -2.35, z: -2.05, w: 0.95, d: 0.8 },
      { kind: 'box', x: 0.1, z: -1.65, w: 1.6, d: 0.8 },
      { kind: 'box', x: 2.3, z: -2.0, w: 1.6, d: 0.85 },
      { kind: 'box', x: -2.85, z: -0.25, w: 0.6, d: 1.1 },
      { kind: 'circle', x: -2.9, z: 0.55, r: 0.22 },
    ],
    [],
  )
  return (
    <ShopInterior
      scene="store"
      buildingId="store"
      look={STORE_LOOK}
      colliders={col}
      interactables={inter}
      live={
        <>
          {/* 冷藏櫃的玻璃門 */}
          <mesh position={[-2.35, 0.82, -1.64]} material={glowMats.fountain} userData={{ noMerge: true }}>
            <planeGeometry args={[0.66, 1.1]} />
          </mesh>
          {/* 扭蛋機的透明球 */}
          <mesh position={[-2.85, 0.82, -0.15]} userData={{ noMerge: true }}>
            <sphereGeometry args={[0.17, 18, 14]} />
            <meshStandardMaterial color="#e6f6ff" transparent opacity={0.4} roughness={0.1} depthWrite={false} />
          </mesh>
        </>
      }
    >
      <OnBackWall x={0.2} y={1.55} s={0.8}>
        <BasketEmblem />
      </OnBackWall>
      {/* 玻璃冷藏櫃 */}
      <RoundedBox args={[0.85, 1.45, 0.7]} radius={0.1} position={[-2.35, 0.75, -2.05]} castShadow material={tm('#fdf1e2')} />
      <RoundedBox args={[0.92, 0.14, 0.76]} radius={0.06} position={[-2.35, 1.52, -2.05]} castShadow material={tm(STORE_MINT)} />
      {[0, 1].flatMap((r) => [0, 1, 2].map((c) => <Puck key={`${r}${c}`} r={0.07} h={0.24} x={-2.55 + c * 0.2} y={0.42 + r * 0.42} z={-1.85} color={['#f4b6c2', '#f6dc8c', '#b8e2b0', '#a9d3ee', '#c7b0e8', '#b8e2b0'][r * 3 + c]} />))}
      {[0.38, 0.8].map((y) => (
        <RoundedBox key={y} args={[0.7, 0.03, 0.5]} radius={0.01} position={[-2.35, y, -1.95]} material={tm('#fdf1e2')} />
      ))}
      <RoundedBox args={[0.05, 0.4, 0.06]} radius={0.02} position={[-2.0, 0.85, -1.66]} material={tm('#fdf1e2')} />
      {/* 條紋結帳櫃檯 */}
      <ClayCounter x={0.1} z={-1.65} w={1.45} d={0.7} body={CREAM} />
      {[-0.45, -0.15, 0.15, 0.45].map((x, i) => (
        <RoundedBox key={x} args={[0.15, COUNTER_H - 0.2, 0.02]} radius={0.01} position={[0.1 + x, (COUNTER_H - 0.08) / 2, -1.29]} material={tm(i % 2 ? STORE_APRICOT : STORE_MINT)} />
      ))}
      <Register x={-0.2} y={COUNTER_H + 0.02} z={-1.7} />
      <group position={[0.45, COUNTER_H + 0.02, -1.6]}>
        <Puck r={0.05} h={0.04} color={CREAM} />
        <Puck r={0.018} h={0.16} color={CREAM} />
        <RoundedBox args={[0.1, 0.07, 0.12]} radius={0.025} position={[0, 0.2, 0.02]} rotation-x={0.6} material={tm('#f29aa8')} />
      </group>
      {/* 雙層商品架 */}
      <RoundedBox args={[1.5, 0.35, 0.75]} radius={0.1} position={[2.3, 0.175, -2.0]} castShadow material={tm(STORE_APRICOT)} />
      <RoundedBox args={[1.55, 0.06, 0.8]} radius={0.03} position={[2.3, 0.38, -2.0]} material={tm(CREAM)} />
      <RoundedBox args={[1.3, 0.3, 0.5]} radius={0.08} position={[2.3, 0.56, -2.12]} castShadow material={tm(STORE_MINT)} />
      <RoundedBox args={[1.35, 0.05, 0.55]} radius={0.02} position={[2.3, 0.73, -2.12]} material={tm(CREAM)} />
      {['#c7b0e8', '#f6dc8c', '#a9d3ee'].map((c, i) => (
        <group key={c} position={[1.8 + i * 0.26, 0.41, -1.82]}>
          <Puck r={0.09} h={0.13} color={c} b={0.03} />
          <Puck r={0.09} h={0.04} y={0.12} color={CREAM} b={0.02} />
        </group>
      ))}
      {[0, 1].map((i) => (
        <RoundedBox key={i} args={[0.2, 0.2, 0.2]} radius={0.04} position={[2.65 + i * 0.24, 0.51, -1.82]} castShadow material={tm('#fdf1e2')} />
      ))}
      {['#f6dc6e', '#f4a0b4', '#a6d88e'].map((c, i) => (
        <RoundedBox key={c} args={[0.32, 0.38, 0.2]} radius={0.06} position={[1.88 + i * 0.4, 0.95, -2.15]} castShadow material={tm(c)} />
      ))}
      {/* 窗邊長凳＋盆栽＋小扭蛋機 */}
      <ClayBench x={-2.85} z={-0.25} w={1.0} rot={Math.PI / 2} legs="#f29aa8" />
      <ClayPlant x={-2.9} z={0.55} pot={CREAM} leaf="#7fbf6a" s={0.95} />
      <group position={[-2.85, 0.37, -0.15]}>
        <RoundedBox args={[0.3, 0.28, 0.3]} radius={0.06} position-y={0.14} castShadow material={tm('#f2786e')} />
        {['#f6dc6e', '#a9d3ee', '#f4a0b4', '#a6d88e'].map((c, i) => (
          <mesh key={c} position={[Math.cos(i * 1.6) * 0.07, 0.42 + (i % 2) * 0.05, Math.sin(i * 1.6) * 0.07]} material={tm(c)}>
            <sphereGeometry args={[0.05, 10, 8]} />
          </mesh>
        ))}
      </group>
    </ShopInterior>
  )
}

// =====================================================================
// 8. 閃閃照相館｜淡紫＋霧藍
// =====================================================================
const PHOTO_LILAC = '#c9a8e0'
const MIST = '#a9d3ee'
const PHOTO_LOOK: ShopLook = { wall: '#f9dcc0', mat: PHOTO_LILAC, dome: { x: 0.5, glass: MIST, frame: CREAM, content: <group position={[0, 0.55, 0.22]} scale={0.75}><CameraEmblem /></group> } }

function Backdrop({ x }: { x: number }) {
  const sweep = useMemo(() => {
    // 側面輪廓：從牆上垂下，沿地面彎出來（一張弧形背景紙）
    const s = new THREE.Shape()
    s.moveTo(0, 1.75)
    s.lineTo(0, 0.45)
    s.quadraticCurveTo(0, 0.12, 0.45, 0.12)
    s.lineTo(1.05, 0.12)
    s.lineTo(1.05, 0.15)
    s.lineTo(0.45, 0.15)
    s.quadraticCurveTo(0.04, 0.15, 0.04, 0.45)
    s.lineTo(0.04, 1.75)
    s.closePath()
    const g = new THREE.ExtrudeGeometry(s, { depth: 1.7, bevelEnabled: false, curveSegments: 16 })
    g.rotateY(-Math.PI / 2)
    g.translate(0.85, 0, 0)
    return g
  }, [])
  return (
    <group position={[x, 0, BACK + 0.06]}>
      {/* 台座 */}
      <RoundedBox args={[2.05, 0.12, 1.3]} radius={0.05} position={[0, 0.06, 0.6]} castShadow receiveShadow material={tm(CREAM)} />
      <mesh geometry={sweep} castShadow receiveShadow material={tm(MIST)} />
      {/* 捲軸 */}
      <mesh position={[0, 1.82, 0.1]} rotation-z={Math.PI / 2} castShadow material={tm(CREAM)}>
        <cylinderGeometry args={[0.07, 0.07, 1.95, 16]} />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * 1.0, 1.82, 0.1]} rotation-z={Math.PI / 2} castShadow material={tm(PHOTO_LILAC)}>
          <cylinderGeometry args={[0.1, 0.1, 0.14, 16]} />
        </mesh>
      ))}
      <ClayStool x={0} z={0.55} seat={CREAM} legs={PHOTO_LILAC} s={0.85} />
    </group>
  )
}
function Tripod({ x, z, h, children }: { x: number; z: number; h: number; children?: ReactNode }) {
  return (
    <group position={[x, 0, z]}>
      {[0, 1, 2].map((i) => {
        const a = (i / 3) * Math.PI * 2
        return (
          <mesh key={i} position={[Math.cos(a) * 0.14, h / 2 - 0.05, Math.sin(a) * 0.14]} rotation={[Math.sin(a) * 0.28, 0, -Math.cos(a) * 0.28]} castShadow material={tm(CREAM)}>
            <cylinderGeometry args={[0.025, 0.03, h - 0.05, 8]} />
          </mesh>
        )
      })}
      <group position-y={h}>{children}</group>
    </group>
  )
}

export function PhotoScene() {
  const inter = useMemo<Interactable[]>(
    () => [
      { id: 'ph-backdrop', label: '📷 在佈景前拍紀念照', pos: { x: 0.5, z: -0.9 }, r: 1.1, action: () => useUi.getState().setPhoto(true) },
      { id: 'ph-shelf', label: '看看商品', pos: { x: -2.3, z: -0.05 }, r: 1.0, action: open({ kind: 'shop', shopId: 'photo' }) },
    ],
    [],
  )
  const col = useMemo<Collider[]>(
    () => [
      { kind: 'box', x: 0.5, z: -1.85, w: 2.1, d: 1.35 },
      { kind: 'circle', x: -1.15, z: -1.95, r: 0.3 },
      { kind: 'circle', x: 2.05, z: -1.35, r: 0.28 },
      { kind: 'box', x: -2.35, z: -0.7, w: 1.4, d: 0.75 },
    ],
    [],
  )
  return (
    <ShopInterior
      scene="photo"
      buildingId="photo"
      look={PHOTO_LOOK}
      colliders={col}
      interactables={inter}
      live={
        <>
          <mesh position={[-1.08, 1.32, -1.78]} rotation={[0, 0.6, 0]} material={glowMats.bulb} userData={{ noMerge: true }}>
            <planeGeometry args={[0.46, 0.46]} />
          </mesh>
          <WarmLight x={-0.8} y={1.3} z={-1.4} color="#fff2d6" i={1.2} d={3} />
        </>
      }
    >
      <Backdrop x={0.5} />
      {/* 柔光燈：腳架＋斜放的方燈箱 */}
      <Tripod x={-1.15} z={-1.95} h={1.05}>
        <group rotation={[0, 0.6, 0]} position={[0, 0.25, 0]}>
          <RoundedBox args={[0.58, 0.58, 0.3]} radius={0.06} castShadow material={tm(CREAM)} />
        </group>
      </Tripod>
      {/* 三腳架相機：鏡頭朝背景 */}
      <Tripod x={2.05} z={-1.35} h={0.78}>
        <group rotation-y={face(2.05, -1.35, 0.5, -1.9)}>
          <RoundedBox args={[0.32, 0.3, 0.34]} radius={0.06} position-y={0.15} castShadow material={tm(PHOTO_LILAC)} />
          <mesh position={[0, 0.15, 0.24]} rotation-x={Math.PI / 2} castShadow material={tm(CREAM)}>
            <cylinderGeometry args={[0.1, 0.11, 0.18, 18]} />
          </mesh>
          <RoundedBox args={[0.1, 0.07, 0.1]} radius={0.02} position={[0, 0.33, -0.02]} material={tm(CREAM)} />
        </group>
      </Tripod>
      {/* 左側櫃台：螢幕＋小花 */}
      <ClayCounter x={-2.35} z={-0.7} w={1.25} d={0.62} body={PHOTO_LILAC} />
      <group position={[-2.55, COUNTER_H + 0.02, -0.75]} rotation-y={0.5}>
        <RoundedBox args={[0.12, 0.04, 0.12]} radius={0.015} material={tm(CREAM)} />
        <RoundedBox args={[0.05, 0.16, 0.04]} radius={0.015} position-y={0.1} material={tm(CREAM)} />
        <RoundedBox args={[0.42, 0.28, 0.05]} radius={0.04} position-y={0.3} castShadow material={tm(CREAM)} />
      </group>
      <ClayPlant x={-2.0} z={-0.75} y={COUNTER_H + 0.02} pot={CREAM} leaf="#9ccf86" kind="sprout" s={0.55} />
      <Blooms x={-2.0} y={COUNTER_H + 0.18} z={-0.75} color={PHOTO_LILAC} n={1} />
    </ShopInterior>
  )
}

// =====================================================================
// 9. 暖暖澡堂｜淺藍水面、奶油白磁磚、暖木色
// =====================================================================
const BATH_WOOD = '#e8b878'
const WATER = '#a9d6ef'
const BATH_LOOK: ShopLook = { wall: '#f9e2cb', mat: '#f39aa8', dome: { x: 0.9, glass: '#a9d3f2', frame: CREAM } }

function Towel({ x, y, z, color }: { x: number; y: number; z: number; color: string }) {
  return <RoundedBox args={[0.42, 0.09, 0.3]} radius={0.04} position={[x, y, z]} castShadow material={tm(color)} />
}

export function BathScene() {
  const inter = useMemo<Interactable[]>(
    () => [
      { id: 'bt-soak', label: '♨️ 泡湯（60 小魚乾，體力回滿）', pos: { x: 1.95, z: -0.4 }, r: 1.2, action: healFull(60, '暖暖澡堂', '你泡進熱呼呼的湯裡……呼——全身都放鬆了。體力回滿了！', '阿暖：「你看起來精神很好呢！累了再來泡吧～」') },
      { id: 'bt-fridge', label: '看看牛奶和毛巾', pos: { x: -2.35, z: -1.35 }, r: 1.0, action: open({ kind: 'shop', shopId: 'bath' }) },
    ],
    [],
  )
  const col = useMemo<Collider[]>(
    () => [
      { kind: 'box', x: -2.35, z: -2.15, w: 1.25, d: 0.6 },
      { kind: 'box', x: -0.35, z: -2.05, w: 1.85, d: 0.85 },
      { kind: 'box', x: 1.95, z: -1.55, w: 2.35, d: 1.75 },
    ],
    [],
  )
  return (
    <ShopInterior
      scene="bath"
      buildingId="bath"
      look={BATH_LOOK}
      colliders={col}
      interactables={inter}
      live={
        <>
          <mesh position={[1.95, 0.42, -1.55]} rotation-x={-Math.PI / 2} material={glowMats.fountain} userData={{ noMerge: true }}>
            <planeGeometry args={[1.95, 1.35]} />
          </mesh>
          <SteamPuffs x={1.75} y={0.5} z={-1.6} n={4} spread={1.2} rise={1.1} size={0.24} />
          <SteamPuffs x={2.4} y={0.5} z={-1.4} n={3} spread={0.6} rise={0.9} size={0.18} />
        </>
      }
    >
      <OnBackWall x={-0.35} y={1.85} s={0.65}>
        <OnsenEmblem />
      </OnBackWall>
      {/* 毛巾架（兩層）＋上面的牛奶瓶 */}
      <group position={[-2.35, 0, -2.15]}>
        {[-1, 1].map((s) => (
          <RoundedBox key={s} args={[0.08, 0.8, 0.5]} radius={0.03} position={[s * 0.55, 0.4, 0]} castShadow material={tm(BATH_WOOD)} />
        ))}
        {[0.08, 0.42, 0.78].map((y) => (
          <RoundedBox key={y} args={[1.2, 0.06, 0.5]} radius={0.025} position={[0, y, 0]} castShadow material={tm(BATH_WOOD)} />
        ))}
        <Towel x={-0.25} y={0.17} z={0} color="#f6b49a" />
        <Towel x={-0.25} y={0.26} z={0} color="#f6b49a" />
        <Towel x={0.25} y={0.17} z={0} color="#fdf1e2" />
        <Towel x={-0.25} y={0.51} z={0} color="#fdf1e2" />
        <Towel x={-0.25} y={0.6} z={0} color="#fdf1e2" />
        <Towel x={0.25} y={0.51} z={0} color="#a9cfee" />
        <Towel x={0.25} y={0.6} z={0} color="#a9cfee" />
        {[-0.35, -0.15, 0.05].map((x) => (
          <group key={x} position={[x, 0.81, 0.05]}>
            <Puck r={0.05} h={0.16} color="#fffaf0" b={0.02} />
            <Puck r={0.052} h={0.03} y={0.15} color="#a9cfee" b={0.01} />
          </group>
        ))}
      </group>
      {/* 沖洗區：奶油色平台、蜜桃色拱牆、蓮蓬頭、泡泡桶、小凳、水桶 */}
      <RoundedBox args={[1.85, 0.12, 0.85]} radius={0.05} position={[-0.35, 0.06, -2.05]} castShadow receiveShadow material={tm(CREAM)} />
      <OnBackWall x={-0.35} y={0}>
        <Relief
          shape={(() => {
            const s = new THREE.Shape()
            s.moveTo(-0.55, 0)
            s.lineTo(0.55, 0)
            s.lineTo(0.55, 0.85)
            s.absarc(0, 0.85, 0.55, 0, Math.PI, false)
            s.lineTo(-0.55, 0)
            return s
          })()}
          color="#f6c2a2"
          depth={0.04}
        />
      </OnBackWall>
      <group position={[-0.65, 0.12, BACK + 0.12]}>
        <Puck r={0.03} h={1.0} color={CREAM} />
        <RoundedBox args={[0.3, 0.05, 0.06]} radius={0.02} position={[0.12, 1.0, 0.03]} material={tm(CREAM)} />
        <Puck r={0.07} h={0.04} x={0.25} y={0.92} z={0.04} color={CREAM} />
      </group>
      <group position={[-0.7, 0.12, -1.9]}>
        <Puck r={0.22} h={0.24} color={BATH_WOOD} b={0.05} />
        {[[-0.08, 0.28, 0], [0.07, 0.29, 0.04], [0, 0.33, -0.06], [0.1, 0.27, -0.08], [-0.1, 0.27, 0.08]].map(([x, y, z], i) => (
          <mesh key={i} position={[x, y, z]} material={tm('#ffffff')}>
            <sphereGeometry args={[0.08, 12, 10]} />
          </mesh>
        ))}
      </group>
      <group position={[-0.1, 0.12, -1.95]}>
        {[-1, 1].flatMap((sx) => [-1, 1].map((sz) => <Puck key={`${sx}${sz}`} r={0.03} h={0.2} x={sx * 0.1} z={sz * 0.08} color={BATH_WOOD} b={0.012} />))}
        <RoundedBox args={[0.32, 0.07, 0.26]} radius={0.03} position-y={0.22} castShadow material={tm(BATH_WOOD)} />
      </group>
      <group position={[0.3, 0.12, -2.15]}>
        <Puck r={0.13} h={0.2} color={BATH_WOOD} b={0.03} />
        <Puck r={0.11} h={0.02} y={0.19} color={WATER} b={0.01} />
      </group>
      {/* 圓角泡澡池：木框直條、奶油色池緣 */}
      <group position={[1.95, 0, -1.55]}>
        <RoundedBox args={[2.25, 0.4, 1.65]} radius={0.16} position-y={0.2} castShadow material={tm(BATH_WOOD)} />
        {Array.from({ length: 9 }, (_, i) => (
          <RoundedBox key={i} args={[0.025, 0.3, 0.02]} radius={0.01} position={[-0.95 + i * 0.24, 0.2, 0.83]} material={tm('#d9a462')} />
        ))}
        {/* 池緣：四邊的奶油色框（中間露出水面） */}
        {[[0, 0.78, 2.3, 0.16], [0, -0.78, 2.3, 0.16], [-1.07, 0, 0.16, 1.7], [1.07, 0, 0.16, 1.7]].map(([x, z, w, d], i) => (
          <RoundedBox key={i} args={[w, 0.09, d]} radius={0.04} position={[x, 0.43, z]} castShadow material={tm(CREAM)} />
        ))}
      </group>
    </ShopInterior>
  )
}

// =====================================================================
// 10. 星空天文台｜霧紫＋深藍＋少量金色
// =====================================================================
const NAVY = '#4d5694'
const MIST_PURPLE = '#b7a4dc'
const GOLD = '#f2c35c'
const OBS_LOOK: ShopLook = { wall: '#e6d3ee', tile: '#f6dfd6', grout: '#e6c2bd', edge: '#f2d8d0', mat: '#a98fd6', window: { glass: 'dusk', z: -0.9 } }

function stargaze() {
  const h = useUi.getState().hour
  if (h >= 6 && h < 18) return say('望遠鏡', '白天太亮了，什麼星星都看不到。晚上再來吧！')
  const { name, text } = CONSTELLATIONS[Math.floor(seedRand(`${todayKey()}-stars`) * CONSTELLATIONS.length)]
  useGame.getState().bump('stargaze')
  sfx('sparkle')
  say(`今晚的星座：${name}`, `你湊近望遠鏡……${text}小望說：「每天晚上看到的星座都不一樣喔。」`)
}

function ObservatoryDome() {
  const arch = useMemo(() => {
    const s = new THREE.Shape()
    s.moveTo(-0.9, 0)
    s.lineTo(0.9, 0)
    s.lineTo(0.9, 1.0)
    s.absarc(0, 1.0, 0.9, 0, Math.PI, false)
    s.lineTo(-0.9, 0)
    return s
  }, [])
  const ring = useMemo(() => {
    const s = new THREE.Shape()
    s.moveTo(-1.05, 0)
    s.lineTo(-1.05, 1.0)
    s.absarc(0, 1.0, 1.05, Math.PI, 0, true)
    s.lineTo(1.05, 0)
    s.lineTo(0.9, 0)
    s.lineTo(0.9, 1.0)
    s.absarc(0, 1.0, 0.9, 0, Math.PI, false)
    s.lineTo(-0.9, 0)
    s.closePath()
    return s
  }, [])
  return (
    <group position={[-1.55, 0.75, BACK + 0.02]}>
      {/* 牆後面露出來的紫色圓頂殼 */}
      <mesh position={[0, 1.0, -0.02]} castShadow material={tm('#a891d4')}>
        <sphereGeometry args={[1.12, 32, 16, Math.PI, Math.PI, 0, Math.PI / 2]} />
      </mesh>
      <mesh position-z={0.01} userData={{ noMerge: true }}>
        <shapeGeometry args={[arch, 32]} />
        <meshBasicMaterial toneMapped={false} color="#ffffff">
          <canvasTexture attach="map" args={[spaceCanvas()]} colorSpace={THREE.SRGBColorSpace} />
        </meshBasicMaterial>
      </mesh>
      <Relief shape={ring} color={GOLD} depth={0.08} bevel={0.03} />
    </group>
  )
}
let spaceCv: HTMLCanvasElement | null = null
function spaceCanvas() {
  if (spaceCv) return spaceCv
  const c = document.createElement('canvas')
  c.width = c.height = 256
  const g = c.getContext('2d')!
  const grd = g.createLinearGradient(0, 0, 0, 256)
  grd.addColorStop(0, '#262b62')
  grd.addColorStop(1, '#4a4f92')
  g.fillStyle = grd
  g.fillRect(0, 0, 256, 256)
  // 圖案座標：shape 的 uv 用形狀座標（-0.9~0.9、0~1.9），所以星星畫滿整張
  g.fillStyle = '#ffe6a6'
  let s = 3
  const rnd = () => ((s = (s * 9301 + 49297) % 233280) / 233280)
  for (let i = 0; i < 60; i++) {
    g.beginPath()
    g.arc(rnd() * 256, rnd() * 256, 0.8 + rnd() * 1.6, 0, Math.PI * 2)
    g.fill()
  }
  spaceCv = c
  return c
}

function Telescope({ x, z }: { x: number; z: number }) {
  return (
    <group position={[x, 0, z]}>
      <Puck r={0.45} h={0.12} color={NAVY} />
      <Puck r={0.46} h={0.04} y={0.12} color={GOLD} />
      <Puck r={0.3} h={0.1} y={0.16} color={NAVY} />
      <Puck r={0.12} h={0.55} y={0.26} color={NAVY} />
      <Puck r={0.18} h={0.12} y={0.78} color={MIST_PURPLE} />
      <mesh position={[0.16, 0.92, 0]} rotation-z={Math.PI / 2} material={tm(GOLD)}>
        <cylinderGeometry args={[0.1, 0.1, 0.1, 18]} />
      </mesh>
      {/* 望遠鏡筒：朝左後方的星空 */}
      <group position={[0, 0.95, 0]} rotation={[0.85, 0.25, 0]}>
        <mesh rotation-x={-Math.PI / 2} castShadow material={tm('#fbe9d8')}>
          <cylinderGeometry args={[0.17, 0.13, 1.1, 22]} />
        </mesh>
        {[-0.45, 0.05, 0.42].map((p, i) => (
          <mesh key={i} position-z={-p} rotation-x={Math.PI / 2} material={tm(MIST_PURPLE)}>
            <cylinderGeometry args={[0.18 - i * 0.012, 0.18 - i * 0.012, 0.1, 22]} />
          </mesh>
        ))}
        <mesh position-z={0.6} rotation-x={Math.PI / 2} material={tm(MIST_PURPLE)}>
          <cylinderGeometry args={[0.07, 0.09, 0.14, 16]} />
        </mesh>
      </group>
    </group>
  )
}

export function ObservatoryScene() {
  const inter = useMemo<Interactable[]>(
    () => [
      { id: 'ob-scope', label: '🔭 看望遠鏡', pos: { x: -1.5, z: -0.85 }, r: 1.1, action: stargaze },
      { id: 'ob-shelf', label: '看看星星小物', pos: { x: -2.55, z: 0.05 }, r: 1.0, action: open({ kind: 'shop', shopId: 'observatory' }) },
      msgInteract('ob-map', '看看星圖', 1.3, -1.25, '星圖', '桌上的星圖畫滿了貓咪形狀的星座。旁邊寫著：「天文台晚上六點開門，看星星要趁夜晚。」', 1.0),
    ],
    [],
  )
  const col = useMemo<Collider[]>(
    () => [
      { kind: 'circle', x: -1.5, z: -1.6, r: 0.5 },
      { kind: 'box', x: 1.25, z: -2.05, w: 2.45, d: 0.75 },
      { kind: 'box', x: -2.85, z: -0.3, w: 0.6, d: 0.55 },
      { kind: 'circle', x: -2.85, z: 0.4, r: 0.22 },
    ],
    [],
  )
  const star = useMemo(() => starShape(0.12), [])
  return (
    <ShopInterior
      scene="observatory"
      buildingId="observatory"
      look={OBS_LOOK}
      colliders={col}
      interactables={inter}
      live={
        <>
          <ObservatoryDome />
          <GlowBulb x={2.25} y={COUNTER_H + 0.36} z={-2.05} r={0.14} sy={0.85} />
          <WarmLight x={2.25} y={1.2} z={-1.9} i={1.6} d={3} />
          <mesh position={[-2.85, 0.68, 0.4]} material={glowMats.bulb} userData={{ noMerge: true }}>
            <extrudeGeometry args={[star, { depth: 0.06, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 2 }]} />
          </mesh>
          <WarmLight x={-2.8} y={0.9} z={0.5} i={0.8} d={2} />
        </>
      }
    >
      <OnBackWall x={1.25} y={1.75} s={0.8}>
        <PlanetEmblem />
      </OnBackWall>
      <Telescope x={-1.5} z={-1.6} />
      {/* 星圖記錄桌：深藍桌面、紫抽屜、金色把手、書、星圖畫架、桌燈 */}
      <group position={[1.25, 0, -2.05]}>
        <RoundedBox args={[2.4, 0.1, 0.7]} radius={0.04} position-y={COUNTER_H - 0.05} castShadow material={tm(NAVY)} />
        {[-1, 1].map((s) => (
          <group key={s} position={[s * 0.8, 0, 0]}>
            <RoundedBox args={[0.62, COUNTER_H - 0.12, 0.6]} radius={0.06} position-y={(COUNTER_H - 0.12) / 2} castShadow material={tm(MIST_PURPLE)} />
            <mesh position={[0, COUNTER_H - 0.3, 0.31]} material={tm(GOLD)}>
              <sphereGeometry args={[0.035, 10, 8]} />
            </mesh>
          </group>
        ))}
      </group>
      <RoundedBox args={[0.42, 0.1, 0.3]} radius={0.03} position={[0.3, COUNTER_H + 0.05, -2.05]} castShadow material={tm(MIST_PURPLE)} />
      <group position={[1.25, COUNTER_H, -2.12]} rotation-x={-0.22}>
        <RoundedBox args={[0.82, 0.58, 0.06]} radius={0.04} position-y={0.33} castShadow material={tm(GOLD)} />
        <RoundedBox args={[0.72, 0.48, 0.04]} radius={0.03} position={[0, 0.33, 0.025]} material={tm('#363d78')} />
        {[[-0.25, 0.42], [-0.08, 0.3], [0.08, 0.36], [0.22, 0.22], [0.26, 0.46]].map(([x, y], i) => (
          <mesh key={i} position={[x, y, 0.05]} material={tm('#fbe9c8')}>
            <sphereGeometry args={[0.022, 8, 6]} />
          </mesh>
        ))}
      </group>
      <Puck r={0.08} h={0.04} x={2.25} y={COUNTER_H} z={-2.05} color={GOLD} />
      <Puck r={0.018} h={0.3} x={2.25} y={COUNTER_H + 0.03} z={-2.05} color={GOLD} />
      {/* 窗邊：小凳＋星星燈小桌 */}
      <RoundedBox args={[0.55, 0.26, 0.5]} radius={0.1} position={[-2.85, 0.25, -0.3]} castShadow material={tm(MIST_PURPLE)} />
      {[-1, 1].flatMap((sx) => [-1, 1].map((sz) => <Puck key={`${sx}${sz}`} r={0.035} h={0.12} x={-2.85 + sx * 0.2} z={-0.3 + sz * 0.17} color={NAVY} b={0.012} />))}
      <Puck r={0.2} h={0.55} x={-2.85} z={0.4} color={MIST_PURPLE} />
      <Puck r={0.21} h={0.04} x={-2.85} y={0.55} z={0.4} color="#9a86c8" />
      <Puck r={0.03} h={0.04} x={-2.85} y={0.58} z={0.4} color={GOLD} />
    </ShopInterior>
  )
}

