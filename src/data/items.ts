export interface ItemDef {
  id: string
  name: string
  icon: string
  price: number
  energy: number // 吃下回復的體力
  desc: string
}

export const ITEMS: Record<string, ItemDef> = {
  onigiri: { id: 'onigiri', name: '鮪魚飯糰', icon: '🍙', price: 45, energy: 30, desc: '便利商店的招牌，吃了很有力氣' },
  milk: { id: 'milk', name: '鮮奶', icon: '🥛', price: 35, energy: 15, desc: '貓用無乳糖鮮奶' },
  biscuit: { id: 'biscuit', name: '貓草餅乾', icon: '🍪', price: 40, energy: 20, desc: '酥酥脆脆，帶點貓草香' },
  can: { id: 'can', name: '罐罐', icon: '🥫', price: 80, energy: 45, desc: '大家都愛的罐罐' },
  pudding: { id: 'pudding', name: '布丁', icon: '🍮', price: 55, energy: 20, desc: '甜甜的，適合當禮物' },
  latte: { id: 'latte', name: '外帶拿鐵', icon: '☕', price: 70, energy: 15, desc: '咖啡廳的拿鐵，暖呼呼' },
}

export const STORE_STOCK = ['onigiri', 'milk', 'biscuit', 'can', 'pudding']
