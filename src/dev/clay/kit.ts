// 商品黏土圖的造型工具（只在開發時用來算圖，成品是 public/shop 裡的圖片）
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { mergeVertices, toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

export type V3 = [number, number, number]
export type P2 = [number, number]
export interface Opt {
  p?: V3
  r?: V3
  s?: V3 | number
  gloss?: number // 0 霧面黏土 ~ 1 上釉
  glass?: number // 透明度（有給就是玻璃或果凍）
  wob?: number // 手捏的不平整程度
  crease?: number
}

/** 在黏土表面加一點點手捏的細紋 */
export const clayTexture = (m: THREE.Material, amp: number) => {
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vClay;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvClay=(modelMatrix*vec4(position,1.)).xyz;')
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>
varying vec3 vClay;
float ch(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}
float cn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
return mix(mix(mix(ch(i),ch(i+vec3(1,0,0)),f.x),mix(ch(i+vec3(0,1,0)),ch(i+vec3(1,1,0)),f.x),f.y),mix(mix(ch(i+vec3(0,0,1)),ch(i+vec3(1,0,1)),f.x),mix(ch(i+vec3(0,1,1)),ch(i+vec3(1,1,1)),f.x),f.y),f.z);}
float ct(vec3 p){return cn(p*9.)*.7+cn(p*24.)*.3;}`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
{float e=.02;float c0=ct(vClay);vec3 g=vec3(ct(vClay+vec3(e,0,0))-c0,ct(vClay+vec3(0,e,0))-c0,ct(vClay+vec3(0,0,e))-c0)/e;
normal=normalize(normal-(viewMatrix*vec4(g,0.)).xyz*${amp.toFixed(4)});}`)
  }
  m.customProgramCacheKey = () => 'clay' + amp
}
const mats = new Map<string, THREE.Material>()
export function clay(color: string, gloss = 0, glass?: number) {
  const k = `${color}|${gloss}|${glass}`
  let m = mats.get(k)
  if (!m) {
    const p = new THREE.MeshPhysicalMaterial({
      color, roughness: glass !== undefined ? 0.12 : 0.72 - gloss * 0.5, clearcoat: gloss * 0.6, clearcoatRoughness: 0.25,
      sheen: glass === undefined ? 0.35 * (1 - gloss) : 0, sheenRoughness: 0.6, sheenColor: new THREE.Color(color).lerp(new THREE.Color('#fff'), 0.5),
      envMapIntensity: glass !== undefined ? 1 : 0.35 + gloss * 0.5,
      ...(glass !== undefined ? { transparent: true, opacity: glass, depthWrite: false } : {}),
    })
    if (glass === undefined) clayTexture(p, 0.03 * (1 - gloss * 0.8))
    mats.set(k, (m = p))
  }
  return m
}

/** 去掉接縫、加上手捏的起伏，再重算圓潤的法線 */
function mold(g: THREE.BufferGeometry, wob: number, crease: number) {
  let q = g.index ? g.toNonIndexed() : g
  for (const n of Object.keys(q.attributes)) if (n !== 'position') q.deleteAttribute(n)
  q = mergeVertices(q, 1e-4)
  if (wob) {
    const a = q.attributes.position
    for (let i = 0; i < a.count; i++) {
      const x = a.getX(i), y = a.getY(i), z = a.getZ(i)
      a.setXYZ(i, x + wob * Math.sin(y * 7.1 + z * 5.3 + 1), y + wob * Math.sin(x * 6.3 + z * 4.7 + 2), z + wob * Math.sin(x * 5.9 + y * 6.7 + 3))
    }
  }
  return toCreasedNormals(q, crease)
}

/** 可以一直往上加零件的小畫布 */
export class Clay {
  g = new THREE.Group()
  private seed = 7
  rnd = () => ((this.seed = (this.seed * 16807) % 2147483647) / 2147483647)
  constructor(public root: THREE.Object3D = new THREE.Group()) { this.root.add(this.g) }

  geo(geom: THREE.BufferGeometry, color: string, o: Opt = {}) {
    const m = new THREE.Mesh(mold(geom, o.wob ?? 0.006, o.crease ?? 0.9), clay(color, o.gloss, o.glass))
    if (o.p) m.position.set(...o.p)
    if (o.r) m.rotation.set(...o.r)
    if (typeof o.s === 'number') m.scale.setScalar(o.s)
    else if (o.s) m.scale.set(...o.s)
    m.castShadow = o.glass === undefined
    m.receiveShadow = o.glass === undefined
    if (o.glass !== undefined) m.renderOrder = 5
    this.g.add(m)
    return m
  }
  /** 一組零件：整組一起移動、旋轉、縮放 */
  at(o: Opt, f: (c: Clay) => void) {
    const c = new Clay(this.g)
    if (o.p) c.g.position.set(...o.p)
    if (o.r) c.g.rotation.set(...o.r)
    if (typeof o.s === 'number') c.g.scale.setScalar(o.s)
    else if (o.s) c.g.scale.set(...o.s)
    f(c)
    return c
  }
  ball(r: number, color: string, p: V3 = [0, 0, 0], o: Opt = {}) {
    return this.geo(new THREE.SphereGeometry(r, 40, 28), color, { p, ...o })
  }
  box(w: number, h: number, d: number, color: string, p: V3 = [0, 0, 0], o: Opt & { rad?: number } = {}) {
    return this.geo(new RoundedBoxGeometry(w, h, d, 6, Math.min(o.rad ?? 0.08, w / 2.01, h / 2.01, d / 2.01)), color, { p, ...o })
  }
  /** 圓角圓柱（底在 p.y） */
  puck(r: number, h: number, color: string, p: V3 = [0, 0, 0], o: Opt & { rad?: number; top?: number } = {}) {
    const b = Math.min(o.rad ?? 0.05, h / 2, r)
    const t = o.top ?? r
    const pts: THREE.Vector2[] = [new THREE.Vector2(0, 0)]
    for (let i = 0; i <= 6; i++) { const a = (i / 6) * Math.PI / 2; pts.push(new THREE.Vector2(r - b + Math.sin(a) * b, b - Math.cos(a) * b)) }
    for (let i = 0; i <= 6; i++) { const a = (i / 6) * Math.PI / 2; pts.push(new THREE.Vector2(t - b + Math.cos(a) * b, h - b + Math.sin(a) * b)) }
    pts.push(new THREE.Vector2(0, h))
    return this.geo(new THREE.LatheGeometry(pts, 56), color, { p, ...o })
  }
  /** 輪廓 [半徑, 高] 轉一圈 */
  lathe(pts: P2[], color: string, p: V3 = [0, 0, 0], o: Opt & { smooth?: boolean } = {}) {
    let v = pts.map(([x, y]) => new THREE.Vector2(Math.max(0, x), y))
    if (o.smooth !== false) v = new THREE.SplineCurve(v).getPoints(pts.length * 7).map((q) => new THREE.Vector2(Math.max(0, q.x), q.y))
    return this.geo(new THREE.LatheGeometry(v, 60), color, { p, ...o })
  }
  tube(pts: V3[], r: number, color: string, o: Opt & { closed?: boolean; caps?: boolean } = {}) {
    const c = new THREE.CatmullRomCurve3(pts.map((q) => new THREE.Vector3(...q)), o.closed)
    const m = this.geo(new THREE.TubeGeometry(c, Math.max(24, pts.length * 10), r, 14, o.closed), color, { wob: 0, ...o })
    if (!o.closed && o.caps !== false) for (const q of [pts[0], pts[pts.length - 1]]) { const b = this.ball(r, color, [0, 0, 0], { ...o, p: undefined, r: undefined, s: undefined, wob: 0 }); b.position.set(...q).applyEuler(m.rotation).multiply(m.scale).add(m.position) }
    return m
  }
  ring(R: number, r: number, color: string, p: V3 = [0, 0, 0], o: Opt & { arc?: number } = {}) {
    return this.geo(new THREE.TorusGeometry(R, r, 20, 56, o.arc ?? Math.PI * 2), color, { p, ...o })
  }
  cap(r: number, len: number, color: string, p: V3 = [0, 0, 0], o: Opt = {}) {
    return this.geo(new THREE.CapsuleGeometry(r, len, 12, 30), color, { p, ...o })
  }
  cone(r: number, h: number, color: string, p: V3 = [0, 0, 0], o: Opt = {}) {
    return this.lathe([[0, 0], [r * 0.9, 0], [r, h * 0.06], [r * 0.5, h * 0.52], [r * 0.09, h * 0.97], [0, h]], color, p, { ...o, smooth: false, crease: 1.2 })
  }
  /** 平面輪廓擠出成圓角厚片（躺平，厚度往上；up=true 就立著面向前方） */
  slab(pts: P2[], h: number, color: string, p: V3 = [0, 0, 0], o: Opt & { bevel?: number; up?: boolean; curve?: boolean } = {}) {
    const s = new THREE.Shape()
    if (o.curve === false || pts.length === 72) { s.moveTo(...pts[0]); pts.slice(1).forEach((q) => s.lineTo(...q)) } else {
      const c = new THREE.CatmullRomCurve3(pts.map(([x, y]) => new THREE.Vector3(x, y, 0)), true, 'centripetal').getPoints(Math.max(50, pts.length * 8))
      s.moveTo(c[0].x, c[0].y); c.slice(1, -1).forEach((q) => s.lineTo(q.x, q.y))
    }
    s.closePath()
    const b = o.bevel ?? Math.min(0.06, h * 0.45)
    const g = new THREE.ExtrudeGeometry(s, { depth: Math.max(0.001, h - b * 2), bevelSize: b, bevelOffset: -b, bevelThickness: b, bevelSegments: 6, curveSegments: 12 })
    g.translate(0, 0, b)
    if (!o.up) g.rotateX(-Math.PI / 2)
    return this.geo(g, color, { p, ...o })
  }
  /** 一片葉子：從 p 往 yaw 方向長、往上翹 */
  leaf(p: V3, yaw: number, color = '#6fae5c', s = 1, tilt = 0.45, vein = true) {
    this.at({ p, r: [0, yaw, 0] }, (c) => c.at({ r: [0, 0, tilt], s }, (d) => {
      d.ball(1, color, [0.24, 0, 0], { s: [0.26, 0.045, 0.15] })
      if (vein) d.tube([[0.04, 0.045, 0], [0.24, 0.058, 0], [0.42, 0.035, 0]], 0.012, shade(color, -0.12))
    }))
  }
  star(R: number, h: number, color: string, p: V3 = [0, 0, 0], o: Opt & { up?: boolean; n?: number; inner?: number; bevel?: number } = {}) {
    const n = o.n ?? 5
    return this.slab(Array.from({ length: n * 2 }, (_, i): P2 => { const a = Math.PI / 2 + (i * Math.PI) / n, r = i % 2 ? R * (o.inner ?? 0.56) : R; return [Math.cos(a) * r, Math.sin(a) * r] }), h, color, p, { bevel: h * 0.45, ...o })
  }
}

export const shade = (hex: string, k: number) => {
  const c = new THREE.Color(hex)
  return '#' + c.lerp(new THREE.Color(k > 0 ? '#ffffff' : '#3a1c08'), Math.abs(k)).getHexString()
}
export const circle = (r: number, n = 16, w = 0, f = 5): P2[] => Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2; const q = r * (1 + w * Math.sin(a * f)); return [Math.cos(a) * q, Math.sin(a) * q] })
export const heart = (k = 1): P2[] => Array.from({ length: 72 }, (_, i) => { const t = Math.PI + 0.3 + (i / 71) * (Math.PI * 2 - 0.6); /* 底部尖角磨圓 */ return [(16 * Math.sin(t) ** 3 * k) / 17, ((13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) * k) / 17] })
