/* 模組：更多個案。參考消防處年報（特別服務：困𨋢、反鎖屋內／屋外、塌樹、攀山拯救、水浸、墮下、觸電、化學品洩漏、貨車翻側等）
   同警隊年報（爆竊、刑事毀壞、縱火、高空墮物、傷人、恐嚇、騙案、失蹤、交通罪行）嘅案件類別，情節全部虛構。
   格式同 Data.sc 一樣。from＝第幾階段開始出現，w＝比重，on＝只喺邊幾張地圖，o.wk＝撞車現場樣，o.sus＝額外疑犯人數。
   k:'haz' 係通用特別服務：o.h＝障礙物（flood 水浸、rope 山坡、scaf 棚架、cat 貓、jamf 夾住），o.need＝清理時間。 */
(() => {
  const M = {
    // ---------- 救護 ----------
    birth: { from: 1.4, w: 1, c: 'med', t: '有人肚痛', real: '孕婦作動', k: 'med', o: { v: ['Y'] }, say: ['我太太肚好痛呀！', '佢有咗九個月，穿咗羊水！', '我扶佢落咗樓下，快啲嚟！'] },
    belly: { from: 1.4, w: 1, c: 'med', t: '有人肚痛', real: '食滯肚痛', k: 'med', no: 1, o: { v: ['G'] }, say: ['我朋友肚好痛！', '佢頭先食咗三碗糖水。', '去完廁所好返好多喇。'] },
    stroke: { from: 1.4, w: 2, c: 'med', t: '有人唔舒服', real: '懷疑中風', k: 'med', o: { v: ['R'] }, say: ['我爺爺突然唔妥！', '佢塊面歪咗一邊，講嘢唔清楚。', '右手舉唔起，企都企唔到！'] },
    asthma: { from: 1.7, w: 1, c: 'med', t: '有人透唔到氣', real: '哮喘發作', k: 'med', o: { v: ['R'] }, say: ['我個女透唔到氣！', '佢有哮喘，噴咗藥都冇用。', '佢嘴唇開始發紫！'] },
    panic: { from: 1.7, w: 1, c: 'med', t: '有人透唔到氣', real: '過度換氣', k: 'med', no: 1, o: { v: ['G'] }, say: ['我同事話透唔到氣！', '佢考完試好緊張，唞得好快。', '坐低慢慢唞，而家好返啲。'] },
    seizure: { from: 2, w: 1, c: 'med', t: '有人暈倒', real: '癲癇發作', k: 'med', o: { v: ['Y'] }, say: ['有個男仔暈低咗！', '佢成身抽搐，郁個不停！', '停返喇，但係仲未清醒。'] },
    sugar: { from: 2, w: 1, c: 'med', t: '有人暈倒', real: '血糖過低', k: 'med', o: { v: ['Y'] }, say: ['有個阿叔企唔穩暈低！', '佢出好多冷汗，答非所問。', '佢袋入面有糖尿病嘅咭。'] },
    choke: { from: 3, w: 1, c: 'med', eat: 1, bl: ['shop'], at: ['com'], t: '食客出事', real: '食物鯁喉', k: 'med', o: { v: ['R'] }, hot: 1, say: ['我間餐廳有客人出事！', '佢鯁住咗，出唔到聲！', '塊面紫晒，快啲呀！'] },
    allergy: { from: 4, w: 1, c: 'med', eat: 1, bl: ['shop'], at: ['com'], t: '食客出事', real: '嚴重食物敏感', k: 'med', o: { v: ['R'] }, say: ['有個客人食完嘢好唔妥！', '佢塊面腫晒，成身起紅疹。', '佢話喉嚨好似收窄咗！'] },
    burn: { from: 3, w: 1, c: 'med', eat: 1, bl: ['shop'], at: ['com'], t: '食客出事', real: '熱湯淥傷', k: 'med', o: { v: ['Y'] }, say: ['餐廳有人受傷！', '成煲熱湯倒瀉咗落佢隻腳。', '起晒水泡，我哋沖緊凍水。'] },
    heat: { from: 1.7, w: 1, c: 'med', at: ['green'], sky: ['day'], t: '有人暈倒', real: '中暑', k: 'med', o: { v: ['Y'] }, say: ['公園有個清潔姐姐暈低！', '佢曬咗成朝，身好熱。', '佢識應人，但係好迷糊。'] },
    sport: { from: 1, w: 1, c: 'med', at: ['green'], t: '有人跌親', real: '打波扭傷', k: 'med', o: { v: ['Y'] }, say: ['有人打波跌親！', '佢隻腳踭腫到好似個包。', '掂都唔掂得，行唔到。'] },
    nose: { from: 1, w: 1, c: 'med', t: '有人流血', real: '流鼻血', k: 'med', no: 1, o: { v: ['G'] }, say: ['有個細路流好多血！', '係流鼻血，捏住鼻緊。', '開始止到，佢仲想去玩。'] },
    glass: { from: 1.4, w: 1, c: 'med', t: '有人流血', real: '玻璃割傷', k: 'med', o: { v: ['Y'] }, say: ['有人流好多血！', '佢搬玻璃整穿咗，割親手臂。', '用毛巾包住，仲未止到。'] },
    bees: { from: 4, w: 1, c: 'med', at: ['green', 'hill'], sky: ['day', 'dusk'], t: '有人俾蟲咬', real: '多人遭蜂螫', k: 'med', o: { v: ['Y', 'G', 'G'] }, say: ['有班人俾蜂針呀！', '三個人，走咗出嚟路邊。', '有一個開始頭暈，其他兩個淨係痛。'] },
    // ---------- 消防同特別服務 ----------
    lockin: { from: 2, w: 2, c: 'special', bl: ['tower'], home: 1, t: '門打唔開', real: '小童反鎖屋內', k: 'lift', o: { n: 1 }, say: ['我入唔到屋呀！', '個細路喺入面，佢反鎖咗道門。', '佢喺度喊，不過冇事。'] },
    lockfall: { from: 2.4, w: 2, c: 'special', bl: ['tower'], home: 1, t: '門打唔開', real: '獨居長者屋內跌倒', k: 'kitchen', o: { f: 0, v: ['Y'] }, say: ['隔離婆婆冇應門！', '聽到佢喺入面嗌痛。', '道門鎖住，我哋入唔到去！'] },
    liftsick: { from: 3, w: 1, c: 'special', bl: ['tower'], risk: 1, t: '有人被困', real: '困𨋢，有人不適', k: 'lift', o: { n: 2, v: ['Y'] }, say: ['有人困咗喺𨋢入面！', '入面有三個人。', '其中一個話好焗，開始透唔到氣！'] },
    finger: { from: 2.4, w: 1, c: 'special', t: '有人被困', real: '小童手指被夾', k: 'haz', o: { h: 'jamf', need: 7, v: ['G'] }, say: ['有個細路夾住咗呀！', '佢隻手指塞咗入欄杆窿，甩唔到。', '冇流血，淨係喊得好犀利。'] },
    cat: { from: 2, w: 1, c: 'special', at: ['green'], t: '動物求救', real: '貓咪被困樹上', k: 'haz', o: { h: 'cat', need: 9 }, say: ['有隻貓困咗喺樹上面！', '佢喺度叫咗成晚。', '好高，我哋掂唔到佢。'] },
    hike: { from: 5, w: 2, on: ['tm', 'st'], c: 'special', at: ['hill'], t: '山上有人求助', real: '行山人士跌傷', k: 'haz', o: { h: 'rope', need: 13, v: ['Y'] }, say: ['我哋行山，有朋友跌咗落斜坡！', '佢隻腳郁唔到，上唔返嚟。', '我哋喺山徑出口等緊！'] },
    hikelost: { from: 5, w: 1, on: ['tm', 'st'], c: 'special', at: ['hill'], t: '山上有人求助', real: '行山人士迷路', k: 'haz', o: { h: 'rope', need: 8 }, say: ['我哋行山行到唔識路！', '兩個人都冇受傷。', '見到條馬路，但係落唔到去。'] },
    flood: { from: 5, w: 3, c: 'special', sky: ['storm'], t: '街道水浸', real: '道路水浸', k: 'haz', o: { h: 'flood', need: 14, block: 1 }, say: ['條街浸晒水呀！', '水浸到膝頭，車都過唔到。', '冇人困住，但係愈嚟愈高。'] },
    floodcar: { from: 5, w: 2, c: 'special', sky: ['storm'], t: '街道水浸', real: '水浸困車', k: 'haz', o: { h: 'flood', need: 14, block: 1, wk: 'car', tr: ['Y'] }, say: ['條街浸晒水呀！', '有架車死咗火，司機出唔到嚟！', '水已經浸到車門！'] },
    scaf: { from: 6, w: 2, c: 'special', t: '棚架倒塌', real: '棚架倒塌，工人被困', k: 'haz', o: { h: 'scaf', need: 16, block: 1, v: ['Y'], tr: ['R'] }, say: ['外牆個棚冧咗落嚟！', '有工人俾竹枝壓住！', '仲有一個傷咗，坐咗喺隔離。'] },
    shock: { from: 6, w: 1, c: 'special', zone: 'ind', t: '工業意外', real: '工人觸電', k: 'haz', o: { h: 'jamf', need: 6, v: ['A'] }, hot: 1, say: ['有工人觸電呀！', '佢瞓咗喺地，冇反應！', '電掣未關，我哋唔敢掂佢！'] },
    recycle: { from: 6, w: 2, c: 'fire', zone: 'ind', t: '回收場冒煙', real: '回收場大火', k: 'kitchen', o: { f: 4, v: [] }, say: ['回收場有好大嚿黑煙！', '燒緊啲紙皮同膠，火愈嚟愈大！', '工人走晒出嚟。'] },
    battery: { from: 4, w: 2, c: 'fire', bl: ['tower', 'shop'], home: 1, t: '單位有煙', real: '充電池爆炸起火', k: 'kitchen', o: { f: 1, v: ['Y'] }, say: ['隔離單位有煙出嚟！', '頭先「嘭」一聲，有嘢爆！', '佢話架電動滑板車充電爆咗，仲有人喺入面！'] },
    electric: { from: 2.4, w: 1, c: 'fire', bl: ['tower', 'shop'], t: '電掣房有煙', real: '電掣房起火', k: 'kitchen', o: { f: 1, v: [] }, say: ['樓下電掣房有煙！', '見到火花，跟住起火！', '成幢大廈冇晒電，啲人落緊樓。'] },
    trip: { from: 2, w: 1, c: 'fire', bl: ['tower', 'shop'], t: '電掣房有煙', real: '電掣過熱', k: 'smoke', o: {}, say: ['樓下電掣房有陣燶味！', '見唔到火。', '管理員已經關咗總掣。'] },
    grass: { from: 5, w: 2, on: ['tm', 'st'], c: 'fire', at: ['hill'], sky: ['day', 'dusk', 'night'], t: '山邊有火', real: '山火', k: 'petrolx', o: { f: 3 }, say: ['山邊著咗火！', '啲草燒得好快，有風！', '未燒到屋，附近冇人。'] },
    co: { from: 6, w: 1, c: 'special', bl: ['tower'], home: 1, t: '有人暈倒', real: '一氧化碳中毒', k: 'kitchen', o: { f: 0, v: ['R', 'Y'] }, say: ['我姐姐屋企冇人聽電話！', '喺窗望到佢哋兩個瞓咗喺地！', '個熱水爐仲開住，窗閂晒！'] },
    seacar: { from: 6, w: 1, c: 'special', t: '有人墮水', real: '汽車衝落水', k: 'drown', o: { wk: 'sink' }, hot: 1, say: ['有架車衝咗落水！', '司機爬咗出嚟，喺水面嗌救命！', '佢就快冇力喇！'] },
    // ---------- 交通 ----------
    knock: { from: 3, w: 2, c: 'traffic', risk: 1, t: '車撞人', real: '行人被車撞倒', k: 'crash', o: { v: ['R'], wk: 'car' }, say: ['有車撞倒人呀！', '個行人瞓咗喺馬路。', '佢隻腳斷咗，流好多血！'] },
    brush: { from: 3, w: 1, c: 'traffic', risk: 1, t: '車撞人', real: '行人輕微擦撞', k: 'crash', no: 2, o: { v: ['G'], wk: 'car' }, say: ['有車撞倒人呀！', '個行人自己企返起身。', '佢話淨係手踭損咗少少。'] },
    drinkd: { from: 4, w: 2, c: 'traffic', at: ['main'], sky: ['night', 'dusk', 'storm'], t: '車撞欄杆', real: '懷疑醉駕', k: 'crash', o: { v: ['Y'], wk: 'car', sus: 1 }, say: ['有架車剷上咗欄杆！', '司機落咗車，行路打晒圈。', '佢身上好大陣酒味，乘客傷咗！'] },
    skid: { from: 3, w: 1, c: 'traffic', at: ['main'], t: '車撞欄杆', real: '自炒撞欄', k: 'crash', o: { v: [], wk: 'car', job: 1 }, say: ['有架車撞咗欄杆！', '司機話跣胎。', '佢冇受傷，不過架車擋晒條線。'] },
    lorry: { from: 5, w: 2, c: 'traffic', at: ['main'], t: '貨車意外', real: '貨車翻側', k: 'crash', o: { v: [], tr: ['R'], wk: 'lorry', job: 1 }, say: ['有架貨車反咗！', '司機夾住咗喺車頭。', '啲貨跌到周圍都係，條路塞死咗！'] },
    lrv: { from: 6, w: 1, on: ['tm', 'yl'], c: 'traffic', at: ['main'], t: '輕鐵意外', real: '輕鐵撞私家車', k: 'crash', o: { v: ['Y', 'Y'], tr: ['R'], wk: 'lrt' }, say: ['輕鐵撞咗架私家車！', '私家車司機夾住咗！', '車廂有兩個乘客跌傷！'] },
    race: { from: 9, w: 1, c: 'traffic', at: ['main'], sky: ['night'], t: '噪音投訴', real: '懷疑非法賽車', k: 'ask', o: { need: 9, men: 2 }, say: ['樓下啲車好嘈呀！', '有幾架跑車喺度轟油！', '佢哋停咗喺路邊，好似準備鬥車！'] },
    // ---------- 警察 ----------
    missing: { from: 3, w: 2, c: 'crime', t: '搵唔到人', real: '小童走失', k: 'ask', o: { need: 8 }, say: ['我個仔唔見咗呀！', '佢得五歲，著藍色衫。', '轉個身就唔見咗佢！'] },
    scam: { from: 3, w: 2, c: 'crime', at: ['com'], t: '懷疑受騙', real: '電話騙案', k: 'ask', o: { need: 9 }, say: ['我懷疑有個婆婆俾人呃！', '有人打俾佢扮官員，叫佢轉錢。', '佢急住入銀行，我哋拉住佢先！'] },
    drop: { from: 3, w: 1, c: 'crime', bl: ['tower'], home: 1, t: '高空墮物', real: '高空掟垃圾', k: 'ask', o: { need: 7 }, say: ['樓上有嘢跌落嚟！', '係一大袋垃圾，爆到周圍都係。', '好彩冇掟中人。'] },
    drophit: { from: 4, w: 2, c: 'crime', bl: ['tower'], home: 1, t: '高空墮物', real: '高空墮物傷人', k: 'ask', o: { need: 9, v: ['R'] }, say: ['樓上有嘢跌落嚟！', '掟中咗個途人個頭！', '佢流好多血，暈咗！'] },
    paint: { from: 3, w: 2, c: 'crime', bl: ['tower', 'shop'], home: 1, t: '有人搞破壞', real: '淋紅油刑事毀壞', k: 'ask', o: { need: 8 }, say: ['我屋企門口俾人搞破壞！', '淋咗成埲紅油，仲貼咗街招。', '啲人走咗，冇人受傷。'] },
    smash: { from: 4, w: 1, c: 'crime', at: ['com'], t: '有人搞破壞', real: '砸毀店舖玻璃', k: 'brawl', o: { n: 2, v: [] }, say: ['有人喺度搞破壞！', '兩個男人用鎚仔砸舖頭玻璃！', '佢哋仲喺度！'] },
    burgled: { from: 3, w: 2, c: 'crime', bl: ['tower'], home: 1, t: '懷疑爆竊', real: '返屋企發現被爆竊', k: 'ask', o: { need: 9 }, say: ['我屋企俾人入過嚟！', '啲櫃桶反晒，首飾冇晒。', '冇見到人，我企咗喺門口。'] },
    burgnow: { from: 5, w: 1, c: 'crime', bl: ['shop'], at: ['com'], sky: ['night', 'dusk', 'storm'], t: '懷疑爆竊', real: '賊人仍在舖內', k: 'rob', o: { v: [] }, say: ['隔離舖頭個閘俾人撬開咗！', '入面有電筒光，有人！', '兩個，搬緊啲貨出嚟！'] },
    gold: { from: 9, w: 1, c: 'crime', bl: ['shop'], at: ['com'], t: '舖頭求助', real: '金舖劫案', k: 'rob', o: { v: ['Y'], sus: 2 }, say: ['金舖俾人打劫呀！', '四個人，用鎚仔砸飾櫃！', '有個店員受傷！'] },
    arson: { from: 6, w: 2, c: 'crime', t: '有人放火', real: '縱火燒車', k: 'carfire', o: { sus: 1 }, say: ['有人放火呀！', '佢喺架車度淋油，著咗喇！', '有個人燒親，放火嗰個仲喺附近！'] },
    debt: { from: 5, w: 1, c: 'crime', home: 1, t: '有人爭執', real: '收數佬恐嚇', k: 'brawl', o: { n: 2, v: [] }, say: ['樓下有人嗌交呀，好嘈！', '兩個大漢圍住個男人，叫佢還錢。', '佢哋推撞佢，話要打佢！'] },
    snake: { from: 3, w: 1, c: 'crime', home: 1, t: '動物求助', real: '有蛇出沒', k: 'ask', o: { need: 7 }, say: ['有條蛇喺樓下！', '成條手臂咁長，匿咗喺花盆後面。', '冇人俾佢咬親，啲細路好驚。'] },
    boar: { from: 4, w: 1, on: ['tm', 'st'], c: 'crime', at: ['green', 'hill'], t: '動物求助', real: '野豬闖入民居', k: 'ask', o: { need: 8, men: 2 }, say: ['有隻野豬喺街行嚟行去！', '佢好大隻，反晒啲垃圾桶。', '啲人圍住影相，好危險！'] },
    dogbite: { from: 3, w: 1, c: 'crime', at: ['green'], t: '動物求助', real: '狗隻咬傷途人', k: 'ask', o: { need: 6, v: ['Y'] }, say: ['有隻狗咬人呀！', '個途人隻腳流血。', '狗主同佢嗌緊交！'] },
    bilk: { from: 5, w: 1, c: 'crime', at: ['com'], sky: ['night', 'dusk'], t: '的士司機求助', real: '乘客唔肯俾車費', k: 'ask', o: { need: 6 }, say: ['我係的士司機，有客搞事！', '佢話冇錢，唔肯落車。', '佢冇郁手，淨係坐喺度。'] },
    taxirob: { from: 9, w: 1, c: 'crime', at: ['com'], sky: ['night', 'dusk'], t: '的士司機求助', real: '的士司機遇劫', k: 'brawl', o: { n: 2, v: ['Y'] }, say: ['我係的士司機，救命！', '兩個客打劫我，打傷咗我！', '佢哋仲喺車隔離！'] }
  };
  M.grass.k = 'grass';
  // 飛車（唔入隨機個案池，由 Sim 每更安排）
  Object.assign(Data.sc, {
    chsteal: { c: 'crime', t: '偷車逃走', real: '偷車賊逃走', k: 'chase', o: {}, say: ['有人偷咗架車！', '佢衝燈，車速好快！'] },
    chdrunk: { c: 'crime', t: '衝過路障', real: '醉駕司機衝過路障', k: 'chase', o: {}, say: ['有架車唔肯停車受檢！', '佢左搖右擺，差啲撞到人！'] },
    chrob: { c: 'crime', t: '劫匪逃走', real: '劫匪駕車逃走', k: 'chase', o: {}, say: ['啲賊上咗架黑色車！', '佢哋向大路走緊！'] },
    chrace: { c: 'crime', t: '跑車拒捕', real: '非法賽車拒絕停車', k: 'chase', o: {}, say: ['有架跑車見到警車就走！', '好大聲引擎聲，快到睇唔清車牌！'] }
  });
  Object.assign(Data.sc, M);
  [8, 11, 13, 15].forEach(i => { Data.levels[i].pool.pile = 1; });
  // 按階段放入各更個案池
  Data.levels.forEach((l, i) => { if (!i) return; for (const id in M) { const c = M[id]; if (Math.floor(c.from) <= i && (!c.on || c.on.includes(l.map))) l.pool[id] = c.w; } });
  Object.assign(Data.after, { birth: ['嗰位太太平安生咗個女，改個花名叫「九仔」。'], stroke: ['中風嗰位爺爺送院及時，今日已經識自己攞筷子。'], choke: ['鯁喉嗰位客人返去餐廳，今次叫咗碗粥。'], cat: ['樹上嗰隻貓搵返主人，主人送咗張佢瞓覺嘅相過嚟。'], missing: ['走失嗰個細路返到屋企，仲話長大要做警察。'], scam: ['婆婆保住咗棺材本，仲喺屋邨教人防騙。'], hike: ['跌傷嗰位行山人士話，下次實會帶齊裝備。'] });
})();
