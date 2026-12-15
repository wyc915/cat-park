// 街景共用的圓角造型
import * as THREE from 'three'

export type P2 = [number, number]

/** 側面輪廓（z, y）往左右擠出成圓角實體；輪廓點要逆時針或順時針連續，r 是轉角圓弧 */
export function profile(pts: P2[], width: number, r = 0.14, bevel = 0.07, taper?: [number, number]) {
  const s = new THREE.Shape()
  const n = pts.length
  const toward = (a: P2, b: P2, d: number): P2 => {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1])
    const k = Math.min(d, l * 0.48) / l
    return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]
  }
  pts.forEach((p, i) => {
    const a = toward(p, pts[(i + n - 1) % n], r)
    const b = toward(p, pts[(i + 1) % n], r)
    if (i === 0) s.moveTo(...a)
    else s.lineTo(...a)
    s.quadraticCurveTo(p[0], p[1], b[0], b[1])
  })
  s.closePath()
  const g = new THREE.ExtrudeGeometry(s, {
    depth: width - bevel * 2,
    bevelSize: bevel,
    bevelOffset: -bevel,
    bevelThickness: bevel,
    bevelSegments: 4,
    curveSegments: 5,
  })
  g.translate(0, 0, -width / 2 + bevel).rotateY(-Math.PI / 2)
  if (taper) {
    // 越高越往內收：[起始高度, 每單位高度收多少]
    const p = g.attributes.position
    for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) * (1 - Math.max(0, p.getY(i) - taper[0]) * taper[1]))
    g.computeVertexNormals()
  }
  return g
}

/** 沿著折線（z, y）做一條帶子：上緣高 up、下緣低 down */
export function ribbon(line: P2[], width: number, up: number, down: number, bevel = 0.03) {
  return profile([...line.map(([z, y]): P2 => [z, y + up]), ...[...line].reverse().map(([z, y]): P2 => [z, y - down])], width, 0.03, bevel)
}
