import type { Clay } from './kit'
import { CLOSET } from './closet'
import { DRINKS } from './drinks'
import { FOOD } from './food'
import { HOME } from './furniture'
import { LOUNGE } from './lounge'
import { MARKET } from './market'
import { PASTRY } from './pastry'
import { POLISH } from './polish'
import { POLISH2 } from './polish2'
import { SNACKS } from './snacks'
import { RACE_MODELS } from './race'
import { TOWN } from './town'
import { WEAR } from './wear'

export type View = { yaw?: number; pitch?: number }
export const MODELS: Record<string, (c: Clay) => View | void> = { ...FOOD, ...DRINKS, ...SNACKS, ...PASTRY, ...MARKET, ...WEAR, ...CLOSET, ...HOME, ...LOUNGE, ...POLISH, ...POLISH2, ...Object.fromEntries(Object.entries({ ...TOWN, ...RACE_MODELS }).map(([k, f]) => [`town-${k}`, f])) }
