// 小樂園北側的套圈圈攤、紀念拍照板，以及從等候區走過來的花圃步道（晚上燈串會亮）
import { useLayoutEffect, useMemo, useRef } from 'react'
import { RoundedBox } from '@react-three/drei'
import * as THREE from 'three'
import { useUi } from '../../store/ui'
import { sfx } from '../../systems/audio'
import { act, sitAt } from '../../systems/playerAction'
import { TRACK, WALL } from '../../systems/raceTrack'
import { clay } from '../common/Building'
import { glowMats } from '../common/SceneLighting'
import type { Collider, Interactable } from '../common/types'
import { STAND, STAND_L } from './layout'

const PASTEL = ['#f6a9b8', '#ffd08a', '#a9dcc9', '#a9cdf0', '#d6bdf0']

// ---------- 位置 ----------
export const RINGTOSS = { x: 3.6, z: 25.4 }
/** 拍照板在摩天輪東南邊，正面朝鏡頭（斜角視角從東南往西北看），拍起來背景就是摩天輪 */
export const PHOTO_BOARD = { x: 12.2, z: 43.2 }
const PHOTO_YAW = 0.72
/** 板子自己座標的 (lx, lz) 轉成世界座標 */
const boardAt = (lx: number, lz: number) => ({
  x: PHOTO_BOARD.x + Math.cos(PHOTO_YAW) * lx + Math.sin(PHOTO_YAW) * lz,
  z: PHOTO_BOARD.z - Math.sin(PHOTO_YAW) * lx + Math.cos(PHOTO_YAW) * lz,
})
/** 拍照板上那個洞的高度：貓坐在板子後面，頭剛好從洞裡探出來 */
const HOLE_Y = 1.55
const HOLE_R = 0.44
const PEEK_Y = 1.0 // 貓坐的小台子高度

export const GAME_COLLIDERS: Collider[] = [
  { kind: 'box', x: RINGTOSS.x, z: RINGTOSS.z - 0.2, w: 3.6, d: 1.9 },
  ...[-0.9, 0, 0.9].map((lx): Collider => ({ kind: 'circle', ...boardAt(lx, -0.1), r: 0.45 })),
]

export function gameInteractables(): Interactable[] {
  return [
    { id: 'fun-ringtoss', label: '🎯 套圈圈', pos: { x: RINGTOSS.x, z: RINGTOSS.z + 1.7 }, r: 1.6, action: () => useUi.getState().setModal({ kind: 'ringtoss' }) },
    {
      id: 'fun-photo',
      label: '📸 探頭拍照',
      pos: boardAt(0, 1.3),
      r: 1.5,
      action: () => {
        // 繞到板子後面坐上小台子，頭從洞裡探出來，直接進拍照模式
        sitAt({ ...boardAt(0, -0.3), y: PEEK_Y, yaw: PHOTO_YAW, pose: 'sit', back: boardAt(0, 1.4) })
        act.lookAtCam = true
        sfx('sparkle')
        useUi.getState().setPhoto(true)
      },
    },
  ]
}

// ---------- 花圃步道 ----------
/** 從等候區西門，穿過主直線、繞過看台、再穿過彎道，走到小樂園北邊 */
const WAY: [number, number][] = [
  [82.6, 12.2], [75.5, 14.6], [66, 14.4], [57.5, 12.6], [50, 13.2], [43.5, 17.8], [36, 22.2], [26, 24.4], [17, 24.6], [12, 25.6], [9.8, 27.2],
]
const CURVE = new THREE.CatmullRomCurve3(WAY.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, 'centripetal')
const PATH_W = 1.7
const SAMPLES = CURVE.getSpacedPoints(Math.round(CURVE.getLength() / 0.5))
const nearTrack = (x: number, z: number, m: number) => TRACK.pts.some((p) => Math.hypot(p.x - x, p.z - z) < WALL + m)
/** 看台一帶不擺東西 */
const nearStand = (x: number, z: number) => {
  const [sx, , sz] = STAND.position
  const c = Math.cos(STAND.yaw), s = Math.sin(STAND.yaw)
  const dx = x - sx, dz = z - sz
  return Math.abs(c * dx - s * dz) < STAND_L / 2 + 1.5 && Math.abs(s * dx + c * dz) < 5
}
/** 步道每一小段要不要鋪（穿過賽道的地方留空，賽道本身就能走） */
const PAVED = SAMPLES.map((p) => !nearTrack(p.x, p.z, 0.4))
/** 小地圖用的步道折線 */
export const PATH_LINE = SAMPLES.filter((_, i) => i % 3 === 0 || i === SAMPLES.length - 1).map((p) => `${p.x.toFixed(1)},${p.z.toFixed(1)}`).join(' ')
/** 離步道多遠（給種樹、腳步聲用） */
export function nearPath(x: number, z: number, m: number) {
  return SAMPLES.some((p, i) => PAVED[i] && Math.hypot(p.x - x, p.z - z) < PATH_W / 2 + m)
}

/** 步道的燈柱：每隔幾公尺一根，左右交錯；賽道旁和看台旁不放 */
const POSTS = (() => {
  const out: { x: number; z: number; i: number }[] = []
  const step = 14 // 取樣間隔（0.5m × 14 = 7m）
  for (let i = 8; i < SAMPLES.length - 2; i += step) { // 從出門口幾步之後才開始，不擋柵欄門
    const p = SAMPLES[i]
    const t = CURVE.getTangentAt(i / (SAMPLES.length - 1))
    const side = (out.length % 2 ? 1 : -1) * (PATH_W / 2 + 0.8)
    const x = p.x - t.z * side
    const z = p.z + t.x * side
    if (nearTrack(x, z, 1.6) || nearStand(x, z)) continue
    out.push({ x, z, i })
  }
  return out
})()
const POST_H = 2.6
/** 相鄰兩根燈柱之間掛一串垂下來的小燈泡（中間跨過賽道的不掛） */
const BULBS = (() => {
  const out: THREE.Vector3[] = []
  for (let k = 0; k + 1 < POSTS.length; k++) {
    const a = POSTS[k], b = POSTS[k + 1]
    if (b.i - a.i > 14) continue
    const n = 9
    for (let j = 1; j < n; j++) {
      const t = j / n
      const x = a.x + (b.x - a.x) * t
      const z = a.z + (b.z - a.z) * t
      if (nearTrack(x, z, 0.8)) continue
      out.push(new THREE.Vector3(x, POST_H - 0.08 - Math.sin(t * Math.PI) * 0.55, z))
    }
  }
  return out
})()
/** 燈串的線：一段一段細圓柱連起來 */
const WIRES = (() => {
  const out: { p: THREE.Vector3; q: THREE.Quaternion; len: number }[] = []
  for (let k = 0; k + 1 < POSTS.length; k++) {
    const a = POSTS[k], b = POSTS[k + 1]
    if (b.i - a.i > 14) continue
    const n = 9
    const pt = (t: number) => new THREE.Vector3(a.x + (b.x - a.x) * t, POST_H - Math.sin(t * Math.PI) * 0.55, a.z + (b.z - a.z) * t)
    for (let j = 0; j < n; j++) {
      const p0 = pt(j / n), p1 = pt((j + 1) / n)
      const d = p1.clone().sub(p0)
      out.push({ p: p0.clone().add(p1).multiplyScalar(0.5), q: new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize()), len: d.length() })
    }
  }
  return out
})()
/** 步道兩旁的小花叢 */
const BEDS = (() => {
  const out: { x: number; z: number; c: string }[] = []
  for (let i = 2; i < SAMPLES.length - 1; i += 3) {
    if (!PAVED[i]) continue
    const p = SAMPLES[i]
    const t = CURVE.getTangentAt(i / (SAMPLES.length - 1))
    for (const s of [-1, 1]) {
      const side = s * (PATH_W / 2 + 0.3 + ((i * 7 + s * 3) % 5) * 0.06)
      const x = p.x - t.z * side
      const z = p.z + t.x * side
      if (nearTrack(x, z, 0.8) || nearStand(x, z) || POSTS.some((q) => Math.hypot(q.x - x, q.z - z) < 0.5)) continue
      out.push({ x, z, c: PASTEL[(i + (s > 0 ? 2 : 0)) % 5] })
    }
  }
  return out
})()
export const PATH_COLLIDERS: Collider[] = POSTS.map((p) => ({ kind: 'circle', x: p.x, z: p.z, r: 0.18 }))

/** 步道的石板：一條帶子，穿過賽道的地方斷開 */
function pathGeometry() {
  const pos: number[] = []
  const idx: number[] = []
  const n = SAMPLES.length
  for (let i = 0; i < n; i++) {
    const t = CURVE.getTangentAt(i / (n - 1))
    const p = SAMPLES[i]
    pos.push(p.x - t.z * (PATH_W / 2), 0.03, p.z + t.x * (PATH_W / 2), p.x + t.z * (PATH_W / 2), 0.03, p.z - t.x * (PATH_W / 2))
    if (i && PAVED[i] && PAVED[i - 1]) {
      const a = (i - 1) * 2
      idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3)
    }
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setIndex(idx)
  g.computeVertexNormals()
  return g
}

/** 不會動的部分（放進 Merged） */
export function FunGamesStatic() {
  const path = useMemo(pathGeometry, [])
  return (
    <>
      <mesh geometry={path} receiveShadow material={clay('#f6dcc4')} />
      {/* 步道上一格一格的石板花紋 */}
      {SAMPLES.map((p, i) =>
        i % 4 === 2 && PAVED[i] && PAVED[i - 1] && PAVED[i + 1] ? (
          <mesh key={i} position={[p.x, 0.04, p.z]} rotation-x={-Math.PI / 2} receiveShadow material={clay('#fbe8d6')}>
            <circleGeometry args={[0.55, 12]} />
          </mesh>
        ) : null,
      )}
      {BEDS.map((b, i) => (
        <group key={i} position={[b.x, 0, b.z]}>
          <mesh position-y={0.16} scale={[1, 0.7, 1]} castShadow material={clay('#8fc95a')}><sphereGeometry args={[0.24, 10, 8]} /></mesh>
          <mesh position-y={0.34} material={clay(b.c)}><sphereGeometry args={[0.1, 8, 6]} /></mesh>
          <mesh position={[0.12, 0.28, 0.06]} material={clay('#fff8ea')}><sphereGeometry args={[0.07, 8, 6]} /></mesh>
        </group>
      ))}
      {POSTS.map((p, i) => (
        <group key={i} position={[p.x, 0, p.z]}>
          <mesh position-y={POST_H / 2} castShadow material={clay('#fff3e2')}><cylinderGeometry args={[0.07, 0.1, POST_H, 8]} /></mesh>
          <mesh position-y={POST_H + 0.06} material={clay(PASTEL[i % 5])}><sphereGeometry args={[0.13, 10, 8]} /></mesh>
        </group>
      ))}
      {WIRES.map((w, i) => (
        <mesh key={i} position={w.p} quaternion={w.q} material={clay('#8a7464')}><cylinderGeometry args={[0.015, 0.015, w.len, 4]} /></mesh>
      ))}
      <RingTossStall />
      <PhotoBoard />
    </>
  )
}

/** 燈串的燈泡：晚上會亮（共用 glowMats.bulb，不合併） */
export function PathLights() {
  const ref = useRef<THREE.InstancedMesh>(null)
  useLayoutEffect(() => {
    const m = ref.current
    if (!m) return
    const o = new THREE.Object3D()
    BULBS.forEach((b, i) => {
      o.position.copy(b)
      o.updateMatrix()
      m.setMatrixAt(i, o.matrix)
    })
    m.instanceMatrix.needsUpdate = true
  }, [])
  return (
    <instancedMesh ref={ref} args={[undefined, glowMats.bulb, BULBS.length]} frustumCulled={false} userData={{ noMerge: true }}>
      <sphereGeometry args={[0.09, 8, 6]} />
    </instancedMesh>
  )
}

// ---------- 套圈圈攤 ----------
const AWN_Y = 3.05
const AWN_TILT = 0.2
function RingTossStall() {
  return (
    <group position={[RINGTOSS.x, 0, RINGTOSS.z]}>
      {/* 後面的獎品架：三層，擺著毛線球、招財貓、魚抱枕 */}
      <RoundedBox args={[3.4, 2.1, 0.5]} radius={0.15} position={[0, 1.05, -0.65]} castShadow receiveShadow material={clay('#fff3e2')} />
      {[0.95, 1.65].map((y) => (
        <RoundedBox key={y} args={[3.1, 0.08, 0.55]} radius={0.03} position={[0, y, -0.25]} material={clay('#e7b779')} />
      ))}
      {[-1.1, -0.35, 0.4, 1.15].map((x, i) => (
        <group key={x} position={[x, 1.65, -0.25]}>
          {i % 2 ? <Yarn c={PASTEL[i]} /> : <Lucky small={i === 2} />}
        </group>
      ))}
      {[-1.05, 0, 1.05].map((x, i) => (
        <group key={x} position={[x, 0.99, -0.25]}>
          <FishPillow c={PASTEL[(i + 3) % 5]} />
        </group>
      ))}
      {/* 前面的矮檯子，上面插著一排柱子、放著一疊圈圈 */}
      <RoundedBox args={[3.4, 0.8, 0.9]} radius={0.15} position={[0, 0.4, 0.45]} castShadow receiveShadow material={clay('#f6a9b8')} />
      {[-1.2, -0.6, 0, 0.6, 1.2].map((x, i) => (
        <mesh key={x} position={[x, 1.02, 0.45]} material={clay(PASTEL[i])}><cylinderGeometry args={[0.04, 0.05, 0.45, 6]} /></mesh>
      ))}
      <mesh position={[-0.6, 0.86, 0.45]} rotation-x={Math.PI / 2} material={clay('#f2857c')}><torusGeometry args={[0.16, 0.035, 6, 16]} /></mesh>
      {[0, 1, 2].map((k) => (
        <mesh key={k} position={[1.35, 0.84 + k * 0.05, 0.75]} rotation-x={Math.PI / 2} material={clay(['#f2857c', '#a9cdf0', '#ffd08a'][k])}><torusGeometry args={[0.16, 0.035, 6, 16]} /></mesh>
      ))}
      {/* 四根柱子撐起條紋遮陽篷 */}
      {/* 柱子撐到遮陽篷底下：前面兩根從地面起，後面兩根立在獎品架上（篷子往前斜，每根長度不同） */}
      {[
        [-1.6, 0.85, 0],
        [1.6, 0.85, 0],
        [-1.5, -0.65, 2.1],
        [1.5, -0.65, 2.1],
      ].map(([x, z, y0]) => {
        const top = AWN_Y - Math.sin(AWN_TILT) * (z - 0.1) - 0.05
        return (
          <mesh key={`${x}${z}`} position={[x, (y0 + top) / 2, z]} material={clay('#fff3e2')}>
            <cylinderGeometry args={[0.06, 0.06, top - y0, 6]} />
          </mesh>
        )
      })}
      {Array.from({ length: 7 }, (_, i) => (
        <RoundedBox key={i} args={[0.52, 0.1, 1.9]} radius={0.04} position={[(i - 3) * 0.5, AWN_Y, 0.1]} rotation-x={AWN_TILT} castShadow material={clay(i % 2 ? '#fffaf0' : '#a9cdf0')} />
      ))}
      {/* 招牌：一個大圈圈套在柱子上，柱子插在遮陽篷上 */}
      <group position={[0, AWN_Y + 0.42, 0.2]}>
        <mesh position-y={-0.1} material={clay('#e7b779')}><cylinderGeometry args={[0.05, 0.05, 0.6, 6]} /></mesh>
        <mesh position-y={-0.2} rotation-x={Math.PI / 2 - 0.3} material={clay('#f2857c')}><torusGeometry args={[0.3, 0.07, 8, 20]} /></mesh>
      </group>
    </group>
  )
}
function Yarn({ c }: { c: string }) {
  return (
    <group position-y={0.2}>
      <mesh castShadow material={clay(c)}><sphereGeometry args={[0.2, 12, 10]} /></mesh>
      <mesh rotation-z={0.6} material={clay('#fffaf0')}><torusGeometry args={[0.2, 0.02, 4, 16]} /></mesh>
    </group>
  )
}
function Lucky({ small }: { small?: boolean }) {
  const s = small ? 0.8 : 1
  return (
    <group scale={s} position-y={0.22}>
      <mesh castShadow scale={[1, 1.1, 0.9]} material={clay('#fffaf0')}><sphereGeometry args={[0.2, 12, 10]} /></mesh>
      <mesh position-y={0.25} material={clay('#fffaf0')}><sphereGeometry args={[0.15, 12, 10]} /></mesh>
      {[-1, 1].map((k) => <mesh key={k} position={[k * 0.08, 0.38, 0]} material={clay('#fffaf0')}><coneGeometry args={[0.05, 0.1, 4]} /></mesh>)}
      <mesh position={[0.17, 0.3, 0]} rotation-z={-0.4} material={clay('#fffaf0')}><capsuleGeometry args={[0.04, 0.14, 4, 6]} /></mesh>
      <mesh position={[0, 0.05, 0.17]} material={clay('#ffd08a')}><sphereGeometry args={[0.05, 8, 6]} /></mesh>
      <mesh position={[0, 0.12, 0.04]} rotation-x={Math.PI / 2} material={clay('#f2857c')}><torusGeometry args={[0.15, 0.02, 4, 16]} /></mesh>
    </group>
  )
}
function FishPillow({ c }: { c: string }) {
  return (
    <group position-y={0.18}>
      <mesh castShadow scale={[1.4, 0.75, 0.6]} material={clay(c)}><sphereGeometry args={[0.2, 12, 10]} /></mesh>
      <mesh position-x={-0.32} rotation-z={Math.PI / 2} scale={[1, 1, 0.4]} material={clay(c)}><coneGeometry args={[0.13, 0.18, 4]} /></mesh>
      <mesh position={[0.18, 0.04, 0.1]} material={clay('#5a4636')}><sphereGeometry args={[0.025, 6, 4]} /></mesh>
    </group>
  )
}

// ---------- 紀念拍照板 ----------
/** 板子正面的造型：開著小賽車、捧著獎盃的冠軍（洞是臉），背景有格子旗 */
function boardShape() {
  const w = 2.5, h = 2.3, r = 0.35
  const s = new THREE.Shape()
  s.moveTo(-w / 2 + r, 0)
  s.lineTo(w / 2 - r, 0)
  s.quadraticCurveTo(w / 2, 0, w / 2, r)
  s.lineTo(w / 2, h - r)
  s.quadraticCurveTo(w / 2, h, w / 2 - r, h)
  s.lineTo(-w / 2 + r, h)
  s.quadraticCurveTo(-w / 2, h, -w / 2, h - r)
  s.lineTo(-w / 2, r)
  s.quadraticCurveTo(-w / 2, 0, -w / 2 + r, 0)
  const hole = new THREE.Path()
  hole.absarc(0, HOLE_Y - 0.25, HOLE_R, 0, Math.PI * 2, true)
  s.holes.push(hole)
  return s
}
function PhotoBoard() {
  const board = useMemo(() => new THREE.ExtrudeGeometry(boardShape(), { depth: 0.1, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 2, curveSegments: 24 }), [])
  const ring = useMemo(() => {
    const s = new THREE.Shape()
    s.absarc(0, 0, HOLE_R + 0.09, 0, Math.PI * 2, false)
    const h = new THREE.Path()
    h.absarc(0, 0, HOLE_R, 0, Math.PI * 2, true)
    s.holes.push(h)
    return new THREE.ShapeGeometry(s, 24)
  }, [])
  const F = 0.15 // 正面圖案離板子的距離
  return (
    <group position={[PHOTO_BOARD.x, 0, PHOTO_BOARD.z]} rotation-y={PHOTO_YAW}>
      {/* 兩根腳＋板子（板子底邊離地 0.25） */}
      {[-1.05, 1.05].map((x) => (
        <RoundedBox key={x} args={[0.22, 2.6, 0.22]} radius={0.06} position={[x, 1.3, -0.12]} castShadow material={clay('#e7b779')} />
      ))}
      <mesh geometry={board} position={[0, 0.25, -0.05]} castShadow receiveShadow material={clay('#a9cdf0')} />
      {/* 臉洞的金色外框 */}
      <mesh geometry={ring} position={[0, HOLE_Y, F - 0.04]} material={clay('#ffd08a')} />
      {/* 頭頂的小皇冠 */}
      <group position={[0, HOLE_Y + HOLE_R + 0.16, F - 0.03]}>
        <mesh material={clay('#ffd08a')}><boxGeometry args={[0.46, 0.12, 0.04]} /></mesh>
        {[-0.17, 0, 0.17].map((x, i) => <mesh key={x} position={[x, 0.12, 0]} material={clay('#ffd08a')}><coneGeometry args={[0.07, i === 1 ? 0.2 : 0.15, 4]} /></mesh>)}
        <mesh position={[0, 0.02, 0.03]} material={clay('#f2857c')}><sphereGeometry args={[0.04, 8, 6]} /></mesh>
      </group>
      {/* 小賽車：車身、前擋、號碼牌、兩個輪子 */}
      <group position={[0, 0.25, F]}>
        <RoundedBox args={[1.9, 0.5, 0.06]} radius={0.03} position-y={0.48} material={clay('#f2857c')} />
        {/* 方向盤 */}
        <mesh position={[-0.45, 0.82, 0.01]} material={clay('#5a4636')}><ringGeometry args={[0.13, 0.18, 16]} /></mesh>
        <mesh position={[-0.45, 0.66, 0]} material={clay('#5a4636')}><planeGeometry args={[0.05, 0.25]} /></mesh>
        <mesh position={[0.62, 0.5, 0.04]} material={clay('#fffaf0')}><circleGeometry args={[0.17, 16]} /></mesh>
        <mesh position={[0.62, 0.5, 0.05]} material={clay('#f2857c')}><circleGeometry args={[0.06, 10]} /></mesh>
        {[-0.62, 0.62].map((x) => (
          <group key={x} position={[x, 0.18, 0.03]}>
            <mesh material={clay('#5a4636')}><circleGeometry args={[0.24, 18]} /></mesh>
            <mesh position-z={0.01} material={clay('#fff3e2')}><circleGeometry args={[0.1, 12]} /></mesh>
          </group>
        ))}
      </group>
      {/* 兩隻小手捧著獎盃 */}
      <group position={[0.8, 1.32, F]}>
        <mesh position-y={0.24} material={clay('#ffd08a')}><circleGeometry args={[0.2, 16, Math.PI, Math.PI]} /></mesh>
        <mesh position-y={0.02} material={clay('#ffd08a')}><planeGeometry args={[0.08, 0.3]} /></mesh>
        <mesh position-y={-0.12} material={clay('#e7b779')}><planeGeometry args={[0.26, 0.08]} /></mesh>
        <mesh position={[-0.18, -0.02, 0.01]} material={clay('#fffaf0')}><circleGeometry args={[0.08, 10]} /></mesh>
      </group>
      {/* 右上角的格子旗 */}
      <group position={[0.85, 2.2, F - 0.03]}>
        <mesh position={[-0.2, -0.1, 0]} material={clay('#8a7464')}><planeGeometry args={[0.04, 0.6]} /></mesh>
        {Array.from({ length: 9 }, (_, i) => (
          <mesh key={i} position={[(i % 3) * 0.12 - 0.08, 0.1 - Math.floor(i / 3) * 0.12, 0]} material={clay(i % 2 ? '#5a4636' : '#fffaf0')}><planeGeometry args={[0.12, 0.12]} /></mesh>
        ))}
      </group>
      {/* 左上角的星星 */}
      {[[-0.95, 2.2], [-0.7, 1.95]].map(([x, y], i) => (
        <mesh key={i} position={[x, y, F - 0.03]} rotation-z={0.3} material={clay('#fffaf0')}><circleGeometry args={[0.08 - i * 0.02, 5]} /></mesh>
      ))}
      {/* 板子後面讓貓坐的小台子 */}
      <RoundedBox args={[0.9, PEEK_Y, 0.8]} radius={0.08} position={[0, PEEK_Y / 2, -0.5]} castShadow receiveShadow material={clay('#fff3e2')} />
    </group>
  )
}
