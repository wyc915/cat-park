import { ITEMS } from '../data/items'
import { useGame, type YardSlot } from '../store/game'
import { useUi } from '../store/ui'
import { sfx } from './audio'
import { todayKey } from './time'
import { PLOTS_ORIGIN } from '../data/townMap'

/** 庭院花圃：我的家東側 3×3 格 */
export const PLOTS: [number, number][] = []
for (const dz of [-1.1, 0, 1.1]) for (const dx of [-1.1, 0, 1.1]) PLOTS.push([PLOTS_ORIGIN.x + dx, PLOTS_ORIGIN.z + dz])

/** 種子長出什麼；veg 是蔬菜的長相（沒有就是花） */
export type VegKind = 'cabbage' | 'tomato' | 'corn' | 'potato'
export const CROP_OF: Record<string, { item: string; color: string; veg?: VegKind }> = {
  seedTulip: { item: 'flowerTulip', color: '#f0606a' },
  seedCosmos: { item: 'flowerCosmos', color: '#f29ac4' },
  seedRose: { item: 'flowerRose', color: '#d6344a' },
  seedPansy: { item: 'flowerPansy', color: '#9a7ae0' },
  seedGold: { item: 'flowerGold', color: '#f2c94a' },
  seedCabbage: { item: 'veggie', color: '#a9d97e', veg: 'cabbage' },
  seedTomato: { item: 'tomato', color: '#ec5a4a', veg: 'tomato' },
  seedCorn: { item: 'corn', color: '#ffd23f', veg: 'corn' },
  seedPotato: { item: 'potato', color: '#d9a862', veg: 'potato' },
}
export const isVeg = (seed: string) => !!CROP_OF[seed]?.veg
export const BLOOM = 3
export const stageName = (seed: string, stage: number) => (isVeg(seed) ? ['剛種下', '發芽了', '長出葉子', '可以採收了！'] : ['剛種下', '發芽了', '長出花苞', '開花了！'])[stage]
export const stageOf = (s: Extract<YardSlot, { kind: 'flower' }>) => Math.min(BLOOM, s.water)

/** 適合擺在戶外的家具（一格大小） */
export const outdoorOk = (id: string) => !['rug', 'bed', 'sofa', 'shelf', 'stove', 'workbench', 'aquarium', 'rugPaw', 'rugStripe', 'kotatsu', 'bathtub', 'piano', 'tv', 'fireplace', 'fridge', 'desk', 'dresser', 'tent', 'hammock', 'tunnel'].includes(id)

export function plant(i: number, seed: string) {
  const g = useGame.getState()
  if (!g.removeItem(seed)) return
  g.setYard(i, { kind: 'flower', seed, water: 0, last: '' })
  g.bump('planted')
  sfx('pick')
  useUi.getState().setModal(null)
  useUi.getState().showToast(`種下了${ITEMS[seed].name}，記得每天澆水喔`)
}

export function water(i: number) {
  const g = useGame.getState()
  const s = g.yard[i]
  if (s?.kind !== 'flower' || s.last === todayKey()) return
  g.setYard(i, { ...s, water: s.water + 1, last: todayKey() })
  sfx('splash')
  const st = Math.min(BLOOM, s.water + 1)
  useUi.getState().showToast(st < BLOOM ? `💧 澆好水了（${stageName(s.seed, st)}）` : isVeg(s.seed) ? `${ITEMS[CROP_OF[s.seed].item].icon} 可以採收了！` : '🌸 花開了！')
}

export function pick(i: number) {
  const g = useGame.getState()
  const s = g.yard[i]
  if (s?.kind !== 'flower' || stageOf(s) < BLOOM) return
  if (!g.gatherOnce(`yard-${i}`)) return useUi.getState().showToast(isVeg(s.seed) ? '今天已經採收過這一格了，明天再來' : '今天已經摘過這朵花了，明天再來')
  const item = CROP_OF[s.seed].item
  g.addItem(item)
  sfx('pick')
  useUi.getState().setModal(null)
  useUi.getState().showToast(`${isVeg(s.seed) ? '採收了' : '摘了一朵'} ${ITEMS[item].icon}${ITEMS[item].name}`)
}

/** 下雨天自動幫花和菜澆水 */
export function rainWater() {
  const g = useGame.getState()
  const today = todayKey()
  for (const [k, s] of Object.entries(g.yard)) if (s.kind === 'flower' && s.last !== today) g.setYard(Number(k), { ...s, water: s.water + 1, last: today })
}
