// 三條賽道的獎盃與獎牌造型。獎盃：同一條賽道四種難度造型相同，顏色由淺到深，底座的星星兩到四顆
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { MONACO_CTRL } from '../../data/monaco'
import type { TrophyTrack } from '../../data/trophies'

export type Slot = 'metal' | 'trim' | 'base' | 'base2' | 'accent' | 'gem' | 'cream' | 'ink'
type V3 = [number, number, number]

/** 每條賽道由淺到深的顏色：普通、困難、專家。獎牌（簡單）用普通的顏色 */
const COLORS: Record<TrophyTrack, Record<Exclude<Slot, 'cream' | 'ink'>, string>[]> = {
  seabreeze: [
    { metal: '#ffcf57', trim: '#fff0c4', base: '#f6a3b4', base2: '#fff0e4', accent: '#74d2da', gem: '#ff9fb2' },
    { metal: '#f09a1c', trim: '#ffdf8c', base: '#dd5f80', base2: '#ffdfe0', accent: '#1f9fb8', gem: '#f2557a' },
    { metal: '#b04a12', trim: '#ffc861', base: '#7d2148', base2: '#e79ab0', accent: '#0f5576', gem: '#c8194a' },
  ],
  monaco: [
    { metal: '#ffd05a', trim: '#fff3cf', base: '#aeb5c4', base2: '#e6e9ef', accent: '#f08484', gem: '#8fd4ff' },
    { metal: '#f0a01c', trim: '#ffe49a', base: '#5b6276', base2: '#969eb2', accent: '#d8353c', gem: '#2f7df2' },
    { metal: '#bd6a0c', trim: '#ffcf62', base: '#23252f', base2: '#4a4e5e', accent: '#a00f1e', gem: '#4a1fa8' },
  ],
  spa: [
    { metal: '#aadcc4', trim: '#f2fbf6', base: '#93c28d', base2: '#f0e6cc', accent: '#79b877', gem: '#ffdc74' },
    { metal: '#35a176', trim: '#d9f2e4', base: '#4b8a5c', base2: '#dcc79c', accent: '#37784c', gem: '#ffbf2e' },
    { metal: '#0c4f3c', trim: '#f3c95e', base: '#1d4531', base2: '#a9854c', accent: '#123b28', gem: '#f59a10' },
  ],
}

class Kit {
  parts = new Map<Slot, THREE.BufferGeometry[]>()
  add(slot: Slot, geo: THREE.BufferGeometry, p: V3 = [0, 0, 0], r: V3 = [0, 0, 0], s: V3 | number = 1) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone()
    for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k)
    const k = typeof s === 'number' ? [s, s, s] : s
    g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), new THREE.Vector3(k[0], k[1], k[2])))
    this.parts.set(slot, [...(this.parts.get(slot) ?? []), g])
  }
}
const lathe = (pts: [number, number][], n = 48) => new THREE.LatheGeometry(new THREE.SplineCurve(pts.map(([x, y]) => new THREE.Vector2(x, y))).getPoints(pts.length * 6), n)
const tube = (pts: V3[], r: number, closed = false, n = 40) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), closed), n, r, 10, closed)
const ball = (r = 1) => new THREE.SphereGeometry(r, 20, 14)
const box = (w: number, h: number, d: number, r: number) => new RoundedBoxGeometry(w, h, d, 4, r)
/** 圓角的平台：半徑 r、高 h，從 y=0 開始 */
const puck = (r: number, h: number, b = 0.03) => {
  const p: THREE.Vector2[] = [new THREE.Vector2(0, 0), new THREE.Vector2(r - b, 0)]
  for (let i = 0; i <= 6; i++) { const a = -Math.PI / 2 + (i / 6) * (Math.PI / 2); p.push(new THREE.Vector2(r - b + Math.cos(a) * b, b + Math.sin(a) * b)) }
  for (let i = 0; i <= 6; i++) { const a = (i / 6) * (Math.PI / 2); p.push(new THREE.Vector2(r - b + Math.cos(a) * b, h - b + Math.sin(a) * b)) }
  p.push(new THREE.Vector2(0, h))
  return new THREE.LatheGeometry(p, 56)
}
const extrude = (s: THREE.Shape, depth: number, bevel: number) => new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 3, curveSegments: 14 })
const starShape = (R: number) => {
  const s = new THREE.Shape()
  for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2 + Math.PI / 2, r = i % 2 ? R * 0.52 : R; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r) }
  s.closePath()
  return s
}
/** 貓頭的輪廓，半徑約 1，耳朵朝 +y */
const catShape = () => {
  const s = new THREE.Shape()
  const P: [number, number][] = []
  for (let i = 0; i <= 40; i++) { const a = Math.PI * 0.8 + (i / 40) * Math.PI * 1.4; P.push([Math.cos(a) * 1.04, Math.sin(a) * 0.92]) }
  s.moveTo(...P[0])
  P.slice(1).forEach((p) => s.lineTo(...p))
  s.quadraticCurveTo(0.93, 1.02, 0.76, 1.2)
  s.quadraticCurveTo(0.6, 1.1, 0.36, 0.86)
  s.quadraticCurveTo(0, 0.95, -0.36, 0.86)
  s.quadraticCurveTo(-0.6, 1.1, -0.76, 1.2)
  s.quadraticCurveTo(-0.93, 1.02, P[0][0], P[0][1])
  return s
}
/** 底座正面的名牌和難度星星 */
const plaque = (k: Kit, tier: number, y: number, z: number, w = 0.34) => {
  k.add('cream', box(w, 0.1, 0.03, 0.014), [0, y, z])
  const g = extrude(starShape(0.031), 0.008, 0.004)
  for (let i = 0; i < tier + 2; i++) k.add('gem', g, [(i - (tier + 1) / 2) * 0.074, y, z + 0.014])
}

function coast(k: Kit, tier: number) {
  k.add('base', box(0.64, 0.17, 0.64, 0.05), [0, 0.085, 0])
  k.add('trim', box(0.55, 0.035, 0.55, 0.015), [0, 0.182, 0])
  k.add('base2', box(0.47, 0.12, 0.47, 0.04), [0, 0.25, 0])
  plaque(k, tier, 0.088, 0.318)
  // 杯腳、杯身：一體成形的鬱金香曲線
  k.add('metal', lathe([[0.001, 0.3], [0.19, 0.305], [0.185, 0.335], [0.09, 0.37], [0.05, 0.42], [0.047, 0.46]]))
  k.add('trim', ball(0.072), [0, 0.475, 0], [0, 0, 0], [1, 0.72, 1])
  k.add('metal', lathe([[0.05, 0.5], [0.09, 0.52], [0.2, 0.58], [0.268, 0.7], [0.275, 0.82], [0.262, 0.92], [0.285, 0.985], [0.265, 0.985], [0.24, 0.92], [0.24, 0.8], [0.001, 0.62]]))
  k.add('trim', new THREE.TorusGeometry(0.28, 0.024, 12, 56), [0, 0.985, 0], [Math.PI / 2, 0, 0])
  // 杯身下緣的海浪
  const wave: V3[] = Array.from({ length: 72 }, (_, i) => { const a = (i / 72) * Math.PI * 2, y = 0.625 + Math.sin(a * 9) * 0.022; return [Math.sin(a) * (0.232 + (y - 0.6) * 0.55), y, Math.cos(a) * (0.232 + (y - 0.6) * 0.55)] })
  k.add('accent', tube(wave, 0.017, true, 220))
  for (const s of [-1, 1]) {
    // 貓耳，和像貓尾巴一樣捲起來的把手
    const ear = new THREE.Shape()
    ear.moveTo(-0.095, 0); ear.quadraticCurveTo(-0.06, 0.12, -0.012, 0.185); ear.quadraticCurveTo(0, 0.2, 0.012, 0.185); ear.quadraticCurveTo(0.06, 0.12, 0.095, 0); ear.closePath()
    k.add('metal', extrude(ear, 0.03, 0.014), [s * 0.165, 0.985, -0.015], [0, 0, -s * 0.2])
    k.add('gem', extrude(ear, 0.012, 0.004), [s * 0.168, 1.0, 0.026], [0, 0, -s * 0.2], 0.62)
    k.add('metal', tube([[s * 0.255, 0.68, 0], [s * 0.36, 0.7, 0], [s * 0.425, 0.8, 0], [s * 0.4, 0.92, 0], [s * 0.325, 0.93, 0], [s * 0.315, 0.86, 0], [s * 0.35, 0.845, 0]], 0.026), [0, 0, 0])
    k.add('trim', ball(0.034), [s * 0.352, 0.846, 0])
  }
  // 正面的貓掌
  k.add('cream', ball(), [0, 0.765, 0.268], [-0.06, 0, 0], [0.082, 0.066, 0.026])
  for (const [x, y] of [[-0.088, 0.835], [-0.032, 0.872], [0.032, 0.872], [0.088, 0.835]]) k.add('cream', ball(), [x, y, 0.272 - Math.abs(x) * 0.22], [0, x * 3, 0], [0.027, 0.034, 0.02])
  // 杯腳上的小鈴鐺
  k.add('accent', new THREE.TorusGeometry(0.062, 0.016, 10, 32), [0, 0.515, 0], [Math.PI / 2, 0, 0])
  k.add('trim', ball(0.036), [0, 0.485, 0.085])
  // 四角的珍珠貝
  for (const x of [-1, 1]) for (const z of [-1, 1]) k.add('trim', ball(0.034), [x * 0.235, 0.215, z * 0.235])
}

/** 把賽道立起來：長邊朝上，縮放到指定高度；橫向放寬一點，獎盃才不會太細瘦 */
function monacoLine(h: number): V3[] {
  const n = MONACO_CTRL.length
  const mx = MONACO_CTRL.reduce((a, p) => a + p[0], 0) / n, mz = MONACO_CTRL.reduce((a, p) => a + p[1], 0) / n
  let xx = 0, zz = 0, xz = 0
  for (const [x, z] of MONACO_CTRL) { xx += (x - mx) ** 2; zz += (z - mz) ** 2; xz += (x - mx) * (z - mz) }
  const t = Math.PI / 2 - 0.5 * Math.atan2(2 * xz, xx - zz)
  const q = MONACO_CTRL.map(([x, z]): [number, number] => [(x - mx) * Math.cos(t) - (z - mz) * Math.sin(t), (x - mx) * Math.sin(t) + (z - mz) * Math.cos(t)])
  const y0 = Math.min(...q.map((p) => p[1])), y1 = Math.max(...q.map((p) => p[1])), x0 = Math.min(...q.map((p) => p[0])), x1 = Math.max(...q.map((p) => p[0]))
  const s = h / (y1 - y0)
  return q.map(([x, y]) => [(x - (x0 + x1) / 2) * s * 1.55, (y - y0) * s, 0])
}

function harbor(k: Kit, tier: number) {
  k.add('base', puck(0.33, 0.15, 0.035))
  k.add('accent', puck(0.29, 0.035, 0.012), [0, 0.148, 0])
  k.add('base2', puck(0.25, 0.08, 0.03), [0, 0.18, 0])
  plaque(k, tier, 0.076, 0.325)
  k.add('metal', lathe([[0.001, 0.255], [0.13, 0.26], [0.12, 0.285], [0.05, 0.32], [0.035, 0.37], [0.03, 0.4]]))
  const line = monacoLine(0.76)
  const curve = new THREE.CatmullRomCurve3(line.map((p) => new THREE.Vector3(...p)), true)
  // 賽道：扁扁的金色緞帶，正面再描一條細細的白線
  k.add('metal', new THREE.TubeGeometry(curve, 420, 0.028, 12, true), [0, 0.39, 0], [0, 0, 0], [1, 1, 2.1])
  k.add('trim', new THREE.TubeGeometry(curve, 420, 0.009, 8, true), [0, 0.39, 0.056])
  // 起跑線的小紅旗
  const st = line[0]
  k.add('accent', box(0.075, 0.02, 0.11, 0.008), [st[0], st[1] + 0.39, 0])
  // 最上面的貓耳鑽石
  const top = 1.23
  k.add('trim', new THREE.CylinderGeometry(0.02, 0.035, 0.05, 20), [0, top - 0.06, 0])
  k.add('gem', new THREE.CylinderGeometry(0.075, 0.115, 0.045, 8), [0, top + 0.095, 0], [0, Math.PI / 8, 0])
  k.add('gem', new THREE.CylinderGeometry(0.115, 0.012, 0.115, 8), [0, top + 0.015, 0], [0, Math.PI / 8, 0])
  for (const s of [-1, 1]) k.add('gem', new THREE.ConeGeometry(0.043, 0.08, 4), [s * 0.062, top + 0.142, 0], [0, 0, -s * 0.22])
}

function forest(k: Kit, tier: number) {
  k.add('base', puck(0.33, 0.15, 0.045))
  k.add('base2', puck(0.27, 0.05, 0.02), [0, 0.145, 0])
  plaque(k, tier, 0.074, 0.322)
  // 一圈小松樹
  for (let i = 0; i < 9; i++) {
    const a = ((i + 0.5) / 9) * Math.PI * 2, s = 0.82 + (i % 3) * 0.16, x = Math.sin(a) * 0.225, z = Math.cos(a) * 0.225
    for (const j of [0, 1]) k.add('accent', new THREE.ConeGeometry((0.052 - j * 0.014) * s, 0.085 * s, 14), [x, 0.23 + j * 0.05 * s, z])
  }
  // 一片片圓盤錯開、旋轉著往上，中間收細再綻開
  const N = 16, R = new THREE.SplineCurve([[0.15, 0], [0.175, 0.2], [0.125, 0.48], [0.125, 0.66], [0.2, 0.88], [0.25, 1]].map(([x, y]) => new THREE.Vector2(x, y)))
  for (let i = 0; i < N; i++) {
    const t = i / (N - 1), r = R.getPoint(t).x, a = t * Math.PI * 4.2 + 0.6
    k.add(i % 4 === 3 ? 'trim' : 'metal', puck(r, 0.034, 0.015), [Math.sin(a) * 0.036, 0.195 + t * 0.7, Math.cos(a) * 0.036])
  }
  k.add('trim', new THREE.CylinderGeometry(0.05, 0.06, 0.8, 20), [0, 0.56, 0])
  // 頂端：貓臉，旁邊噴出星星和水珠
  k.add('gem', extrude(catShape(), 0.3, 0.09), [0, 1.15, -0.02], [0, 0, 0], [0.135, 0.135, 0.12])
  for (const s of [-1, 1]) k.add('ink', ball(), [s * 0.055, 1.158, 0.028], [0, 0, 0], [0.014, 0.018, 0.008])
  k.add('ink', tube([[-0.034, 1.124, 0.03], [-0.018, 1.11, 0.03], [0, 1.124, 0.03], [0.018, 1.11, 0.03], [0.034, 1.124, 0.03]], 0.006, false, 24))
  k.add('trim', tube([[0, 0.94, 0], [0.012, 1.0, 0], [0, 1.09, 0]], 0.014))
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2, out = 0.17 + (i % 2) * 0.05, h = 0.96 + (i % 2) * 0.09
    k.add('trim', tube([[0, 0.94, 0], [Math.sin(a) * out * 0.45, 1.0, Math.cos(a) * out * 0.45], [Math.sin(a) * out, h, Math.cos(a) * out]], 0.009, false, 14))
    if (i % 2) k.add('gem', extrude(starShape(0.052), 0.014, 0.008), [Math.sin(a) * out, h + 0.03, Math.cos(a) * out], [0, 0, 0])
    else k.add('metal', ball(0.028), [Math.sin(a) * out, h + 0.02, Math.cos(a) * out])
  }
}

// ======================= 獎牌：半徑約 0.3，正面朝 +z =======================
const disc = (r: number, d: number) => new THREE.CylinderGeometry(r, r, d, 48).rotateX(Math.PI / 2)
const ring = (R: number, r: number, arc = Math.PI * 2) => new THREE.TorusGeometry(R, r, 10, arc < 6 ? 12 : 56, arc)

/** 海岸：貓耳圓牌，海浪上一顆扇貝，下面掛鈴鐺 */
function coastMedal(k: Kit) {
  k.add('metal', disc(0.3, 0.06))
  k.add('trim', ring(0.285, 0.022), [0, 0, 0.025])
  k.add('cream', disc(0.262, 0.012), [0, 0, 0.034])
  for (const s of [-1, 1]) {
    const ear = new THREE.Shape()
    ear.moveTo(-0.09, 0); ear.quadraticCurveTo(-0.05, 0.12, 0, 0.165); ear.quadraticCurveTo(0.05, 0.12, 0.09, 0); ear.closePath()
    k.add('metal', extrude(ear, 0.03, 0.012), [s * 0.165, 0.225, -0.015], [0, 0, -s * 0.5])
    k.add('gem', extrude(ear, 0.01, 0.004), [s * 0.17, 0.245, 0.022], [0, 0, -s * 0.5], 0.56)
  }
  // 扇貝：五片扇形的瓣，下面一小塊鉸鏈
  for (let i = -2; i <= 2; i++) {
    const a = i * 0.36, len = 0.118 - Math.abs(i) * 0.007
    k.add(i % 2 ? 'gem' : 'base', ball(), [Math.sin(a) * 0.105, -0.045 + Math.cos(a) * 0.105, 0.05], [0, 0, -a], [0.046, len, 0.034 - Math.abs(i) * 0.003])
  }
  k.add('base', ball(), [0, -0.05, 0.052], [0, 0, 0], [0.062, 0.03, 0.03])
  // 兩道海浪蓋住貝殼下緣
  const sea = (y: number, ph: number) => {
    const s = new THREE.Shape(), R = 0.252, a0 = Math.asin(y / R)
    s.moveTo(-Math.cos(a0) * R, y)
    for (let i = 1; i <= 40; i++) { const x = -Math.cos(a0) * R + (i / 40) * Math.cos(a0) * R * 2; s.lineTo(x, y + Math.sin(i * 0.94 + ph) * 0.016 * Math.sin((i / 40) * Math.PI)) }
    for (let i = 1; i <= 30; i++) { const a = a0 - (i / 30) * (Math.PI + 2 * a0); s.lineTo(Math.cos(a) * R, Math.sin(a) * R) }
    return s
  }
  k.add('accent', extrude(sea(-0.06, 0), 0.018, 0.004), [0, 0, 0.038])
  k.add('trim', extrude(sea(-0.13, 2), 0.026, 0.004), [0, 0, 0.038])
  k.add('accent', extrude(sea(-0.155, 2), 0.032, 0.004), [0, 0, 0.038])
  // 鈴鐺
  k.add('metal', ball(0.07), [0, -0.315, 0.035])
  k.add('trim', ring(0.069, 0.01), [0, -0.315, 0.035], [Math.PI / 2, 0, 0])
  k.add('ink', ball(0.014), [0, -0.345, 0.096])
}

/** 蒙地貓羅：八角牌，紅白路緣石外框，中間是賽道，上面一顆貓耳鑽石 */
function harborMedal(k: Kit) {
  const oct = (r: number, d: number) => new THREE.CylinderGeometry(r, r, d, 8, 1, false, Math.PI / 8).rotateX(Math.PI / 2)
  k.add('metal', oct(0.325, 0.06))
  k.add('cream', oct(0.292, 0.02), [0, 0, 0.026])
  // 紅色路緣石：每邊兩塊
  for (let i = 0; i < 16; i++) {
    const side = Math.floor(i / 2), a = (side / 8) * Math.PI * 2, t = (i % 2 ? 1 : -1) * 0.055, R = 0.2475
    k.add('accent', box(0.055, 0.036, 0.03, 0.006), [Math.sin(a) * R + Math.cos(a) * t, Math.cos(a) * R - Math.sin(a) * t, 0.034], [0, 0, -a])
  }
  k.add('base', oct(0.232, 0.024), [0, 0, 0.032])
  const h = 0.38, line = monacoLine(h).map(([x, y]): V3 => [x, y - h / 2, 0])
  const curve = new THREE.CatmullRomCurve3(line.map((p) => new THREE.Vector3(...p)), true)
  k.add('metal', new THREE.TubeGeometry(curve, 320, 0.0165, 10, true), [0, 0, 0.05], [0, 0, 0.42])
  k.add('trim', new THREE.TubeGeometry(curve, 320, 0.0055, 6, true), [0, 0, 0.066], [0, 0, 0.42])
  // 鑽石
  const y = 0.31
  k.add('gem', new THREE.CylinderGeometry(0.05, 0.08, 0.03, 8), [0, y + 0.04, 0.045], [0, Math.PI / 8, 0])
  k.add('gem', new THREE.CylinderGeometry(0.08, 0.008, 0.085, 8), [0, y - 0.018, 0.045], [0, Math.PI / 8, 0])
  for (const s of [-1, 1]) k.add('gem', new THREE.ConeGeometry(0.03, 0.058, 4), [s * 0.042, y + 0.074, 0.045], [0, 0, -s * 0.22])
}

/** 斯帕喵森林：花邊圓牌，松樹林和蜿蜒的賽道，樹頂一顆星 */
function forestMedal(k: Kit) {
  const lace = new THREE.Shape()
  for (let i = 0; i <= 144; i++) { const a = (i / 144) * Math.PI * 2, r = 0.298 + 0.018 * Math.cos(a * 14); lace[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r) }
  k.add('metal', extrude(lace, 0.036, 0.012), [0, 0, -0.018])
  k.add('gem', ring(0.262, 0.017), [0, 0, 0.034])
  k.add('cream', disc(0.258, 0.012), [0, 0, 0.032])
  // 山坡
  const hill = new THREE.Shape()
  hill.moveTo(-0.232, -0.08); hill.quadraticCurveTo(0, 0.02, 0.232, -0.08); hill.absarc(0, 0, 0.2455, -0.332, -Math.PI + 0.332, true); hill.closePath()
  k.add('metal', extrude(hill, 0.014, 0.004), [0, 0, 0.036])
  const pine = (x: number, y: number, s: number, slot: Slot) => {
    for (let j = 0; j < 3; j++) {
      const w = (0.085 - j * 0.018) * s, y0 = y + j * 0.062 * s, t = new THREE.Shape()
      t.moveTo(-w, 0); t.quadraticCurveTo(0, -0.022 * s, w, 0); t.lineTo(0, 0.1 * s); t.closePath()
      k.add(slot, extrude(t, 0.014, 0.005), [x, y0, 0.044 + j * 0.005])
    }
  }
  pine(-0.13, -0.055, 0.8, 'base'); pine(0.13, -0.055, 0.8, 'base'); pine(0, -0.04, 1.12, 'accent')
  k.add('gem', extrude(starShape(0.04), 0.014, 0.006), [0, 0.2, 0.05])
  // 往前越來越寬的 S 形賽道
  const mid = new THREE.CatmullRomCurve3(([[0, -0.052, 0], [0.045, -0.08, 0], [-0.05, -0.125, 0], [0.05, -0.18, 0], [0.02, -0.225, 0]] as V3[]).map((p) => new THREE.Vector3(...p))).getPoints(40)
  const road = new THREE.Shape()
  const wide = (i: number) => 0.007 + (i / 40) * 0.02
  mid.forEach((p, i) => road[i ? 'lineTo' : 'moveTo'](p.x - wide(i), p.y))
  for (let i = 40; i >= 0; i--) road.lineTo(mid[i].x + wide(i), mid[i].y)
  k.add('trim', extrude(road, 0.012, 0.002), [0, 0, 0.046])
}

/** 獎牌上面的掛環；ribbon = 展示用的 V 字緞帶（戴在貓身上時改用項圈） */
function medal(k: Kit, track: TrophyTrack, ribbon: boolean) {
  ;({ seabreeze: coastMedal, monaco: harborMedal, spa: forestMedal })[track](k)
  const y = track === 'monaco' ? 0.39 : 0.335
  k.add('trim', ring(0.036, 0.012), [0, y, -0.012])
  if (!ribbon) return
  for (const s of [-1, 1]) {
    k.add('accent', box(0.1, 0.46, 0.016, 0.007), [s * 0.115, y + 0.215, -0.02 - s * 0.009], [0, 0, -s * 0.5])
    k.add('cream', box(0.028, 0.46, 0.02, 0.007), [s * 0.115, y + 0.215, -0.02 - s * 0.009], [0, 0, -s * 0.5])
  }
}

const cache = new Map<string, [THREE.BufferGeometry, THREE.Material][]>()
/** 合併好的零件。tier 0 普通、1 困難、2 專家；'medal' 是配件、'medalShow' 多一段緞帶 */
export function trophyParts(track: TrophyTrack, kind: number | 'medal' | 'medalShow') {
  const id = track + kind
  let p = cache.get(id)
  if (!p) {
    const k = new Kit()
    if (typeof kind === 'number') ({ seabreeze: coast, monaco: harbor, spa: forest })[track](k, kind)
    else medal(k, track, kind === 'medalShow')
    const col = COLORS[track][typeof kind === 'number' ? kind : 0]
    cache.set(id, (p = [...k.parts].map(([s, g]) => [mergeGeometries(g)!, matOf(s, s === 'cream' ? '#fffaf0' : s === 'ink' ? '#4a3230' : col[s])])))
  }
  return p
}
export const ribbonColor = (track: TrophyTrack) => COLORS[track][0].accent

/** 給金屬反射用的小小攝影棚：上亮下暗，兩側各一片柔光板 */
let studio: THREE.Texture | null = null
function studioMap() {
  if (studio) return studio
  const c = document.createElement('canvas')
  c.width = 256; c.height = 128
  const x = c.getContext('2d')!
  const g = x.createLinearGradient(0, 0, 0, 128)
  g.addColorStop(0, '#ffffff'); g.addColorStop(0.4, '#fff6ec'); g.addColorStop(0.5, '#8f7a70'); g.addColorStop(0.6, '#9d8a80'); g.addColorStop(1, '#efe2d8')
  x.fillStyle = g; x.fillRect(0, 0, 256, 128)
  x.filter = 'blur(3px)'
  x.fillStyle = '#ffffff'
  for (const [a, b, w, h] of [[20, 18, 26, 52], [92, 12, 14, 60], [160, 20, 34, 46], [226, 14, 12, 58]]) x.fillRect(a, b, w, h)
  studio = new THREE.CanvasTexture(c)
  studio.mapping = THREE.EquirectangularReflectionMapping
  studio.colorSpace = THREE.SRGBColorSpace
  return studio
}
const mats = new Map<string, THREE.Material>()
function matOf(slot: Slot, color: string) {
  const id = slot + color
  let m = mats.get(id)
  if (!m) {
    const shiny = slot === 'metal' || slot === 'trim'
    m = new THREE.MeshPhysicalMaterial({
      color, envMap: studioMap(),
      ...(shiny ? { metalness: 0.8, roughness: 0.17, envMapIntensity: 0.85 }
        : slot === 'gem' ? { metalness: 0.1, roughness: 0.08, clearcoat: 1, envMapIntensity: 0.65, flatShading: true }
          : { metalness: 0, roughness: 0.5, clearcoat: 0.35, clearcoatRoughness: 0.3, envMapIntensity: 0.08 }),
    })
    mats.set(id, m)
  }
  return m
}
