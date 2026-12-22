// 車型清單（報名時選）。居民大賽全場都開同一款；數值在 systems/kart.ts 的 CARS
export type CarId = 'kart' | 'formula'
export const CAR_LIST: { id: CarId; name: string; note: string }[] = [
  { id: 'kart', name: '普通', note: '麻糬卡丁車，圓滾滾、好上手' },
  { id: 'formula', name: '方程式', note: '極速是普通的 2 倍，急彎前要先煞車' },
]
export const carOf = (id: string | undefined): CarId => (id === 'formula' ? 'formula' : 'kart')
