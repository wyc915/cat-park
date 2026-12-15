// 地上掉落物的立體軟陶模型（取代原本永遠面向鏡頭的平面貼圖）
// 每個模型以地面為 y=0、約 0.35 單位大小，外面再統一放大
import * as THREE from 'three'
import { tm } from './Props'

const sph = new THREE.SphereGeometry(1, 16, 12)
const cyl = new THREE.CylinderGeometry(1, 1, 1, 10)
const cone = new THREE.ConeGeometry(1, 1, 10)
const rock = new THREE.DodecahedronGeometry(1, 0)
const star = (() => {
  const s = new THREE.Shape()
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? 0.45 : 1
    const a = Math.PI / 2 + (i * Math.PI) / 5
    const x = Math.cos(a) * r
    const y = Math.sin(a) * r
    if (i) s.lineTo(x, y)
    else s.moveTo(x, y)
  }
  s.closePath()
  return new THREE.ExtrudeGeometry(s, { depth: 0.35, bevelEnabled: true, bevelThickness: 0.15, bevelSize: 0.12, bevelSegments: 2 })
})()

type V3 = [number, number, number]
const M = ({ g, c, p, s, r }: { g: THREE.BufferGeometry; c: string; p: V3; s: V3 | number; r?: V3 }) => (
  <mesh geometry={g} material={tm(c)} position={p} scale={s} rotation={r} castShadow />
)

const Leaf = ({ p, r, c = '#7fb05a', s = 1 }: { p: V3; r: V3; c?: string; s?: number }) => (
  <M g={sph} c={c} p={p} s={[0.07 * s, 0.02 * s, 0.045 * s]} r={r} />
)

function Branch() {
  return (
    <group rotation={[0, 0.5, 0]}>
      <M g={cyl} c="#8a5d3b" p={[0, 0.04, 0]} s={[0.035, 0.5, 0.035]} r={[0, 0, Math.PI / 2]} />
      <M g={cyl} c="#8a5d3b" p={[0.05, 0.05, 0.07]} s={[0.024, 0.18, 0.024]} r={[Math.PI / 2, 0, -0.9]} />
      <Leaf p={[0.13, 0.06, 0.13]} r={[0, 0.6, 0]} />
      <Leaf p={[-0.25, 0.05, 0.02]} r={[0, -0.3, 0]} />
    </group>
  )
}

const Stone = () => (
  <group>
    <M g={rock} c="#9a958c" p={[0, 0.09, 0]} s={[0.17, 0.1, 0.14]} r={[0.2, 0.4, 0]} />
    <M g={rock} c="#b4afa6" p={[0.1, 0.05, 0.08]} s={0.06} r={[0.5, 0, 0.3]} />
  </group>
)

const Iron = () => (
  <group>
    <M g={rock} c="#6d7480" p={[0, 0.1, 0]} s={[0.15, 0.12, 0.13]} r={[0.3, 0.2, 0.1]} />
    <M g={rock} c="#a9b6c4" p={[0.06, 0.17, 0.05]} s={0.05} r={[0.6, 0.3, 0]} />
    <M g={rock} c="#c58a5a" p={[-0.08, 0.13, 0.07]} s={0.035} />
  </group>
)

const Clay = () => (
  <group>
    <M g={sph} c="#b9765a" p={[0, 0.08, 0]} s={[0.17, 0.09, 0.15]} />
    <M g={sph} c="#c98a6c" p={[0.05, 0.14, -0.02]} s={[0.09, 0.06, 0.08]} />
  </group>
)

const Acorn = () => (
  <group rotation={[0, 0, 1.3]} position={[0, 0.1, 0]}>
    <M g={sph} c="#b9824e" p={[0, -0.03, 0]} s={[0.09, 0.12, 0.09]} />
    <M g={sph} c="#7a5236" p={[0, 0.05, 0]} s={[0.1, 0.06, 0.1]} />
    <M g={cyl} c="#6a4630" p={[0, 0.12, 0]} s={[0.015, 0.06, 0.015]} />
  </group>
)

/** 松果：一層層往上縮小的鱗片 */
function Pinecone() {
  const scales: { p: V3; r: V3; s: number }[] = []
  const tiers = 6
  for (let t = 0; t < tiers; t++) {
    const k = t / (tiers - 1)
    const y = -0.13 + t * 0.052
    const rad = 0.095 * Math.sin(0.35 + k * 2.4) + 0.01
    const n = t === tiers - 1 ? 4 : 8
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + t * 0.4
      scales.push({ p: [Math.cos(a) * rad, y, Math.sin(a) * rad], r: [0, -a, -0.5], s: 0.045 * (0.75 + Math.sin(0.35 + k * 2.4) * 0.35) })
    }
  }
  return (
    <group rotation={[0, 0.4, 1.4]} position={[0, 0.1, 0]}>
      <M g={sph} c="#6e4a30" p={[0, 0, 0]} s={[0.085, 0.16, 0.085]} />
      {scales.map((q, i) => (
        <mesh key={i} geometry={sph} material={tm(i % 2 ? '#94653f' : '#a8744a')} position={q.p} rotation={q.r} scale={[q.s * 1.1, q.s * 0.5, q.s]} castShadow />
      ))}
      <M g={cyl} c="#5c3d28" p={[0, -0.17, 0]} s={[0.018, 0.05, 0.018]} />
    </group>
  )
}

const Petal = () => (
  <group position={[0, 0.03, 0]}>
    <M g={sph} c="#f6b3c6" p={[0, 0, 0]} s={[0.09, 0.02, 0.06]} r={[0.2, 0.3, 0.1]} />
    <M g={sph} c="#f9c9d6" p={[0.1, 0.01, 0.06]} s={[0.08, 0.02, 0.05]} r={[-0.1, -0.8, 0]} />
    <M g={sph} c="#f2a0b7" p={[-0.07, 0.02, 0.08]} s={[0.07, 0.02, 0.045]} r={[0.1, 1.2, 0.2]} />
  </group>
)

const Clover = () => (
  <group position={[0, 0.06, 0]}>
    {[0, 1, 2, 3].map((i) => {
      const a = (i * Math.PI) / 2 + 0.3
      return <M key={i} g={sph} c="#5fae5a" p={[Math.cos(a) * 0.065, 0, Math.sin(a) * 0.065]} s={[0.07, 0.02, 0.055]} r={[0, -a, 0]} />
    })}
    <M g={sph} c="#3f8f45" p={[0, 0.01, 0]} s={0.025} />
    <M g={cyl} c="#4f9a4a" p={[0.06, -0.03, 0.08]} s={[0.012, 0.14, 0.012]} r={[1.2, 0.6, 0]} />
  </group>
)

const Fruit = ({ c, leaf = '#6fae4f', peach }: { c: string; leaf?: string; peach?: boolean }) => (
  <group position={[0, 0.13, 0]}>
    <M g={sph} c={c} p={[0, 0, 0]} s={[0.13, peach ? 0.13 : 0.12, 0.13]} />
    {peach && <M g={sph} c="#f8c1b6" p={[0.05, 0.03, 0.08]} s={0.05} />}
    <M g={cyl} c="#6a4630" p={[0, 0.13, 0]} s={[0.012, 0.06, 0.012]} r={[0, 0, 0.2]} />
    <Leaf p={[0.05, 0.14, 0]} r={[0, 0, 0.5]} c={leaf} />
  </group>
)

const MoneyBag = () => (
  <group>
    <M g={sph} c="#e6cc96" p={[0, 0.13, 0]} s={[0.16, 0.14, 0.16]} />
    <M g={cyl} c="#e6cc96" p={[0, 0.27, 0]} s={[0.05, 0.06, 0.05]} />
    <M g={sph} c="#d2b47a" p={[0, 0.32, 0]} s={[0.08, 0.04, 0.08]} />
    <M g={cyl} c="#c9746a" p={[0, 0.25, 0]} s={[0.065, 0.02, 0.065]} />
    {/* 小魚記號 */}
    <M g={sph} c="#6fa8d6" p={[0, 0.14, 0.152]} s={[0.05, 0.03, 0.01]} />
    <M g={cone} c="#6fa8d6" p={[0.065, 0.14, 0.15]} s={[0.025, 0.035, 0.01]} r={[0, 0, -Math.PI / 2]} />
  </group>
)

const StarPiece = () => (
  <mesh geometry={star} material={tm('#ffd55c')} position={[0, 0.05, -0.02]} rotation={[-Math.PI / 2 + 0.25, 0, 0.3]} scale={0.14} castShadow />
)

/** 扇形的貝殼：一條條放射狀的稜 */
const Fan = ({ c, c2, n = 7 }: { c: string; c2: string; n?: number }) => (
  <group position={[0, 0.05, 0.06]} rotation={[-0.25, 0.4, 0]}>
    {Array.from({ length: n }, (_, i) => {
      const a = ((i / (n - 1)) * 2 - 1) * 1.05
      const l = 0.12 - Math.abs(a) * 0.02
      return <M key={i} g={sph} c={i % 2 ? c : c2} p={[Math.sin(a) * l, 0.01, -Math.cos(a) * l]} s={[0.032, 0.035, 0.12]} r={[0, -a, 0]} />
    })}
    <M g={sph} c={c} p={[0, 0, 0.03]} s={[0.06, 0.03, 0.035]} />
  </group>
)

const Conch = () => (
  <group position={[0, 0.1, 0]} rotation={[0, 0.5, 1.35]}>
    {[0.1, 0.085, 0.065, 0.045, 0.028].map((r, i) => (
      <M key={i} g={sph} c={i % 2 ? '#f0b48c' : '#f8d8bc'} p={[Math.sin(i * 1.3) * 0.012, -0.07 + i * 0.062, 0]} s={[r, r * 0.62, r]} />
    ))}
    <M g={sph} c="#f39a8c" p={[0.05, -0.1, 0.06]} s={[0.05, 0.085, 0.03]} />
  </group>
)

const SeaStar = () => (
  <group position={[0, 0.04, 0]} rotation={[0, 0.3, 0]}>
    <mesh geometry={star} material={tm('#f0875a')} rotation={[-Math.PI / 2, 0, 0]} scale={0.15} castShadow />
    {[0, 1, 2, 3, 4].map((i) => {
      const a = (i / 5) * Math.PI * 2
      return <M key={i} g={sph} c="#fbd0a8" p={[Math.sin(a) * 0.07, 0.05, -Math.cos(a) * 0.07]} s={0.014} />
    })}
  </group>
)

const SeaGlass = () => (
  <group position={[0, 0.05, 0]}>
    <M g={sph} c="#8fdcc8" p={[-0.05, 0, 0]} s={[0.1, 0.045, 0.075]} r={[0, 0.5, 0.1]} />
    <M g={sph} c="#a8d4f0" p={[0.09, -0.01, 0.05]} s={[0.07, 0.035, 0.055]} r={[0, -0.6, 0]} />
  </group>
)

/** 打開的貝殼裡有一顆珍珠 */
const Pearl = () => (
  <group>
    <Fan c="#cbb8d8" c2="#e4d8ee" />
    <M g={sph} c="#fffaf2" p={[0, 0.12, 0]} s={0.065} />
  </group>
)

const MODELS: Record<string, () => React.JSX.Element> = {
  branch: Branch,
  stone: Stone,
  iron: Iron,
  clay: Clay,
  acorn: Acorn,
  pinecone: Pinecone,
  petal: Petal,
  clover: Clover,
  apple: () => <Fruit c="#e0453f" />,
  orange: () => <Fruit c="#f29a2e" leaf="#5f9e48" />,
  peach: () => <Fruit c="#f6a7a0" peach />,
  __money: MoneyBag,
  starPiece: StarPiece,
  shellClam: () => <Fan c="#e8d2b4" c2="#f6ead6" n={5} />,
  shellScallop: () => <Fan c="#f29a8c" c2="#fbcabc" />,
  shellConch: Conch,
  seaStar: SeaStar,
  seaGlass: SeaGlass,
  pearl: Pearl,
}

export const hasDropModel = (item: string) => item in MODELS

export function DropModel({ item }: { item: string }) {
  const C = MODELS[item]
  return C ? <C /> : null
}
