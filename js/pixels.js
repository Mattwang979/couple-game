// 像素圖庫：所有角色、場景、圖示都用「文字格子 + 共用調色盤」畫，不需要外部圖檔。
// 上半部是純資料和純函式（node 可以直接測試），下半部才會用到 canvas。

export const PALETTE = {
  k: '#2a1f3d', // 描邊
  K: '#453a5e',
  w: '#fff3d6', // 奶油白
  W: '#ffffff',
  g: '#c9d3e0',
  G: '#8b9bb4',
  D: '#56657f',
  r: '#e8434c',
  R: '#a3263a',
  p: '#ff8a8f',
  P: '#c2476b',
  o: '#ff8a2a',
  O: '#c2562a',
  y: '#ffe867',
  Y: '#ffb52e',
  l: '#7ed957',
  L: '#3f9e4d',
  d: '#23694a',
  b: '#2f9bea',
  B: '#1b5596',
  c: '#8be9fd',
  s: '#ffcf9f',
  S: '#e09a6b',
  M: '#eec07f', // 木頭：亮
  m: '#c98f55',
  n: '#96613a',
  N: '#5f3b28',
  v: '#b48cf2',
  V: '#6f4a9e',
  t: '#1fb39b',
};

// ---------- 角色與場景 ----------
// 魚一律面向右邊畫。tail：這一欄以左算尾巴，游動時會上下擺。chomp：張嘴時蓋上去的格子。

export const SPRITES = {
  carp: {
    tail: 6,
    chomp: [[21, 7, '.'], [22, 7, '.'], [21, 8, 'R'], [22, 8, '.'], [20, 8, 'R']],
    rows: [
      '...........ooo..........',
      'oo........oooooo........',
      'Ooo....wwwoooooooo......',
      '.OoowwwwwwwoooooWWww....',
      '..OoowwwwwwwwoowwwwwWw..',
      '...Oowwwwwwwwwwwwwkkww..',
      '...Oowwwwooowwwwwwkkwww.',
      '..Ooowwwooooowwwwwwwwwr.',
      '.Oo..wwwOooowwwwwppwww..',
      'Oo...gwwwwwwwwwwwwww....',
      'O.....ggggwwwwwwwg......',
      '.........gOgggOg........',
      '..........Oo..Oo........',
    ],
  },
  shark: {
    tail: 6,
    chomp: [[25, 10, 'W'], [26, 10, 'R'], [27, 10, 'W'], [28, 10, 'R'], [24, 12, 'R'], [25, 12, 'W'], [26, 12, 'R'], [27, 12, 'W']],
    rows: [
      '................GG...............',
      '...............GGG...............',
      'G.............gGGG...............',
      'GG...........gGGGGG..............',
      'DGG......gggggGGGGGGGGgg.........',
      '.DGG..ggGGGGGGGGGGGGGGGGGGg......',
      '..DGGGGGGGGGGGGGGGGGGGGGGGGGGG...',
      '..DGGGGGGGGGGGGGGGDGDGGkkGGGGGGg.',
      '..DGGGGGGGGGGGGGGGDGDGGkWGGGGGGG.',
      '.DGGGDGGGGGGGGGGGGDGDGGGGGGGGGG..',
      'DGG...wwwwwwwwwwwwwwwwwRWRWRWR...',
      'DG......wwwwwwwwwwwwwwwwRRRRR....',
      'D.........wwwwwwDDDwwwwwwwww.....',
      '................DDDDgggg.........',
      '..................DDD............',
    ],
  },
  puffer: {
    tail: 3,
    chomp: [[18, 7, 'R'], [19, 7, '.'], [18, 8, 'R'], [19, 8, '.'], [18, 9, 'R']],
    rows: [
      '........y..y..y.....',
      '......YYYYYYYYY.....',
      '....yYYYOYYYYOYYy...',
      '.Y..YYYYYYYYYYYYYY..',
      'YY.YYYOYYYOYYYWWWYY.',
      'OYYYYYYYYYYYYYWkkYY.',
      '.OYYYYYYYYYYYYWkkYYo',
      '.OYyyyyyyYYYYYYYYYoo',
      'OY.yyyyyOOYyyyyppyo.',
      '.O.wwwwwwOOwwwwwww..',
      '....wwwwwwwwwwwwy...',
      '....ywwwwwwwwwww....',
      '......ggwwwwgg......',
      '.......y..y..y......',
    ],
  },
  octopus: {
    tail: 0,
    chomp: [[13, 8, 'R'], [14, 8, 'R'], [13, 9, 'R'], [14, 9, 'R']],
    rows: [
      '.......pppppp.........',
      '.....pppppppppp.......',
      '....ppWWpppppppp......',
      '....pWpppppppppppp....',
      '...ppppppppppppppp....',
      '...ppppppWWkppWWkpp...',
      '...ppppppWkkppWkkpp...',
      '...PpppPppppppppppp...',
      '...PppppppppprrppPP...',
      '....PpppppppppppPP....',
      '....PPppppppppppPP....',
      '...ppPpppPpppPpppPpp..',
      '..pp.PpPppP.PppPpp.pp.',
      '.Pp..pp.Pp...Pp.pp..pp',
      '.P..Pp..pp...pp..Pp..P',
      '....P...P.....P...P...',
    ],
  },
  // 頭：面向右。eyes 是眼睛位置，表情（張眼、笑、用力、閉眼）畫的時候才加上去
  headOldman: {
    eyes: [[7, 7], [11, 7]],
    rows: [
      '....MMMMMMMM......',
      '...MMMmMMMmMM.....',
      '...rrrrrrrrrr.....',
      '.MMMMMMMMMMMMMMM..',
      'mMMmMMMmMMMmMMMMM.',
      '..gssssssssssss...',
      '..gssggsssggsss...',
      '.ggsssssssssssS...',
      '.ggssssssssssSS...',
      '..gsspwwwwwwwps...',
      '..gwwwwwwwwwwww...',
      '...wwwwgwwgwww....',
      '....wwwwwwwww.....',
      '......wwwww.......',
    ],
  },
  headPirate: {
    eyes: [[6, 7]],
    rows: [
      '......KKKKKK......',
      '..KK.KKKWWKKK.KK..',
      '..KKKKKWkkWKKKKK..',
      '.KKKKKKKWWKKKKKKK.',
      '.YyYYyYYyYYyYYyYY.',
      '..NssssssssssssN..',
      '..Nsssskkkkkkkss..',
      '..NNsssssskkkkss..',
      '..NNsssssssskSSS..',
      '..NnNNnnnnnnnnn...',
      '..NnnnnnnRRnnnn...',
      '...NnnnnnnnnnnN...',
      '....NnnnnnnnN.....',
      '......NNNNN.......',
    ],
  },
  headScientist: {
    eyes: [[6, 9], [11, 9]],
    rows: [
      '.....NN..NNN......',
      '...NNnNNNnNNN.N...',
      '..NNnnNNnnNNNNNN..',
      '.NNNnNNNnNNNNNN...',
      '.NNNNsNNNssNNss...',
      '..NNsssssssssss...',
      '..NkkkkksskkkkkG..',
      '..NkcccckkccckkG..',
      '..Nkcccckkccckk...',
      '..sskkkksskkkSS...',
      '..sspssssssspss...',
      '...ssssssrrsss....',
      '...Sssssssssss....',
      '.....SSssss.......',
    ],
  },
  headGrandma: {
    eyes: [[7, 8], [12, 8]],
    rows: [
      '.....vvvvvvvv.....',
      '...vvvvvvvvvvvv...',
      '..vvWvvvvWvvvvWv..',
      '..vvvvvvvvvvvvvv..',
      '.VvgwwwwwwwwwwVv..',
      '.Vvgwwwssswwwsv...',
      '.VvssGGGGsGGGGs...',
      '.VvssGWWGGGWWGS...',
      '.VvssGWWGsGWWGS...',
      '..VspssssssSSps...',
      '..Vvssssrrrsss....',
      '...Vvsssssssss....',
      '...VvVssssss......',
      '....VV.vV.........',
    ],
  },
  cloud: {
    outline: false,
    rows: [
      '...........WWWWWW...............',
      '........WWWWWWWWWWW.............',
      '.......WWWWWWWWWWWWW..WWW.......',
      '...WWWWWWWWWWWWWWWWWWWWWWWW.....',
      '..WWWWWWWWWWWWWWWWWWWWWWWWWWW...',
      '.WWWWWWWWWWWWWWWWWWWWWWWWWWWWWW.',
      'WWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWW',
      'cWWWWWWWWcWWWWWWWcccWWWWWWWWcWWc',
      '.cccWWWccccccWWccccccccWWWcccccc',
      '...ccccccccccccccccccccccccc....',
    ],
  },
  tree: {
    outline: false,
    rows: [
      '.....lll.....',
      '...llllLll...',
      '..llLlllLLl..',
      '.lllllLLLLLL.',
      '.lLlllLLLLLL.',
      'llllLLLLLdLLd',
      'lLLLLLLLdLLdd',
      '.LLLdLLLLLdd.',
      '..dLLLddLdd..',
      '...ddNnNdd...',
      '.....NnN.....',
      '.....NnN.....',
    ],
  },
  pine: {
    outline: false,
    rows: [
      '.....L.....',
      '....LLd....',
      '....LLd....',
      '...LLLdd...',
      '..LLLLLdd..',
      '...LLLdd...',
      '..LLLLddd..',
      '.LLLLLLddd.',
      '..LLLLddd..',
      '.LLLLLLddd.',
      'LLLLLLLdddd',
      '....NnN....',
      '....NnN....',
    ],
  },
  coral: {
    rows: [
      '...p....p.....',
      '.p.pp...pp.p..',
      '.pp.p..pp..pp.',
      '..pppp.p.ppp..',
      '...Pppppppp...',
      '.p...Pppp...p.',
      '.ppp.Ppp..ppp.',
      '..PpppppppP...',
      '....PPppP.....',
      '.....Ppp......',
      '....PPPpp.....',
    ],
  },
  rock: {
    rows: [
      '....gggGG.....',
      '..gggGGGGGG...',
      '.ggGGGGGGGGD..',
      '.gGGGGDGGGGDD.',
      'gGGGGDDGGGDDDD',
      'GGGGGGGGGDDDDD',
      'DGGGDDGGDDDDDD',
    ],
  },
  shell: {
    rows: [
      '...wpwpw...',
      '..wpwpwpw..',
      '.wpwwpwwpw.',
      '.wpwwpwwpw.',
      'wpwwwpwwwpw',
      '.PpwwpwwpP.',
      '...PPPPP...',
    ],
  },
  minnow: { rows: ['Y..YYYY..', 'YYYYYYYkY', 'O..OOOO..'] },
  minnow2: { rows: ['t..tttt..', 'ttttttktt', 'd..dddd..'] },
  minnow3: { rows: ['p..pppp..', 'pppppppkp', 'P..PPPP..'] },
  shrimp: {
    rows: [
      '........rr..',
      '..oooo...r..',
      '.ooppoo.r...',
      'oopoopokor..',
      'opo..ooooo..',
      'oo....O.O.O.',
      '.oo..O.O....',
      '..ooo.......',
      '.r.r........',
    ],
  },
  bobber: { rows: ['..k..', '..k..', '.rrr.', 'rprrr', 'rrrrR', 'WWWWg', '.WWg.'] },
  hook: { rows: ['..g..', '..g..', '..g..', '..g..', 'g.g..', 'ggG..', '.G...'] },
  worm0: { outline: false, rows: ['.pp..', '..pP.', '.pP..', 'pP...', '.pp..', '..pP.', '..P..'] },
  worm1: { outline: false, rows: ['..pp.', '.pP..', '..pP.', '...pP', '..pP.', '.pP..', '.P...'] },
};

// ---------- 介面圖示（12×12） ----------

export const ICONS = {
  rod: ['..........nn', '........nnn.', '......nnn..W', '.....nn....W', '....nn.....W', '...nn......W', '..Gnn......W', '.GGn......W.', '.nn......rr.', 'nn.......rW.', 'n........WW.', '............'],
  fish: ['............', '.....ooo....', 'o...oooooo..', 'oo.ooooooooo', 'ooooooooWkoo', '.oooooooWkoo', 'oooooooooooo', 'oo.wwwwwwww.', 'o...wwwwww..', '.....OO.....', '............', '............'],
  worm: ['............', '..ppp.......', '.pPppp......', '.p..Ppp.....', '.....Ppp....', '......ppp...', '..pp...pp...', '.pPpp..pp...', '.p.Ppppp....', '....PPP..k..', '........ppp.', '............'],
  bait: ['............', '.WWWWWWWWWW.', 'WgWWWWWWWWgW', 'W..........W', '.Wrrpprrpp.W', '.WrRppRrppW.', '..WrrpprrW..', '..WWWWWWWW..', '...WWWWWW...', '....gggg....', '...gggggg...', '............'],
  clock: ['...GGGGGG...', '..GWWWWWWG..', '.GWWWkWWWWG.', 'GWWWWkWWWWWG', 'GWWWWkWWWWWG', 'GWWWWkWWWWWG', 'GWWWWkkkkWWG', 'GWWWWWWWWWWG', 'GWWWWWWWWWWG', '.GWWWWWWWWG.', '..GWWWWWWG..', '...GGGGGG...'],
  pause: ['............', '..WWW..WWW..', '..WWW..WWW..', '..WWW..WWW..', '..WWW..WWW..', '..WWW..WWW..', '..WWW..WWW..', '..WWW..WWW..', '..WWW..WWW..', '..WWW..WWW..', '..WWW..WWW..', '............'],
  play: ['............', '..WW........', '..WWWW......', '..WWWWWW....', '..WWWWWWWW..', '..WWWWWWWWW.', '..WWWWWWWWW.', '..WWWWWWWW..', '..WWWWWW....', '..WWWW......', '..WW........', '............'],
  star: ['.....yy.....', '.....yy.....', '....yyyy....', '....yyyy....', 'yyyyyyyyyyyy', '.yyyyyyyyyY.', '..yyyyyyyY..', '...yyyyyY...', '..yyyyyyyY..', '..yyyYYyyY..', '.yyY....YyY.', '.Y........Y.'],
  bubble: ['............', '...cccc.....', '..cWWccc....', '.cWWccccc...', '.cWccccccc..', '.ccccccccc..', '..ccccccc...', '...ccccc.cc.', '........cWcc', '..cc....cccc', '.cWcc....cc.', '..cc........'],
  chomp: ['............', '.RRRRRRRRRR.', 'RrrrrrrrrrrR', 'RWWWWWWWWWWR', 'RWkWkWkWkWWR', 'RkkkkkkkkkkR', 'RkkkkkkkkkkR', 'RkWkWkWkWkWR', 'RWWWWppWWWWR', 'RrrpppppprrR', '.RRRRRRRRRR.', '............'],
  radar: ['............', '.g..........', '.gg.......cc', '.ggg....cc.c', '.gggg..c..c.', '.gWggg.c.c..', '..gWggggr...', '...gWgggg...', '....GgggG...', '....GGGG....', '...GG..GG...', '..GGGGGGGG..'],
  jump: ['............', '......bbb...', '....bbbbbbb.', '...bbbbbkbbb', '..bbbbbbbbbb', '..bbbbWWWW..', '.bbbbWW.....', '.bbbW.......', 'bbbb........', 'b.bb........', '...b..c.cc..', '.cc.cc.c..cc'],
  fist: ['............', '..ss.ss.ss..', '.sssssssssS.', '.sSssSssSsS.', '.ssssssssss.', 'ssSssssssss.', 'sssSssssssS.', '.sssssssssS.', '..ssssssSS..', '...rrrrrr...', '...rRrrRr...', '............'],
  reel: ['............', '...GGGGGG...', '..GggggggG..', '.GgWWWWWggG.', '.GgWGGGWggG.', '.GgWGkGWggG.', '.GgWGGGWggGn', '.GgWWWWWggnn', '..GgggggGnn.', '...GGGGGn...', '........rr..', '........rr..'],
  arrowRight: ['............', '......W.....', '......WW....', '......WWW...', '.WWWWWWWWW..', '.WWWWWWWWWW.', '.WWWWWWWWWW.', '.WWWWWWWWW..', '......WWW...', '......WW....', '......W.....', '............'],
  flame: ['.....r......', '....rr......', '....rro.....', '.r..roor....', '.rr.rooor.r.', '.rrrooooorr.', 'rrooooyooorr', 'rooyyoyyooor', 'rooyyyyyyoor', 'rooyyWWyyoor', '.rooyWWyoor.', '..rrooooor..'],
  bolt: ['......yyyy..', '.....yyyy...', '....yyyy....', '...yyyy.....', '..yyyyyyyy..', '..YyyyyyyY..', '.....yyyY...', '....yyyY....', '....yyY.....', '...yyY......', '...yY.......', '...Y........'],
  rock: ['............', '..ss.ss.ss..', '.sssssssssS.', '.sSssSssSsS.', '.ssssssssss.', 'ssSssssssss.', 'sssSssssssS.', '.sssssssssS.', '..ssssssSS..', '...ssssSS...', '...bbbbbb...', '...bBbbBb...'],
  paper: ['...s.ss.s...', '.s.s.ss.s.s.', '.s.s.ss.s.s.', '.s.s.ss.s.s.', '.ssssssssss.', '.ssssssssss.', '.sssssssssS.', '.ssssSsssSS.', '..ssssssSS..', '...ssssSS...', '...rrrrrr...', '...rRrrRr...'],
  scissors: ['..ss....ss..', '..ss....ss..', '...ss..ss...', '...ss..ss...', '...sssssss..', '..sssssssss.', '.sSssSssSsS.', '.ssSssssssS.', '..ssssssSS..', '...ssssSS...', '...LLLLLL...', '...LdLLdL...'],
  heart: ['............', '..rrr..rrr..', '.rppprrrrrr.', 'rppWrrrrrrrr', 'rpWrrrrrrrrr', 'rprrrrrrrrrr', 'rrrrrrrrrrrR', '.rrrrrrrrrR.', '..rrrrrrrR..', '...rrrrrR...', '....rrrR....', '.....rR.....'],
  wheel: ['...rrrYYY...', '.rrrrrYYYYY.', '.rrrrrYYYYY.', 'rrrrrrYYYYYY', 'rrrrrkkYYYYY', 'rrrrkWWkYYYY', 'llllkWWkbbbb', 'lllllkkbbbbb', 'llllllbbbbbb', '.lllllbbbbb.', '.lllllbbbbb.', '...lllbbb...'],
  trophy: ['..yyyyyyyy..', 'Y.yWyyyyyY.Y', 'Y.yWyyyyyY.Y', 'Y.yWyyyyyY.Y', '.YyWyyyyyYY.', '..yyyyyyyY..', '...yyyyyY...', '....yyyY....', '.....yY.....', '.....yY.....', '...nnnnnn...', '..nnnnnnnn..'],
  cry: ['...yyyyyy...', '..yyyyyyyy..', '.yyyyyyyyyy.', 'yykkyyyykkyy', 'yyyykyykyyyy', 'yybyyyyyybyy', 'yybyykkyybyy', 'yybykkkkybyy', 'yybykRRkybyy', '.bbyyyyyybb.', '.byyyyyyyyb.', '...YYYYYY...'],
  party: ['.r....b...Y.', '....l...p...', '......l...b.', '..Y....WW...', '......pppY..', '.l...ppYYp..', '....ppYYYpr.', '...bpYYppp..', '..bbbppp....', '.pbbpp...l..', '.ppb....Y...', 'pp..........'],
  retry: ['............', '...WWWWW..W.', '..WWWWWWWWW.', '.WWW...WWWW.', '.WW...WWWWW.', '.WW.........', '.........WW.', '.WWWWW...WW.', '.WWWW...WWW.', '.WWWWWWWWW..', '.W..WWWWW...', '............'],
  check: ['............', '..........l.', '.........lll', '........lll.', '.......lll..', 'l.....lll...', 'lll..lll....', '.lllllL.....', '..lllL......', '...lL.......', '............', '............'],
  cross: ['............', '.rr......rr.', '.rrr....rrr.', '..rrr..rrr..', '...rrrrrr...', '....rrrr....', '....rrrr....', '...rrrrrr...', '..rrr..rrr..', '.rrr....rrr.', '.rr......rr.', '............'],
  hidden: ['.........rr.', '........rr..', '...WWWWrrW..', '..WWWWrrWWW.', '.WWbbrrbbWWW', 'WWbbrrkkbbWW', 'WWbrrkkkbbWW', '.WrrbbbbbWW.', '.rrWWbbWWW..', 'rr.WWWWWW...', 'r...........', '............'],
  rice: ['....WWWW....', '..WWWWgWWW..', '.WWgWWWWWWW.', '.WWWWWWWgWW.', 'rrrrrrrrrrrr', 'rWrrWrrWrrWR', 'rrrrrrrrrrrR', '.rrrrrrrrrR.', '..rrrrrrRR..', '...RRRRRR...', '...rrrrrr...', '............'],
  dizzy: ['............', '....yyyyy...', '...yy...yy..', '..yy.....yy.', '..y..yyy..y.', '..y.yy.y..y.', '..y.y..y.yy.', '..y.yyyyyy..', '..yy........', '...yyy...y..', '.....yyyyy..', '............'],
  anger: ['....r..r....', '....r..r....', '....r..r....', '....r..r....', 'rrrrr..rrrrr', '............', '............', 'rrrrr..rrrrr', '....r..r....', '....r..r....', '....r..r....', '....r..r....'],
  sweat: ['.....c......', '.....c......', '....ccc.....', '....ccc..c..', '...cWccc.c..', '...cWccccc..', '...cccccccc.', '....ccc.cWc.', '........ccc.', '..c.........', '.ccc........', '.ccc........'],
  tear: ['.....b......', '.....b......', '....bbb.....', '....bbb.....', '...bbbbb....', '..bcbbbbb...', '..bcbbbbb...', '..bccbbbB...', '..bbbbbbB...', '...bbbBB....', '............', '............'],
  excl: ['....rrrr....', '....rrrr....', '....rrrr....', '....rrrr....', '....rrrr....', '.....rr.....', '.....rr.....', '............', '....rrrr....', '....rrrr....', '............', '............'],
  music: ['............', '....WWWWWWW.', '....WWWWWWW.', '....W.....W.', '....W.....W.', '....W.....W.', '....W.....W.', '..WWW...WWW.', '.WWWW..WWWW.', '.WWWW..WWWW.', '..WW....WW..', '............'],
  sound: ['............', '.....W......', '....WW..W...', '.WWWWW...W..', '.WWWWW.W.W..', '.WWWWW.W.W..', '.WWWWW.W.W..', '.WWWWW...W..', '....WW..W...', '.....W......', '............', '............'],
  quality: ['............', 'GGGGGGGGGGGG', 'GccccccccccG', 'GcyycccccccG', 'GcyyccccLccG', 'GccccccLLLcG', 'GccLccLLLLLG', 'GcLLLLLLLLLG', 'GGGGGGGGGGGG', '.....GG.....', '...GGGGGG...', '............'],
  door: ['.NNNNNNNNN..', '.NmmmmmmmN..', '.NmnmmnmmN..', '.NmnmmnmmN..', '.NmnmmnmmN..', '.NmnmmnmyN..', '.NmnmmnmmN..', '.NmnmmnmmN..', '.NmnmmnmmN..', '.NmmmmmmmN..', '.NNNNNNNNN..', '............'],
  book: ['............', '.bbbbb.bbbbb', '.bWWWWbWWWWb', '.bWGGWbWGGWb', '.bWWWWbWWWWb', '.bWGGWbWGGWb', '.bWWWWbWWWWb', '.bWGGWbWGGWb', '.bWWWWbWWWWb', '.bbbbbbbbbbb', '......B.....', '............'],
};

const flipH = (rows) => rows.map((r) => [...r].reverse().join(''));
const transpose = (rows) => [...rows[0]].map((_, x) => rows.map((r) => r[x]).join(''));
ICONS.arrowLeft = flipH(ICONS.arrowRight);
ICONS.arrowDown = transpose(ICONS.arrowRight);
ICONS.arrowUp = [...ICONS.arrowDown].reverse();

// 圓滾滾、長滿刺的河豚：大招「膨脹」時用
SPRITES.pufferBig = {
  tail: 0,
  chomp: [],
  rows: (() => {
    const n = 32;
    const c = 15.5;
    const g = Array.from({ length: n }, () => Array(n).fill('.'));
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2;
      for (let r = 11; r < 15; r++) g[Math.round(c + Math.sin(a) * r)][Math.round(c + Math.cos(a) * r)] = 'y';
    }
    for (let y = 0; y < n; y++) {
      for (let x = 0; x < n; x++) {
        const d = Math.hypot(x - c, y - c);
        if (d <= 12) g[y][x] = y > c + 4 ? 'w' : (x * 7 + y * 5) % 23 === 0 ? 'O' : y > c ? 'y' : 'Y';
      }
    }
    const put = (x, y, ch) => { g[y][x] = ch; };
    for (const ex of [16, 22]) {
      for (let y = 10; y < 14; y++) for (let x = ex; x < ex + 4; x++) put(x, y, x > ex + 1 && y > 10 ? 'k' : 'W');
    }
    for (let x = 19; x < 24; x++) put(x, 17, 'R');
    for (const x of [15, 16, 26, 27]) put(x, 16, 'p');
    return g.map((r) => r.join(''));
  })(),
};

// ---------- 純函式 ----------

const EYES = {
  open: [[0, 0], [0, -1]],
  blink: [[-1, 0], [0, 0]],
  happy: [[-1, 0], [0, -1], [1, 0]],
  strain: [[-1, -1], [0, 0], [1, 0], [-1, 1]],
};

// 把表情畫到頭上
export function headRows(name, mood = 'open') {
  const s = SPRITES[name];
  const list = [];
  for (const [ex, ey] of s.eyes) for (const [dx, dy] of EYES[mood]) list.push([ex + dx, ey + dy, 'k']);
  return outlined(patched(s.rows, list));
}

// 外圈加一圈描邊，畫出來才像遊戲角色
export function outlined(rows, ch = 'k') {
  const w = rows[0].length;
  const h = rows.length;
  const at = (x, y) => (y >= 0 && y < h && x >= 0 && x < w ? rows[y][x] : '.');
  const out = [];
  for (let y = -1; y <= h; y++) {
    let line = '';
    for (let x = -1; x <= w; x++) {
      const c = at(x, y);
      const edge = c === '.' && (at(x - 1, y) !== '.' || at(x + 1, y) !== '.' || at(x, y - 1) !== '.' || at(x, y + 1) !== '.');
      line += edge ? ch : c;
    }
    out.push(line);
  }
  return out;
}

// 尾巴擺動：tail 欄以左整塊上下移一格
function wagged(rows, tail, dy) {
  if (!tail || !dy) return rows;
  const blank = '.'.repeat(tail);
  return rows.map((r, y) => (rows[y - dy] ? rows[y - dy].slice(0, tail) : blank) + r.slice(tail));
}

function patched(rows, list) {
  const g = rows.map((r) => [...r]);
  for (const [x, y, ch] of list) g[y][x] = ch;
  return g.map((r) => r.join(''));
}

// 章魚沒有尾巴：觸手往左右飄
function drifted(rows, from, dx) {
  return rows.map((r, y) => {
    if (y < from || !dx || (y + dx) % 2) return r;
    return dx > 0 ? '.' + r.slice(0, -1) : r.slice(1) + '.';
  });
}

// frame：'0' / '1' 是游動的兩格，後面加 'c' 是張嘴
export function spriteRows(name, frame = '0') {
  const s = SPRITES[name];
  let rows = s.rows;
  const second = frame[0] === '1';
  if (frame.includes('c') && s.chomp) rows = patched(rows, s.chomp);
  if (s.tail) rows = wagged(rows, s.tail, second ? 1 : 0);
  if (name === 'octopus' && second) rows = drifted(rows, 11, 1);
  return s.outline === false ? rows : outlined(rows);
}

// ---------- canvas ----------

export function rowsToCanvas(rows, tint) {
  const c = document.createElement('canvas');
  c.width = rows[0].length;
  c.height = rows.length;
  const g = c.getContext('2d');
  rows.forEach((r, y) => {
    for (let x = 0; x < r.length; x++) {
      if (r[x] === '.') continue;
      g.fillStyle = tint || PALETTE[r[x]];
      g.fillRect(x, y, 1, 1);
    }
  });
  return c;
}

const cache = new Map();

// 場景 / 角色圖；tint 給殘影和剪影用
export function pix(name, frame = '0', tint) {
  const key = `${name}|${frame}|${tint || ''}`;
  let c = cache.get(key);
  if (!c) {
    c = rowsToCanvas(spriteRows(name, frame), tint);
    cache.set(key, c);
  }
  return c;
}

export function headCanvas(name, mood) {
  const key = `head|${name}|${mood}`;
  let c = cache.get(key);
  if (!c) {
    c = rowsToCanvas(headRows(name, mood));
    cache.set(key, c);
  }
  return c;
}

export function iconCanvas(name) {
  const key = `icon|${name}`;
  let c = cache.get(key);
  if (!c) {
    c = rowsToCanvas(outlined(ICONS[name]));
    cache.set(key, c);
  }
  return c;
}
