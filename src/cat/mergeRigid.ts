import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

/**
 * 把 holder 底下「會一起動」的小零件合併成少數 mesh（減少每隻貓的繪製次數）。
 * 不透明的卡通材質會把顏色烤進頂點色，共用 vcMat；其他材質各自合併。
 * skip 裡的物件（眼睛、配件掛點等）和它們的子孫都不動。
 */
export function mergeRigid(holder: THREE.Object3D, vcMat: THREE.Material, skip: Set<THREE.Object3D>, made: { geoms: THREE.BufferGeometry[] }) {
  holder.updateMatrixWorld(true)
  const inv = new THREE.Matrix4().copy(holder.matrixWorld).invert()
  const buckets = new Map<THREE.Material, THREE.BufferGeometry[]>()
  const victims: THREE.Mesh[] = []

  const visit = (o: THREE.Object3D) => {
    if (skip.has(o)) return
    const m = o as THREE.Mesh
    if (m.isMesh && !Array.isArray(m.material)) {
      const mat = m.material as THREE.MeshToonMaterial
      const toon = (mat.type === 'MeshToonMaterial' || mat.userData?.bake === true) && !mat.map && !mat.transparent
      const geo = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone()
      for (const k of Object.keys(geo.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(k)) geo.deleteAttribute(k)
      if (!geo.attributes.uv) geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(geo.attributes.position.count * 2), 2))
      if (toon) {
        if (!mat.vertexColors || !geo.attributes.color) {
          const n = geo.attributes.position.count
          const col = new Float32Array(n * 3)
          for (let i = 0; i < n; i++) col.set([mat.color.r, mat.color.g, mat.color.b], i * 3)
          geo.setAttribute('color', new THREE.BufferAttribute(col, 3))
        }
      } else if (geo.attributes.color) geo.deleteAttribute('color')
      geo.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, m.matrixWorld))
      const key = toon ? vcMat : m.material
      if (!buckets.has(key)) buckets.set(key, [])
      buckets.get(key)!.push(geo)
      victims.push(m)
    }
    for (const c of o.children) visit(c)
  }
  for (const c of holder.children) visit(c)

  for (const v of victims) v.parent?.remove(v)
  for (const [mat, geos] of buckets) {
    const g = geos.length === 1 ? geos[0] : mergeGeometries(geos, false)
    if (geos.length > 1) geos.forEach((x) => x.dispose())
    if (!g) continue
    made.geoms.push(g)
    const mesh = new THREE.Mesh(g, mat)
    mesh.castShadow = true
    holder.add(mesh)
  }
}
