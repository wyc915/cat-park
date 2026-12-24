// 家具的商品圖：遊戲裡的模型面數少，這幾樣照原本的顏色和設計重做成圓潤的版本（家裡擺的模型不變）
import type { Clay, P2, V3 } from './kit'
import { circle } from './kit'

const HP = Math.PI / 2
const V = { yaw: 0.42, pitch: 0.4 }
const GLOW = '#fff0b8'
/** 圓頭的貓耳 */
const ear = (c: Clay, s: number, x: number, y: number, r: number, h: number, color: string, inner?: string) => {
  c.cone(r, h, color, [s * x, y, 0], { r: [0, 0, -s * 0.32], s: [1, 1, 0.7] })
  if (inner) c.cone(r * 0.58, h * 0.66, inner, [s * x, y + 0.01, r * 0.36], { r: [0, 0, -s * 0.32], s: [1, 1, 0.6] })
}
/** 厚厚軟軟的地毯 */
const mat = (c: Clay, r: number, color: string) => c.puck(r, 0.1, color, [0, 0, 0], { rad: 0.05 })

export const HOME: Record<string, (c: Clay) => { yaw?: number; pitch?: number } | void> = {
  yarn(c) {
    // 一圈一圈繞起來的毛線
    c.ball(0.94, '#e86b8a', [0, 1, 0])
    const wind = (r: V3, n: number, col: string, w: number, k = 0.95) => c.at({ p: [0, 1, 0], r }, (d) => {
      for (let i = 0; i < n; i++) { const y = (i - (n - 1) / 2) * w, R = Math.sqrt(Math.max(0.01, k * k - y * y)); d.ring(R, 0.055, col, [0, y, 0], { r: [HP, 0, 0] }) }
    })
    wind([0.35, 0, 0.5], 15, '#ec7894', 0.122)
    wind([0.9, 0.2, -0.75], 6, '#f58fa8', 0.118, 1.0)
    c.tube([[0.72, 0.28, 0.5], [1.05, 0.07, 0.75], [1.45, 0.06, 0.55], [1.6, 0.06, 0.95], [1.95, 0.06, 0.8]], 0.055, '#ee7d99')
    return { yaw: 0.15, pitch: 0.35 }
  },
  luckycat(c) {
    const w = '#fffaf2', red = '#dc4a4a', ink = '#4a3328'
    c.lathe([[0, 0], [0.5, 0], [0.66, 0.1], [0.7, 0.34], [0.6, 0.7], [0.42, 0.96], [0, 1.06]], w)
    c.ball(0.62, w, [0, 1.4, 0], { s: [1.12, 0.92, 0.96] })
    for (const s of [-1, 1]) {
      ear(c, s, 0.38, 1.76, 0.22, 0.42, w, '#ffb3a8')
      c.ball(0.058, ink, [s * 0.23, 1.45, 0.565], { s: [0.9, 1.15, 0.5], gloss: 0.6 })
      c.ball(0.085, '#ffb0a4', [s * 0.39, 1.31, 0.49], { s: [1.2, 0.7, 0.35], r: [0, s * 0.6, 0] })
      c.ring(0.05, 0.013, ink, [s * 0.05, 1.315, 0.605], { arc: Math.PI, r: [0, 0, Math.PI] })
      c.ball(0.2, w, [s * 0.34, 0.1, 0.5], { s: [1, 0.62, 1.15] })
    }
    c.ball(0.036, '#ee8a80', [0, 1.36, 0.605], { s: [1.3, 0.85, 0.7] })
    c.ring(0.45, 0.07, red, [0, 0.95, 0], { r: [HP, 0, 0] })
    c.ball(0.12, '#f7c843', [0, 0.84, 0.48], { gloss: 0.6 })
    // 舉起來招手的手、抱著小判金幣的手
    c.cap(0.15, 0.62, w, [0.62, 1.2, 0.16], { r: [0, 0, -0.2] }); c.ball(0.19, w, [0.7, 1.62, 0.18], { s: [1.1, 1, 0.95] })
    c.ball(0.07, '#ffb3a8', [0.7, 1.59, 0.35], { s: [1.2, 0.95, 0.4] })
    for (const x of [-0.09, 0, 0.09]) c.ball(0.03, '#ffb3a8', [0.7 + x, 1.71 - Math.abs(x) * 0.35, 0.345], { s: [1, 1, 0.5] })
    c.at({ p: [-0.12, 0.44, 0.7], r: [-0.12, 0, 0.12] }, (d) => { d.puck(1, 0.07, '#f7c843', [0, 0, -0.03], { r: [HP, 0, 0], s: [0.22, 1, 0.31], gloss: 0.5 }); d.ring(0.92, 0.09, '#e9a92e', [0, 0, 0.0], { s: [0.23, 0.33, 0.6], gloss: 0.5 }) })
    c.cap(0.13, 0.2, w, [-0.44, 0.62, 0.44], { r: [-0.4, 0, 0.9] })
    return { yaw: 0.12, pitch: 0.2 }
  },
  catlamp(c) {
    c.puck(0.62, 0.22, '#efe6d6', [0, 0, 0], { top: 0.54, rad: 0.08 })
    c.ball(0.82, GLOW, [0, 0.92, 0], { s: [1.06, 0.95, 1], gloss: 0.2 })
    for (const s of [-1, 1]) { ear(c, s, 0.46, 1.44, 0.27, 0.46, GLOW, '#ffd98a'); c.ball(0.05, '#a87a3e', [s * 0.27, 0.95, 0.775], { s: [1, 1.15, 0.5] }); c.ring(0.055, 0.015, '#a87a3e', [s * 0.055, 0.82, 0.805], { arc: Math.PI, r: [0, 0, Math.PI] }) }
    return { yaw: 0.18, pitch: 0.24 }
  },
  aquarium(c) {
    c.box(1.6, 0.62, 1.05, '#a87850', [0, 0.31, 0], { rad: 0.1 }); for (const s of [-1, 1]) { c.box(0.68, 0.4, 0.05, '#bd8c62', [s * 0.37, 0.31, 0.52], { rad: 0.03 }); c.ball(0.045, '#f7c843', [s * 0.09, 0.33, 0.57], { gloss: 0.5 }) }
    c.box(1.62, 0.1, 1.07, '#fff1de', [0, 0.68, 0], { rad: 0.05 })
    c.box(1.42, 0.12, 0.88, '#f3dcae', [0, 0.79, 0], { rad: 0.05 })
    for (const [x, z, k] of [[-0.5, 0.2, '#f2a0b0'], [-0.36, 0.3, '#fffaf0'], [0.42, 0.28, '#8fd0ea'], [0.2, 0.33, '#f7c75c']] as [number, number, string][]) c.ball(0.07, k, [x, 0.88, z], { s: [1, 0.7, 1] })
    for (const [x, h, k] of [[-0.56, 0.62, '#6fb86a'], [-0.44, 0.44, '#8ccf7a'], [0.56, 0.5, '#6fb86a']] as [number, number, string][]) c.tube([[x, 0.84, -0.12], [x + 0.06, 0.84 + h * 0.35, -0.12], [x - 0.04, 0.84 + h * 0.7, -0.12], [x + 0.03, 0.84 + h, -0.12]], 0.05, k)
    const fish = (p: V3, s: number, k: string) => c.at({ p, s }, (d) => { d.ball(0.2, k, [0, 0, 0], { s: [1.25, 0.85, 0.55] }); d.ball(0.11, k, [-0.29, 0.07, 0], { s: [1, 0.7, 0.35], r: [0, 0, -0.7] }); d.ball(0.11, k, [-0.29, -0.07, 0], { s: [1, 0.7, 0.35], r: [0, 0, 0.7] }); d.ball(0.03, '#4a3328', [0.13, 0.04, 0.1]) })
    fish([0.18, 1.42, 0.12], 1, '#f7a24b'); fish([-0.22, 1.16, 0.22], 0.8, '#ee7568')
    c.box(1.46, 1.0, 0.92, '#8fdcf0', [0, 1.24, 0], { rad: 0.08, glass: 0.34 })
    for (const [x, y] of [[0.52, 1.35], [0.47, 1.5], [0.55, 1.6]]) c.ball(0.03, '#fff', [x, y, 0.3], { glass: 0.8 })
    c.box(1.54, 0.09, 1.0, '#fff1de', [0, 1.76, 0], { rad: 0.045 })
    return { yaw: 0.35, pitch: 0.26 }
  },
  plant(c) {
    c.lathe([[0, 0], [0.4, 0], [0.45, 0.05], [0.56, 0.72], [0.62, 0.76], [0.62, 0.9], [0.55, 0.92], [0.5, 0.82], [0, 0.82]], '#f4efe4')
    for (const [x, y, z, r, k] of [[0, 1.62, 0, 0.62, '#76bf6f'], [0.42, 1.24, 0.24, 0.42, '#84ca7a'], [-0.4, 1.3, 0.1, 0.45, '#6bb566'], [0.05, 1.15, 0.36, 0.34, '#8ed284']] as [number, number, number, number, string][]) c.ball(r, k, [x, y, z])
    return V
  },
  shelf(c) {
    const wood = '#c4966c', back = '#a97c55'
    c.box(2.2, 1.95, 0.08, back, [0, 1, -0.3], { rad: 0.03 })
    for (const s of [-1, 1]) c.box(0.13, 2.0, 0.72, wood, [s * 1.07, 1, 0], { rad: 0.05 })
    for (const y of [0.1, 1.0, 1.94]) c.box(2.26, 0.13, 0.74, wood, [0, y, 0], { rad: 0.05 })
    const col = ['#e97a6b', '#7bbbe9', '#f4c364', '#9bd67a', '#cf9cf0', '#f7f0e0']
    for (const [y, f] of [[0.17, 0], [1.07, 3]]) [-0.88, -0.68, -0.47, -0.27, 0.42, 0.62, 0.84].forEach((x, i) => {
      const h = 0.62 - ((i * 2 + f) % 3) * 0.07
      c.box(0.17, h, 0.46, col[(i + f) % 6], [x, y + h / 2, 0.05], { rad: 0.035, r: [0, 0, i === 3 ? -0.12 : 0] })
    })
    c.ball(0.17, '#f4b4c0', [0.08, 0.33, 0.1]); c.puck(0.1, 0.15, '#fff1de', [0.08, 1.07, 0.1]); c.ball(0.15, '#7cc474', [0.08, 1.32, 0.1])
    return { yaw: 0.36, pitch: 0.24 }
  },
  ironLamp(c) {
    const iron = '#55525c'
    c.puck(0.42, 0.12, iron, [0, 0, 0], { top: 0.36, rad: 0.05 }); c.cap(0.05, 2.0, iron, [0, 1.1, 0])
    c.puck(0.28, 0.08, iron, [0, 2.12, 0], { rad: 0.04 }); c.ball(0.3, GLOW, [0, 2.46, 0], { s: [0.9, 1.1, 0.9], gloss: 0.3 })
    for (let i = 0; i < 4; i++) { const a = i * HP + 0.78; c.tube([[Math.cos(a) * 0.22, 2.18, Math.sin(a) * 0.22], [Math.cos(a) * 0.34, 2.46, Math.sin(a) * 0.34], [Math.cos(a) * 0.14, 2.8, Math.sin(a) * 0.14]], 0.028, iron) }
    c.cone(0.24, 0.24, iron, [0, 2.76, 0]); c.ball(0.05, iron, [0, 3.02, 0])
    return { yaw: 0.2, pitch: 0.22 }
  },
  stoneLantern(c) {
    const st = '#b9b3aa', dk = '#a39d94'
    c.puck(0.62, 0.24, st, [0, 0, 0], { top: 0.54, rad: 0.08 }); c.puck(0.24, 0.86, st, [0, 0.2, 0], { top: 0.2, rad: 0.05 }); c.puck(0.42, 0.18, st, [0, 1.0, 0], { rad: 0.08 })
    c.box(0.6, 0.52, 0.6, GLOW, [0, 1.42, 0], { rad: 0.06 }); for (const x of [-1, 1]) for (const z of [-1, 1]) c.box(0.13, 0.56, 0.13, st, [x * 0.28, 1.42, z * 0.28], { rad: 0.04 })
    c.at({ p: [0, 1.68, 0], r: [0, Math.PI / 4, 0] }, (d) => { const L = (r: number): P2[] => [[r, 0], [0, r], [-r, 0], [0, -r]]; d.slab(L(0.86), 0.16, dk, [0, 0, 0], { r: [0, Math.PI / 4, 0], bevel: 0.06 }); d.slab(L(0.6), 0.2, dk, [0, 0.12, 0], { r: [0, Math.PI / 4, 0], bevel: 0.08 }) })
    c.ball(0.15, dk, [0, 2.08, 0], { s: [1, 1.15, 1] })
    return { yaw: 0.42, pitch: 0.24 }
  },
  sakuraLamp(c) {
    c.puck(0.4, 0.12, '#a87850', [0, 0, 0], { rad: 0.05 }); c.puck(0.12, 1.15, '#a87850', [0, 0.06, 0], { top: 0.09 })
    c.ball(0.66, GLOW, [0, 1.7, 0], { gloss: 0.2 })
    for (const [a, y, s] of [[1.2, 1.9, 1], [2.1, 1.5, 0.85], [0.35, 1.45, 0.8], [1.75, 2.2, 0.75], [0.3, 2.02, 0.7], [3, 1.95, 0.8]] as [number, number, number][]) {
      const r = Math.sqrt(Math.max(0, 0.66 ** 2 - (y - 1.7) ** 2)), p: V3 = [Math.cos(a) * r, y, Math.sin(a) * r]
      c.at({ p, r: [0, HP - a, 0], s }, (d) => d.at({ r: [-(y - 1.7) * 1.4, 0, 0] }, (e) => { for (let i = 0; i < 5; i++) { const t = i * 1.2566 + HP; e.ball(0.12, '#f8bccb', [Math.cos(t) * 0.12, Math.sin(t) * 0.12, 0.02], { s: [1, 1, 0.45] }) } e.ball(0.055, '#fbe08a', [0, 0, 0.07]) }))
    }
    return { yaw: 0, pitch: 0.2 }
  },
  fishpillow(c) {
    const b = '#7cbcec', d = '#62a8de'
    c.ball(0.8, b, [0, 0.52, 0], { s: [1.35, 0.72, 0.62] })
    for (const s of [-1, 1]) c.ball(0.36, d, [-1.26, 0.52 + s * 0.2, 0], { s: [1, 0.56, 0.42], r: [0, 0, -s * 0.75] })
    c.ball(0.26, d, [-0.1, 1.06, 0], { s: [1.3, 0.5, 0.4], r: [0, 0, 0.2] }); c.ball(0.2, d, [0.02, 0.42, 0.5], { s: [1.2, 0.7, 0.35], r: [0, 0, 0.5] })
    c.ball(0.075, '#4a3328', [0.72, 0.62, 0.385], { s: [0.9, 1.1, 0.5], gloss: 0.6 }); c.ball(0.08, '#ffb0a4', [0.74, 0.44, 0.38], { s: [1.2, 0.7, 0.35] })
    return { yaw: 0.12, pitch: 0.24 }
  },
  rug(c) { mat(c, 1, '#f4b985'); c.puck(0.74, 0.115, '#fde6cb', [0, 0, 0], { rad: 0.03 }); c.puck(0.56, 0.13, '#f4b985', [0, 0, 0], { rad: 0.03 }); return { pitch: 0.62 } },
  rugPaw(c) {
    mat(c, 1, '#fde3e8'); const p = '#f49bb0'
    c.slab(circle(0.4, 72).map(([x, y]): P2 => [x * 1.12, y * 0.82 - 0.2]), 0.07, p, [0, 0.08, 0], { bevel: 0.03 })
    for (const [x, y, r] of [[-0.52, 0.16, 0.14], [-0.2, 0.43, 0.155], [0.2, 0.43, 0.155], [0.52, 0.16, 0.14]]) c.slab(circle(r, 72).map(([a, b]): P2 => [a + x, b + y]), 0.07, p, [0, 0.08, 0], { bevel: 0.03 })
    return { pitch: 0.72 }
  },
  rugStripe(c) {
    c.box(2.1, 0.09, 1.5, '#fff6e8', [0, 0.045, 0], { rad: 0.045 })
    ;['#9cc6f0', '#fbdc78', '#a5dbb4', '#f6b09a', '#9cc6f0'].forEach((k, i) => c.box(0.24, 0.05, 1.44, k, [(i - 2) * 0.42, 0.085, 0], { rad: 0.024 }))
    for (const s of [-1, 1]) for (let i = 0; i < 9; i++) c.cap(0.03, 0.1, '#fff6e8', [s * 1.1, 0.04, (i - 4) * 0.165], { r: [0, 0, HP] })
    return { yaw: 0.35, pitch: 0.62 }
  },
}
