// 小鎮 logo：茶茶坐在小鎮前面。輸出成 public 裡的 icon 圖，海灘入口的招牌也用同一張
import * as THREE from 'three'
import { buildCat } from '../../cat/buildCat'
import { CAT_PRESETS } from '../../data/catPresets'
import { Clay, shade, type V3 } from './kit'

const house = (c: Clay, p: V3, s: number, wall: string, roof: string, r: number) => c.at({ p, s, r: [0, r, 0] }, (d) => {
  d.box(1.7, 1.5, 1.2, wall, [0, 0.75, 0], { rad: 0.14 })
  d.slab([[-1.2, 0], [1.2, 0], [0.16, 1.18], [-0.16, 1.18]], 1.5, roof, [0, 1.42, -0.75], { up: true, curve: false, bevel: 0.12 })
  d.puck(0.27, 0.12, '#fff6df', [0, 2.02, 0.84], { r: [Math.PI / 2, 0, 0] })
  for (const x of [-0.42, 0.42]) d.box(0.42, 0.5, 0.1, '#ffe08a', [x, 0.86, 0.6], { rad: 0.05, gloss: 0.4 })
})

/** 畫面範圍 ±5；size 是主角的大小（圓形裁切用的要小一點） */
export function logoModel(c: Clay, reclay: (o: THREE.Object3D) => THREE.Object3D) {
  // 後面的小鎮
  house(c, [-2.95, -1.75, -4], 1.6, '#fff1dc', '#f08a78', 0.16)
  house(c, [2.95, -1.75, -4], 1.6, '#fff1dc', '#6fbfb0', -0.16)
  // 草地小丘
  c.ball(1, '#a9d98a', [0, -5.0, -2.6], { s: [8.6, 3.5, 2.2] })
  c.ball(1, '#8fcb7c', [0, -5.9, 0.4], { s: [8.2, 2.75, 2.6] })
  // 茶茶：小鎮裡的樣子，不改造型
  const rig = buildCat(CAT_PRESETS[0][1])
  rig.tail.visible = false
  const g = new THREE.Group()
  g.position.set(0, -0.95, 0)
  g.scale.setScalar(8.3)
  const turn = new THREE.Group()
  turn.rotation.set(0.1, 0, 0)
  rig.root.position.y = -0.3
  turn.add(rig.root)
  g.add(turn)
  reclay(g)
  c.g.add(g)
  const d = new Clay(turn)
  for (const x of [-1, 1]) d.ball(1, '#f59a94', [x * 0.232, -0.012, 0.392], { s: [0.045, 0.027, 0.012], r: [0, x * 0.55, 0], wob: 0 })
  // 領巾和鈴鐺
  d.tube(Array.from({ length: 15 }, (_, i): V3 => { const t = (i / 14 - 0.5) * 3.7; return [Math.sin(t) * 0.352, -0.168 + 0.04 * (1 - Math.cos(t)), Math.cos(t) * 0.45] }), 0.027, '#ef7f73')
  d.ball(0.068, '#ffcb4d', [0, -0.2, 0.49], { gloss: 0.8 })
  d.box(0.085, 0.012, 0.014, '#8a5a24', [0, -0.218, 0.556], { rad: 0.004 })
  // 腳邊的小花
  for (const [x, y, s, col] of [[-3.7, -3.75, 1, '#fff6ea'], [3.7, -3.75, 1, '#ffb3c2'], [-2.75, -4.3, 0.75, '#ffd35e'], [2.75, -4.3, 0.75, '#fff6ea']] as [number, number, number, string][]) c.at({ p: [x, y, 3.4], s }, (f) => {
    for (let i = 0; i < 5; i++) f.ball(1, i % 2 ? col : shade(col, 0.1), [Math.cos(i * 1.257 + 0.3) * 0.27, Math.sin(i * 1.257 + 0.3) * 0.27, 0], { s: [0.22, 0.22, 0.12] })
    f.ball(0.16, '#f7b733', [0, 0, 0.08])
  })
}

/** 天空、太陽光圈和雲：直接畫在底圖上 */
export function logoSky(x: CanvasRenderingContext2D, w: number) {
  const g = x.createLinearGradient(0, 0, 0, w)
  g.addColorStop(0, '#8fdcd2'); g.addColorStop(0.7, '#d5f3e4')
  x.fillStyle = g; x.fillRect(0, 0, w, w)
  const k = w / 10
  x.fillStyle = '#fff3c9'
  x.shadowColor = 'rgba(60,120,110,0.28)'; x.shadowBlur = 0.25 * k; x.shadowOffsetY = 0.1 * k
  x.beginPath(); x.arc(5 * k, 4.6 * k, 3.75 * k, 0, 7); x.fill()
  x.shadowColor = 'transparent'
}
