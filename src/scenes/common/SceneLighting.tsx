import { useEffect, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { lightingAt, type Lighting } from '../../systems/time'
import { useUi } from '../../store/ui'
import { useQuality } from '../../systems/quality'
import { useGame } from '../../store/game'
import { OUT_CAMS } from './outdoor'

const hsl = { h: 0, s: 0, l: 0 }

function radialTexture() {
  const c = document.createElement('canvas')
  c.width = c.height = 128
  const g = c.getContext('2d')!
  const grd = g.createRadialGradient(64, 64, 0, 64, 64, 64)
  grd.addColorStop(0, 'rgba(255,255,255,1)')
  grd.addColorStop(0.5, 'rgba(255,255,255,0.45)')
  grd.addColorStop(1, 'rgba(255,255,255,0)')
  g.fillStyle = grd
  g.fillRect(0, 0, 128, 128)
  return new THREE.CanvasTexture(c)
}

const WARM = new THREE.Color('#fdebe0') // 地面反射上來的暖光

/** 會隨時間發光的共用材質（窗戶、路燈） */
export const glowMats = {
  window: new THREE.MeshStandardMaterial({ color: '#81a6c6', emissive: '#ffd27a', emissiveIntensity: 0, roughness: 0.4 }),
  bulb: new THREE.MeshStandardMaterial({ color: '#fff4c4', emissive: '#ffcf6b', emissiveIntensity: 0.55 }),
  /** 玻璃櫃、魚缸等（室內多處共用） */
  fountain: new THREE.MeshStandardMaterial({ color: '#8fd3f0', emissive: '#6fc6ff', emissiveIntensity: 0, transparent: true, opacity: 0.85 }),
  /** 招財貓噴水池的水 */
  pond: new THREE.MeshStandardMaterial({ color: '#32dfe6', emissive: '#6fc6ff', emissiveIntensity: 0, transparent: true, opacity: 0.95 }),
  /** 路燈照在地上的光暈 */
  pool: new THREE.MeshBasicMaterial({ color: '#ffc76a', map: radialTexture(), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }),
  /** 室內往外看的窗：直接顯示天空色 */
  sky: new THREE.MeshBasicMaterial({ color: '#a9d8f2', toneMapped: false }),
}

interface Props {
  indoor?: boolean
  /** 室內的背景色（模型屋外面的顏色） */
  indoorBg?: string
  shadowSize?: number
  far?: boolean // 戶外遠景鏡頭：霧與陰影跟著拉遠
  /** 陰影範圍的中心（開車時鏡頭角度不同，要自己指定）；回傳 null 就照平常算 */
  focus?: () => [number, number] | null
}

export function SceneLighting({ indoor, indoorBg, shadowSize = 22, far = false, focus }: Props) {
  const sun = useRef<THREE.DirectionalLight>(null)
  const amb = useRef<THREE.HemisphereLight>(null)
  const { scene, camera } = useThree()
  const L = useRef<Lighting | null>(null)
  const fog = useRef(new THREE.Fog('#ffffff', 22, 48))
  const bg = useRef(new THREE.Color())
  const q = useQuality()
  const gl = useThree((s) => s.gl)

  // 戶外用 Neutral 色調（顏色明亮飽和，接近設定稿）；室內的配色是照 ACES 調的，維持原樣
  useEffect(() => {
    gl.toneMapping = indoor ? THREE.ACESFilmicToneMapping : THREE.NeutralToneMapping
  }, [gl, indoor])

  // 畫質改變：開關陰影、調整陰影貼圖大小
  useEffect(() => {
    gl.shadowMap.enabled = q.shadows
    const l = sun.current
    if (!l) return
    l.castShadow = q.shadows
    if (l.shadow.mapSize.x !== q.shadowMap) {
      l.shadow.mapSize.set(q.shadowMap, q.shadowMap)
      l.shadow.map?.dispose()
      l.shadow.map = null
    }
  }, [q.shadows, q.shadowMap, gl])

  const wk = useRef(0) // 天氣陰暗程度 0~1（平滑過渡）
  const grey = useRef(new THREE.Color())
  useFrame((_, dt) => {
    const ui = useUi.getState()
    const h = ui.hour
    L.current = lightingAt(h, L.current ?? undefined)
    const l = L.current
    const target = { sunny: 0, cloudy: 0.4, rain: 0.75, snow: 0.5 }[ui.weather]
    wk.current += (target - wk.current) * Math.min(1, dt * 0.8)
    const k = wk.current
    if (k > 0.001) {
      // 陰天：天空、霧變灰，陽光變弱
      grey.current.copy(l.sky).getHSL(hsl)
      grey.current.setHSL(hsl.h, hsl.s * 0.2, hsl.l * (ui.weather === 'snow' ? 1.02 : 0.82))
      l.sky.lerp(grey.current, k)
      l.fog.lerp(grey.current, k)
      l.sunI *= 1 - 0.7 * k
      l.ambI *= 1 + 0.12 * k
    }
    glowMats.window.emissiveIntensity = l.lamps * 1.1
    glowMats.bulb.emissiveIntensity = 0.55 + l.lamps * 1.6
    glowMats.fountain.emissiveIntensity = glowMats.pond.emissiveIntensity = l.lamps * 0.8
    glowMats.sky.color.copy(l.sky)
    glowMats.pool.opacity = l.lamps * 0.55

    if (indoor) {
      scene.background = bg.current.set(indoorBg ?? '#2b2320')
      scene.fog = null
      if (amb.current) {
        amb.current.color.set('#fff1dc')
        amb.current.groundColor.set('#b89a80')
        amb.current.intensity = 1.5
      }
      if (sun.current) {
        sun.current.color.set('#fff0d8').lerp(l.sun, 0.3)
        sun.current.intensity = 1.6
        sun.current.position.set(camera.position.x + 3, 10, camera.position.z - 2)
        sun.current.target.position.set(camera.position.x, 0, camera.position.z - 9)
        sun.current.target.updateMatrixWorld()
      }
      return
    }
    scene.background = bg.current.copy(l.sky)
    fog.current.color.copy(l.fog)
    scene.fog = fog.current
    const fk = far ? 2.6 : 1
    fog.current.near = (22 - k * 8) * fk
    fog.current.far = (48 - k * 14) * fk
    if (amb.current) {
      amb.current.color.copy(l.amb)
      amb.current.groundColor.copy(l.amb).lerp(WARM, indoor ? 0 : 0.55).multiplyScalar(indoor ? 0.78 : 0.88)
      amb.current.intensity = l.ambI * (indoor ? 1.05 + 0.91 * (1 - l.lamps) : 2.15 + 0.55 * (1 - l.lamps))
    }
    if (sun.current && !indoor) {
      sun.current.color.copy(l.sun)
      sun.current.intensity = l.sunI * (indoor ? 1.1 : 0.85)
      // 陰影跟著攝影機看的地方走
      const off = OUT_CAMS[useGame.getState().settings.camView ?? 'diagonal']
      const at = focus?.()
      const fx = at ? at[0] : camera.position.x - (far ? off[0] : 0)
      const fz = at ? at[1] : camera.position.z - (far ? off[2] : 9)
      sun.current.position.set(fx + l.sunDir[0], l.sunDir[1], fz + l.sunDir[2])
      sun.current.target.position.set(fx, 0, fz)
      sun.current.target.updateMatrixWorld()
    }
  })

  return (
    <>
      <hemisphereLight ref={amb} intensity={1.2} />
      <directionalLight
        ref={sun}
        castShadow={q.shadows}
        intensity={1.5}
        shadow-mapSize={[q.shadowMap, q.shadowMap]}
        shadow-camera-left={-shadowSize / 2}
        shadow-camera-right={shadowSize / 2}
        shadow-camera-top={shadowSize / 2}
        shadow-camera-bottom={-shadowSize / 2}
        shadow-camera-near={0.5}
        shadow-camera-far={far ? 140 : 50}
        shadow-bias={-0.0008}
        shadow-radius={3} shadow-normalBias={0.03}
      />
    </>
  )
}
