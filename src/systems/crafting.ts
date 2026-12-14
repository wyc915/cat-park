import { FURNITURE } from '../data/furniture'
import { ITEMS } from '../data/items'
import { MUMU_RECIPES, RECIPE, type Recipe } from '../data/crafting'
import { useGame } from '../store/game'
import { useUi } from '../store/ui'
import { sfx } from './audio'
import { emote } from './playerAction'

export const recipeName = (r: Recipe) => (r.result.kind === 'furniture' ? FURNITURE[r.result.id].name : ITEMS[r.result.id].name)
export const recipeIcon = (r: Recipe) => (r.result.kind === 'furniture' ? FURNITURE[r.result.id].icon : ITEMS[r.result.id].icon)

/** 學會配方並提示 */
export function learn(id: string) {
  if (!useGame.getState().learnRecipe(id)) return false
  sfx('sparkle')
  useUi.getState().showToast(`📜 學會了手作配方：${recipeName(RECIPE[id])}`)
  return true
}

/** 木木教手作：一天教一個，好感度越高教得越多 */
export function teachRecipe() {
  const g = useGame.getState()
  const ui = useUi.getState()
  const f = g.friendship.mumu ?? 0
  const next = MUMU_RECIPES.find((id) => !g.recipes.includes(id))
  const say = (text: string) => ui.setModal({ kind: 'dialog', npcId: 'mumu', text })
  if (!next) return say('我會的都教給你囉！之後就靠你自己的巧手了。')
  const idx = MUMU_RECIPES.indexOf(next)
  if (f < idx * 10) return say(`嗯……${recipeName(RECIPE[next])}有點難，等我們再熟一點再教你吧。（好感度不夠）`)
  if (!g.gatherOnce('mumu-recipe')) return say('今天先練習昨天教的吧，明天再來。')
  learn(next)
  emote('mumu', '💡')
  say(`來，這是「${recipeName(RECIPE[next])}」的做法。素材湊齊了，到手作台就能做。${next === 'workbench' ? '對了，你家和圖書館中間有一張公用的手作台喔。' : ''}`)
}

/** 做一個成品：扣素材、給成品 */
export function craft(r: Recipe) {
  const g = useGame.getState()
  for (const [id, n] of Object.entries(r.needs)) if ((g.inventory[id] ?? 0) < n) return false
  for (const [id, n] of Object.entries(r.needs)) g.removeItem(id, n)
  if (r.result.kind === 'furniture') g.addFurniture(r.result.id)
  else g.addItem(r.result.id)
  g.bump('crafted')
  sfx('craft')
  emote('player', '✨')
  return true
}
