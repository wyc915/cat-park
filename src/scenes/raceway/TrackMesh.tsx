// 賽道：路面、紅白路緣、虛線、起跑線、甜甜圈輪胎牆，以及立體交叉橋的橋體、隧道
import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { TRACK, WALL, type Track, type TrackSample } from '../../systems/raceTrack'
import { clay } from '../common/Building'
import { CatArch } from './parts'

const MAT = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 })
const DONUT = new THREE.TorusGeometry(0.32, 0.2, 6, 12).rotateX(Math.PI / 2)
const FROST = ['#f6a9b8', '#fff3e2', '#a9dcc9', '#ffd08a', '#b9c9f2']

/** 一條賽道的所有幾何資料（每條賽道建一次） */
function build(T: Track) {
  const P = T.pts
  const N = P.length
  const HW = T.halfWidth
  /** 橋下要淨空的範圍（離交叉點的距離）與橋面厚度 */
  const OPEN = 5.2
  const DECK = 0.32

  /** seg：這一小段的編號（從 P[seg] 到 P[seg+1]），兩端用同一個 seg，橋洞的開口才會是垂直切齊的 */
  type Edge = (p: TrackSample, seg: number) => [lat: number, y: number]
  /** 沿著賽道拉一條帶子：a、b 是兩側（右邊為正）；pick 決定這一段的顏色，null = 不畫 */
  function strip(a: Edge, b: Edge, pick: (i: number) => string | null) {
    const pos: number[] = []
    const col: number[] = []
    const c = new THREE.Color()
    const at = (p: TrackSample, e: Edge, seg: number) => {
      const [l, y] = e(p, seg)
      return [p.x - p.tz * l, y, p.z + p.tx * l]
    }
    for (let i = 0; i < N; i++) {
      const k = pick(i)
      if (!k) continue
      const p = P[i], q = P[(i + 1) % N]
      const A = at(p, a, i), B = at(p, b, i), C = at(q, a, i), D = at(q, b, i)
      pos.push(...A, ...B, ...C, ...B, ...D, ...C)
      c.set(k)
      for (let j = 0; j < 6; j++) col.push(c.r, c.g, c.b)
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3))
    // 共用頂點再算法線：斜坡又轉彎時每個三角形不是同一個平面，各算各的會看到一條條斜線
    const smooth = mergeVertices(g)
    g.dispose()
    smooth.computeVertexNormals()
    return smooth
  }
  const flat = (l: number, dy: number): Edge => (p) => [l, p.y + dy]
  const every = (n: number, a: string, b: string | null) => (i: number) => (Math.floor(i / n) % 2 ? b : a)
  const X = T.crossing
  const nearBridge = (p: TrackSample) => !!X && Math.abs(p.s - X.sOver) < OPEN
  /** 架空的橋面（爬坡的賽道路面也會高於 0，但那是地形，不是橋） */
  const deck = (p: TrackSample) => !!X && p.y > 0.02
  /** 這一小段是不是在橋洞上（任一端在淨空範圍內就算） */
  const openSeg = (i: number) => nearBridge(P[i]) || nearBridge(P[(i + 1) % N])
  /** 橋體側面：斜坡是實心的，跨過橋下賽道的那段只有橋板。
   *  以「段」判斷，開口兩端才是垂直的；用點判斷的話，交界那段會斜成一片尖尖的三角形垂在橋下 */
  const bottom = (p: TrackSample, seg: number) => (openSeg(seg) ? p.y - DECK : -0.1)
  const raised = (c: string) => (i: number) => (deck(P[i]) ? c : null)
  const OUTER = WALL + 0.5

  const ROAD = [
    // 橋上路面兩側是奶油色橋面（平地的緩衝區是 VERGE，跟著季節換色）
    strip(flat(-OUTER, 0.03), flat(OUTER, 0.03), (i) => (deck(P[i]) ? '#f3e6cf' : null)),
    strip(flat(-HW, 0.05), flat(HW, 0.05), () => '#a9a5ab'),
    ...[-1, 1].map((s) => strip(flat(s * HW - 0.22, 0.07), flat(s * HW + 0.22, 0.07), every(4, '#f2857c', '#fffaf0'))),
    strip(flat(-0.07, 0.065), flat(0.07, 0.065), every(3, '#fffaf0', null)),
  ]
  const VERGE = strip(flat(-OUTER, 0.03), flat(OUTER, 0.03), (i) => (deck(P[i]) ? null : '#ffffff'))
  const BRIDGE = !X ? [] : [
    strip((p) => [-OUTER, p.y + 0.03], (p, i) => [-OUTER, bottom(p, i)], raised('#eadcc4')),
    strip((p, i) => [OUTER, bottom(p, i)], (p) => [OUTER, p.y + 0.03], raised('#eadcc4')),
    strip((p) => [OUTER, p.y - DECK], (p) => [-OUTER, p.y - DECK], (i) => (openSeg(i) ? '#d8c8ae' : null)), // 橋板底面
  ]

  const TIRES = [-1, 1].flatMap((side) => {
    const out: [number, number, number][] = []
    for (const p of P) {
      const x = p.x - p.tz * WALL * side
      const z = p.z + p.tx * WALL * side
      const last = out[out.length - 1]
      if (!last || Math.hypot(x - last[0], z - last[2]) >= 1.06) out.push([x, p.y, z])
    }
    // 繞一圈回到起點，最後一顆和第一顆太近就拿掉
    const [a, b] = [out[0], out[out.length - 1]]
    if (Math.hypot(a[0] - b[0], a[2] - b[2]) < 0.9) out.pop()
    return out
  })
  /** 斜坡在橋洞兩邊的端面：放在開口的第一段起點與最後一段終點，剛好接在實心側面結束的地方 */
  const OPEN_SEGS = P.map((_, i) => i).filter(openSeg)
  const ENDS = X ? [P[OPEN_SEGS[0]], P[(OPEN_SEGS[OPEN_SEGS.length - 1] + 1) % N]] : []
  return { P, ROAD, VERGE, BRIDGE, TIRES, ENDS, OUTER, TUNNEL: T.tunnel ? tunnelOf(T, OUTER + 0.35) : null }
}

/** 隧道：沿著路面拉一個半橢圓的拱殼（內外兩層），兩頭加一圈粉紅色的洞口，頂上每隔一段一盞燈 */
function tunnelOf(T: Track, R: number) {
  const H = 4.3 // 拱頂高
  const RING = 14
  const P = T.pts.filter((p) => p.s >= T.tunnel![0] && p.s <= T.tunnel![1])
  const shell = (r: number, h: number, inner: boolean) => {
    const pos: number[] = []
    const ring = (p: TrackSample) =>
      Array.from({ length: RING + 1 }, (_, k) => {
        const a = (k / RING) * Math.PI
        const l = Math.cos(a) * r
        return [p.x - p.tz * l, p.y + Math.sin(a) * h, p.z + p.tx * l]
      })
    for (let i = 0; i + 1 < P.length; i++) {
      const A = ring(P[i]), B = ring(P[i + 1])
      for (let k = 0; k < RING; k++) {
        const q = [A[k], A[k + 1], B[k], A[k + 1], B[k + 1], B[k]]
        if (inner) [q[1], q[2]] = [q[2], q[1]], [q[4], q[5]] = [q[5], q[4]]
        for (const v of q) pos.push(...v)
      }
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
    const smooth = mergeVertices(g)
    g.dispose()
    smooth.computeVertexNormals()
    return smooth
  }
  const portals = [P[0], P[P.length - 1]].map((p) => ({ p, yaw: Math.atan2(p.tx, p.tz) }))
  const lamps = P.filter((_, i) => i % 14 === 7).map((p) => [p.x, p.y + H - 0.25, p.z] as [number, number, number])
  return { outer: shell(R + 0.45, H + 0.45, false), inner: shell(R, H, true), portals, lamps, R, H }
}
const cache = new Map<Track, ReturnType<typeof build>>()
const geoOf = (T: Track) => cache.get(T) ?? cache.set(T, build(T)).get(T)!

/** 分成幾段各自繪製，畫面外的那幾段就不用畫 */
const CHUNK = 60
function Tires({ tires }: { tires: [number, number, number][] }) {
  return (
    <>
      {Array.from({ length: Math.ceil(tires.length / CHUNK) }, (_, i) => <TireChunk key={i} tires={tires} from={i * CHUNK} />)}
    </>
  )
}

function TireChunk({ tires, from }: { tires: [number, number, number][]; from: number }) {
  const list = useMemo(() => tires.slice(from, from + CHUNK), [tires, from])
  const ref = useRef<THREE.InstancedMesh>(null)
  useLayoutEffect(() => {
    const mesh = ref.current!
    const m = new THREE.Matrix4()
    const c = new THREE.Color()
    list.forEach(([x, y, z], i) => {
      mesh.setMatrixAt(i, m.makeTranslation(x, y + 0.24, z))
      mesh.setColorAt(i, c.set(FROST[(from + i) % FROST.length]))
    })
    mesh.instanceMatrix.needsUpdate = true
    mesh.computeBoundingSphere()
  }, [list, from])
  return (
    <instancedMesh ref={ref} args={[DONUT, undefined, list.length]} castShadow receiveShadow>
      <meshStandardMaterial roughness={0.9} />
    </instancedMesh>
  )
}

/** 隧道內壁：自己帶一點暖光（燈照著的感覺），不然頂上朝下的那面只會是暗棕色 */
const TUNNEL_IN = new THREE.MeshStandardMaterial({ color: '#f7ead6', emissive: '#c9a27a', emissiveIntensity: 0.55, roughness: 0.95 })
const LAMP = new THREE.SphereGeometry(0.22, 10, 8)
const LAMP_MAT = new THREE.MeshStandardMaterial({ color: '#fff1c4', emissive: '#ffd98a', emissiveIntensity: 1.4 })
function Tunnel({ t }: { t: NonNullable<ReturnType<typeof tunnelOf>> }) {
  const arch = useMemo(() => new THREE.TorusGeometry(t.R + 0.25, 0.42, 8, 20, Math.PI), [t])
  useEffect(() => () => arch.dispose(), [arch])
  return (
    <>
      <mesh geometry={t.outer} material={clay('#f6dcc8')} castShadow receiveShadow />
      {/* 內壁不吃陰影：不然整段隧道黑成一片，看不清楚彎道 */}
      <mesh geometry={t.inner} material={TUNNEL_IN} />
      {t.portals.map(({ p, yaw }, i) => (
        <group key={i} position={[p.x, p.y, p.z]} rotation-y={yaw}>
          {/* 洞口：粉紅拱圈，壓扁成跟拱殼一樣的高度 */}
          <mesh geometry={arch} material={clay('#f2a7b8')} scale={[1, t.H / t.R, 1]} castShadow />
        </group>
      ))}
      {t.lamps.map((p, i) => <mesh key={i} geometry={LAMP} material={LAMP_MAT} position={p} />)}
    </>
  )
}

export function TrackMesh({ verge }: { verge: string }) {
  const { P, ROAD, VERGE, BRIDGE, TIRES, ENDS, OUTER, TUNNEL } = geoOf(TRACK)
  const a = P[0]
  const cell = 0.5
  return (
    <>
      <mesh geometry={VERGE} material={clay(verge)} receiveShadow />
      {/* 第一條是整個橋面：也要投影，不然斜坡的影子只有兩道側牆，中間會漏光成一條條的 */}
      {ROAD.map((g, i) => <mesh key={i} geometry={g} material={MAT} receiveShadow castShadow={i === 0} />)}
      {BRIDGE.map((g, i) => <mesh key={i} geometry={g} material={MAT} receiveShadow castShadow />)}
      {ENDS.map((p, i) => (
        <mesh key={i} position={[p.x, (p.y - 0.1) / 2, p.z]} rotation-y={Math.atan2(p.tx, p.tz)} receiveShadow castShadow material={clay('#eadcc4')}>
          <boxGeometry args={[OUTER * 2 - 0.02, p.y + 0.08, 0.2]} />
        </mesh>
      ))}
      <Tires tires={TIRES} />
      {TUNNEL && <Tunnel t={TUNNEL} />}
      <group position={[a.x, a.y, a.z]} rotation-y={Math.atan2(a.tx, a.tz)}>
        {Array.from({ length: 30 }, (_, i) => (
          <mesh key={i} position={[((i % 10) - 4.5) * cell, 0.08, (Math.floor(i / 10) - 1) * cell]} rotation-x={-Math.PI / 2} receiveShadow material={clay((i + Math.floor(i / 10)) % 2 ? '#5f5a63' : '#fffaf0')}>
            <planeGeometry args={[cell, cell]} />
          </mesh>
        ))}
        <CatArch span={9.6} height={5.2} s={1.3} />
      </group>
    </>
  )
}
