import { useEffect, useMemo, useRef } from 'react'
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
import { emote, playAnim } from '../../systems/playerAction'
import { setMusicMode, sfx, type MusicMode } from '../../systems/audio'
import type { Collider, Interactable } from '../common/types'
import { Counter, Mug, Pot, RoundTable, Shelf, Stool } from './Furnishings'
import { Interior, msgInteract } from './Interior'
import { seedRand } from '../../systems/daily'
import { todayKey } from '../../systems/time'
import { MAX_ENERGY } from '../../store/game'
import { CONSTELLATIONS } from '../../data/constellations'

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
export function RestaurantScene() {
  const inter = useMemo<Interactable[]>(() => [msgInteract('rs-menu', '看菜單', 1.2, -1.2, '今日菜單', '歐姆蛋 🐟120\n鹽烤秋刀魚 🐟140\n貓咪咖哩 🐟130\n\n跟大福主廚點餐吧！')], [])
  const col = useMemo<Collider[]>(
    () => [
      { kind: 'box', x: -2.5, z: -1.9, w: 4.1, d: 1.0 },
      { kind: 'box', x: -2.5, z: -3.3, w: 5, d: 1.4 },
      { kind: 'circle', x: 2.6, z: 0, r: 0.6 }, { kind: 'circle', x: 2.6, z: 2.4, r: 0.6 }, { kind: 'circle', x: -2.2, z: 1.6, r: 0.6 },
    ],
    [],
  )
  return (
    <Interior scene="restaurant" buildingId="restaurant" wall="#f4ead8" floor="#a87a52" trim="#7a4030" windows={[2.6]} colliders={col} interactables={inter}>
      <Counter x={-2.5} z={-1.9} w={4} color="#c9563c" top="#fff3e0" />
      <RoundedBox args={[1.2, 0.5, 0.9]} radius={0.05} position={[-2.5, 0.25, -3.0]} material={tm('#7a4030')} />
      {/* 爐台 */}
      <RoundedBox args={[2.2, 1, 0.7]} radius={0.05} position={[-3.4, 0.5, -3.6]} material={tm('#c9cfd6')} />
      {[-4, -2.8].map((x) => (
        <mesh key={x} position={[x, 1.08, -3.6]} material={tm('#3a3a3a')}>
          <cylinderGeometry args={[0.25, 0.25, 0.1, 16]} />
        </mesh>
      ))}
      <mesh position={[-4, 1.25, -3.6]} material={tm('#8a8a8a')}>
        <cylinderGeometry args={[0.22, 0.2, 0.25, 16]} />
      </mesh>
      <Sign text="大福食堂" bg="#c9563c" fg="#fff3e0" position={[-2.5, 2.4, -3.88]} width={2.2} />
      <Sign text="今日推薦：咖哩" bg="#3d4a3f" fg="#fff6e0" position={[1.4, 1.8, -3.88]} width={1.8} />
      <RoundTable x={2.6} z={0} color="#e8c89a" />
      <Stool x={1.8} z={0} />
      <Stool x={3.4} z={0} />
      <RoundTable x={2.6} z={2.4} color="#e8c89a" />
      <Stool x={1.8} z={2.4} />
      <Stool x={3.4} z={2.4} />
      <RoundTable x={-2.2} z={1.6} color="#e8c89a" />
      <Stool x={-3} z={1.6} />
      <Stool x={-1.4} z={1.6} />
      <Mug x={2.5} y={0.78} z={-0.1} color="#f4c7a0" />
      <Pot x={4.4} z={-3.3} />
    </Interior>
  )
}

// ---------------- 酒吧 ----------------
const JUKE: [MusicMode, string][] = [
  ['normal', '小鎮散步'],
  ['mellow', '月光下的貓尾巴（慵懶版）'],
  ['off', ''],
]
const juke = { i: 0, at: 0 }

/** 點唱機的燈：播歌時跟著節奏閃，安靜時暗掉 */
function JukeLight() {
  const ref = useRef<THREE.Mesh>(null)
  useFrame(({ clock }) => {
    const m = ref.current
    if (!m) return
    const mode = JUKE[juke.i][0]
    const beat = mode === 'off' ? 0 : 0.5 + 0.5 * Math.abs(Math.sin(clock.elapsedTime * (mode === 'mellow' ? 2.6 : 3.4)))
    m.visible = mode !== 'off'
    m.scale.setScalar(0.85 + beat * 0.2)
  })
  return (
    <mesh ref={ref} position={[0, 1.0, 0.32]} material={glowMats.bulb}>
      <circleGeometry args={[0.3, 20]} />
    </mesh>
  )
}

export function BarScene() {
  // 離開酒吧時音樂恢復原曲
  useEffect(() => () => {
    juke.i = 0
    setMusicMode('normal')
  }, [])
  const inter = useMemo<Interactable[]>(
    () => [
      {
        id: 'bar-juke', label: '點唱機換歌', pos: { x: -4, z: -2.8 }, r: 1.6,
        action: () => {
          // 伸爪按點唱機，輪流切換：慵懶版 → 原曲 → 安靜
          playAnim('paw', -4, -2.55, Math.PI, 1.0)
          juke.i = (juke.i + 1) % JUKE.length
          const [mode, name] = JUKE[juke.i]
          setMusicMode(mode)
          juke.at = performance.now()
          sfx('click')
          emote('player', mode === 'off' ? '…' : '♪')
          useUi.getState().showToast(mode === 'off' ? '點唱機停了，酒吧安靜下來。' : `點唱機換歌：「${name}」`)
        },
      },
      {
        id: 'bar-dart', label: '射飛鏢', pos: { x: 4.3, z: -1 }, r: 1.2,
        action: () => {
          // 面向牆上的飛鏢靶伸爪丟出去
          playAnim('paw', 3.9, -1, Math.PI / 2, 1.0)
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
    () => [...counterColliders(0, 5), { kind: 'box', x: -4, z: -3.2, w: 1, d: 0.8 }, { kind: 'circle', x: 2.6, z: 0.9, r: 0.35 }, { kind: 'circle', x: -2.4, z: 2.2, r: 0.35 }, { kind: 'circle', x: 3.5, z: 1.9, r: 0.35 }, { kind: 'circle', x: -2.4, z: 1.2, r: 0.6 }, { kind: 'circle', x: 2.6, z: 1.9, r: 0.6 }],
    [],
  )
  return (
    <Interior scene="bar" buildingId="bar" wall="#3e3a52" floor="#5a4a44" trim="#8a7ab0" colliders={col} interactables={inter}>
      <ShopCounter w={5} color="#4a3a30" top="#8a6a4a" step="#2e2a40" />
      {/* 酒瓶牆 */}
      <RoundedBox args={[5, 0.08, 0.35]} radius={0.02} position={[0, 1.3, -3.8]} material={tm('#6a5040')} />
      <RoundedBox args={[5, 0.08, 0.35]} radius={0.02} position={[0, 1.85, -3.8]} material={tm('#6a5040')} />
      {Array.from({ length: 14 }, (_, i) => (
        <mesh key={i} position={[-2.2 + (i % 7) * 0.72, i < 7 ? 1.52 : 2.07, -3.8]} material={i % 3 === 0 ? glowMats.bulb : tm(['#5aa0c8', '#8fd06b', '#c98df0', '#e86b5a'][i % 4])}>
          <cylinderGeometry args={[0.07, 0.08, 0.36, 8]} />
        </mesh>
      ))}
      <Sign text="月光酒吧" bg="#2e2a40" fg="#ffd56b" position={[0, 2.75, -3.88]} width={2.2} />
      {[-1.6, -0.5, 0.6, 1.7].map((x) => <Stool key={x} x={x} z={-1.0} color="#8a7ab0" />)}
      <Stool x={2.6} z={0.9} color="#8a7ab0" />
      <Stool x={-2.4} z={2.2} color="#8a7ab0" />
      <Stool x={3.5} z={1.9} color="#8a7ab0" />
      <RoundTable x={-2.4} z={1.2} color="#4a3a30" />
      <RoundTable x={2.6} z={1.9} color="#4a3a30" />
      {/* 點唱機 */}
      <group position={[-4, 0, -3.4]}>
        <RoundedBox args={[0.9, 1.4, 0.6]} radius={0.2} position-y={0.7} material={tm('#c9563c')} />
        <mesh position={[0, 1.0, 0.31]} material={tm('#5a3a30')}>
          <circleGeometry args={[0.3, 20]} />
        </mesh>
        <JukeLight />
      </group>
      {/* 飛鏢靶 */}
      <mesh position={[4.88, 1.6, -1]} rotation-y={-Math.PI / 2} material={tm('#e86b5a')}>
        <circleGeometry args={[0.35, 24]} />
      </mesh>
      <mesh position={[4.87, 1.6, -1]} rotation-y={-Math.PI / 2} material={tm('#f7f0e0')}>
        <ringGeometry args={[0.15, 0.25, 24]} />
      </mesh>
    </Interior>
  )
}

// ---------------- 超市 ----------------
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
/** 一桶切花（站立的高花） */
function FlowerBucket({ x, z, color }: { x: number; z: number; color: string }) {
  return (
    <group position={[x, 0, z]}>
      <mesh position-y={0.25} castShadow material={tm('#a9c4d0')}>
        <cylinderGeometry args={[0.24, 0.2, 0.5, 14]} />
      </mesh>
      {[-1, 0, 1].map((i) => (
        <group key={i} position={[i * 0.1, 0, (i % 2) * 0.08]} rotation-z={i * 0.15}>
          <mesh position-y={0.75} material={tm('#6fae62')}>
            <cylinderGeometry args={[0.015, 0.015, 0.6, 5]} />
          </mesh>
          <mesh position-y={1.08} material={tm(color)}>
            <sphereGeometry args={[0.11, 10, 8]} />
          </mesh>
        </group>
      ))}
    </group>
  )
}
export function FloristScene() {
  const shop = open({ kind: 'shop', shopId: 'florist' })
  const inter = useMemo<Interactable[]>(
    () => [
      { id: 'fl-buckets', label: '挑選花束', pos: { x: -3, z: 0.6 }, r: 1.5, action: shop },
      { id: 'fl-seeds', label: '看看種子', pos: { x: 3.2, z: 1.2 }, r: 1.4, action: shop },
    ],
    [shop],
  )
  const col = useMemo<Collider[]>(
    () => [...counterColliders(0), { kind: 'box', x: -3.9, z: 0.6, w: 1.4, d: 3.2 }, { kind: 'box', x: 4.1, z: 1.2, w: 1.2, d: 2.6 }, { kind: 'circle', x: 3.6, z: -3.2, r: 0.5 }, { kind: 'circle', x: -3.6, z: -3.2, r: 0.5 }],
    [],
  )
  return (
    <Interior scene="florist" buildingId="florist" wall="#f3f9ee" floor="#d9c3a5" trim="#e07a90" windows={[-3, 3]} colliders={col} interactables={inter}>
      <ShopCounter color="#8cc5b0" top="#fff6f4" step="#5f9e8f" />
      {/* 櫃台上的包裝紙與小花束 */}
      <RoundedBox args={[0.8, 0.04, 0.5]} radius={0.02} position={[-0.6, 1.0, -1.9]} material={tm('#f6d6dc')} />
      {[0, 1, 2].map((i) => (
        <mesh key={i} position={[-0.7 + i * 0.12, 1.12, -1.9]} material={tm(BLOOMS[i * 2])}>
          <sphereGeometry args={[0.09, 10, 8]} />
        </mesh>
      ))}
      <FlowerPot x={0.9} z={-1.9} y={0.98} s={0.7} seed={3} />
      {/* 左側：一排切花桶 */}
      {[0, 1, 2, 3, 4].map((i) => (
        <FlowerBucket key={i} x={-4.2 + (i % 2) * 0.55} z={-0.7 + i * 0.62} color={BLOOMS[i % BLOOMS.length]} />
      ))}
      {/* 右側：階梯花架 */}
      <group position={[4.1, 0, 1.2]}>
        {[-1.28, 1.28].map((zz) => (
          <RoundedBox key={zz} args={[1.1, 1.3, 0.08]} radius={0.03} position={[0.25, 0.65, zz]} material={tm('#f6ead2')} />
        ))}
        {[0, 1, 2].map((t) => (
          <group key={t}>
            <RoundedBox args={[1.0 - t * 0.2, 0.08, 2.5]} radius={0.03} position={[0.2 * t, 0.35 + t * 0.42, 0]} material={tm('#f6ead2')} />
            {[-0.9, 0, 0.9].map((zz, i) => (
              <FlowerPot key={i} x={0.2 * t} z={zz} y={0.39 + t * 0.42} s={0.6} seed={t * 3 + i} />
            ))}
          </group>
        ))}
      </group>
      {/* 後方兩盆大盆栽與牆上的花圈 */}
      <Pot x={3.6} z={-3.2} s={1.2} />
      <Pot x={-3.6} z={-3.2} s={1.2} />
      <mesh position={[0, 2.5, -3.88]} material={tm('#7fbf68')}>
        <torusGeometry args={[0.45, 0.12, 10, 24]} />
      </mesh>
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <mesh key={i} position={[Math.cos(i * 1.05) * 0.45, 2.5 + Math.sin(i * 1.05) * 0.45, -3.76]} material={tm(BLOOMS[i % BLOOMS.length])}>
          <sphereGeometry args={[0.1, 10, 8]} />
        </mesh>
      ))}
    </Interior>
  )
}

// ---------------- 麵包店 ----------------
const CRUST = ['#d9934a', '#c27a3a', '#e8b06a', '#b86a32']
/** 一個麵包：圓麵包、可頌或長棍 */
function Bread({ x, y, z, kind, c }: { x: number; y: number; z: number; kind: number; c: string }) {
  if (kind === 1)
    return (
      <mesh position={[x, y + 0.06, z]} rotation-z={Math.PI / 2} material={tm(c)}>
        <capsuleGeometry args={[0.07, 0.42, 4, 10]} />
      </mesh>
    )
  if (kind === 2)
    return (
      <group position={[x, y + 0.07, z]}>
        {[-2, -1, 0, 1, 2].map((i) => (
          <mesh key={i} position={[i * 0.06, -Math.abs(i) * 0.015, 0]} rotation-z={i * 0.35} scale={[1, 1.2, 1]} material={tm(c)}>
            <sphereGeometry args={[0.075 - Math.abs(i) * 0.01, 10, 8]} />
          </mesh>
        ))}
      </group>
    )
  return (
    <mesh position={[x, y + 0.07, z]} scale={[1.2, 0.75, 1.2]} material={tm(c)}>
      <sphereGeometry args={[0.11, 12, 10]} />
    </mesh>
  )
}
export function BakeryScene() {
  const shop = open({ kind: 'shop', shopId: 'bakery' })
  const inter = useMemo<Interactable[]>(
    () => [
      { id: 'bk-case', label: '看看今天的麵包', pos: { x: -2.6, z: 0.9 }, r: 1.5, action: shop },
      msgInteract('bk-oven', '看看烤爐', 3.4, -1.9, '石窯烤爐', '烤爐裡暖呼呼的，麵包正在慢慢膨脹。麥麥說每天早上六點會有第一批出爐。', 1.3),
    ],
    [shop],
  )
  const col = useMemo<Collider[]>(
    () => [...counterColliders(0), { kind: 'box', x: -2.6, z: -0.1, w: 2.6, d: 1.0 }, { kind: 'box', x: 4.0, z: -3.0, w: 1.9, d: 1.9 }, { kind: 'box', x: -4.4, z: 1.6, w: 0.9, d: 3 }, { kind: 'circle', x: 2.6, z: 2.2, r: 0.7 }],
    [],
  )
  return (
    <Interior scene="bakery" buildingId="bakery" wall="#fbf0dc" floor="#c9a27a" trim="#a8724e" windows={[-3, 3]} colliders={col} interactables={inter}>
      <ShopCounter color="#e8b06a" top="#fff6e6" step="#a8724e" />
      {/* 玻璃麵包櫃 */}
      <group position={[-2.6, 0, -0.1]}>
        <RoundedBox args={[2.4, 0.85, 0.9]} radius={0.06} position-y={0.43} castShadow material={tm('#c98f5a')} />
        <RoundedBox args={[2.4, 0.06, 0.9]} radius={0.02} position-y={0.88} material={tm('#fff6e6')} />
        {Array.from({ length: 8 }, (_, i) => (
          <Bread key={i} x={-0.95 + (i % 4) * 0.62} y={0.91} z={i < 4 ? -0.18 : 0.2} kind={i % 3} c={CRUST[i % CRUST.length]} />
        ))}
        {/* 前方低矮的玻璃擋板 */}
        <RoundedBox args={[2.3, 0.3, 0.04]} radius={0.015} position={[0, 1.04, 0.43]} material={tm('#dbeef0')} />
      </group>
      {/* 牆邊麵包架 */}
      <group position={[-4.4, 0, 1.6]} rotation-y={Math.PI / 2}>
        {/* 開放式木架：背板、側板、三層隔板 */}
        <RoundedBox args={[2.8, 1.9, 0.08]} radius={0.03} position={[0, 0.95, -0.26]} castShadow material={tm('#a8724e')} />
        {[-1.36, 1.36].map((x) => (
          <RoundedBox key={x} args={[0.08, 1.9, 0.6]} radius={0.03} position={[x, 0.95, 0]} material={tm('#a8724e')} />
        ))}
        {[0, 1, 2].map((r) => (
          <RoundedBox key={r} args={[2.7, 0.06, 0.56]} radius={0.02} position={[0, 0.32 + r * 0.55, 0]} material={tm('#f1e2c8')} />
        ))}
        {[0, 1, 2].map((r) =>
          [0, 1, 2, 3].map((i) => (
            <Bread key={`${r}${i}`} x={-1.0 + i * 0.66} y={0.35 + r * 0.55} z={0.05} kind={(r + i) % 3} c={CRUST[(r * 4 + i) % CRUST.length]} />
          )),
        )}
      </group>
      {/* 石窯烤爐（裡面發著暖光） */}
      <group position={[4.0, 0, -3.0]}>
        <RoundedBox args={[1.8, 0.8, 1.8]} radius={0.1} position-y={0.4} castShadow material={tm('#d98a6c')} />
        <mesh position-y={0.8} castShadow material={tm('#e2a08c')}>
          <sphereGeometry args={[0.85, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
        </mesh>
        <mesh position={[-0.45, 1.05, 0.62]} rotation-y={-0.6} material={glowMats.bulb}>
          <circleGeometry args={[0.3, 16, 0, Math.PI]} />
        </mesh>
        <mesh position={[0, 1.75, -0.3]} material={tm('#c27a5a')}>
          <cylinderGeometry args={[0.18, 0.2, 0.7, 12]} />
        </mesh>
      </group>
      {/* 小圓桌：吃一個再走 */}
      <RoundTable x={2.6} z={2.2} color="#e8b06a" />
      <Stool x={1.7} z={2.6} color="#f0c27a" />
      <Stool x={3.5} z={2.6} color="#f0c27a" />
      <Bread x={2.5} y={0.78} z={2.2} kind={2} c="#d9934a" />
      <Mug x={2.8} y={0.78} z={2.1} color="#fff6e6" />
    </Interior>
  )
}

// ---------------- 冰淇淋甜點店 ----------------
const SCOOPS = ['#fbf1d6', '#f4a3b4', '#a8e0cc', '#6b3a26', '#f7d36a', '#c9a4e8', '#8fc4f0', '#f6a98a']
/** 一個甜筒（擺飾用） */
function Cone({ x, y, z, a, b }: { x: number; y: number; z: number; a: string; b?: string }) {
  return (
    <group position={[x, y, z]}>
      <mesh position-y={0.1} rotation-x={Math.PI} material={tm('#e3a35e')}>
        <coneGeometry args={[0.07, 0.2, 12]} />
      </mesh>
      <mesh position-y={0.23} material={tm(a)}>
        <sphereGeometry args={[0.08, 12, 10]} />
      </mesh>
      {b && (
        <mesh position-y={0.34} material={tm(b)}>
          <sphereGeometry args={[0.065, 12, 10]} />
        </mesh>
      )}
    </group>
  )
}
export function SweetsScene() {
  const shop = open({ kind: 'shop', shopId: 'sweets' })
  const inter = useMemo<Interactable[]>(
    () => [
      { id: 'sw-case', label: '看看冰淇淋櫃', pos: { x: -2.6, z: 0.9 }, r: 1.5, action: shop },
      msgInteract('sw-menu', '看看今天的季節菜單', 3.6, -1.6, '季節菜單', '薄荷說：夏天有芒果刨冰和冰淇淋蘇打，秋冬會換成熱可可和小魚燒。香草甜筒和聖代一年四季都有。', 1.3),
    ],
    [shop],
  )
  const col = useMemo<Collider[]>(
    () => [...counterColliders(0), { kind: 'box', x: -2.6, z: -0.1, w: 2.6, d: 1.0 }, { kind: 'box', x: 4.1, z: -2.6, w: 1.2, d: 1.6 }, { kind: 'circle', x: 2.4, z: 1.2, r: 0.7 }, { kind: 'circle', x: -3.0, z: 2.6, r: 0.7 }, { kind: 'circle', x: 4.2, z: 3.0, r: 0.4 }],
    [],
  )
  return (
    <Interior scene="sweets" buildingId="sweets" wall="#eef8f3" floor="#f3dfe4" trim="#6fbfa8" windows={[-3, 3]} colliders={col} interactables={inter}>
      <ShopCounter color="#a8e0cc" top="#fffaf0" step="#6fbfa8" />
      {/* 櫃台上的甜筒架 */}
      {[0, 1, 2].map((i) => (
        <Cone key={i} x={-0.8 + i * 0.25} y={0.98} z={-1.9} a={SCOOPS[i + 1]} b={i === 1 ? SCOOPS[0] : undefined} />
      ))}
      {/* 冰淇淋展示櫃：一格格冰淇淋桶 */}
      <group position={[-2.6, 0, -0.1]}>
        <RoundedBox args={[2.4, 0.85, 0.9]} radius={0.06} position-y={0.43} castShadow material={tm('#8fd3c0')} />
        <RoundedBox args={[2.3, 0.06, 0.8]} radius={0.02} position-y={0.87} material={tm('#e6f1f2')} />
        {SCOOPS.map((c, i) => (
          <group key={i} position={[-0.85 + (i % 4) * 0.57, 0.9, i < 4 ? -0.17 : 0.2]}>
            <RoundedBox args={[0.48, 0.06, 0.32]} radius={0.02} material={tm('#ffffff')} />
            <mesh position-y={0.05} scale={[1.4, 0.45, 0.9]} material={tm(c)}>
              <sphereGeometry args={[0.16, 14, 10]} />
            </mesh>
          </group>
        ))}
        <RoundedBox args={[2.3, 0.3, 0.04]} radius={0.015} position={[0, 1.04, 0.43]} material={tm('#dbeef0')} />
      </group>
      {/* 牆上的季節菜單板：四個季節色塊（不寫字） */}
      <group position={[4.88, 1.7, -1.6]} rotation-y={-Math.PI / 2}>
        <RoundedBox args={[1.6, 1.1, 0.06]} radius={0.04} material={tm('#fffaf0')} />
        {['#f4a3b4', '#8fc4f0', '#f6a98a', '#dbeef0'].map((c, i) => (
          <mesh key={i} position={[-0.45 + (i % 2) * 0.9, 0.22 - Math.floor(i / 2) * 0.45, 0.04]} material={tm(c)}>
            <circleGeometry args={[0.17, 20]} />
          </mesh>
        ))}
      </group>
      {/* 角落的冷凍櫃 */}
      <RoundedBox args={[1.1, 1.5, 1.4]} radius={0.08} position={[4.1, 0.75, -2.6]} castShadow material={tm('#dff2f0')} />
      <RoundedBox args={[0.06, 0.6, 0.06]} radius={0.02} position={[3.53, 0.95, -2.3]} material={tm('#6fbfa8')} />
      {/* 兩組陽傘造型的座位 */}
      {[
        [2.4, 1.2],
        [-3.0, 2.6],
      ].map(([x, z], i) => (
        <group key={i}>
          <RoundTable x={x} z={z} color={i ? '#f4a3b4' : '#a8e0cc'} />
          <Stool x={x - 0.9} z={z + 0.3} color="#fffaf0" />
          <Stool x={x + 0.9} z={z + 0.3} color="#fffaf0" />
          <Cone x={x} y={0.75} z={z} a={SCOOPS[i + 2]} b={SCOOPS[i + 5]} />
        </group>
      ))}
      {/* 門邊一支大甜筒擺飾 */}
      <mesh position={[4.2, 0.15, 3.0]} castShadow material={tm('#fffaf0')}>
        <cylinderGeometry args={[0.35, 0.4, 0.3, 20]} />
      </mesh>
      <group position={[4.2, 0.3, 3.0]} scale={3.2}>
        <Cone x={0} y={0} z={0} a="#f4a3b4" b="#a8e0cc" />
      </group>
    </Interior>
  )
}

// ---------------- 共用：付費回滿體力（診所、澡堂） ----------------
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
export function PhotoScene() {
  const inter = useMemo<Interactable[]>(
    () => [
      { id: 'ph-backdrop', label: '📷 在佈景前拍紀念照', pos: { x: -2.8, z: 0.6 }, r: 1.5, action: () => useUi.getState().setPhoto(true) },
      { id: 'ph-shelf', label: '看看商品', pos: { x: 3.2, z: 0.8 }, r: 1.4, action: open({ kind: 'shop', shopId: 'photo' }) },
    ],
    [],
  )
  const col = useMemo<Collider[]>(
    () => [...counterColliders(0), { kind: 'box', x: -2.8, z: -1.4, w: 3.2, d: 0.4 }, { kind: 'circle', x: -1.0, z: 1.4, r: 0.45 }, { kind: 'box', x: 4.3, z: 0.8, w: 0.8, d: 2.6 }],
    [],
  )
  return (
    <Interior scene="photo" buildingId="photo" wall="#fbeee9" floor="#d9b89a" trim="#d9776a" windows={[3.6]} colliders={col} interactables={inter}>
      <ShopCounter color="#e9786a" top="#fffaf0" step="#b85a4e" />
      {/* 粉藍漸層的拍照佈景＋兩盞柔光燈 */}
      <RoundedBox args={[3.2, 2.6, 0.1]} radius={0.05} position={[-2.8, 1.3, -1.4]} material={tm('#cfe3f2')} />
      <RoundedBox args={[3.2, 0.9, 0.12]} radius={0.05} position={[-2.8, 0.45, -1.35]} material={tm('#f6d6dc')} />
      {[-4.4, -1.2].map((x) => (
        <group key={x} position={[x, 0, -0.6]}>
          <mesh position-y={0.8} material={tm('#5d6a7a')}>
            <cylinderGeometry args={[0.03, 0.05, 1.6, 8]} />
          </mesh>
          <mesh position-y={1.75} rotation-x={0.4} material={tm('#ffffff')}>
            <boxGeometry args={[0.5, 0.5, 0.06]} />
          </mesh>
        </group>
      ))}
      {/* 腳架相機對著佈景 */}
      <group position={[-1.0, 0, 1.4]} rotation-y={Math.PI + 0.3}>
        {[0, 2.1, 4.2].map((a) => (
          <mesh key={a} position={[Math.sin(a) * 0.15, 0.55, Math.cos(a) * 0.15]} rotation={[Math.cos(a) * 0.25, 0, -Math.sin(a) * 0.25]} material={tm('#8a6448')}>
            <cylinderGeometry args={[0.025, 0.025, 1.15, 6]} />
          </mesh>
        ))}
        <RoundedBox args={[0.45, 0.32, 0.3]} radius={0.05} position-y={1.25} material={tm('#5d6a7a')} />
        <mesh position={[0, 1.25, 0.22]} rotation-x={Math.PI / 2} material={tm('#3c4552')}>
          <cylinderGeometry args={[0.11, 0.13, 0.18, 16]} />
        </mesh>
      </group>
      {/* 牆上一排相框 */}
      {['#f4a3b4', '#8fc4f0', '#f7d36a', '#a8e0cc', '#c9a4e8'].map((c, i) => (
        <group key={i} position={[-0.7 + i * 0.62, 2.35 + (i % 2) * 0.22, -3.88]}>
          <RoundedBox args={[0.6, 0.48, 0.05]} radius={0.02} material={tm('#8a6448')} />
          <RoundedBox args={[0.48, 0.36, 0.03]} radius={0.01} position-z={0.02} material={tm(c)} />
        </group>
      ))}
      {/* 右牆商品架 */}
      <Shelf x={4.3} z={0.8} w={2.4} h={1.6} rot={-Math.PI / 2} colors={['#5d6a7a', '#f29aa8', '#e9786a', '#8fc4f0']} />
    </Interior>
  )
}

// ---------------- 診所 ----------------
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
function stargaze() {
  const h = useUi.getState().hour
  if (h >= 6 && h < 18) return say('望遠鏡', '白天太亮了，什麼星星都看不到。晚上再來吧！')
  const { name, text } = CONSTELLATIONS[Math.floor(seedRand(`${todayKey()}-stars`) * CONSTELLATIONS.length)]
  useGame.getState().bump('stargaze')
  sfx('sparkle')
  say(`今晚的星座：${name}`, `你湊近望遠鏡……${text}小望說：「每天晚上看到的星座都不一樣喔。」`)
}
export function ObservatoryScene() {
  const inter = useMemo<Interactable[]>(
    () => [
      { id: 'ob-scope', label: '🔭 看望遠鏡', pos: { x: 0, z: 1.3 }, r: 1.6, action: stargaze },
      { id: 'ob-shelf', label: '看看星星小物', pos: { x: -3.2, z: 0.6 }, r: 1.4, action: open({ kind: 'shop', shopId: 'observatory' }) },
      msgInteract('ob-map', '看看星圖', 3.6, 1.0, '星圖', '牆上的星圖畫滿了貓咪形狀的星座。旁邊寫著：「天文台晚上六點開門，看星星要趁夜晚。」', 1.3),
    ],
    [],
  )
  const col = useMemo<Collider[]>(
    () => [...counterColliders(0), { kind: 'circle', x: 0, z: 0.2, r: 0.6 }, { kind: 'box', x: -4.3, z: 0.6, w: 0.8, d: 2.6 }],
    [],
  )
  return (
    <Interior scene="observatory" buildingId="observatory" wall="#2f3a5c" floor="#4a5578" trim="#f2c94c" windows={[-3, 3]} colliders={col} interactables={inter}>
      <ShopCounter color="#5c6a9a" top="#e8e6f2" step="#3c4a6b" />
      {/* 天花板與牆上的星星 */}
      {Array.from({ length: 22 }, (_, i) => (
        <mesh key={i} position={[-4.5 + seedRand(`st${i}`) * 9, 1.6 + seedRand(`sy${i}`) * 1.6, -3.86]} material={glowMats.bulb}>
          <sphereGeometry args={[0.04 + seedRand(`sr${i}`) * 0.05, 8, 6]} />
        </mesh>
      ))}
      {/* 大望遠鏡 */}
      <group position={[0, 0, 0.2]}>
        <mesh position-y={0.35} castShadow material={tm('#3c4a6b')}>
          <cylinderGeometry args={[0.45, 0.55, 0.7, 20]} />
        </mesh>
        <mesh position={[0, 1.2, -0.2]} rotation-x={-0.7} castShadow material={tm('#f4ead4')}>
          <cylinderGeometry args={[0.2, 0.26, 1.9, 18]} />
        </mesh>
        <mesh position={[0, 1.91, -0.8]} rotation-x={-0.7} material={tm('#f2c94c')}>
          <cylinderGeometry args={[0.28, 0.28, 0.12, 18]} />
        </mesh>
      </group>
      {/* 星圖（牆上的圓盤） */}
      <group position={[4.88, 1.7, 1.0]} rotation-y={-Math.PI / 2}>
        <mesh material={tm('#1f2a48')}>
          <circleGeometry args={[0.75, 32]} />
        </mesh>
        {[0, 1, 2, 3, 4, 5, 6].map((i) => (
          <mesh key={i} position={[Math.cos(i * 0.9) * 0.45 * (i % 2 ? 0.5 : 1), Math.sin(i * 0.9) * 0.45 * (i % 2 ? 0.5 : 1), 0.01]} material={glowMats.bulb}>
            <circleGeometry args={[0.05, 10]} />
          </mesh>
        ))}
      </group>
      <Shelf x={-4.3} z={0.6} w={2.4} h={1.6} rot={Math.PI / 2} colors={['#f2c94c', '#e8e6f2', '#c9a4e8', '#8fc4f0']} />
    </Interior>
  )
}

// ---------------- 溫室 ----------------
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
function BathSteam() {
  const g = useRef<THREE.Group>(null)
  useFrame(({ clock }) => {
    g.current?.children.forEach((o, i) => {
      const k = (clock.elapsedTime * 0.16 + i / 6) % 1
      o.position.y = 0.5 + k * 1.1
      o.scale.setScalar(0.16 + k * 0.26)
      ;((o as THREE.Mesh).material as THREE.MeshBasicMaterial).opacity = Math.sin(k * Math.PI) * 0.28
    })
  })
  return (
    <group ref={g} userData={{ noMerge: true }}>
      {Array.from({ length: 6 }, (_, i) => (
        <mesh key={i} position={[-1.4 + i * 0.56, 0.6, ((i * 5) % 3 - 1) * 0.5]}>
          <sphereGeometry args={[1, 14, 10]} />
          <meshBasicMaterial color="#ffffff" transparent opacity={0} depthWrite={false} />
        </mesh>
      ))}
    </group>
  )
}
export function BathScene() {
  const inter = useMemo<Interactable[]>(
    () => [
      { id: 'bt-soak', label: '♨️ 泡湯（60 小魚乾，體力回滿）', pos: { x: 1.2, z: 1.6 }, r: 2.0, action: healFull(60, '暖暖澡堂', '你泡進熱呼呼的湯裡……呼——全身都放鬆了。體力回滿了！', '阿暖：「你看起來精神很好呢！累了再來泡吧～」') },
      { id: 'bt-fridge', label: '看看牛奶冰箱', pos: { x: 3.6, z: -1.6 }, r: 1.3, action: open({ kind: 'shop', shopId: 'bath' }) },
    ],
    [],
  )
  const col = useMemo<Collider[]>(
    () => [...counterColliders(0), { kind: 'box', x: 2.7, z: 1.7, w: 4.2, d: 2.6 }, { kind: 'box', x: 4.4, z: -2.6, w: 0.9, d: 1.2 }, { kind: 'box', x: -3.4, z: 1.2, w: 0.6, d: 2.4 }],
    [],
  )
  return (
    <Interior scene="bath" buildingId="bath" wall="#f6ecdc" floor="#cfdbe0" trim="#5f8fb0" windows={[-3]} colliders={col} interactables={inter}>
      <ShopCounter color="#c99a74" top="#f6ead8" step="#8a6448" />
      {/* 門簾 */}
      {[-1, 0, 1].map((i) => (
        <RoundedBox key={i} args={[0.55, 0.9, 0.04]} radius={0.03} position={[i * 0.6, 2.6, -3.85]} material={tm('#5f7fb0')} />
      ))}
      {/* 浴池：木框＋水面＋岩石，牆上一幅山的磁磚畫 */}
      <group position={[2.7, 0, 1.7]}>
        {[-1.17, 1.17].map((z) => (
          <RoundedBox key={z} args={[4.2, 0.55, 0.26]} radius={0.08} position={[0, 0.27, z]} castShadow material={tm('#c99a74')} />
        ))}
        {[-1.97, 1.97].map((x) => (
          <RoundedBox key={x} args={[0.26, 0.55, 2.5]} radius={0.08} position={[x, 0.27, 0]} castShadow material={tm('#c99a74')} />
        ))}
        <mesh position-y={0.42} rotation-x={-Math.PI / 2} material={tm('#9fdbe0')}>
          <planeGeometry args={[3.8, 2.2]} />
        </mesh>
        {[[-1.6, -0.85, 0.35], [-1.1, -0.95, 0.25], [1.65, 0.8, 0.3]].map(([x, z, r], i) => (
          <mesh key={i} position={[x, 0.55, z]} scale={[1.2, 0.7, 1]} material={tm('#a9a39a')}>
            <sphereGeometry args={[r, 12, 10]} />
          </mesh>
        ))}
        <BathSteam />
      </group>
      <group position={[4.88, 1.9, 1.7]} rotation-y={-Math.PI / 2}>
        <mesh material={tm('#9cc9e8')}>
          <planeGeometry args={[2.6, 1.4]} />
        </mesh>
        {/* 平面的三角形山和雪頂（用立體圓錐會從牆面凸出來） */}
        <mesh position={[0, -0.28, 0.01]} material={tm('#5f8fb0')}>
          <circleGeometry args={[0.84, 3, Math.PI / 2]} />
        </mesh>
        <mesh position={[0, 0.3, 0.02]} material={tm('#ffffff')}>
          <circleGeometry args={[0.26, 3, Math.PI / 2]} />
        </mesh>
      </group>
      {/* 牛奶冰箱 */}
      <group position={[4.4, 0, -2.6]}>
        <RoundedBox args={[0.8, 1.8, 1.0]} radius={0.08} position-y={0.9} castShadow material={tm('#e9f3f6')} />
        {[0, 1, 2].map((r) =>
          [0, 1, 2].map((c) => (
            <mesh key={`${r}${c}`} position={[-0.42, 0.6 + r * 0.42, -0.3 + c * 0.3]} material={tm(['#c98a4e', '#f4a3b4', '#ffffff'][c])}>
              <cylinderGeometry args={[0.06, 0.06, 0.25, 10]} />
            </mesh>
          )),
        )}
      </group>
      {/* 木凳＋木桶 */}
      <RoundedBox args={[0.5, 0.4, 2.2]} radius={0.05} position={[-3.4, 0.2, 1.2]} material={tm('#c99a74')} />
      {[-3.4, -2.6].map((x, i) => (
        <mesh key={x} position={[x, 0.2 + (i ? 0 : 0.4), i ? 3.0 : 0.5]} material={tm('#e0b88a')}>
          <cylinderGeometry args={[0.22, 0.18, 0.35, 14]} />
        </mesh>
      ))}
    </Interior>
  )
}

// ---------------- 釣具昆蟲屋 ----------------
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
