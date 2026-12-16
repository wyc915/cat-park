import { useEffect, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { CatModel, type CatMotion } from '../cat/CatModel'
import { useCreator } from '../store/creator'
import { tm } from './common/Props'

/** 展示台加貓咪（含轉動時的尾巴）的中心高度與半寬、半高 */
const CENTER_Y = 0.36
const HALF_W = 1.4
const HALF_H = 0.86
/** 鏡頭俯角 */
const PITCH = 0.2

/** 選單以外、看得到貓的範圍（像素） */
function freeArea(canvas: HTMLElement, width: number, height: number) {
  const panel = document.querySelector<HTMLElement>('.creator')
  if (!panel) return { x: 0, y: 0, w: width, h: height }
  const c = canvas.getBoundingClientRect()
  const r = panel.getBoundingClientRect()
  const top = parseFloat(getComputedStyle(panel).scrollMarginTop) || 0 // 瀏海高度
  // 選單在下方就用上面的空間，在右側就用左邊的空間
  return r.width > width * 0.7
    ? { x: 0, y: top, w: width, h: Math.max(60, r.top - c.top - top) }
    : { x: 0, y: top, w: Math.max(60, r.left - c.left), h: height - top }
}

/** 光束：靠近燈的一端較亮，往外淡出 */
const beamMat = new THREE.ShaderMaterial({
  transparent: true,
  depthWrite: false,
  side: THREE.DoubleSide,
  vertexShader: 'varying float v; void main(){ v = uv.y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: 'varying float v; void main(){ gl_FragColor = vec4(1.0, 0.985, 0.9, 0.42 * v * v); }',
})
const bulbMat = new THREE.MeshBasicMaterial({ color: '#fff3c4' })

/** 展示台旁的小聚光燈（side：-1 左、1 右），朝貓咪打光 */
function StageLamp({ side }: { side: 1 | -1 }) {
  const light = useRef<THREE.SpotLight>(null)
  const aim = useRef<THREE.Object3D>(null)
  useEffect(() => {
    if (light.current && aim.current) light.current.target = aim.current
  }, [])
  return (
    <>
      <object3D ref={aim} position={[0, 0.45, 0]} />
      {/* 實際的光從前方兩側打過來，才照得到臉 */}
      <spotLight ref={light} position={[side * 2.2, 1.9, 1.8]} angle={0.42} penumbra={0.7} intensity={5} color="#fffaf2" />
      <group position={[side * 1.3, -0.16, -0.3]}>
        <mesh position-y={0.03} material={tm('#f3b8b0')}>
          <cylinderGeometry args={[0.13, 0.15, 0.06, 24]} />
        </mesh>
        <mesh position-y={0.14} material={tm('#fff6ea')}>
          <cylinderGeometry args={[0.025, 0.025, 0.2, 12]} />
        </mesh>
        {/* 燈頭朝內斜上方 */}
        <group position-y={0.28} rotation-z={side * 0.75}>
          <mesh material={tm('#f3b8b0')}>
            <cylinderGeometry args={[0.13, 0.085, 0.2, 24]} />
          </mesh>
          <mesh position-y={-0.1} material={tm('#f3b8b0')}>
            <sphereGeometry args={[0.085, 20, 12]} />
          </mesh>
          <mesh position-y={0.102} rotation-x={-Math.PI / 2} material={bulbMat}>
            <circleGeometry args={[0.11, 24]} />
          </mesh>
          {/* 圓錐的尖端在燈口 */}
          <mesh position-y={0.75} rotation-x={Math.PI} material={beamMat}>
            <cylinderGeometry args={[0.11, 0.42, 1.3, 32, 1, true]} />
          </mesh>
        </group>
      </group>
    </>
  )
}

export function CreatorScene() {
  const look = useCreator((s) => s.look)
  const spin = useRef<THREE.Group>(null)
  const motion = useRef<CatMotion>({ speed: 0 })
  const { camera, size, gl } = useThree()
  const drag = useRef<{ x: number; v: number } | null>(null)
  const vel = useRef(0.4)

  useFrame((_, dt) => {
    // 依可見範圍決定鏡頭距離，讓貓和展示台完整顯示並置中
    const cam = camera as THREE.PerspectiveCamera
    const area = freeArea(gl.domElement, size.width, size.height)
    const focal = size.height / 2 / Math.tan(THREE.MathUtils.degToRad(cam.fov) / 2)
    // 最後多退一點：展示台前緣比中心更靠近鏡頭
    const dist = Math.max((focal * HALF_W) / (area.w / 2), (focal * HALF_H) / (area.h / 2)) + HALF_W * 0.6
    cam.position.set(0, CENTER_Y + Math.sin(PITCH) * dist, Math.cos(PITCH) * dist)
    cam.lookAt(0, CENTER_Y, 0)
    cam.setViewOffset(
      size.width, size.height,
      size.width / 2 - (area.x + area.w / 2), size.height / 2 - (area.y + area.h / 2),
      size.width, size.height,
    )
    if (spin.current) {
      if (!drag.current) vel.current += (0.4 - vel.current) * Math.min(1, dt * 1.5)
      spin.current.rotation.y += vel.current * dt
    }
  })

  // 離開捏貓畫面時還原鏡頭，其他場景共用同一台
  useEffect(() => () => (camera as THREE.PerspectiveCamera).clearViewOffset(), [camera])

  return (
    <>
      <color attach="background" args={['#f6ead7']} />
      <hemisphereLight args={['#fff6e8', '#d8c0a8', 1.45]} />
      <directionalLight position={[2, 5, 4]} intensity={1.3} castShadow shadow-mapSize={[1024, 1024]} />
      <group
        onPointerDown={(e) => {
          drag.current = { x: e.clientX, v: 0 }
          ;(e.target as Element | null)?.setPointerCapture?.(e.pointerId)
        }}
        onPointerMove={(e) => {
          if (!drag.current || !spin.current) return
          const dx = e.clientX - drag.current.x
          drag.current.x = e.clientX
          spin.current.rotation.y += dx * 0.012
          vel.current = dx * 0.6
        }}
        onPointerUp={() => (drag.current = null)}
        onPointerLeave={() => (drag.current = null)}
      >
        {/* 圓形展示台 */}
        <mesh position-y={-0.08} receiveShadow material={tm('#e9cfae')}>
          <cylinderGeometry args={[1.1, 1.15, 0.16, 40]} />
        </mesh>
        <mesh position-y={0.005} rotation-x={-Math.PI / 2} receiveShadow material={tm('#f4dfc2')}>
          <circleGeometry args={[0.95, 40]} />
        </mesh>
        <group ref={spin} rotation-y={0.5}>
          <CatModel look={look} motion={motion} scale={1.3} />
        </group>
        <StageLamp side={-1} />
        <StageLamp side={1} />
        {/* 透明的大圓盤，方便拖曳旋轉 */}
        <mesh position-y={0.7}>
          <cylinderGeometry args={[1.6, 1.6, 2.6, 12]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} />
        </mesh>
      </group>
    </>
  )
}
