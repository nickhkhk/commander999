/* 模組：更次同部署卡（令隻 game 玩耐都有變化）。每 8 單一更：有目標、早中夜輪轉；交更時三揀一部署卡，影響下一更。
   純邏輯，冇畫面，Node 都行得。Sim 計數時睇 G.mod（倍數表），所以加新卡／新目標淨係改呢個檔。
   用法：Duty.begin(G, 存檔) → 每結一單 Duty.log(G, 個案) → Duty.sum(G) 出成績同三張卡 → Duty.next(G, 卡) 開下一更；Duty.save(G) 存檔。 */
const Duty = (() => {
  const NEED = 8, MOD = { spd: 1, loss: 1, pay: 1, decay: 1, fat: 1, gap: 1, pt: 1, luck: 0, fire: 1, hosp: 1, cp: 1, medic: 1, cordon: 0, hint: 0, heli: 0, strict: 0 };
  const CY = ['day', 'dusk', 'night'], SN = { day: '早更', dusk: '中更', night: '夜更', storm: '黑雨更' }, R = () => Math.random(), pick = a => a[Math.floor(R() * a.length)];
  /* y：a 普通、r 有得有失、g 金卡（完成目標先會出）。m＝倍數，f＝開更即刻做，add＝今更借調嘅車，sky＝今更天色，ok＝幾時先會出現 */
  const F = G => G.svc.F, P = G => G.svc.P, CARD = {
    green: { n: '綠燈先行', d: '所有車快一成二', i: 'light', y: 'a', m: { spd: 1.12 } },
    aider: { n: '社區急救班', d: '街坊識急救，傷者惡化慢三成', i: 'heart', y: 'a', m: { decay: .7 } },
    nurse: { n: '進階救護隊', d: '急救快兩成半', i: 'cross', y: 'a', m: { medic: 1.25 } },
    amb: { n: '借調救護車', d: '今更多一部救護車', i: 'cross', y: 'a', add: ['amb'] },
    pump: { n: '借調泵車', d: '今更多一部泵車', i: 'flame', y: 'a', add: ['pump'], ok: F },
    van: { n: '機動部隊支援', d: '今更多一部衝鋒車', i: 'cuff', y: 'a', add: ['van'], ok: P },
    vet: { n: '資深隊長', d: '現場請示嘅成功機會加兩成', i: 'star', y: 'a', m: { luck: .2 }, ok: G => G.asks && G.li >= Data.at.ask },
    cp: { n: '指揮車到位', d: '指揮點數即刻滿，之後儲得快一倍', i: 'all', y: 'a', m: { cp: 2 }, f: G => { G.cp = 100; }, ok: G => G.li >= Data.skill.green.at },
    hosp: { n: '醫院預留床位', d: '急症室交收快一半', i: 'hosp', y: 'a', m: { hosp: .5 } },
    insp: { n: '防火巡查', d: '火勢蔓延慢四成', i: 'flame', y: 'a', m: { fire: .6 }, ok: F },
    talk: { n: '市民座談會', d: '信心跌少一半', i: 'talk', y: 'a', m: { loss: .5 } },
    hint: { n: '調派智囊', d: '今更會閃住建議派邊部車', i: 'eye', y: 'a', m: { hint: 1 }, ok: () => typeof Store === 'undefined' || !+Store.d.set.hint },
    road: { n: '交通部支援', d: '有車到場就封好條路，唔怕二次意外', i: 'cone', y: 'a', m: { cordon: 1 }, ok: G => P(G) && G.li >= Data.at.chain },
    rest: { n: '加開休息室', d: '隊員攰得慢四成', i: 'home', y: 'a', m: { fat: .6 }, ok: G => G.li >= 2 },
    live: { n: '新聞直播', d: '獎金多六成，但信心跌多一半', i: 'sound', y: 'r', m: { pay: 1.6, loss: 1.5 } },
    busy: { n: '繁忙時間', d: '來電密三成，開發分雙倍', i: 'phone', y: 'r', m: { gap: .7, pt: 2 }, ok: G => !G.clr },
    busy2: { n: '全城節日', d: '來電密三成，獎金多七成', i: 'phone', y: 'r', m: { gap: .7, pay: 1.7 }, ok: G => G.clr },
    strict: { n: '精兵更', d: '一次過派啱多 $80，派多一部就跌 3 信心', i: 'star', y: 'r', m: { strict: 1 } },
    rain: { n: '黑雨警告', d: '落大雨，行車慢啲，獎金多五成', i: 'water', y: 'r', m: { pay: 1.5 }, sky: 'storm', ok: G => G.sky !== 'storm' },
    short: { n: '人手短缺', d: '隊員攰得快五成，獎金多七成', i: 'run', y: 'r', m: { fat: 1.5, pay: 1.7 }, ok: G => G.li >= 2 },
    hero: { n: '全城開路', d: '所有車快兩成', i: 'light', y: 'g', m: { spd: 1.2 } },
    heli: { n: '飛行服務隊待命', d: '今更可以免費叫兩次直升機救人', i: 'heli', y: 'g', m: { heli: 2 } },
    pay2: { n: '雙糧更', d: '今更獎金雙倍', i: 'cup', y: 'g', m: { pay: 2 } },
    dev: { n: '版圖大躍進', d: '即刻加 6 分開發分', i: 'map', y: 'g', f: G => { G.pt += 6; }, ok: G => !G.clr },
    team: { n: '增援車隊', d: '今更多一部救護車、泵車同衝鋒車', i: 'car', y: 'g', add: ['amb', 'pump', 'van'], ok: G => F(G) && P(G) }
  };
  /* 目標。s＝而家做到幾多（畫面顯示），ok＝收更時計唔計完成，bad＝已經冇得救 */
  const GOAL = {
    exact: { n: '一次過派啱 5 單', s: c => `${c.ex}/5`, ok: c => c.ex >= 5, bad: (c, l) => c.ex + l < 5 },
    ontime: { n: '遲到唔超過 1 單', s: c => `遲咗 ${c.late}`, ok: c => c.late <= 1, bad: c => c.late > 1 },
    alive: { n: '一個傷者都唔失救', s: c => c.lo ? `失救 ${c.lo}` : '保持緊', ok: c => !c.lo, bad: c => c.lo > 0 },
    over: { n: '全更派多唔超過 1 部車', s: c => `多咗 ${c.ov}`, ok: c => c.ov <= 1, bad: c => c.ov > 1, at: 2 },
    asks: { n: '現場求援唔超過 1 次', s: c => `求援 ${c.as}`, ok: c => c.as <= 1, bad: c => c.as > 1, at: 2 },
    streak: { n: '連續 5 單成功', s: c => `${c.best}/5`, ok: c => c.best >= 5, bad: (c, l) => c.best < 5 && c.cur + l < 5 },
    trust: { n: '收更時市民信心有 85', s: (c, G) => `${Math.round(G.trust)}/85`, ok: (c, G) => G.trust >= 85, bad: () => false },
    fast: { n: '', s: (c, G) => c.rn ? `平均 ${(c.rs / c.rn).toFixed(1)}` : '未有', ok: (c, G) => c.rn > 0 && c.rs / c.rn <= G.du.lim, bad: () => false },
    fresh: { n: '冇一隊隊員攰親', s: c => c.ti ? `攰咗 ${c.ti} 隊` : '保持緊', ok: c => !c.ti, bad: c => c.ti > 0, at: 4 },
    dec: { n: '答 2 次現場請示', s: c => `${c.dec}/2`, ok: c => c.dec >= 2, bad: () => false, at: 3 }
  };
  const goalN = d => d.goal === 'fast' ? `平均 ${d.lim} 分鐘內到場` : GOAL[d.goal].n, zero = () => ({ n: 0, ex: 0, on: 0, late: 0, ov: 0, as: 0, lo: 0, sv: 0, best: 0, cur: 0, ti: 0, rs: 0, rn: 0, dec: 0, sid: [] });
  // 天色：借卡指定 → 風雨／夜市呢啲階段跟劇情 → 其餘早中夜輪轉
  const sky = G => { const d = G.du, c = CARD[d.card]; if (c && c.sky) return c.sky; if (!G.clr && ['storm', 'night'].includes(G.L.sky)) return G.L.sky; return d.wet ? 'storm' : CY[(d.b + d.n - 1) % 3]; };
  const goalFor = (G, last) => { const L = Object.keys(GOAL).filter(k => k !== last && (GOAL[k].at || 0) <= G.li && (k !== 'dec' || G.asks)); return pick(L); };
  function begin(G, s) {
    const b = Math.max(0, CY.indexOf(G.L.sky)); G.du = s && s.n ? { b, wet: 0, ...s, c: { ...zero(), ...s.c } } : { n: 1, k: 0, b, wet: 0, goal: 'exact', lim: 6, card: '', c: zero() }; const d = G.du; if (!GOAL[d.goal]) d.goal = 'exact'; if (d.card && !CARD[d.card]) d.card = ''; d.hold = d.end = 0; d.paid = d.paid || 0; d.sv0 = d.c.sv; d.lo0 = d.c.lo; G.mod = { ...MOD, ...(CARD[d.card] || {}).m }; if (s && s.heli !== undefined) G.mod.heli = s.heli; G.sky = sky(G); return d;
  }
  // 每結一單
  function log(G, inc) {
    const d = G.du; if (!d) return; const c = d.c, v = inc.verdict; d.k++; c.n++; if (v.exact) c.ex++; if (inc.ont) c.on++; else c.late++; c.ov += v.over; c.as += v.asks; if (v.good) { c.cur++; c.best = Math.max(c.best, c.cur); } else c.cur = 0; if (inc.resp != null && !inc.sc.prank) { c.rs += v.min; c.rn++; } if (!v.lost) c.sid.push(inc.sid); d.t1 = G.t; tally(G);
  }
  const tally = G => { const d = G.du; if (d) { d.c.sv = d.sv0 + G.st.saved; d.c.lo = d.lo0 + G.st.lost; } };
  const left = d => Math.max(0, NEED - d.k), title = (d, s) => `第 ${d.n} 更　${SN[s]}`;
  // 交更：成績、街坊消息、三張部署卡
  function sum(G) {
    tally(G); const d = G.du, c = d.c, g = GOAL[d.goal], ok = g.ok(c, G), li = Math.floor(G.li), out = { n: d.n, sky: G.sky, sn: SN[G.sky], goal: goalN(d), ok, c, money: ok && !d.paid ? 150 + li * 15 : 0, dev: ok && !G.clr && !d.paid ? 3 : 0, card: d.card };
    const A = Data.after, s = c.sid.slice().reverse().find(k => A[k]); out.news = c.lo ? A.lost_ : c.late > 2 ? A.late_ : c.ov > 3 ? A.over_ : s ? pick(A[s]) : ''; out.offer = offer(G, ok); d.res = out; return out;
  }
  function offer(G, ok) {
    const last = G.du.card, L = y => Object.keys(CARD).filter(k => CARD[k].y === y && k !== last && (!CARD[k].ok || CARD[k].ok(G))), o = [], take = y => { const q = L(y).filter(k => !o.includes(k)); if (q.length) o.push(pick(q)); }; if (ok) take('g'); take('a'); if (!ok) take('a'); take('r'); while (o.length < 3) { const n = o.length; take('a'); if (o.length === n) break; } return o;
  }
  // 開下一更。回傳要借調嘅車
  function next(G, id) {
    const d = G.du, last = d.goal, c = CARD[id]; d.n++; d.k = 0; d.hold = d.end = d.paid = 0; d.card = c ? id : ''; d.res = null; d.c = zero(); d.sv0 = -G.st.saved; d.lo0 = -G.st.lost; d.wet = G.clr && R() < .14 ? 1 : 0; d.goal = goalFor(G, last); d.lim = { tm: 6, yl: 8, st: 8 }[G.L.map] || 7; G.mod = { ...MOD, ...(c || {}).m }; G.sky = sky(G); if (c && c.f) c.f(G); return (c && c.add) || [];
  }
  const save = G => { const d = G.du; if (!d) return null; tally(G); return { n: d.n, k: d.k, b: d.b, wet: d.wet, goal: d.goal, lim: d.lim, card: d.card, paid: d.paid || 0, c: { ...d.c, sid: d.c.sid.slice(-8) }, heli: G.mod.heli }; };
  return { NEED, MOD, CARD, GOAL, SN, begin, log, sum, next, save, sky, left, title, goalN, offer, status: G => { const d = G.du, g = GOAL[d.goal]; tally(G); return { n: goalN(d), s: g.s(d.c, G), bad: g.bad(d.c, left(d), G), ok: g.ok(d.c, G) }; } };
})();
if (typeof module !== 'undefined') module.exports = Duty;
