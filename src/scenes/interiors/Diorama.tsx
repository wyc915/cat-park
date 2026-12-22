import { useEffect, useMemo, type ReactNode } from 'react'
import * as THREE from 'three'
import type { ThreeEvent } from '@react-three/fiber'
import { RoundedBox } from '@react-three/drei'
import { doorSpawn } from '../../data/buildings'
import type { SceneKey } from '../../data/npcs'
import { registerInteractables, useUi } from '../../store/ui'
import { input } from '../../systems/input'
import { sfx } from '../../systems/audio'
import { SceneNpcs } from '../common/Npc'
import { Player } from '../common/Player'
import { SceneLighting, glowMats } from '../common/SceneLighting'
import { Merged } from '../common/Merged'
import { tm } from '../common/Props'
import { toonMat } from '../common/materials'
import type { Collider, Interactable } from '../common/types'
import { seatInteractables, setColliders } from './seating'

/**
 * 打工店家的「模型屋」室內：等角斜俯視、只有後牆和左牆的開放剖面，
 * 圓角厚地台＋奶油白地磚，前方一塊入口地墊。家具都用圓角軟陶積木。
 */
export const ROOM_W = 6.4 // x：-3.2 ~ 3.2
export const ROOM_D = 5 // z：-2.5（後牆）~ 2.5（入口）
export const WALL_H = 2.3
const WALL_T = 0.34
export const BACK = -ROOM_D / 2 // 後牆內側
export const LEFT = -ROOM_W / 2 // 左牆內側
const LEFT_WALL_END = 0.5 // 左牆一路延伸到這裡（前面是圓弧地台）
const SLAB = 0.28 // 地台厚度
const TILE = 0.5

/** 斜俯視鏡頭：從右前方看進來，同時看清入口、貓和工作台 */
export const SHOP_CAM: [number, number, number] = [4.3, 8.4, 8.4]

// ---------------- 小幾何工具 ----------------
const geoCache = new Map<string, THREE.BufferGeometry>()
function cached<T extends THREE.BufferGeometry>(key: string, make: () => T): T {
  let g = geoCache.get(key)
  if (!g) {
    g = make()
    geoCache.set(key, g)
  }
  return g as T
}

/** 圓角圓柱（像軟陶捏的圓餅）：底在 y=0 */
export function puckGeo(r: number, h: number, b = Math.min(0.06, h / 2.2, r / 2.2), seg = 28) {
  return cached(`puck${r}-${h}-${b}-${seg}`, () => {
    const pts: THREE.Vector2[] = [new THREE.Vector2(0, 0)]
    const arc = (cx: number, cy: number, a0: number, a1: number) => {
      for (let i = 0; i <= 5; i++) {
        const a = a0 + ((a1 - a0) * i) / 5
        pts.push(new THREE.Vector2(cx + Math.cos(a) * b, cy + Math.sin(a) * b))
      }
    }
    arc(r - b, b, -Math.PI / 2, 0)
    arc(r - b, h - b, 0, Math.PI / 2)
    pts.push(new THREE.Vector2(0, h))
    return new THREE.LatheGeometry(pts, seg)
  })
}

export function Puck({ r, h, y = 0, x = 0, z = 0, color, b, sx = 1, sz = 1 }: { r: number; h: number; y?: number; x?: number; z?: number; color: string; b?: number; sx?: number; sz?: number }) {
  return <mesh geometry={puckGeo(r, h, b)} position={[x, y, z]} scale={[sx, 1, sz]} castShadow receiveShadow material={tm(color)} />
}

/** 拱形（下方長方形＋上方半圓）的外框形狀，高 h、寬 w */
export function archPath<T extends THREE.Path>(p: T, w: number, h: number): T {
  const r = w / 2
  p.moveTo(-r, 0)
  p.lineTo(r, 0)
  p.lineTo(r, h - r)
  p.absarc(0, h - r, r, 0, Math.PI, false)
  p.lineTo(-r, 0)
  return p
}

/** 拱窗：奶油色厚框、十字窗格，玻璃顏色可換（白天天空、夜色、黃昏） */
export function ArchWindow({ w = 1.1, h = 1.3, frame = '#fbe9d2', glass }: { w?: number; h?: number; frame?: string; glass: THREE.Material }) {
  const frameGeo = useMemo(() => {
    const s = archPath(new THREE.Shape(), w + 0.24, h + 0.12)
    s.holes.push(archPath(new THREE.Path(), w, h))
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.08, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.04, bevelSegments: 3, curveSegments: 24 })
    g.translate(0, -0.06, 0)
    return g
  }, [w, h])
  const glassGeo = useMemo(() => new THREE.ShapeGeometry(archPath(new THREE.Shape(), w, h), 24), [w, h])
  return (
    <group>
      <mesh geometry={glassGeo} position-z={0.01} material={glass} />
      <mesh geometry={frameGeo} castShadow material={tm(frame)} />
      <RoundedBox args={[0.08, h - 0.05, 0.09]} radius={0.03} position={[0, h / 2 - 0.03, 0.06]} material={tm(frame)} />
      <RoundedBox args={[w, 0.08, 0.09]} radius={0.03} position={[0, (h - w / 2) * 0.95, 0.06]} material={tm(frame)} />
    </group>
  )
}

/** 後牆頂上的半圓頂玻璃（放射狀窗框） */
export function Dome({ r = 1.05, glass, frame = '#fbe9d2', ribs = 3, children }: { r?: number; glass: THREE.Material; frame?: string; ribs?: number; children?: ReactNode }) {
  const g = useMemo(() => {
    const disc = new THREE.CircleGeometry(r, 40, 0, Math.PI)
    const ringS = new THREE.Shape()
    ringS.absarc(0, 0, r + 0.13, 0, Math.PI, false)
    ringS.lineTo(-r, 0)
    ringS.absarc(0, 0, r, Math.PI, 0, true)
    ringS.lineTo(r + 0.13, 0)
    const ring = new THREE.ExtrudeGeometry(ringS, { depth: 0.12, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.04, bevelSegments: 3, curveSegments: 40 })
    return { disc, ring }
  }, [r])
  return (
    <group>
      <mesh geometry={g.disc} position-z={0.02} material={glass} />
      <mesh geometry={g.ring} position-z={-0.02} castShadow material={tm(frame)} />
      {Array.from({ length: ribs }, (_, i) => {
        const a = (Math.PI * (i + 1)) / (ribs + 1)
        return (
          <mesh key={i} position={[(Math.cos(a) * r) / 2, (Math.sin(a) * r) / 2, 0.08]} rotation-z={a} material={tm(frame)}>
            <boxGeometry args={[r, 0.07, 0.07]} />
          </mesh>
        )
      })}
      {/* 底下的橫向窗台 */}
      <RoundedBox args={[r * 2 + 0.5, 0.18, 0.5]} radius={0.07} position={[0, -0.02, 0.08]} castShadow material={tm(frame)} />
      {children}
    </group>
  )
}

// ---------------- 玻璃（窗外的天色） ----------------
function starTexture(top: string, bottom: string, stars: number, cloud?: string) {
  const c = document.createElement('canvas')
  c.width = 128
  c.height = 128
  const g = c.getContext('2d')!
  const grd = g.createLinearGradient(0, 0, 0, 128)
  grd.addColorStop(0, top)
  grd.addColorStop(1, bottom)
  g.fillStyle = grd
  g.fillRect(0, 0, 128, 128)
  if (cloud) {
    g.fillStyle = cloud
    for (const [x, y, r] of [[30, 118, 22], [60, 124, 20], [95, 116, 24], [122, 124, 16]]) {
      g.beginPath()
      g.arc(x, y, r, 0, Math.PI * 2)
      g.fill()
    }
  }
  let s = 7
  const rnd = () => ((s = (s * 9301 + 49297) % 233280) / 233280)
  g.fillStyle = '#fff6d8'
  for (let i = 0; i < stars; i++) {
    g.beginPath()
    g.arc(rnd() * 128, rnd() * 90, 0.8 + rnd() * 1.3, 0, Math.PI * 2)
    g.fill()
  }
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  return t
}
const glassCache = new Map<string, THREE.Material>()
/** 窗玻璃：day 跟著遊戲天色；也可以指定固定的顏色、夜空或黃昏 */
export function glassMat(kind: 'day' | 'night' | 'dusk' | 'space' | string): THREE.Material {
  if (kind === 'day') return glowMats.sky
  let m = glassCache.get(kind)
  if (!m) {
    if (kind === 'night') m = new THREE.MeshBasicMaterial({ map: starTexture('#4a4f86', '#8f86c4', 10, '#a99ad6'), toneMapped: false })
    else if (kind === 'dusk') m = new THREE.MeshBasicMaterial({ map: starTexture('#6c6fc0', '#f0a6b8', 4), toneMapped: false })
    else if (kind === 'space') m = new THREE.MeshBasicMaterial({ map: starTexture('#24285a', '#3c3f7e', 30), toneMapped: false })
    else m = new THREE.MeshBasicMaterial({ color: kind, toneMapped: false })
    glassCache.set(kind, m)
  }
  return m
}

// ---------------- 地台 ----------------
const tileMats = new Map<string, THREE.Material>()
function tileMat(tile: string, grout: string) {
  const key = tile + grout
  let m = tileMats.get(key)
  if (!m) {
    const c = document.createElement('canvas')
    c.width = c.height = 64
    const g = c.getContext('2d')!
    g.fillStyle = grout
    g.fillRect(0, 0, 64, 64)
    g.fillStyle = tile
    g.beginPath()
    g.roundRect(1.5, 1.5, 61, 61, 5)
    g.fill()
    const t = new THREE.CanvasTexture(c)
    t.colorSpace = THREE.SRGBColorSpace
    t.wrapS = t.wrapT = THREE.RepeatWrapping
    t.repeat.set(1 / TILE, 1 / TILE)
    t.offset.set(0.5, 0.5)
    t.anisotropy = 4
    m = toonMat('#ffffff', { map: t })
    tileMats.set(key, m)
  }
  return m
}

/** 地台外形：前左角是大圓弧，其他角小圓角（座標是 x、-z） */
function slabShape() {
  const x0 = LEFT - WALL_T - 0.05
  const x1 = ROOM_W / 2 + 0.4
  const zb = BACK - WALL_T - 0.05 // 後
  const zf = ROOM_D / 2 + 0.45 // 前
  const R = 1.9
  const r = 0.5
  const s = new THREE.Shape()
  // shape 平面上 y = -z
  s.moveTo(x0 + R, -zf)
  s.lineTo(x1 - r, -zf)
  s.quadraticCurveTo(x1, -zf, x1, -zf + r)
  s.lineTo(x1, -zb - 0.2)
  s.quadraticCurveTo(x1, -zb, x1 - 0.2, -zb)
  s.lineTo(x0 + 0.2, -zb)
  s.quadraticCurveTo(x0, -zb, x0, -zb - 0.2)
  s.lineTo(x0, -zf + R)
  s.absarc(x0 + R, -zf + R, R, Math.PI, Math.PI * 1.5, false)
  return s
}

function Slab({ tile, grout, edge, onDown }: { tile: string; grout: string; edge: string; onDown: (e: ThreeEvent<PointerEvent>) => void }) {
  const { top, side } = useMemo(() => {
    const shape = slabShape()
    const top = new THREE.ShapeGeometry(shape, 32)
    top.rotateX(-Math.PI / 2)
    // 平面的 uv 用世界座標，地磚對齊房間
    const pos = top.attributes.position
    const uv = top.attributes.uv
    for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i), -pos.getZ(i))
    const side = new THREE.ExtrudeGeometry(shape, { depth: SLAB, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.06, bevelSegments: 4, curveSegments: 32 })
    side.rotateX(-Math.PI / 2)
    side.translate(0, -SLAB - 0.07, 0)
    return { top, side }
  }, [])
  return (
    <group>
      <mesh geometry={side} receiveShadow material={tm(edge)} />
      <mesh geometry={top} position-y={0.003} receiveShadow onPointerDown={onDown} material={tileMat(tile, grout)} />
    </group>
  )
}

export interface ShopLook {
  wall: string
  /** 牆的第二色（例如便利商店的直條紋） */
  stripes?: string[]
  tile?: string
  grout?: string
  edge?: string
  mat: string
  window?: { z?: number; glass?: string }
  dome?: { x: number; r?: number; glass: string; frame?: string; ribs?: number; content?: ReactNode }
}

/** 直條紋牆面（貼在牆的內側） */
function Stripes({ colors, len, h, along }: { colors: string[]; len: number; h: number; along: 'x' | 'z' }) {
  const n = Math.floor(len / 0.26)
  return (
    <>
      {Array.from({ length: n }, (_, i) => {
        const c = colors[i % colors.length]
        if (!c) return null
        const u = -len / 2 + (i + 0.5) * (len / n)
        return (
          <mesh key={i} position={along === 'x' ? [u, h / 2 - 0.02, 0] : [0, h / 2 - 0.02, u]} rotation-y={along === 'x' ? 0 : Math.PI / 2} material={tm(c)}>
            <planeGeometry args={[len / n + 0.002, h - 0.24]} />
          </mesh>
        )
      })}
    </>
  )
}

export function DioramaRoom({ look, onFloorDown }: { look: ShopLook; onFloorDown?: (e: ThreeEvent<PointerEvent>) => void }) {
  const down = (e: ThreeEvent<PointerEvent>) => {
    if (onFloorDown) return onFloorDown(e)
    if (e.button !== 0) return
    input.target = { x: e.point.x, z: e.point.z }
  }
  const backLen = ROOM_W + WALL_T + 0.45
  const backX = (LEFT - WALL_T + ROOM_W / 2 + 0.4) / 2
  const leftLen = LEFT_WALL_END - BACK + WALL_T
  const leftZ = (BACK - WALL_T + LEFT_WALL_END) / 2
  const winZ = look.window?.z ?? -1.1
  return (
    <group>
      <Slab tile={look.tile ?? '#fbe8d2'} grout={look.grout ?? '#eac3a2'} edge={look.edge ?? '#f6dcc0'} onDown={down} />
      {/* 後牆、左牆：厚實的圓角板 */}
      <RoundedBox args={[backLen, WALL_H, WALL_T]} radius={0.14} smoothness={4} position={[backX, WALL_H / 2, BACK - WALL_T / 2]} castShadow receiveShadow material={tm(look.wall)} />
      <RoundedBox args={[WALL_T, WALL_H, leftLen]} radius={0.14} smoothness={4} position={[LEFT - WALL_T / 2, WALL_H / 2, leftZ]} castShadow receiveShadow material={tm(look.wall)} />
      {look.stripes && (
        <>
          <group position={[backX, 0, BACK + 0.005]}>
            <Stripes colors={look.stripes} len={backLen - 0.6} h={WALL_H} along="x" />
          </group>
          <group position={[LEFT + 0.005, 0, leftZ]}>
            <Stripes colors={look.stripes} len={leftLen - 0.6} h={WALL_H} along="z" />
          </group>
        </>
      )}
      {/* 左牆上的拱窗 */}
      <group position={[LEFT + 0.02, 0.85, winZ]} rotation-y={Math.PI / 2}>
        <ArchWindow glass={glassMat(look.window?.glass ?? 'day')} />
      </group>
      {look.dome && (
        <group position={[look.dome.x, WALL_H - 0.05, BACK - WALL_T / 2]}>
          <Dome r={look.dome.r} glass={glassMat(look.dome.glass)} frame={look.dome.frame} ribs={look.dome.ribs}>
            {look.dome.content}
          </Dome>
        </group>
      )}
      {/* 入口地墊 */}
      <RoundedBox args={[1.3, 0.08, 0.5]} radius={0.035} position={[0, 0.03, ROOM_D / 2 + 0.02]} receiveShadow material={tm(look.mat)} />
    </group>
  )
}

/** 牆上的立體圖示：放在後牆內側，(x, y) 是中心 */
export function OnBackWall({ x, y, children, s = 1 }: { x: number; y: number; s?: number; children: ReactNode }) {
  return (
    <group position={[x, y, BACK + 0.02]} scale={s}>
      {children}
    </group>
  )
}

/** 店家招牌圖示：貼在後牆上，比原本的設計放大 2 倍（厚度只加 1.4 倍，才不會凸得太出來） */
export const LOGO_SCALE = 2
export function WallLogo({ x, y, children, s = 1 }: { x: number; y: number; s?: number; children: ReactNode }) {
  return (
    <group position={[x, y, BACK + 0.02]} scale={[s * LOGO_SCALE, s * LOGO_SCALE, s * 1.4]}>
      {children}
    </group>
  )
}

/** 店內暖光：小燈泡＋點光源 */
export function WarmLight({ x, y, z, color = '#ffcf8a', i = 1.4, d = 4 }: { x: number; y: number; z: number; color?: string; i?: number; d?: number }) {
  return <pointLight position={[x, y, z]} color={color} intensity={i} distance={d} decay={1.6} />
}

export const SHOP_BOUNDS = { minX: LEFT, maxX: ROOM_W / 2, minZ: BACK, maxZ: ROOM_D / 2 }

interface ShopProps {
  scene: SceneKey
  buildingId: string
  look: ShopLook
  colliders?: Collider[]
  interactables?: Interactable[]
  children?: ReactNode
  /** 不能合併的（會動、透明、發光）擺設 */
  live?: ReactNode
}

const NONE_C: Collider[] = []
const NONE_I: Interactable[] = []

/** 打工店家的室內場景：模型屋房間、出口、店員、玩家都接好 */
export function ShopInterior({ scene, buildingId, look, colliders: own = NONE_C, interactables: ownInter = NONE_I, children, live }: ShopProps) {
  const goTo = useUi((s) => s.goTo)
  // 桌椅組的碰撞和「坐下」互動由 data/seats.ts 統一產生
  const colliders = useMemo(() => [...own, ...setColliders(scene)], [own, scene])
  const interactables = useMemo(() => [...ownInter, ...seatInteractables(scene, colliders)], [ownInter, scene, colliders])
  const triggers = useMemo(
    () => [
      {
        id: 'exit',
        x: 0,
        z: ROOM_D / 2 - 0.15,
        w: 1.5,
        d: 0.5,
        onEnter: () => {
          sfx('door')
          goTo('world', doorSpawn(buildingId))
        },
      },
    ],
    [goTo, buildingId],
  )
  useEffect(() => registerInteractables(interactables), [interactables])
  return (
    <>
      {/* 地台外的背景：跟主角住處外圍看到的深咖啡色一致 */}
      <SceneLighting indoor indoorBg="#2a1b11" />
      <DioramaRoom look={look} />
      <Merged>{children}</Merged>
      {live}
      <SceneNpcs scene={scene} />
      <Player
        colliders={colliders}
        bounds={SHOP_BOUNDS}
        interactables={interactables}
        triggers={triggers}
        camOffset={SHOP_CAM}
        camClamp={{ minX: -0.35, maxX: 0.35, minZ: -0.2, maxZ: 0.35 }}
      />
    </>
  )
}
