import { useRef } from 'react'
import { snapZoom, useZoom } from '../systems/zoom'

/** 主畫面側邊的鏡頭遠近線條：上近下遠，中間是原始鏡位 */
export function ZoomBar() {
  const t = useZoom((s) => s.main)
  const setZoom = useZoom((s) => s.setZoom)
  const track = useRef<HTMLDivElement>(null)
  const drag = useRef<number | null>(null)

  const moveTo = (y: number) => {
    const r = track.current!.getBoundingClientRect()
    setZoom('main', snapZoom(1 - ((y - r.top) / r.height) * 2))
  }
  const step = (d: number) => setZoom('main', snapZoom(Math.round((t + d) * 4) / 4))

  return (
    <div className="zoom-bar">
      <button onClick={() => step(0.25)} disabled={t >= 1} aria-label="拉近鏡頭">＋</button>
      <div
        className="zoom-hit"
        role="slider"
        aria-label="鏡頭遠近"
        aria-orientation="vertical"
        aria-valuemin={-100}
        aria-valuemax={100}
        aria-valuenow={Math.round(t * 100)}
        onPointerDown={(e) => {
          drag.current = e.pointerId
          e.currentTarget.setPointerCapture(e.pointerId)
          moveTo(e.clientY)
        }}
        onPointerMove={(e) => drag.current === e.pointerId && moveTo(e.clientY)}
        onPointerUp={() => (drag.current = null)}
        onPointerCancel={() => (drag.current = null)}
        onDoubleClick={() => setZoom('main', 0)}
      >
        <div ref={track} className="zoom-track">
          <i className="zoom-mid" />
          <i className="zoom-knob" style={{ top: `${(1 - t) * 50}%` }} />
        </div>
      </div>
      <button onClick={() => step(-0.25)} disabled={t <= -1} aria-label="拉遠鏡頭">－</button>
    </div>
  )
}
