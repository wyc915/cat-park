import { useLayoutEffect, useRef, type ReactNode } from 'react'
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { toonMat } from './materials'
import { applyOcclusionFade } from '../../systems/occlusionFade'

/** 不透明、沒貼圖的卡通材質：顏色烤進頂點色，全部共用同一個材質 */
const vcClay = new THREE.MeshStandardMaterial({color:0xffffff,vertexColors:true,roughness:.9})
let vcToon: THREE.MeshToonMaterial | null = null
function sharedToon() {
  if (!vcToon) vcToon = toonMat('#ffffff', { vertexColors: true })
  return vcToon
}
function bakeable(m: THREE.Material): m is THREE.MeshToonMaterial {
  const t = m as THREE.MeshToonMaterial
  return t.type === 'MeshToonMaterial' && !t.map && !t.transparent && !t.vertexColors && t.emissive.getHex() === 0
}

/**
 * 靜態場景合併：把子物件裡所有不會動的 mesh，依「材質＋陰影設定」合併成少數幾個 mesh。
 * 樹、花、房子這類幾百個小零件會從幾百次繪製降到幾十次，手機會順很多。
 * 會動或要點擊的東西請不要放在裡面（或在 mesh 上設 userData.noMerge）。
 */
/** cell：依位置切成方格分別合併，畫面外的方格會被略過（大地圖用） */
export function Merged({ children, cell, fade }: { children: ReactNode; cell?: number; fade?: boolean }) {
  const root = useRef<THREE.Group>(null)

  useLayoutEffect(() => {
    const g = root.current
    if (!g) return
    g.updateMatrixWorld(true)
    const inv = new THREE.Matrix4().copy(g.matrixWorld).invert()
    const buckets = new Map<string, { mat: THREE.Material; cast: boolean; recv: boolean; geos: THREE.BufferGeometry[] }>()
    const hidden: THREE.Object3D[] = []

    g.traverse((o) => {
      const m = o as THREE.Mesh
      if (!m.isMesh || (m as unknown as THREE.InstancedMesh).isInstancedMesh || m.userData.noMerge) return
      if (Array.isArray(m.material) || !m.geometry?.attributes.position) return
      // 祖先被標成不合併的也跳過
      let p: THREE.Object3D | null = m.parent
      while (p && p !== g) {
        if (p.userData.noMerge) return
        p = p.parent
      }
      if (!isVisible(m, g)) return
      let geo = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone()
      for (const k of Object.keys(geo.attributes)) if (k !== 'position' && k !== 'normal' && k !== 'uv') geo.deleteAttribute(k)
      if (!geo.attributes.normal) geo.computeVertexNormals()
      if (!geo.attributes.uv) geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(geo.attributes.position.count * 2), 2))
      geo.morphAttributes = {}
      geo.clearGroups()
      const mtx = new THREE.Matrix4().multiplyMatrices(inv, m.matrixWorld)
      geo.applyMatrix4(mtx)
      // 鏡像（負縮放）會讓三角形翻面，合併後要把頂點順序翻回來
      if (mtx.determinant() < 0) flipWinding(geo)
      const isClay = m.material.userData.clay === true
      const bake = isClay || bakeable(m.material)
      if (bake) {
        const c = (m.material as THREE.MeshToonMaterial).color
        const n = geo.attributes.position.count
        const col = new Float32Array(n * 3)
        for (let i = 0; i < n; i++) {
          col[i * 3] = c.r
          col[i * 3 + 1] = c.g
          col[i * 3 + 2] = c.b
        }
        geo.setAttribute('color', new THREE.BufferAttribute(col, 3))
      }
      const mat = isClay ? vcClay : bake ? sharedToon() : m.material
      let cellKey = ''
      if (cell) {
        geo.computeBoundingSphere()
        const c = geo.boundingSphere!.center
        cellKey = `${Math.floor(c.x / cell)},${Math.floor(c.z / cell)}`
      }
      const key = `${mat.uuid}|${m.castShadow ? 1 : 0}|${m.receiveShadow ? 1 : 0}|${cellKey}`
      let b = buckets.get(key)
      if (!b) buckets.set(key, (b = { mat, cast: m.castShadow, recv: m.receiveShadow, geos: [] }))
      b.geos.push(geo)
      hidden.push(m)
    })

    const merged: THREE.Mesh[] = []
    for (const b of buckets.values()) {
      const geo = b.geos.length === 1 ? b.geos[0] : mergeGeometries(b.geos, false)
      if (b.geos.length > 1) b.geos.forEach((x) => x.dispose())
      if (!geo) continue
      if (fade) applyOcclusionFade(b.mat)
      const mesh = new THREE.Mesh(geo, b.mat)
      mesh.castShadow = b.cast
      mesh.receiveShadow = b.recv
      mesh.matrixAutoUpdate = false
      mesh.userData.merged = true
      merged.push(mesh)
      g.add(mesh)
    }
    for (const m of hidden) m.visible = false

    return () => {
      for (const m of merged) {
        g.remove(m)
        m.geometry.dispose()
      }
      for (const m of hidden) m.visible = true
    }
  }, [])

  return <group ref={root}>{children}</group>
}

function isVisible(o: THREE.Object3D, stop: THREE.Object3D) {
  let p: THREE.Object3D | null = o
  while (p && p !== stop) {
    if (!p.visible) return false
    p = p.parent
  }
  return true
}

/** 把非索引幾何的每個三角形第 2、3 個頂點對調（所有屬性一起） */
function flipWinding(geo: THREE.BufferGeometry) {
  for (const attr of Object.values(geo.attributes) as THREE.BufferAttribute[]) {
    const a = attr.array as Float32Array
    const n = attr.itemSize
    for (let t = 0; t + 2 < attr.count; t += 3) {
      for (let k = 0; k < n; k++) {
        const i1 = (t + 1) * n + k
        const i2 = (t + 2) * n + k
        const v = a[i1]
        a[i1] = a[i2]
        a[i2] = v
      }
    }
    attr.needsUpdate = true
  }
}
