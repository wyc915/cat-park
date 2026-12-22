import * as THREE from 'three'

let gradient: THREE.DataTexture | null = null
/** 三階卡通光影 */
export function toonGradient() {
  if (!gradient) {
    const data = new Uint8Array([150, 150, 150, 255, 205, 205, 205, 255, 255, 255, 255, 255])
    gradient = new THREE.DataTexture(data, 3, 1, THREE.RGBAFormat)
    gradient.minFilter = THREE.NearestFilter
    gradient.magFilter = THREE.NearestFilter
    gradient.needsUpdate = true
  }
  return gradient
}

/** 柔霧軟陶質感：高粗糙度、無金屬感、不反光。userData.bake 讓 mergeRigid 可把顏色烤進頂點色合併 */
export function clayMat(color: string, opts: THREE.MeshStandardMaterialParameters = {}) {
  const m = new THREE.MeshStandardMaterial({ color, roughness: 0.92, metalness: 0, ...opts })
  m.userData.bake = true
  return m
}

export function toonMat(color: string, opts: THREE.MeshToonMaterialParameters = {}) {
  return new THREE.MeshToonMaterial({ color, gradientMap: toonGradient(), ...opts })
}

/** 用 2D canvas 畫中文招牌，當成貼圖（不需要載入字型檔） */
export function signTexture(text: string, bg: string, fg: string, w = 512, h = 160, fill = 0.5) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  const g = c.getContext('2d')!
  g.fillStyle = bg
  const r = h * 0.3
  g.beginPath()
  g.roundRect(4, 4, w - 8, h - 8, r)
  g.fill()
  g.fillStyle = fg
  const family = '"PingFang TC","Microsoft JhengHei","Noto Sans TC",sans-serif'
  let size = Math.floor(h * fill)
  g.font = `bold ${size}px ${family}`
  const maxW = w - h * (fill > 0.5 ? 0.3 : 0.6)
  const tw = g.measureText(text).width
  if (tw > maxW) {
    size = Math.floor((size * maxW) / tw)
    g.font = `bold ${size}px ${family}`
  }
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.fillText(text, w / 2, h / 2 + 4)
  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 4
  return tex
}
