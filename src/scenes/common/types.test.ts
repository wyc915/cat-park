import { describe, expect, it } from 'vitest'
import { attachAreas, pickNearest, reachDist, type Collider, type Interactable } from './types'

const noop = () => {}

describe('互動範圍：繞著物件四周都能互動', () => {
  // 一台 3×2 的攤位在原點，互動點擺在正前方（+z）
  const booth: Collider = { kind: 'box', x: 0, z: 0, w: 3, d: 2 }
  const stall: Interactable = { id: 'stall', label: '攤位', pos: { x: 0, z: 1.8 }, r: 1.5, action: noop }

  it('沒有連上物件時，從背面靠近不能互動', () => {
    expect(reachDist(stall, 0, -1.35)).toBeGreaterThan(stall.r)
  })

  it('連上物件後，前後左右貼著物件都能互動', () => {
    const [it2] = attachAreas([stall], [booth])
    expect(it2.area).toEqual([booth])
    for (const [x, z] of [[0, -1.35], [0, 1.35], [-1.85, 0], [1.85, 0], [-1.8, -1.3]]) {
      expect(reachDist(it2, x, z)).toBeLessThan(it2.r)
    }
  })

  it('離物件邊緣太遠就不能互動', () => {
    const [it2] = attachAreas([stall], [booth])
    expect(reachDist(it2, 0, -1 - 0.32 - 1.2)).toBeGreaterThan(it2.r)
  })

  it('貼在一起的形狀算同一個物件（像拍照板的幾根柱子）', () => {
    const posts: Collider[] = [0, 1, 2].map((i) => ({ kind: 'circle', x: i * 0.9, z: 0, r: 0.45 }))
    const board: Interactable = { id: 'board', label: '拍照', pos: { x: 0, z: 1.3 }, r: 1.5, action: noop }
    const [b2] = attachAreas([board], posts)
    expect(b2.area?.length).toBe(3)
    expect(reachDist(b2, 2.7, -0.6)).toBeLessThan(b2.r)
  })

  it('附近沒有物件、或明確不要範圍的，保持原樣', () => {
    const far: Interactable = { id: 'far', label: '', pos: { x: 10, z: 10 }, r: 1, action: noop }
    const off: Interactable = { ...stall, id: 'off', area: [] }
    const [a, b] = attachAreas([far, off], [booth])
    expect(a.area).toBeUndefined()
    expect(b.area).toEqual([])
  })

  it('牆壁那種大型形狀不會被當成物件', () => {
    const wall: Collider = { kind: 'box', x: 0, z: 0, w: 12, d: 0.4 }
    const [a] = attachAreas([{ ...stall, pos: { x: 0, z: 0.8 } }], [wall])
    expect(a.area).toBeUndefined()
  })
})

describe('店員優先', () => {
  const staff: Interactable = { id: 'npc', label: '', pos: { x: 0, z: 0 }, r: 3.2, near: 1, action: noop }
  // 菜單掛在店員旁邊的櫃台上，貼著櫃台時距離是 0
  const menu: Interactable = { id: 'menu', label: '', pos: { x: 1, z: 0 }, r: 1, area: [{ kind: 'box', x: 1.5, z: 0, w: 2.4, d: 1 }], action: noop }

  it('站在店員旁邊選店員，走到菜單前選菜單，離開物件但還在店裡仍能找店員', () => {
    expect(pickNearest([[menu], [staff]], 0, 0.6)?.id).toBe('npc')
    expect(pickNearest([[menu], [staff]], 1.6, 0.85)?.id).toBe('menu')
    expect(pickNearest([[menu], [staff]], -1.5, 2)?.id).toBe('npc')
    expect(pickNearest([[menu], [staff]], -3, 3)).toBeNull()
  })
})
