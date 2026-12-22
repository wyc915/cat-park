import type { Clay } from './kit'
import { DRINKS } from './drinks'
import { FOOD } from './food'
import { SNACKS } from './snacks'
import { WEAR } from './wear'

export type View = { yaw?: number; pitch?: number }
export const MODELS: Record<string, (c: Clay) => View | void> = { ...FOOD, ...DRINKS, ...SNACKS, ...WEAR }
