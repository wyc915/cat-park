import type { Clay } from './kit'
import { DRINKS } from './drinks'
import { FOOD } from './food'
import { SNACKS } from './snacks'
import { RACE_MODELS } from './race'
import { TOWN } from './town'
import { WEAR } from './wear'

export type View = { yaw?: number; pitch?: number }
export const MODELS: Record<string, (c: Clay) => View | void> = { ...FOOD, ...DRINKS, ...SNACKS, ...WEAR, ...Object.fromEntries(Object.entries({ ...TOWN, ...RACE_MODELS }).map(([k, f]) => [`town-${k}`, f])) }
