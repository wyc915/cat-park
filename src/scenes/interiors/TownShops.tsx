import { useMemo, useRef, type ReactNode } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { RoundedBox } from '@react-three/drei'
import { CatModel } from '../../cat/CatModel'
import { BUG_COLOR, BUG_SIZE, COLLECTIBLE_BUGS, FISH_COLOR, RIVER_FISH_IDS, SEA_FISH_IDS, fishSize } from '../../data/nature'
import { ITEMS } from '../../data/items'
import { useUi } from '../../store/ui'
import { MAX_ENERGY, useGame } from '../../store/game'
import { sfx } from '../../systems/audio'
import { tm } from '../common/Props'
import type { Collider, Interactable } from '../common/types'
import { FurnitureModel } from '../home/FurnitureModel'
import { BACK, LEFT, LOGO_SCALE, OnBackWall, Puck, ShopInterior, WallLogo, WarmLight, archPath, glassMat, type ShopLook } from './Diorama'
import { COUNTER_H, ClayBench, ClayCounter, ClayMug, ClayPlant, ClayStool, Register, TableSets } from './ClayKit'
import { Blob, Relief } from './ShopProps'
import { takeSeat } from './seating'

/**
 * 小鎮其他店家的模型屋室內（和打工店家同一套房間）。
 * 房間：x -3.2 ~ 3.2、z -2.5（後牆）~ 2.5（入口）；店員站在工作台側邊的地面，位置寫在 data/npcs.ts。
 */

const open = (m: Parameters<ReturnType<typeof useUi.getState>['setModal']>[0]) => () => useUi.getState().setModal(m)
const say = (title: string, text: string) => useUi.getState().setModal({ kind: 'message', title, text })
const CREAM = '#fbecd8'
const MILK = '#fffaf0'
const WOOD = '#d9a56c'
const DARK_WOOD = '#a8744c'

type V3 = [number, number, number]
/** 圓角積木 */
function B({ s, p, c, r = 0.04, rot }: { s: V3; p: V3; c: string; r?: number; rot?: V3 }) {
  return <RoundedBox args={s} radius={Math.min(r, Math.min(...s) / 2.1)} position={p} rotation={rot} castShadow receiveShadow material={tm(c)} />
}
function Ball({ p, r, c, s = [1, 1, 1] }: { p: V3; r: number; c: string; s?: V3 }) {
  return (
    <mesh position={p} scale={s} castShadow material={tm(c)}>
      <sphereGeometry args={[r, 16, 12]} />
    </mesh>
  )
}
/** 圓棍：預設直立，axis 可改成沿 x 或 z */
function Rod({ p, r = 0.03, h, c, axis = 'y' }: { p: V3; r?: number; h: number; c: string; axis?: 'x' | 'y' | 'z' }) {
  return (
    <mesh position={p} rotation={axis === 'x' ? [0, 0, Math.PI / 2] : axis === 'z' ? [Math.PI / 2, 0, 0] : [0, 0, 0]} castShadow material={tm(c)}>
      <cylinderGeometry args={[r, r, h, 14]} />
    </mesh>
  )
}
/** 用點畫出來的平面形狀 */
function useShape(make: (s: THREE.Shape) => void) {
  return useMemo(() => {
    const s = new THREE.Shape()
    make(s)
    return s
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
}

/** 拱形鏡子：厚圓框＋淡藍鏡面＋兩道反光；底在 y=0，正面朝 +z */
function ArchMirror({ w = 0.8, h = 1.2, frame }: { w?: number; h?: number; frame: string }) {
  const { ring, face } = useMemo(() => {
    const o = archPath(new THREE.Shape(), w + 0.2, h + 0.1)
    return { ring: o, face: new THREE.ShapeGeometry(archPath(new THREE.Shape(), w, h), 24) }
  }, [w, h])
  return (
    <group>
      <Relief shape={ring} color={frame} depth={0.06} bevel={0.035} />
      <mesh geometry={face} position={[0, 0.05, 0.1]} material={glassMat('#cfe7ee')} />
      {[0, 0.12].map((x, i) => (
        <mesh key={x} position={[-w * 0.16 + x, h * 0.6, 0.105]} rotation-z={-0.5} material={glassMat('#eef9fb')}>
          <planeGeometry args={[i ? 0.03 : 0.06, h * 0.36]} />
        </mesh>
      ))}
    </group>
  )
}

// =====================================================================
// 妮妮服飾店｜莓果粉＋奶油
// =====================================================================
const BERRY = '#e88aa8'
const ROSE = '#f7c2cf'
const BOUTIQUE_LOOK: ShopLook = { wall: '#fbdcd6', mat: BERRY, dome: { x: 1.15, glass: '#f9cfdb', frame: CREAM } }
const MANNEQUIN = { breed: 'mix' as const, pattern: 'solid' as const, color1: '#efe6d8', color2: '#efe6d8', eye: '#9aa0a8' }

/** 吊在桿子上的小衣服 */
function HangingDress({ x, color, trim, long }: { x: number; color: string; trim: string; long?: boolean }) {
  const h = long ? 0.56 : 0.42
  const shape = useMemo(() => {
    const s = new THREE.Shape()
    s.moveTo(-0.07, 0)
    s.quadraticCurveTo(0, -0.07, 0.07, 0)
    s.lineTo(0.2, -0.08)
    s.lineTo(0.15, -0.19)
    s.lineTo(0.09, -0.16)
    s.lineTo(long ? 0.21 : 0.12, -h)
    s.lineTo(long ? -0.21 : -0.12, -h)
    s.lineTo(-0.09, -0.16)
    s.lineTo(-0.15, -0.19)
    s.lineTo(-0.2, -0.08)
    s.closePath()
    return s
  }, [h, long])
  return (
    <group position={[x, 1.04, 0]} rotation-y={0.75}>
      <Relief shape={shape} color={color} depth={0.06} bevel={0.025} z={-0.03} />
      <B s={[long ? 0.42 : 0.26, 0.05, 0.12]} p={[0, -h + 0.03, 0]} c={trim} r={0.02} />
      <Rod p={[0, 0.06, 0]} r={0.012} h={0.12} c={DARK_WOOD} />
    </group>
  )
}

function DressEmblem() {
  const dress = useShape((s) => {
    s.moveTo(-0.17, 0.36)
    s.quadraticCurveTo(0, 0.2, 0.17, 0.36)
    s.lineTo(0.13, 0.04)
    s.lineTo(0.42, -0.4)
    s.quadraticCurveTo(0, -0.52, -0.42, -0.4)
    s.lineTo(-0.13, 0.04)
    s.closePath()
  })
  return (
    <group>
      <Relief shape={dress} color={BERRY} depth={0.1} />
      <B s={[0.36, 0.09, 0.2]} p={[0, 0.03, 0.06]} c={MILK} />
      <Blob x={-0.09} y={0.03} r={0.09} color="#f6d86e" z={0.18} />
      <Blob x={0.09} y={0.03} r={0.09} color="#f6d86e" z={0.18} />
      <Blob x={0} y={0.03} r={0.05} color="#f2b84b" z={0.22} />
      {[-0.22, -0.06, 0.1, 0.25].map((x, i) => (
        <Blob key={x} x={x} y={-0.24 - (i % 2) * 0.1} r={0.045} color={MILK} z={0.15} />
      ))}
    </group>
  )
}

export function BoutiqueScene() {
  const shop = open({ kind: 'shop', shopId: 'boutique' })
  const inter = useMemo<Interactable[]>(
    () => [
      { id: 'bq-mirror', label: '照鏡子換裝', pos: { x: -2.6, z: 0.12 }, r: 1.1, action: open({ kind: 'bag' }) },
      { id: 'bq-rack', label: '看看掛著的衣服', pos: { x: -1.35, z: -1.4 }, r: 1.0, action: shop },
      { id: 'bq-hat', label: '看看展示的穿搭', pos: { x: 2.3, z: -0.2 }, r: 1.0, action: shop },
    ],
    [shop],
  )
  const col = useMemo<Collider[]>(
    () => [
      { kind: 'box', x: -2.6, z: -2.05, w: 1.1, d: 0.85 },
      { kind: 'box', x: -1.35, z: -2.1, w: 1.3, d: 0.5 },
      { kind: 'box', x: 1.1, z: -1.75, w: 1.8, d: 0.8 },
      { kind: 'circle', x: 2.62, z: -1.7, r: 0.48 },
      { kind: 'circle', x: 2.62, z: -0.65, r: 0.45 },
      { kind: 'box', x: -3.05, z: 0.12, w: 0.3, d: 0.95 },
    ],
    [],
  )
  return (
    <ShopInterior
      scene="boutique"
      buildingId="boutique"
      look={BOUTIQUE_LOOK}
      colliders={col}
      interactables={inter}
      live={[
        { x: 2.62, z: -1.7, y: 0.42, wear: { hat: 'hatStraw', neck: 'neckBandana' } },
        { x: 2.62, z: -0.65, y: 0.22, wear: { hat: 'hatCrown', face: 'faceSunglasses' } },
      ].map((m) => (
        <group key={m.z} position={[m.x, m.y, m.z]} rotation-y={0.1} scale={0.85}>
          <CatModel look={MANNEQUIN} wear={m.wear} />
        </group>
      ))}
    >
      <WallLogo x={-1.3} y={1.68} s={0.72}>
        <DressEmblem />
      </WallLogo>
      {/* 試衣間：圓角框＋半開的波浪布簾 */}
      <B s={[1.02, 0.08, 0.8]} p={[-2.6, 0.04, -2.05]} c={ROSE} />
      {[-3.06, -2.12].map((x) => (
        <Rod key={x} p={[x, 0.85, -1.68]} r={0.045} h={1.7} c={CREAM} />
      ))}
      <Rod p={[-2.59, 1.68, -1.68]} r={0.04} h={1.08} c={CREAM} axis="x" />
      {[0, 1, 2, 3, 4].map((i) => (
        <Rod key={i} p={[-2.97 + i * 0.12, 0.88, -1.68 + (i % 2) * 0.03]} r={0.085} h={1.46} c={i % 2 ? '#f0a3b8' : BERRY} />
      ))}
      <Puck r={0.2} h={0.26} x={-2.38} y={0.08} z={-2.05} color={CREAM} b={0.06} />
      {/* 掛衣桿 */}
      {[-1.95, -0.75].map((x) => (
        <group key={x}>
          <Rod p={[x, 0.58, -2.1]} r={0.035} h={1.16} c={WOOD} />
          <B s={[0.1, 0.08, 0.5]} p={[x, 0.04, -2.1]} c={WOOD} />
        </group>
      ))}
      <Rod p={[-1.35, 1.16, -2.1]} r={0.035} h={1.3} c={WOOD} axis="x" />
      <group position={[-1.35, 0, -2.1]}>
        <HangingDress x={-0.42} color="#a9d3ee" trim={MILK} />
        <HangingDress x={-0.14} color="#f6d86e" trim={MILK} long />
        <HangingDress x={0.14} color="#c7b0e8" trim={MILK} />
        <HangingDress x={0.42} color="#a6d88e" trim={MILK} long />
      </group>
      {/* 結帳櫃台：摺好的衣服、緞帶捲、收銀機 */}
      <ClayCounter x={1.1} z={-1.75} w={1.7} d={0.7} body={BERRY} />
      {['#a9d3ee', MILK, '#f6d86e'].map((c, i) => (
        <B key={c} s={[0.42 - i * 0.02, 0.085, 0.34]} p={[0.62, COUNTER_H + 0.07 + i * 0.085, -1.72]} c={c} r={0.035} />
      ))}
      <Register x={1.55} y={COUNTER_H + 0.02} z={-1.78} />
      {['#c7b0e8', '#a6d88e'].map((c, i) => (
        <group key={c} position={[1.02 + i * 0.2, COUNTER_H + 0.02, -1.6]}>
          <Puck r={0.08} h={0.09} color={c} b={0.02} />
          <Puck r={0.035} h={0.11} color={CREAM} b={0.01} />
        </group>
      ))}
      {/* 帽子牆：層板上三頂帽子 */}
      <B s={[1.7, 0.08, 0.32]} p={[1.15, 1.22, -2.36]} c={WOOD} />
      <group position={[0.6, 1.26, -2.34]}>
        <Puck r={0.22} h={0.035} color="#f2cf86" b={0.015} />
        <Puck r={0.13} h={0.15} y={0.02} color="#f2cf86" b={0.05} />
        <Puck r={0.137} h={0.045} y={0.035} color={BERRY} b={0.01} />
      </group>
      <group position={[1.15, 1.26, -2.34]}>
        <Ball p={[0, 0.07, 0]} r={0.18} s={[1, 0.55, 1]} c="#e8705e" />
        <Ball p={[0, 0.18, 0]} r={0.03} c="#e8705e" />
      </group>
      <group position={[1.7, 1.26, -2.34]}>
        <Puck r={0.15} h={0.07} color={MILK} b={0.03} />
        <Ball p={[0, 0.1, 0]} r={0.14} c="#8fc4f0" />
        <Ball p={[0, 0.26, 0]} r={0.055} c={MILK} />
      </group>
      {/* 圓形展示台 */}
      <Puck r={0.48} h={0.42} x={2.62} z={-1.7} color={ROSE} b={0.06} />
      <Puck r={0.45} h={0.22} x={2.62} z={-0.65} color={MILK} b={0.05} />
      <Puck r={0.36} h={0.23} x={2.62} z={-0.65} color={BERRY} b={0.02} />
      {/* 大拱形穿衣鏡（靠左牆） */}
      <group position={[LEFT + 0.1, 0.05, 0.12]} rotation-y={Math.PI / 2}>
        <ArchMirror w={0.78} h={1.5} frame={WOOD} />
        <B s={[1.0, 0.12, 0.3]} p={[0, 0.02, 0.05]} c={WOOD} />
      </group>
    </ShopInterior>
  )
}

// =====================================================================
// 貓貓超市｜南瓜橘＋菜葉綠
// =====================================================================
const PUMPKIN = '#f2a35a'
const LEAFY = '#9fcf86'
const MARKET_LOOK: ShopLook = { wall: '#fde3bd', mat: PUMPKIN, dome: { x: 1.75, glass: '#bfe0a8', frame: CREAM } }

type Produce = 'tomato' | 'carrot' | 'cabbage' | 'corn' | 'orange' | 'eggplant'
function ProduceItem({ kind }: { kind: Produce }) {
  switch (kind) {
    case 'tomato':
      return <><Ball p={[0, 0.08, 0]} r={0.1} s={[1, 0.85, 1]} c="#ee6a54" /><Ball p={[0, 0.17, 0]} r={0.035} s={[1.3, 0.4, 1.3]} c="#6fae5a" /></>
    case 'orange':
      return <><Ball p={[0, 0.09, 0]} r={0.1} c="#f7a83e" /><Ball p={[0.02, 0.19, 0]} r={0.03} s={[1.5, 0.4, 0.8]} c="#6fae5a" /></>
    case 'cabbage':
      return <><Ball p={[0, 0.09, 0]} r={0.13} s={[1, 0.85, 1]} c="#a9d97e" /><Ball p={[0.03, 0.12, 0.03]} r={0.1} c="#cbeaa0" /></>
    case 'eggplant':
      return <><Ball p={[0, 0.07, 0]} r={0.08} s={[1, 0.95, 1.6]} c="#8a63b8" /><Ball p={[0, 0.09, -0.12]} r={0.05} c="#6fae5a" /></>
    case 'corn':
      return <><Ball p={[0, 0.07, 0]} r={0.075} s={[1, 1, 1.8]} c="#f8d355" /><Ball p={[0, 0.05, -0.1]} r={0.08} s={[1.1, 0.8, 1]} c="#8fc46c" /></>
    case 'carrot':
      return (
        <>
          <mesh position={[0, 0.07, 0.02]} rotation-x={Math.PI / 2} castShadow material={tm('#f58b45')}><coneGeometry args={[0.07, 0.3, 14]} /></mesh>
          <Ball p={[0, 0.08, -0.16]} r={0.055} s={[1, 1, 1.4]} c="#6fae5a" />
        </>
      )
  }
}
/** 斜面木箱：開口朝 +z 往前傾 */
function Crate({ p, kind }: { p: V3; kind: Produce }) {
  return (
    <group position={p} rotation-x={0.32}>
      <B s={[0.62, 0.06, 0.56]} p={[0, 0, 0]} c={DARK_WOOD} r={0.02} />
      {[-0.29, 0.29].map((x) => <B key={x} s={[0.05, 0.16, 0.56]} p={[x, 0.06, 0]} c={WOOD} r={0.02} />)}
      {[-0.26, 0.26].map((z) => <B key={z} s={[0.62, 0.16, 0.05]} p={[0, 0.06, z]} c={WOOD} r={0.02} />)}
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <group key={i} position={[-0.17 + (i % 3) * 0.17, 0.03 + (i % 2) * 0.02, i < 3 ? -0.11 : 0.11]} rotation-y={(i * 1.3) % 0.8 - 0.4}>
          <ProduceItem kind={kind} />
        </group>
      ))}
    </group>
  )
}
function AppleEmblem() {
  const leaf = useShape((s) => {
    s.moveTo(0, 0)
    s.quadraticCurveTo(0.06, 0.24, 0.32, 0.2)
    s.quadraticCurveTo(0.26, -0.03, 0, 0)
  })
  return (
    <group>
      <Blob x={-0.15} y={-0.06} r={0.31} color="#ee6a54" flat={0.45} />
      <Blob x={0.15} y={-0.06} r={0.31} color="#ee6a54" flat={0.45} />
      <Blob x={-0.24} y={0.08} r={0.07} color="#ffd9cc" z={0.17} />
      <B s={[0.07, 0.24, 0.07]} p={[0, 0.3, 0.08]} c={DARK_WOOD} rot={[0, 0, -0.2]} />
      <group position={[0.05, 0.3, 0.05]}><Relief shape={leaf} color="#7fbf68" depth={0.06} bevel={0.02} /></group>
    </group>
  )
}
/** 超市推車：圓角籃子、握把、四個小輪子 */
function Cart({ x, z, rot }: { x: number; z: number; rot: number }) {
  return (
    <group position={[x, 0, z]} rotation-y={rot}>
      {[-0.18, 0.18].flatMap((a) => [-0.24, 0.24].map((b) => <Ball key={`${a}${b}`} p={[a, 0.07, b]} r={0.07} s={[0.55, 1, 1]} c="#8a7a6c" />))}
      <B s={[0.42, 0.06, 0.6]} p={[0, 0.16, 0]} c={PUMPKIN} />
      <B s={[0.48, 0.06, 0.68]} p={[0, 0.34, 0]} c={CREAM} />
      {[-0.22, 0.22].map((a) => <B key={a} s={[0.05, 0.28, 0.68]} p={[a, 0.47, 0]} c={CREAM} />)}
      {[-0.32, 0.32].map((b) => <B key={b} s={[0.48, 0.28, 0.05]} p={[0, 0.47, b]} c={CREAM} />)}
      <Rod p={[0, 0.72, 0.42]} r={0.035} h={0.5} c={PUMPKIN} axis="x" />
      {[-0.2, 0.2].map((a) => <B key={a} s={[0.04, 0.24, 0.05]} p={[a, 0.63, 0.38]} c={CREAM} rot={[0.35, 0, 0]} />)}
      <group position={[-0.06, 0.42, -0.1]}><ProduceItem kind="cabbage" /></group>
      <group position={[0.08, 0.42, 0.14]}><ProduceItem kind="tomato" /></group>
    </group>
  )
}

export function SupermarketScene() {
  const shop = open({ kind: 'shop', shopId: 'supermarket' })
  const inter = useMemo<Interactable[]>(
    () => [
      { id: 'sm-a', label: '逛食材區', pos: { x: -2.1, z: -0.9 }, r: 1.1, action: shop },
      { id: 'sm-b', label: '逛生鮮冷藏', pos: { x: -0.55, z: -1.4 }, r: 1.0, action: shop },
    ],
    [shop],
  )
  const col = useMemo<Collider[]>(
    () => [
      { kind: 'box', x: -2.75, z: -1.2, w: 0.85, d: 2.3 },
      { kind: 'box', x: -0.55, z: -2.05, w: 2.3, d: 0.8 },
      { kind: 'box', x: 1.65, z: -1.6, w: 1.6, d: 0.8 },
      { kind: 'circle', x: -2.6, z: 0.75, r: 0.36 },
    ],
    [],
  )
  const goods = ['#f7f3ea', '#a9d3ee', '#f4a0b4', '#f7f3ea', '#f6dc6e', '#a9d3ee', '#f7f3ea']
  return (
    <ShopInterior scene="supermarket" buildingId="supermarket" look={MARKET_LOOK} colliders={col} interactables={inter}>
      <WallLogo x={1.7} y={1.3} s={0.85}>
        <AppleEmblem />
      </WallLogo>
      {/* 靠左牆的兩層斜面蔬果攤 */}
      <group position={[-2.75, 0, -1.2]} rotation-y={Math.PI / 2}>
        <B s={[2.2, 0.26, 0.8]} p={[0, 0.13, 0]} c={LEAFY} r={0.08} />
        <B s={[2.2, 0.5, 0.34]} p={[0, 0.25, -0.22]} c={LEAFY} r={0.08} />
        {(['tomato', 'cabbage', 'carrot'] as Produce[]).map((k, i) => <Crate key={k} p={[-0.7 + i * 0.7, 0.38, 0.16]} kind={k} />)}
        {(['orange', 'corn', 'eggplant'] as Produce[]).map((k, i) => <Crate key={k} p={[-0.7 + i * 0.7, 0.7, -0.24]} kind={k} />)}
      </group>
      {/* 開放式冷藏展示櫃 */}
      <group position={[-0.55, 0, -2.05]}>
        <B s={[2.2, 0.36, 0.76]} p={[0, 0.18, 0]} c="#a9d3ee" r={0.08} />
        <B s={[2.2, 1.6, 0.16]} p={[0, 0.8, -0.3]} c={MILK} r={0.06} />
        {[-1.06, 1.06].map((x) => <B key={x} s={[0.1, 1.2, 0.66]} p={[x, 0.6, -0.04]} c="#a9d3ee" />)}
        <B s={[2.26, 0.16, 0.34]} p={[0, 1.62, -0.24]} c="#8fc4e6" r={0.07} />
        {[0.8, 1.14].map((y) => <B key={y} s={[2.06, 0.05, 0.42]} p={[0, y, -0.08]} c={MILK} r={0.02} />)}
        {/* 上層牛奶、中層布丁起司、下層冰鎮鮮魚 */}
        {goods.map((c, i) => (
          <group key={i} position={[-0.84 + i * 0.28, 1.16, -0.04]}>
            <Puck r={0.07} h={0.17} color={c} b={0.03} />
            <Puck r={0.045} h={0.05} y={0.17} color={i % 2 ? PUMPKIN : '#8fc4e6'} b={0.015} />
          </group>
        ))}
        {[0, 1, 2, 3, 4, 5].map((i) => i % 2
          ? <B key={i} s={[0.24, 0.13, 0.2]} p={[-0.8 + i * 0.32, 0.89, -0.02]} c="#f8d355" />
          : <group key={i} position={[-0.8 + i * 0.32, 0.82, -0.02]}><Puck r={0.09} h={0.1} color="#fbe6a8" b={0.03} /><Puck r={0.08} h={0.03} y={0.095} color="#b87448" b={0.01} /></group>)}
        <B s={[2.0, 0.08, 0.5]} p={[0, 0.39, 0.06]} c="#e6f5fb" />
        {['#f2907c', '#8fb4d8', '#f2907c', '#9ac2b4'].map((c, i) => (
          <group key={i} position={[-0.72 + i * 0.48, 0.48, 0.08]} rotation-y={0.25}>
            <Ball p={[0, 0, 0]} r={0.09} s={[1.9, 0.6, 1]} c={c} />
            <Ball p={[-0.19, 0.01, 0]} r={0.07} s={[0.5, 0.5, 1.2]} c={c} />
            <Ball p={[0.11, 0.035, 0.045]} r={0.017} c="#4a3a34" />
          </group>
        ))}
      </group>
      {/* 收銀台：輸送帶、收銀機、購物袋 */}
      <ClayCounter x={1.65} z={-1.6} w={1.5} d={0.7} body={PUMPKIN} />
      <B s={[0.75, 0.03, 0.42]} p={[1.38, COUNTER_H + 0.04, -1.58]} c="#8a7a6c" r={0.012} />
      <group position={[1.2, COUNTER_H + 0.05, -1.58]}><ProduceItem kind="orange" /></group>
      <group position={[1.5, COUNTER_H + 0.05, -1.56]}><ProduceItem kind="eggplant" /></group>
      <Register x={2.05} y={COUNTER_H + 0.02} z={-1.65} />
      <Cart x={-2.6} z={0.75} rot={0.5} />
    </ShopInterior>
  )
}

// =====================================================================
// 木木家具店｜原木＋橄欖綠
// =====================================================================
const OLIVE = '#9db878'
const FURNITURE_LOOK: ShopLook = { wall: '#f4dcbb', mat: OLIVE, dome: { x: 1.35, glass: '#a9d3f2', frame: CREAM } }

function ArmchairEmblem() {
  return (
    <group>
      <B s={[0.6, 0.55, 0.16]} p={[0, 0.14, 0.02]} c="#8fb06c" r={0.08} />
      <B s={[0.5, 0.2, 0.24]} p={[0, -0.12, 0.12]} c="#b9d398" r={0.07} />
      {[-0.34, 0.34].map((x) => <B key={x} s={[0.18, 0.42, 0.26]} p={[x, -0.12, 0.1]} c="#8fb06c" r={0.08} />)}
      {[-0.27, 0.27].map((x) => <B key={x} s={[0.08, 0.16, 0.08]} p={[x, -0.4, 0.08]} c={DARK_WOOD} />)}
    </group>
  )
}
/** 工具牆：木板上掛著鎚子、鋸子、角尺 */
function ToolWall() {
  const saw = useShape((s) => {
    s.moveTo(0, 0.06)
    s.lineTo(0.46, 0.03)
    for (let i = 0; i < 8; i++) {
      s.lineTo(0.46 - i * 0.0575 - 0.028, -0.09)
      s.lineTo(0.46 - (i + 1) * 0.0575, -0.05)
    }
    s.closePath()
  })
  return (
    <group>
      <B s={[1.7, 0.72, 0.07]} p={[0, 0, 0]} c="#e8c08a" />
      <B s={[1.78, 0.07, 0.12]} p={[0, 0.37, 0.02]} c={DARK_WOOD} />
      <group position={[-0.55, 0, 0.08]} rotation-z={0.15}>
        <Rod p={[0, -0.05, 0]} r={0.03} h={0.42} c={DARK_WOOD} />
        <B s={[0.24, 0.11, 0.1]} p={[0, 0.16, 0]} c="#9aa8b4" />
      </group>
      <group position={[-0.22, 0.04, 0.05]} rotation-z={-0.12}>
        <Relief shape={saw} color="#c3cdd4" depth={0.02} bevel={0.008} />
        <B s={[0.16, 0.19, 0.07]} p={[-0.05, 0, 0.02]} c="#e8846b" r={0.03} />
      </group>
      <B s={[0.06, 0.44, 0.04]} p={[0.5, 0, 0.06]} c="#f6d86e" r={0.015} />
      <B s={[0.26, 0.06, 0.04]} p={[0.6, -0.19, 0.06]} c="#f6d86e" r={0.015} />
    </group>
  )
}

export function FurnitureStoreScene() {
  const look = open({ kind: 'catalog', store: true })
  const inter = useMemo<Interactable[]>(
    () => [
      { id: 'fs-show1', label: '看看展示的家具', pos: { x: -1.5, z: -0.9 }, r: 1.1, action: look },
      { id: 'fs-show2', label: '看看展示的沙發', pos: { x: -2.1, z: 1.0 }, r: 0.9, area: [], action: look },
    ],
    [look],
  )
  const col = useMemo<Collider[]>(
    () => [
      { kind: 'box', x: -2.3, z: -1.68, w: 1.5, d: 1.5 },
      { kind: 'circle', x: -1.18, z: -2.1, r: 0.26 },
      { kind: 'box', x: -2.72, z: 0.1, w: 0.8, d: 1.45 },
      { kind: 'box', x: -0.2, z: -2.2, w: 0.8, d: 0.4 },
      { kind: 'box', x: 1.35, z: -1.7, w: 2.0, d: 0.8 },
    ],
    [],
  )
  return (
    <ShopInterior scene="furniture" buildingId="furniture" look={FURNITURE_LOOK} colliders={col} interactables={inter}>
      <WallLogo x={-1.1} y={1.6} s={0.75}>
        <ArmchairEmblem />
      </WallLogo>
      {/* 樣品間：地毯上的床、立燈、小沙發 */}
      <Puck r={1.0} h={0.04} x={-1.75} z={-0.75} color="#c9dba8" b={0.015} />
      <Puck r={0.78} h={0.05} x={-1.75} z={-0.75} color="#e6eed0" b={0.015} />
      <group position={[-2.3, 0, -1.68]} scale={0.76}><FurnitureModel type="bed" /></group>
      <group position={[-1.18, 0, -2.1]} scale={0.85}><FurnitureModel type="lamp" /></group>
      <group position={[-2.72, 0, 0.1]} rotation-y={Math.PI / 2} scale={0.76}><FurnitureModel type="sofa" /></group>
      {/* 靠牆的木料 */}
      {[['#e8c08a', 1.35], ['#d9a56c', 1.6], ['#c48d58', 1.2]].map(([c, h], i) => (
        <B key={i} s={[0.17, h as number, 0.07]} p={[-0.42 + i * 0.22, (h as number) / 2, -2.27]} c={c as string} r={0.02} rot={[-0.1, 0, 0.03 - i * 0.03]} />
      ))}
      {/* 木工工作台 */}
      <group position={[1.35, 0, -1.7]}>
        {[-0.82, 0.82].flatMap((x) => [-0.24, 0.24].map((z) => <B key={`${x}${z}`} s={[0.15, 0.64, 0.15]} p={[x, 0.32, z]} c={DARK_WOOD} />))}
        <B s={[1.7, 0.08, 0.5]} p={[0, 0.2, 0]} c={DARK_WOOD} />
        <B s={[1.96, 0.14, 0.76]} p={[0, COUNTER_H - 0.05, 0]} c="#e8c08a" r={0.05} />
        {/* 下層的木箱、油漆罐 */}
        <B s={[0.42, 0.28, 0.36]} p={[-0.45, 0.38, 0]} c={OLIVE} />
        {['#f2a88e', '#a9d3ee', '#f6d86e'].map((c, i) => <Puck key={c} r={0.1} h={0.2} x={0.05 + i * 0.24} y={0.24} z={0.05} color={c} b={0.03} />)}
        {/* 正在做的小椅子、木板、鉋刀、木屑 */}
        <group position={[-0.5, COUNTER_H + 0.02, 0.02]}>
          {[-0.12, 0.12].flatMap((x) => [-0.1, 0.1].map((z) => <Rod key={`${x}${z}`} p={[x, 0.09, z]} r={0.022} h={0.18} c={WOOD} />))}
          <B s={[0.32, 0.05, 0.28]} p={[0, 0.2, 0]} c={MILK} />
          <B s={[0.32, 0.26, 0.05]} p={[0, 0.34, -0.12]} c={WOOD} />
        </group>
        <B s={[0.85, 0.05, 0.2]} p={[0.35, COUNTER_H + 0.05, 0.1]} c="#f3d6a6" r={0.02} rot={[0, 0.12, 0]} />
        <B s={[0.24, 0.1, 0.12]} p={[0.42, COUNTER_H + 0.12, 0.1]} c="#e8846b" rot={[0, 0.12, 0]} />
        <Ball p={[0.36, COUNTER_H + 0.19, 0.1]} r={0.045} c={DARK_WOOD} />
        {[0, 1, 2, 3].map((i) => (
          <mesh key={i} position={[0.02 + i * 0.11, COUNTER_H + 0.05, 0.28 - (i % 2) * 0.06]} rotation={[0.6, i, 0]} material={tm('#fbe3bb')}>
            <torusGeometry args={[0.035, 0.012, 6, 12]} />
          </mesh>
        ))}
      </group>
      <OnBackWall x={1.35} y={1.42}>
        <ToolWall />
      </OnBackWall>
    </ShopInterior>
  )
}

// =====================================================================
// 剪剪沙龍｜薄荷湖水綠＋蜜桃
// =====================================================================
const TEAL = '#8fd0c0'
const DEEP_TEAL = '#5fae9e'
const SALON_LOOK: ShopLook = { wall: '#e2efe0', mat: TEAL, dome: { x: -0.95, glass: '#a9d3f2', frame: CREAM } }

function ScissorsEmblem() {
  const blade = useShape((s) => {
    s.moveTo(-0.055, 0)
    s.lineTo(-0.04, 0.42)
    s.quadraticCurveTo(0.02, 0.54, 0.05, 0.42)
    s.lineTo(0.055, 0)
    s.closePath()
  })
  return (
    <group position-y={-0.05}>
      {[-1, 1].map((k) => (
        <group key={k} rotation-z={k * 0.36} position-z={k * 0.03 + 0.03}>
          <Relief shape={blade} color={MILK} depth={0.04} bevel={0.02} />
          <B s={[0.09, 0.24, 0.07]} p={[0, -0.1, 0.02]} c="#f2a88e" />
          <mesh position={[0, -0.32, 0.03]} castShadow material={tm('#f2a88e')}>
            <torusGeometry args={[0.13, 0.045, 10, 24]} />
          </mesh>
        </group>
      ))}
      <Blob x={0} y={0} r={0.05} color="#f6d86e" z={0.13} />
    </group>
  )
}
/** 美容椅：升降底座＋厚軟墊；rot 0 時椅背在 -z */
function SalonChair({ x, z, rot = 0, color }: { x: number; z: number; rot?: number; color: string }) {
  return (
    <group position={[x, 0, z]} rotation-y={rot}>
      <Puck r={0.26} h={0.07} color={CREAM} b={0.03} />
      <Puck r={0.07} h={0.28} color="#c3cdd4" b={0.02} />
      <B s={[0.56, 0.15, 0.52]} p={[0, 0.36, 0]} c={color} r={0.07} />
      <B s={[0.54, 0.46, 0.13]} p={[0, 0.62, -0.24]} c={color} r={0.06} rot={[-0.1, 0, 0]} />
      {[-0.29, 0.29].map((k) => <B key={k} s={[0.1, 0.09, 0.4]} p={[k, 0.52, 0]} c={MILK} />)}
    </group>
  )
}
/** 梳妝位：牆上的拱形鏡、層板、瓶罐 */
function Station({ x, children }: { x: number; children?: ReactNode }) {
  return (
    <group position={[x, 0, -2.46]}>
      <group position={[0, 0.82, 0]}><ArchMirror w={0.72} h={0.98} frame="#f7c9ac" /></group>
      <B s={[1.05, 0.12, 0.36]} p={[0, 0.7, 0.18]} c={CREAM} r={0.05} />
      <B s={[0.8, 0.22, 0.26]} p={[0, 0.54, 0.14]} c={TEAL} r={0.05} />
      <group position={[0, 0.76, 0.2]}>{children}</group>
    </group>
  )
}
/** 按壓瓶 */
function Pump({ x, z = 0, y = 0, c, h = 0.17 }: { x: number; z?: number; y?: number; c: string; h?: number }) {
  return (
    <group position={[x, y, z]}>
      <Puck r={0.055} h={h} color={c} b={0.02} />
      <Puck r={0.02} h={0.05} y={h} color={MILK} b={0.008} />
      <B s={[0.08, 0.025, 0.035]} p={[0.02, h + 0.06, 0]} c={MILK} r={0.01} />
    </group>
  )
}

export function SalonScene() {
  const salon = open({ kind: 'salon' })
  const inter = useMemo<Interactable[]>(
    () => [
      { id: 'sl-chair', label: '坐上美容椅', pos: { x: -1.65, z: -0.85 }, r: 1.0, area: [{ kind: 'circle', x: -1.65, z: -1.4, r: 0.36 }], action: salon },
      { id: 'sl-chair2', label: '坐上美容椅', pos: { x: -0.3, z: -0.85 }, r: 1.0, area: [{ kind: 'circle', x: -0.3, z: -1.4, r: 0.36 }], action: salon },
    ],
    [salon],
  )
  const col = useMemo<Collider[]>(
    () => [
      { kind: 'box', x: -1.65, z: -2.3, w: 1.1, d: 0.45 },
      { kind: 'box', x: -0.3, z: -2.3, w: 1.1, d: 0.45 },
      { kind: 'circle', x: -1.65, z: -1.4, r: 0.36 },
      { kind: 'circle', x: -0.3, z: -1.4, r: 0.36 },
      { kind: 'box', x: 2.2, z: -1.95, w: 1.5, d: 0.85 },
      { kind: 'box', x: 2.2, z: -1.1, w: 0.62, d: 0.75 },
      { kind: 'box', x: -2.88, z: -0.95, w: 0.55, d: 1.2 },
      { kind: 'circle', x: -2.88, z: 0.15, r: 0.24 },
    ],
    [],
  )
  return (
    <ShopInterior scene="salon" buildingId="salon" look={SALON_LOOK} colliders={col} interactables={inter}>
      <WallLogo x={0.9} y={1.4} s={0.85}>
        <ScissorsEmblem />
      </WallLogo>
      <Station x={-1.65}>
        <Pump x={-0.36} c="#f4a0b4" />
        <Pump x={-0.22} c="#f6d86e" h={0.13} />
        <B s={[0.26, 0.04, 0.08]} p={[0.28, 0.03, 0.04]} c={DARK_WOOD} rot={[0, 0.4, 0]} />
      </Station>
      <Station x={-0.3}>
        <Pump x={0.36} c="#c7b0e8" />
        <Pump x={0.22} c="#a9d3ee" h={0.13} />
        <group position={[-0.3, 0, 0.02]}>
          <Puck r={0.075} h={0.13} color={MILK} b={0.03} />
          {[-0.03, 0.03].map((x) => <Rod key={x} p={[x, 0.17, 0]} r={0.014} h={0.2} c={x < 0 ? '#f2a88e' : DARK_WOOD} />)}
        </group>
      </Station>
      <SalonChair x={-1.65} z={-1.4} rot={Math.PI} color="#f2a88e" />
      <SalonChair x={-0.3} z={-1.4} rot={Math.PI} color={DEEP_TEAL} />
      {/* 洗毛區：檯面水盆、水龍頭、泡泡、躺椅 */}
      <ClayCounter x={2.2} z={-1.95} w={1.35} d={0.72} body={TEAL} />
      <group position={[2.2, COUNTER_H, -1.85]}>
        <mesh position-y={0.07} rotation-x={Math.PI / 2} castShadow material={tm(MILK)}><torusGeometry args={[0.27, 0.07, 12, 32]} /></mesh>
        <mesh position-y={0.05} rotation-x={-Math.PI / 2} material={tm('#a9dcea')}><circleGeometry args={[0.26, 28]} /></mesh>
        {[[-0.1, 0.05, 0.09], [0.03, 0.1, 0.11], [0.13, 0, 0.08], [-0.03, -0.06, 0.07]].map(([x, z, r], i) => <Ball key={i} p={[x, 0.09, z]} r={r} c="#ffffff" />)}
        <Rod p={[0, 0.2, -0.3]} r={0.03} h={0.36} c="#c3cdd4" />
        <Rod p={[0, 0.38, -0.2]} r={0.03} h={0.24} c="#c3cdd4" axis="z" />
      </group>
      <SalonChair x={2.2} z={-1.05} color="#f7c9ac" />
      <B s={[1.35, 0.07, 0.28]} p={[2.2, 1.3, -2.36]} c={WOOD} />
      {['#f4a0b4', '#f6d86e', '#a9d3ee', '#c7b0e8', '#a6d88e'].map((c, i) => <Pump key={c} x={1.68 + i * 0.26} y={1.33} z={-2.34} c={c} h={0.16 + (i % 2) * 0.05} />)}
      {/* 窗下毛巾架：捲好的毛巾 */}
      <B s={[0.5, 0.1, 1.15]} p={[-2.88, 0.09, -0.95]} c={WOOD} />
      <B s={[0.5, 0.08, 1.15]} p={[-2.88, 0.5, -0.95]} c={WOOD} />
      {[-1.48, -0.42].map((z) => <B key={z} s={[0.48, 0.5, 0.08]} p={[-2.88, 0.27, z]} c={WOOD} />)}
      {[0, 1].flatMap((r) => [0, 1, 2, 3].map((i) => (
        <group key={`${r}${i}`} position={[-2.84, r ? 0.65 : 0.25, -1.32 + i * 0.25]}>
          <Rod p={[0, 0, 0]} r={0.11} h={0.38} c={['#f7c9ac', MILK, TEAL, '#f4a0b4'][(i + r) % 4]} axis="x" />
          <Rod p={[0.185, 0, 0]} r={0.05} h={0.02} c={CREAM} axis="x" />
        </group>
      )))}
      <ClayPlant x={-2.88} z={0.15} pot="#f2a88e" leaf="#7fbf8a" s={1.0} />
    </ShopInterior>
  )
}

// =====================================================================
// 小鎮郵局｜郵筒紅＋奶油黃
// =====================================================================
const POST_RED = '#e8705e'
const POST_LOOK: ShopLook = { wall: '#fbdfca', mat: POST_RED, dome: { x: 1.75, glass: '#a9d3f2', frame: CREAM } }

function EnvelopeEmblem() {
  const flap = useShape((s) => {
    s.moveTo(-0.42, 0.28)
    s.lineTo(0.42, 0.28)
    s.quadraticCurveTo(0.06, -0.08, 0, -0.08)
    s.quadraticCurveTo(-0.06, -0.08, -0.42, 0.28)
  })
  const heart = useShape((s) => {
    s.moveTo(0, -0.12)
    s.bezierCurveTo(-0.22, 0.04, -0.1, 0.17, 0, 0.07)
    s.bezierCurveTo(0.1, 0.17, 0.22, 0.04, 0, -0.12)
  })
  return (
    <group>
      <B s={[0.96, 0.64, 0.14]} p={[0, 0, 0.02]} c={MILK} r={0.06} />
      <Relief shape={flap} color="#f6e0bf" depth={0.03} z={0.1} bevel={0.02} />
      <group position-y={-0.05}><Relief shape={heart} color={POST_RED} depth={0.04} z={0.15} bevel={0.02} /></group>
    </group>
  )
}
/** 綁著繩子的包裹 */
function Parcel({ p, s, c = '#dcb07a', tie = POST_RED, rot = 0 }: { p: V3; s: V3; c?: string; tie?: string; rot?: number }) {
  return (
    <group position={p} rotation-y={rot}>
      <B s={s} p={[0, s[1] / 2, 0]} c={c} />
      <B s={[0.05, s[1] + 0.02, s[2] + 0.02]} p={[0, s[1] / 2, 0]} c={tie} r={0.01} />
      <B s={[s[0] + 0.02, s[1] + 0.02, 0.05]} p={[0, s[1] / 2, 0]} c={tie} r={0.01} />
    </group>
  )
}

export function PostScene() {
  const write = open({ kind: 'post' })
  const inter = useMemo<Interactable[]>(
    () => [
      { id: 'po-box', label: '寄信', pos: { x: -2.2, z: 0.35 }, r: 1.1, action: write },
      { id: 'po-desk', label: '坐下來寫信', pos: { x: -2.0, z: -1.2 }, r: 1.0, action: () => takeSeat('post', { id: 'po-desk', x: -2.2, z: -1.2, y: 0.42, yaw: -Math.PI / 2 }, [], write) },
    ],
    [write],
  )
  const col = useMemo<Collider[]>(
    () => [
      { kind: 'box', x: -0.95, z: -2.25, w: 2.1, d: 0.5 },
      { kind: 'box', x: -2.8, z: -1.2, w: 0.7, d: 1.2 },
      { kind: 'circle', x: -2.2, z: -1.2, r: 0.25 },
      { kind: 'circle', x: -2.8, z: 0.4, r: 0.34 },
      { kind: 'box', x: 1.75, z: -1.7, w: 1.7, d: 0.8 },
      { kind: 'box', x: 2.75, z: -0.6, w: 0.7, d: 0.9 },
    ],
    [],
  )
  const slot = ['#f4a0b4', MILK, '#a9d3ee', '#f6dc8c', MILK, '#a6d88e']
  return (
    <ShopInterior scene="post" buildingId="post" look={POST_LOOK} colliders={col} interactables={inter}>
      <WallLogo x={1.75} y={1.42} s={0.8}>
        <EnvelopeEmblem />
      </WallLogo>
      {/* 信件格櫃：五欄四列，信封露出一角 */}
      <group position={[-0.95, 0, -2.27]}>
        <B s={[2.05, 1.72, 0.1]} p={[0, 0.88, -0.15]} c={DARK_WOOD} />
        <B s={[2.12, 0.12, 0.46]} p={[0, 0.06, 0]} c={WOOD} />
        <B s={[2.16, 0.12, 0.48]} p={[0, 1.76, 0]} c={WOOD} />
        {[0, 1, 2, 3, 4, 5].map((i) => <B key={i} s={[0.06, 1.66, 0.4]} p={[-1.0 + i * 0.4, 0.9, 0]} c={WOOD} r={0.02} />)}
        {[1, 2, 3].map((i) => <B key={i} s={[2.0, 0.06, 0.4]} p={[0, 0.1 + i * 0.41, 0]} c={WOOD} r={0.02} />)}
        {Array.from({ length: 20 }, (_, i) => {
          if (i % 7 === 3) return null
          const x = -0.8 + (i % 5) * 0.4
          const y = 0.16 + Math.floor(i / 5) * 0.41
          return i % 6 === 5
            ? <Parcel key={i} p={[x, y - 0.02, 0.02]} s={[0.24, 0.18, 0.24]} />
            : (
              <group key={i}>
                <B s={[0.26, 0.2, 0.03]} p={[x - 0.02, y + 0.1, 0.03]} c={slot[i % 6]} r={0.012} rot={[-0.2, 0, 0.1]} />
                <B s={[0.26, 0.17, 0.03]} p={[x + 0.02, y + 0.08, 0.1]} c={slot[(i + 2) % 6]} r={0.012} rot={[-0.2, 0, -0.06]} />
              </group>
            )
        })}
      </group>
      {/* 窗下寫信小桌 */}
      <B s={[0.62, 0.1, 1.15]} p={[-2.82, 0.55, -1.2]} c={WOOD} />
      {[-0.46, 0.46].flatMap((z) => [-0.2, 0.2].map((x) => <Rod key={`${z}${x}`} p={[-2.82 + x, 0.26, -1.2 + z]} r={0.04} h={0.52} c={DARK_WOOD} />))}
      <B s={[0.3, 0.015, 0.4]} p={[-2.74, 0.61, -1.12]} c={MILK} r={0.006} rot={[0, 0.15, 0]} />
      {[0, 1, 2].map((i) => <B key={i} s={[0.012, 0.006, 0.26 - i * 0.05]} p={[-2.66 - i * 0.07, 0.622, -1.12]} c="#b79f8c" r={0.002} rot={[0, 0.15, 0]} />)}
      <Puck r={0.065} h={0.1} x={-2.9} y={0.6} z={-1.52} color="#7f8fc0" b={0.025} />
      <B s={[0.05, 0.3, 0.02]} p={[-2.87, 0.8, -1.5]} c={MILK} r={0.01} rot={[0.25, 0, -0.35]} />
      <ClayStool x={-2.2} z={-1.2} seat={POST_RED} legs={WOOD} />
      {/* 紅色郵筒 */}
      <group position={[-2.8, 0, 0.4]} rotation-y={0.5}>
        <Puck r={0.33} h={0.12} color="#c9584a" b={0.04} />
        <Puck r={0.27} h={0.86} y={0.08} color={POST_RED} b={0.04} />
        <Puck r={0.33} h={0.1} y={0.9} color="#c9584a" b={0.04} />
        <Ball p={[0, 0.98, 0]} r={0.28} s={[1, 0.6, 1]} c={POST_RED} />
        <B s={[0.32, 0.07, 0.06]} p={[0, 0.76, 0.26]} c="#7a3a34" r={0.02} />
        <B s={[0.28, 0.2, 0.04]} p={[0, 0.48, 0.27]} c={MILK} r={0.02} />
      </group>
      {/* 收件櫃台：磅秤、郵戳、信件 */}
      <ClayCounter x={1.75} z={-1.7} w={1.6} d={0.7} body={POST_RED} />
      <group position={[2.1, COUNTER_H + 0.02, -1.72]}>
        <B s={[0.44, 0.13, 0.36]} p={[0, 0.07, 0]} c="#a9c8dc" />
        <Puck r={0.09} h={0.02} y={0.03} z={0.19} color={MILK} b={0.005} />
        <Rod p={[0, 0.17, 0]} r={0.05} h={0.08} c="#c3cdd4" />
        <B s={[0.5, 0.04, 0.4]} p={[0, 0.22, 0]} c={MILK} r={0.018} />
        <Parcel p={[0, 0.24, 0]} s={[0.32, 0.22, 0.26]} rot={0.2} />
      </group>
      {[MILK, '#a9d3ee', '#f6dc8c'].map((c, i) => <B key={c} s={[0.32, 0.03, 0.22]} p={[1.28, COUNTER_H + 0.05 + i * 0.03, -1.62]} c={c} r={0.012} rot={[0, i * 0.2 - 0.1, 0]} />)}
      <group position={[1.65, COUNTER_H + 0.02, -1.55]}>
        <Puck r={0.07} h={0.05} color="#7f8fc0" b={0.015} />
        <Rod p={[0, 0.1, 0]} r={0.025} h={0.12} c={WOOD} />
        <Ball p={[0, 0.18, 0]} r={0.045} c={DARK_WOOD} />
      </group>
      {/* 等著寄出的包裹 */}
      <Parcel p={[2.8, 0, -0.75]} s={[0.58, 0.4, 0.46]} rot={0.1} />
      <Parcel p={[2.72, 0, -0.28]} s={[0.36, 0.28, 0.32]} c="#eccb98" tie="#8fc4e6" rot={-0.3} />
      <Parcel p={[2.78, 0.4, -0.75]} s={[0.34, 0.24, 0.3]} c="#eccb98" tie="#9fcf86" rot={0.5} />
    </ShopInterior>
  )
}

// =====================================================================
// 圖書館｜霧藍紫＋胡桃木
// =====================================================================
const INK = '#8f9fd0'
const WALNUT = '#a87650'
const LIBRARY_LOOK: ShopLook = { wall: '#ecd8bf', mat: INK, dome: { x: 1.75, glass: '#f9dfa6', frame: CREAM } }
const BOOKS = ['#e8846b', '#7fb3dc', '#f2c35c', '#9fcf86', '#b99be0', '#fbf0dc', '#d98aa4', '#6fae9e']

/** 一格書：高矮厚薄不同的書背，偶爾有一本斜放 */
function BookRow({ w, h, seed }: { w: number; h: number; seed: number }) {
  const books = useMemo(() => {
    const out: { x: number; w: number; h: number; c: string; lean: number }[] = []
    let x = 0
    for (let i = 0; ; i++) {
      const k = (i * 37 + seed * 53) % 100
      const bw = 0.055 + (k % 5) * 0.011
      if (x + bw > w - 0.02) break
      const lean = k % 11 === 0 && x > 0.1 ? 0.16 : 0
      out.push({ x: x + bw / 2 + lean * 0.12, w: bw, h: h * (0.7 + (k % 7) * 0.035), c: BOOKS[(i * 3 + seed + (k % 3)) % BOOKS.length], lean })
      x += bw + 0.004 + lean * 0.25
    }
    return out
  }, [w, h, seed])
  return (
    <group position-x={-w / 2}>
      {books.map((b, i) => (
        <group key={i} position={[b.x, b.h / 2, 0]} rotation-z={b.lean}>
          <mesh castShadow material={tm(b.c)}><boxGeometry args={[b.w, b.h, 0.22]} /></mesh>
          <mesh position={[0, b.h * 0.28, 0.112]} material={tm(MILK)}><planeGeometry args={[b.w * 0.7, 0.025]} /></mesh>
        </group>
      ))}
    </group>
  )
}
/** 書櫃：圓角木框＋滿滿的書 */
function Bookcase({ x, z, w, h, rows, seed, rot = 0 }: { x: number; z: number; w: number; h: number; rows: number; seed: number; rot?: number }) {
  const step = (h - 0.18) / rows
  return (
    <group position={[x, 0, z]} rotation-y={rot}>
      <B s={[w, h, 0.08]} p={[0, h / 2, -0.16]} c="#8a5c3c" />
      {[-1, 1].map((k) => <B key={k} s={[0.1, h, 0.4]} p={[k * (w / 2 - 0.03), h / 2, 0]} c={WALNUT} />)}
      <B s={[w + 0.14, 0.12, 0.46]} p={[0, h, 0]} c={WALNUT} r={0.05} />
      {Array.from({ length: rows }, (_, i) => (
        <group key={i} position-y={0.1 + i * step}>
          <B s={[w - 0.06, 0.07, 0.38]} p={[0, 0, 0]} c={WALNUT} r={0.02} />
          <group position={[0, 0.035, 0.03]}><BookRow w={w - 0.2} h={step - 0.08} seed={seed + i * 5} /></group>
        </group>
      ))}
    </group>
  )
}
function BookEmblem() {
  const page = useShape((s) => {
    s.moveTo(0, -0.22)
    s.quadraticCurveTo(0.22, -0.1, 0.46, -0.2)
    s.lineTo(0.46, 0.22)
    s.quadraticCurveTo(0.22, 0.32, 0, 0.2)
    s.closePath()
  })
  return (
    <group>
      <B s={[1.06, 0.56, 0.08]} p={[0, -0.02, 0]} c={INK} r={0.04} />
      {[1, -1].map((k) => (
        <group key={k} rotation-y={k < 0 ? Math.PI : 0} position-z={k < 0 ? 0.12 : 0.04}>
          <Relief shape={page} color={MILK} depth={0.05} bevel={0.02} />
        </group>
      ))}
      {[-1, 1].flatMap((k) => [0, 1, 2].map((i) => <B key={`${k}${i}`} s={[0.28, 0.025, 0.02]} p={[k * 0.24, 0.12 - i * 0.1, 0.16]} c="#d8c4a4" r={0.008} />))}
      <B s={[0.07, 0.36, 0.03]} p={[0.36, -0.2, 0.15]} c={POST_RED} r={0.01} />
    </group>
  )
}

export function LibraryScene() {
  const read = open({ kind: 'library' })
  const inter = useMemo<Interactable[]>(
    () => [
      { id: 'lb-shelf1', label: '找書來讀', pos: { x: -0.7, z: -1.6 }, r: 1.0, area: [{ kind: 'box', x: -0.75, z: -2.25, w: 3.2, d: 0.5 }], action: read },
      { id: 'lb-shelf2', label: '找書來讀', pos: { x: -2.3, z: -1.1 }, r: 1.0, area: [{ kind: 'box', x: -2.95, z: -1.1, w: 0.5, d: 1.3 }], action: read },
    ],
    [read],
  )
  const col = useMemo<Collider[]>(
    () => [
      { kind: 'box', x: -0.75, z: -2.25, w: 3.25, d: 0.5 },
      { kind: 'box', x: -2.95, z: -1.1, w: 0.5, d: 1.3 },
      { kind: 'box', x: 1.78, z: -1.65, w: 1.5, d: 0.8 },
    ],
    [],
  )
  return (
    <ShopInterior scene="library" buildingId="library" look={LIBRARY_LOOK} colliders={col} interactables={inter}>
      <WallLogo x={1.75} y={1.4} s={0.8}>
        <BookEmblem />
      </WallLogo>
      {/* 靠牆高書櫃＋木梯 */}
      <Bookcase x={-1.55} z={-2.26} w={1.6} h={2.0} rows={4} seed={1} />
      <Bookcase x={0.07} z={-2.26} w={1.6} h={2.0} rows={4} seed={9} />
      <group position={[0.42, 0, -1.82]} rotation-x={-0.12}>
        {[-0.19, 0.19].map((x) => <B key={x} s={[0.07, 1.9, 0.07]} p={[x, 0.95, 0]} c="#e8c08a" />)}
        {[0, 1, 2, 3, 4].map((i) => <Rod key={i} p={[0, 0.3 + i * 0.33, 0]} r={0.032} h={0.4} c="#e8c08a" axis="x" />)}
      </group>
      {/* 窗下矮書櫃，上面放地球儀和小盆栽 */}
      <Bookcase x={-2.95} z={-1.1} w={1.25} h={0.68} rows={2} seed={4} rot={Math.PI / 2} />
      <group position={[-2.9, 0.74, -1.4]}>
        <Puck r={0.11} h={0.04} color={WALNUT} b={0.015} />
        <Ball p={[0, 0.2, 0]} r={0.15} c="#8fc4e6" />
        <Ball p={[0.07, 0.24, 0.06]} r={0.09} c="#9fcf86" />
        <Ball p={[-0.02, 0.13, 0.1]} r={0.06} c="#9fcf86" />
      </group>
      <ClayPlant x={-2.9} z={-0.75} y={0.72} pot={INK} leaf="#7fbf6a" kind="sprout" s={0.8} />
      {/* 三組閱讀桌：地毯、圓桌、兩張凳、檯燈、攤開的書 */}
      <TableSets scene="library" top="#e0b080" base={WALNUT} seat={[INK, '#f2a88e']} legs={WALNUT} h={0.5} rug={['#c3cbea', '#e6e8f6']} deco={() => (
        <>
          {[-1, 1].map((k) => <B key={k} s={[0.17, 0.03, 0.22]} p={[0.13, 0.03, k * 0.1]} c={MILK} r={0.012} rot={[k * 0.1, 0, 0]} />)}
          <group position={[-0.21, 0, -0.1]}>
            <Puck r={0.09} h={0.03} color={WALNUT} b={0.01} />
            <Rod p={[0, 0.13, 0]} r={0.018} h={0.24} c={WALNUT} />
            <mesh position-y={0.31} castShadow material={tm('#f9d98a')}><cylinderGeometry args={[0.07, 0.14, 0.15, 18]} /></mesh>
          </group>
        </>
      )} />
      <WarmLight x={-2.2} y={1.1} z={0.1} i={0.8} d={2.6} />
      {/* 借書櫃台 */}
      <ClayCounter x={1.78} z={-1.65} w={1.42} d={0.7} body={INK} />
      {['#e8846b', '#f2c35c', '#7fb3dc', '#9fcf86'].map((c, i) => (
        <group key={c} position={[1.36, COUNTER_H + 0.055 + i * 0.065, -1.65]} rotation-y={i * 0.22 - 0.3}>
          <B s={[0.34, 0.06, 0.24]} p={[0, 0, 0]} c={c} r={0.02} />
          <B s={[0.32, 0.035, 0.24]} p={[0.012, 0, 0.012]} c={MILK} r={0.01} />
        </group>
      ))}
      <group position={[1.85, COUNTER_H + 0.02, -1.6]}>
        <B s={[0.28, 0.12, 0.2]} p={[0, 0.06, 0]} c={WOOD} />
        {[0, 1, 2, 3].map((i) => <B key={i} s={[0.22, 0.12, 0.012]} p={[0, 0.14, -0.06 + i * 0.035]} c={[MILK, '#f6dc8c', MILK, '#f4b6c2'][i]} r={0.004} />)}
      </group>
      <ClayMug x={2.25} y={COUNTER_H + 0.02} z={-1.55} color="#f2a88e" rot={-0.6} />
    </ShopInterior>
  )
}

// =====================================================================
// 鎮公所｜森林綠＋奶油黃
// =====================================================================
const FOREST = '#7fae88'
const TOWNHALL_LOOK: ShopLook = { wall: '#f4e4c0', mat: FOREST, dome: { x: 1.7, glass: '#a9d3f2', frame: CREAM } }

function TownhallEmblem() {
  const roof = useShape((s) => {
    s.moveTo(-0.5, 0)
    s.lineTo(-0.36, 0.36)
    s.lineTo(-0.16, 0.17)
    s.quadraticCurveTo(0, 0.23, 0.16, 0.17)
    s.lineTo(0.36, 0.36)
    s.lineTo(0.5, 0)
    s.closePath()
  })
  return (
    <group position-y={0.02}>
      <B s={[0.8, 0.44, 0.14]} p={[0, -0.2, 0.02]} c={MILK} r={0.05} />
      <Relief shape={roof} color={FOREST} depth={0.12} />
      <Blob x={0} y={0.07} r={0.1} color="#f6d86e" z={0.17} />
      <B s={[0.2, 0.28, 0.06]} p={[0, -0.28, 0.11]} c={WALNUT} r={0.03} />
      {[-0.27, 0.27].map((x) => <B key={x} s={[0.15, 0.17, 0.04]} p={[x, -0.18, 0.11]} c="#a9d3ee" r={0.02} />)}
    </group>
  )
}
/** 模型裡的小房子 */
function TinyHouse({ x, z, wall, roof, s = 1, rot = 0 }: { x: number; z: number; wall: string; roof: string; s?: number; rot?: number }) {
  return (
    <group position={[x, 0, z]} scale={s} rotation-y={rot}>
      <B s={[0.17, 0.13, 0.15]} p={[0, 0.065, 0]} c={wall} r={0.02} />
      <mesh position-y={0.18} rotation-y={Math.PI / 4} castShadow material={tm(roof)}><coneGeometry args={[0.15, 0.12, 4]} /></mesh>
      <B s={[0.045, 0.07, 0.02]} p={[0, 0.045, 0.075]} c={WALNUT} r={0.006} />
    </group>
  )
}

export function TownhallScene() {
  const inter = useMemo<Interactable[]>(
    () => [
      { id: 'th-board', label: '看佈告欄', pos: { x: -1.35, z: -1.65 }, r: 1.1, action: open({ kind: 'townhall' }) },
      { id: 'th-model', label: '看小鎮模型', pos: { x: -1.9, z: 0.0 }, r: 1.0, action: () => say('小鎮模型', '桌上是整座貓咪小鎮的模型：中間的廣場、彎彎的運河，還有每一間小房子。仔細找找，你的家也在上面喔！') },
    ],
    [],
  )
  const col = useMemo<Collider[]>(
    () => [
      { kind: 'box', x: -1.35, z: -2.3, w: 2.2, d: 0.4 },
      { kind: 'circle', x: -2.45, z: -0.1, r: 0.62 },
      { kind: 'box', x: 1.75, z: -1.7, w: 1.7, d: 0.8 },
      { kind: 'circle', x: 2.92, z: -2.15, r: 0.25 },
      { kind: 'circle', x: -2.9, z: -2.15, r: 0.24 },
    ],
    [],
  )
  return (
    <ShopInterior scene="townhall" buildingId="townhall" look={TOWNHALL_LOOK} colliders={col} interactables={inter}>
      <WallLogo x={1.42} y={1.45} s={0.85}>
        <TownhallEmblem />
      </WallLogo>
      {/* 大佈告欄：軟木板、公告、圖釘 */}
      <group position={[-1.35, 0, -2.32]}>
        {[-0.92, 0.92].map((x) => <B key={x} s={[0.12, 1.9, 0.14]} p={[x, 0.95, 0]} c={WALNUT} r={0.05} />)}
        <B s={[2.02, 1.22, 0.1]} p={[0, 1.2, 0.03]} c={WOOD} />
        <B s={[1.82, 1.02, 0.04]} p={[0, 1.2, 0.08]} c="#eed2a2" r={0.015} />
        <B s={[2.2, 0.12, 0.3]} p={[0, 1.88, 0.04]} c={FOREST} r={0.05} />
        {([[-0.62, 1.42, 0.38, 0.42, MILK, 0.05], [-0.12, 1.46, 0.42, 0.32, '#f8c9cf', -0.06], [0.52, 1.4, 0.56, 0.42, '#cfe8f4', 0.03], [-0.55, 0.92, 0.46, 0.32, '#fbe3a0', -0.04], [0.02, 0.98, 0.36, 0.44, MILK, 0.06], [0.56, 0.92, 0.44, 0.34, '#cfe8bf', -0.05]] as [number, number, number, number, string, number][]).map(([x, y, w, h, c, a], i) => (
          <group key={i} position={[x, y, 0.115]} rotation-z={a}>
            <B s={[w, h, 0.02]} p={[0, 0, 0]} c={c} r={0.008} />
            {i % 2 === 0
              ? [0, 1, 2].map((k) => <B key={k} s={[w * 0.66 - k * 0.04, 0.025, 0.012]} p={[0, h * 0.16 - k * 0.08, 0.014]} c="#b79f8c" r={0.004} />)
              : <Blob x={0} y={-0.02} r={0.08} color={['#e8846b', '#f2b84b', '#7fbf68'][(i - 1) / 2]} z={0.012} flat={0.15} />}
            <Ball p={[0, h / 2 - 0.04, 0.03]} r={0.03} c={POST_RED} />
          </group>
        ))}
      </group>
      {/* 小鎮立體模型 */}
      <group position={[-2.45, 0, -0.1]}>
        <Puck r={0.34} h={0.08} color={WALNUT} b={0.03} />
        <Puck r={0.13} h={0.46} color={WALNUT} b={0.03} />
        <Puck r={0.64} h={0.1} y={0.44} color={WOOD} b={0.04} />
        <Puck r={0.57} h={0.06} y={0.51} color="#a9d98e" b={0.02} />
        <group position-y={0.57}>
          {/* 運河和廣場 */}
          {[[-0.42, 0.24], [-0.26, 0.29], [-0.09, 0.27], [0.08, 0.3], [0.25, 0.28], [0.4, 0.2]].map(([x, z], i) => <Puck key={i} r={0.105} h={0.012} x={x} y={-0.002} z={z} color="#8fcbea" b={0.004} />)}
          <Puck r={0.13} h={0.016} color="#fbe8d2" b={0.004} />
          <Puck r={0.05} h={0.05} color="#8fcbea" b={0.015} />
          <TinyHouse x={-0.27} z={-0.02} wall={MILK} roof="#e8846b" rot={0.8} />
          <TinyHouse x={-0.17} z={-0.29} wall="#fbe3a0" roof="#7fb3dc" rot={0.3} />
          <TinyHouse x={0.1} z={-0.33} wall="#f8c9cf" roof={FOREST} s={1.15} />
          <TinyHouse x={0.33} z={-0.12} wall={MILK} roof="#b99be0" rot={-0.8} />
          <TinyHouse x={0.07} z={0.46} wall="#cfe8f4" roof="#f2b84b" s={0.8} />
          {[[-0.43, -0.16], [0.32, -0.34], [0.46, 0.04], [-0.24, 0.45], [-0.02, -0.18]].map(([x, z], i) => (
            <group key={i} position={[x, 0, z]}><Rod p={[0, 0.03, 0]} r={0.013} h={0.06} c={WALNUT} /><Ball p={[0, 0.1, 0]} r={0.062} c={i % 2 ? '#6fae5a' : '#f4a0b4'} /></group>
          ))}
        </group>
      </group>
      {/* 辦事櫃台：大印章、公文、桌鈴 */}
      <ClayCounter x={1.75} z={-1.7} w={1.6} d={0.7} body={FOREST} />
      {[0, 1, 2, 3].map((i) => <B key={i} s={[0.32, 0.025, 0.4]} p={[1.25, COUNTER_H + 0.04 + i * 0.026, -1.68]} c={i % 2 ? '#f6e0bf' : MILK} r={0.01} rot={[0, i * 0.12 - 0.15, 0]} />)}
      <group position={[1.75, COUNTER_H + 0.02, -1.62]}>
        <B s={[0.34, 0.07, 0.26]} p={[0, 0.035, 0]} c={WALNUT} />
        <B s={[0.27, 0.03, 0.19]} p={[0, 0.07, 0]} c={POST_RED} r={0.01} />
        <group position={[0.02, 0.08, 0]} rotation-z={-0.1}>
          <Puck r={0.08} h={0.06} color={WOOD} b={0.02} />
          <Rod p={[0, 0.12, 0]} r={0.035} h={0.14} c={WOOD} />
          <Ball p={[0, 0.22, 0]} r={0.065} c="#f6d86e" />
        </group>
      </group>
      <group position={[2.22, COUNTER_H + 0.02, -1.58]}>
        <Puck r={0.1} h={0.03} color={WALNUT} b={0.01} />
        <Ball p={[0, 0.04, 0]} r={0.085} c="#f6d86e" />
        <Ball p={[0, 0.13, 0]} r={0.022} c="#e8b23c" />
      </group>
      {/* 小鎮旗子 */}
      <group position={[2.92, 0, -2.15]}>
        <Puck r={0.22} h={0.12} color={WALNUT} b={0.04} />
        <Rod p={[0, 1.0, 0]} r={0.03} h={1.9} c={WOOD} />
        <Ball p={[0, 1.98, 0]} r={0.06} c="#f6d86e" />
        <group position={[-0.32, 1.66, 0.04]} rotation-y={-0.15}>
          <B s={[0.6, 0.42, 0.04]} p={[0, 0, 0]} c="#8fc4e6" r={0.018} />
          <Blob x={0} y={-0.04} r={0.085} color={MILK} z={0.03} flat={0.2} />
          {[-0.1, 0, 0.1].map((x) => <Blob key={x} x={x} y={0.09 - Math.abs(x) * 0.3} r={0.036} color={MILK} z={0.03} flat={0.3} />)}
        </group>
      </group>
      <ClayPlant x={-2.9} z={-2.15} pot={FOREST} leaf="#7fbf6a" />
    </ShopInterior>
  )
}

// =====================================================================
// 白白診所｜天空藍＋草莓粉
// =====================================================================
const SKY = '#a5cfea'
const PINK = '#f29aa8'
const CLINIC_LOOK: ShopLook = { wall: '#dcebf1', mat: SKY, dome: { x: 1.1, glass: '#cfe9f7', frame: MILK } }

function CrossEmblem() {
  const heart = useShape((s) => {
    s.moveTo(0, -0.13)
    s.bezierCurveTo(-0.24, 0.04, -0.11, 0.19, 0, 0.08)
    s.bezierCurveTo(0.11, 0.19, 0.24, 0.04, 0, -0.13)
  })
  return (
    <group>
      <B s={[0.3, 0.88, 0.16]} p={[0, 0, 0.02]} c={PINK} r={0.07} />
      <B s={[0.88, 0.3, 0.16]} p={[0, 0, 0.02]} c={PINK} r={0.07} />
      <Relief shape={heart} color={MILK} depth={0.04} z={0.11} bevel={0.02} />
    </group>
  )
}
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

export function ClinicScene() {
  const inter = useMemo<Interactable[]>(
    () => [
      { id: 'cl-check', label: '🩺 看診（80 小魚乾，體力回滿）', pos: { x: -1.75, z: -1.2 }, r: 1.1, area: [{ kind: 'box', x: -2.6, z: -1.25, w: 1.0, d: 1.95 }], action: healFull(80, '白白醫生', '白白醫生幫你仔細檢查了一遍，「多休息、多喝水喔。」你覺得全身都充滿力氣了！', '白白醫生看了看你：「你很健康喔！累了再來吧。」') },
      { id: 'cl-shelf', label: '看看保健品', pos: { x: 2.6, z: -1.3 }, r: 1.0, area: [{ kind: 'box', x: 2.65, z: -2.1, w: 0.95, d: 0.65 }], action: open({ kind: 'shop', shopId: 'clinic' }) },
    ],
    [],
  )
  const col = useMemo<Collider[]>(
    () => [
      { kind: 'box', x: -2.6, z: -1.25, w: 1.0, d: 1.95 },
      { kind: 'box', x: -1.62, z: -2.3, w: 0.45, d: 0.4 },
      { kind: 'box', x: -0.85, z: -2.1, w: 0.75, d: 0.5 },
      { kind: 'box', x: 1.1, z: -1.75, w: 1.5, d: 0.8 },
      { kind: 'box', x: 2.65, z: -2.1, w: 0.95, d: 0.65 },
      { kind: 'box', x: -2.85, z: 0.38, w: 0.5, d: 1.0 },
    ],
    [],
  )
  return (
    <ShopInterior scene="clinic" buildingId="clinic" look={CLINIC_LOOK} colliders={col} interactables={inter}>
      <WallLogo x={1.1} y={1.4} s={0.8}>
        <CrossEmblem />
      </WallLogo>
      {/* 看診床：軟墊、枕頭、折好的被子 */}
      <group position={[-2.6, 0, -1.25]}>
        <B s={[0.96, 0.3, 1.9]} p={[0, 0.17, 0]} c={SKY} r={0.09} />
        <B s={[0.9, 0.16, 1.82]} p={[0, 0.38, 0]} c={MILK} r={0.07} />
        <B s={[0.66, 0.14, 0.38]} p={[0, 0.5, -0.64]} c="#cfe6f4" r={0.065} />
        <B s={[0.94, 0.1, 0.78]} p={[0, 0.46, 0.5]} c={PINK} r={0.045} />
        <B s={[0.95, 0.04, 0.16]} p={[0, 0.52, 0.16]} c={MILK} r={0.018} />
        <B s={[0.98, 0.62, 0.1]} p={[0, 0.42, -0.96]} c={SKY} r={0.045} />
      </group>
      {/* 身高尺（頂端有貓耳） */}
      <group position={[-1.62, 0, -2.36]}>
        <B s={[0.44, 0.08, 0.4]} p={[0, 0.04, 0.08]} c={SKY} />
        <B s={[0.26, 1.6, 0.07]} p={[0, 0.85, 0]} c={MILK} />
        {Array.from({ length: 8 }, (_, i) => <B key={i} s={[i % 2 ? 0.08 : 0.14, 0.025, 0.02]} p={[i % 2 ? -0.07 : -0.04, 0.3 + i * 0.16, 0.04]} c={PINK} r={0.008} />)}
        <B s={[0.3, 0.06, 0.24]} p={[0, 0.86, 0.12]} c={PINK} />
        {[-0.07, 0.07].map((x) => <mesh key={x} position={[x, 1.7, 0]} castShadow material={tm(MILK)}><coneGeometry args={[0.055, 0.12, 4]} /></mesh>)}
      </group>
      {/* 推車：聽診器、藥瓶、棉花罐 */}
      <group position={[-0.85, 0, -2.1]}>
        {[-0.3, 0.3].flatMap((x) => [-0.17, 0.17].map((z) => <group key={`${x}${z}`}><Rod p={[x, 0.36, z]} r={0.022} h={0.6} c="#c3cdd4" /><Ball p={[x, 0.05, z]} r={0.05} c="#8fa2ae" /></group>))}
        {[0.24, 0.62].map((y) => <B key={y} s={[0.72, 0.06, 0.46]} p={[0, y, 0]} c={MILK} />)}
        <mesh position={[-0.14, 0.68, 0.02]} rotation-x={-Math.PI / 2} castShadow material={tm('#7fa6c4')}><torusGeometry args={[0.11, 0.02, 8, 24]} /></mesh>
        <Rod p={[-0.02, 0.67, 0.12]} r={0.016} h={0.18} c="#7fa6c4" axis="z" />
        <Puck r={0.05} h={0.035} x={-0.02} y={0.65} z={0.2} color="#c3cdd4" b={0.012} />
        <Puck r={0.075} h={0.15} x={0.14} y={0.65} z={-0.05} color="#e6f5fb" b={0.03} />
        <Ball p={[0.14, 0.81, -0.05]} r={0.065} c="#ffffff" />
        <Pump x={0.28} y={0.65} c="#a8e0cc" h={0.13} />
        <B s={[0.34, 0.16, 0.26]} p={[0.05, 0.35, 0]} c={PINK} />
      </group>
      {/* 視力表：小魚由大到小 */}
      <OnBackWall x={-0.85} y={1.4}>
        <B s={[0.6, 0.86, 0.05]} p={[0, 0, 0]} c={MILK} />
        {[[1, 0.26, 0.085], [2, 0.06, 0.06], [3, -0.11, 0.045], [4, -0.26, 0.033]].flatMap(([n, y, r]) => Array.from({ length: n }, (_, i) => {
          const x = (i - (n - 1) / 2) * r * 3.3
          return (
            <group key={`${n}${i}`} position={[x, y, 0.03]} rotation-y={(i + n) % 2 ? Math.PI : 0}>
              <Ball p={[0, 0, 0]} r={r} s={[1.25, 0.7, 0.15]} c="#6f8fa8" />
              <Ball p={[-r * 1.3, 0, 0]} r={r * 0.6} s={[0.6, 1, 0.2]} c="#6f8fa8" />
            </group>
          )
        }))}
      </OnBackWall>
      {/* 問診櫃台 */}
      <ClayCounter x={1.1} z={-1.75} w={1.4} d={0.7} body={SKY} />
      <group position={[0.85, COUNTER_H + 0.05, -1.7]} rotation-y={0.2}>
        <B s={[0.3, 0.03, 0.4]} p={[0, 0, 0]} c={WOOD} r={0.012} />
        <B s={[0.25, 0.015, 0.33]} p={[0, 0.02, 0.02]} c={MILK} r={0.006} />
        <B s={[0.12, 0.03, 0.05]} p={[0, 0.03, -0.17]} c="#c3cdd4" r={0.01} />
      </group>
      <group position={[1.5, COUNTER_H + 0.02, -1.72]}>
        <B s={[0.32, 0.22, 0.22]} p={[0, 0.11, 0]} c={MILK} />
        <B s={[0.05, 0.13, 0.02]} p={[0, 0.11, 0.115]} c={PINK} r={0.008} />
        <B s={[0.13, 0.05, 0.02]} p={[0, 0.11, 0.115]} c={PINK} r={0.008} />
        <mesh position={[0, 0.22, 0]} castShadow material={tm(PINK)}><torusGeometry args={[0.07, 0.02, 8, 18, Math.PI]} /></mesh>
      </group>
      {/* 藥品櫃 */}
      <group position={[2.65, 0, -2.12]}>
        <B s={[0.95, 1.5, 0.12]} p={[0, 0.76, -0.24]} c={MILK} />
        {[-0.45, 0.45].map((x) => <B key={x} s={[0.08, 1.5, 0.56]} p={[x, 0.76, -0.02]} c={SKY} />)}
        <B s={[1.0, 0.1, 0.4]} p={[0, 1.52, -0.12]} c={SKY} />
        <B s={[0.9, 0.46, 0.54]} p={[0, 0.24, -0.02]} c={SKY} r={0.06} />
        {[-0.1, 0.1].map((x) => <Ball key={x} p={[x, 0.28, 0.26]} r={0.03} c={MILK} />)}
        {[0.82, 1.17].map((y) => <B key={y} s={[0.86, 0.04, 0.4]} p={[0, y, -0.04]} c={MILK} r={0.015} />)}
        {[0.49, 0.84, 1.19].flatMap((y, r) => [0, 1, 2, 3].map((i) => (
          <group key={`${r}${i}`} position={[-0.29 + i * 0.19, y, 0]}>
            <Puck r={0.065} h={0.15} color={[PINK, '#a8e0cc', '#f7d36a', '#c7b0e8'][(i + r) % 4]} b={0.025} />
            <Puck r={0.05} h={0.05} y={0.15} color={MILK} b={0.015} />
          </group>
        )))}
      </group>
      {/* 候診長椅 */}
      <ClayBench x={-2.85} z={0.38} w={1.0} rot={Math.PI / 2} seat={PINK} legs={MILK} />
    </ShopInterior>
  )
}

// =====================================================================
// 小鎮博物館｜石板藍灰＋古董金
// =====================================================================
const SLATE = '#8f98b4'
const GOLD = '#e8bc5c'
const MUSEUM_LOOK: ShopLook = { wall: '#e8dfce', mat: SLATE, dome: { x: 1.75, glass: '#a9d3f2', frame: CREAM } }

/** 會動的魚缸內容：魚在 w × h × d 的水裡沿 x 游來游去（放在 live，不合併） */
function FishTank({ fish, w, h, d, s: size = 1 }: { fish: string[]; w: number; h: number; d: number; s?: number }) {
  const refs = useRef<(THREE.Group | null)[]>([])
  // 收藏越多魚畫得越小，滿缸時才不會全部黏在一起
  const crowd = Math.min(1, Math.max(0.46, Math.sqrt(8 / Math.max(1, fish.length))))
  const seeds = useMemo(() => fish.map((_, i) => ({ y: 0.14 + (((i * 37) % 11) / 10) * (h - 0.3), sp: 0.22 + ((i * 13) % 7) * 0.045, ph: i * 2.4, z: (((i * 29) % 5) / 4 - 0.5) * (d - 0.26) })), [fish, h, d])
  useFrame((st) => {
    const t = st.clock.elapsedTime
    seeds.forEach((s, i) => {
      const g = refs.current[i]
      if (!g) return
      g.position.set(Math.sin(t * s.sp + s.ph) * (w / 2 - 0.24), s.y + Math.sin(t * 1.3 + s.ph) * 0.025, s.z)
      g.rotation.y = Math.cos(t * s.sp + s.ph) > 0 ? 0 : Math.PI
    })
  })
  return (
    <group userData={{ noMerge: true }}>
      <mesh position-y={h / 2} renderOrder={2}>
        <boxGeometry args={[w, h, d]} />
        <meshBasicMaterial color="#9fdcee" transparent opacity={0.32} depthWrite={false} />
      </mesh>
      {fish.map((id, i) => (
        <group key={id} ref={(r) => void (refs.current[i] = r)} scale={(0.55 + fishSize(id) * 0.13) * crowd * size}>
          <Ball p={[0, 0, 0]} r={0.17} s={[1.15, 0.75, 0.55]} c={FISH_COLOR[id] ?? '#cccccc'} />
          <Ball p={[-0.22, 0, 0]} r={0.1} s={[0.65, 1, 0.3]} c={FISH_COLOR[id] ?? '#cccccc'} />
          {[-1, 1].map((k) => <Ball key={k} p={[0.11, 0.035, k * 0.075]} r={0.02} c="#3a2e2a" />)}
        </group>
      ))}
    </group>
  )
}
/** 魚缸外框、砂子、水草、石頭 */
function TankDecor({ w, h, d, frame }: { w: number; h: number; d: number; frame: string }) {
  return (
    <group>
      <B s={[w + 0.06, 0.08, d + 0.06]} p={[0, 0.02, 0]} c="#f3deb4" r={0.03} />
      <B s={[w + 0.08, h, 0.04]} p={[0, h / 2, -d / 2 - 0.02]} c="#bfe6f0" r={0.015} />
      {[-1, 1].flatMap((a) => [-1, 1].map((b) => <B key={`${a}${b}`} s={[0.06, h + 0.04, 0.06]} p={[(a * w) / 2, h / 2, (b * d) / 2]} c={frame} r={0.02} />))}
      {[-1, 1].map((b) => <B key={b} s={[w + 0.1, 0.07, 0.07]} p={[0, h + 0.02, (b * d) / 2]} c={frame} r={0.025} />)}
      {[-1, 1].map((a) => <B key={a} s={[0.07, 0.07, d + 0.1]} p={[(a * w) / 2, h + 0.02, 0]} c={frame} r={0.025} />)}
      {[-0.4, -0.3, 0.12, 0.36, 0.43].map((x, i) => (
        <group key={x} position={[x * w, 0.06, -d * 0.28]}>
          {[0, 1, 2].map((k) => <Ball key={k} p={[Math.sin(k * 2 + i) * 0.03, 0.08 + k * 0.11, 0]} r={0.055} s={[0.6, 1.4, 0.4]} c={i % 2 ? '#6fbf8a' : '#8fd07a'} />)}
        </group>
      ))}
      <Ball p={[-w * 0.16, 0.08, -d * 0.15]} r={0.12} s={[1.2, 0.75, 0.8]} c="#a9b2c4" />
      <Ball p={[w * 0.24, 0.07, -d * 0.1]} r={0.09} s={[1.1, 0.75, 0.8]} c="#c3a9b8" />
    </group>
  )
}

/** 昆蟲標本櫃：斜面展板，格數跟著可收藏的昆蟲數量排，全滿也放得下；還沒收藏的留空格 */
function SpecimenCase({ bugs, w, d }: { bugs: string[]; w: number; d: number }) {
  const rows = 3
  const cols = Math.ceil(COLLECTIBLE_BUGS.length / rows)
  const cw = (w - 0.1) / cols
  const ch = (d - 0.1) / rows
  const cell = Math.min(cw, ch) * 0.86
  return (
    <>
      {COLLECTIBLE_BUGS.map((id, i) => {
        const has = bugs.includes(id)
        const c = BUG_COLOR[id] ?? '#ffffff'
        const s = cell * 2.6 * Math.min(1.1, 0.75 + (BUG_SIZE[id] ?? 1) * 0.25)
        return (
          <group key={id} position={[-w / 2 + 0.05 + ((i % cols) + 0.5) * cw, 0.03, -d / 2 + 0.05 + (Math.floor(i / cols) + 0.5) * ch]}>
            <B s={[cw * 0.88, 0.02, ch * 0.88]} p={[0, 0, 0]} c={has ? '#fffaf0' : '#eadcc2'} r={0.008} />
            {has && (
              <group position-y={0.03} scale={s}>
                <Ball p={[0, 0.02, 0]} r={0.05} s={[0.5, 0.5, 1.8]} c="#4a3a34" />
                {[-1, 1].map((k) => (
                  <group key={k}>
                    <Ball p={[k * 0.075, 0.015, -0.035]} r={0.075} s={[1, 0.22, 0.85]} c={c} />
                    <Ball p={[k * 0.06, 0.012, 0.055]} r={0.055} s={[1, 0.22, 0.9]} c={c} />
                  </group>
                ))}
              </group>
            )}
          </group>
        )
      })}
    </>
  )
}
/** 菊石化石（螺旋） */
function Ammonite({ r = 0.36, color = '#d9b27c', rib = '#b98a54' }: { r?: number; color?: string; rib?: string }) {
  const beads = useMemo(() => Array.from({ length: 34 }, (_, i) => {
    const t = i / 33
    const a = t * Math.PI * 4.6
    const rr = r * (0.1 + 0.8 * t)
    return { x: Math.cos(a) * rr, y: Math.sin(a) * rr, s: r * (0.1 + 0.2 * t), k: i % 2 }
  }), [r])
  return <>{beads.map((b, i) => <Ball key={i} p={[b.x, b.y, 0.05]} r={b.s} s={[1, 1, 0.6]} c={b.k ? rib : color} />)}</>
}

export function MuseumScene() {
  const museum = useGame((s) => s.museum)
  const inter = useMemo<Interactable[]>(
    () => [
      { id: 'ms-fish', label: '看魚類展區', pos: { x: -1.3, z: -1.2 }, r: 1.1, area: [{ kind: 'box', x: -1.25, z: -2.05, w: 2.6, d: 0.8 }], action: open({ kind: 'museum', view: true }) },
      { id: 'ms-bug', label: '看昆蟲展區', pos: { x: -2.0, z: -0.2 }, r: 1.0, area: [{ kind: 'box', x: -2.75, z: -0.25, w: 0.85, d: 1.9 }], action: open({ kind: 'museum', view: true }) },
      {
        id: 'ms-plaque',
        label: '看收藏進度',
        pos: { x: 2.0, z: 0.85 },
        r: 1.0,
        area: [{ kind: 'box', x: 2.72, z: 0.75, w: 0.4, d: 0.8 }],
        action: () => {
          const m = useGame.getState().museum
          const f = m.filter((id) => RIVER_FISH_IDS.includes(id)).length
          const sea = m.filter((id) => SEA_FISH_IDS.includes(id)).length
          const b = m.filter((id) => COLLECTIBLE_BUGS.includes(id)).length
          say('小鎮博物館・收藏進度', `🐟 運河的魚 ${f}/${RIVER_FISH_IDS.length}\n🌊 海裡的魚 ${sea}/${SEA_FISH_IDS.length}\n🦋 昆蟲 ${b}/${COLLECTIBLE_BUGS.length}\n\n博士：「每一件收藏都是小鎮的寶物，謝謝你！」`)
        },
      },
    ],
    [],
  )
  const col = useMemo<Collider[]>(
    () => [
      { kind: 'box', x: -1.25, z: -2.05, w: 2.6, d: 0.8 },
      { kind: 'box', x: -2.75, z: -0.25, w: 0.85, d: 1.9 },
      { kind: 'circle', x: 0.5, z: -2.05, r: 0.34 },
      { kind: 'box', x: 1.65, z: -1.7, w: 1.4, d: 0.8 },
      { kind: 'box', x: 2.72, z: 0.75, w: 0.4, d: 0.8 },
    ],
    [],
  )
  const fish = useMemo(() => museum.filter((id) => ITEMS[id]?.cat === 'fish'), [museum])
  const bugs = useMemo(() => museum.filter((id) => ITEMS[id]?.cat === 'bug'), [museum])
  // 立牌上的三條進度：運河的魚、海裡的魚、昆蟲
  const progress = [RIVER_FISH_IDS, SEA_FISH_IDS, COLLECTIBLE_BUGS].map((all) => all.filter((id) => museum.includes(id)).length / all.length)
  return (
    <ShopInterior
      scene="museum"
      buildingId="museum"
      look={MUSEUM_LOOK}
      colliders={col}
      interactables={inter}
      live={
        <>
          <group position={[-1.25, 0.5, -2.05]}><FishTank fish={fish} w={2.45} h={0.95} d={0.66} /></group>
          <group position={[-2.72, 0.72, -0.25]} rotation={[0, Math.PI / 2, 0]}>
            <group rotation-x={0.42}><SpecimenCase bugs={bugs} w={1.75} d={0.72} /></group>
          </group>
          <group position={[2.72, 0, 0.75]} rotation-y={0.35}>
            <group position={[0, 0.72, 0.055]} rotation-x={-0.2}>
              {progress.map((k, i) => k > 0 && (
                <mesh key={i} position={[-0.12 + 0.17 * k, 0.11 - i * 0.11, 0.032]} material={tm(['#7fb3dc', '#6fae9e', '#f2a88e'][i])}><boxGeometry args={[0.34 * k, 0.05, 0.012]} /></mesh>
              ))}
            </group>
          </group>
        </>
      }
    >
      <WallLogo x={1.75} y={1.35} s={0.95}>
        <Ammonite />
      </WallLogo>
      {/* 大水族箱 */}
      <B s={[2.62, 0.5, 0.82]} p={[-1.25, 0.25, -2.05]} c={SLATE} r={0.08} />
      {[-0.8, 0, 0.8].map((x) => <B key={x} s={[0.62, 0.26, 0.04]} p={[-1.25 + x, 0.26, -1.63]} c="#a9b2cc" r={0.018} />)}
      <group position={[-1.25, 0.5, -2.05]}><TankDecor w={2.45} h={0.95} d={0.66} frame={GOLD} /></group>
      {/* 昆蟲標本櫃（斜面） */}
      <group position={[-2.75, 0, -0.25]} rotation-y={Math.PI / 2}>
        {[-0.75, 0.75].flatMap((x) => [-0.24, 0.24].map((z) => <Rod key={`${x}${z}`} p={[x, 0.24, z]} r={0.05} h={0.48} c={DARK_WOOD} />))}
        <B s={[1.9, 0.2, 0.8]} p={[0, 0.48, 0]} c={WALNUT} r={0.05} />
        <group position={[0, 0.69, 0.03]} rotation-x={0.42}>
          <B s={[1.86, 0.08, 0.82]} p={[0, -0.01, 0]} c={WALNUT} r={0.035} />
          <B s={[1.78, 0.03, 0.74]} p={[0, 0.035, 0]} c="#f3e3c4" r={0.012} />
        </group>
      </group>
      {/* 化石展示台：小魚化石 */}
      <group position={[0.5, 0, -2.05]}>
        <Puck r={0.34} h={0.1} color={SLATE} b={0.03} />
        <Puck r={0.25} h={0.62} color="#c3c9da" b={0.04} />
        <Puck r={0.32} h={0.08} y={0.6} color={SLATE} b={0.03} />
        <group position={[0, 0.96, 0]} rotation-y={0.35}>
          <B s={[0.68, 0.5, 0.12]} p={[0, 0, 0]} c="#cbb08a" r={0.055} />
          <group position-z={0.075}>
            <B s={[0.36, 0.03, 0.03]} p={[-0.02, 0, 0]} c={MILK} r={0.01} />
            {[-0.13, -0.05, 0.03].map((x, i) => <B key={x} s={[0.025, 0.24 - Math.abs(i - 1.6) * 0.03, 0.03]} p={[x, 0, 0]} c={MILK} r={0.01} rot={[0, 0, 0.25]} />)}
            <Ball p={[0.19, 0, 0]} r={0.09} s={[1, 0.85, 0.35]} c={MILK} />
            <Ball p={[0.21, 0.02, 0.03]} r={0.022} c="#8a6a4a" />
            {[-1, 1].map((k) => <B key={k} s={[0.13, 0.03, 0.03]} p={[-0.23, k * 0.05, 0]} c={MILK} r={0.01} rot={[0, 0, -k * 0.7]} />)}
          </group>
        </group>
      </group>
      {/* 捐贈櫃台：放大鏡、小標本瓶 */}
      <ClayCounter x={1.65} z={-1.7} w={1.32} d={0.7} body={SLATE} />
      <group position={[1.35, COUNTER_H + 0.06, -1.62]}>
        <mesh rotation-x={-Math.PI / 2} castShadow material={tm(GOLD)}><torusGeometry args={[0.12, 0.025, 10, 28]} /></mesh>
        <mesh rotation-x={-Math.PI / 2} position-y={-0.01} material={glassMat('#d9eef4')}><circleGeometry args={[0.115, 24]} /></mesh>
        <B s={[0.05, 0.04, 0.22]} p={[0.12, 0, 0.2]} c={DARK_WOOD} rot={[0, 0.55, 0]} />
      </group>
      {['#c7b0e8', '#a6d88e'].map((c, i) => (
        <group key={c} position={[1.8 + i * 0.24, COUNTER_H + 0.02, -1.75]}>
          <Puck r={0.085} h={0.17} color="#e6f5fb" b={0.03} />
          <Puck r={0.06} h={0.05} y={0.17} color={DARK_WOOD} b={0.015} />
          <Ball p={[0, 0.09, 0.06]} r={0.045} c={c} />
        </group>
      ))}
      {/* 收藏進度立牌 */}
      <group position={[2.72, 0, 0.75]} rotation-y={0.35}>
        {[-0.24, 0.24].map((x) => <Rod key={x} p={[x, 0.26, 0]} r={0.035} h={0.52} c={DARK_WOOD} />)}
        <B s={[0.74, 0.5, 0.09]} p={[0, 0.72, 0]} c={WALNUT} rot={[-0.2, 0, 0]} />
        <group position={[0, 0.72, 0.055]} rotation-x={-0.2}>
          <B s={[0.62, 0.38, 0.02]} p={[0, 0, 0]} c={MILK} r={0.008} />
          {['#7fb3dc', '#6fae9e', '#f2a88e'].map((c, i) => (
            <group key={c} position={[0, 0.11 - i * 0.11, 0.02]}>
              <Blob x={-0.22} y={0} r={0.035} color={c} z={0} />
              <B s={[0.34, 0.05, 0.015]} p={[0.05, 0, 0]} c="#eadcc2" r={0.006} />
            </group>
          ))}
        </group>
      </group>
    </ShopInterior>
  )
}

// =====================================================================
// 溫室｜嫩芽綠＋陶土橘
// =====================================================================
const SPROUT = '#9fd07e'
const TERRA = '#e39a72'
const BLOOMS = [PINK, '#ffd27a', '#f6a98a', '#c9a4e8', '#ffffff', '#ec6a7a', '#8fc4f0']
const GREEN_LOOK: ShopLook = { wall: '#e3f1dc', mat: SPROUT, tile: '#f4ead2', grout: '#d8cfa6', edge: '#ecdcb8', window: { z: -1.1 }, dome: { x: -0.1, r: 1.5, glass: '#bfe6ea', frame: MILK, ribs: 5, content: <group position={[0, 0.7, 0.2]} scale={[0.8 * LOGO_SCALE, 0.8 * LOGO_SCALE, 1.1]}><SproutEmblem /></group> } }

function SproutEmblem() {
  const leaf = useShape((s) => {
    s.moveTo(0, 0)
    s.quadraticCurveTo(0.08, 0.34, 0.46, 0.32)
    s.quadraticCurveTo(0.42, -0.04, 0, 0)
  })
  return (
    <group>
      <B s={[0.09, 0.44, 0.09]} p={[0, -0.2, 0.05]} c="#6fae5a" />
      <Relief shape={leaf} color="#7fbf68" depth={0.07} bevel={0.03} />
      <group rotation-y={Math.PI} position-z={0.09}><Relief shape={leaf} color="#a6d88e" depth={0.07} bevel={0.03} /></group>
    </group>
  )
}
/** 溫室層架上的蔬菜小盆栽：番茄、玉米、高麗菜、紅蘿蔔 */
function VegPot({ x, y = 0, z, s = 1, seed }: { x: number; y?: number; z: number; s?: number; seed: number }) {
  const k = seed % 4
  const ring = (n: number, r: number) => Array.from({ length: n }, (_, i) => [Math.cos((i / n) * Math.PI * 2 + seed) * r, Math.sin((i / n) * Math.PI * 2 + seed) * r])
  return (
    <group position={[x, y, z]} scale={s}>
      <Puck r={0.15} h={0.2} color={[TERRA, MILK, '#8fc4e6'][seed % 3]} b={0.04} />
      <Puck r={0.13} h={0.02} y={0.19} color="#8a6448" b={0.008} />
      {k === 0 && <><Ball p={[0, 0.32, 0]} r={0.16} s={[1, 0.95, 1]} c="#7fbf68" />{[[0.1, 0.3, 0.11], [-0.09, 0.37, 0.11], [0.02, 0.25, 0.15], [0.05, 0.45, 0.07]].map((p, i) => <Ball key={i} p={p as V3} r={0.055} c="#ec5a4a" />)}</>}
      {k === 1 && <><Rod p={[0, 0.36, 0]} r={0.02} h={0.34} c="#6fae5a" />{ring(4, 0.09).map(([a, b], i) => <Ball key={i} p={[a, 0.27 + (i % 2) * 0.08, b]} r={0.09} s={[1, 0.4, 1]} c="#8fcf7a" />)}{[-1, 1].map((n) => <Ball key={n} p={[n * 0.07, 0.42, 0.06]} r={0.048} s={[1, 1.9, 1]} c="#ffd23f" />)}</>}
      {k === 2 && <>{ring(5, 0.1).map(([a, b], i) => <Ball key={i} p={[a, 0.25, b]} r={0.1} s={[1, 0.7, 1]} c={i % 2 ? '#7fbf68' : '#8fcf7a'} />)}<Ball p={[0, 0.31, 0]} r={0.11} c="#cbeaa0" /></>}
      {k === 3 && ring(3, 0.07).map(([a, b], i) => <group key={i} position={[a, 0, b]}><Ball p={[0, 0.23, 0]} r={0.05} c="#f58b45" /><Ball p={[0, 0.35, 0]} r={0.055} s={[1, 1.8, 1]} c={i % 2 ? '#7fbf68' : '#8fcf7a'} /></group>)}
    </group>
  )
}
const REST_BENCH: Collider = { kind: 'box', x: -2.82, z: 0.42, w: 0.5, d: 1.0 }
const greenhouseRest = () => takeSeat('greenhouse', { id: 'gh-rest', x: -2.78, z: 0.42, y: 0.37, yaw: Math.PI / 2 }, [REST_BENCH], restOnce)
function restOnce() {
  const g = useGame.getState()
  if (!g.gatherOnce('gh-rest')) return say('溫室長椅', '今天已經在這裡休息過了。明天再來曬太陽吧。')
  g.restoreEnergy(20)
  sfx('rustle')
  say('溫室長椅', '溫室裡暖洋洋的，花香讓你打了個小盹。體力回復了 20！')
}

export function GreenhouseScene() {
  const inter = useMemo<Interactable[]>(
    () => [
      { id: 'gh-rest', label: '🌞 坐在長椅上曬太陽', pos: { x: -2.1, z: 0.45 }, r: 1.0, area: [{ kind: 'box', x: -2.82, z: 0.42, w: 0.5, d: 1.0 }], action: greenhouseRest },
      { id: 'gh-seeds', label: '看看蔬菜種子', pos: { x: -0.6, z: -1.35 }, r: 1.0, area: [{ kind: 'box', x: -0.65, z: -2.0, w: 1.9, d: 0.85 }], action: open({ kind: 'shop', shopId: 'greenhouse' }) },
    ],
    [],
  )
  const col = useMemo<Collider[]>(
    () => [
      { kind: 'box', x: -2.68, z: -1.3, w: 0.95, d: 1.9 },
      { kind: 'box', x: -0.65, z: -2.0, w: 1.9, d: 0.85 },
      { kind: 'box', x: 1.85, z: -1.7, w: 1.6, d: 0.8 },
      { kind: 'box', x: -2.82, z: 0.42, w: 0.5, d: 1.0 },
      { kind: 'circle', x: 2.9, z: -0.9, r: 0.26 },
    ],
    [],
  )
  return (
    <ShopInterior scene="greenhouse" buildingId="greenhouse" look={GREEN_LOOK} colliders={col} interactables={inter}>
      {/* 玻璃牆：大片玻璃＋白色窗格 */}
      <mesh position={[0.05, 1.18, BACK + 0.02]} material={glassMat('#c3e8ea')}><planeGeometry args={[6.1, 1.72]} /></mesh>
      {[0, 1, 2, 3, 4, 5, 6].map((i) => (
        <mesh key={i} position={[-2.75 + i * 0.93, 1.25, BACK + 0.03]} rotation-z={-0.55} material={glassMat('#dcf4f3')}><planeGeometry args={[0.12, 1.2]} /></mesh>
      ))}
      {Array.from({ length: 8 }, (_, i) => <B key={i} s={[0.09, 1.86, 0.1]} p={[-3.05 + i * 0.886, 1.18, BACK + 0.05]} c={MILK} r={0.03} />)}
      {[0.28, 1.2, 2.06].map((y) => <B key={y} s={[6.3, 0.1, 0.12]} p={[0.05, y, BACK + 0.05]} c={MILK} r={0.04} />)}
      {/* 窗下種植床：兩排菜苗和花 */}
      <group position={[-2.68, 0, -1.3]}>
        <B s={[0.95, 0.42, 1.9]} p={[0, 0.21, 0]} c={WOOD} r={0.07} />
        <B s={[0.8, 0.06, 1.74]} p={[0, 0.41, 0]} c="#8a6448" r={0.025} />
        {Array.from({ length: 10 }, (_, i) => {
          const x = i % 2 ? 0.2 : -0.2
          const z = -0.7 + Math.floor(i / 2) * 0.35
          const k = Math.floor(i / 2) % 5
          return (
            <group key={i} position={[x, 0.44, z]}>
              {k === 1 || k === 3
                ? <><Rod p={[0, 0.12, 0]} r={0.016} h={0.24} c="#6fae5a" /><Ball p={[0, 0.28, 0]} r={0.09} s={[1, 0.9, 1]} c={k === 1 ? PINK : '#ffd27a'} /><Ball p={[0.06, 0.08, 0]} r={0.06} s={[1.3, 0.4, 0.8]} c="#7fbf68" /></>
                : <>{[0, 1, 2, 3].map((n) => <Ball key={n} p={[Math.cos(n * 1.57 + i) * 0.07, 0.07, Math.sin(n * 1.57 + i) * 0.07]} r={0.08} s={[1, 0.8, 1]} c={k === 2 ? '#a9d97e' : '#7fbf68'} />)}<Ball p={[0, 0.12, 0]} r={0.065} c="#cbeaa0" /></>}
            </group>
          )
        })}
      </group>
      {/* 三層階梯菜苗架 */}
      <group position={[-0.65, 0, -2.0]}>
        {[0, 1, 2].map((t) => (
          <group key={t}>
            <B s={[1.9, 0.09, 0.32]} p={[0, 0.24 + t * 0.3, 0.27 - t * 0.27]} c={MILK} />
            {[-0.86, 0.86].map((x) => <B key={x} s={[0.09, 0.24 + t * 0.3, 0.12]} p={[x, 0.12 + t * 0.15, 0.27 - t * 0.27]} c={SPROUT} />)}
            {[0, 1, 2, 3].map((i) => <VegPot key={i} x={-0.66 + i * 0.44} y={0.28 + t * 0.3} z={0.27 - t * 0.27} s={0.85} seed={t * 3 + i * 2 + t} />)}
          </group>
        ))}
      </group>
      {/* 工作櫃台：澆水壺、種子袋、小鏟子 */}
      <ClayCounter x={1.85} z={-1.7} w={1.5} d={0.7} body={SPROUT} />
      <group position={[1.42, COUNTER_H + 0.02, -1.68]} rotation-y={0.5}>
        <Puck r={0.15} h={0.25} color="#8fc4e6" b={0.05} />
        <Rod p={[0.22, 0.18, 0]} r={0.03} h={0.01} c="#8fc4e6" />
        <mesh position={[0.22, 0.19, 0]} rotation-z={-0.85} castShadow material={tm('#8fc4e6')}><cylinderGeometry args={[0.028, 0.045, 0.3, 12]} /></mesh>
        <mesh position={[0.35, 0.3, 0]} rotation-z={-0.85} castShadow material={tm('#7ab0d4')}><cylinderGeometry args={[0.075, 0.035, 0.07, 14]} /></mesh>
        <mesh position={[-0.1, 0.2, 0]} castShadow material={tm('#7ab0d4')}><torusGeometry args={[0.12, 0.025, 8, 20]} /></mesh>
      </group>
      {['#f6dc8c', '#f8c9cf', '#cfe8f4'].map((c, i) => (
        <group key={c} position={[1.88 + i * 0.22, COUNTER_H + 0.14, -1.78 + i * 0.05]} rotation={[-0.15, 0.1, 0]}>
          <B s={[0.18, 0.25, 0.05]} p={[0, 0, 0]} c={c} r={0.02} />
          <Blob x={0} y={-0.02} r={0.05} color={['#f58b45', '#ec5a4a', '#6fae5a'][i]} z={0.03} />
        </group>
      ))}
      <B s={[0.06, 0.04, 0.2]} p={[2.05, COUNTER_H + 0.05, -1.5]} c={DARK_WOOD} rot={[0, 1.1, 0]} />
      <B s={[0.12, 0.03, 0.15]} p={[1.9, COUNTER_H + 0.05, -1.43]} c="#c3cdd4" rot={[0, 1.1, 0]} />
      {/* 吊盆 */}
      {[1.3, 1.95, 2.6].map((x, i) => (
        <group key={x} position={[x, 1.42 - (i % 2) * 0.12, -2.22]}>
          <Rod p={[0, 0.42, 0]} r={0.012} h={0.6} c={DARK_WOOD} />
          <Ball p={[0, 0.06, 0]} r={0.15} s={[1, 0.7, 1]} c={[TERRA, MILK, '#8fc4e6'][i]} />
          <Ball p={[0, 0.16, 0]} r={0.17} s={[1, 0.6, 1]} c="#7fbf68" />
          {[0, 1, 2, 3, 4].map((k) => <Ball key={k} p={[Math.cos(k * 1.26) * 0.16, 0.08 - (k % 3) * 0.08, Math.sin(k * 1.26) * 0.14]} r={0.05} s={[0.9, 1.3, 0.9]} c={k % 2 ? '#a6d88e' : '#6fae5a'} />)}
          <Ball p={[0.05, 0.25, 0.08]} r={0.05} c={BLOOMS[i]} />
          <Ball p={[-0.08, 0.23, 0.08]} r={0.045} c={BLOOMS[i]} />
        </group>
      ))}
      <ClayBench x={-2.82} z={0.42} w={1.0} rot={Math.PI / 2} seat={WOOD} legs={SPROUT} />
      <ClayPlant x={2.9} z={-0.9} pot={TERRA} leaf="#7fbf6a" s={1.1} />
    </ShopInterior>
  )
}

// =====================================================================
// 阿漁釣具店｜海水藍綠＋漂流木
// =====================================================================
const SEA = '#7fbfb4'
const TACKLE_LOOK: ShopLook = { wall: '#d3e8e4', mat: SEA, dome: { x: 1.65, glass: '#a9d3f2', frame: CREAM } }

function FishEmblem() {
  return (
    <group rotation-z={0.12}>
      <Blob x={0.06} y={0} r={0.32} color="#f2907c" sx={1.35} flat={0.4} />
      <Blob x={-0.45} y={0.12} r={0.15} color="#f2907c" sx={1.2} flat={0.35} />
      <Blob x={-0.45} y={-0.12} r={0.15} color="#f2907c" sx={1.2} flat={0.35} />
      <Blob x={0.12} y={-0.08} r={0.22} color="#fbd3c2" sx={1.35} flat={0.4} z={0.09} />
      <Blob x={0.29} y={0.08} r={0.05} color="#4a3a34" z={0.15} />
      <Blob x={0.03} y={0.28} r={0.12} color="#e0755f" sx={1.4} flat={0.4} />
    </group>
  )
}
/** 紅白浮標 */
function Float({ x, y, z, s = 1, c = POST_RED }: { x: number; y: number; z: number; s?: number; c?: string }) {
  return (
    <group position={[x, y, z]} scale={s}>
      <Ball p={[0, 0.07, 0]} r={0.075} c={MILK} />
      <Ball p={[0, 0.1, 0]} r={0.07} c={c} />
      <Rod p={[0, 0.2, 0]} r={0.012} h={0.1} c={c} />
    </group>
  )
}
/** 捕蟲網 */
function Net({ x, h, c }: { x: number; h: number; c: string }) {
  return (
    <group position-x={x}>
      <Rod p={[0, h / 2, 0]} r={0.025} h={h} c={WOOD} />
      <mesh position={[0, h + 0.16, 0]} castShadow material={tm(c)}><torusGeometry args={[0.17, 0.022, 8, 26]} /></mesh>
      <mesh position={[0, h + 0.16, 0.02]} rotation-x={Math.PI / 2} material={tm('#f4fbf8')}><coneGeometry args={[0.16, 0.2, 18, 1, true]} /></mesh>
    </group>
  )
}
function WoodBoat() {
  const hull = useMemo(() => {
    const s = new THREE.Shape()
    s.moveTo(0, 0.72)
    s.quadraticCurveTo(0.34, 0.3, 0.3, -0.5)
    s.lineTo(-0.3, -0.5)
    s.quadraticCurveTo(-0.34, 0.3, 0, 0.72)
    const inner = new THREE.Path()
    inner.moveTo(0, 0.56)
    inner.quadraticCurveTo(0.25, 0.24, 0.22, -0.42)
    inner.lineTo(-0.22, -0.42)
    inner.quadraticCurveTo(-0.25, 0.24, 0, 0.56)
    const base = s.clone()
    s.holes.push(inner)
    const opt = { bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 3, curveSegments: 18 }
    const rim = new THREE.ExtrudeGeometry(s, { depth: 0.24, ...opt })
    const floor = new THREE.ExtrudeGeometry(base, { depth: 0.04, ...opt })
    for (const g of [rim, floor]) g.rotateX(-Math.PI / 2)
    return { rim, floor }
  }, [])
  return (
    <group>
      <mesh geometry={hull.floor} position-y={0.05} castShadow material={tm(DARK_WOOD)} />
      <mesh geometry={hull.rim} position-y={0.08} castShadow material={tm('#f2a88e')} />
      {[-0.08, 0.24].map((z) => <B key={z} s={[0.5, 0.04, 0.13]} p={[0, 0.28, z]} c="#e8c08a" r={0.016} />)}
      <group position={[0.1, 0.37, 0.05]} rotation={[0.05, 0.5, 0]}>
        <Rod p={[0, 0, 0]} r={0.022} h={0.95} c={WOOD} axis="z" />
        <B s={[0.13, 0.025, 0.25]} p={[0, 0, 0.52]} c={WOOD} r={0.01} />
      </group>
    </group>
  )
}

const TANK_FISH = [...RIVER_FISH_IDS.slice(0, 3), ...SEA_FISH_IDS.slice(0, 2)]

export function TackleScene() {
  const shop = open({ kind: 'shop', shopId: 'tackle' })
  const inter = useMemo<Interactable[]>(
    () => [
      { id: 'tk-rods', label: '看看釣竿與捕蟲網', pos: { x: -1.0, z: -1.6 }, r: 1.0, area: [{ kind: 'box', x: -1.05, z: -2.25, w: 2.0, d: 0.45 }], action: shop },
      { id: 'tk-tank', label: '看看水族箱', pos: { x: -2.0, z: -1.0 }, r: 1.0, area: [{ kind: 'box', x: -2.75, z: -1.05, w: 0.85, d: 1.6 }], action: () => say('水族箱', '水族箱裡游著阿漁今天釣到的魚。「想賣魚或蟲，跟我說一聲就好。」') },
    ],
    [shop],
  )
  const col = useMemo<Collider[]>(
    () => [
      { kind: 'box', x: -1.05, z: -2.25, w: 2.0, d: 0.45 },
      { kind: 'box', x: -2.75, z: -1.05, w: 0.85, d: 1.6 },
      { kind: 'circle', x: 0.35, z: -2.12, r: 0.3 },
      { kind: 'box', x: 1.65, z: -1.7, w: 1.6, d: 0.8 },
      { kind: 'circle', x: -2.5, z: 0.7, r: 0.5 },
    ],
    [],
  )
  return (
    <ShopInterior
      scene="tackle"
      buildingId="tackle"
      look={TACKLE_LOOK}
      colliders={col}
      interactables={inter}
      live={<group position={[-2.75, 0.44, -1.05]} rotation-y={Math.PI / 2}><FishTank fish={TANK_FISH} w={1.45} h={0.7} d={0.66} s={0.62} /></group>}
    >
      <WallLogo x={1.8} y={1.5} s={0.72}>
        <FishEmblem />
      </WallLogo>
      {/* 釣竿架與捕蟲網 */}
      <group position={[-1.05, 0, -2.25]}>
        <B s={[1.95, 0.2, 0.4]} p={[0, 0.1, 0]} c={DARK_WOOD} r={0.06} />
        <B s={[1.95, 0.1, 0.16]} p={[0, 0.82, -0.12]} c={DARK_WOOD} />
        {['#f2907c', '#7fb3dc', '#f2c35c', SEA].map((c, i) => (
          <group key={c} position={[-0.8 + i * 0.27, 0.16, 0]} rotation-x={-0.06}>
            <mesh position-y={0.9} castShadow material={tm(c)}><cylinderGeometry args={[0.012, 0.028, 1.8, 10]} /></mesh>
            <Rod p={[0, 0.18, 0]} r={0.045} h={0.36} c={DARK_WOOD} />
            <Rod p={[0, 0.44, 0.07]} r={0.075} h={0.06} c="#c3cdd4" axis="x" />
            <Ball p={[0.06, 0.44, 0.07]} r={0.03} c={MILK} />
          </group>
        ))}
        <Net x={0.38} h={1.2} c="#9fcf86" />
        <Net x={0.76} h={1.0} c="#f2c35c" />
      </group>
      {/* 窗下水族箱 */}
      <B s={[0.85, 0.44, 1.6]} p={[-2.75, 0.22, -1.05]} c={DARK_WOOD} r={0.07} />
      <group position={[-2.75, 0.44, -1.05]} rotation-y={Math.PI / 2}><TankDecor w={1.45} h={0.7} d={0.66} frame={SEA} /></group>
      {/* 木桶裡的浮球 */}
      <group position={[0.35, 0, -2.12]}>
        <Puck r={0.28} h={0.5} color={WOOD} b={0.06} />
        {[0.12, 0.38].map((y) => <Puck key={y} r={0.293} h={0.06} y={y} color="#8a7a6c" b={0.02} />)}
        <Float x={-0.1} y={0.46} z={0.05} s={1.35} />
        <Float x={0.12} y={0.46} z={0.06} s={1.25} c="#7fb3dc" />
        <Float x={0.02} y={0.48} z={-0.1} s={1.3} c="#f2c35c" />
      </group>
      {/* 魚拓 */}
      {[[0.35, 1.45, '#6f8fa8']].map(([x, y, c]) => (
        <OnBackWall key={x} x={x as number} y={y as number}>
          <B s={[0.78, 0.52, 0.05]} p={[0, 0, 0]} c={WOOD} />
          <B s={[0.66, 0.4, 0.03]} p={[0, 0, 0.025]} c={MILK} r={0.012} />
          <Ball p={[0.04, 0, 0.045]} r={0.13} s={[1.35, 0.72, 0.12]} c={c as string} />
          <Ball p={[-0.18, 0, 0.045]} r={0.085} s={[0.7, 1, 0.15]} c={c as string} />
          <Ball p={[0.14, 0.025, 0.065]} r={0.016} c={MILK} />
        </OnBackWall>
      ))}
      {/* 櫃台：釣具盒、魚線捲、浮標 */}
      <ClayCounter x={1.65} z={-1.7} w={1.5} d={0.7} body={SEA} />
      <group position={[1.32, COUNTER_H + 0.02, -1.68]}>
        <B s={[0.52, 0.13, 0.34]} p={[0, 0.065, 0]} c="#f2907c" />
        <B s={[0.46, 0.02, 0.28]} p={[0, 0.13, 0]} c="#fbe3d2" r={0.008} />
        <B s={[0.52, 0.32, 0.05]} p={[0, 0.27, -0.18]} c="#f2907c" rot={[-0.25, 0, 0]} />
        {['#7fb3dc', '#f2c35c', '#9fcf86', '#b99be0', POST_RED, '#7fb3dc'].map((c, i) => <Ball key={i} p={[-0.15 + (i % 3) * 0.15, 0.155, i < 3 ? -0.06 : 0.07]} r={0.035} s={[1.5, 0.8, 0.8]} c={c} />)}
      </group>
      {['#9fcf86', '#7fb3dc'].map((c, i) => (
        <group key={c} position={[1.82 + i * 0.02, COUNTER_H + 0.03 + i * 0.13, -1.7]}>
          <Puck r={0.11} h={0.03} color={MILK} b={0.01} /><Puck r={0.08} h={0.12} color={c} b={0.01} /><Puck r={0.11} h={0.03} y={0.1} color={MILK} b={0.01} />
        </group>
      ))}
      <Float x={2.12} y={COUNTER_H + 0.02} z={-1.6} />
      {/* 小木船 */}
      <group position={[-2.5, 0, 0.7]} rotation-y={0.75} scale={0.9}><WoodBoat /></group>
    </ShopInterior>
  )
}
