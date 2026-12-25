// 開發用：網址加 ?clay 把商品算成黏土圖（柔和影子是很多方向的光平均出來的）
// ?clay=ramen,sushi 看指定幾樣；主控台 window.clayShot(id) 取得 webp 圖
import { Canvas } from '@react-three/fiber'
import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { FURNITURE, type FurnitureId } from '../../data/furniture'
import { FurnitureModel } from '../../scenes/home/FurnitureModel'
import { HOME_LOOKS } from '../../data/homeLooks'
import { HomeLook } from '../../scenes/common/HomeLooks'
import { Clay } from './kit'
import { MAP_H, MAP_W, RACE_H } from '../../data/clayMap'
import { ground, SPRITES, type Sprite } from './ground'
import { MODELS } from './models'
import { raceGround, RACE_SPRITES } from './race'
import { zodiacPaper } from '../zodiac/paper'

const W = 560
const H = 420
const SS = 2
export const PASSES = Number(new URLSearchParams(location.search).get('pass') ?? 72)
const halton = (i: number, b: number) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b) } return r }

const ease = (t: number) => (t >= 1 ? 1 : t * t * (3 - 2 * t))

export let gl: THREE.WebGLRenderer
export let env: THREE.Texture
let target: THREE.WebGLRenderTarget
export function setup() {
  if (gl) return
  gl = new THREE.WebGLRenderer({ antialias: false, alpha: true })
  gl.shadowMap.enabled = true
  gl.shadowMap.type = THREE.PCFShadowMap
  gl.setClearColor(0, 0)
  env = new THREE.PMREMGenerator(gl).fromScene(new RoomEnvironment(), 0.04).texture
  target = new THREE.WebGLRenderTarget(W * SS, H * SS, { type: THREE.FloatType })
}

/** 很多方向的光疊起來平均 */
export function accumulate(scene: THREE.Scene, cam: THREE.PerspectiveCamera | THREE.OrthographicCamera, sun: THREE.DirectionalLight, rt: THREE.WebGLRenderTarget, w: number, h: number, at = new THREE.Vector3(), k = 1) {
  gl.setSize(w, h, false)
  gl.toneMapping = THREE.NoToneMapping
  const n = w * h * 4
  const sum = new Float32Array(n)
  const buf = new Float32Array(n)
  for (let i = 0; i < PASSES; i++) {
    const a = halton(i + 1, 2), b = halton(i + 1, 3)
    if (i % 2) {
      // 主光：左上前方的一大片柔光箱
      sun.position.set(-3.6 + (a - 0.5) * 4.2, 6.8, 3.4 + (b - 0.5) * 4.2)
      sun.color.set('#fff3e2')
      sun.intensity = 3.3
    } else {
      // 天光：整個半球，角落自然變暗
      const r = Math.sqrt(a) * 0.97, t = b * Math.PI * 2
      sun.position.set(Math.cos(t) * r * 8, 0.6 + Math.sqrt(1 - r * r) * 8, Math.sin(t) * r * 8 + 1)
      sun.color.set('#fff6f0')
      sun.intensity = 2.6
    }
    sun.position.multiplyScalar(k).add(at)
    cam.setViewOffset(w, h, halton(i + 1, 5) - 0.5, halton(i + 1, 7) - 0.5, w, h)
    gl.setRenderTarget(rt)
    gl.clear()
    gl.render(scene, cam)
    gl.readRenderTargetPixels(rt, 0, 0, w, h, buf)
    for (let j = 0; j < n; j++) sum[j] += buf[j]
  }
  return sum
}
export const enc = (v: number) => { v = v < 0.76 ? v : 0.76 + 0.24 * (1 - Math.exp(-(v - 0.76) / 0.24)); return 255 * (v <= 0.0031308 ? v * 12.92 : 1.055 * Math.pow(v, 1 / 2.4) - 0.055) }

export function shoot(obj: THREE.Object3D, view: { yaw?: number; pitch?: number }) {
  setup()
  const scene = new THREE.Scene()
  scene.environment = env
  scene.environmentIntensity = 0.45
  const holder = new THREE.Group()
  holder.add(obj)
  scene.add(holder)
  holder.updateMatrixWorld(true)
  let box = new THREE.Box3().setFromObject(holder, true)
  const size = box.getSize(new THREE.Vector3())
  const k = 2 / Math.max(size.x, size.y, size.z)
  holder.scale.setScalar(k)
  holder.updateMatrixWorld(true)
  box = new THREE.Box3().setFromObject(holder, true)
  holder.position.set(-(box.min.x + box.max.x) / 2, -box.min.y, -(box.min.z + box.max.z) / 2)
  holder.updateMatrixWorld(true)
  const pts: THREE.Vector3[] = []
  const q = new THREE.Vector3()
  holder.traverse((o) => {
    const m = o as THREE.Mesh
    if (!m.isMesh) return
    const a = m.geometry.attributes.position
    for (let i = 0; i < a.count; i += Math.max(1, Math.floor(a.count / 400))) pts.push(q.fromBufferAttribute(a, i).applyMatrix4(m.matrixWorld).clone())
  })
  // 影子從正反兩面都算，底部才不會漏光
  holder.traverse((o) => { const m = (o as THREE.Mesh).material; if (m) for (const x of Array.isArray(m) ? m : [m]) x.shadowSide = THREE.DoubleSide })
  const cam = new THREE.PerspectiveCamera(20, W / H, 0.5, 60)
  const yaw = view.yaw ?? 0, pitch = view.pitch ?? 0.5
  const look = new THREE.Vector3(0, ((box.max.y - box.min.y) / 2), 0)
  let dist = 8
  // 對準畫面中間並填滿
  for (let i = 0; i < 6; i++) {
    cam.position.set(look.x + Math.sin(yaw) * Math.cos(pitch) * dist, look.y + Math.sin(pitch) * dist, look.z + Math.cos(yaw) * Math.cos(pitch) * dist)
    cam.lookAt(look)
    cam.updateMatrixWorld(true)
    cam.updateProjectionMatrix()
    let x0 = 9, x1 = -9, y0 = 9, y1 = -9
    for (const p of pts) { q.copy(p).project(cam); x0 = Math.min(x0, q.x); x1 = Math.max(x1, q.x); y0 = Math.min(y0, q.y); y1 = Math.max(y1, q.y) }
    const s = Math.max((x1 - x0) / 1.72, (y1 - y0) / 1.76)
    const hh = Math.tan((cam.fov * Math.PI) / 360) * dist
    look.addScaledVector(new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 0), ((x0 + x1) / 2) * hh * cam.aspect)
    look.addScaledVector(new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 1), ((y0 + y1) / 2 + 0.035) * hh)
    dist *= s
  }
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), new THREE.ShadowMaterial({ color: '#8a4a22', opacity: 0.42 }))
  floor.rotation.x = -Math.PI / 2
  floor.position.y = 0.008 // 稍微蓋過底部，影子才會貼著物品
  floor.receiveShadow = true
  scene.add(floor)
  const sun = new THREE.DirectionalLight('#fff', 1)
  sun.castShadow = true
  sun.shadow.mapSize.set(2048, 2048)
  Object.assign(sun.shadow.camera, { left: -2.2, right: 2.2, top: 2.2, bottom: -2.2, near: 0.5, far: 16 })
  sun.shadow.bias = -0.0006
  sun.shadow.normalBias = 0.012
  scene.add(sun, sun.target)
  sun.target.position.set(0, 0.6, 0)
  const sum = accumulate(scene, cam, sun, target, W * SS, H * SS)
  gl.setRenderTarget(null)
  const big = document.createElement('canvas')
  big.width = W * SS
  big.height = H * SS
  const ctx = big.getContext('2d')!
  const img = ctx.createImageData(W * SS, H * SS)
  for (let y = 0; y < H * SS; y++) for (let x = 0; x < W * SS; x++) {
    const s = ((H * SS - 1 - y) * W * SS + x) * 4, d = (y * W * SS + x) * 4
    let al = Math.min(1, sum[s + 3] / PASSES)
    const raw = al
    if (al < 0.6) {
      // 影子往圖片邊緣淡掉，貼到卡片上才不會看到方框
      const e = ease(Math.min(x, W * SS - 1 - x) / (W * SS * 0.2)), f = ease(Math.min(y, H * SS - 1 - y) / (H * SS * 0.08))
      al = Math.max(0, al - 0.03) * e * f
    }
    if (al < 0.002) continue
    // 稍微加深暗部、提高飽和，造型的起伏才看得出來
    const px = [0, 1, 2].map((c) => sum[s + c] / PASSES / raw), lum = px[0] * 0.25 + px[1] * 0.6 + px[2] * 0.15
    for (let c = 0; c < 3; c++) img.data[d + c] = enc(raw < 0.6 ? px[c] * 1.06 : Math.pow(Math.max(0, lum + (px[c] - lum) * 1.06), 1.11) * 1.05)
    img.data[d + 3] = al * 255
  }
  ctx.putImageData(img, 0, 0)
  const out = document.createElement('canvas')
  out.width = W
  out.height = H
  const o2 = out.getContext('2d')!
  o2.imageSmoothingQuality = 'high'
  o2.drawImage(big, 0, 0, W, H)
  floor.geometry.dispose()
  return out
}

/** 大地圖：先算俯視的底圖，再把小房子和樹一棟一棟貼上去 */
function board(lay: (c: Clay) => void, sprites: Sprite[], tall: number) {
  setup()
  const w = 1200, h = Math.round((tall / MAP_W) * w)
  const c = new Clay()
  lay(c)
  const scene = new THREE.Scene()
  scene.environment = env
  scene.environmentIntensity = 0.45
  scene.add(c.root)
  const mw = MAP_W / 100, mh = tall / 100
  const cam = new THREE.OrthographicCamera(-mw / 2, mw / 2, mh / 2, -mh / 2, 0.1, 40)
  cam.position.set(mw / 2, 20, mh / 2)
  cam.up.set(0, 0, -1)
  cam.lookAt(mw / 2, 0, mh / 2)
  cam.updateMatrixWorld(true)
  const sun = new THREE.DirectionalLight('#fff', 1)
  sun.castShadow = true
  sun.shadow.mapSize.set(4096, 4096)
  Object.assign(sun.shadow.camera, { left: -9.5, right: 9.5, top: 9.5, bottom: -9.5, near: 0.5, far: 60 })
  sun.shadow.bias = -0.0006
  sun.shadow.normalBias = 0.012
  const mid = new THREE.Vector3(mw / 2, 0, mh / 2)
  sun.target.position.copy(mid)
  scene.add(sun, sun.target)
  const rt = new THREE.WebGLRenderTarget(w, h, { type: THREE.FloatType })
  const sum = accumulate(scene, cam, sun, rt, w, h, mid, 3)
  gl.setRenderTarget(null)
  rt.dispose()
  const out = document.createElement('canvas')
  out.width = w
  out.height = h
  const ctx = out.getContext('2d')!
  const img = ctx.createImageData(w, h)
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const s = ((h - 1 - y) * w + x) * 4, d = (y * w + x) * 4
    for (let k = 0; k < 3; k++) img.data[d + k] = enc((sum[s + k] / PASSES) * 0.8)
    img.data[d + 3] = 255
  }
  ctx.putImageData(img, 0, 0)
  ctx.imageSmoothingQuality = 'high'
  const cache: Record<string, { cv: HTMLCanvasElement; x: number; y: number; w: number; h: number }> = {}
  for (const [id, cx, base, size] of [...sprites].sort((a, b) => a[2] - b[2])) {
    const sp = (cache[id] ??= (() => {
      const m = new Clay()
      const v = MODELS['town-' + id](m) as { yaw?: number; pitch?: number } | void
      const cv = shoot(m.root, v ?? {})
      const p = cv.getContext('2d')!.getImageData(0, 0, W, H).data
      let x0 = W, x1 = 0, y0 = H, y1 = 0
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (p[(y * W + x) * 4 + 3] > 200) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y) }
      return { cv, x: (x0 + x1) / 2, y: y1, w: x1 - x0, h: y1 - y0 }
    })())
    const k = ((size / sp.w) * w) / MAP_W, u = w / MAP_W
    ctx.drawImage(sp.cv, cx * u - sp.x * k, base * u - sp.y * k, W * k, H * k)
  }
  return out
}

const town = () => board(ground, SPRITES, MAP_H)
const race = () => board(raceGround, RACE_SPRITES, RACE_H)

/** 遊戲裡的模型面數少：照原本的尺寸換成邊角圓滑、面數多的版本 */
function finer(g: THREE.BufferGeometry): THREE.BufferGeometry {
  const p = (g as THREE.BufferGeometry & { parameters?: Record<string, number> }).parameters
  if (!p) return g
  if (g.type === 'SphereGeometry') return new THREE.SphereGeometry(p.radius, 48, 32, p.phiStart, p.phiLength, p.thetaStart, p.thetaLength)
  if (g.type === 'TorusGeometry') return new THREE.TorusGeometry(p.radius, p.tube, 20, 64, p.arc)
  if (g.type === 'CapsuleGeometry') return new THREE.CapsuleGeometry(p.radius, p.height ?? p.length, 12, 32)
  if (g.type === 'CircleGeometry') return new THREE.CircleGeometry(p.radius, p.segments > 6 ? 64 : p.segments, p.thetaStart, p.thetaLength)
  if (g.type === 'BoxGeometry') { const m = Math.min(p.width, p.height, p.depth); return new RoundedBoxGeometry(p.width, p.height, p.depth, 5, Math.min(0.035, m * 0.4)) }
  if ((g.type === 'CylinderGeometry' || g.type === 'ConeGeometry') && p.radialSegments > 6 && (p.thetaLength ?? 7) > 6.2) {
    const lo = g.type === 'ConeGeometry' ? p.radius : p.radiusBottom, hi = g.type === 'ConeGeometry' ? 0 : p.radiusTop, h = p.height
    if (p.openEnded) return new THREE.CylinderGeometry(hi, lo, h, 64, 1, true)
    const b = Math.min(0.03, h * 0.4, Math.max(lo, hi) * 0.3), t = hi ? Math.min(b, hi * 0.6) : b * 0.7
    const v = [new THREE.Vector2(0, -h / 2)]
    for (let i = 0; i <= 5; i++) { const a = (i / 5) * Math.PI / 2; v.push(new THREE.Vector2(Math.max(0, lo - b + Math.sin(a) * b), -h / 2 + b - Math.cos(a) * b)) }
    for (let i = 0; i <= 5; i++) { const a = (i / 5) * Math.PI / 2; v.push(new THREE.Vector2(Math.max(0, (hi || t) - t + Math.cos(a) * t), h / 2 - t + Math.sin(a) * t)) }
    return new THREE.LatheGeometry([...v, new THREE.Vector2(0, h / 2)], 64)
  }
  return g
}

/** 遊戲裡現成的模型：換成同一套黏土材質 */
function reclay(o: THREE.Object3D) {
  o.traverse((x) => {
    const m = x as THREE.Mesh
    if (!m.isMesh) return
    m.geometry = finer(m.geometry)
    const conv = (a: THREE.Material) => {
      const s = a as THREE.MeshStandardMaterial
      const q = new THREE.MeshPhysicalMaterial({ color: s.color ?? '#fff', map: s.map ?? null, roughness: 0.65, sheen: 0.3, transparent: s.transparent, opacity: s.opacity, side: s.side, depthWrite: s.depthWrite, vertexColors: s.vertexColors, envMapIntensity: 0.4, emissive: s.emissive ?? '#000', emissiveIntensity: (s.emissiveIntensity ?? 0) * 0.3 })
      return q
    }
    m.material = Array.isArray(m.material) ? m.material.map(conv) : conv(m.material)
    const t = (m.material as THREE.Material).transparent
    m.castShadow = !t
    m.receiveShadow = !t
  })
  return o
}

export function ClayLab() {
  const refs = useRef<Record<string, THREE.Group | null>>({})
  const [shots, setShots] = useState<[string, string][]>([])
  const ids = Object.keys(FURNITURE) as FurnitureId[]
  useEffect(() => {
    const shot = (id: string) => {
      if (MODELS[id]) { const c = new Clay(); const v = MODELS[id](c) as { yaw?: number; pitch?: number } | void; return shoot(c.root, v ?? {}).toDataURL('image/webp', 0.86) }
      const g = refs.current[id]!.clone(true)
      g.position.set(0, 0, 0)
      return shoot(reclay(g), { yaw: 0.5, pitch: 0.42 }).toDataURL('image/webp', 0.86)
    }
    /** 住宅外觀：front = 大地圖用的正面圖，並量出房子在圖上的位置 */
    const clayHome = (id: string, front: boolean) => {
      const cv = shoot(reclay(refs.current['home-' + id]!.clone(true)), front ? { yaw: 0, pitch: 0.42 } : { yaw: 0.56, pitch: 0.36 })
      const p = cv.getContext('2d')!.getImageData(0, 0, W, H).data
      let x0 = W, x1 = 0, y1 = 0
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (p[(y * W + x) * 4 + 3] > 200) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y1 = Math.max(y1, y) }
      return { src: cv.toDataURL('image/webp', 0.86), fit: [x1 - x0, (x0 + x1) / 2, y1] }
    }
    Object.assign(window, { clayHome, zodiacPaper, clayShot: shot, clayIds: Object.keys(MODELS), clayTown: () => town().toDataURL('image/webp', 0.86), clayRace: () => race().toDataURL('image/webp', 0.86) })
    const want = new URLSearchParams(location.search).get('clay')
    if (want) setTimeout(() => setShots(want.split(',').map((id) => [id, id === 'town' ? town().toDataURL('image/webp', 0.86) : shot(id)])), 1500)
  }, [])
  return (
    <div style={{ background: '#fdf0e2', height: '100%', overflow: 'auto', display: 'flex', flexWrap: 'wrap', alignContent: 'start' }}>
      {shots.map(([id, src]) => <figure key={id} style={{ margin: 6, textAlign: 'center' }}><img src={src} width={id === 'town' ? 900 : W * 0.75} alt={id} /><figcaption>{id}</figcaption></figure>)}
      <div style={{ position: 'fixed', width: 60, height: 40, right: 0, bottom: 0, opacity: 0.01 }}>
        <Canvas>{ids.map((id) => <group key={id} ref={(g) => { refs.current[id] = g }}><FurnitureModel type={id} /></group>)}{HOME_LOOKS.map((h) => <group key={h.id} ref={(g) => { refs.current['home-' + h.id] = g }}><HomeLook id={h.id} /></group>)}</Canvas>
      </div>
    </div>
  )
}
