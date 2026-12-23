/** 九家店的櫃檯打工：先拿容器 → 放材料 → 最後一步。畫面圖在 public/jobs，規則在 systems/counterJob */
export interface Pick { id: string; name: string; box?: Box }
export interface Box { x: number; y: number; w: number; h: number }
export interface CounterRules {
  /** 圖檔名稱 */
  art: string
  bases: Pick[]
  /** 六格材料，由左到右、由上到下 */
  items: Pick[]
  finishes: Pick[]
  /** 最後一步一定要做（結帳、按快門），泡泡裡看不出來所以會亮框提醒 */
  must?: boolean
  /** 可以加幾樣收尾；兩樣時要照 finishes 的順序 */
  maxFinish: number
  /** 一層一層、一顆一顆看得出順序的店才要照順序 */
  ordered: boolean
  min: number
  max: number
  /** 同一種可以放好幾個 */
  repeat?: boolean
  /** 同一組只能選一個（帽子只能戴一頂） */
  group?: Record<string, string>
  /** 鋪在底下、不佔位置的材料，照這裡的順序先畫 */
  flat?: string[]
  /** 各個位置由後到前的畫圖順序 */
  depth?: number[]
  /** 收尾的高度跟著層數走 */
  tall?: boolean
  /** 收尾畫在容器前緣的外面 */
  finishOver?: boolean
  /** 放在最上面時多一點裝飾的材料 */
  tops?: string[]
  /** 收尾撒在這些材料上會看不出來，不會這樣點 */
  hidden?: Record<string, string[]>
  /** 位置之間有連線 */
  lines?: boolean
  /** 照相館：貓直接戴上道具 */
  photo?: boolean
  /** 放 n 樣的薪水，pay[n - 1] */
  pay: number[]
  finishPay: number
  first: { base: string; items: string[]; finish: string[] }
  /** 開店時排隊的兩位居民 */
  guests: [string, string]
  /** 容器怎麼稱呼 */
  hold: string
  done: string
}

const RIGHT: Box = { x: 1346, y: 628, w: 264, h: 262 }
const LEFT_A: Box = { x: 102, y: 634, w: 220, h: 112 }
const LEFT_B: Box = { x: 86, y: 752, w: 230, h: 132 }
const quad = (i: number): Box => ({ x: [1350, 1482][i % 2], y: i < 2 ? 612 : 712, w: 126, h: i < 2 ? 96 : 134 })
const p = (id: string, name: string, box?: Box): Pick => ({ id, name, box })

export const COUNTER: Record<string, CounterRules> = {
  barista: {
    art: 'cafe', bases: [p('glass', '玻璃杯', RIGHT)],
    items: [p('espresso', '濃縮咖啡'), p('milk', '牛奶'), p('matcha', '抹茶'), p('cocoa', '可可'), p('caramel', '焦糖'), p('ice', '冰塊')],
    finishes: [p('cream', '鮮奶油', LEFT_A), p('choco', '巧克力碎片', LEFT_B)], maxFinish: 2,
    ordered: true, min: 2, max: 3, tall: true, tops: ['ice'], hidden: { choco: ['espresso', 'cocoa'] }, pay: [20, 28, 36], finishPay: 4,
    first: { base: 'glass', items: ['caramel', 'milk', 'espresso'], finish: ['cream', 'choco'] }, guests: ['xiaoxue', 'panghu'], hold: '玻璃杯', done: '咖啡',
  },
  chef: {
    art: 'restaurant', bases: [p('plate', '盤子', { ...RIGHT, y: 590, h: 300 })],
    items: [p('rice', '白飯'), p('curry', '咖哩'), p('patty', '漢堡排'), p('fish', '烤魚'), p('egg', '玉子燒'), p('veg', '蔬菜')],
    finishes: [p('flag', '貓掌小旗子', LEFT_A), p('ketchup', '番茄醬', LEFT_B)], maxFinish: 1,
    ordered: false, min: 2, max: 4, flat: ['curry'], depth: [2, 0, 1, 3], pay: [24, 32, 40, 48], finishPay: 4,
    first: { base: 'plate', items: ['rice', 'curry', 'patty', 'veg'], finish: ['flag'] }, guests: ['doudou', 'feifei'], hold: '盤子', done: '餐點',
  },
  bartender: {
    art: 'bar', bases: [p('coupe', '高腳杯', { ...RIGHT, y: 612, h: 278 })],
    items: [p('berry', '莓果'), p('catnip', '貓薄荷'), p('soda', '氣泡水'), p('milk', '牛奶'), p('honey', '蜂蜜'), p('star', '星空花')],
    finishes: [p('candy', '星星糖', LEFT_A), p('lemon', '檸檬片', LEFT_B)], maxFinish: 1,
    ordered: true, min: 2, max: 3, tall: true, finishOver: true, tops: ['star'], pay: [24, 34, 44], finishPay: 4,
    first: { base: 'coupe', items: ['berry', 'milk', 'star'], finish: ['candy'] }, guests: ['hakka', 'ayu'], hold: '高腳杯', done: '調酒',
  },
  baker: {
    art: 'bakery', bases: [p('bun', '圓麵包', RIGHT)],
    items: [p('cream', '鮮奶油'), p('custard', '卡士達'), p('straw', '草莓醬'), p('choco', '巧克力醬'), p('matcha', '抹茶醬'), p('blue', '藍莓醬')],
    finishes: [p('berry', '草莓', LEFT_A), p('cookie', '貓掌餅乾', LEFT_B)], maxFinish: 1,
    ordered: true, min: 1, max: 3, tall: true, tops: ['cream', 'custard', 'matcha'], pay: [22, 30, 40], finishPay: 4,
    first: { base: 'bun', items: ['custard', 'straw', 'cream'], finish: ['berry'] }, guests: ['mimi', 'afei'], hold: '圓麵包', done: '麵包',
  },
  florist: {
    art: 'florist', bases: [p('pink', '粉紅包裝紙', quad(0)), p('green', '綠色包裝紙', quad(1)), p('kraft', '牛皮包裝紙', quad(2)), p('blue', '藍色包裝紙', quad(3))],
    items: [p('rose', '玫瑰'), p('tulip', '鬱金香'), p('sun', '向日葵'), p('daisy', '雛菊'), p('lav', '薰衣草'), p('leaf', '綠葉')],
    finishes: [p('ribbon', '緞帶', LEFT_A), p('card', '愛心小卡', LEFT_B)], maxFinish: 1,
    ordered: false, min: 2, max: 4, repeat: true, depth: [3, 0, 1, 2], pay: [20, 27, 34, 41], finishPay: 4,
    first: { base: 'pink', items: ['rose', 'sun', 'daisy', 'rose'], finish: ['ribbon'] }, guests: ['nini', 'baibai'], hold: '包裝紙', done: '花束',
  },
  cashier: {
    art: 'store', bases: [p('bag', '紙袋', RIGHT)],
    items: [p('onigiri', '飯糰'), p('sandwich', '三明治'), p('milk', '牛奶'), p('noodle', '泡麵'), p('chips', '洋芋片'), p('juice', '果汁')],
    finishes: [p('pay', '收銀機', { x: 82, y: 596, w: 248, h: 264 })], maxFinish: 1, must: true,
    ordered: false, min: 1, max: 3, depth: [2, 0, 1], pay: [22, 31, 40], finishPay: 0,
    first: { base: 'bag', items: ['onigiri', 'milk', 'chips'], finish: ['pay'] }, guests: ['jianjian', 'doudou'], hold: '紙袋', done: '紙袋',
  },
  photographer: {
    art: 'photo', bases: [p('star', '星空背景', quad(0)), p('flower', '粉紅花背景', quad(1)), p('cloud', '天空背景', quad(2)), p('grass', '草地背景', quad(3))],
    items: [p('hatCrown', '皇冠'), p('hatBow', '蝴蝶結'), p('hatStraw', '草帽'), p('hatParty', '派對帽'), p('faceHeart', '愛心眼鏡'), p('neckBowtie', '領結')],
    finishes: [p('snap', '相機快門', { x: 116, y: 620, w: 194, h: 236 })], maxFinish: 1, must: true, photo: true,
    ordered: false, min: 1, max: 3, group: { hatCrown: 'hat', hatBow: 'hat', hatStraw: 'hat', hatParty: 'hat' }, pay: [22, 31, 40], finishPay: 0,
    first: { base: 'star', items: ['hatCrown', 'neckBowtie'], finish: ['snap'] }, guests: ['panghu', 'mimi'], hold: '背景布', done: '照片',
  },
  bathkeeper: {
    art: 'bath', bases: [p('tub', '木桶', { x: 1334, y: 636, w: 300, h: 254 })],
    items: [p('yuzu', '柚子'), p('lav', '薰衣草'), p('petal', '玫瑰花瓣'), p('milk', '牛奶'), p('herb', '香草葉'), p('salt', '浴鹽')],
    finishes: [p('duck', '小鴨', LEFT_A), p('towel', '毛巾', LEFT_B)], maxFinish: 1,
    ordered: false, min: 1, max: 3, flat: ['milk', 'salt', 'herb', 'petal', 'lav', 'yuzu'], pay: [22, 30, 38], finishPay: 4,
    first: { base: 'tub', items: ['yuzu', 'petal'], finish: ['duck'] }, guests: ['daifuku', 'hana'], hold: '木桶', done: '泡澡桶',
  },
  stargazer: {
    art: 'observatory', bases: [p('plate', '星盤', { ...RIGHT, y: 590, h: 300 })],
    items: [p('gold', '黃星星'), p('pink', '粉星星'), p('blue', '藍星星'), p('planet', '行星'), p('moon', '月亮'), p('comet', '彗星')],
    finishes: [p('dust', '星塵', LEFT_A), p('cat', '貓咪貼紙', LEFT_B)], maxFinish: 1,
    ordered: true, min: 3, max: 4, repeat: true, lines: true, pay: [16, 22, 28, 36], finishPay: 4,
    first: { base: 'plate', items: ['gold', 'planet', 'pink', 'gold'], finish: ['dust'] }, guests: ['boshi', 'xiaoxue'], hold: '星盤', done: '星圖',
  },
}
