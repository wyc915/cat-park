// 把櫃檯打工的背景和分層零件算好、拼成一張圖集（?jobart=cafe）
import * as THREE from 'three'
import { JH, JW, jobScene, sz, TILT } from './counter'
import { LAYERS, type LayerSet, type Part } from './jobLayers'
import { Clay } from './kit'
import { accumulate, enc, env, gl, PASSES, setup } from './lab'
import { JOBS } from './shopJobs'

const Q = 1.5 // 圖集比畫面細多少
const shadowMat = new THREE.ShadowMaterial({ color: '#8a4a22', opacity: 0.42 })
type Rect = [number, number, number, number]
interface View { cam: THREE.OrthographicCamera; rect: Rect; place: (g: THREE.Object3D) => void; at: THREE.Vector3; gain: number; floors: [number, number][] }

const build = (f: (c: Clay) => void) => { const g = new THREE.Group(); f(new Clay(g)); return g }
function heldView(set: LayerSet): View {
  const rect: Rect = [672, 296, 1000, 652]
  const cam = new THREE.OrthographicCamera((rect[0] - JW / 2) / 100, (rect[2] - JW / 2) / 100, (JH / 2 - rect[1]) / 100, (JH / 2 - rect[3]) / 100, 0.1, 80)
  cam.position.set(0, Math.sin(TILT) * 30, Math.cos(TILT) * 30)
  cam.lookAt(0, 0, 0)
  const z = sz(578, 0)
  return {
    cam, rect, gain: 0.86, at: new THREE.Vector3(0, 0.9, z), floors: [[0.21, 0.74], [0.004, 9]],
    place: (g) => {
      const o = set.held ?? {}
      g.position.set(o.p?.[0] ?? 0, 0.21 + (o.p?.[1] ?? 0), z + (o.p?.[2] ?? 0))
      if (o.r) g.rotation.set(...o.r)
      g.scale.setScalar((o.s as number) ?? 1)
    },
  }
}
/** 泡泡：最大的成品剛好放進泡泡裡 */
function orderView(set: LayerSet): View {
  const pitch = set.pitch ?? 0.42
  const all = new THREE.Group()
  for (const n of set.full) all.add(build(set.parts[n].f))
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 80)
  cam.position.set(0, Math.sin(pitch) * 30, Math.cos(pitch) * 30)
  cam.lookAt(0, 0, 0)
  cam.updateMatrixWorld(true)
  all.updateMatrixWorld(true)
  const inv = cam.matrixWorldInverse
  let x0 = 9, x1 = -9, y0 = 9, y1 = -9
  const q = new THREE.Vector3()
  all.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh) return; const a = m.geometry.attributes.position; for (let i = 0; i < a.count; i += 3) { q.fromBufferAttribute(a, i).applyMatrix4(m.matrixWorld).applyMatrix4(inv); x0 = Math.min(x0, q.x); x1 = Math.max(x1, q.x); y0 = Math.min(y0, q.y); y1 = Math.max(y1, q.y) } })
  const k = Math.min(210 / (x1 - x0), 182 / (y1 - y0))
  const rect: Rect = [738, 2, 1042, 232]
  const cx = 890, cy = 117, mx = (x0 + x1) / 2, my = (y0 + y1) / 2
  cam.left = (rect[0] - cx) / k + mx; cam.right = (rect[2] - cx) / k + mx
  cam.top = (cy - rect[1]) / k + my; cam.bottom = (cy - rect[3]) / k + my
  return { cam, rect, gain: 1.06, at: new THREE.Vector3(0, 0.7, 0), floors: pitch ? [[-0.002, 9]] : [], place: () => {} }
}
const ease = (t: number) => (t >= 1 ? 1 : t * t * (3 - 2 * t))
function render(v: View, part: Part, set: LayerSet) {
  setup()
  const scene = new THREE.Scene()
  scene.environment = env
  scene.environmentIntensity = 0.45
  const g = build(part.f); v.place(g); scene.add(g)
  if (part.under) {
    const u = build(part.under); v.place(u); scene.add(u)
    u.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { m.material = shadowMat; m.castShadow = false; m.receiveShadow = true } })
  }
  if (part.floor) for (const [y, r] of v.floors) {
    if (r < 1 && set.window) continue
    const f = new THREE.Mesh(new THREE.CircleGeometry(r, 48), shadowMat)
    f.rotation.x = -Math.PI / 2; f.position.set(0, y, v.at.z); f.receiveShadow = true; scene.add(f)
  }
  const sun = new THREE.DirectionalLight('#fff', 1)
  sun.castShadow = true
  sun.shadow.mapSize.set(1024, 1024)
  Object.assign(sun.shadow.camera, { left: -2.6, right: 2.6, top: 2.6, bottom: -2.6, near: 0.5, far: 18 })
  sun.shadow.bias = -0.0006
  sun.shadow.normalBias = 0.012
  sun.target.position.copy(v.at)
  scene.add(sun, sun.target)
  v.cam.updateMatrixWorld(true); v.cam.updateProjectionMatrix()
  const w = Math.round((v.rect[2] - v.rect[0]) * Q), h = Math.round((v.rect[3] - v.rect[1]) * Q)
  const rt = new THREE.WebGLRenderTarget(w, h, { type: THREE.FloatType, samples: 0 })
  const sum = accumulate(scene, v.cam, sun, rt, w, h, v.at)
  gl.setRenderTarget(null)
  rt.dispose()
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h
  const ctx = cv.getContext('2d')!
  const img = ctx.createImageData(w, h)
  let x0 = w, x1 = 0, y0 = h, y1 = 0
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const s = ((h - 1 - y) * w + x) * 4, d = (y * w + x) * 4
    const raw = Math.min(1, sum[s + 3] / PASSES)
    // 影子往邊緣淡掉，才不會看到方框
    const al = part.floor && raw < 0.6 ? Math.max(0, raw - 0.02) * ease(Math.min(x, w - 1 - x) / (w * 0.16)) * ease(Math.min(y, h - 1 - y) / (h * 0.06)) : raw
    if (al < 0.006) continue
    for (let c = 0; c < 3; c++) img.data[d + c] = enc((sum[s + c] / PASSES / raw) * v.gain)
    img.data[d + 3] = al * 255
    x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y)
  }
  ctx.putImageData(img, 0, 0)
  return { cv, x: x0, y: y0, w: Math.max(1, x1 - x0 + 1), h: Math.max(1, y1 - y0 + 1), px: v.rect[0], py: v.rect[1] }
}
const project = (v: View, p: [number, number, number]) => {
  const g = new THREE.Group(); v.place(g); g.updateMatrixWorld(true); v.cam.updateMatrixWorld(true); v.cam.updateProjectionMatrix()
  const q = new THREE.Vector3(...p).applyMatrix4(g.matrixWorld).project(v.cam)
  return [v.rect[0] + ((q.x + 1) / 2) * (v.rect[2] - v.rect[0]), v.rect[1] + ((1 - q.y) / 2) * (v.rect[3] - v.rect[1])]
}

/** 一家店：背景、圖集和每張小圖的位置 */
export function jobArt(id: string) {
  const set = LAYERS[id]
  // 紫色系的店，影子也偏紫
  shadowMat.color.set(['bar', 'photo', 'observatory'].includes(id) ? '#4b3f78' : '#8a4a22')
  const views = { held: heldView(set), order: orderView(set) }
  const shots = (['held', 'order'] as const).flatMap((k) => Object.entries(set.parts).map(([n, p]) => ({ k, n, ...render(views[k], p, set) })))
  // 由高到低一排一排放
  const W = 2048, gap = 4
  let x = gap, y = gap, row = 0
  const put = [...shots].sort((a, b) => b.h - a.h).map((s) => {
    if (x + s.w + gap > W) { x = gap; y += row + gap; row = 0 }
    const at = { s, x, y }
    x += s.w + gap; row = Math.max(row, s.h)
    return at
  })
  const H = y + row + gap
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H
  const ctx = cv.getContext('2d')!
  const meta: Record<string, unknown> = { w: W, h: H, held: {}, order: {} }
  const r1 = (n: number) => Math.round(n * 10) / 10
  for (const { s, x, y } of put) {
    ctx.drawImage(s.cv, s.x, s.y, s.w, s.h, x, y, s.w, s.h)
    ;(meta[s.k] as Record<string, number[]>)[s.n] = [x, y, s.w, s.h, r1(s.px + s.x / Q), r1(s.py + s.y / Q)]
  }
  if (set.window) meta.window = Object.fromEntries(Object.entries(views).map(([k, v]) => { const a = project(v, set.window![0]), b = project(v, set.window![1]); return [k, [a[0], b[1], b[0], a[1]].map(r1)] }))
  return { bg: jobScene(JOBS[id]).toDataURL('image/webp', 0.9), atlas: cv.toDataURL('image/webp', 0.9), meta }
}
