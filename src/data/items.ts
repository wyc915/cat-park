export type ItemCat = 'food' | 'fish' | 'bug' | 'tool' | 'ingredient' | 'dish' | 'wear' | 'letter' | 'material' | 'seed' | 'flower'
export type WearSlot = 'hat' | 'neck' | 'face'

export interface ItemDef {
  id: string
  name: string
  icon: string
  cat: ItemCat
  price: number // 商店售價（0 = 不販售）
  sell?: number // 收購價
  energy?: number // 吃下回復的體力
  slot?: WearSlot
  desc: string
}

const list: ItemDef[] = [
  // 食物
  { id: 'onigiri', name: '鮪魚飯糰', icon: '🍙', cat: 'food', price: 45, energy: 30, desc: '便利商店的招牌，吃了很有力氣' },
  { id: 'milk', name: '鮮奶', icon: '🥛', cat: 'food', price: 35, energy: 15, desc: '貓用無乳糖鮮奶' },
  { id: 'biscuit', name: '貓草餅乾', icon: '🍪', cat: 'food', price: 40, energy: 20, desc: '酥酥脆脆，帶點貓草香' },
  { id: 'can', name: '罐罐', icon: '🥫', cat: 'food', price: 80, energy: 45, desc: '大家都愛的罐罐' },
  { id: 'pudding', name: '布丁', icon: '🍮', cat: 'food', price: 55, energy: 20, desc: '甜甜的，適合當禮物' },
  { id: 'latte', name: '外帶拿鐵', icon: '☕', cat: 'food', price: 70, energy: 15, desc: '咖啡廳的拿鐵，暖呼呼' },
  { id: 'breadCroissant', name: '奶油可頌', icon: '🥐', cat: 'food', price: 50, energy: 20, desc: '麥麥麵包坊的招牌，一層一層酥酥的' },
  { id: 'breadToast', name: '厚片吐司', icon: '🍞', cat: 'food', price: 40, energy: 18, desc: '鬆鬆軟軟，早餐剛剛好' },
  { id: 'breadPaw', name: '貓掌奶油麵包', icon: '🐾', cat: 'food', price: 70, energy: 28, desc: '做成貓掌形狀，裡面是卡士達' },
  { id: 'breadBaguette', name: '法國長棍', icon: '🥖', cat: 'food', price: 65, energy: 30, desc: '外脆內軟，抱著走很有氣勢' },
  { id: 'breadMelon', name: '菠蘿麵包', icon: '🥯', cat: 'food', price: 55, energy: 22, desc: '表面脆脆甜甜的格紋' },
  { id: 'icePark', name: '香草甜筒', icon: '🍦', cat: 'food', price: 45, energy: 15, desc: '薄荷冰淇淋的招牌，奶味很濃' },
  { id: 'iceBerry', name: '莓果雙球', icon: '🍨', cat: 'food', price: 65, energy: 20, desc: '草莓加藍莓，酸酸甜甜' },
  { id: 'iceShaved', name: '芒果刨冰', icon: '🍧', cat: 'food', price: 70, energy: 22, desc: '夏天限定，堆得像一座小山' },
  { id: 'iceSoda', name: '哈密瓜冰淇淋蘇打', icon: '🥤', cat: 'food', price: 60, energy: 18, desc: '綠色氣泡上浮著一球冰淇淋' },
  { id: 'iceParfait', name: '水果聖代', icon: '🍓', cat: 'food', price: 85, energy: 26, desc: '一層一層的水果和鮮奶油' },
  { id: 'iceMacaron', name: '馬卡龍禮盒', icon: '🎁', cat: 'food', price: 120, energy: 20, desc: '五種顏色，很適合當禮物' },
  { id: 'iceCocoa', name: '熱可可', icon: '☕', cat: 'food', price: 50, energy: 18, desc: '冬天限定，上面漂著棉花糖' },
  { id: 'iceFishCake', name: '小魚燒', icon: '🐟', cat: 'food', price: 55, energy: 22, desc: '魚形的熱呼呼點心，裡面是紅豆' },
  { id: 'cake', name: '草莓蛋糕', icon: '🍰', cat: 'food', price: 90, energy: 25, desc: '咖啡廳的人氣甜點' },
  { id: 'catnipSoda', name: '木天蓼汽水', icon: '🍹', cat: 'food', price: 85, energy: 20, desc: '酒吧特調，喝了會有點飄飄然' },
  { id: 'milkCocktail', name: '月光牛奶', icon: '🥂', cat: 'food', price: 95, energy: 25, desc: '酒吧的招牌，加了蜂蜜的溫牛奶' },
  // 工具
  { id: 'rod', name: '釣竿', icon: '🎣', cat: 'tool', price: 300, desc: '在池塘或河邊按互動就能釣魚' },
  { id: 'net', name: '捕蟲網', icon: '🥅', cat: 'tool', price: 280, desc: '靠近蝴蝶或蟲按互動就能捕捉' },
  // 魚
  { id: 'fishSmall', name: '小魚', icon: '🐟', cat: 'fish', price: 0, sell: 25, energy: 10, desc: '隨處可見的小魚' },
  { id: 'fishCrucian', name: '鯽魚', icon: '🐟', cat: 'fish', price: 0, sell: 60, desc: '池塘的常客' },
  { id: 'fishTrout', name: '虹鱒', icon: '🐠', cat: 'fish', price: 0, sell: 130, desc: '身上有彩虹色的光澤' },
  { id: 'fishKoi', name: '錦鯉', icon: '🎏', cat: 'fish', price: 0, sell: 320, desc: '據說會帶來好運的稀有魚' },
  { id: 'fishGlow', name: '夜光魚', icon: '✨', cat: 'fish', price: 0, sell: 260, desc: '只在晚上出現，會發出淡淡藍光' },
  { id: 'fishSunrise', name: '朝霞魚', icon: '🌅', cat: 'fish', price: 0, sell: 220, desc: '只在清晨出現，鱗片是粉橘色的' },
  { id: 'fishCarp', name: '鯉魚', icon: '🐟', cat: 'fish', price: 0, sell: 110, desc: '池塘裡的大塊頭' },
  { id: 'fishBass', name: '鱸魚', icon: '🐟', cat: 'fish', price: 0, sell: 150, desc: '嘴巴很大，力氣也很大' },
  { id: 'fishGoldfish', name: '金魚', icon: '🐠', cat: 'fish', price: 0, sell: 300, desc: '不知道是誰放生的，紅通通的好可愛' },
  { id: 'fishTadpole', name: '蝌蚪', icon: '⚫', cat: 'fish', price: 0, sell: 20, desc: '春天池塘裡一群一群的' },
  { id: 'fishFrog', name: '青蛙', icon: '🐸', cat: 'fish', price: 0, sell: 90, desc: '呱呱！蝌蚪長大了' },
  { id: 'fishLoach', name: '泥鰍', icon: '🐟', cat: 'fish', price: 0, sell: 70, desc: '滑溜溜，抓不太住' },
  { id: 'fishCatfish', name: '鯰魚', icon: '🐟', cat: 'fish', price: 0, sell: 220, desc: '長長的鬍鬚，傍晚才出來' },
  { id: 'fishShrimp', name: '溪蝦', icon: '🦐', cat: 'fish', price: 0, sell: 110, desc: '夏天晚上會在水邊出現' },
  { id: 'fishCrab', name: '毛蟹', icon: '🦀', cat: 'fish', price: 0, sell: 180, desc: '秋天最肥美' },
  { id: 'fishSweetfish', name: '香魚', icon: '🐟', cat: 'fish', price: 0, sell: 240, desc: '身上有淡淡的西瓜香' },
  { id: 'fishSnakehead', name: '雷魚', icon: '🐟', cat: 'fish', price: 0, sell: 300, desc: '夏天的大魚，咬鉤很兇' },
  { id: 'fishSakura', name: '櫻花鉤吻鮭', icon: '🌸', cat: 'fish', price: 0, sell: 520, desc: '只在櫻花季出現的珍貴魚' },
  { id: 'fishIce', name: '冰魚', icon: '🧊', cat: 'fish', price: 0, sell: 260, desc: '冬天才游出來，身體透明的' },
  { id: 'fishTurtle', name: '烏龜', icon: '🐢', cat: 'fish', price: 0, sell: 350, desc: '下雨天會浮上來透氣' },
  { id: 'fishRainbow', name: '雨虹魚', icon: '🌈', cat: 'fish', price: 0, sell: 450, desc: '只在雨天出現，鱗片像彩虹' },
  { id: 'boot', name: '舊靴子', icon: '👢', cat: 'fish', price: 0, sell: 5, desc: '……這不是魚' },
  // 蟲
  { id: 'bugWhite', name: '紋白蝶', icon: '🦋', cat: 'bug', price: 0, sell: 40, desc: '白天在花叢間飛舞' },
  { id: 'bugSwallow', name: '鳳蝶', icon: '🦋', cat: 'bug', price: 0, sell: 150, desc: '翅膀很大很漂亮' },
  { id: 'bugBee', name: '蜜蜂', icon: '🐝', cat: 'bug', price: 0, sell: 80, desc: '小心別被叮到' },
  { id: 'bugLadybug', name: '瓢蟲', icon: '🐞', cat: 'bug', price: 0, sell: 60, desc: '紅底黑點，很幸運的蟲' },
  { id: 'bugFirefly', name: '螢火蟲', icon: '✨', cat: 'bug', price: 0, sell: 200, desc: '只在晚上的公園出現' },
  { id: 'bugMoth', name: '月蛾', icon: '🦋', cat: 'bug', price: 0, sell: 180, desc: '淡綠色的大蛾，晚上才看得到' },
  { id: 'bugDamselfly', name: '豆娘', icon: '🪰', cat: 'bug', price: 0, sell: 90, desc: '比蜻蜓纖細，停下時翅膀合起來' },
  { id: 'bugCicada', name: '蟬', icon: '🪲', cat: 'bug', price: 0, sell: 70, desc: '夏天的聲音' },
  { id: 'bugDragonfly', name: '紅蜻蜓', icon: '🪰', cat: 'bug', price: 0, sell: 120, desc: '秋天的傍晚成群飛舞' },
  { id: 'bugGrasshopper', name: '蚱蜢', icon: '🦗', cat: 'bug', price: 0, sell: 60, desc: '一跳就不見了' },
  { id: 'bugMantis', name: '螳螂', icon: '🦗', cat: 'bug', price: 0, sell: 160, desc: '舉著兩把小鐮刀' },
  { id: 'bugCricket', name: '蟋蟀', icon: '🦗', cat: 'bug', price: 0, sell: 90, desc: '秋天晚上唧唧叫' },
  { id: 'bugBeetle', name: '獨角仙', icon: '🪲', cat: 'bug', price: 0, sell: 350, desc: '夏夜樹上的大力士' },
  { id: 'bugStag', name: '鍬形蟲', icon: '🪲', cat: 'bug', price: 0, sell: 420, desc: '大顎很帥氣' },
  { id: 'bugJewel', name: '彩虹吉丁蟲', icon: '🪲', cat: 'bug', price: 0, sell: 600, desc: '閃著金屬光澤的稀有甲蟲' },
  { id: 'bugAnt', name: '螞蟻', icon: '🐜', cat: 'bug', price: 0, sell: 15, desc: '排成一列在搬東西' },
  { id: 'bugPillbug', name: '西瓜蟲', icon: '🐛', cat: 'bug', price: 0, sell: 40, desc: '一碰就捲成一顆球' },
  { id: 'bugSnail', name: '蝸牛', icon: '🐌', cat: 'bug', price: 0, sell: 120, desc: '下雨天才慢慢爬出來' },
  { id: 'bugSnowfly', name: '雪蟲', icon: '❄️', cat: 'bug', price: 0, sell: 260, desc: '白白蓬蓬的，像會飛的雪' },
  { id: 'bugWinterMoth', name: '冬尺蛾', icon: '🦋', cat: 'bug', price: 0, sell: 230, desc: '只在寒冷的冬夜飛' },
  // 採集素材
  { id: 'branch', name: '樹枝', icon: '🌿', cat: 'material', price: 0, sell: 5, desc: '搖樹會掉下來，手作的基本素材' },
  { id: 'stone', name: '石頭', icon: '🌑', cat: 'material', price: 0, sell: 10, desc: '敲大石頭得到的' },
  { id: 'clay', name: '黏土', icon: '🟤', cat: 'material', price: 0, sell: 15, desc: '可以捏成陶器' },
  { id: 'iron', name: '鐵礦', icon: '⛓️', cat: 'material', price: 0, sell: 60, desc: '偶爾從石頭裡敲出來' },
  { id: 'clover', name: '四葉草', icon: '🍀', cat: 'material', price: 0, sell: 250, desc: '找到會有好運！' },
  { id: 'acorn', name: '橡實', icon: '🌰', cat: 'material', price: 0, sell: 20, desc: '秋天從樹上掉下來' },
  { id: 'pinecone', name: '松果', icon: '🌲', cat: 'material', price: 0, sell: 20, desc: '冬天的樹下撿得到' },
  { id: 'seedTulip', name: '鬱金香種子', icon: '🌱', cat: 'seed', price: 40, sell: 10, desc: '種在庭院，澆水 3 天就會開花' },
  { id: 'seedCosmos', name: '波斯菊種子', icon: '🌱', cat: 'seed', price: 40, sell: 10, desc: '種在庭院，澆水 3 天就會開花' },
  { id: 'seedRose', name: '玫瑰種子', icon: '🌱', cat: 'seed', price: 60, sell: 15, desc: '種在庭院，澆水 3 天就會開花' },
  { id: 'seedPansy', name: '三色堇種子', icon: '🌱', cat: 'seed', price: 40, sell: 10, desc: '種在庭院，澆水 3 天就會開花，耐寒' },
  { id: 'seedGold', name: '金玫瑰種子', icon: '✨', cat: 'seed', price: 0, sell: 100, desc: '旅行商人的稀有種子，會開出閃閃發亮的金玫瑰' },
  { id: 'bouquetMini', name: '小花束', icon: '💐', cat: 'flower', price: 120, sell: 40, desc: '小葵花店包的小花束，送誰都開心' },
  { id: 'bouquetSun', name: '向日葵花束', icon: '🌻', cat: 'flower', price: 160, sell: 50, desc: '看了就有精神的黃色花束' },
  { id: 'bouquetRose', name: '玫瑰花束', icon: '🌹', cat: 'flower', price: 220, sell: 70, desc: '特別的日子送的玫瑰花束' },
  { id: 'flowerGold', name: '金玫瑰', icon: '🌟', cat: 'flower', price: 0, sell: 600, desc: '閃閃發亮的稀有花朵' },
  { id: 'flowerTulip', name: '鬱金香', icon: '🌷', cat: 'flower', price: 0, sell: 80, desc: '自己種的鬱金香，送人很有心意' },
  { id: 'flowerCosmos', name: '波斯菊', icon: '🌼', cat: 'flower', price: 0, sell: 80, desc: '自己種的波斯菊' },
  { id: 'flowerRose', name: '玫瑰', icon: '🌹', cat: 'flower', price: 0, sell: 120, desc: '自己種的玫瑰' },
  { id: 'flowerPansy', name: '三色堇', icon: '🌸', cat: 'flower', price: 0, sell: 80, desc: '自己種的三色堇' },
  { id: 'starPiece', name: '星星碎片', icon: '⭐', cat: 'material', price: 0, sell: 300, desc: '對流星許願後，隔天在地上找到的閃亮碎片' },
  { id: 'petal', name: '櫻花瓣', icon: '🌸', cat: 'material', price: 0, sell: 25, desc: '春天隨風飄落' },
  { id: 'apple', name: '蘋果', icon: '🍎', cat: 'food', price: 0, sell: 40, energy: 12, desc: '小鎮果樹結的，脆脆甜甜' },
  { id: 'orange', name: '橘子', icon: '🍊', cat: 'food', price: 0, sell: 40, energy: 12, desc: '酸酸甜甜，冬天最好吃' },
  { id: 'peach', name: '桃子', icon: '🍑', cat: 'food', price: 0, sell: 40, energy: 12, desc: '軟軟的，香氣很濃' },
  // 食材（超市）
  { id: 'rice', name: '白米', icon: '🍚', cat: 'ingredient', price: 30, desc: '料理的基本' },
  { id: 'egg', name: '雞蛋', icon: '🥚', cat: 'ingredient', price: 20, desc: '新鮮雞蛋' },
  { id: 'flour', name: '麵粉', icon: '🌾', cat: 'ingredient', price: 25, desc: '做麵包和鬆餅' },
  { id: 'veggie', name: '蔬菜', icon: '🥬', cat: 'ingredient', price: 25, desc: '當季蔬菜' },
  { id: 'salmon', name: '鮭魚', icon: '🍣', cat: 'ingredient', price: 70, desc: '油花漂亮的鮭魚' },
  { id: 'chicken', name: '雞肉', icon: '🍗', cat: 'ingredient', price: 55, desc: '嫩雞肉' },
  { id: 'cheese', name: '起司', icon: '🧀', cat: 'ingredient', price: 45, desc: '貓咪的秘密最愛' },
  { id: 'fruit', name: '水果', icon: '🍓', cat: 'ingredient', price: 35, desc: '甜甜的莓果' },
  // 料理（自己做）
  { id: 'dishOmurice', name: '蛋包飯', icon: '🍳', cat: 'dish', price: 0, sell: 160, energy: 50, desc: '自己做的蛋包飯' },
  { id: 'dishSalmonRice', name: '鮭魚茶泡飯', icon: '🍲', cat: 'dish', price: 0, sell: 220, energy: 60, desc: '暖胃又暖心' },
  { id: 'dishPancake', name: '莓果鬆餅', icon: '🥞', cat: 'dish', price: 0, sell: 180, energy: 45, desc: '早餐的幸福' },
  { id: 'dishSalad', name: '雞肉沙拉', icon: '🥗', cat: 'dish', price: 0, sell: 170, energy: 40, desc: '清爽健康' },
  { id: 'dishFishStew', name: '鮮魚湯', icon: '🥣', cat: 'dish', price: 0, sell: 140, energy: 55, desc: '用自己釣的魚煮的湯' },
  { id: 'dishCheeseToast', name: '起司吐司', icon: '🧇', cat: 'dish', price: 0, sell: 150, energy: 40, desc: '牽絲的起司' },
  { id: 'dishOmeletteR', name: '餐廳歐姆蛋', icon: '🍳', cat: 'food', price: 120, energy: 45, desc: '大福主廚的拿手菜' },
  { id: 'dishGrillFish', name: '鹽烤秋刀魚', icon: '🐟', cat: 'food', price: 140, energy: 55, desc: '香噴噴的烤魚定食' },
  { id: 'dishCurry', name: '貓咪咖哩', icon: '🍛', cat: 'food', price: 130, energy: 50, desc: '有貓臉形狀的白飯' },
  // 穿戴（服飾店）
  { id: 'hatStraw', name: '草帽', icon: '👒', cat: 'wear', slot: 'hat', price: 380, desc: '夏天的必備品' },
  { id: 'hatBeanie', name: '毛線帽', icon: '🧢', cat: 'wear', slot: 'hat', price: 260, desc: '溫暖的毛線帽' },
  { id: 'hatBow', name: '大蝴蝶結', icon: '🎀', cat: 'wear', slot: 'hat', price: 220, desc: '戴在耳朵旁邊的蝴蝶結' },
  { id: 'hatCrown', name: '小皇冠', icon: '👑', cat: 'wear', slot: 'hat', price: 1200, desc: '今天開始你就是貓王' },
  { id: 'hatBeret', name: '貝雷帽', icon: '🎨', cat: 'wear', slot: 'hat', price: 340, desc: '藝術家的氣質' },
  { id: 'hatSanta', name: '聖誕帽', icon: '🎅', cat: 'wear', slot: 'hat', price: 300, desc: '冬季限定' },
  { id: 'hatBarista', name: '咖啡師小帽', icon: '🧢', cat: 'wear', slot: 'hat', price: 0, desc: '咖啡廳打工升到 Lv3 拿到的制服' },
  { id: 'hatChef', name: '廚師帽', icon: '👨‍🍳', cat: 'wear', slot: 'hat', price: 0, desc: '大福食堂打工升到 Lv3 拿到的制服' },
  { id: 'neckApron', name: '店員圍裙', icon: '🟩', cat: 'wear', slot: 'neck', price: 0, desc: '便利商店打工升到 Lv3 拿到的制服' },
  { id: 'neckBartender', name: '調酒師領結', icon: '🎀', cat: 'wear', slot: 'neck', price: 0, desc: '月光酒吧打工升到 Lv3 拿到的制服' },
  { id: 'hatBaker', name: '麵包師傅頭巾', icon: '🥖', cat: 'wear', slot: 'hat', price: 0, desc: '麥麥麵包坊打工升到 Lv3 拿到的制服' },
  { id: 'neckFlorist', name: '小花圈', icon: '🌸', cat: 'wear', slot: 'neck', price: 0, desc: '小葵花店打工升到 Lv3 拿到的制服' },
  { id: 'hatScoop', name: '甜筒小帽', icon: '🍦', cat: 'wear', slot: 'hat', price: 0, desc: '薄荷冰淇淋打工升到 Lv3 拿到的制服' },
  { id: 'neckBell', name: '鈴鐺項圈', icon: '🔔', cat: 'wear', slot: 'neck', price: 180, desc: '走路叮叮噹噹' },
  { id: 'neckBandana', name: '格紋領巾', icon: '🧣', cat: 'wear', slot: 'neck', price: 240, desc: '帥氣的三角領巾' },
  { id: 'neckBowtie', name: '紳士領結', icon: '🎩', cat: 'wear', slot: 'neck', price: 260, desc: '正式場合用' },
  { id: 'faceGlasses', name: '圓框眼鏡', icon: '👓', cat: 'wear', slot: 'face', price: 300, desc: '看起來很聰明' },
  { id: 'faceSunglasses', name: '太陽眼鏡', icon: '🕶️', cat: 'wear', slot: 'face', price: 350, desc: '酷貓必備' },
  // 信件
  { id: 'letter', name: '信紙', icon: '✉️', cat: 'letter', price: 20, desc: '在郵局可以寫信寄給居民' },
]

export const ITEMS: Record<string, ItemDef> = Object.fromEntries(list.map((i) => [i.id, i]))

export const CAT_LABEL: Record<ItemCat, string> = {
  food: '食物', fish: '魚', bug: '昆蟲', tool: '工具', ingredient: '食材', dish: '料理', wear: '穿戴', letter: '信件', material: '素材', seed: '種子', flower: '花',
}
