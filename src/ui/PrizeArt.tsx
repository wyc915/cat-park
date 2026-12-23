import { prizeById } from '../data/trophies'

/** 獎牌、獎盃用自己的圖；其他東西照舊用表情圖示 */
export function PrizeArt({ id, icon }: { id: string; icon?: string }) {
  if (!prizeById(id)) return <>{icon}</>
  return <img className="prize-art" src={`${import.meta.env.BASE_URL}prize/${id}.webp`} alt="" draggable={false} />
}
