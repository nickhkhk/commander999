/* 遊戲數據：車輛、升級、事故、關卡。調平衡改呢個檔就得。 */
const Data = {
  svc: { A: { n: '救護', c: '#f2701d' }, F: { n: '消防', c: '#d8152c' }, P: { n: '警察', c: '#1b5fc9' } },
  veh: {
    amb: { svc: 'A', n: '救護車', code: 'A', ch: '救', crew: 3, cap: 1, speed: 19, price: 900, d: '3 名救護員一車，送傷者去醫院' },
    moto: { svc: 'A', n: '急救醫療電單車', code: 'M', ch: '電', crew: 1, cap: 0, speed: 29, price: 500, d: '最快到場急救，但唔可以送院，要同時派救護車。只駐屯門、元朗、天水圍救護站' },
    mctc: { svc: 'A', n: '流動傷者治療車', code: 'T', ch: '治', crew: 3, cap: 0, speed: 15, price: 1500, unlock: 6, d: '大型事故用：現場所有急救快六成，但唔送院' },
    pump: { svc: 'F', n: '泵車', code: 'F', ch: '泵', crew: 4, cap: 0, tank: 100, speed: 17, price: 1200, d: '滅火主力。水缸最大，可以接街井長時間射水' },
    lru: { svc: 'F', n: '細搶救車', code: 'S', ch: '細', crew: 4, cap: 0, tank: 45, tool: 1.6, speed: 20, price: 1000, unlock: 2, d: '行得快，破拆快六成。帶少量水，壓到細火' },
    rescue: { svc: 'F', n: '大搶救車', code: 'R', ch: '大', crew: 5, cap: 0, tank: 45, tool: 2.6, speed: 15, price: 1600, unlock: 5, d: '重型工具，破拆同清障快一倍半，但行得慢' },
    ladder: { svc: 'F', n: '旋轉台鋼梯車', code: 'L', ch: '梯', crew: 2, cap: 0, speed: 15, price: 1400, unlock: 6, d: '升梯快，逐個救高層住戶' },
    hp: { svc: 'F', n: '油壓升降台', code: 'H', ch: '升', crew: 3, cap: 0, speed: 14, price: 1800, unlock: 13, d: '平台大，一次救兩個高層住戶，高空射水力度加倍，但升得慢' },
    car: { svc: 'P', n: '警車', code: 'P', ch: '警', crew: 2, cap: 0, speed: 24, price: 600, d: '2 名警員，封路、疏散、拉人' },
    van: { svc: 'P', n: '衝鋒車', code: 'E', ch: '衝', crew: 4, cap: 0, speed: 20, price: 1000, unlock: 3, d: '4 名警員，應付大場面' }
  },
  // 車身長闊（米），避車同泊車用
  dim: { amb: [6.7, 2.2], moto: [2.3, .9], mctc: [9.2, 2.45], pump: [7.8, 2.48], lru: [6.9, 2.3], rescue: [9, 2.48], ladder: [10.3, 2.48], hp: [10.6, 2.48], car: [4.8, 1.86], van: [6.8, 2.05], civ: [4.6, 1.82], taxi: [4.7, 1.8], minibus: [7, 2.08], lrt: [20.2, 2.65], mpv: [4.9, 1.88], lorry: [7.6, 2.3], bus: [11.6, 2.5] },
  /* 車輛編號。頭段係網上相片見過、車種對得上嘅真實編號，尾段（// 之後嗰行）係按同一字頭補位，未核實邊部車駐邊間局。
     想改做你知道嘅編號，直接改呢張表就得。off＝每張地圖由第幾個開始用。 */
  no: {
    amb: ['A188', 'A321', 'A324', 'A325', 'A355', 'A377', 'A387', 'A409', 'A431', 'A489', 'A496', 'A514', 'A549', 'A557', 'A177', 'A268',
      'A331', 'A342', 'A364', 'A392', 'A416', 'A427', 'A448', 'A453', 'A472', 'A521', 'A536', 'A543'],
    moto: ['A632', 'A652',
      'A635', 'A641', 'A647', 'A656', 'A661', 'A668', 'A673', 'A677', 'A684', 'A691'],
    mctc: ['A802', 'F581', 'F182',
      'A803', 'A804', 'A805', 'A806', 'A807', 'A808', 'A809', 'A810'],
    pump: ['F178', 'F455', 'F541', 'F812', 'F836', 'F861',
      'F452', 'F458', 'F463', 'F467', 'F544', 'F548', 'F815', 'F821', 'F827', 'F843', 'F852', 'F866', 'F874'],
    lru: ['F214', 'F215', 'F243', 'F244', 'F259', 'F262', 'F2520', 'F2524', 'F2529', 'F2533',
      'F2536', 'F2541'],
    rescue: ['F2601', 'F2602', 'F2603', 'F2604', 'F2605', 'F2606', 'F2607', 'F2608', 'F2609', 'F2610', 'F2611'],
    ladder: ['F103',
      'F104', 'F105', 'F106', 'F107', 'F108', 'F109', 'F110', 'F111', 'F112'],
    hp: ['F48', 'F53', 'F333',
      'F49', 'F51', 'F54', 'F331', 'F334', 'F336', 'F338'],
    car: ['AM7421', 'AM7436', 'AM7458', 'AM7463', 'AM7502', 'AM7519', 'AM7547', 'AM7560', 'AM7583', 'AM7604', 'AM7618', 'AM7635', 'AM7652', 'AM7677', 'AM7690'],
    van: ['AM8106', 'AM8123', 'AM8147', 'AM8159', 'AM8172', 'AM8188', 'AM8204', 'AM8215', 'AM8231', 'AM8246']
  },
  off: { tm: 0, st: .34, yl: .67 },
  // 消防局同救護站同址（消防局暨救護站）。只有呢啲地方，消防車先可以喺救護站嗰邊頂更
  coSite: ['流浮山'],
  // 只有呢啲救護站有急救醫療電單車（用戶提供）
  motoAt: ['屯門', '元朗', '天水圍'],
  up: {
    speed: { n: '引擎改良', d: '所有車快 8%', p: [500, 900, 1400] },
    medic: { n: '進階急救訓練', d: '急救快 20%', p: [500, 900, 1400] },
    water: { n: '高壓水槍', d: '射水力度加 18%', p: [500, 900, 1400] },
    tool: { n: '液壓工具', d: '破拆同清障再快 25%', p: [450, 800, 1300] },
    stretch: { n: '雙擔架車廂', d: '每部救護車可以載 2 人', p: [1300] },
    crewF: { n: '加派消防員', d: '每部消防車多 1 人', p: [1500] },
    crewP: { n: '加派警員', d: '每部警車多 1 人', p: [900] },
    crewA: { n: '電動擔架床', d: '傷者上車快六成，到院交收快三成', p: [1200] }
  },
// 事故車輛擺位：[車款, 色, 左右, 前後, 角度, 側翻, 離地]；尺寸 [長, 高, 闊]。畫面同「傷者唔好瞓喺車底」共用
  wsz: { civ: [4.6, 1.48, 1.9], taxi: [4.7, 1.62, 1.9], lorry: [7.6, 3.1, 2.4], bus: [11.6, 4.4, 2.6], moto: [2.2, 1.3, .9], minibus: [7, 2.7, 2.2] },
  wreck: { crash: [['civ', '#3f6f9c', -1.7, .1, 1.2], ['taxi', '', 2.1, -.5, -2.2, .1, .1]], moto: [['civ', '#5f8f88', 3.4, .6, 1.4], ['moto', '', -.6, .4, .7, 1.45, .3]], lorry: [['lorry', '', 0, -.6, 1.62, Math.PI / 2, 1.1], ['civ', '#c9ccce', 4.2, 1.2, 1.2]], bus: [['bus', '', 0, -1.83, 1.45, Math.PI / 2, 1.32]], sink: [['civ', '#b9c4cc', 0, 0, .7]], lrt: [['civ', '#c9ccce', 0, 0, 1.36, .05, .04]], car: [['civ', '#7c2a2c', 0, 0, 1.3]], other: [['civ', '#7f8890', 0, 0, 1.4]] },
  cmd: {
    ext: { n: '救火', r: 'F' }, hyd: { n: '接街井', r: 'F' }, search: { n: '入屋救人', r: 'F' }, ladder: { n: '升梯救人', r: 'F' }, cut: { n: '破拆', r: 'F' }, swim: { n: '落水救人', r: 'F' }, seal: { n: '堵漏', r: 'F' }, clear: { n: '清障', r: 'F' }, check: { n: '調查', r: 'F' }, aid: { n: '先遣急救', r: 'F' },
    treat: { n: '急救', r: 'A' }, help: { n: '協助急救', r: 'A' }, load: { n: '抬上車', r: 'A' }, arrest: { n: '拘捕', r: 'P' }, cordon: { n: '封路', r: 'P' }, evac: { n: '疏散', r: 'P' }, tow: { n: '處理現場', r: 'P' }, talk: { n: '安撫問話', r: 'P' }
  },
  // cp = 指揮點數，結案同救人會儲
  skill: {
    green: { n: '綠燈通行', i: 'light', at: 3.2, cp: 30, d: '15 秒內所有車快一倍' },
    aid: { n: '鄰區支援', i: 'plus', at: 5.2, cp: 45, d: '調 2 部救護車同 1 部泵車過嚟幫手，今更有效' },
    heli: { n: '直升機救人', i: 'heli', at: 8.8, cp: 60, d: '即刻接走最危急嘅傷者' }
  },
  // 召達目標（遊戲分鐘），1 分鐘 = 2.5 秒
  cat: { med: { n: '救護', i: 'cross', t: 12, c: 'A' }, fire: { n: '火警', i: 'flame', t: 6, c: 'F' }, traffic: { n: '交通', i: 'car', t: 9, c: 'P' }, crime: { n: '罪案', i: 'cuff', t: 9, c: 'P' }, special: { n: '特別服務', i: 'saw', t: 9, c: 'F' } },
  /* 個案：t＝接報時只知道嘅標題，say＝報案人逐句講（中間會隔幾秒），k＝現場類型，o＝真實情況，real＝到場後嘅真名。
     同一個標題有輕有重，玩家要聽落去先分得出。 */
  // no：唔使送院。1＝病人治理後自行離去，2＝拒絕送院
  sc: {
    /* at＝合理地點（ind 工業區／com 商業區／hill 山邊／green 有樹／main 大馬路），bl＝要喺邊種樓宇門口（shop／tower），
       zone＝只喺工業區出現，eat＝要喺食肆，risk＝喺工商業區機會高啲，sky＝只喺呢啲天色出現 */
    indhand: { c: 'special', t: '工業意外', real: '工人被機器夾住', k: 'indus', zone: 'ind', o: { v: [], tr: ['R'] }, say: ['工廠有工人出事！', '佢隻手俾部機夾住咗！', '佢仲有知覺，但係甩唔到出嚟！'] },
    forklift: { c: 'med', t: '工業意外', real: '鏟車撞傷工人', k: 'indus', zone: 'ind', o: { v: ['Y'] }, say: ['貨倉有工人受傷！', '佢俾架鏟車撞低咗。', '冇夾住，不過隻腳郁唔到。'] },
    chem: { c: 'special', t: '有刺鼻氣味', real: '化學品洩漏', k: 'gas', zone: 'ind', o: {}, hot: 1, say: ['工廠樓下有陣刺鼻味。', '有桶化學品反側咗，漏緊出嚟！', '有個工人吸咗入去，頭暈坐低咗！'] },
    indfire: { c: 'fire', t: '工廈冒煙', real: '工廠大廈火警', k: 'kitchen', zone: 'ind', o: { f: 3, v: ['Y'] }, say: ['工廠大廈有煙標出嚟！', '貨倉啲紙箱燒緊，火好大！', '有個工友仲喺入面未走！'] },
    prank1: { c: 'med', t: '有人暈倒', real: '惡作劇電話', k: 'med', prank: 1, o: { v: [] }, say: ['救命呀，有人暈咗呀！', '喺邊？呃…就係條街度囉。', '（隔離有人忍唔住笑）'] },
    prank2: { c: 'fire', t: '街邊有火', real: '惡作劇電話', k: 'med', prank: 1, o: { v: [] }, say: ['火燭呀火燭呀！', '燒到…呃…燒到嗰棵樹。', '（聽到幾個細路嘻嘻哈哈）'] },
    prank3: { c: 'crime', t: '有人爭執', real: '惡作劇電話', k: 'med', prank: 1, o: { v: [] }, say: ['有人打劫呀，快啲嚟！', '佢哋攞住…攞住支水槍！', '（電話入面有人話「收線啦你」）'] },
    fall: { c: 'med', t: '有人跌親', real: '長者跌倒', k: 'med', o: { v: ['Y'] }, say: ['我阿媽喺街跌低咗！', '佢清醒，識講嘢。', '隻腳郁唔到，行唔到路。'] },
    scratch: { c: 'med', t: '有人跌親', real: '輕微擦傷', k: 'med', no: 1, o: { v: ['G'] }, say: ['有個阿伯跌親！', '佢自己坐返起身喇。', '得手肘損咗少少，流少少血。'] },
    faint: { c: 'med', risk: 1, t: '有人暈倒', real: '一時暈眩', k: 'med', o: { v: ['G'] }, say: ['有個女仔突然暈低！', '佢醒返喇，話未食早餐。', '面色好返啲，識自己飲水。'] },
    arrest: { c: 'med', t: '有人暈倒', real: '心臟驟停', k: 'med', o: { v: ['A'] }, hot: 1, say: ['有個男人突然暈低！', '叫極佢都冇反應！', '佢好似冇呼吸呀！快啲啦！'] },
    chest: { c: 'med', t: '有人唔舒服', real: '懷疑心臟病發', k: 'med', o: { v: ['R'] }, say: ['我爸爸話好唔舒服。', '佢心口好痛，成身冷汗。', '佢話隻左手都痺埋，愈嚟愈辛苦。'] },
    fever: { c: 'med', t: '有人唔舒服', real: '發燒頭痛', k: 'med', o: { v: ['Y'] }, say: ['我屋企人唔舒服呀。', '佢發燒兩日，頭好痛。', '佢識講嘢，不過企唔穩。'] },
    food: { c: 'med', eat: 1, bl: ['shop'], at: ['com'], t: '有人唔舒服', real: '集體食物中毒', k: 'med', o: { v: ['Y', 'Y', 'Y', 'G'] }, say: ['有學生唔舒服，嘔呀！', '唔止一個，成枱人都係。', '四個，其中三個企唔起身。'] },
    bump: { c: 'traffic', risk: 1, t: '兩車相撞', real: '輕微碰撞', k: 'crash', o: { v: [], job: 1 }, say: ['有兩架車撞埋一齊！', '兩個司機落咗車嗌交。', '睇落冇人受傷，不過塞晒車。'] },
    crash: { c: 'traffic', risk: 1, t: '兩車相撞', real: '交通意外', k: 'crash', o: { v: ['Y', 'Y'] }, say: ['有兩架車撞埋一齊！', '有人流緊血。', '兩個傷者都落咗車，坐喺路邊。'] },
    trapped: { c: 'traffic', risk: 1, t: '兩車相撞', real: '司機被困', k: 'crash', o: { v: ['Y'], tr: ['R'] }, say: ['有兩架車撞埋一齊！', '車頭凹晒，司機出唔到嚟！', '佢隻腳夾實咗，另一架車有個都傷咗。'] },
    pile: { c: 'traffic', at: ['main'], t: '兩車相撞', real: '多車相撞', k: 'crash', o: { v: ['Y', 'R', 'G'], tr: ['R', 'Y'] }, say: ['撞車呀！好大聲！', '後面啲車再撞埋嚟！', '有兩個困住咗，地下仲有三個！'] },
    moto: { c: 'traffic', risk: 1, at: ['main'], t: '電單車意外', real: '電單車司機重傷', k: 'crash', o: { v: ['R'] }, say: ['有架電單車炒咗！', '司機飛咗出嚟，瞓喺路中心。', '佢郁唔到，流好多血！'] },
    carfire: { c: 'traffic', risk: 1, t: '汽車冒煙', real: '汽車起火', k: 'carfire', o: {}, say: ['路邊有架車冒煙！', '見到火喇，由車頭燒出嚟！', '司機走咗出嚟，隻手燒親。'] },
    steam: { c: 'traffic', at: ['main'], t: '汽車冒煙', real: '水箱過熱', k: 'crash', o: { v: [], chk: 1, one: 1 }, say: ['路邊有架車冒煙！', '係白煙嚟，冇火。', '司機話水箱滾咗，冇人受傷。'] },
    burnt: { c: 'fire', bl: ['tower', 'shop'], home: 1, t: '單位有煙', real: '煮食冒煙', k: 'smoke', o: {}, say: ['隔離單位有煙出嚟！', '冇見到火，有陣燶味。', '屋主話煲燶咗嘢，已經熄咗爐。'] },
    kitchen: { c: 'fire', bl: ['tower', 'shop'], home: 1, t: '單位有煙', real: '廚房起火', k: 'kitchen', o: { f: 1, v: [] }, say: ['隔離單位有煙出嚟！', '見到火光，好似喺廚房。', '屋主一家已經走晒落樓。'] },
    flat: { c: 'fire', bl: ['tower', 'shop'], home: 1, t: '單位有煙', real: '住宅火警，有人被困', k: 'kitchen', o: { f: 2, v: ['R', 'Y'] }, say: ['隔離單位有煙出嚟！', '啲火由窗口燒出嚟喇！', '入面有人嗌救命，仲有兩個未走到！'] },
    bin: { c: 'fire', t: '街邊有火', real: '垃圾桶起火', k: 'bin', o: {}, say: ['街邊有嘢燒緊！', '係個垃圾桶嚟，火唔大。', '附近冇人受傷。'] },
    bell: { c: 'fire', bl: ['tower'], risk: 1, t: '火警鐘響', real: '火警鐘誤鳴', k: 'smoke', o: {}, say: ['我哋大廈個火警鐘響咗。', '未見到有煙。', '保安上去睇緊，啲人企咗喺樓下。'] },
    bellreal: { c: 'fire', bl: ['tower'], home: 1, t: '火警鐘響', real: '大廈起火', k: 'tower', o: { f: 2, high: 1, v: [] }, say: ['我哋大廈個火警鐘響咗。', '聞到燒嘢味，走廊有煙！', '十幾樓有個住戶喺窗口揮手！'] },
    tower: { c: 'fire', bl: ['tower'], home: 1, t: '大廈起火', real: '高層大火', k: 'tower', o: { f: 5, high: 3, v: ['Y'] }, big: 1, say: ['大廈著火呀！好大火！', '燒緊幾層，不停有嘢跌落嚟！', '見到三個人喺高層窗口，仲有人困喺梯間！'] },
    row: { c: 'crime', home: 1, t: '有人爭執', real: '鄰居口角', k: 'ask', o: { need: 8 }, say: ['樓下有人嗌交呀，好嘈！', '一個大叔鬧緊保安。', '淨係鬧，未有郁手。'] },
    brawl: { c: 'crime', at: ['com'], t: '有人爭執', real: '街頭打鬥', k: 'brawl', o: { n: 4, v: ['Y', 'G'] }, say: ['樓下有人嗌交呀，好嘈！', '打起上嚟喇！有四個人！', '有人攞住玻璃樽，有兩個受咗傷！'] },
    rob: { c: 'crime', bl: ['shop'], at: ['com'], t: '舖頭求助', real: '械劫案', k: 'rob', o: { v: ['Y'] }, say: ['我哋舖頭出咗事，快啲嚟！', '有兩個人蒙住面，攞住刀！', '店員俾佢哋斬親，佢哋仲喺度！'] },
    theft: { c: 'crime', bl: ['shop'], at: ['com'], t: '舖頭求助', real: '高買', k: 'brawl', o: { n: 1, v: [] }, say: ['我哋舖頭出咗事，快啲嚟！', '捉到個人偷嘢。', '保安睇住佢，佢冇反抗。'] },
    dom: { c: 'crime', bl: ['tower'], home: 1, t: '有人爭執', real: '家庭糾紛', k: 'ask', no: 2, o: { need: 14, men: 2, v: ['G'] }, say: ['隔離屋嗌交嗌到拆天！', '聽到掟嘢，有細路喊。', '太太話隻手損咗，兩公婆都唔肯停口。'] },
    noise: { c: 'crime', bl: ['tower'], home: 1, sky: ['night'], t: '噪音投訴', real: '通宵打麻雀', k: 'ask', o: { need: 6 }, say: ['樓上嘈到我瞓唔到！', '好似係打麻雀。', '拍過門，佢哋唔理我。'] },
    rowdy: { c: 'crime', eat: 1, bl: ['shop'], at: ['com'], t: '有人鬧事', real: '食客唔肯找數', k: 'ask', o: { need: 8 }, say: ['我間餐廳有人鬧事！', '佢話嘢食有問題，唔肯找數。', '淨係拍枱，冇郁手。'] },
    drunk: { c: 'crime', at: ['com'], sky: ['night', 'dusk'], t: '有人鬧事', real: '醉酒鬧事', k: 'brawl', o: { n: 1, v: ['G'] }, say: ['有個醉漢喺度鬧事！', '佢掟酒樽，嚇到啲人走晒。', '得佢一個，自己跌損咗隻手。'] },
    mob: { c: 'crime', at: ['com'], t: '有人鬧事', real: '聚眾毆鬥', k: 'brawl', o: { n: 6, v: ['Y', 'Y'] }, say: ['有班人喺度鬧事！', '兩幫人打埋一齊，有五六個！', '有人攞住鐵通，兩個瞓咗喺地！'] },
    upset: { c: 'crime', t: '有人情緒激動', real: '失業漢情緒激動', k: 'ask', o: { need: 10 }, say: ['街口有個男人好激動。', '佢喊住大叫，話冇晒份工。', '冇受傷，佢淨係想搵人傾。'] },
    psych: { c: 'crime', t: '有人情緒激動', real: '精神病發', k: 'ask', o: { need: 11, calm: 1 }, say: ['街口有個人好激動！', '佢話有人跟蹤佢，好驚。', '屋企人話佢有精神病，停咗藥，要睇醫生。'] },
    psych2: { c: 'crime', t: '有人情緒激動', real: '精神病發，手持硬物', k: 'ask', o: { need: 20, men: 2, calm: 1 }, say: ['有個人好激動，大家唔敢行近！', '佢揸住支鐵通，叫人唔好埋嚟。', '佢阿媽話佢精神病發，求你哋慢慢勸佢！'] },
    lost: { c: 'crime', t: '有長者迷路', real: '認知障礙症長者走失', k: 'ask', o: { need: 7 }, say: ['有個婆婆喺街行嚟行去。', '佢唔記得自己住邊。', '冇受傷，精神都好。'] },
    lostfall: { c: 'crime', t: '有長者迷路', real: '走失長者跌傷', k: 'ask', o: { need: 6, v: ['Y'] }, say: ['有個伯伯喺街行嚟行去。', '佢唔記得自己住邊。', '佢額頭流血，好似跌過，企唔穩。'] },
    suspno: { c: 'crime', home: 1, t: '有人形跡可疑', real: '等人嘅街坊', k: 'ask', o: { need: 5 }, say: ['樓下有個人望嚟望去，好可疑。', '佢企咗成個鐘。', '而家攞咗部電話出嚟，好似等緊人。'] },
    susp: { c: 'crime', bl: ['shop'], at: ['com'], t: '有人形跡可疑', real: '爆竊案', k: 'rob', o: { v: [] }, say: ['樓下有兩個人好可疑。', '佢哋喺度撬舖頭道閘！', '入咗去喇，孭住個大袋！'] },
    lift: { c: 'special', bl: ['tower'], risk: 1, t: '有人被困', real: '困𨋢', k: 'lift', o: { n: 2 }, say: ['有人困咗喺𨋢入面！', '入面有兩個人，識應我哋。', '佢哋話冇受傷，不過好焗。'] },
    works: { c: 'special', t: '有人被困', real: '地盤倒塌', k: 'crane', o: {}, big: 1, say: ['地盤有人被困呀！', '成堆鐵冧晒落嚟！', '起碼四個工友壓住咗，隔離仲有人受傷！'] },
    treefall: { c: 'special', at: ['green'], sky: ['storm'], t: '塌樹', real: '塌樹阻路', k: 'tree', o: { v: [] }, say: ['有棵大樹冧咗！', '橫晒喺馬路，車過唔到。', '冇人受傷。'] },
    treehit: { c: 'special', at: ['green'], sky: ['storm'], t: '塌樹', real: '塌樹壓人', k: 'tree', o: { v: ['R'] }, say: ['有棵大樹冧咗！', '壓住咗個途人！', '佢仲有知覺，但係出唔到嚟！'] },
    smell: { c: 'special', bl: ['shop'], home: 1, t: '有煤氣味', real: '煤氣未熄好', k: 'smoke', o: {}, say: ['我哋呢層有煤氣味。', '味道好淡，開咗窗。', '原來隔離個爐頭冇熄好。'] },
    gas: { c: 'special', bl: ['shop'], home: 1, t: '有煤氣味', real: '煤氣洩漏', k: 'gas', o: {}, hot: 1, say: ['條街有煤氣味。', '味道好濃，聽到嘶嘶聲！', '有人頭暈坐低咗，好驚會爆！'] },
    drown: { c: 'special', t: '有人墮水', real: '有人墮水', k: 'drown', o: {}, hot: 1, say: ['有人跌咗落水！', '佢揸住條繩，好攰。', '佢就快撐唔住喇！'] },
    slide: { c: 'special', at: ['hill'], sky: ['storm'], t: '山泥傾瀉', real: '山泥傾瀉', k: 'slide', o: {}, big: 1, say: ['山泥沖咗落馬路！', '有車俾泥埋咗一半！', '有三個人被埋住！'] },
    petrol: { c: 'fire', t: '油站起火', real: '油站爆炸', k: 'petrol', o: {}, big: 1, say: ['油站爆炸呀！', '燒到好高，好多人瞓喺地下！', '起碼六個傷者，仲有油漏緊出嚟！'] },
    bus: { c: 'traffic', at: ['main'], t: '巴士意外', real: '巴士翻側', k: 'bus', o: {}, big: 1, say: ['架巴士反咗呀！', '車上面好多人！', '有三個夾住，其他喺路邊，起碼九個傷者！'] }
  },
  // 節奏：slow＝所有來電間隔同劇情時間嘅倍數（2＝慢一半）；wait＝最多幾多單未派車，夠數就唔會再有新電話
  pace: { slow: 2.3, dur: 1.6, wait: l => l < 9 ? 1 : 2, think: .3 },
  // 難度：hard＝傷者惡化同火勢（第 1 更起，每更加 step），drive＝車速，trust＝開更信心，loss＝信心跌幅倍數，star＝3 星／2 星分數
  ease: { hard: .6, step: .022, drive: 1.18, trust: 80, loss: .6, star: [76, 60] },
  /* 地區分類，用路名認。ind＝工業區（工業意外、工廈火警、貨車意外多啲），com＝商業區（舖頭、食肆、人多嘅意外多啲），
     hill＝山邊路（山泥傾瀉只會喺呢度出）。label＝地圖上寫嘅名 [名, 用邊條路定位]。 */
  zone: {
    tm: { ind: ['河田街', '青楊街', '石排頭路', '石排頭徑', '河旺街', '建發里', '震寰路'], com: ['屯門鄉事會路', '屯盛街', '青山公路・新墟段', '屯興路', '三聖街', '新和里'], hill: ['楊景路', '楊青路', '田景路', '良運街', '青山公路・嶺南段', '龍門路'], label: [['屯門工業區', '河田街']] },
    st: { ind: ['火炭路', '源順圍', '協欣街', '豐順街', '得利街'], com: ['沙田正街', '沙田鄉事會路', '插桅杆街', '大涌橋路', '百利街'], hill: ['道風山路', '大埔公路・沙田段', '青沙公路', '城門隧道公路', '銅鑼灣山路', '紅梅谷路', '水泉坳街', '獅子山隧道公路'], label: [['火炭工業區', '火炭路'], ['小瀝源工業區', '源順圍']] },
    yl: { ind: ['屏廈路', '朗天路'], com: ['元朗大馬路', '鳳翔路', '東堤街', '擊壤路', '天秀路'], hill: [], label: [['屏廈路貨倉區', '屏廈路']] }
  },
  /* 版圖：每間局站去到邊一步開（at）、基本車隊（v）、之後自動加嘅車（add：[邊一步, 車種]）。k＝F／A／P 加地圖上次序。 */
  terr: {
    tm: [{ k: 'A0', at: 1, v: ['amb', 'amb'], add: [[1.4, 'moto'], [4.2, 'amb'], [6.6, 'mctc']] }, { k: 'F0', at: 2, v: ['pump'], add: [[2.4, 'lru'], [4.4, 'pump'], [5.3, 'rescue'], [6.2, 'ladder'], [6.7, 'hp']] }, { k: 'P0', at: 3, v: ['car', 'car'], add: [[4.6, 'car'], [6.5, 'van']] }, { k: 'A1', at: 4, v: ['amb', 'amb'], add: [[6.4, 'amb'], [6.75, 'amb']] }, { k: 'F2', at: 5, v: ['pump'], add: [[6.3, 'pump'], [6.8, 'lru']] }, { k: 'F1', at: 6, v: ['pump', 'pump'] }],
    yl: [{ k: 'A0', at: 7, v: ['amb', 'amb', 'moto'], add: [[7.6, 'amb']] }, { k: 'F0', at: 7.2, v: ['pump'], add: [[7.4, 'lru'], [8.6, 'pump'], [9.3, 'ladder']] }, { k: 'P0', at: 7.5, v: ['car', 'car'], add: [[8.4, 'car']] }, { k: 'A2', at: 8, v: ['amb', 'moto'], add: [[8.5, 'amb'], [10.5, 'amb']] }, { k: 'F2', at: 8.2, v: ['pump'], add: [[8.7, 'rescue'], [10.6, 'pump']] }, { k: 'P1', at: 9, v: ['car', 'car'], add: [[9.5, 'van']] }, { k: 'A1', at: 10, v: ['amb'] }, { k: 'F1', at: 10, v: ['pump'] }],
    st: [{ k: 'A0', at: 11, v: ['amb', 'amb'], add: [[11.6, 'amb'], [12.5, 'amb'], [14.2, 'mctc']] }, { k: 'F0', at: 11.2, v: ['pump'], add: [[11.5, 'lru'], [12.4, 'pump'], [14.1, 'hp']] }, { k: 'P0', at: 11.4, v: ['car', 'car'], add: [[11.8, 'car'], [13.5, 'car'], [14.4, 'van']] }, { k: 'A1', at: 12, v: ['amb', 'amb'], add: [[14.3, 'amb']] }, { k: 'F1', at: 12.2, v: ['pump'], add: [[12.6, 'rescue'], [14, 'ladder']] }, { k: 'F2', at: 13, v: ['pump', 'pump'], add: [[15, 'pump']] }, { k: 'A2', at: 13.3, v: ['amb', 'amb'], add: [[15, 'amb']] }]
  },
  // 關＝版圖。at 嘅整數部分＝階段（levels 第幾項），小數＝階段入面第幾樣解鎖
  maps: [{ id: 'tm', n: '屯門' }, { id: 'yl', n: '天水圍・元朗' }, { id: 'st', n: '沙田' }],
  // 大考驗：去到呢步就出大型災難，處理完先繼續開發；每關最後一個過咗就通關
  boss: { tm: [[5.9, 'slide'], [6.9, 'petrol']], yl: [[8.9, 'works'], [10.9, 'bus']], st: [[12.9, 'slide'], [13.9, 'works'], [14.9, 'tower'], [15.9, 'bus']] },
  // 開發分：一次過派啱、準時、其餘；need＝開下一樣要幾多分
  dev: { exact: 3, good: 2, other: 1, need: at => at < 3 ? 4 : at < 7 ? 5 : 6 },
  feat: { noise: ['追問', 'phone', '報案人有時講唔清楚，或者報大數。撳「追問」用少少時間換真相。'], chain: ['連鎖事件', 'warn', '車禍冇人封路會再撞，火遲咗會蔓延。個案卡會寫明有風險。'], hosp: ['揀醫院', 'hosp', '急症室會爆滿。撳送院中嘅救護車，可以改送另一間。'], prank: ['識別惡作劇', 'phone', '有啲電話係整蠱。追問之後確定冇事，就撳「唔派車」。'], event: ['突發狀況', 'warn', '封路、壞車、大型活動會打亂部署，記得頂更補位。'], ask: ['現場請示', 'talk', '現場隊長遇到兩難，會問你點做。兩個選擇各有代價，睇成功機會同現場情況決定。'], chase: ['飛車追捕', 'car', '賊車會喺真實街道逃走。睇住紅色路線，派前面嘅警車兜截，唔好淨係喺後面追。'] },
  // 局站覆蓋範圍：未開齊局之前，個案只會喺已開局站附近出現
  cover: 1250,
  // 新玩法喺第幾更開始出現
  at: { noise: 3.4, prank: 5.5, hosp: 4.8, chain: 3.7, event: 5.7, event2: 8, ask: 1.6, chase: 5.1 },
  // 疲勞：現場每秒加、路上每秒加、局站每秒減；過咗 tired 就慢手慢腳
  fat: { scene: 1.05, go: .3, rest: 2, tired: 70 },
  xp: { work: .12, drive: .05 },
  /* 車輛柴級：每部車自己升。need＝要出勤幾多次，cost＝車價幾多倍，sp＝三柴專長 */
  chev: { n: ['標準', '兩柴', '三柴'], need: [4, 12], cost: [.5, .9], d: '行車快 5%，工作快 12%，冇咁易攰', sp: { amb: '到院交收快一半', moto: '急救再快 25%', mctc: '全場急救再快三成', pump: '水缸大一半', lru: '破拆再快三成', rescue: '破拆再快三成', ladder: '升梯快四成', hp: '升台快四成', car: '拘捕同調停再快三成', van: '拘捕同調停再快三成' } },
  /* 車隊編制：st＝每間局站最多幾多部，map＝每區最多幾多部，pre＝要先有咩車（同一間局站），preM＝同一區要先有 */
  fleet: { st: { moto: 1, mctc: 1, lru: 1, rescue: 1, ladder: 1, hp: 1, van: 2, pump: 3, car: 4 }, map: { mctc: 1, rescue: 2, hp: 2 }, pre: { mctc: ['amb', 3], van: ['car', 2], lru: ['pump', 1], ladder: ['pump', 1] }, preM: { rescue: ['lru', 1], hp: ['ladder', 1] } },
  rank: [[0, '見習調派員'], [120, '調派員'], [350, '高級調派員'], [700, '調派主任'], [1200, '高級調派主任'], [1900, '總調派主任'], [2800, '999 指揮官']],
  names: [['陳', '李', '張', '黃', '何', '林', '吳', '梁', '鄭', '劉', '周', '鄧', '馮', '曾', '郭', '葉', '蔡', '蘇'], ['志明', '家豪', '偉文', '嘉欣', '子軒', '詠儀', '俊傑', '美玲', '國強', '曉彤', '浩然', '淑芬', '永康', '慧敏', '文龍', '穎琪', '振邦', '佩珊', '耀華', '思敏', '啟宏', '樂怡']],
  // 急症室：outside＝跨區醫院，路程長但通常唔使等
  outside: { tm: '博愛醫院', st: '那打素醫院', yl: '屯門醫院' },
  // 報案人講唔清楚／報大數；要「追問」先知真相
  vague: ['喂？喂？好嘈呀，聽唔清楚…', '信號好差…斷斷續續…', '佢好慌，講嚟講去都唔清楚。'],
  exag: ['死喇死喇，成條街都係傷者呀！', '最少有十幾個人呀，派多啲車嚟！', '爆炸咁大鑊呀，全部人嚟晒啦！'],
  // 收更後嘅後續故事
  after: {
    arrest: ['心臟停頓嘅伯伯行得返出院，佢個女寫咗封感謝信俾總台。', '嗰位心臟停頓嘅先生今日醒返，話想親口多謝你哋。'], chest: ['胸口痛嗰位爸爸通咗波仔，醫生話遲少少就好大件事。'], flat: ['火場救出嘅兩位街坊，今日喺社區中心同消防員影咗張合照。'], tower: ['大廈居民喺大堂掛咗幅橫額：多謝你哋。'], trapped: ['被困司機保得住隻腳，話之後會慢慢揸。'], drown: ['墮水嗰位先生買咗救生衣，仲上咗水上安全班。'], psych: ['情緒激動嗰位街坊返去覆診，屋企人話佢瞓得好返。'], psych2: ['阿媽打嚟多謝你哋肯慢慢勸，冇人受傷。'], bus: ['巴士乘客自發寫咗張大大張嘅感謝卡，貼咗喺總台。'], petrol: ['油站附近街坊話，嗰日仲有車守住後面，先救到隔籬嗰個。'], slide: ['山邊屋主話，好彩你哋嚟得快。'], lost: ['走失婆婆返到屋企，家人幫佢整咗條寫住電話嘅手繩。'], food: ['幾個學生第二日就返到學校，仲畫咗架救護車送俾你。'], indhand: ['工人隻手保得住，工廠加裝咗安全掣。'],
    lost_: '有一位傷者救唔返。同事收更後坐咗一陣，話下次大家再快啲。', late_: '有街坊寫信話等得耐咗，希望附近可以長期有車守住。', over_: '同事提你：大隊人馬走晒去一單，後面嗰單就冇人接。'
  },
  ach: [
    { id: 'first', n: '開工大吉', d: '處理好第一單', f: r => r.cases > 0 }, { id: 'three', n: '調派大師', d: '用 3 星通過一關，或者每日一更攞 3 星', f: r => r.stars === 3 }, { id: 'exact', n: '百發百中', d: '今次當值全部一次過派啱（最少 8 單）', m: 500, f: r => r.cases > 7 && r.exact === r.cases }, { id: 'noover', n: '精打細算', d: '今次當值冇派多過一部車（最少 10 單）', m: 300, f: (r, G) => r.cases > 9 && !G.st.over }, { id: 'zero', n: '一個都不能少', d: '今次當值救齊 10 個傷者', m: 300, f: r => r.saved > 9 && !r.lost }, { id: 'ontime', n: '分秒必爭', d: '今次當值全部準時（最少 10 單）', m: 300, f: r => r.cases > 9 && r.ont === r.cases }, { id: 'big', n: '臨危不亂', d: '處理大型災難而冇人失救', m: 500, f: (r, G) => G.incidents.some(i => i.sc.big && i.done && !i.lostN) }, { id: 'prank', n: '識破惡作劇', d: '唔派車就收咗惡作劇電話線', f: (r, G) => G.st.prank > 0 }, { id: 'streak', n: '手風順', d: '連續 8 單成功', m: 300, f: r => r.best > 7 },
    { id: 'save100', n: '百人之恩', d: '總共救返 100 人', m: 600, f: (r, G, p) => p.tot.saved >= 100 }, { id: 'case200', n: '二百單', d: '總共處理 200 單', m: 800, f: (r, G, p) => p.tot.cases >= 200 }, { id: 'vet', n: '三柴座駕', d: '有一部車升到三柴', m: 400, f: (r, G, p, B) => Object.values(p.vl || {}).some(x => x > 1) }, { id: 'tm', n: '屯門之主', d: '屯門所有局站開齊', m: 400, f: (r, G, p, B) => B.reach() >= 6 }, { id: 'yl', n: '新界西北之主', d: '天水圍同元朗所有局站開齊', m: 600, f: (r, G, p, B) => B.reach() >= 10 }, { id: 'st', n: '沙田之主', d: '沙田所有局站開齊', m: 800, f: (r, G, p, B) => B.reach() >= 13.3 }, { id: 'day3', n: '日日開工', d: '連續三日玩每日一更', m: 500, f: (r, G, p) => p.daily.run >= 3 }, { id: 'end12', n: '通宵達旦', d: '無盡更捱過 6 個鐘', m: 600, f: (r, G) => G.mode === 'end' && r.hours >= 6 }, { id: 'goal10', n: '說到做到', d: '完成 10 個更次目標', m: 500, f: (r, G, p) => p.dt.g >= 10 }, { id: 'chase5', n: '天網恢恢', d: '截停 5 架賊車', m: 600, f: (r, G, p) => p.dt.ch >= 5 }, { id: 'cards', n: '調兵遣將', d: '用過 12 款部署卡', m: 700, f: (r, G, p) => Object.keys(p.dt.c).length >= 12 }, { id: 'book', n: '見多識廣', d: '圖鑑收集 35 款個案', m: 800, f: (r, G, p) => Object.keys(p.book).length >= 35 }
  ],
  // 更次：pool＝隨機個案比重（冇相應局站嘅個案會自動抽走），set＝固定劇情 [秒, 個案]，gap＝來電間隔由疏到密
  levels: [
    { n: '教學更', pl: '屯門', tut: 1, map: 'tm', sky: 'day', pay: 300, d: '三單 call，學識睇資料、揀局站、派車。', st: { F: [['pump', 'pump'], ['pump'], ['pump']], A: [['amb', 'amb', 'amb'], ['amb', 'amb']], P: [['car', 'car']] }, pool: {}, set: [], dur: 0 },
    { n: '開張第一日', pl: '屯門', map: 'tm', sky: 'day', pay: 400, dur: 95, gap: [17, 14], d: '得一間屯門救護站。聽清楚邊單急，邊單唔急。', nw: ['moto'], pool: { fall: 3, scratch: 2, faint: 3, arrest: 2, fever: 2, chest: 2, forklift: 1 }, set: [[3, 'fall'], [30, 'faint'], [58, 'arrest']] },
    { n: '有消防喇', pl: '屯門', map: 'tm', sky: 'day', pay: 500, dur: 110, gap: [17, 13], d: '屯門消防局加入。邊單要消防、邊單要救護，你話事。', nw: ['lru'], pool: { fall: 2, faint: 2, arrest: 2, chest: 1, scratch: 1, burnt: 3, kitchen: 3, bin: 3, bell: 2, lift: 1, smell: 1 }, set: [[3, 'bin'], [26, 'kitchen'], [60, 'arrest']] },
    { n: '三隊齊人', pl: '屯門', map: 'tm', sky: 'day', pay: 600, dur: 120, gap: [17, 12], d: '屯門警署開咗。交通意外要三隊夾手。', pool: { row: 2, lost: 2, theft: 2, bump: 3, crash: 3, trapped: 2, fall: 1, faint: 2, arrest: 1, kitchen: 2, burnt: 1, forklift: 1, upset: 1 }, set: [[3, 'bump'], [24, 'trapped'], [70, 'row']] },
    { n: '青山灣開站', pl: '屯門', map: 'tm', sky: 'dusk', pay: 700, dur: 135, gap: [16, 12], d: '南面多咗間救護站。守住兩頭，唔好全部車走晒去一邊。', nw: ['van'], pool: { psych: 2, dom: 1, drunk: 1, fall: 2, faint: 2, arrest: 3, chest: 2, crash: 2, moto: 1, burnt: 3, kitchen: 2, flat: 2, bell: 2, brawl: 1, food: 1 }, set: [[3, 'burnt'], [22, 'flat'], [62, 'psych'], [90, 'arrest']] },
    { n: '風雨交加', pl: '屯門', map: 'tm', sky: 'storm', pay: 850, dur: 145, gap: [16, 12], d: '虎地消防局加入。塌樹封路，遠水救唔到近火。', nw: ['rescue'], pool: { treefall: 4, treehit: 3, drown: 1, trapped: 2, bump: 2, lift: 3, fall: 2, arrest: 2, chest: 1, lostfall: 1, kitchen: 1 }, set: [[3, 'treefall'], [20, 'treehit'], [70, 'slide']] },
    { n: '屯門齊隊', pl: '屯門', map: 'tm', sky: 'dusk', pay: 1100, dur: 155, gap: [17, 12], d: '青山灣消防局開咗，成個屯門歸你管。', nw: ['ladder', 'mctc'], big: 1, pool: { indhand: 1, forklift: 1, drunk: 1, psych: 1, suspno: 1, fall: 2, faint: 3, arrest: 3, chest: 2, bump: 2, crash: 2, burnt: 2, row: 1 }, set: [[3, 'fall'], [22, 'petrol'], [58, 'arrest'], [98, 'crash']] },
    { n: '天水圍開站', pl: '天水圍・元朗', map: 'yl', sky: 'dusk', pay: 900, dur: 140, gap: [16, 12], d: '新區由一間天水圍救護站開始。之前買落嘅訓練跟住你。', pool: { indfire: 1, forklift: 1, dom: 2, psych: 2, noise: 1, burnt: 4, kitchen: 4, flat: 3, bin: 2, bell: 3, carfire: 1, fall: 2, arrest: 2, faint: 1, fever: 1 }, set: [[3, 'burnt'], [20, 'flat'], [72, 'bell']] },
    { n: '入元朗', pl: '天水圍・元朗', map: 'yl', sky: 'day', pay: 1000, dur: 150, gap: [15, 11], d: '擴展到元朗。工業意外開始多。', pool: { indhand: 2, forklift: 2, indfire: 1, chem: 1, fall: 2, faint: 2, arrest: 2, chest: 1, crash: 2, trapped: 2, bump: 2, carfire: 1, kitchen: 2, lost: 1, food: 1, theft: 1 }, set: [[3, 'forklift'], [22, 'indhand'], [70, 'food']] },
    { n: '夜市風雲', pl: '天水圍・元朗', map: 'yl', sky: 'night', pay: 1150, dur: 160, gap: [15, 11], d: '元朗警署開咗。嗌交定打鬥？情緒激動定精神病發？', pool: { indfire: 1, drunk: 3, rowdy: 2, mob: 2, psych: 2, psych2: 1, suspno: 2, susp: 2, dom: 1, row: 4, brawl: 4, rob: 3, theft: 3, crash: 2, moto: 2, arrest: 2, faint: 2, kitchen: 1, bump: 1 }, set: [[3, 'row'], [18, 'brawl'], [45, 'psych'], [70, 'rob'], [100, 'mob']] },
    { n: '煤氣疑雲', pl: '天水圍・元朗', map: 'yl', sky: 'dusk', pay: 1300, dur: 165, gap: [14, 10.5], d: '流浮山消防局暨救護站加入，新界西北齊隊。有煤氣味，可能冇事，亦可能會爆。', pool: { chem: 2, indhand: 1, upset: 2, psych: 2, dom: 1, lost: 1, smell: 4, gas: 3, burnt: 2, flat: 2, bell: 3, bellreal: 2, food: 2, arrest: 2, faint: 2, lift: 2 }, set: [[3, 'smell'], [20, 'gas'], [72, 'bellreal'], [110, 'chem']] },
    { n: '繁忙沙田', pl: '沙田', map: 'st', sky: 'day', pay: 1200, dur: 150, gap: [15, 11], d: '第三區由沙田救護站開始。返工時間撞車有大有細。', pool: { indhand: 2, forklift: 2, rowdy: 1, lostfall: 1, upset: 1, fall: 2, faint: 2, arrest: 2, chest: 2, bump: 3, crash: 3, trapped: 3, moto: 2, steam: 2, scratch: 1 }, set: [[3, 'bump'], [22, 'trapped'], [64, 'crash'], [67, 'arrest']] },
    { n: '十號風球', pl: '沙田', map: 'st', sky: 'storm', pay: 1400, dur: 165, gap: [14, 10.5], d: '擴展到田心。塌樹、墮水、山泥傾瀉一齊嚟。', pool: { indhand: 1, lostfall: 1, psych: 1, treefall: 4, treehit: 3, drown: 2, trapped: 2, bump: 2, lift: 3, fall: 2, arrest: 2, chest: 1 }, set: [[3, 'treefall'], [18, 'treehit'], [70, 'slide']] },
    { n: '東面擴展', pl: '沙田', map: 'st', sky: 'day', pay: 1600, dur: 175, gap: [15, 10.5], d: '小瀝源同馬鞍山加入，沙田齊隊。留意石門地盤。', big: 1, pool: { forklift: 1, lostfall: 1, psych: 1, fall: 2, scratch: 2, faint: 3, arrest: 2, chest: 2, bump: 2, lift: 1, kitchen: 1, theft: 1 }, set: [[3, 'bump'], [24, 'works'], [64, 'chest'], [104, 'trapped']] },
    { n: '五級大火', pl: '沙田', map: 'st', sky: 'night', pay: 1900, dur: 185, gap: [15, 10], d: '全部泵車去曬大火，其他火警點算？', nw: ['hp'], big: 1, pool: { indfire: 1, chem: 1, drunk: 2, psych2: 2, rowdy: 1, susp: 1, burnt: 3, kitchen: 3, bell: 3, bin: 2, arrest: 2, faint: 2, row: 2, brawl: 2, crash: 1 }, set: [[3, 'bell'], [18, 'tower'], [62, 'kitchen'], [108, 'flat']] },
    { n: '最長一夜', pl: '沙田', map: 'st', sky: 'storm', pay: 2600, dur: 240, gap: [14, 9], d: '全城告急。捱過最後一單大車禍，沙田就通關。', big: 1, pool: { indhand: 1, indfire: 1, mob: 1, psych: 2, psych2: 1, dom: 1, susp: 1, faint: 3, arrest: 3, chest: 2, food: 2, bump: 2, trapped: 3, burnt: 2, flat: 2, row: 2, brawl: 2, smell: 2, gas: 1, drown: 1, treehit: 1 }, set: [[3, 'faint'], [25, 'works'], [75, 'gas'], [130, 'bus'], [185, 'bellreal']] }
  ]
};
if (typeof module !== 'undefined') { module.exports = Data; global.Data = Data; require('./cases.js'); }
