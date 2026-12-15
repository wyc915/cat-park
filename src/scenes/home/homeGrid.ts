import { create } from 'zustand'
import { FURNITURE, homeSize, type FurnitureId } from '../../data/furniture'
import { useGame, type Placed } from '../../store/game'

/** 目前房子的格數（依擴建等級） */
export const gridSize = () => homeSize(useGame.getState().homeLevel)

export function footprint(type: FurnitureId, rot: number) {
  const f = FURNITURE[type]
  return rot % 2 ? { w: f.d, d: f.w } : { w: f.w, d: f.d }
}

export function centerOf(type: FurnitureId, x: number, z: number, rot: number, S = gridSize()) {
  const fp = footprint(type, rot)
  return { x: x + fp.w / 2 - S / 2, z: z + fp.d / 2 - S / 2 }
}

const layer = (t: FurnitureId) => (t.startsWith('rug') ? 'floor' : 'object')

/** 檢查能不能放：不超出房間、同一層不重疊、不擋住門口 */
export function canPlace(type: FurnitureId, x: number, z: number, rot: number, placed: Placed[], ignoreUid?: string, S = gridSize()) {
  const fp = footprint(type, rot)
  if (x < 0 || z < 0 || x + fp.w > S || z + fp.d > S) return false
  const doorL = S / 2 - 1
  const doorR = S / 2 + 1
  if (layer(type) === 'object' && z + fp.d > S - 1 && x < doorR && x + fp.w > doorL) return false // 門口
  for (const p of placed) {
    if (p.uid === ignoreUid || layer(p.type) !== layer(type)) continue
    const q = footprint(p.type, p.rot)
    if (x < p.x + q.w && x + fp.w > p.x && z < p.z + q.d && z + fp.d > p.z) return false
  }
  return true
}

/** 把世界座標轉成「讓家具中心落在指標上」的左上格 */
export function cellFor(type: FurnitureId, rot: number, wx: number, wz: number, S = gridSize()) {
  const fp = footprint(type, rot)
  return {
    x: Math.round(wx + S / 2 - fp.w / 2),
    z: Math.round(wz + S / 2 - fp.d / 2),
  }
}

/** 擴建時：舊家具整體平移，維持在房間中間 */
export function shiftForExpand(placed: Placed[], oldS: number, newS: number): Placed[] {
  const off = Math.floor((newS - oldS) / 2)
  return placed.map((p) => ({ ...p, x: p.x + off, z: p.z + off }))
}

interface DecorState {
  ghost: { x: number; z: number } | null
  rot: 0 | 1 | 2 | 3
  setGhost: (g: { x: number; z: number } | null) => void
  setRot: (r: 0 | 1 | 2 | 3) => void
}
export const useDecorGhost = create<DecorState>()((set) => ({
  ghost: null,
  rot: 0,
  setGhost: (ghost) => set({ ghost }),
  setRot: (rot) => set({ rot }),
}))
