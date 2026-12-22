import type { Cone, Flavor, Topping } from '../systems/iceCream'

/** 冰淇淋口味：亮面、本色、陰影，加上口味的小顆粒 */
export const SCOOP: Record<Flavor, { light: string; fill: string; shade: string; bit?: string; name: string }> = {
  straw: { light: '#ffe1ea', fill: '#f7a9bd', shade: '#d9748f', bit: '#d9405e', name: '草莓' },
  vanilla: { light: '#fff8dc', fill: '#fbe3a0', shade: '#e2b862', bit: '#5a3a22', name: '香草' },
  mint: { light: '#e6fff4', fill: '#a6e3c8', shade: '#6dbf9e', bit: '#f4fffa', name: '薄荷' },
  choco: { light: '#b98a6e', fill: '#8a5a42', shade: '#5a3426', bit: '#3e2218', name: '巧克力' },
  blue: { light: '#ece2ff', fill: '#b9a2e6', shade: '#8466c6', bit: '#5d3f9e', name: '藍莓' },
  milk: { light: '#ffffff', fill: '#fbf6ec', shade: '#ddcfba', name: '牛奶' },
}

/** 漸層和紋理，畫面裡所有食材共用 */
export function IceDefs() {
  return (
    <defs>
      {(Object.keys(SCOOP) as Flavor[]).map((f) => (
        <radialGradient key={f} id={`icg-${f}`} cx="0.36" cy="0.3" r="0.78">
          <stop offset="0" stopColor={SCOOP[f].light} />
          <stop offset="0.5" stopColor={SCOOP[f].fill} />
          <stop offset="1" stopColor={SCOOP[f].shade} />
        </radialGradient>
      ))}
      <linearGradient id="icg-cone" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#d88f44" />
        <stop offset="0.35" stopColor="#f3c27c" />
        <stop offset="0.7" stopColor="#e7a85c" />
        <stop offset="1" stopColor="#c27a34" />
      </linearGradient>
      <linearGradient id="icg-rim" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#f8d49a" />
        <stop offset="1" stopColor="#d6934a" />
      </linearGradient>
      <pattern id="icp-waffle" width="22" height="22" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
        <rect width="22" height="22" fill="none" />
        <path d="M0 0 H22 M0 0 V22" stroke="#b46d2e" strokeWidth="3.4" opacity="0.55" />
        <path d="M2 2.5 H20 M2.5 2 V20" stroke="#ffe2b0" strokeWidth="1.4" opacity="0.45" />
      </pattern>
      <radialGradient id="icg-cherry" cx="0.35" cy="0.32" r="0.75">
        <stop offset="0" stopColor="#ff8f98" />
        <stop offset="0.35" stopColor="#e2324c" />
        <stop offset="1" stopColor="#87101f" />
      </radialGradient>
      <linearGradient id="icg-stem" x1="0" y1="1" x2="1" y2="0">
        <stop offset="0" stopColor="#6e9a3c" />
        <stop offset="1" stopColor="#8a5a2c" />
      </linearGradient>
      <radialGradient id="icg-choc" cx="0.35" cy="0.3" r="0.8">
        <stop offset="0" stopColor="#c08a68" />
        <stop offset="0.45" stopColor="#6e4130" />
        <stop offset="1" stopColor="#2f170f" />
      </radialGradient>
      <linearGradient id="icg-pan" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#cfd6db" />
        <stop offset="0.25" stopColor="#f6f9fb" />
        <stop offset="0.6" stopColor="#e3e9ed" />
        <stop offset="1" stopColor="#b9c2c8" />
      </linearGradient>
      <linearGradient id="icg-glass" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#dff1f7" stopOpacity="0.75" />
        <stop offset="0.3" stopColor="#ffffff" stopOpacity="0.35" />
        <stop offset="1" stopColor="#c6e2ec" stopOpacity="0.7" />
      </linearGradient>
      <linearGradient id="icg-cer" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#6fb894" />
        <stop offset="0.3" stopColor="#d4f4e5" />
        <stop offset="0.55" stopColor="#a9e2c8" />
        <stop offset="1" stopColor="#5fa585" />
      </linearGradient>
      <radialGradient id="icg-cerIn" cx="0.5" cy="0.2" r="0.8">
        <stop offset="0" stopColor="#4f8f72" />
        <stop offset="1" stopColor="#7cc3a3" />
      </radialGradient>
      <linearGradient id="icg-bowl" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#efe2d0" />
        <stop offset="0.35" stopColor="#fffaf2" />
        <stop offset="1" stopColor="#e2d0b8" />
      </linearGradient>
    </defs>
  )
}

/** 小顆粒：香草籽、草莓果肉、巧克力碎、藍莓果醬 */
const BITS = [[-22, -14, 0.9], [8, -24, 1], [24, -2, 0.8], [-6, 6, 1.1], [-30, 8, 0.7], [16, 16, 0.9], [-12, -30, 0.7], [32, -20, 0.6]]

/** 一球冰淇淋：圓頂、挖出來的捲邊、紋路和顆粒。原點在球心，半徑 r */
export function Scoop({ f, r = 47 }: { f: Flavor; r?: number }) {
  const c = SCOOP[f]
  const k = r / 47
  // 球底下一圈波浪捲邊
  const skirt = Array.from({ length: 7 }, (_, i) => {
    const x0 = -52 + i * (104 / 7)
    return `Q ${x0 + 104 / 14} ${30 + (i % 2 ? 14 : 18)} ${x0 + 104 / 7} ${26 + (i % 3) * 2}`
  }).join(' ')
  return (
    <g transform={`scale(${k})`}>
      <path d={`M-52 22 ${skirt} L 50 14 Q 40 34 0 38 Q -40 34 -52 22 Z`} fill={c.shade} />
      <path d={`M-52 20 ${skirt} L 52 20 Q 58 -10 40 -30 Q 22 -50 0 -50 Q -26 -50 -44 -30 Q -60 -8 -52 20 Z`} fill={`url(#icg-${f})`} />
      <g fill="none" stroke={c.light} strokeLinecap="round" opacity={0.75}>
        <path d="M-36 -18 Q -20 -36 4 -38" strokeWidth={5} />
        <path d="M-40 6 Q -18 -10 14 -12 Q 32 -12 42 -2" strokeWidth={4} opacity={0.6} />
      </g>
      <g fill="none" stroke={c.shade} strokeLinecap="round" opacity={0.45}>
        <path d="M-30 16 Q -8 6 24 10" strokeWidth={4} />
        <path d="M10 -30 Q 30 -26 40 -12" strokeWidth={3} />
      </g>
      {c.bit &&
        BITS.map(([x, y, s], i) =>
          f === 'vanilla' ? (
            <circle key={i} cx={x} cy={y} r={1.8 * s} fill={c.bit} opacity={0.7} />
          ) : f === 'mint' ? (
            <ellipse key={i} cx={x} cy={y} rx={3.4 * s} ry={2.2 * s} fill={i % 2 ? '#4a2a1e' : c.bit} opacity={0.75} transform={`rotate(${i * 40} ${x} ${y})`} />
          ) : (
            <ellipse key={i} cx={x} cy={y} rx={4.6 * s} ry={3 * s} fill={c.bit} opacity={f === 'choco' ? 0.8 : 0.55} transform={`rotate(${i * 50} ${x} ${y})`} />
          ),
        )}
      <ellipse cx={-20} cy={-28} rx={15} ry={8} fill="#fff" opacity={0.6} transform="rotate(-30 -20 -28)" />
      <circle cx={-34} cy={-12} r={3.5} fill="#fff" opacity={0.55} />
    </g>
  )
}

/** 威化甜筒本體：尖端在 (0,0)，上緣在 top */
export function ConeBody({ top = -118 }: { top?: number }) {
  const shape = `M-52 ${top} L 52 ${top} L 6 -4 Q 0 4 -6 -4 Z`
  return (
    <g>
      <path d={shape} fill="url(#icg-cone)" />
      <path d={shape} fill="url(#icp-waffle)" />
      <path d={shape} fill="none" stroke="#b36c2c" strokeWidth={3.5} strokeLinejoin="round" />
      <path d={`M-44 ${top + 8} L -4 -8`} stroke="#fff3d6" strokeWidth={4} opacity={0.35} strokeLinecap="round" />
      <rect x={-57} y={top - 12} width={114} height={22} rx={11} fill="url(#icg-rim)" stroke="#b36c2c" strokeWidth={3} />
      <path d={`M-48 ${top - 4} H 30`} stroke="#fff1d2" strokeWidth={4} strokeLinecap="round" opacity={0.6} />
    </g>
  )
}

/** 一支甜筒：尖端在 (0,0)，往上疊球。訂單泡泡和工作台共用 */
export function ConeArt({ cone }: { cone: Cone }) {
  const top = -118
  const cy = (i: number) => top - 22 - i * 56
  return (
    <g>
      <ConeBody top={top} />
      {cone.scoops.map((f, i) => (
        <g key={i} transform={`translate(0 ${cy(i)})`}>
          <Scoop f={f} />
        </g>
      ))}
      {cone.topping && cone.scoops.length > 0 && (
        <g transform={`translate(0 ${cy(cone.scoops.length - 1) - 44})`}>
          <ToppingArt t={cone.topping} />
        </g>
      )}
    </g>
  )
}

/** 亮晶晶的櫻桃：原點在果實中心 */
export function Cherry({ r = 19, stem = 1 }: { r?: number; stem?: number }) {
  return (
    <g>
      <path d={`M2 ${-r * 0.7} q ${6 * stem} ${-r * 1.3} ${r * 1.15 * stem} ${-r * 1.8}`} stroke="url(#icg-stem)" strokeWidth={r * 0.24} fill="none" strokeLinecap="round" />
      <circle r={r} fill="url(#icg-cherry)" />
      <path d={`M${-r * 0.35} ${-r * 0.78} q ${r * 0.35} ${r * 0.22} ${r * 0.7} 0`} stroke="#7d0f1e" strokeWidth={r * 0.12} fill="none" opacity={0.5} strokeLinecap="round" />
      <ellipse cx={-r * 0.38} cy={-r * 0.34} rx={r * 0.26} ry={r * 0.16} fill="#fff" opacity={0.85} transform={`rotate(-35 ${-r * 0.38} ${-r * 0.34})`} />
      <circle cx={r * 0.42} cy={r * 0.38} r={r * 0.1} fill="#fff" opacity={0.35} />
    </g>
  )
}

/** 水滴形巧克力豆：原點在底部中心 */
export function ChocDrop({ s = 1, rot = 0 }: { s?: number; rot?: number }) {
  return (
    <g transform={`rotate(${rot}) scale(${s})`}>
      <path d="M-9 0 Q -10 -6 -4 -11 Q 0 -15 1 -18 Q 3 -12 7 -8 Q 11 -3 9 0 Q 0 3 -9 0 Z" fill="url(#icg-choc)" />
      <path d="M-4 -7 Q -1 -11 0 -14" stroke="#c89a7c" strokeWidth={1.6} fill="none" strokeLinecap="round" opacity={0.8} />
    </g>
  )
}

const CHIP_SPOTS = [[-28, 4, 0.9, -20], [-8, -6, 1, 10], [14, -2, 0.9, 30], [32, 8, 0.8, -10], [-36, 18, 0.8, 40], [2, 12, 1, -35], [20, 20, 0.8, 15], [-18, 16, 0.9, 60]]

/** 甜筒頂上的配料：原點在最上面那球的頂端 */
export function ToppingArt({ t }: { t: Topping }) {
  if (t === 'cherry')
    return (
      <g transform="translate(0 -4)">
        <Cherry />
      </g>
    )
  return (
    <g transform="translate(0 16)">
      {CHIP_SPOTS.map(([x, y, s, r], i) => (
        <g key={i} transform={`translate(${x} ${y})`}>
          <ChocDrop s={s} rot={r} />
        </g>
      ))}
    </g>
  )
}

/** 冰櫃裡的一盤冰淇淋：不鏽鋼盤裡堆成波浪 */
export function Tub({ f }: { f: Flavor }) {
  const c = SCOOP[f]
  return (
    <g>
      <ellipse cx={0} cy={44} rx={84} ry={10} fill="#000" opacity={0.1} />
      <path d="M-82 -14 Q -82 -26 -70 -26 L 70 -26 Q 82 -26 82 -14 Z" fill="#b7c1c8" stroke="#9aa5ad" strokeWidth={2.5} />
      {/* 冰淇淋堆 */}
      <path d="M-68 -2 Q -72 -40 -44 -44 Q -34 -66 -10 -56 Q 8 -74 30 -56 Q 56 -64 62 -36 Q 74 -22 68 -2 Z" fill={`url(#icg-${f})`} />
      <g fill="none" strokeLinecap="round">
        <path d="M-54 -14 Q -40 -30 -18 -28 Q 2 -40 22 -30 Q 42 -36 54 -18" stroke={c.light} strokeWidth={6} opacity={0.75} />
        <path d="M-48 -4 Q -24 -16 0 -12 Q 26 -20 50 -6" stroke={c.shade} strokeWidth={5} opacity={0.45} />
      </g>
      {/* 挖過的捲起來那一球 */}
      <g transform="translate(20 -52) scale(0.46)">
        <Scoop f={f} />
      </g>
      {c.bit &&
        BITS.slice(0, 6).map(([x, y], i) => (
          <circle key={i} cx={x * 1.3 - 10} cy={y * 0.5 - 20} r={f === 'vanilla' ? 1.6 : 2.6} fill={i % 2 && f === 'mint' ? '#4a2a1e' : c.bit} opacity={0.65} />
        ))}
      {/* 不鏽鋼深盤：前壁、厚盤緣、反光 */}
      <path d="M-78 -8 L 78 -8 L 72 38 Q 70 44 62 44 L -62 44 Q -70 44 -72 38 Z" fill="url(#icg-pan)" />
      <path d="M-56 -2 L -60 40 M-18 -2 L -19 42 M 30 -2 L 31 42" stroke="#ffffff" strokeWidth={6} opacity={0.35} />
      <path d="M-74 30 Q 0 40 74 30" stroke="#8f9aa2" strokeWidth={3} fill="none" opacity={0.5} />
      <path d="M-78 -8 L 78 -8 L 72 38 Q 70 44 62 44 L -62 44 Q -70 44 -72 38 Z" fill="none" stroke="#9aa5ad" strokeWidth={2.5} strokeLinejoin="round" />
      <path d="M-84 -14 Q -84 -6 -76 -6 L 76 -6 Q 84 -6 84 -14 Q 84 -20 76 -20 L 66 -20 Q 40 -12 0 -12 Q -40 -12 -66 -20 L -76 -20 Q -84 -20 -84 -14 Z" fill="#eef2f5" stroke="#9aa5ad" strokeWidth={2.5} strokeLinejoin="round" />
      <path d="M-76 -12 L 76 -12" stroke="#ffffff" strokeWidth={3} strokeLinecap="round" />
      <ellipse cx={0} cy={46} rx={66} ry={5} fill="#000" opacity={0.08} />
    </g>
  )
}

/** 一堆食材由後往前畫：上面的先畫，最前排最後畫，整堆放在碗口前方 */
const heap = (rows: [number, number, number][]) =>
  rows.flatMap(([n, y, w], row) => Array.from({ length: n }, (_, j) => [-w / 2 + (j + 0.5) * (w / n), y, row, j] as const))

const CHERRY_HEAP = heap([[1, -44, 0], [2, -30, 34], [3, -12, 66], [4, 8, 104]])
const CHIP_HEAP = heap([[2, -24, 34], [4, -12, 70], [5, 0, 96], [7, 12, 120]])

/** 玻璃碗裝的櫻桃：碗先畫，櫻桃堆在碗口前面 */
export function CherryBowl() {
  return (
    <g>
      <ellipse cx={0} cy={52} rx={86} ry={14} fill="#000" opacity={0.08} />
      <ellipse cx={0} cy={-4} rx={80} ry={20} fill="#d7ecf3" />
      <path d="M-82 -4 Q -78 50 0 54 Q 78 50 82 -4 Q 40 14 0 14 Q -40 14 -82 -4 Z" fill="url(#icg-glass)" stroke="#a9cfdc" strokeWidth={3} />
      <path d="M-64 10 Q -56 36 -30 44" stroke="#fff" strokeWidth={5} fill="none" opacity={0.8} strokeLinecap="round" />
      <ellipse cx={0} cy={-4} rx={82} ry={20} fill="none" stroke="#bfe0ea" strokeWidth={4} />
      {CHERRY_HEAP.map(([x, y, row, j], i) => (
        <g key={i} transform={`translate(${x} ${y})`}>
          <Cherry r={row === 3 ? 16 : 15} stem={(row + j) % 2 ? -1 : 1} />
        </g>
      ))}
    </g>
  )
}

/** 陶碗裝的巧克力豆：碗先畫，巧克力豆堆在碗口前面 */
export function ChipBowl() {
  return (
    <g>
      <ellipse cx={0} cy={52} rx={86} ry={14} fill="#000" opacity={0.08} />
      <ellipse cx={0} cy={-4} rx={80} ry={20} fill="#8a5a40" />
      <path d="M-82 -4 Q -78 50 0 54 Q 78 50 82 -4 Q 40 14 0 14 Q -40 14 -82 -4 Z" fill="url(#icg-bowl)" stroke="#d9c3a5" strokeWidth={3} />
      <path d="M-60 24 Q 0 40 60 24" stroke="#e8a3a0" strokeWidth={5} fill="none" opacity={0.7} />
      <ellipse cx={0} cy={-4} rx={82} ry={20} fill="none" stroke="#e7d6bf" strokeWidth={4} />
      {CHIP_HEAP.map(([x, y, row, j], i) => (
        <g key={i} transform={`translate(${x} ${y})`}>
          <ChocDrop s={1.7 - (3 - row) * 0.05} rot={((row * 5 + j) * 37) % 60 - 30} />
        </g>
      ))}
    </g>
  )
}

/** 甜筒架：薄荷色木架上插著空甜筒 */
export function ConeRack() {
  return (
    <g>
      <ellipse cx={0} cy={92} rx={150} ry={18} fill="#000" opacity={0.08} />
      <rect x={-142} y={12} width={284} height={80} rx={26} fill="#a8e0c8" stroke="#80c3a6" strokeWidth={5} />
      {[-82, 0, 82].map((x) => (
        <ellipse key={x} cx={x} cy={18} rx={36} ry={8} fill="#6fae90" />
      ))}
      <clipPath id="icc-rack">
        <rect x={-160} y={-120} width={320} height={138} />
      </clipPath>
      <g clipPath="url(#icc-rack)">
        {[-82, 0, 82].map((x) => (
          <g key={x} transform={`translate(${x} 44) scale(0.66)`}>
            <ConeBody />
          </g>
        ))}
      </g>
      <rect x={-124} y={30} width={248} height={12} rx={6} fill="#cbf0df" />
    </g>
  )
}

/** 甜筒座後半：杯口內側、杯腳和底座（畫在甜筒後面）。原點在杯口中心 */
export function StandBack() {
  return (
    <g>
      <ellipse cx={0} cy={104} rx={86} ry={15} fill="#000" opacity={0.12} />
      <path d="M-74 88 Q -74 76 -40 72 Q -14 66 -10 46 L 10 46 Q 14 66 40 72 Q 74 76 74 88 Q 74 102 0 104 Q -74 102 -74 88 Z" fill="url(#icg-cer)" stroke="#5a9c7e" strokeWidth={3} strokeLinejoin="round" />
      <ellipse cx={0} cy={84} rx={60} ry={10} fill="#e4f8ee" opacity={0.6} />
      <path d="M-62 92 Q 0 102 62 92" stroke="#4f8f72" strokeWidth={2} fill="none" opacity={0.5} />
      <ellipse cx={0} cy={0} rx={42} ry={11} fill="url(#icg-cerIn)" />
    </g>
  )
}

/** 甜筒座前半：杯身和杯緣（畫在甜筒前面），讓甜筒看起來插在杯子裡 */
export function StandFront() {
  return (
    <g>
      <path d="M-42 0 Q -40 34 -18 46 L 18 46 Q 40 34 42 0 Q 22 11 0 11 Q -22 11 -42 0 Z" fill="url(#icg-cer)" stroke="#5a9c7e" strokeWidth={3} strokeLinejoin="round" />
      <path d="M-42 0 Q -22 11 0 11 Q 22 11 42 0" stroke="#e9fbf2" strokeWidth={5} fill="none" strokeLinecap="round" />
      <path d="M-30 12 Q -26 30 -12 38" stroke="#ffffff" strokeWidth={5} fill="none" opacity={0.7} strokeLinecap="round" />
      <rect x={-20} y={42} width={40} height={8} rx={4} fill="#8fd0b1" stroke="#5a9c7e" strokeWidth={2} />
    </g>
  )
}
