export type BreedId = 'mix' | 'fold' | 'munchkin' | 'longhair'
export type PatternId = 'solid' | 'tabby' | 'calico' | 'tuxedo' | 'pointed' | 'tortie'

export interface CatLook {
  breed: BreedId
  pattern: PatternId
  color1: string // 主色
  color2: string // 副色（花紋 / 重點色 / 斑塊）
  eye: string // 舊存檔欄位；麻糬造型一律是深色豆豆眼
  tuft?: boolean // 額頭一小撮白毛（茶茶）
  /** 眼睛顏色（從正面看過去的左眼、右眼）；沒設定 = 深色豆豆眼。兩眼不同色就是異色瞳 */
  eyeL?: string
  eyeR?: string
}

/** 深色豆豆眼（預設） */
export const BEAN_EYE = '#3a2420'
export const EYE_COLORS: { name: string; hex: string }[] = [
  { name: '豆豆眼', hex: BEAN_EYE },
  { name: '琥珀', hex: '#e0a030' },
  { name: '金黃', hex: '#f2cf3c' },
  { name: '銅橘', hex: '#d8783a' },
  { name: '翠綠', hex: '#6cc06a' },
  { name: '青綠', hex: '#5fc2b0' },
  { name: '天藍', hex: '#6fb4ef' },
  { name: '深藍', hex: '#3f6fd0' },
  { name: '紫', hex: '#a07ad8' },
  { name: '榛褐', hex: '#a7793f' },
]
/** 這隻貓兩隻眼睛的顏色 */
export const eyesOf = (look: CatLook): [string, string] => [look.eyeL ?? BEAN_EYE, look.eyeR ?? look.eyeL ?? BEAN_EYE]

export interface BreedDef {
  id: BreedId
  name: string
  desc: string
  legLen: number // 腿長倍率
  ear: 'normal' | 'fold' | 'tuft'
  tailRadius: number
  bodyScale: number
  headScale: number
}

export const BREEDS: BreedDef[] = [
  { id: 'mix', name: '米克斯', desc: '親切的街貓，什麼花色都有', legLen: 1, ear: 'normal', tailRadius: 0.045, bodyScale: 1, headScale: 1 },
  { id: 'fold', name: '蘇格蘭摺耳', desc: '圓臉、耳朵往前摺', legLen: 0.95, ear: 'fold', tailRadius: 0.05, bodyScale: 1.02, headScale: 1.08 },
  { id: 'munchkin', name: '曼赤肯', desc: '短短腿，走路一顛一顛', legLen: 0.5, ear: 'normal', tailRadius: 0.045, bodyScale: 0.97, headScale: 1 },
  { id: 'longhair', name: '長毛貓', desc: '蓬鬆大尾巴、耳朵有簇毛', legLen: 1, ear: 'tuft', tailRadius: 0.085, bodyScale: 1.1, headScale: 1.04 },
]

export interface PatternDef {
  id: PatternId
  name: string
  usesColor2: boolean
  color1Label: string
  color2Label?: string
  defaults: [string, string]
}

export const PATTERNS: PatternDef[] = [
  { id: 'solid', name: '純色', usesColor2: false, color1Label: '毛色', defaults: ['#2e2a2b', '#2e2a2b'] },
  { id: 'tabby', name: '虎斑', usesColor2: true, color1Label: '底色', color2Label: '條紋', defaults: ['#e8a05a', '#a8582a'] },
  { id: 'calico', name: '三花', usesColor2: true, color1Label: '斑塊 1', color2Label: '斑塊 2', defaults: ['#e8a05a', '#2e2a2b'] },
  { id: 'tuxedo', name: '賓士', usesColor2: false, color1Label: '毛色', defaults: ['#2e2a2b', '#f5f1ea'] },
  { id: 'pointed', name: '重點色', usesColor2: true, color1Label: '身體', color2Label: '重點色', defaults: ['#f3e6cc', '#5b3a2e'] },
  { id: 'tortie', name: '玳瑁', usesColor2: true, color1Label: '底色', color2Label: '斑紋', defaults: ['#4a3f3c', '#c9773c'] },
]

export const FUR_COLORS: { name: string; hex: string }[] = [
  { name: '白', hex: '#f5f1ea' },
  { name: '奶油', hex: '#f3dcb0' },
  { name: '橘', hex: '#e8a05a' },
  { name: '深橘', hex: '#a8582a' },
  { name: '灰', hex: '#9aa0a8' },
  { name: '藍灰', hex: '#6f7b8c' },
  { name: '茶棕', hex: '#b47a4e' },
  { name: '棕', hex: '#8a5634' },
  { name: '巧克力', hex: '#5b3a2e' },
  { name: '黑', hex: '#2e2a2b' },
]

export const WHITE_FUR = '#f7f3ec'
/** 麻糬貓的奶油色肚子、嘴邊、白色斑塊 */
export const CREAM_FUR = '#f4e8d4'

const NAMES = ['麻糬', '黑糖', '阿肥', '湯圓', '芝麻', '豆花', '布丁', '奶茶', '小卷', '芋圓', '肉圓', '花生', '咪咪', '可樂', '饅頭', '米香', '鹹酥', '橘子', '雪球', '年糕']
export function randomName() {
  return NAMES[Math.floor(Math.random() * NAMES.length)]
}

/** 預設貓：茶茶，額頭有一小撮白毛的棕虎斑 */
export const DEFAULT_NAME = '茶茶'
export function defaultLook(): CatLook {
  return { breed: 'mix', pattern: 'tabby', color1: '#b47a4e', color2: '#8a5634', eye: '#3a2723', tuft: true }
}
