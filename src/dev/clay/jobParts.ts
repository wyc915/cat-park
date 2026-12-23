import { LEAF } from './jobProps'
import type { Clay, V3 } from './kit'
export { broccoli, carrot, fishBody, lemon, mound, rice, strawberry, swirl, tomato } from './parts'
/** 一小撮薄荷葉 */
export const mint2 = (c: Clay, p: V3, s: number, i: number) => { for (let k = 0; k < 4; k++) c.leaf(p, i * 1.3 + k * 1.57, k % 2 ? '#8cc86c' : LEAF, s * 0.62, k < 2 ? 0.6 : 0.3) }
