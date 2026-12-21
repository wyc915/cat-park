/** 戶外（小鎮）的比例設定：鏡頭拉遠看整個小鎮，貓放大、房子縮小。室內不受影響。 */
export const OUT_CAT = 1.82 // 戶外的貓（玩家與居民）放大倍率
export const OUT_SPEED = 1.5 // 戶外走路速度倍率（小鎮看起來變小，走快一點）
/** 戶外鏡頭位置（相對玩家）：斜角 45 度看小鎮，或從正前方往下看的直角 */
export type CamView = 'diagonal' | 'straight'
export const OUT_CAMS: Record<CamView, [number, number, number]> = {
  diagonal: [14, 19, 16],
  straight: [0, 26, 20.5],
}
export const CAM_LABEL: Record<CamView, string> = { diagonal: '斜角', straight: '直角' }
export const OUT_SHADOW = 80 // 陰影涵蓋範圍
/** 賽車島的貓比小鎮小（配合卡丁車與賽道）；小鎮搬過來的東西（棧橋、長椅、路燈、柵欄、躺椅）都乘上 RACE_K，和貓的比例才會和小鎮一樣 */
export const RACE_CAT = 1.3
export const RACE_K = RACE_CAT / OUT_CAT
