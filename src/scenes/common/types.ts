export type Collider =
  | { kind: 'box'; x: number; z: number; w: number; d: number } // 中心 + 寬深
  | { kind: 'circle'; x: number; z: number; r: number }

export interface Bounds {
  minX: number
  maxX: number
  minZ: number
  maxZ: number
}

export interface Interactable {
  id: string
  label: string
  pos: { x: number; z: number } // 可變物件（NPC 會移動）
  r: number
  /** 圓環形的互動（像許願池）：pos 是圓心，站在離圓心 ring 的那一圈附近都算，r 是離那一圈多遠內 */
  ring?: number
  action: () => void
}

/** 玩家離這個互動點多遠（圓環形的算到那一圈） */
export function reachDist(it: { pos: { x: number; z: number }; ring?: number }, x: number, z: number) {
  const d = Math.hypot(it.pos.x - x, it.pos.z - z)
  return it.ring ? Math.abs(d - it.ring) : d
}

export interface Trigger {
  id: string
  x: number
  z: number
  w: number
  d: number
  onEnter: () => void
}

export const PLAYER_R = 0.32

/** 把圓形角色推出障礙物 */
export function resolveCollisions(p: { x: number; z: number }, colliders: Collider[], bounds: Bounds, R = PLAYER_R) {
  for (const c of colliders) {
    if (c.kind === 'circle') {
      const dx = p.x - c.x
      const dz = p.z - c.z
      const dist = Math.hypot(dx, dz)
      const min = c.r + R
      if (dist < min && dist > 1e-5) {
        p.x = c.x + (dx / dist) * min
        p.z = c.z + (dz / dist) * min
      }
    } else {
      const hw = c.w / 2
      const hd = c.d / 2
      const cx = Math.max(c.x - hw, Math.min(p.x, c.x + hw))
      const cz = Math.max(c.z - hd, Math.min(p.z, c.z + hd))
      const dx = p.x - cx
      const dz = p.z - cz
      const dist = Math.hypot(dx, dz)
      if (dist < R) {
        if (dist > 1e-5) {
          p.x = cx + (dx / dist) * R
          p.z = cz + (dz / dist) * R
        } else {
          // 在盒子內部：往最近的邊推出去
          const pushes = [
            { v: p.x - (c.x - hw), ax: 'x', s: -1 },
            { v: c.x + hw - p.x, ax: 'x', s: 1 },
            { v: p.z - (c.z - hd), ax: 'z', s: -1 },
            { v: c.z + hd - p.z, ax: 'z', s: 1 },
          ].sort((a, b) => a.v - b.v)[0]
          if (pushes.ax === 'x') p.x = pushes.s < 0 ? c.x - hw - R : c.x + hw + R
          else p.z = pushes.s < 0 ? c.z - hd - R : c.z + hd + R
        }
      }
    }
  }
  p.x = Math.max(bounds.minX + R, Math.min(bounds.maxX - R, p.x))
  p.z = Math.max(bounds.minZ + R, Math.min(bounds.maxZ - R, p.z))
}
