// 頒獎台、看台上的觀眾、彩色紙花
import { useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { RoundedBox } from '@react-three/drei'
import * as THREE from 'three'
import { CatModel, type CatMotion } from '../../cat/CatModel'
import { NPCS } from '../../data/npcs'
import { RACE_PODIUM, STAGE_YAW, podiumFront } from '../../data/raceway'
import { useGame } from '../../store/game'
import { useQuality } from '../../systems/quality'
import { pickLocals, race, useRace, type RaceResult } from '../../systems/raceway'
import { clay } from '../common/Building'
import { signTexture } from '../common/materials'

/** 第 1、2、3 名的位置（台子的左右）與高度 */
const STEPS: [x: number, h: number, color: string][] = [[0, 1.15, '#ffd08a'], [-1.55, 0.8, '#dfe6ee'], [1.55, 0.55, '#eebf98']]
const SIT: { current: CatMotion } = { current: { speed: 0, pose: 'sit' } }

/** 前三名的貓：輪流開心地跳 */
function Winner({ id, place }: { id: string; place: number }) {
  const me = useGame((s) => s.profile)
  const ref = useRef<THREE.Group>(null)
  const motion = useRef<CatMotion>({ speed: 0 })
  const [x, h] = STEPS[place]
  useFrame((s) => {
    if (ref.current) ref.current.position.y = h + Math.max(0, Math.sin(s.clock.elapsedTime * 5 + place * 2)) * (0.28 - place * 0.07)
  })
  const npc = NPCS[id]
  const look = npc?.look ?? me?.look
  if (!look) return null
  return (
    <group ref={ref} position={[x, h, 0]}>
      <CatModel look={look} wear={npc?.wear ?? me?.wear} motion={motion} scale={1.15} />
    </group>
  )
}

export function Podium({ table }: { table?: RaceResult['table'] }) {
  const signs = useMemo(() => ['1', '2', '3'].map((t) => signTexture(t, 'rgba(0,0,0,0)', '#7a5a3c', 128, 128)), [])
  useLayoutEffect(() => () => signs.forEach((t) => t.dispose()), [signs])
  return (
    <group position={[RACE_PODIUM.x, 0, RACE_PODIUM.z]} rotation-y={STAGE_YAW}>
      <RoundedBox args={[5, 0.16, 1.9]} radius={0.06} position-y={0.08} castShadow receiveShadow material={clay('#f6a9b8')} />
      {STEPS.map(([x, h, c], i) => (
        <group key={i} position-x={x}>
          <RoundedBox args={[1.5, h, 1.5]} radius={0.1} position-y={h / 2} castShadow receiveShadow material={clay(c)} />
          <mesh position={[0, h / 2 + 0.06, 0.765]}>
            <planeGeometry args={[0.5, 0.5]} />
            <meshBasicMaterial map={signs[i]} transparent toneMapped={false} />
          </mesh>
        </group>
      ))}
      {table?.slice(0, 3).map((r, i) => <Winner key={r.id} id={r.id} place={i} />)}
      {table && <Confetti />}
    </group>
  )
}

const PAPER = ['#f6a9b8', '#ffd08a', '#a9dcc9', '#a9cdf0', '#cdb4ee']
function Confetti() {
  const N = 90
  const ref = useRef<THREE.InstancedMesh>(null)
  const bits = useMemo(() => Array.from({ length: N }, () => ({ x: (Math.random() - 0.5) * 8, y: 2 + Math.random() * 5, z: (Math.random() - 0.5) * 3.5, v: 0.8 + Math.random() * 0.8, r: Math.random() * 6 })), [])
  useLayoutEffect(() => {
    const c = new THREE.Color()
    bits.forEach((_, i) => ref.current!.setColorAt(i, c.set(PAPER[i % PAPER.length])))
  }, [bits])
  const o = useMemo(() => new THREE.Object3D(), [])
  useFrame((_, raw) => {
    const dt = Math.min(raw, 0.05)
    bits.forEach((b, i) => {
      b.y -= b.v * dt
      b.r += dt * 3
      if (b.y < 0.1) b.y = 6.5
      o.position.set(b.x + Math.sin(b.r) * 0.2, b.y, b.z)
      o.rotation.set(b.r, b.r * 0.7, 0)
      o.updateMatrix()
      ref.current!.setMatrixAt(i, o.matrix)
    })
    ref.current!.instanceMatrix.needsUpdate = true
  })
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, N]} frustumCulled={false}>
      <planeGeometry args={[0.12, 0.08]} />
      <meshBasicMaterial side={THREE.DoubleSide} toneMapped={false} />
    </instancedMesh>
  )
}

/** 頒獎鏡頭：橫向時把頒獎台放左邊（成績表在右邊），直向時放上半部（成績表在下面） */
export function PodiumCam() {
  const { camera, size } = useThree()
  useFrame((s) => {
    const tall = size.width < size.height
    const sway = Math.sin(s.clock.elapsedTime * 0.35) * 0.5
    const d = tall ? 16.5 : 8.8
    const side = tall ? 0 : 2.1
    const from = podiumFront(d, side + sway)
    const to = podiumFront(0, side)
    camera.position.set(from.x, tall ? 4.2 : 2.7, from.z)
    camera.lookAt(to.x, tall ? -1.6 : 1.35, to.z)
  })
  return null
}

/** 看台上的觀眾：沒有參賽的居民，車子經過時會跳起來 */
export function Crowd() {
  const racing = useRace((s) => s.driving && s.mode === 'race')
  const n = { high: 8, mid: 6, low: 3 }[useQuality().tier]
  // 觀眾上島時就定下來（重捏貓會卡），輪到自己參賽的那幾位先離席
  const list = useMemo(() => pickLocals(n), [n])
  const refs = useRef<(THREE.Group | null)[]>([])
  useFrame((s) => {
    const t = s.clock.elapsedTime
    const stand = refs.current[0]?.parent
    if (!stand) return
    const e = stand.matrixWorld.elements
    const near = useRace.getState().driving && Math.hypot(race.kart.x - e[12], race.kart.z - e[14]) < 22
    refs.current.forEach((g, i) => {
      if (g) g.position.y = seat(i)[1] + (near ? Math.abs(Math.sin(t * 7 + i * 1.3)) * 0.22 : 0)
    })
  })
  return (
    <group>
      {list.map((r, i) => (
        <group key={r.id} ref={(g) => void (refs.current[i] = g)} position={seat(i)} visible={!racing || !race.field.some((f) => f.id === r.id)}>
          <CatModel look={r.look} wear={r.wear} motion={SIT} scale={1.15} />
        </group>
      ))}
    </group>
  )
}
const seat = (i: number): [number, number, number] => {
  const row = [1, 2, 0, 3, 1, 2, 0, 3][i % 8]
  return [((i * 5) % 8) * 1.95 - 6.9, 0.65 + row * 0.6, -row * 1.15 - 0.15]
}
