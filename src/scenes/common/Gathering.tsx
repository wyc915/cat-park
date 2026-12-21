import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { ITEMS } from '../../data/items'
import { useGame } from '../../store/game'
import { registerInteractables, useUi } from '../../store/ui'
import { restoreGround, useWorld, type Drop } from '../../store/world'
import { sfx } from '../../systems/audio'
import { emote } from '../../systems/playerAction'
import { SEASON_LOOK } from '../../systems/seasonLook'
import { todayKey } from '../../systems/time'
import type { Season } from '../../systems/weather'
import { playerPos } from './Player'
import type { Interactable } from './types'
import { clay } from './Building'
import { DropModel, hasDropModel } from './DropModel'
import { OUT_CAT } from './outdoor'
import { GROUND_SPOTS, ROCKS } from '../../data/townMap'
import { BEACH_SPOTS } from '../../data/island'

export { ROCKS }
const FRUITS = ['apple', 'orange', 'peach'] as const
const FRUIT_COLOR: Record<(typeof FRUITS)[number], string> = { apple: '#e0453f', orange: '#f29a2e', peach: '#f6a7a0' }
export const isFruitTree = (i: number) => i % 4 === 2
const fruitOf = (i: number) => FRUITS[i % 3]
const MONEY = '__money'

type TreeDef = [number, number, number]

// ---------- 小工具 ----------
function hash(s: string) {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619)
  return ((h >>> 0) % 10000) / 10000
}
function pickWeighted<T extends string>(list: [T, number][], r: number) {
  const total = list.reduce((a, [, w]) => a + w, 0)
  let x = r * total
  for (const [id, w] of list) {
    x -= w
    if (x <= 0) return id
  }
  return list[0][0]
}
const toast = (t: string) => useUi.getState().showToast(t)
const around = (x: number, z: number, r0: number, r1: number) => {
  const a = Math.random() * Math.PI * 2
  const r = r0 + Math.random() * (r1 - r0)
  return { x: x + Math.cos(a) * r, z: z + Math.sin(a) * r }
}

// ---------- 特效狀態 ----------
const leafBursts: { x: number; y: number; z: number; t: number }[] = []
const rockHit = { i: -1, t: 0 }

// ---------- 動作 ----------
function seasonalTreeDrop(season: Season): [string, number][] {
  const base: [string, number][] = [['branch', 50], ['', 30], [MONEY, 4]]
  if (season === 'autumn') base.push(['acorn', 30])
  if (season === 'winter') base.push(['pinecone', 25])
  if (season === 'spring') base.push(['petal', 25])
  return base
}

/** 賽車島的樹：存檔的 id 另外加前綴，也不結果實 */
interface TreeSet { prefix?: string; fruit?: boolean; scene?: 'raceway' }

function shakeTree(i: number, [x, z, s]: TreeDef, { prefix = 'tree', fruit = true, scene }: TreeSet = {}) {
  leafBursts.push({ x, y: 1.6 * s, z, t: performance.now() })
  if (leafBursts.length > 4) leafBursts.shift()
  sfx('rustle')
  const g = useGame.getState()
  if (!g.gatherOnce(`${prefix}-${i}`)) return toast('沙沙沙……樹上已經沒有東西了')
  const add = useWorld.getState().addDrop
  if (fruit && isFruitTree(i)) {
    const f = fruitOf(i)
    for (let k = 0; k < 3; k++) add({ item: f, ...around(x, z, 0.8, 1.4), fromY: 1.5 * s, t: performance.now() + k * 120 })
    setTimeout(() => sfx('thud'), 450)
    return
  }
  const season = useUi.getState().season
  const n = Math.random() < 0.3 ? 2 : 1
  let got = false
  for (let k = 0; k < n; k++) {
    const id = pickWeighted(seasonalTreeDrop(season), Math.random())
    if (!id) continue
    got = true
    add({ item: id, ...around(x, z, 0.8, 1.4), fromY: 1.5 * s, t: performance.now() + k * 150, scene })
  }
  if (got) setTimeout(() => sfx('thud'), 450)
  else toast('沙沙沙……什麼都沒掉下來')
}

function hitRock(i: number, x: number, z: number) {
  rockHit.i = i
  rockHit.t = performance.now()
  sfx('knock')
  const g = useGame.getState()
  const n = [0, 1, 2].find((k) => !g.gathered(`rock-${i}-${k}`))
  if (n === undefined) return toast('叩叩……今天敲不出東西了')
  g.gatherOnce(`rock-${i}-${n}`)
  const id = pickWeighted([['stone', 55], ['clay', 28], ['iron', 14], [MONEY, 3]], Math.random())
  // 掉在石頭靠玩家這一側
  const dx = playerPos.x - x
  const dz = playerPos.z - z
  const d = Math.hypot(dx, dz) || 1
  const side = Math.atan2(dz, dx) + (Math.random() - 0.5) * 1.6
  useWorld.getState().addDrop({ item: id, x: x + Math.cos(side) * 1.7, z: z + Math.sin(side) * 1.7, fromY: 1.2 })
  void d
}

export function gatherInteractables(trees: TreeDef[], set?: TreeSet): Interactable[] {
  const fruit = set?.fruit ?? true
  const trs = trees.map(
    (t, i): Interactable => ({ id: `${set?.prefix ?? 'tree'}-${i}`, label: fruit && isFruitTree(i) ? `搖樹（${ITEMS[fruitOf(i)].name}）` : '搖樹', pos: { x: t[0], z: t[1] }, r: 0.45 * t[2] + 0.8, action: () => shakeTree(i, t, set) }),
  )
  if (set) return trs
  return [
    ...trs,
    ...ROCKS.map(([x, z], i): Interactable => ({ id: `rock-${i}`, label: '敲石頭', pos: { x, z }, r: 1.35, action: () => hitRock(i, x, z) })),
  ]
}

// ---------- 畫面 ----------
export function Gathering({ trees, scene, cat }: { trees: TreeDef[]; scene?: 'raceway'; cat?: number }) {
  useEffect(() => restoreGround(), [])
  if (scene)
    return (
      <>
        <Drops scene={scene} q={(cat ?? 1) / OUT_CAT} />
        <LeafBursts />
      </>
    )
  return (
    <>
      <FruitTrees trees={trees} />
      <Rocks />
      <Drops q={1} />
      <LeafBursts />
      <DailyGround />
    </>
  )
}

/** 果樹上的果實（今天搖過就不見） */
function FruitTrees({ trees }: { trees: TreeDef[] }) {
  const gather = useGame((s) => s.gather)
  const list = useMemo(() => trees.map((t, i) => ({ t, i })).filter(({ i }) => isFruitTree(i)), [trees])
  const mesh = useRef<THREE.InstancedMesh>(null)
  const count = list.length * 3
  useEffect(() => {
    const m = mesh.current
    if (!m) return
    const m4 = new THREE.Matrix4()
    const c = new THREE.Color()
    const today = todayKey()
    list.forEach(({ t: [x, z, s], i }, k) => {
      const gone = gather.day === today && gather.used.includes(`tree-${i}`)
      const spots = [[0.55, 1.45, 0.45], [-0.5, 1.25, 0.35], [0.1, 1.85, 0.6]]
      spots.forEach(([ox, oy, oz], j) => {
        const sc = gone ? 0 : 0.13 * s
        m4.makeScale(sc, sc, sc).setPosition(x + ox * s, oy * s, z + oz * s)
        m.setMatrixAt(k * 3 + j, m4)
        m.setColorAt(k * 3 + j, c.set(FRUIT_COLOR[fruitOf(i)]))
      })
    })
    m.instanceMatrix.needsUpdate = true
    if (m.instanceColor) m.instanceColor.needsUpdate = true
  }, [list, gather])
  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, count]} castShadow>
      <sphereGeometry args={[1, 10, 8]} />
      <meshToonMaterial color="#ffffff" />
    </instancedMesh>
  )
}

function Rocks() {
  const refs = useRef<(THREE.Group | null)[]>([])
  useFrame(() => {
    refs.current.forEach((g, i) => {
      if (!g) return
      const t = (performance.now() - rockHit.t) / 1000
      g.position.x = ROCKS[i][0] + (rockHit.i === i && t < 0.3 ? Math.sin(t * 60) * 0.05 * (1 - t / 0.3) : 0)
    })
  })
  return (
    <>
      {ROCKS.map(([x, z], i) => (
        <group key={i} ref={(g) => void (refs.current[i] = g)} position={[x, 0, z]} rotation-y={i * 1.3}>
          {/* 圓圓的鵝卵石：一顆大的、旁邊一顆小的 */}
          <mesh position-y={0.3} scale={[0.62, 0.44, 0.52]} castShadow receiveShadow material={clay('#b9b2a8')}>
            <sphereGeometry args={[0.7, 18, 12]} />
          </mesh>
          <mesh position={[-0.12, 0.52, -0.05]} scale={[0.36, 0.14, 0.3]} material={clay('#cbc5bc')}>
            <sphereGeometry args={[0.7, 14, 10]} />
          </mesh>
          <mesh position={[0.4, 0.13, 0.28]} scale={[0.24, 0.17, 0.2]} castShadow material={clay('#a9a299')}>
            <sphereGeometry args={[0.7, 12, 10]} />
          </mesh>
        </group>
      ))}
    </>
  )
}

// ---------- 地上的物品 ----------
const texCache = new Map<string, THREE.CanvasTexture>()
function iconTexture(icon: string) {
  let t = texCache.get(icon)
  if (t) return t
  const c = document.createElement('canvas')
  c.width = c.height = 96
  const g = c.getContext('2d')!
  if (!drawIcon(g, icon)) {
    g.font = '72px "Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif'
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.fillText(icon, 48, 54)
  }
  t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  texCache.set(icon, t)
  return t
}
/** 舊版 Windows 沒有的表情符號（樹枝、石頭）改用畫的 */
function drawIcon(g: CanvasRenderingContext2D, icon: string) {
  g.lineCap = 'round'
  if (icon === 'branch') {
    g.strokeStyle = '#7a5236'
    g.lineWidth = 12
    g.beginPath(); g.moveTo(16, 74); g.lineTo(80, 24); g.stroke()
    g.lineWidth = 8
    g.beginPath(); g.moveTo(46, 51); g.lineTo(40, 22); g.stroke()
    g.fillStyle = '#7fb05a'
    g.beginPath(); g.ellipse(38, 20, 10, 6, -0.6, 0, Math.PI * 2); g.fill()
    g.beginPath(); g.ellipse(82, 22, 10, 6, 0.5, 0, Math.PI * 2); g.fill()
    return true
  }
  if (icon === 'stone') {
    g.fillStyle = '#8f8a82'
    g.beginPath(); g.ellipse(48, 58, 34, 24, 0, 0, Math.PI * 2); g.fill()
    g.fillStyle = '#b4afa6'
    g.beginPath(); g.ellipse(40, 50, 16, 9, -0.3, 0, Math.PI * 2); g.fill()
    return true
  }
  return false
}
const DRAWN = new Set(['branch', 'stone'])
const iconOf = (item: string) => DRAWN.has(item) ? item : (item === MONEY ? '💰' : ITEMS[item]?.icon ?? '❔')
const nameOf = (item: string) => (item === MONEY ? '魚乾幣袋' : ITEMS[item]?.name ?? item)

function Drops({ scene, q }: { scene?: 'raceway'; q: number }) {
  const all = useWorld((s) => s.drops)
  const drops = useMemo(() => all.filter((d) => d.scene === scene), [all, scene])
  useEffect(() => {
    const list = drops.map(
      (d): Interactable => ({
        id: `drop-${d.key}`,
        label: `撿起${nameOf(d.item)}`,
        pos: { x: d.x, z: d.z },
        r: 1.4,
        action: () => pickUp(d),
      }),
    )
    return registerInteractables(list, true)
  }, [drops])
  return (
    <>
      {drops.map((d) => (
        <DropItem key={d.key} d={d} q={q} />
      ))}
    </>
  )
}

function pickUp(d: Drop) {
  const g = useGame.getState()
  if (d.item === MONEY) {
    const n = 80 + Math.floor(Math.random() * 5) * 20
    g.addMoney(n)
    toast(`撿到魚乾幣袋！🐟 +${n}`)
    sfx('coin')
  } else {
    g.addItem(d.item)
    g.bump('gathered')
    toast(`撿到 ${ITEMS[d.item].icon} ${ITEMS[d.item].name}`)
    sfx('pick')
    if (d.item === 'clover') emote('player', '🍀')
  }
  if (d.gid) g.gatherOnce(d.gid)
  useWorld.getState().removeDrop(d.key)
}

/** 掉落物在戶外的大小（配合放大的貓） */
const DROP_SIZE = 1.0
const REST = DROP_SIZE * 0.55

/** 立體掉落物的放大倍率（配合放大的貓） */
const MODEL_SCALE = 2.5

function DropItem({ d, q }: { d: Drop; q: number }) {
  return hasDropModel(d.item) ? <DropItem3D d={d} q={q} /> : <DropSprite d={d} q={q} />
}

/** 立體模型：從高處掉下、彈一下，然後躺在地上 */
function DropItem3D({ d, q }: { d: Drop; q: number }) {
  const g = useRef<THREE.Group>(null)
  const yaw = useMemo(() => ((d.key * 2.399) % (Math.PI * 2)), [d.key])
  useFrame(() => {
    if (!g.current) return
    const t = (performance.now() - d.t) / 1000
    let y = 0
    if (t < 0) y = -10
    else if (t < 0.45) y = d.fromY * (1 - (t / 0.45) ** 2)
    else if (t < 0.7) y = Math.sin(((t - 0.45) / 0.25) * Math.PI) * 0.25
    g.current.position.set(d.x, y, d.z)
  })
  return (
    <>
      <group ref={g} position={[d.x, -10, d.z]} rotation-y={yaw} scale={MODEL_SCALE * q}>
        <DropModel item={d.item} />
      </group>
      <mesh rotation-x={-Math.PI / 2} position={[d.x, 0.015, d.z]}>
        <circleGeometry args={[0.3 * q, 14]} />
        <meshBasicMaterial color="#000" transparent opacity={0.12} depthWrite={false} />
      </mesh>
    </>
  )
}

/** 沒有立體模型的東西才用圖示（保險用） */
function DropSprite({ d, q }: { d: Drop; q: number }) {
  const sp = useRef<THREE.Sprite>(null)
  const tex = useMemo(() => iconTexture(iconOf(d.item)), [d.item])
  useFrame((s) => {
    if (!sp.current) return
    const t = (performance.now() - d.t) / 1000
    let y = REST
    if (t < 0) y = -10
    else if (t < 0.45) y = d.fromY + (REST - d.fromY) * (t / 0.45) ** 2
    else if (t < 0.7) y = REST + Math.sin(((t - 0.45) / 0.25) * Math.PI) * 0.3
    else y = REST + Math.sin(s.clock.elapsedTime * 2 + d.key) * 0.04
    sp.current.position.set(d.x, y, d.z)
  })
  return (
    <>
      <sprite ref={sp} position={[d.x, -10, d.z]} scale={[DROP_SIZE * q, DROP_SIZE * q, 1]}>
        <spriteMaterial map={tex} transparent depthWrite={false} toneMapped={false} />
      </sprite>
      <mesh rotation-x={-Math.PI / 2} position={[d.x, 0.02, d.z]}>
        <circleGeometry args={[0.16, 12]} />
        <meshBasicMaterial color="#000" transparent opacity={0.13} depthWrite={false} />
      </mesh>
    </>
  )
}

/** 每天在草地上隨機出現幾樣東西（用日期當種子，撿過就不再出現） */
function DailyGround() {
  const hour = useUi((s) => s.hour)
  const season = useUi((s) => s.season)
  const day = todayKey()
  useEffect(() => {
    const w = useWorld.getState()
    const g = useGame.getState()
    const table: [string, number][] = [['branch', 40], ['stone', 22], ['clover', 4]]
    if (season === 'autumn') table.push(['acorn', 30])
    if (season === 'winter') table.push(['pinecone', 25])
    if (season === 'spring') table.push(['petal', 30])
    const shells: [string, number][] = [['shellClam', 40], ['shellScallop', 26], ['seaStar', 16], ['shellConch', 10], ['seaGlass', 7], ['pearl', 1.5]]
    const todays = new Set<string>()
    /** 從候選位置挑 n 個，放上今天的東西 */
    const scatter = (kind: string, spots: [number, number][], n: number, items: [string, number][], salt: string) => {
      const idx = spots.map((_, i) => i).sort((a, b) => hash(`${day}-${salt}${a}`) - hash(`${day}-${salt}${b}`)).slice(0, n)
      for (const i of idx) {
        const gid = `${kind}-${i}`
        todays.add(gid)
        if (g.gathered(gid) || w.drops.some((d) => d.gid === gid)) continue
        const [x, z] = spots[i]
        w.addDrop({ item: pickWeighted(items, hash(`${day}-${salt}item-${i}`)), x, z, fromY: 0.24, gid, t: performance.now() - 5000 })
      }
    }
    scatter('ground', GROUND_SPOTS, 6, table, '')
    scatter('beach', BEACH_SPOTS, 7, shells, 'beach')
    // 換日：清掉昨天的地上物品
    useWorld.setState((s) => ({ drops: s.drops.filter((d) => !d.gid || todays.has(d.gid)) }))
  }, [day, season])
  void hour
  return null
}

/** 搖樹時飄落的葉子 */
const LEAF_N = 36
function LeafBursts() {
  const mesh = useRef<THREE.InstancedMesh>(null)
  const season = useUi((s) => s.season)
  const seeds = useMemo(() => Array.from({ length: LEAF_N }, () => ({ a: Math.random() * Math.PI * 2, r: Math.random() * 0.9, sp: 0.6 + Math.random() * 0.6, ph: Math.random() * 6 })), [])
  const m4 = useMemo(() => new THREE.Matrix4(), [])
  const q = useMemo(() => new THREE.Quaternion(), [])
  const e = useMemo(() => new THREE.Euler(), [])
  const v = useMemo(() => new THREE.Vector3(), [])
  const sc = useMemo(() => new THREE.Vector3(), [])
  useFrame(() => {
    const m = mesh.current
    if (!m) return
    const now = performance.now()
    for (let i = 0; i < LEAF_N; i++) {
      const b = leafBursts[i % 4]
      const s = seeds[i]
      const t = b ? (now - b.t) / 1000 : 99
      if (!b || t > 1.6) {
        m.setMatrixAt(i, m4.makeScale(0, 0, 0))
        continue
      }
      v.set(b.x + Math.cos(s.a) * s.r + Math.sin(t * 3 + s.ph) * 0.2, Math.max(0.05, b.y - t * s.sp * 1.2), b.z + Math.sin(s.a) * s.r)
      e.set(t * 4 + s.ph, t * 3, s.ph)
      q.setFromEuler(e)
      sc.setScalar(0.09 * (1 - t / 1.6))
      m.setMatrixAt(i, m4.compose(v, q, sc))
    }
    m.instanceMatrix.needsUpdate = true
  })
  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, LEAF_N]} frustumCulled={false}>
      <circleGeometry args={[1, 5]} />
      <meshBasicMaterial color={SEASON_LOOK[season].leaf} side={THREE.DoubleSide} />
    </instancedMesh>
  )
}
