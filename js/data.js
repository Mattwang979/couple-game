// 角色資料與遊戲數值。改平衡只需要動這個檔案。

export const RULES = {
  totalRounds: 6,

  // 階段一：暗流試探
  lureTime: 75, // 秒，時間到魚餓暈 → 漁夫拿一半分數
  eatTime: 1.4, // 真咬累積多久吃掉一個餌
  eatToWin: 3, // 吃掉幾個餌魚就贏
  castCooldown: 2, // 拋竿冷卻
  castFlight: 0.6, // 浮標飛行時間
  autoCastAfter: 4, // 浮標不在水裡多久會自動拋竿
  hookGrace: 0.2, // 魚放開真咬後還能被提竿的寬限（抵銷網路延遲）
  missRecast: 0.8, // 提竿落空後多久可以再拋
  pingCooldown: 6, // 漁夫聲納冷卻
  pingShow: 0.9, // 聲納掃到時魚亮起多久
  hideZones: [[0.3, 0.42], [0.66, 0.8]], // 海草叢的水平範圍
  hideDepth: 0.6, // 海草叢從這個深度往下
  shrimpFirst: 5, // 第一隻小蝦出現的時間
  shrimpEvery: [8, 12], // 之後每隔幾秒出現
  shrimpLife: 7, // 小蝦存在幾秒
  shrimpRange: 0.08, // 魚游到多近算吃到
  shrimpCharge: 40, // 吃到小蝦加多少大招氣
  shrimpProgress: 0.25, // 吃到小蝦補多少吃餌進度
  hurryTime: 10, // 最後幾秒開始提示

  // 階段二：熱血拔河
  hookedPause: 1.8, // 「中魚！」慢動作特寫
  endShowTime: 3, // 單局結束後播動畫的時間
  fightTime: 60, // 時間到魚掙脫
  startDistance: 32,
  escapeDistance: 65,
  fishPull: 0.2, // 魚沒在連點時，每秒被動往外拉幾公尺（滿體力）
  struggleDistance: 0.28, // 魚每點一下掙扎往外拉幾公尺
  struggleTension: 2.5, // 魚每點一下掙扎增加的張力
  struggleCost: 0.6, // 魚每點一下掙扎消耗的體力
  dashGaugePerTap: 2.5, // 每點一下掙扎集多少衝刺氣（滿 100 才能衝刺）
  rateTau: 0.6, // 力量對決條：點擊速度的平滑時間
  tensionBase: 30,
  tensionRelax: 1.4, // 張力回到基準的速度
  reelDistance: 0.45, // 每點一下收幾公尺
  reelTension: 4.5, // 每點一下張力增加（魚也在連點時張力會疊上去，要看著張力條）
  comboGap: 0.6, // 兩下收線間隔在這之內算連擊
  snapGrace: 0.35, // 張力超過上限要持續多久才會斷線（給反應時間、抵銷延遲）
  reelCost: 1, // 每點一下消耗漁夫體力
  tiredReel: 0.5, // 漁夫體力 < 20 時收線效率
  slackLimit: 8, // 張力低於這個值算鬆線
  slackTime: 1.2, // 鬆線多久會脫鉤
  dashWindow: 1.0, // 漁夫反應時間
  jumpCost: 30,
  jumpWarn: 0.35, // 起跳預備
  jumpAir: 1.0, // 在空中的時間
  jumpGap: 0.4, // 鯉躍龍門連跳間隔
  jumpCooldown: 2.5,
  jumpReelTension: 20, // 魚在空中時收線的張力懲罰
  fishRegen: 6,
  fisherRegen: 10,

  // 大招
  chargeRate: 5.5, // 每秒集氣
  chargeOnEat: 15,
  chargeOnMiss: 10,
  chargeOnBlock: 8,

  // 分數
  fishWinPoints: 100,
  baitBonus: 10, // 漁夫釣到魚時，每個剩下的餌加分
  starveRatio: 0.5,
  lastRoundMultiplier: 2,
};

export const FISH = {
  carp: {
    id: 'carp',
    name: '鯉魚',
    emoji: '🐟',
    tag: '平衡新手',
    weight: 100,
    speed: 0.38,
    pull: 1.0,
    shadow: 0.14,
    biteRange: 0.09,
    tell: true,
    passive: '數值平均，沒有弱點',
    ult: { name: '鯉躍龍門', desc: '拔河時連跳 3 次，漁夫要忍住 3 次不收線', phases: ['fight'] },
  },
  shark: {
    id: 'shark',
    name: '鯊魚',
    emoji: '🦈',
    tag: '力量型',
    weight: 150,
    speed: 0.34,
    pull: 1.3,
    shadow: 0.32,
    biteRange: 0.09,
    tell: true,
    passive: '拔河力量 +30%，但魚影超大很好找',
    ult: { name: '咬斷', desc: '拔河時線的張力瞬間 +55', phases: ['fight'] },
  },
  puffer: {
    id: 'puffer',
    name: '河豚',
    emoji: '🐡',
    tag: '心機型',
    weight: 120,
    speed: 0.32,
    pull: 1.0,
    shadow: 0.14,
    biteRange: 0.09,
    tell: false,
    passive: '真咬和假咬的浮標看起來一模一樣',
    ult: { name: '膨脹', desc: '拔河時 3 秒內漁夫收線無效', phases: ['fight'] },
  },
  octopus: {
    id: 'octopus',
    name: '章魚',
    emoji: '🐙',
    tag: '搗蛋型',
    weight: 130,
    speed: 0.35,
    pull: 1.05,
    shadow: 0.12,
    biteRange: 0.13,
    tell: true,
    passive: '觸手長，離餌遠一點也咬得到',
    ult: { name: '噴墨', desc: '漁夫畫面被墨汁遮住 3 秒', phases: ['lure', 'fight'] },
  },
};

export const FISHERS = {
  oldman: {
    id: 'oldman',
    name: '老漁夫',
    emoji: '👴',
    look: { head: 'headOldman', body: '#3f9e4d', shade: '#23694a', trim: '#ffb52e' },
    tag: '穩健型',
    reel: 1,
    snapAt: 115,
    baits: 5,
    shadowBonus: 0,
    passive: '線比較耐拉，張力 115 才會斷',
    ult: { name: '穩如泰山', desc: '拔河時 3 秒內張力固定在安全區', phases: ['fight'] },
  },
  pirate: {
    id: 'pirate',
    name: '海盜船長',
    emoji: '🏴‍☠️',
    look: { head: 'headPirate', body: '#e8434c', shade: '#a3263a', trim: '#ffb52e' },
    tag: '爆發型',
    reel: 1.3,
    snapAt: 100,
    baits: 5,
    shadowBonus: 0,
    passive: '收線力量 +30%',
    ult: { name: '魚叉', desc: '拔河時把魚直接拉近 12 公尺', phases: ['fight'] },
  },
  scientist: {
    id: 'scientist',
    name: '科學家',
    emoji: '🧑‍🔬',
    look: { head: 'headScientist', body: '#ffffff', shade: '#c9d3e0', trim: '#2f9bea' },
    tag: '偵查型',
    reel: 1,
    snapAt: 100,
    baits: 5,
    shadowBonus: 0.14,
    pingCooldown: 3.5,
    passive: '魚影看得比較清楚，聲納冷卻只要 3.5 秒',
    ult: { name: '超級聲納', desc: '魚的位置亮 3 秒（躲海草叢也沒用）；拔河時反應時間加倍 4 秒', phases: ['lure', 'fight'] },
  },
  grandma: {
    id: 'grandma',
    name: '阿嬤',
    emoji: '👵',
    look: { head: 'headGrandma', body: '#ff8a8f', shade: '#c2476b', trim: '#fff3d6' },
    tag: '心理戰型',
    reel: 1,
    snapAt: 100,
    baits: 6,
    shadowBonus: 0,
    passive: '多帶 1 個餌（共 6 個）',
    ult: { name: '回家吃飯了！', desc: '魚 2 秒不能動', phases: ['lure', 'fight'] },
  },
};

export const DEFAULT_PENALTIES = [
  '餵對方吃一口',
  '幫對方買飲料',
  '按摩 5 分鐘',
  '幫對方拍 10 張美照',
  '今天洗碗',
  '說三個對方的優點',
];

export const REASONS = {
  caught: '釣起來了！',
  starve: '時間到，魚餓暈被撈走了',
  ate: '餌被吃光光',
  nobait: '漁夫的餌用完了',
  snap: '線斷了！',
  unhook: '線太鬆，脫鉤了',
  escape: '魚游走了',
  timeout: '拔河時間到，魚掙脫了',
};

// 角色喊話：通用台詞 + 每個角色自己的台詞。同一個事件雙方會看到同一句。
export const SHOUTS = {
  fisher: {
    hooked: ['上鉤了！', '中了！！', '抓到你囉！'],
    combo: ['給我上來！', '喝啊啊啊！', '還沒完呢！'],
    danger: ['撐住啊！', '線要斷了！', '冷靜冷靜…'],
    block: ['擋下了！', '想跑？沒門！', '看穿你了！'],
    hit: ['可惡！', '好大的力氣…', '別跑！'],
    win: ['看我的！', '大豐收！', '今晚加菜！'],
    lose: ['不——！', '我的魚啊…', '下次一定…'],
    ult: ['看招！'],
  },
  fish: {
    dash: ['抓不到我～', '衝啊！', '再見囉！'],
    jump: ['飛囉～', '看我飛！', '咻——！'],
    block: ['可惡被擋！', '哼！'],
    hit: ['嘿嘿～', '太慢啦！', '拖你下水！'],
    win: ['掰掰～', '我自由了！', '就這樣？'],
    lose: ['放開我！', '嗚哇——！', '我不甘心！'],
    ult: ['看招！'],
  },
  oldman: ['年輕人，看好了！', '老夫釣了六十年！'],
  pirate: ['啊哈！上來吧！', '這片海是我的！'],
  scientist: ['根據計算……就是現在！', '數據不會騙人！'],
  grandma: ['乖孫，來吃飯囉～', '阿嬤年輕時更猛！'],
  carp: ['鯉魚躍龍門！', '我要變成龍！'],
  shark: ['我才是獵人！', '小心你的手指！'],
  puffer: ['我生氣了喔！', '別惹我！噗！'],
  octopus: ['墨汁攻擊～', '八隻手都在抵抗！'],
};
