import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { BUG_COLOR, BUG_SIZE, COLLECTIBLE_BUGS, RIVER_FISH_IDS, SEA_FISH_IDS, FISH_COLOR, fishSize } from '../../data/nature'
import { RoundedBox } from '@react-three/drei'
import { CatModel } from '../../cat/CatModel'
import { useGame } from '../../store/game'
import { useUi } from '../../store/ui'
import { ITEMS } from '../../data/items'
import { FurnitureModel } from '../home/FurnitureModel'
import { Sign, tm } from '../common/Props'
import { glowMats } from '../common/SceneLighting'
import { sfx } from '../../systems/audio'
import type { Collider, Interactable } from '../common/types'
import { Counter, Mug, Pot, RoundTable, Shelf, Stool } from './Furnishings'
import { Interior } from './Interior'
import { MAX_ENERGY } from '../../store/game'

const open = (m: Parameters<ReturnType<typeof useUi.getState>['setModal']>[0]) => () => useUi.getState().setModal(m)

/** 店員櫃台：櫃台 + 後面踏台（店員站在 z=-2.6、高 0.5） */
function ShopCounter({ x = 0, w = 3, color = '#a8724e', top = '#f1e2c8', step = '#8a5a44' }: { x?: number; w?: number; color?: string; top?: string; step?: string }) {
  return (
    <>
      <Counter x={x} z={-1.9} w={w} color={color} top={top} />
      <RoundedBox args={[1.2, 0.5, 0.9]} radius={0.05} position={[x, 0.25, -2.75]} material={tm(step)} />
    </>
  )
}
function counterColliders(x = 0, w = 3): Collider[] {
  return [
    { kind: 'box', x, z: -1.9, w: w + 0.1, d: 1.0 },
    { kind: 'box', x, z: -3.2, w: w + 0.6, d: 1.6 },
  ]
}

// ---------------- 家具店 ----------------
export function FurnitureStoreScene() {
  const inter = useMemo<Interactable[]>(
    () => [
      { id: 'fs-show1', label: '看看展示的家具', pos: { x: -2.6, z: 0.4 }, r: 1.6, action: open({ kind: 'catalog', store: true }) },
      { id: 'fs-show2', label: '看看展示的家具', pos: { x: -2.6, z: 2.8 }, r: 1.3, action: open({ kind: 'catalog', store: true }) },
    ],
    [],
  )
  const col = useMemo<Collider[]>(
    () => [...counterColliders(3, 2.4), { kind: 'box', x: -3.4, z: -0.6, w: 2, d: 2 }, { kind: 'box', x: -3.4, z: 1.8, w: 2, d: 1 }, { kind: 'circle', x: -1, z: -3.3, r: 0.5 }, { kind: 'box', x: -3.4, z: 3.2, w: 1, d: 1 }],
    [],
  )
  return (
    <Interior scene="furniture" buildingId="furniture" wall="#efe6d6" floor="#b98a62" trim="#6a5040" windows={[-2.5]} colliders={col} interactables={inter}>
      <ShopCounter x={3} w={2.4} color="#7a9a5a" />
      <Sign text="木木家具" bg="#6a5040" fg="#fff1d6" position={[2.5, 2.5, -3.88]} width={2.2} />
      <group position={[-3.4, 0, -0.6]}><FurnitureModel type="bed" /></group>
      <group position={[-3.4, 0, 1.8]}><FurnitureModel type="sofa" /></group>
      <group position={[-1, 0, -3.3]}><FurnitureModel type="tower" /></group>
      <group position={[-3.4, 0, 3.2]}><FurnitureModel type="lamp" /></group>
      <group position={[-2, 0, -0.6]}><FurnitureModel type="plant" /></group>
      <group position={[0.8, 0, 2.2]}><FurnitureModel type="rug" /></group>
      <group position={[0.8, 0, 2.2]}><FurnitureModel type="table" /></group>
      <Pot x={4.4} z={3.3} />
    </Interior>
  )
}

// ---------------- 服飾店 ----------------
const MANNEQUIN_A = { breed: 'mix' as const, pattern: 'solid' as const, color1: '#e8e2d6', color2: '#e8e2d6', eye: '#9aa0a8' }
export function BoutiqueScene() {
  const inter = useMemo<Interactable[]>(
    () => [
      { id: 'bq-mirror', label: '照鏡子換裝', pos: { x: 3.6, z: 1.6 }, r: 1.3, action: open({ kind: 'bag' }) },
      { id: 'bq-rack', label: '看看帽子架', pos: { x: -3.2, z: 0.6 }, r: 1.5, action: open({ kind: 'shop', shopId: 'boutique' }) },
    ],
    [],
  )
  const col = useMemo<Collider[]>(() => [...counterColliders(0), { kind: 'circle', x: -3.8, z: -0.6, r: 0.5 }, { kind: 'circle', x: -3.8, z: 1.8, r: 0.5 }, { kind: 'circle', x: 2.6, z: -0.4, r: 0.5 }, { kind: 'box', x: 4.6, z: 1.6, w: 0.4, d: 1.4 }], [])
  return (
    <Interior scene="boutique" buildingId="boutique" wall="#fbeef0" floor="#e8d6c8" trim="#a85a74" windows={[-3]} colliders={col} interactables={inter}>
      <ShopCounter color="#d97a9a" top="#fff6f8" step="#a85a74" />
      <Sign text="妮妮服飾" bg="#d97a9a" fg="#ffffff" position={[0, 2.5, -3.88]} width={2.2} />
      {/* 展示用的貓模特兒 */}
      {[
        { x: -3.8, z: -0.6, wear: { hat: 'hatStraw', neck: 'neckBandana' } },
        { x: -3.8, z: 1.8, wear: { hat: 'hatCrown', face: 'faceSunglasses' } },
        { x: 2.6, z: -0.4, wear: { hat: 'hatSanta', neck: 'neckBell' } },
      ].map((m, i) => (
        <group key={i} position={[m.x, 0.25, m.z]} rotation-y={m.x < 0 ? 0.6 : -0.6} userData={{ noMerge: true }}>
          <mesh position-y={-0.12} material={tm('#f2c0cf')}>
            <cylinderGeometry args={[0.45, 0.5, 0.25, 20]} />
          </mesh>
          <CatModel look={MANNEQUIN_A} wear={m.wear} />
        </group>
      ))}
      {/* 鏡子 */}
      <group position={[4.85, 0, 1.6]} rotation-y={-Math.PI / 2}>
        <RoundedBox args={[1.2, 2, 0.1]} radius={0.08} position-y={1.1} material={tm('#d9b48a')} />
        <mesh position={[0, 1.1, 0.06]} material={glowMats.fountain}>
          <planeGeometry args={[1, 1.8]} />
        </mesh>
      </group>
      <Pot x={4.4} z={-3.3} />
    </Interior>
  )
}

// ---------------- 食堂 ----------------
const PRODUCE = ['#8fd06b', '#e86b5a', '#f2b84b', '#f7f0e0', '#c98df0', '#6bb2e8']
export function SupermarketScene() {
  const shop = open({ kind: 'shop', shopId: 'supermarket' })
  const inter = useMemo<Interactable[]>(
    () => [
      { id: 'sm-a', label: '逛食材區', pos: { x: -2.4, z: 0.2 }, r: 1.5, action: shop },
      { id: 'sm-b', label: '逛生鮮冷藏', pos: { x: 0, z: -2.6 }, r: 1.3, action: shop },
    ],
    [shop],
  )
  const col = useMemo<Collider[]>(
    () => [
      { kind: 'box', x: -3.7, z: 0.2, w: 0.7, d: 2.5 }, { kind: 'box', x: -1.1, z: 0.2, w: 0.7, d: 2.5 },
      { kind: 'box', x: 0, z: -3.6, w: 7, d: 0.9 }, { kind: 'box', x: 3.2, z: 0.6, w: 2.4, d: 0.9 }, { kind: 'box', x: 3.2, z: -0.5, w: 2.8, d: 1.2 },
    ],
    [],
  )
  return (
    <Interior scene="supermarket" buildingId="supermarket" wall="#fff8e6" floor="#e4dcc8" trim="#b07a2a" colliders={col} interactables={inter}>
      <RoundedBox args={[7, 1.2, 0.8]} radius={0.06} position={[0, 0.6, -3.6]} castShadow material={tm('#d9e2e8')} />
      {Array.from({ length: 12 }, (_, i) => (
        <mesh key={i} position={[-3 + i * 0.55, 1.28, -3.55]} material={tm(PRODUCE[i % PRODUCE.length])}>
          <sphereGeometry args={[0.18, 10, 8]} />
        </mesh>
      ))}
      <Sign text="新鮮食材" bg="#e8a03a" fg="#ffffff" position={[0, 2.4, -3.88]} width={2.2} />
      <Shelf x={-3.7} z={0.2} colors={PRODUCE} rot={Math.PI / 2} />
      <Shelf x={-1.1} z={0.2} colors={[...PRODUCE].reverse()} rot={-Math.PI / 2} />
      <Counter x={3.2} z={0.6} w={2.3} color="#e8a03a" top="#fff8e6" />
      <RoundedBox args={[1.2, 0.5, 0.9]} radius={0.05} position={[3.2, 0.25, -0.4]} material={tm('#b07a2a')} />
      {/* 購物車 */}
      <group position={[1.4, 0, 2.8]}>
        <RoundedBox args={[0.8, 0.5, 0.5]} radius={0.04} position-y={0.6} material={tm('#c9cfd6')} />
        {[-0.3, 0.3].map((x) => (
          <mesh key={x} position={[x, 0.1, 0]} rotation-z={Math.PI / 2} material={tm('#3a3a3a')}>
            <cylinderGeometry args={[0.08, 0.08, 0.05, 10]} />
          </mesh>
        ))}
      </group>
    </Interior>
  )
}

// ---------------- 郵局 ----------------
export function PostScene() {
  const inter = useMemo<Interactable[]>(() => [{ id: 'po-box', label: '寄信', pos: { x: -3.6, z: 0.6 }, r: 1.3, action: open({ kind: 'post' }) }], [])
  const col = useMemo<Collider[]>(() => [...counterColliders(0), { kind: 'circle', x: -4.2, z: 0.6, r: 0.45 }, { kind: 'box', x: 3.8, z: 1, w: 1.4, d: 1.4 }], [])
  return (
    <Interior scene="post" buildingId="post" wall="#fff4e0" floor="#c9b49a" trim="#9a3a36" windows={[3]} colliders={col} interactables={inter}>
      <ShopCounter color="#d9534f" top="#fff4e0" step="#9a3a36" />
      {/* 信箱格 */}
      {Array.from({ length: 12 }, (_, i) => (
        <RoundedBox key={i} args={[0.5, 0.4, 0.2]} radius={0.03} position={[-1.4 + (i % 6) * 0.56, 1.5 + Math.floor(i / 6) * 0.46, -3.88]} material={tm(i % 2 ? '#e8d6b0' : '#d9c39a')} />
      ))}
      <Sign text="郵局" bg="#d9534f" fg="#ffffff" position={[0, 2.65, -3.88]} width={1.6} />
      {/* 郵筒 */}
      <group position={[-4.2, 0, 0.6]}>
        <mesh position-y={0.6} castShadow material={tm('#d9534f')}>
          <cylinderGeometry args={[0.32, 0.32, 1.2, 16]} />
        </mesh>
        <mesh position-y={1.25} material={tm('#d9534f')}>
          <sphereGeometry args={[0.32, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2]} />
        </mesh>
      </group>
      {/* 包裹 */}
      {[[3.5, 0.6, 0.3], [4.1, 1.2, 0.25], [3.7, 1.4, 0.2]].map(([x, z, s], i) => (
        <RoundedBox key={i} args={[s * 2.4, s * 2, s * 2]} radius={0.02} position={[x, s, z]} castShadow material={tm('#d2a468')} />
      ))}
    </Interior>
  )
}

// ---------------- 圖書館 ----------------
const BOOKS = ['#e86b5a', '#6bb2e8', '#f2b84b', '#8fd06b', '#c98df0', '#f7f0e0', '#8a5a3c']
export function LibraryScene() {
  const read = open({ kind: 'library' })
  const inter = useMemo<Interactable[]>(
    () => [
      { id: 'lb-shelf1', label: '找書來讀', pos: { x: 1.5, z: -2.6 }, r: 1.4, action: read },
      { id: 'lb-shelf2', label: '找書來讀', pos: { x: -3.8, z: 1 }, r: 1.4, action: read },
    ],
    [read],
  )
  const col = useMemo<Collider[]>(
    () => [
      { kind: 'box', x: -2.5, z: -1.9, w: 3.1, d: 1.0 }, { kind: 'box', x: -2.5, z: -3.2, w: 3.6, d: 1.6 },
      { kind: 'box', x: 2, z: -3.6, w: 5, d: 0.7 }, { kind: 'box', x: -4.6, z: 1, w: 0.7, d: 3 },
      { kind: 'circle', x: 2.5, z: 1, r: 0.6 },
    ],
    [],
  )
  return (
    <Interior scene="library" buildingId="library" wall="#e6dccb" floor="#8f6446" trim="#4a4a5a" windows={[]} colliders={col} interactables={inter}>
      <Counter x={-2.5} z={-1.9} w={3} color="#5a6a8a" top="#e6dccb" />
      <RoundedBox args={[1.2, 0.5, 0.9]} radius={0.05} position={[-2.5, 0.25, -2.75]} material={tm('#4a4a5a')} />
      <Shelf x={0.8} z={-3.6} w={2.4} h={2.4} colors={BOOKS} />
      <Shelf x={3.3} z={-3.6} w={2.4} h={2.4} colors={[...BOOKS].reverse()} />
      <Shelf x={-4.6} z={1} w={2.8} h={2.2} colors={BOOKS} rot={Math.PI / 2} />
      <RoundTable x={2.5} z={1} color="#c9935e" />
      <Stool x={1.7} z={1} color="#5a6a8a" />
      <Stool x={3.3} z={1} color="#5a6a8a" />
      <Mug x={2.3} y={0.78} z={0.9} />
      <Sign text="安靜閱讀" bg="#4a4a5a" fg="#f0e6d0" position={[-2.5, 2.4, -3.88]} width={1.8} />
      <Pot x={4.4} z={3.2} />
    </Interior>
  )
}

// ---------------- 美容沙龍 ----------------
export function SalonScene() {
  const inter = useMemo<Interactable[]>(() => [{ id: 'sl-chair', label: '坐上美容椅', pos: { x: -2.6, z: 0.6 }, r: 1.3, action: open({ kind: 'salon' }) }], [])
  const col = useMemo<Collider[]>(() => [...counterColliders(0), { kind: 'circle', x: -2.6, z: -0.4, r: 0.5 }, { kind: 'circle', x: 2.6, z: -0.4, r: 0.5 }], [])
  return (
    <Interior scene="salon" buildingId="salon" wall="#e8f2f0" floor="#f4f0ea" trim="#3a8070" windows={[3.4]} colliders={col} interactables={inter}>
      <ShopCounter color="#5ab0a0" top="#ffffff" step="#3a8070" />
      <Sign text="剪剪沙龍" bg="#3a8070" fg="#ffffff" position={[0, 2.5, -3.88]} width={2.2} />
      {[-2.6, 2.6].map((x) => (
        <group key={x} position={[x, 0, -0.4]}>
          <mesh position-y={0.2} material={tm('#5a5a5a')}>
            <cylinderGeometry args={[0.1, 0.3, 0.4, 12]} />
          </mesh>
          <RoundedBox args={[0.8, 0.25, 0.7]} radius={0.08} position-y={0.5} material={tm('#5ab0a0')} />
          <RoundedBox args={[0.8, 0.7, 0.15]} radius={0.06} position={[0, 0.9, -0.3]} material={tm('#5ab0a0')} />
        </group>
      ))}
      {[-2.6, 2.6].map((x) => (
        <group key={x} position={[x, 1.5, -3.88]}>
          <RoundedBox args={[1.1, 1.4, 0.06]} radius={0.1} material={tm('#d9b48a')} />
          <mesh position-z={0.04} material={glowMats.fountain}>
            <planeGeometry args={[0.9, 1.2]} />
          </mesh>
        </group>
      ))}
      <Pot x={4.4} z={3.2} />
    </Interior>
  )
}

// ---------------- 鎮公所 ----------------
export function TownhallScene() {
  const inter = useMemo<Interactable[]>(() => [{ id: 'th-board', label: '看佈告欄', pos: { x: -3.4, z: -2.4 }, r: 1.4, action: open({ kind: 'townhall' }) }], [])
  const col = useMemo<Collider[]>(() => [...counterColliders(0), { kind: 'box', x: -3.4, z: -3.7, w: 2.2, d: 0.4 }], [])
  return (
    <Interior scene="townhall" buildingId="townhall" wall="#f2ead8" floor="#b98a62" trim="#3a5a44" windows={[3.2]} colliders={col} interactables={inter}>
      <ShopCounter color="#4a7a5a" top="#f2ead8" step="#3a5a44" />
      <Sign text="貓咪小鎮 鎮公所" bg="#3a5a44" fg="#fff6e0" position={[0, 2.55, -3.88]} width={2.6} />
      {/* 佈告欄 */}
      <group position={[-3.4, 0, -3.8]}>
        <RoundedBox args={[2.2, 1.4, 0.1]} radius={0.05} position-y={1.5} material={tm('#b07a4a')} />
        {[[-0.6, 1.7, '#fff6e0'], [0.1, 1.55, '#ffe7b0'], [0.7, 1.75, '#d8f0e0'], [-0.3, 1.2, '#f6d8d2'], [0.5, 1.15, '#fff6e0']].map(([x, y, c], i) => (
          <mesh key={i} position={[x as number, y as number, 0.07]} rotation-z={(i - 2) * 0.06} material={tm(c as string)}>
            <planeGeometry args={[0.45, 0.4]} />
          </mesh>
        ))}
      </group>
      {/* 旗子 */}
      {[3, 4.2].map((x, i) => (
        <group key={x} position={[x, 0, -3.4]}>
          <mesh position-y={1.1} material={tm('#8a6a4a')}>
            <cylinderGeometry args={[0.03, 0.03, 2.2, 6]} />
          </mesh>
          <mesh position={[0.3, 1.9, 0]} material={tm(i ? '#f2b84b' : '#5aa0c8')}>
            <planeGeometry args={[0.6, 0.4]} />
          </mesh>
        </group>
      ))}
      <Pot x={-4.4} z={3.2} />
      <Pot x={4.4} z={3.2} />
    </Interior>
  )
}

// ---------------- 博物館 ----------------
/** 水族箱裡的魚會游來游去 */
function Aquarium({ fish }: { fish: string[] }) {
  const refs = useRef<(THREE.Group | null)[]>([])
  const seeds = useMemo(() => fish.map((_, i) => ({ y: 0.84 + ((i * 37) % 8) * 0.1, sp: 0.25 + ((i * 13) % 7) * 0.05, ph: i * 2.4, x: ((i * 29) % 5 - 2) * 0.12 })), [fish])
  useFrame((st) => {
    const t = st.clock.elapsedTime
    seeds.forEach((s, i) => {
      const g = refs.current[i]
      if (!g) return
      const z = Math.sin(t * s.sp + s.ph) * 1.5
      g.position.set(-4.3 + s.x, s.y + Math.sin(t * 1.3 + s.ph) * 0.03, 0.6 + z)
      g.rotation.y = Math.cos(t * s.sp + s.ph) > 0 ? 0 : Math.PI
    })
  })
  return (
    <>
      {fish.map((id, i) => {
        // 收藏越多魚畫得越小，滿缸時才不會全部黏在一起
        const sc = (0.6 + fishSize(id) * 0.15) * Math.min(1, Math.max(0.5, Math.sqrt(9 / fish.length)))
        return (
          <group key={id} ref={(r) => void (refs.current[i] = r)} scale={sc}>
            <mesh material={tm(FISH_COLOR[id] ?? '#ccc')} scale={[0.55, 0.6, 1]}>
              <sphereGeometry args={[0.2, 10, 8]} />
            </mesh>
            <mesh position-z={-0.24} rotation-x={Math.PI / 2} material={tm(FISH_COLOR[id] ?? '#ccc')} scale={[1, 1, 0.3]}>
              <coneGeometry args={[0.12, 0.16, 4]} />
            </mesh>
          </group>
        )
      })}
    </>
  )
}

/** 昆蟲標本：依顏色和大小排在標本櫃上 */
function SpecimenBoard({ bugs }: { bugs: string[] }) {
  return (
    <group position={[4.3, 0.92, 0.6]}>
      {bugs.map((id, i) => {
        const c = BUG_COLOR[id] ?? '#fff'
        const s = (BUG_SIZE[id] ?? 1) * 0.9
        const z = -1.6 + (i % 10) * 0.35
        const x = i < 10 ? -0.18 : 0.18
        return (
          <group key={id} position={[x, 0, z]} scale={s}>
            <mesh rotation-x={-Math.PI / 2} position-y={0.005} material={tm('#e8dcc4')}>
              <planeGeometry args={[0.3, 0.3]} />
            </mesh>
            <mesh position-y={0.02} material={tm('#3a2e28')} scale={[0.3, 0.3, 1]}>
              <sphereGeometry args={[0.06, 6, 5]} />
            </mesh>
            {[-1, 1].map((k) => (
              <mesh key={k} position={[k * 0.06, 0.015, 0]} rotation-x={-Math.PI / 2} material={tm(c)} scale={[1, 0.7, 1]}>
                <circleGeometry args={[0.065, 10]} />
              </mesh>
            ))}
          </group>
        )
      })}
    </group>
  )
}

export function MuseumScene() {
  const museum = useGame((s) => s.museum)
  const inter = useMemo<Interactable[]>(
    () => [
      { id: 'ms-fish', label: '看魚類展區', pos: { x: -3.2, z: 0.6 }, r: 1.5, action: open({ kind: 'museum', view: true }) },
      { id: 'ms-bug', label: '看昆蟲展區', pos: { x: 3.2, z: 0.6 }, r: 1.5, action: open({ kind: 'museum', view: true }) },
      {
        id: 'ms-plaque',
        label: '看收藏進度',
        pos: { x: 1.9, z: 3 },
        r: 1.4,
        action: () => {
          const m = useGame.getState().museum
          const f = m.filter((id) => RIVER_FISH_IDS.includes(id)).length
          const sea = m.filter((id) => SEA_FISH_IDS.includes(id)).length
          const b = m.filter((id) => COLLECTIBLE_BUGS.includes(id)).length
          useUi.getState().setModal({ kind: 'message', title: '小鎮博物館・收藏進度', text: `🐟 運河的魚 ${f}/${RIVER_FISH_IDS.length}\n🌊 海裡的魚 ${sea}/${SEA_FISH_IDS.length}\n🦋 昆蟲 ${b}/${COLLECTIBLE_BUGS.length}\n\n博士：「每一件收藏都是小鎮的寶物，謝謝你！」` })
        },
      },
    ],
    [],
  )
  const col = useMemo<Collider[]>(() => [...counterColliders(0), { kind: 'box', x: -4.3, z: 0.6, w: 1.0, d: 4 }, { kind: 'box', x: 4.3, z: 0.6, w: 1.0, d: 4 }, { kind: 'box', x: 1.9, z: 2.4, w: 1, d: 0.3 }], [])
  const fish = museum.filter((id) => ITEMS[id]?.cat === 'fish')
  const bugs = museum.filter((id) => ITEMS[id]?.cat === 'bug')
  return (
    <Interior scene="museum" buildingId="museum" wall="#ece6da" floor="#d9d2c5" trim="#6a645a" colliders={col} interactables={inter}>
      <ShopCounter color="#8a8478" top="#ece6da" step="#6a645a" />
      <Sign text="小鎮博物館" bg="#6a645a" fg="#fff6e0" position={[0, 2.55, -3.88]} width={2.2} />
      {/* 水族箱 */}
      <group position={[-4.3, 0, 0.6]}>
        <RoundedBox args={[0.9, 0.7, 3.8]} radius={0.04} position-y={0.35} material={tm('#6a645a')} />
      </group>
      <group userData={{ noMerge: true }}>
        <mesh position={[-4.3, 1.2, 0.6]} renderOrder={2}>
          <boxGeometry args={[0.8, 1, 3.6]} />
          <meshBasicMaterial color="#9fd8ea" transparent opacity={0.35} depthWrite={false} />
        </mesh>
        <Aquarium fish={fish} />
        <SpecimenBoard bugs={bugs} />
      </group>
      {/* 昆蟲標本櫃 */}
      <group position={[4.3, 0, 0.6]}>
        <RoundedBox args={[0.9, 0.9, 3.8]} radius={0.04} position-y={0.45} material={tm('#8a6a4a')} />
        <mesh position-y={0.91} rotation-x={-Math.PI / 2} material={tm('#f7f0e0')}>
          <planeGeometry args={[0.8, 3.6]} />
        </mesh>
      </group>
      {/* 收藏進度的牌子 */}
      <group position={[1.9, 0, 2.4]}>
        <RoundedBox args={[0.9, 1, 0.2]} radius={0.04} position-y={0.5} material={tm('#6a645a')} />
        <mesh position={[0, 0.85, 0.11]} material={tm('#fff6e0')}>
          <planeGeometry args={[0.7, 0.4]} />
        </mesh>
      </group>
      <Pot x={-4.4} z={3.4} s={0.8} />
    </Interior>
  )
}

// ---------------- 花店 ----------------
const say = (title: string, text: string) => useUi.getState().setModal({ kind: 'message', title, text })
function healFull(price: number, title: string, done: string, full: string) {
  return () => {
    const g = useGame.getState()
    if (g.energy >= MAX_ENERGY) return say(title, full)
    if (!g.spend(price)) return say(title, `需要 ${price} 小魚乾，錢好像不太夠……`)
    g.restoreEnergy(MAX_ENERGY)
    sfx('sparkle')
    say(title, done)
  }
}

// ---------------- 照相館 ----------------
export function ClinicScene() {
  const inter = useMemo<Interactable[]>(
    () => [
      { id: 'cl-check', label: '🩺 看診（80 小魚乾，體力回滿）', pos: { x: 2.6, z: 0.6 }, r: 1.4, action: healFull(80, '白白醫生', '白白醫生幫你仔細檢查了一遍，「多休息、多喝水喔。」你覺得全身都充滿力氣了！', '白白醫生看了看你：「你很健康喔！累了再來吧。」') },
      { id: 'cl-shelf', label: '看看保健品', pos: { x: -3.2, z: 0.6 }, r: 1.4, action: open({ kind: 'shop', shopId: 'clinic' }) },
    ],
    [],
  )
  const col = useMemo<Collider[]>(
    () => [...counterColliders(0), { kind: 'box', x: 3.8, z: 0.6, w: 1.6, d: 2.2 }, { kind: 'box', x: -4.3, z: 0.6, w: 0.8, d: 2.6 }, { kind: 'box', x: -2.4, z: 3.1, w: 2.6, d: 0.7 }],
    [],
  )
  return (
    <Interior scene="clinic" buildingId="clinic" wall="#f4fafb" floor="#dbe9ee" trim="#8fc4f0" windows={[-3, 3]} colliders={col} interactables={inter}>
      <ShopCounter color="#9cc9e8" top="#ffffff" step="#6f9cc0" />
      {/* 牆上的粉紅十字 */}
      <RoundedBox args={[0.22, 0.7, 0.06]} radius={0.03} position={[0, 2.5, -3.88]} material={tm('#f08a9a')} />
      <RoundedBox args={[0.7, 0.22, 0.06]} radius={0.03} position={[0, 2.5, -3.88]} material={tm('#f08a9a')} />
      {/* 看診床：白色床墊＋淺藍枕頭＋旁邊的身高尺 */}
      <group position={[3.8, 0, 0.6]}>
        <RoundedBox args={[1.5, 0.6, 2.1]} radius={0.08} position-y={0.3} castShadow material={tm('#dfeef5')} />
        <RoundedBox args={[1.4, 0.15, 2.0]} radius={0.06} position-y={0.66} material={tm('#ffffff')} />
        <RoundedBox args={[0.9, 0.16, 0.5]} radius={0.08} position={[0, 0.8, -0.7]} material={tm('#9cc9e8')} />
      </group>
      <group position={[4.85, 0, -2.4]}>
        <RoundedBox args={[0.08, 2.2, 0.4]} radius={0.03} position-y={1.1} material={tm('#ffffff')} />
        {[0, 1, 2, 3, 4].map((i) => (
          <RoundedBox key={i} args={[0.1, 0.03, 0.3]} radius={0.01} position={[-0.03, 0.4 + i * 0.4, 0]} material={tm('#f08a9a')} />
        ))}
      </group>
      {/* 保健品架 */}
      <Shelf x={-4.3} z={0.6} w={2.4} h={1.6} rot={Math.PI / 2} colors={['#f29aa8', '#ffffff', '#a8e0cc', '#f7d36a']} />
      {/* 候診椅 */}
      <RoundedBox args={[2.4, 0.45, 0.55]} radius={0.08} position={[-2.4, 0.3, 3.1]} material={tm('#9cc9e8')} />
      <RoundedBox args={[2.4, 0.55, 0.12]} radius={0.05} position={[-2.4, 0.75, 3.35]} material={tm('#9cc9e8')} />
      <Pot x={4.4} z={3.3} />
    </Interior>
  )
}

// ---------------- 天文台 ----------------
const BLOOMS = ['#f29aa8', '#ffd27a', '#f6a98a', '#c9a4e8', '#ffffff', '#ec6a7a', '#8fc4f0']
/** 一盆花：陶盆＋葉叢＋幾朵花 */
function FlowerPot({ x, z, y = 0, s = 1, seed = 0 }: { x: number; z: number; y?: number; s?: number; seed?: number }) {
  return (
    <group position={[x, y, z]} scale={s}>
      <mesh position-y={0.17} castShadow material={tm('#e0956c')}>
        <cylinderGeometry args={[0.22, 0.16, 0.34, 14]} />
      </mesh>
      <mesh position-y={0.42} castShadow material={tm('#7fbf68')}>
        <sphereGeometry args={[0.26, 12, 10]} />
      </mesh>
      {[0, 1, 2, 3].map((i) => (
        <mesh key={i} position={[Math.cos(i * 1.7 + seed) * 0.17, 0.56 + (i % 2) * 0.06, Math.sin(i * 1.7 + seed) * 0.17]} material={tm(BLOOMS[(i + seed) % BLOOMS.length])}>
          <sphereGeometry args={[0.09, 10, 8]} />
        </mesh>
      ))}
    </group>
  )
}

function greenhouseRest() {
  const g = useGame.getState()
  if (!g.gatherOnce('gh-rest')) return say('溫室長椅', '今天已經在這裡休息過了。明天再來曬太陽吧。')
  g.restoreEnergy(20)
  sfx('rustle')
  say('溫室長椅', '溫室裡暖洋洋的，花香讓你打了個小盹。體力回復了 20！')
}
export function GreenhouseScene() {
  const inter = useMemo<Interactable[]>(
    () => [
      { id: 'gh-rest', label: '🌞 坐在長椅上曬太陽', pos: { x: -2.4, z: 2.4 }, r: 1.4, action: greenhouseRest },
      { id: 'gh-seeds', label: '看看種子', pos: { x: 3.2, z: 0.4 }, r: 1.4, action: open({ kind: 'shop', shopId: 'greenhouse' }) },
    ],
    [],
  )
  const col = useMemo<Collider[]>(
    () => [...counterColliders(0), { kind: 'box', x: -3.4, z: -0.2, w: 2.4, d: 1.2 }, { kind: 'box', x: 4.1, z: 0.4, w: 1.2, d: 3.2 }, { kind: 'box', x: -2.4, z: 3.3, w: 2.2, d: 0.6 }],
    [],
  )
  return (
    <Interior scene="greenhouse" buildingId="greenhouse" wall="#e9f6ef" floor="#c9b49a" trim="#7fbf68" windows={[-3.5, -1.2, 1.2, 3.5]} colliders={col} interactables={inter}>
      <ShopCounter color="#7fbf68" top="#fffaf0" step="#5f9e5a" />
      {/* 玻璃牆的白色格線 */}
      {Array.from({ length: 9 }, (_, i) => (
        <RoundedBox key={i} args={[0.06, 3, 0.05]} radius={0.02} position={[-4.4 + i * 1.1, 1.5, -3.88]} material={tm('#ffffff')} />
      ))}
      {/* 左邊的大種植床 */}
      <group position={[-3.4, 0, -0.2]}>
        <RoundedBox args={[2.4, 0.5, 1.2]} radius={0.06} position-y={0.25} castShadow material={tm('#c99a74')} />
        <RoundedBox args={[2.2, 0.1, 1.0]} radius={0.04} position-y={0.52} material={tm('#7a5a40')} />
        {Array.from({ length: 8 }, (_, i) => (
          <group key={i} position={[-0.9 + (i % 4) * 0.6, 0.55, i < 4 ? -0.25 : 0.25]}>
            <mesh position-y={0.2} material={tm('#6fae62')}>
              <sphereGeometry args={[0.2, 10, 8]} />
            </mesh>
            <mesh position-y={0.38} material={tm(BLOOMS[i % BLOOMS.length])}>
              <sphereGeometry args={[0.09, 10, 8]} />
            </mesh>
          </group>
        ))}
      </group>
      {/* 右邊的階梯花架 */}
      <group position={[4.1, 0, 0.4]}>
        {[-1.55, 1.55].map((zz) => (
          <RoundedBox key={zz} args={[1.1, 1.3, 0.08]} radius={0.03} position={[0.25, 0.65, zz]} material={tm('#fffaf0')} />
        ))}
        {[0, 1, 2].map((t) => (
          <group key={t}>
            <RoundedBox args={[1.0 - t * 0.2, 0.08, 3.0]} radius={0.03} position={[0.2 * t, 0.35 + t * 0.42, 0]} material={tm('#fffaf0')} />
            {[-1.1, -0.35, 0.4, 1.15].map((zz, i) => (
              <FlowerPot key={i} x={0.2 * t} z={zz} y={0.39 + t * 0.42} s={0.55} seed={t * 4 + i} />
            ))}
          </group>
        ))}
      </group>
      {/* 長椅與吊掛植物 */}
      <RoundedBox args={[2.0, 0.12, 0.5]} radius={0.04} position={[-2.4, 0.48, 3.3]} material={tm('#c99a74')} />
      {[-3.2, -1.6].map((x) => (
        <RoundedBox key={x} args={[0.12, 0.45, 0.4]} radius={0.03} position={[x, 0.22, 3.3]} material={tm('#7a5a40')} />
      ))}
      <Pot x={-4.4} z={2.2} s={1.2} />
      <Pot x={4.4} z={3.3} s={1.1} />
    </Interior>
  )
}

// ---------------- 澡堂 ----------------
/** 池面上緩緩上升、慢慢散掉的熱氣 */
export function TackleScene() {
  const shop = open({ kind: 'shop', shopId: 'tackle' })
  const inter = useMemo<Interactable[]>(
    () => [
      { id: 'tk-rods', label: '看看釣竿與捕蟲網', pos: { x: -3.2, z: 0.6 }, r: 1.4, action: shop },
      { id: 'tk-tank', label: '看看水族箱', pos: { x: 3.2, z: 0.6 }, r: 1.4, action: () => say('水族箱', '水族箱裡游著阿漁今天釣到的魚。「想賣魚或蟲，跟我說一聲就好。」') },
    ],
    [shop],
  )
  const col = useMemo<Collider[]>(
    () => [...counterColliders(0), { kind: 'box', x: -4.4, z: 0.6, w: 0.6, d: 2.8 }, { kind: 'box', x: 4.2, z: 0.6, w: 1.0, d: 2.4 }, { kind: 'box', x: -2.6, z: 3.1, w: 1.6, d: 0.8 }],
    [],
  )
  return (
    <Interior scene="tackle" buildingId="tackle" wall="#ecdcc0" floor="#b98a62" trim="#5f9e8f" windows={[3]} colliders={col} interactables={inter}>
      <ShopCounter color="#5f9e8f" top="#f1e2c8" step="#3f7a6e" />
      {/* 櫃台後方牆上的魚拓 */}
      {[-1.2, 0, 1.2].map((x, i) => (
        <group key={x} position={[x, 2.4, -3.86]}>
          <RoundedBox args={[0.9, 0.55, 0.04]} radius={0.02} material={tm('#fff6e6')} />
          <mesh position-z={0.03} scale={[1.6, 0.7, 0.3]} material={tm(['#6fa8d6', '#e9786a', '#5d6a7a'][i])}>
            <sphereGeometry args={[0.18, 12, 10]} />
          </mesh>
        </group>
      ))}
      {/* 左牆：釣竿架與捕蟲網 */}
      <group position={[-4.5, 0, 0.6]}>
        <RoundedBox args={[0.3, 0.3, 2.8]} radius={0.04} position-y={0.15} material={tm('#8a6448')} />
        {[-1.1, -0.55, 0, 0.55, 1.1].map((z, i) => (
          <mesh key={z} position={[0.05, 1.2, z]} rotation-z={-0.08} material={tm(i === 4 ? '#e9786a' : '#8a6448')}>
            <cylinderGeometry args={[0.025, 0.03, 2.2, 6]} />
          </mesh>
        ))}
        <mesh position={[0.1, 2.3, 1.1]} rotation-y={Math.PI / 2} material={tm('#ffffff')}>
          <torusGeometry args={[0.2, 0.02, 6, 20]} />
        </mesh>
      </group>
      {/* 右邊：水族箱 */}
      <group position={[4.2, 0, 0.6]}>
        <RoundedBox args={[0.9, 0.8, 2.2]} radius={0.05} position-y={0.4} material={tm('#8a6448')} />
        <mesh position-y={1.25} material={glowMats.fountain}>
          <boxGeometry args={[0.8, 0.9, 2.1]} />
        </mesh>
        {[0, 1, 2].map((i) => (
          <mesh key={i} position={[0, 1.1 + i * 0.18, -0.6 + i * 0.6]} scale={[0.5, 0.7, 1.5]} material={tm(['#e9786a', '#f2c94c', '#ffffff'][i])}>
            <sphereGeometry args={[0.12, 10, 8]} />
          </mesh>
        ))}
      </group>
      {/* 門口的木箱與蟲籠 */}
      <RoundedBox args={[1.4, 0.6, 0.7]} radius={0.04} position={[-2.6, 0.3, 3.1]} material={tm('#c99a74')} />
      <group position={[-2.6, 0.6, 3.1]}>
        <mesh position-y={0.22} material={tm('#a8e0cc')}>
          <cylinderGeometry args={[0.22, 0.22, 0.4, 12, 1, true]} />
        </mesh>
        <mesh position-y={0.45} material={tm('#5f9e8f')}>
          <cylinderGeometry args={[0.24, 0.24, 0.06, 12]} />
        </mesh>
      </group>
    </Interior>
  )
}
