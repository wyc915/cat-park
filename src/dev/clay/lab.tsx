// 開發用：網址加 ?clay 把商品算成黏土圖（柔和影子是很多方向的光平均出來的）
// ?clay=ramen,sushi 看指定幾樣；主控台 window.clayShot(id) 取得 webp 圖
import { Canvas } from '@react-three/fiber'
import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { FURNITURE, type FurnitureId } from '../../data/furniture'
import { FurnitureModel } from '../../scenes/home/FurnitureModel'
import { Clay, clayTexture } from './kit'
import { MODELS } from './models'

const W = 400
const H = 300
const SS = 2
const PASSES = Number(new URLSearchParams(location.search).get('pass') ?? 72)
const halton = (i: number, b: number) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b) } return r }

const ease = (t: number) => (t >= 1 ? 1 : t * t * (3 - 2 * t))

let gl: THREE.WebGLRenderer
let env: THREE.Texture
let target: THREE.WebGLRenderTarget
function setup() {
  if (gl) return
  gl = new THREE.WebGLRenderer({ antialias: false, alpha: true })
  gl.shadowMap.enabled = true
  gl.shadowMap.type = THREE.PCFShadowMap
  gl.setClearColor(0, 0)
  env = new THREE.PMREMGenerator(gl).fromScene(new RoomEnvironment(), 0.04).texture
  target = new THREE.WebGLRenderTarget(W * SS, H * SS, { type: THREE.FloatType })
}

function shoot(obj: THREE.Object3D, view: { yaw?: number; pitch?: number }) {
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
  floor.position.y = -0.002
  floor.receiveShadow = true
  scene.add(floor)
  const sun = new THREE.DirectionalLight('#fff', 1)
  sun.castShadow = true
  sun.shadow.mapSize.set(1024, 1024)
  Object.assign(sun.shadow.camera, { left: -2.2, right: 2.2, top: 2.2, bottom: -2.2, near: 0.5, far: 16 })
  sun.shadow.bias = -0.0006
  sun.shadow.normalBias = 0.012
  scene.add(sun, sun.target)
  sun.target.position.set(0, 0.6, 0)
  gl.setSize(W * SS, H * SS, false)
  gl.toneMapping = THREE.NoToneMapping
  const n = W * SS * H * SS * 4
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
    cam.setViewOffset(W * SS, H * SS, halton(i + 1, 5) - 0.5, halton(i + 1, 7) - 0.5, W * SS, H * SS)
    gl.setRenderTarget(target)
    gl.clear()
    gl.render(scene, cam)
    gl.readRenderTargetPixels(target, 0, 0, W * SS, H * SS, buf)
    for (let j = 0; j < n; j++) sum[j] += buf[j]
  }
  gl.setRenderTarget(null)
  const big = document.createElement('canvas')
  big.width = W * SS
  big.height = H * SS
  const ctx = big.getContext('2d')!
  const img = ctx.createImageData(W * SS, H * SS)
  const enc = (v: number) => { v = v < 0.76 ? v : 0.76 + 0.24 * (1 - Math.exp(-(v - 0.76) / 0.24)); return 255 * (v <= 0.0031308 ? v * 12.92 : 1.055 * Math.pow(v, 1 / 2.4) - 0.055) }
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
    for (let c = 0; c < 3; c++) img.data[d + c] = enc(sum[s + c] / PASSES / raw * 1.06)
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

/** 遊戲裡現成的模型：換成同一套黏土材質 */
function reclay(o: THREE.Object3D) {
  o.traverse((x) => {
    const m = x as THREE.Mesh
    if (!m.isMesh) return
    const conv = (a: THREE.Material) => {
      const s = a as THREE.MeshStandardMaterial
      const q = new THREE.MeshPhysicalMaterial({ color: s.color ?? '#fff', map: s.map ?? null, roughness: 0.65, sheen: 0.3, transparent: s.transparent, opacity: s.opacity, side: s.side, depthWrite: s.depthWrite, vertexColors: s.vertexColors, envMapIntensity: 0.4, emissive: s.emissive ?? '#000', emissiveIntensity: (s.emissiveIntensity ?? 0) * 0.3 })
      if (!s.transparent) clayTexture(q, 0.02)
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
    Object.assign(window, { clayShot: shot, clayIds: Object.keys(MODELS) })
    const want = new URLSearchParams(location.search).get('clay')
    if (want) setTimeout(() => setShots(want.split(',').map((id) => [id, shot(id)])), 1500)
  }, [])
  return (
    <div style={{ background: '#fdf0e2', height: '100%', overflow: 'auto', display: 'flex', flexWrap: 'wrap', alignContent: 'start' }}>
      {shots.map(([id, src]) => <figure key={id} style={{ margin: 6, textAlign: 'center' }}><img src={src} width={W * 0.75} alt={id} /><figcaption>{id}</figcaption></figure>)}
      <div style={{ position: 'fixed', width: 60, height: 40, right: 0, bottom: 0, opacity: 0.01 }}>
        <Canvas>{ids.map((id) => <group key={id} ref={(g) => { refs.current[id] = g }}><FurnitureModel type={id} /></group>)}</Canvas>
      </div>
    </div>
  )
}
