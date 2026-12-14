import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { useEmotes } from '../../systems/playerAction'

const texCache = new Map<string, THREE.CanvasTexture>()
function bubbleTexture(icon: string) {
  let t = texCache.get(icon)
  if (t) return t
  const c = document.createElement('canvas')
  c.width = c.height = 128
  const g = c.getContext('2d')!
  g.fillStyle = 'rgba(255,253,248,0.96)'
  g.strokeStyle = '#d9c7b0'
  g.lineWidth = 5
  g.beginPath()
  g.arc(64, 58, 48, 0, Math.PI * 2)
  g.fill()
  g.stroke()
  g.beginPath()
  g.moveTo(52, 100)
  g.lineTo(64, 122)
  g.lineTo(74, 100)
  g.fill()
  g.font = '56px "Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif'
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.fillStyle = '#e0607a'
  g.fillText(icon, 64, 62)
  t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  texCache.set(icon, t)
  return t
}

/** 頭上的表情泡泡（♪、！、♥…），由 emote(id, icon) 觸發 */
export function Emote({ id, y = 1.7 }: { id: string; y?: number }) {
  const e = useEmotes((s) => s.map[id])
  const sp = useRef<THREE.Sprite>(null)
  const born = useRef(0)
  const tex = useMemo(() => (e ? bubbleTexture(e.icon) : null), [e])
  useEffect(() => void (born.current = 0), [e?.key])
  useFrame((s) => {
    if (!sp.current || !e) return
    if (born.current === 0) born.current = s.clock.elapsedTime
    const t = s.clock.elapsedTime - born.current
    const pop = t < 0.25 ? 1 + Math.sin((t / 0.25) * Math.PI) * 0.35 : 1
    const k = Math.min(1, t / 0.12) * pop * 0.55
    sp.current.scale.set(k, k, 1)
    sp.current.position.y = y + Math.sin(t * 3) * 0.04
  })
  if (!e || !tex) return null
  return (
    <sprite key={e.key} ref={sp} position-y={y} scale={[0.01, 0.01, 1]}>
      <spriteMaterial map={tex} transparent depthWrite={false} toneMapped={false} />
    </sprite>
  )
}
