import { LEAF } from './jobProps'
import { shade, type Clay, type V3 } from './kit'
import { mound } from './parts'
export { carrot, fishBody, lemon, mound, softRice, strawberry, swirl, tomato } from './parts'
/** 打工畫面的花椰菜：圓圓的花球，縮小後才不會變成一堆小點 */
export function broccoli(c: Clay, p: V3, s = 1, color = '#6bab4e') {
  c.at({ p, s }, (d) => {
    d.puck(0.09, 0.2, '#a9cf7c', [0, 0, 0], { top: 0.12 })
    mound(d, 9, 0.19, 0.2, 0.14, (q) => d.ball(0.12, color, q, { wob: 0.02 }))
    mound(d, 46, 0.27, 0.22, 0.2, (q, i) => d.ball(0.048, i % 3 ? color : shade(color, 0.12), q))
  })
}
/** 一小撮薄荷葉 */
export const mint2 = (c: Clay, p: V3, s: number, i: number) => { for (let k = 0; k < 4; k++) c.leaf(p, i * 1.3 + k * 1.57, k % 2 ? '#8cc86c' : LEAF, s * 0.62, k < 2 ? 0.6 : 0.3) }
