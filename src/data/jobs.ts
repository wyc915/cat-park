/** 櫃檯打工：拿容器、放材料、收尾，做對了自動送給客人（材料和規則在 data/counterJobs） */
export interface CounterJobDef {
  id: string
  kind: 'counter'
  title: string
  npc: string
  scene: string
  energy: number
  openAt?: number // 跨午夜營業的店：幾點開始可以上班
  closeAt?: number // 幾點以後不能再開始上班；沒給就是整天都可以
  intro: string
  praise: [string, string, string] // 高、中、低表現
}
/** 冰淇淋店：拿甜筒、疊球、加配料，拖給客人（規則在 systems/iceCream） */
export interface IceCreamJobDef {
  id: string
  kind: 'icecream'
  title: string
  npc: string
  scene: string
  energy: number
  closeAt: number
  intro: string
  praise: [string, string, string]
}
export type JobDef = CounterJobDef | IceCreamJobDef

export const JOB_NAME: Record<string, string> = {
  barista: '咖啡師', cashier: '收銀員', chef: '廚師', bartender: '調酒師', baker: '麵包師傅', florist: '花藝師', scooper: '冰淇淋師',
  photographer: '攝影師', bathkeeper: '澡堂小幫手', stargazer: '星圖記錄員',
}

export const JOBS: Record<string, JobDef> = {
  barista: {
    id: 'barista', kind: 'counter', title: '☕ 打工：咖啡師', npc: 'coco', scene: 'cafe', energy: 20, closeAt: 19.5,
    intro: '可可：謝謝你來幫忙！先拿右邊的<b>玻璃杯</b>，看客人的泡泡，把中間的材料<b>由下往上</b>一層一層倒進去，需要的話最後加上左邊的<b>鮮奶油</b>或<b>巧克力碎片</b>。',
    praise: ['太厲害了！你天生就是咖啡師！', '辛苦了！做得很好喔。', '第一次難免手忙腳亂，下次會更好的！'],
  },
  chef: {
    id: 'chef', kind: 'counter', title: '🍳 打工：廚師', npc: 'daifuku', scene: 'restaurant', energy: 25, closeAt: 20.5,
    intro: '大福：……先拿右邊的<b>盤子</b>，照泡泡裡的樣子把菜放上去，<b>先放哪一樣都可以</b>。有小旗子或番茄醬的，最後再加。',
    praise: ['……不錯。比我還快。', '辛苦了。員工餐在冰箱。', '……慢慢來。我也是這樣過來的。'],
  },
  bartender: {
    id: 'bartender', kind: 'counter', title: '🍸 打工：調酒師', npc: 'yoruko', scene: 'bar', energy: 20, openAt: 19, closeAt: 2.5,
    intro: '夜子：……先拿右邊的<b>高腳杯</b>，照泡泡裡的顏色<b>由下往上</b>一層一層倒。最後看客人要不要<b>星星糖</b>或<b>檸檬片</b>。',
    praise: ['……你的手很穩。下次還來吧。', '還不錯。這是你的份。', '……第一次就這樣，夠了。'],
  },
  baker: {
    id: 'baker', kind: 'counter', title: '🥐 打工：麵包師傅', npc: 'mugi', scene: 'bakery', energy: 20, closeAt: 14.5,
    intro: '麥麥：早安早安！先拿右邊剛出爐的<b>圓麵包</b>，照泡泡裡的樣子<b>由下往上</b>疊上餡料，最後放上左邊的<b>草莓</b>或<b>貓掌餅乾</b>就完成囉！',
    praise: ['哇——每一個都好漂亮！你超有天分！', '辛苦啦！這個剛出爐的給你帶回家～', '疊歪一點點也沒關係啦，明天再一起努力！'],
  },
  florist: {
    id: 'florist', kind: 'counter', title: '💐 打工：花藝師', npc: 'hana', scene: 'florist', energy: 15, closeAt: 17.5,
    intro: '小葵：謝謝你來幫忙。先選右邊的<b>包裝紙</b>，<b>顏色</b>要和泡泡裡一樣，再放上客人想要的花，<b>先放哪一朵都可以</b>。最後綁上緞帶或插一張小卡。',
    praise: ['每一束都好漂亮……你很適合做花呢。', '辛苦了，這朵送你，插在家裡吧。', '沒關係，我第一次包花也是歪歪的。'],
  },
  cashier: {
    id: 'cashier', kind: 'counter', title: '🧾 打工：收銀員', npc: 'afei', scene: 'store', energy: 15,
    intro: '阿肥：……先拿右邊的<b>紙袋</b>，把客人要的東西裝進去，<b>先裝哪一樣都可以</b>。都裝好了，再按左邊的<b>收銀機</b>結帳……我先睡了。',
    praise: ['……全部都對。店交給你了，我繼續睡。', '……還不錯。辛苦了。', '……沒關係，我也常常裝錯。'],
  },
  photographer: {
    id: 'photographer', kind: 'counter', title: '📷 打工：攝影師', npc: 'shan', scene: 'photo', energy: 15, closeAt: 18.5,
    intro: '閃閃：先選右邊的<b>背景布</b>，再照泡泡裡的樣子幫客人戴上道具，<b>先戴哪一個都可以</b>。都準備好了，就按左邊的<b>相機</b>拍照！',
    praise: ['每一張都想掛在牆上！你有攝影師的眼睛！', '拍得不錯嘛！抓到好幾個好瞬間～', '沒關係，我第一卷底片也全糊掉了！'],
  },
  bathkeeper: {
    id: 'bathkeeper', kind: 'counter', title: '♨️ 打工：澡堂小幫手', npc: 'nuan', scene: 'bath', energy: 15, openAt: 14, closeAt: 1.5,
    intro: '阿暖：先拿右邊的<b>木桶</b>，照泡泡裡的樣子放進泡澡的材料，<b>先放哪一樣都可以</b>。最後看客人要<b>小鴨</b>還是<b>毛巾</b>。',
    praise: ['大家都泡得軟綿綿的，你是泡澡的魔法師呢～', '香香的、暖暖的，謝謝你幫忙！', '慢慢來，泡澡本來就不用急的。'],
  },
  stargazer: {
    id: 'stargazer', kind: 'counter', title: '🔭 打工：星圖記錄員', npc: 'wang', scene: 'observatory', energy: 15, openAt: 18, closeAt: 2.5,
    intro: '小望：呼啊……先拿右邊的<b>星盤</b>，照泡泡裡的樣子，<b>由左到右</b>把星星一顆一顆放上去，它們會自己連成線。最後撒上<b>星塵</b>或貼一張<b>貓咪貼紙</b>。',
    praise: ['……哇。你比我還清醒。星圖都畫好了。', '……畫得很好。我可以再睡一下了。', '……沒關係，星星明天還會出來。'],
  },
  scooper: {
    id: 'scooper', kind: 'icecream', title: '🍦 打工：冰淇淋師', npc: 'hakka', scene: 'sweets', energy: 15, closeAt: 20.5,
    intro: '薄荷：今天麻煩你顧店！先點右邊的<b>甜筒盒</b>拿一支甜筒，照客人泡泡裡的樣子<b>從下往上</b>點冰淇淋疊球，需要配料就最後加。做對了，甜筒會<b>自動送給排第一的客人</b>。不用趕時間，做錯了就<b>點一下手上的甜筒</b>，會拿掉最上面那一個。',
    praise: ['今天的客人都吃得好開心，你是天生的冰淇淋師！', '辛苦了！甜筒疊得很漂亮喔。', '慢慢來沒關係，下次會更順手的！'],
  },
}

/** 是否還能開始上班（跨午夜的店：開門到 closeAt 之間都可以） */
export function canStartJob(job: JobDef, hour: number) {
  if (job.closeAt === undefined) return true
  if (job.kind === 'counter' && job.openAt !== undefined) return hour >= job.openAt || hour < job.closeAt
  return hour < job.closeAt
}
