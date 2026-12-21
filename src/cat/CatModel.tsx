import { useEffect, useMemo, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import type { CatLook } from '../data/cat'
import type { WearSlot } from '../data/items'
import { buildCat } from './buildCat'
import { buildAccessory } from './accessories'
import { useQuality } from '../systems/quality'
import * as THREE from 'three'
import type { CatAnim, ToolKind, ToolPhase } from '../systems/playerAction'
import { tm } from '../scenes/common/Props'

export type Pose = 'stand' | 'sit' | 'sleep'
export interface CatMotion {
  speed: number // 0~1 走路速度，跑步時可到 1.7
  pose?: Pose
  talk?: boolean // 說話時點頭
  tool?: ToolKind | null
  toolPhase?: ToolPhase
  toolT?: number // 目前動作開始後經過秒數
  tip?: THREE.Vector3 // 釣竿尖端的世界座標（每幀更新）
  anim?: CatAnim | null // 一次性動作
  animT?: number // 動作開始後經過秒數
}

interface Props {
  look: CatLook
  wear?: Partial<Record<WearSlot, string>>
  motion?: { current: CatMotion }
  scale?: number
}

export function CatModel({ look, wear, motion, scale = 1 }: Props) {
  const rig = useMemo(() => buildCat(look), [look.breed, look.pattern, look.color1, look.color2, look.tuft, look.eyeL, look.eyeR])
  useEffect(() => () => rig.dispose(), [rig])

  // 中低畫質時貓不投射即時陰影（地上有圓形陰影代替），省下大量繪製
  const catShadows = useQuality().catShadows

  // 配件
  const hat = wear?.hat
  const neck = wear?.neck
  const face = wear?.face
  useEffect(() => {
    const parts: { slot: WearSlot; id: string }[] = []
    if (hat) parts.push({ slot: 'hat', id: hat })
    if (neck) parts.push({ slot: 'neck', id: neck })
    if (face) parts.push({ slot: 'face', id: face })
    const built = parts.map((p) => {
      const a = buildAccessory(p.id)
      rig.anchors[p.slot].add(a.obj)
      return { ...a, slot: p.slot }
    })
    rig.root.traverse((o) => {
      if ((o as THREE.Mesh).isMesh) o.castShadow = catShadows
    })
    return () => built.forEach((b) => (rig.anchors[b.slot].remove(b.obj), b.dispose()))
  }, [rig, hat, neck, face, catShadows])

  // 手持工具（叼在嘴裡）
  const toolKind = motion?.current.tool ?? null
  const [toolObj, setToolObj] = useState<{ kind: ToolKind; obj: THREE.Group; tip: THREE.Object3D } | null>(null)
  useFrame(() => {
    const want = motion?.current.tool ?? null
    if ((toolObj?.kind ?? null) !== want) {
      if (toolObj) rig.anchors.face.remove(toolObj.obj)
      if (want) {
        const t = buildTool(want)
        rig.anchors.face.add(t.obj)
        setToolObj({ kind: want, ...t })
      } else setToolObj(null)
    }
  })
  useEffect(() => () => void (toolObj && rig.anchors.face.remove(toolObj.obj)), [toolObj, rig])
  void toolKind

  const phase = useRef(Math.random() * 10)
  const seed = useRef(Math.random() * 100)
  const w = useRef({ sit: 0, sleep: 0 })
  const blink = useRef({ next: 2 + Math.random() * 3, t: 0 })

  useFrame((state, rawDt) => {
    const dt = Math.min(rawDt, 0.05)
    const m = motion?.current ?? { speed: 0 }
    const t = state.clock.elapsedTime + seed.current
    const pose = m.speed > 0.05 ? 'stand' : m.pose ?? 'stand'
    const k = Math.min(1, dt * 5)
    w.current.sit += ((pose === 'sit' ? 1 : 0) - w.current.sit) * k
    w.current.sleep += ((pose === 'sleep' ? 1 : 0) - w.current.sleep) * k
    const { sit, sleep } = w.current
    const still = 1 - Math.max(sit, sleep)

    phase.current += dt * (4 + m.speed * 9)
    const amp = Math.min(1, m.speed)
    const sw = Math.sin(phase.current) * 0.7 * amp
    rig.legs[0].rotation.x = sw
    rig.legs[1].rotation.x = -sw
    rig.legs[2].rotation.x = -sw * still - 1.25 * sit
    rig.legs[3].rotation.x = sw * still - 1.25 * sit
    const legScale = 1 - 0.7 * sleep
    for (const l of rig.legs) l.scale.y = legScale

    const baseY = rig.body.userData.baseY ?? (rig.body.userData.baseY = rig.body.position.y)
    const breath = Math.sin(t * (sleep > 0.5 ? 1.2 : 2)) * (sleep > 0.5 ? 0.008 : 0.004)
    rig.body.position.y = baseY + breath - 0.05 * sit - (rig.legH + 0.06) * 0.75 * sleep
    // 走路彈彈的：每一步整隻貓輕輕跳起來，落地時身體壓扁、騰空時拉長（麻糬感）
    const air = Math.abs(Math.sin(phase.current)) // 0 = 腳剛落地，1 = 跳到最高
    const hop = air * 0.075 * amp
    const sq = (air - 0.45) * 2 * amp // 落地 -0.9（壓扁）～ 最高 +1.1（拉長）
    rig.body.scale.set(1 - sq * 0.045, 1 + sq * 0.075, 1 - sq * 0.045)
    rig.body.rotation.x = -0.38 * sit
    rig.tail.rotation.z = Math.sin(t * (sleep > 0.5 ? 0.6 : 2.2)) * 0.35 * (1 - m.speed * 0.5) * (1 - sleep * 0.7)
    rig.tail.rotation.x = -0.1 + Math.sin(t * 1.3) * 0.08 + 0.9 * sleep
    // 頭是獨立的一顆：輕輕點頭、歪頭；坐下時把頭擺正（抵銷身體往後仰）
    rig.head.rotation.z = Math.sin(t * 0.7) * 0.05 * (1 - m.speed)
    rig.head.rotation.x = Math.sin(t * 0.9) * 0.03 + 0.3 * sit + 0.12 * sleep + (m.talk ? Math.sin(t * 13) * 0.06 : 0)
    // 跑步時身體前傾
    rig.body.rotation.x += -Math.max(0, m.speed - 1) * 0.12

    // 一次性動作
    const root = rig.root
    root.rotation.set(0, 0, 0)
    root.position.set(0, hop, 0)
    root.rotation.x = -Math.cos(phase.current * 2) * 0.04 * amp // 跳起來時頭微微往上、落地往前點一下
    const an = m.anim
    if (an) {
      const at = m.animT ?? 0
      const c = (rig.legH + 0.2) * scale // 身體中心高度
      if (an === 'roll') {
        // 側躺下來，滾兩圈，四腳在空中亂踢
        const f = THREE.MathUtils.smoothstep(at, 0.2, 2.4)
        const a = Math.min(1, at / 0.25) * 0.5 + f * Math.PI * 4
        root.rotation.z = a
        root.position.x = c * Math.sin(a)
        root.position.y = c * (1 - Math.cos(a)) - 0.04 * scale
        rig.legs.forEach((l, i) => (l.rotation.x = Math.sin(t * 14 + i * 1.7) * 0.7))
        rig.head.rotation.x += 0.05
      } else if (an === 'scratch') {
        // 前腳輪流往前抓、屁股翹高
        root.rotation.x = 0.18
        rig.legs[0].rotation.x = -0.5 + Math.sin(at * 16) * 0.55
        rig.legs[1].rotation.x = -0.5 - Math.sin(at * 16) * 0.55
        rig.legs[2].rotation.x = -0.15
        rig.legs[3].rotation.x = -0.15
        rig.tail.rotation.x = -0.6
        rig.tail.rotation.z = Math.sin(t * 6) * 0.5
      } else if (an === 'pounce') {
        if (at < 0.35) {
          // 蹲低、屁股扭一扭
          root.rotation.x = 0.12
          root.position.y = -0.04 * scale
          root.rotation.z = Math.sin(at * 40) * 0.05
          for (const l of rig.legs) l.scale.y = 0.75
        } else {
          // 騰空：前腳伸前、後腳蹬後
          const f = Math.min(1, (at - 0.35) / 0.45)
          rig.legs[0].rotation.x = rig.legs[1].rotation.x = -0.9 * Math.sin(f * Math.PI)
          rig.legs[2].rotation.x = rig.legs[3].rotation.x = 0.9 * Math.sin(f * Math.PI)
          root.rotation.x = -0.25 * Math.cos(f * Math.PI)
        }
      } else if (an === 'paw') {
        // 坐著舉起一隻前腳拍一拍
        rig.legs[0].rotation.x = -1.3 + Math.sin(at * 12) * 0.25
        rig.legs[2].rotation.x = rig.legs[3].rotation.x = -1.25
        rig.body.rotation.x = -0.38
        rig.body.position.y = baseY - 0.05
        rig.head.rotation.z = 0.05
      }
    }

    // 工具動作
    if (toolObj) {
      const tt = m.toolT ?? 0
      const ph = m.toolPhase ?? 'hold'
      let a = 0 // 工具繞 x 軸的角度（負 = 往上舉）
      if (toolObj.kind === 'rod') {
        if (ph === 'cast') a = tt < 0.25 ? -0.9 * (tt / 0.25) : -0.9 + Math.min(1, (tt - 0.25) / 0.15) * 1.3
        else if (ph === 'wait') a = 0.4 + Math.sin(t * 2) * 0.03
        else if (ph === 'bite') a = 0.55 + Math.sin(t * 30) * 0.06
        else if (ph === 'reel' || ph === 'win' || ph === 'lose') a = 0.4 - Math.min(1, tt / 0.2) * 1.1
        rig.head.rotation.x += ph === 'cast' && tt < 0.25 ? -0.06 : 0
      } else {
        if (ph === 'swing') a = tt < 0.12 ? -1.1 * (tt / 0.12) : -1.1 + Math.min(1, (tt - 0.12) / 0.12) * 1.9
        else a = Math.sin(t * 2.4) * 0.05
      }
      toolObj.obj.rotation.x = a
      if (m.tip) toolObj.tip.getWorldPosition(m.tip)
    }

    // 眨眼；睡覺時閉眼
    const b = blink.current
    b.next -= dt
    let open = 1
    if (b.next < 0) {
      b.t += dt
      open = Math.abs(b.t - 0.07) / 0.07
      if (b.t > 0.14) {
        b.t = 0
        b.next = 2.5 + Math.random() * 3.5
      }
    }
    const eyeY = Math.max(0.08, Math.min(open, 1 - sleep))
    for (const e of rig.eyes) e.scale.y = eyeY
  })

  return <primitive object={rig.root} scale={scale} />
}

/** 釣竿與捕蟲網：叼在嘴邊、往前上方伸出 */
function buildTool(kind: ToolKind) {
  const obj = new THREE.Group()
  obj.position.set(0, -0.12, 0.02)
  const arm = new THREE.Group()
  arm.rotation.x = -0.75 // 斜斜往上
  obj.add(arm)
  const tip = new THREE.Object3D()
  if (kind === 'rod') {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.022, 1.3, 6), tm('#8a5a3c'))
    pole.rotation.x = Math.PI / 2
    pole.position.z = 0.6
    arm.add(pole)
    const reel = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.04, 10), tm('#d8d2c8'))
    reel.rotation.z = Math.PI / 2
    reel.position.set(0.04, -0.03, 0.12)
    arm.add(reel)
    tip.position.z = 1.25
  } else {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.02, 0.9, 6), tm('#c9935e'))
    pole.rotation.x = Math.PI / 2
    pole.position.z = 0.4
    arm.add(pole)
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.014, 6, 20), tm('#7a7f88'))
    ring.position.z = 1.0
    arm.add(ring)
    const bag = new THREE.Mesh(
      new THREE.ConeGeometry(0.16, 0.3, 14, 1, true),
      new THREE.MeshToonMaterial({ color: '#f5f1ea', transparent: true, opacity: 0.65, side: THREE.DoubleSide }),
    )
    bag.rotation.x = Math.PI / 2
    bag.position.set(0, 0, 1.15)
    arm.add(bag)
    tip.position.z = 1.0
  }
  arm.add(tip)
  obj.traverse((o) => ((o as THREE.Mesh).isMesh ? (o.castShadow = true) : null))
  return { obj, tip }
}
