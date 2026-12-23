import * as THREE from 'three'
import { clayTexture } from './kit'

/** 遊戲裡現成的模型：換成同一套黏土材質 */
export function reclay(o: THREE.Object3D, amp = 0.02) {
  o.traverse((x) => {
    const m = x as THREE.Mesh
    if (!m.isMesh) return
    const conv = (a: THREE.Material) => {
      const s = a as THREE.MeshStandardMaterial
      const q = new THREE.MeshPhysicalMaterial({ color: s.color ?? '#fff', map: s.map ?? null, roughness: 0.65, sheen: 0.3, transparent: s.transparent, opacity: s.opacity, side: s.side, depthWrite: s.depthWrite, vertexColors: s.vertexColors, envMapIntensity: 0.4, emissive: s.emissive ?? '#000', emissiveIntensity: (s.emissiveIntensity ?? 0) * 0.3 })
      if (!s.transparent) clayTexture(q, amp)
      return q
    }
    m.material = Array.isArray(m.material) ? m.material.map(conv) : conv(m.material)
    const t = (m.material as THREE.Material).transparent
    m.castShadow = !t
    m.receiveShadow = !t
  })
  return o
}
