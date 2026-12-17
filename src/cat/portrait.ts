import * as THREE from 'three'
import { NPCS } from '../data/npcs'
import { buildAccessory } from './accessories'
import { buildCat } from './buildCat'

/** 居民大頭照：用遊戲裡的貓模型拍一次，之後重複使用 */
const cache = new Map<string, string>()
const SIZE = 200

const nextFrame = () => new Promise((r) => requestAnimationFrame(r))

/** 依序拍完所有居民，每拍好一張就通知一次；回傳取消函式 */
export function shootPortraits(onShot: (photos: Record<string, string>) => void) {
  const todo = Object.values(NPCS).filter((n) => !cache.has(n.id))
  if (cache.size) onShot(Object.fromEntries(cache))
  if (!todo.length) return () => {}
  let cancelled = false
  void (async () => {
    let gl: THREE.WebGLRenderer
    try {
      gl = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true })
    } catch {
      return // 裝置開不了第二個繪圖環境時，畫面會改用貓掌圖示
    }
    gl.setSize(SIZE, SIZE, false)
    gl.toneMapping = THREE.NeutralToneMapping
    gl.toneMappingExposure = 1.05
    const scene = new THREE.Scene()
    scene.add(new THREE.HemisphereLight('#fff6e8', '#d8c0a8', 1.9))
    const sun = new THREE.DirectionalLight('#ffffff', 1.6)
    sun.position.set(2, 5, 4)
    scene.add(sun)
    const cam = new THREE.PerspectiveCamera(18.5, 1, 0.1, 20)
    cam.position.set(0, 0.95, 4.1)
    cam.lookAt(0, 0.47, 0)
    try {
      for (const npc of todo) {
        await nextFrame()
        if (cancelled) return
        const rig = buildCat(npc.look)
        const worn = Object.entries(npc.wear ?? {}).map(([slot, id]) => {
          const a = buildAccessory(id)
          rig.anchors[slot as keyof typeof rig.anchors].add(a.obj)
          return a
        })
        rig.root.rotation.y = 0.35
        scene.add(rig.root)
        gl.render(scene, cam)
        cache.set(npc.id, gl.domElement.toDataURL('image/png'))
        scene.remove(rig.root)
        worn.forEach((a) => a.dispose())
        rig.dispose()
        onShot(Object.fromEntries(cache))
      }
    } finally {
      gl.dispose()
      gl.forceContextLoss()
    }
  })()
  return () => {
    cancelled = true
  }
}
