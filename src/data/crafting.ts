import type { FurnitureId } from './furniture'

/** 手作配方：在手作台用採集到的素材做家具或工具 */
export interface Recipe {
  id: string
  result: { kind: 'furniture'; id: FurnitureId } | { kind: 'item'; id: string }
  needs: Record<string, number>
  hint: string // 還沒學會時顯示的取得方式
}

export const RECIPES: Recipe[] = [
  { id: 'logStool', result: { kind: 'furniture', id: 'logStool' }, needs: { branch: 4 }, hint: '一開始就會' },
  { id: 'craftRod', result: { kind: 'item', id: 'rod' }, needs: { branch: 5 }, hint: '一開始就會' },
  { id: 'craftNet', result: { kind: 'item', id: 'net' }, needs: { branch: 4, stone: 1 }, hint: '一開始就會' },
  { id: 'workbench', result: { kind: 'furniture', id: 'workbench' }, needs: { branch: 6, stone: 3 }, hint: '跟木木請教' },
  { id: 'fruitBasket', result: { kind: 'furniture', id: 'fruitBasket' }, needs: { branch: 3, apple: 1, orange: 1, peach: 1 }, hint: '跟木木請教' },
  { id: 'clayPot', result: { kind: 'furniture', id: 'clayPot' }, needs: { clay: 4 }, hint: '跟木木請教' },
  { id: 'sakuraLamp', result: { kind: 'furniture', id: 'sakuraLamp' }, needs: { petal: 6, branch: 2 }, hint: '跟木木請教' },
  { id: 'stoneLantern', result: { kind: 'furniture', id: 'stoneLantern' }, needs: { stone: 6, iron: 1 }, hint: '圖書館的書' },
  { id: 'pineTree', result: { kind: 'furniture', id: 'pineTree' }, needs: { pinecone: 6, branch: 1 }, hint: '圖書館的書' },
  { id: 'ironLamp', result: { kind: 'furniture', id: 'ironLamp' }, needs: { iron: 3, branch: 2 }, hint: '居民的信' },
  { id: 'wreath', result: { kind: 'furniture', id: 'wreath' }, needs: { acorn: 5, branch: 2 }, hint: '居民的信' },
  { id: 'cloverFrame', result: { kind: 'furniture', id: 'cloverFrame' }, needs: { clover: 1, branch: 2 }, hint: '居民的信' },
]
export const RECIPE: Record<string, Recipe> = Object.fromEntries(RECIPES.map((r) => [r.id, r]))

/** 木木依序教的配方 */
export const MUMU_RECIPES = ['workbench', 'fruitBasket', 'clayPot', 'sakuraLamp']
/** 居民來信可能附上的配方 */
export const MAIL_RECIPES = ['ironLamp', 'wreath', 'cloverFrame']
