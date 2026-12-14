import type { RootState } from '@react-three/fiber'

/** 拍照用：保存 r3f 的狀態取得器（Canvas 建立時設定） */
let getThree: (() => RootState) | null = null
export function setThreeGetter(g: () => RootState) {
  getThree = g
}

/** 把目前畫面加上拍立得相框與日期，回傳 PNG 的 data URL */
export function capturePhoto(caption: string): string | null {
  if (!getThree) return null
  const { gl, scene, camera } = getThree()
  gl.render(scene, camera) // 同一個工作中立刻讀取，不需要 preserveDrawingBuffer
  const src = gl.domElement
  const w = src.width
  const h = src.height
  const pad = Math.round(Math.min(w, h) * 0.035)
  const foot = Math.round(Math.min(w, h) * 0.12)
  const c = document.createElement('canvas')
  c.width = w + pad * 2
  c.height = h + pad + foot
  const g = c.getContext('2d')!
  g.fillStyle = '#fffaf1'
  g.fillRect(0, 0, c.width, c.height)
  g.drawImage(src, pad, pad, w, h)
  g.fillStyle = '#5a4636'
  g.font = `700 ${Math.round(foot * 0.32)}px "Noto Sans TC","PingFang TC","Microsoft JhengHei",sans-serif`
  g.textBaseline = 'middle'
  g.fillText(caption, pad * 1.4, h + pad + foot / 2)
  g.textAlign = 'right'
  g.font = `${Math.round(foot * 0.36)}px "Segoe UI Emoji","Apple Color Emoji",sans-serif`
  g.fillText('🐾', c.width - pad * 1.4, h + pad + foot / 2)
  return c.toDataURL('image/png')
}
