// 許願池：丟一枚魚乾幣許願，偶爾池子會「回禮」。平均拿回來的比丟進去的少，不會變成賺錢的方法

/** 丟一次能撈回幾枚魚乾幣（0 = 沒有）：約 15% 回 2～5 枚，1% 撈到一小袋 20 枚 */
export function wishReturn(rnd: () => number = Math.random) {
  const r = rnd()
  if (r < 0.01) return 20
  if (r < 0.16) return 2 + Math.floor(((r - 0.01) / 0.15) * 4)
  return 0
}
