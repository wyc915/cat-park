import { describe, expect, it } from 'vitest'
import { JOBS } from './jobs'
import { NPCS, activeEntry, isAtWork, workScene, type SceneKey } from './npcs'

/** 十間打工店：店長和店 */
const SHOPS: [string, SceneKey][] = [
  ['coco', 'cafe'], ['daifuku', 'restaurant'], ['yoruko', 'bar'], ['mugi', 'bakery'], ['hakka', 'sweets'],
  ['hana', 'florist'], ['afei', 'store'], ['shan', 'photo'], ['nuan', 'bath'], ['wang', 'observatory'],
]

describe('店員在自己店裡的服務', () => {
  it.each(SHOPS)('%s 在 %s 上班時，對話裡有打工和店家選項', (id, scene) => {
    const npc = NPCS[id]
    expect(workScene(npc)).toBe(scene)
    expect(isAtWork(npc, scene)).toBe(true)
    const kinds = (npc.actions ?? []).map((a) => a.kind)
    expect(kinds).toContain('job')
    expect(kinds).toContain('shop')
  })

  /** 其他店家：店長、店、對話裡一定要有的服務 */
  const TOWN: [string, SceneKey, string[]][] = [
    ['mumu', 'furniture', ['furniture', 'recipe', 'expand', 'homelook']], ['nini', 'boutique', ['shop']], ['mimi', 'supermarket', ['shop']],
    ['feifei', 'post', ['post', 'shop']], ['amo', 'library', ['library']], ['jianjian', 'salon', ['salon']], ['laoye', 'townhall', ['townhall']],
    ['boshi', 'museum', ['museum']], ['baibai', 'clinic', ['shop']], ['alu', 'greenhouse', ['shop']], ['ayu', 'tackle', ['shop']],
  ]
  it.each(TOWN)('%s 在 %s 上班時，保留原本的服務', (id, scene, kinds) => {
    expect(isAtWork(NPCS[id], scene)).toBe(true)
    expect((NPCS[id].actions ?? []).map((a) => a.kind)).toEqual(expect.arrayContaining(kinds))
  })

  it('每一份打工的老闆，都在那份工作的店裡提供打工選項', () => {
    for (const job of Object.values(JOBS)) {
      const npc = NPCS[job.npc]
      expect(npc.actions?.some((a) => a.kind === 'job' && a.job === job.id)).toBe(true)
      if ('scene' in job) expect(isAtWork(npc, job.scene as SceneKey)).toBe(true)
    }
  })

  it('冰淇淋打工交給新的冰淇淋小遊戲', () => {
    expect(JOBS.scooper.kind).toBe('icecream')
    expect(JOBS.scooper.npc).toBe('hakka')
  })

  it('店員營業時間會在自己店裡', () => {
    for (const [id, scene] of SHOPS) {
      const npc = NPCS[id]
      const hours = Array.from({ length: 48 }, (_, i) => i / 2)
      expect(hours.some((h) => activeEntry(npc, h)?.scene === scene)).toBe(true)
    }
  })

  it('去別家店當客人時，不會在那裡賣自己店的東西', () => {
    expect(isAtWork(NPCS.coco, 'bar')).toBe(false)
    expect(isAtWork(NPCS.hakka, 'bar')).toBe(false)
    expect(isAtWork(NPCS.nini, 'bar')).toBe(false)
    expect(isAtWork(NPCS.baibai, 'bath')).toBe(false)
    expect(isAtWork(NPCS.coco, 'world')).toBe(false)
  })
})
