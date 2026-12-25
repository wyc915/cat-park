// 五種住宅外觀（只換房子外面的樣子，室內大小看空間擴建）。由便宜到貴
export type HomeLookId = 'shack' | 'cottage' | 'garden' | 'castle' | 'tower'

export interface HomeLookDef {
  id: HomeLookId
  name: string
  cost: number // 0 = 一開始就住這間
  icon: string
  note: string
  desc: string
}

export const HOME_LOOKS: HomeLookDef[] = [
  { id: 'shack', name: '漏風小木屋', cost: 0, icon: '🛖', note: '最初的家', desc: '屋頂東補西補，下雨天要拿水桶接水。破歸破，門上還是留了貓洞。' },
  { id: 'cottage', name: '溫馨小屋', cost: 1000, icon: '🏠', note: '淺藍屋頂', desc: '淺藍色的屋頂配上小煙囪，窗台下種滿了花。' },
  { id: 'garden', name: '玫瑰花園洋樓', cost: 5000, icon: '🏡', note: '兩層樓', desc: '有門廊吊椅和大陽台，玫瑰一路爬上了牆。' },
  { id: 'castle', name: '貓耳城堡', cost: 10000, icon: '🏰', note: '三座尖塔', desc: '屋頂長著一對貓耳朵，門口鋪著紅毯。到了晚上，城堡的眼睛會亮起來。' },
  { id: 'tower', name: '雲頂貓咪大樓', cost: 15000, icon: '🏙️', note: '頂樓有泳池', desc: '氣派的大廳、種滿樹的空中花園，頂樓還有游泳池。整座小鎮最高的家。' },
]
export const homeLookOf = (id: HomeLookId) => HOME_LOOKS.find((h) => h.id === id) ?? HOME_LOOKS[0]
