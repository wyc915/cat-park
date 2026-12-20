// 戶外的雨雪：跟著玩家移動
import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { useUi } from '../../store/ui'
import { ambient } from '../../systems/audio'
import { useQuality } from '../../systems/quality'
import { playerPos } from './Player'

/** 依天氣顯示下雪或下雨 */
export function WeatherFx() {
  const w = useUi((s) => s.weather)
  useEffect(() => {
    ambient.weather = w
  }, [w])
  return w === 'snow' ? <Snow /> : w === 'rain' ? <Rain /> : null
}

function Rain() {
  const N = Math.round(useQuality().snow * 0.7)
  const ref = useRef<THREE.LineSegments>(null)
  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry()
    const p = new Float32Array(N * 6)
    for (let i = 0; i < N; i++) {
      const x = (Math.random() - 0.5) * 40
      const y = Math.random() * 14
      const z = (Math.random() - 0.5) * 40
      p.set([x, y, z, x - 0.04, y + 0.45, z - 0.03], i * 6)
    }
    g.setAttribute('position', new THREE.BufferAttribute(p, 3))
    return g
  }, [N])
  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, 0.05)
    const arr = (geo.attributes.position as THREE.BufferAttribute).array as Float32Array
    for (let i = 0; i < N; i++) {
      const o = i * 6
      let y = arr[o + 1] - dt * 15
      if (y < 0) y += 14
      arr[o + 1] = y
      arr[o + 4] = y + 0.45
    }
    geo.attributes.position.needsUpdate = true
    if (ref.current) ref.current.position.set(playerPos.x, 0, playerPos.z)
  })
  return (
    <lineSegments ref={ref} geometry={geo} frustumCulled={false}>
      <lineBasicMaterial color="#d6e4ee" transparent opacity={0.55} depthWrite={false} />
    </lineSegments>
  )
}

function Snow() {
  const N = useQuality().snow
  const ref = useRef<THREE.Points>(null)
  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry()
    const p = new Float32Array(N * 3)
    for (let i = 0; i < N; i++) {
      p[i * 3] = (Math.random() - 0.5) * 44
      p[i * 3 + 1] = Math.random() * 14
      p[i * 3 + 2] = (Math.random() - 0.5) * 44
    }
    g.setAttribute('position', new THREE.BufferAttribute(p, 3))
    return g
  }, [N])
  useFrame((s, dt) => {
    const a = geo.attributes.position as THREE.BufferAttribute
    const arr = a.array as Float32Array
    const t = s.clock.elapsedTime
    for (let i = 0; i < N; i++) {
      arr[i * 3 + 1] -= dt * (0.8 + (i % 7) * 0.08)
      arr[i * 3] += Math.sin(t + i) * dt * 0.15
      if (arr[i * 3 + 1] < 0) arr[i * 3 + 1] += 14
    }
    a.needsUpdate = true
    if (ref.current) ref.current.position.set(playerPos.x, 0, playerPos.z)
  })
  return (
    <points ref={ref} geometry={geo}>
      <pointsMaterial color="#ffffff" size={0.09} transparent opacity={0.85} depthWrite={false} />
    </points>
  )
}
