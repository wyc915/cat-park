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
  /** 物件本身佔的範圍（通常就是它的碰撞形狀）：繞著物件四周哪一邊靠近都算，r 是離物件邊緣多遠內 */
  area?: Collider[]
  /** 站在這個距離內時優先選它，不會被旁邊的貨架、菜單搶走（店員用） */
  near?: number
  action: () => void
}

/** 點到碰撞形狀邊緣的距離（在裡面算 0） */
export function edgeDist(c: Collider, x: number, z: number) {
  if (c.kind === 'circle') return Math.max(0, Math.hypot(c.x - x, c.z - z) - c.r)
  const dx = Math.max(0, Math.abs(x - c.x) - c.w / 2)
  const dz = Math.max(0, Math.abs(z - c.z) - c.d / 2)
  return Math.hypot(dx, dz)
}

/** 走到物件邊上時，身體被擋住、離邊緣至少 PLAYER_R：扣掉這段才是「貼著物件再往外多遠」 */
const BODY = 0.32
/** 繞著物件時，貼著邊再往外這麼遠內都能互動 */
export const AREA_REACH = 1.0

/** 玩家離這個互動點多遠（和 r 比）：圓環形的算到那一圈；有 area 的也算到物件邊緣，取比較近的 */
export function reachDist(it: { pos: { x: number; z: number }; r?: number; ring?: number; area?: Collider[] }, x: number, z: number) {
  const d = Math.hypot(it.pos.x - x, it.pos.z - z)
  if (it.ring) return Math.abs(d - it.ring)
  if (!it.area?.length) return d
  let e = Infinity
  for (const c of it.area) e = Math.min(e, edgeDist(c, x, z))
  // 換算成和 r 同一把尺：貼著邊再往外 AREA_REACH 時剛好等於 r
  return Math.min(d, Math.max(0, e - BODY) + Math.max(0, (it.r ?? 0) - AREA_REACH))
}

/** 玩家站在 (x, z) 時選到的互動點：在 near 內的優先，其餘選最近的 */
export function pickNearest(lists: Iterable<Interactable>[], x: number, z: number): Interactable | null {
  let best: Interactable | null = null
  let bestD = Infinity
  for (const list of lists) for (const it of list) {
    const d = reachDist(it, x, z)
    if (d >= it.r) continue
    const rank = it.near && d < it.near ? d - 1000 : d
    if (rank < bestD) {
      best = it
      bestD = rank
    }
  }
  return best
}

const isBig = (c: Collider) => (c.kind === 'circle' ? c.r > 4 : c.w > 7 || c.d > 7)
function perimeter(c: Collider): [number, number][] {
  const out: [number, number][] = []
  if (c.kind === 'circle') for (let k = 0; k < 24; k++) out.push([c.x + Math.cos((k / 24) * Math.PI * 2) * c.r, c.z + Math.sin((k / 24) * Math.PI * 2) * c.r])
  else for (let k = 0; k <= 8; k++) {
    const t = -1 + k / 4
    out.push([c.x + (t * c.w) / 2, c.z - c.d / 2], [c.x + (t * c.w) / 2, c.z + c.d / 2], [c.x - c.w / 2, c.z + (t * c.d) / 2], [c.x + c.w / 2, c.z + (t * c.d) / 2])
  }
  return out
}

/**
 * 幫沒有指定範圍的互動點找出它屬於哪個物件：離互動點最近的那個碰撞形狀（1.4 內），
 * 再連上貼著它的其他形狀（像拍照板是一塊板子加幾根柱子）。這樣繞著物件哪一邊都能互動。
 * 明確給 area（包括空陣列 = 不要）的不動；圓環形的不動。
 */
export function attachAreas<T extends Interactable>(list: T[], colliders: Collider[]): T[] {
  const small = colliders.filter((c) => !isBig(c))
  return list.map((it) => {
    if (it.area || it.ring) return it
    let best: Collider | null = null
    let bd = 1.4
    for (const c of small) {
      const e = edgeDist(c, it.pos.x, it.pos.z)
      if (e < bd) { bd = e; best = c }
    }
    if (!best) return it
    const area = [best]
    for (let i = 0; i < area.length && area.length < 8; i++) {
      const pts = perimeter(area[i])
      for (const c of small) if (!area.includes(c) && pts.some(([x, z]) => edgeDist(c, x, z) < 0.15)) area.push(c)
    }
    return { ...it, area }
  })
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
