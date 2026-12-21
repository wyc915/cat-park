// 賽車島上走路：整座島都能逛，沙灘可以踩進淺水；再往外就太深了
import { RACE_WADE, raceGroundY, raceShoreDist } from '../data/raceway'

/** 走到 (x, z) 時腳下的高度；海裡太深走不過去時回傳 null */
export function walkHeight(x: number, z: number): number | null {
  if (raceShoreDist(x, z) > RACE_WADE) return null
  return raceGroundY(x, z)
}
