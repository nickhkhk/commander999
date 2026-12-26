/* 模組：遊戲模擬（純邏輯，冇畫面）。Sim.start → Sim.tick(dt) → 讀 Sim.G。 */
const Sim = (() => {
  if (typeof require !== 'undefined' && typeof City === 'undefined') { global.Net = require('./net.js'); global.Traffic = require('./traffic.js'); global.City = require('./city.js'); global.Data = require('./data.js'); }
  if (typeof require !== 'undefined' && typeof Duty === 'undefined') { global.Duty = require('./duty.js'); global.Ask = require('./ask.js'); global.Chase = require('./chase.js'); }
  let G = null, uid = 1; const subs = [];
  const api = { gh: 0, get G() { return G; } }; const on = f => subs.push(f), emit = (t, d) => G && G.dry || subs.forEach(f => f(t, d || {}));
  let R = Math.random; const rr = (a, b) => a + R() * (b - a), pick = a => a[Math.floor(R() * a.length)], hyp = Math.hypot;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const say = (txt, k, inc) => emit('radio', { txt, k: k || 'info', inc });

  // ---------- 開局 ----------
  const MIN = 4.2, U = City.S; // 遊戲一分鐘 = 4.2 秒；U＝現場 1 單位幾多米
  /* o：{ mode: 'camp'|'day'|'end', L: 自訂更次, roster: 出更名單, seed: 每日一更種子 } */
  function start(li, prof = {}, o = {}) {
    const L = o.L || Data.levels[Math.floor(li)], mode = o.mode || 'camp'; City.load(L.map); const tut = !!L.tut; R = Math.random; Traffic.init(City.N, City.rail, City); Traffic.scn.clear(); ['A', 'F', 'P'].forEach(k => City.st[k].forEach(t => { t.zo = Traffic.zone(t.x, t.z, 25, 's'); })); City.st.H.forEach(t => { t.zo = Traffic.zone(t.f.x, t.f.z, 25, 's'); });
    G = { li, L, mode, seed: o.seed || 0, cn: 0, t: 0, up: prof.up || {}, vl: prof.vl || {}, hist: (o.hist || []).slice(-10), vehicles: [], people: [], incidents: [], victims: [], fires: [], suspects: [], hazards: [], cp: 30, green: 0, money: 0, trust: tut ? 70 : Data.ease.trust, streak: 0, best: 0, q: [], st: { saved: 0, lost: 0, resp: [], fires: 0, arrests: 0, gone: 0, ont: 0, cases: 0, exact: 0, prank: 0, over: 0 }, over: false, endT: 0, hard: tut ? .35 : Data.ease.hard + (li - 1) * Data.ease.step, tut, spd: tut ? 1.1 : Data.ease.drive, storm: L.sky === 'storm', codes: {}, block: null, evs: [], evq: [], evn: 0 };
    const RO = o.roster || (tut ? L.st : Base.roster(L.map, li, prof.buy)); G.open = { F: [], A: [], P: [] };
    for (const sv of ['F', 'A', 'P']) (RO[sv] || []).forEach((l, si) => { if (!l) return; G.open[sv][si] = 1; l.forEach(t => t.t ? addVeh(t.t, sv, si, 0, t.n) : addVeh(t, sv, si)); });
    G.all = ['F', 'A', 'P'].every(sv => City.st[sv].every((_, i) => G.open[sv][i])); G.svc = { A: G.open.A.some(Boolean), F: G.open.F.some(Boolean), P: G.open.P.some(Boolean) };
    G.run = mode === 'camp' && !tut; G.incN = 0; G.ts = 0; G.mod = { ...Duty.MOD }; G.sky = L.sky; G.asks = o.asks !== 0; G.ask = null; G.askT = 14; G.qh = (o.qh || []).slice(-9); G.hands = 0;
    // 急症室：q＝輪候人數；跨區醫院遠，但少人
    G.hosps = City.st.H.map(h => ({ n: h.n, f: h.f, st: h, x: h.f.x, z: h.f.z, tg: tgOf(h.f), q: rr(0, 1), tq: 0, base: 0 })); if (!tut) G.hosps.push({ n: Data.outside[L.map], ext: 1, x: City.entry.x, z: City.entry.z, tg: { [City.entry.out]: City.N.len(City.entry.out) - 3 }, q: 0, tq: 0, base: 9 }); G.hospT = 12; G.hospOn = !tut && li >= Data.at.hosp;
    if (tut) return G;
    if (G.seed) R = Base.rng(G.seed);
    if (G.run) { G.trust = Math.max(45, o.trust || G.trust); G.pt = o.pt || 0; G.clr = !!o.clr; Duty.begin(G, o.du); stage(li % 1 < .01 && !G.pt); ((Duty.CARD[G.du.card] || {}).add || []).forEach(aidIn); return G; }
    const Z = Data.pace, DUR = L.dur * Z.dur, SL = e => e[0] <= 3 ? e[0] : e[0] * Z.dur, sky = p => !Data.sc[p].sky || Data.sc[p].sky.includes(L.sky);
    const P = Object.entries(L.pool).filter(p => sky(p[0]) && able(p[0])); if (li >= Data.at.prank) P.push(['prank' + (1 + Math.floor(R() * (G.svc.P ? 3 : 2))), P.reduce((a, p) => a + p[1], 0) * .06]); G.pool = P;
    G.q = L.set.filter(e => able(e[1])).map(e => ({ t: SL(e), s: note(e[1]) })); if (!G.q.length || G.q[0].t > 4) G.q.unshift({ t: 3, s: draw() });
    if (mode !== 'end') { let t = 50; while (t < DUR) { const c = draw(); if (!L.set.some(e => Math.abs(SL(e) - t) < 14)) G.q.push({ t, s: c }); const u = t / DUR; t += Z.slow * (L.gap[0] + (L.gap[1] - L.gap[0]) * u) * rr(.75, 1.25); } G.q.sort((a, b) => a.t - b.t); }
    // 突發：封路、壞車、大型活動
    const ne = mode === 'end' ? 0 : li >= Data.at.event2 ? 2 : li >= Data.at.event ? 1 : 0; for (let i = 0; i < ne; i++) G.evq.push({ t: DUR * (ne === 1 ? rr(.3, .55) : [rr(.2, .35), rr(.55, .7)][i]) }); R = Math.random;
    return G;
  }
  /* ---------- 版圖開發（連貫玩法） ----------
     成張版圖一路玩：每結一單攞開發分，夠分就即場開下一樣（Base.next），唔使離開地圖。 */
  function stage(fresh) {
    const L = G.L = Data.levels[Math.floor(G.li)]; G.hard = Data.ease.hard + (G.li - 1) * Data.ease.step; if (G.du) G.sky = Duty.sky(G); G.storm = G.sky === 'storm'; if (fresh && !G.du) G.ts = G.t; G.hospOn = G.li >= Data.at.hosp;
    G.all = ['F', 'A', 'P'].every(sv => City.st[sv].every((_, i) => G.open[sv][i])); G.svc = { A: G.open.A.some(Boolean), F: G.open.F.some(Boolean), P: G.open.P.some(Boolean) };
    const sky = p => !Data.sc[p].sky || Data.sc[p].sky.includes(G.sky), all = {}, hold = G.du && G.du.hold; if (G.clr) Data.levels.forEach((l, i) => { if (i && l.map === L.map) Object.entries(l.pool).forEach(([k, v]) => { all[k] = Math.max(all[k] || 0, v); }); }); let P = Object.entries(G.clr ? all : L.pool).filter(p => sky(p[0]) && able(p[0])); if (!P.length) P = [['fall', 2], ['faint', 2]].filter(p => able(p[0]));
    G.pool = P; if (G.li >= Data.at.prank) P.push(['prank' + (1 + Math.floor(R() * (G.svc.P ? 3 : 2))), P.reduce((a, p) => a + p[1], 0) * .06]);
    G.q = G.q.filter(q => q.o); const nw = L.set.filter(e => !Data.sc[e[1]].big && able(e[1])), b = G.clr ? null : (Base.stepAt(L.map, G.li) || {}).boss;
    if (b) { G.bossQ = 1; G.q.push({ t: G.t + 9, s: b, boss: 1 }); } else if (hold) ; else if (fresh) G.q.push({ t: G.t + 5, s: nw[0] && unseen(nw[0][1]) ? note(nw[0][1]) : draw() }); else if (!G.q.length) G.q.push({ t: G.t + 5, s: draw() }); G.q.sort((a, b) => a.t - b.t);
  }
  function progress(inc) {
    const D = Data.dev, v = inc.verdict; if (G.clr) return; if (inc.boss) { G.bossQ = 0; const n = Base.next(G.L.map, G.li); if (n) advance(n); else { G.clr = true; stage(); emit('clear', {}); } return; }
    if (G.bossQ) return; const n = Base.next(G.L.map, G.li); G.pt += (v.exact ? D.exact : v.good ? D.good : D.other) * G.mod.pt; if (n && G.pt >= D.need(n.at)) advance(n);
  }
  function advance(n) {
    const f = Math.floor(n.at) > Math.floor(G.li); G.pt = 0; G.li = n.at; const RO = Base.roster(G.L.map, n.at, []), added = [];
    n.stn.forEach(k => { G.open[k[0]][+k[1]] = 1; RO[k[0]][+k[1]].forEach(q => added.push(join(q.t, k, q.n))); }); n.veh.forEach(([k, t]) => { const q = RO[k[0]][+k[1]].find(q => q.t === t && !G.vehicles.some(v => v.name === q.n)); if (q) added.push(join(t, k, q.n)); });
    stage(f); emit('unlock', { s: n, fresh: f, veh: added.filter(Boolean) });
  }
  // 即場加車（新解鎖、買車、獎勵）
  const join = (t, k, no) => G.vehicles.some(v => v.name === no) ? null : addVeh(t, k[0], +k[1], 0, no);
  // 太耐之前嘅個案唔使留，免得愈玩愈慢
  function prune() { const u = new Set(); G.vehicles.forEach(v => { u.add(v.inc); u.add(v.from); u.add(v.next && v.next.inc); v.load.forEach(q => u.add(q.inc)); }); const old = i => i.done && !u.has(i) && G.t - (i.t1 || G.t) > 45; if (!G.incidents.some(old)) return; const X = new Set(G.incidents.filter(old)); G.incidents = G.incidents.filter(i => !X.has(i)); for (const k of ['victims', 'fires', 'suspects', 'hazards']) G[k] = G[k].filter(q => !X.has(q.inc)); G.people.forEach(p => { if (p.task && p.task.t && X.has(p.task.t.inc)) p.task = null; }); }
  /* 抽個案：最近出過嘅唔會再出（最多記八單），同一個標題隔兩單，同類連出兩單之後機會細啲 */
  const note = s => { G.hist.push(s); if (G.hist.length > 14) G.hist.shift(); return s; }, unseen = (s, n = 8) => !G.hist.slice(-n).includes(s);
  function draw() {
    const A = G.pool, n = Math.min(8, Math.max(1, Math.floor(A.length * .6))), H = G.hist.slice(-2).map(s => Data.sc[s] || {}); let P = A.filter(p => unseen(p[0], n) && !H.some(h => h.t === Data.sc[p[0]].t)); if (!P.length) P = A.filter(p => unseen(p[0], n)); if (!P.length) P = A.filter(p => unseen(p[0], 1)); if (!P.length) P = A;
    const w = p => p[1] * (H.length > 1 && H.every(h => h.c === Data.sc[p[0]].c) ? .35 : 1); let q = R() * P.reduce((a, p) => a + w(p), 0); for (const p of P) { q -= w(p); if (q <= 0) return note(p[0]); } return note(P[P.length - 1][0]);
  }
  // 試開一單睇下現有車隊應唔應付到，應付唔到就唔會出現
  function able(sid) {
    if (!Data.sc[sid] || (Data.sc[sid].o || {}).wk === 'lrt' && Traffic.lrx && !Traffic.lrx().length) return false; const I = G.incidents.length, st = { ...G.st }; G.dry = 1; const i = spawn(sid), n = i.ideal, nf = ifr(i).length; G.dry = 0; G.incidents.length = I; for (const k of ['victims', 'fires', 'suspects', 'hazards']) G[k] = G[k].filter(q => q.inc !== i); G.st = st;
    const c = f => G.vehicles.filter(f).length, big = i.sc.big ? 2 : 1; return n.amb <= c(v => v.type === 'amb') * big && n.fire <= c(v => nf > 1 ? v.type === 'pump' : v.T.tank) && n.pol <= c(v => v.type === 'car') + 2 * c(v => v.type === 'van') && !(i.k === 'smoke' && !G.svc.F);
  }
  const isOpen = (sv, si) => !!G.open[sv][si];
  // 車輛而家駐喺邊：bsv＋si（救護車可以駐消防局頂更），hsv＋hsi 係原屬局站
  const based = (sv, si) => G.vehicles.filter(v => v.bsv === sv && v.si === si);
  const bayFree = (sv, si) => { const u = new Set(based(sv, si).map(v => v.bi)); for (let i = 0; i < 6; i++) if (!u.has(i)) return i; return -1; };
  const motoOk = (sv, si) => sv === 'A' && Data.motoAt.includes(City.st.A[si].g);
  // 三柴專長
  const top = v => v.lv > 1, tank = v => (v.T.tank || 0) * (v.type === 'pump' && top(v) ? 1.5 : 1), toolOf = v => (v.T.tool || 1) * (v.T.tool && top(v) ? 1.3 : 1);
  function addVeh(type, sv, si, aid, nm) {
    const T = Data.veh[type], bi = bayFree(sv, si); if (bi < 0) return null; const n = nm ? 0 : G.codes[type] = (G.codes[type] || 0) + (aid ? 21 : 1), NL = Data.no[type], no = nm || NL[(Math.floor(NL.length * Data.off[City.id]) + n - 1) % NL.length], b = City.bay(sv, [si, bi]), u = G.up;
    const v = { id: uid++, type, T, svc: sv, bsv: sv, si, hsv: sv, hsi: si, bi, name: no, bay: b, x: b.x, z: b.z, a: b.th, sp: 0, st: 'idle', inc: null, crew: [], load: [], cap: T.cap + (type === 'amb' && u.stretch ? 1 : 0), water: T.tank || 0, hyd: false, auto: true, wait: 0, path: null, pi: 0, aid: !!aid, ladder: null, held: 0, free: 0, fat: 0, jobs: 0, lv: G.vl[no] || 0 }; v.water = tank(v);
    { const D = Data.dim[type]; v.len = D[0]; v.wid = D[1]; v.y = City.y(b.x, b.z); v.join = City.st[sv][si].j; v.at = atBay(v); }
    if (aid) { const d = City.entry.in, p = City.N.dat(d, 3, []); v.x = p[0]; v.z = p[1]; v.y = p[5]; v.a = Math.atan2(p[2], p[3]); v.st = 'back'; v.at = { k: 'rd', d, s: 3, of: 0, nou: 1 }; v.hide = 1; v.wait = 1.6 * G.vehicles.filter(o => o.aid && o.hide).length; v.late = 1; }
    const crew = T.crew + (sv !== 'A' && u['crew' + T.svc] ? 1 : 0); /* 救護車固定三人一車 */
    for (let i = 0; i < crew; i++) { const p = { id: uid++, v, role: T.svc, x: 0, z: 0, a: 0, st: 'in', task: null, idle: 0, wp: null, no: i + 1, anim: 'idle' }; v.crew.push(p); G.people.push(p); }
    G.vehicles.push(v); return v;
  }

  // ---------- 事故 ----------
  // 夠唔夠位泊車：大型個案要長直啲嘅路
  const roomy = (s, sc) => { const e = City.N.E[s.seg]; return e.L - e.t0 - e.t1 > (sc.big ? 105 : sc.k === 'tower' ? 82 : 46) && (!['crash', 'carfire', 'tree'].includes(sc.k) || e.w >= 6.8) && (sc.k !== 'bus' || e.w >= 10); }; // 側翻巴士橫住四米幾，要三線闊先救得到
  const SVN = sc => (sc.c === 'med' ? ['A'] : sc.c === 'crime' ? ['P'] : ['fire', 'special'].includes(sc.c) ? ['F'] : ['A']);
  const tgOf = f => { const N = City.N, e = N.E[f.e], L = N.len(f.e * 2), a = clamp(f.s - e.t0, 1, L - 1), o = {}; if (N.ok(f.e * 2)) o[f.e * 2] = a; if (!e.one) o[f.e * 2 + 1] = L - a; return o; };
  // 由局站開車到現場要幾多秒（真實路網，每間局計一次）
  const RC = new Map(), reach = (s, f) => { const k = City.id + s.sk; let F = RC.get(k); if (!F) { const e = City.N.E[s.j.e], S = []; for (const q of [0, 1]) { const d = e.i * 2 + q; if (City.N.ok(d)) S.push({ d, s: clamp(q ? e.L - e.t1 - s.j.s : s.j.s - e.t0, 0, City.N.len(d)), c: 8 }); } RC.set(k, F = City.N.flood(S)); } return City.N.arr(F, f.e, f.s) * EK + 1.6; };
  function place(kind, o, sc = {}) {
    const on = [...new Set([...G.incidents.filter(i => !i.done), ...G.incidents.slice(-3)])], fc = G.L.focus, d = (f, i) => hyp(f.x - i.x, f.z - i.z); const lim0 = Data.cat[sc.c || 'med'].t * MIN; let lk = .74; const NS = SVN(sc).filter(k => City.st[k].some((_, i) => isOpen(k, i))), near = f => NS.every(k => City.st[k].some((s, i) => isOpen(k, i) && reach(s, f) < lim0 * lk));
    const choose = L => { for (const [m, t] of [[.74, f => near(f) && on.every(i => d(f, i) > 330)], [.74, f => near(f) && on.every(i => d(f, i) > 150)], [1, f => near(f) && on.every(i => d(f, i) > 150)], [1.3, near], [2, near], [9, () => true]]) { lk = m; for (let k = 0; k < 40 && L.length; k++) { const s = L[Math.floor(R() * L.length)]; if (roomy(s, sc) && t(s.f)) return s; } const q = L.filter(s => t(s.f)); if (q.length) return pick(q); } };
    if (kind === 'petrol' || kind === 'crane') { const b = City.st[kind === 'petrol' ? 'G' : 'C'][0]; return { f: b.f, seg: b.seg, road: b.road, place: b.n, b: { kind: 'site', w: b.w / U, h: 5, floors: 2, f: b.f, site: 1 } }; }
    if (o.wk === 'lrt' && Traffic.lrx) { const L = Traffic.lrx(); if (L.length) return choose(L); }
    if ((sc.at || [])[0] === 'hill' && City.hills.length) { const q = choose(City.hills); return { f: q.f, seg: q.seg, road: q.road, place: q.place, no: q.no }; }
    // 地點要合情理：先照個案要求篩，篩到冇先放寬
    const rz = sc.risk && R() < .55, eat = s => !sc.eat || City.eatery(s), ok = s => eat(s) && (!sc.zone || s.zone === sc.zone) && (!sc.home || s.zone !== 'ind') && (!sc.at || sc.at.some(a => a === 'green' ? s.green : a === 'main' ? s.main : s.zone === a)) && (!rz || s.zone === 'ind' || s.zone === 'com'), ok2 = s => eat(s) && (!sc.zone || s.zone === sc.zone) && (!sc.home || s.zone !== 'ind'), sift = L => { for (const f of [ok, ok2]) { const q = L.filter(s => f(s)); if (q.length) return q; } return L; };
    const okB = sc.bl || { smoke: ['shop', 'tower'], lift: ['tower'], kitchen: ['shop', 'tower'], tower: ['tower'], rob: ['shop'], gas: ['shop'], indus: ['shop', 'tower'] }[kind];
    if (okB) { const b = choose(sift(City.buildings.filter(b => b.front && b.seg && (okB.includes(b.kind) || sc.zone && b.zone === sc.zone) && !(b.edu && sc.night)))); return { f: b.f, seg: b.seg, road: b.o.a || b.road || b.o.s, place: City.nameOf(b), b: { ...b, f: b.f, fl0: b.floors, floors: Math.min(b.floors, 11), w: Math.min(b.w, 11) } }; }
    if (o && o.at && !okB) return City.sites.road.reduce((a, q) => { const e = hyp(q.f.x - o.at[0], q.f.z - o.at[1]); return !a || e < a[0] ? [e, q] : a; }, null)[1];
    return choose(kind === 'drown' ? City.sites.sea : sift(City.sites.road));
  }
  // 現場佈局：泊位、門口、封路範圍
  function layout(inc) {
    const f = inc.f, fp = inc.fp, kind = inc.k, bld = !!inc.b, e0 = City.N.E[f.e], far = kind === 'bus' ? 13 : bld ? 10.5 : 9.4, wide = e0.w >= 10.6, xs = []; inc.keys = new Set([f.e]);
    // 泊位：跟真實馬路曲線，貼住樓宇嗰邊路邊石；另一邊留返做通道。路夠闊先兩邊泊
    { const put = inc.mk = (lx, sd, one) => { const s0 = f.s + f.sg * lx * U; if (s0 < e0.t0 + 5 || s0 > e0.L - e0.t1 - 5) return null; const q = f.at(lx), hw = q[4] / 2, lat = sd * (hw - 1.55), o = { x: q[0] - q[3] * lat, z: q[1] + q[2] * lat, lx, lz: sd * 3, sd, es: s0, th: Math.atan2(q[2], q[3]), v: null, e: f.e }; if (Traffic.railNear && Traffic.railNear(o.x, o.z, q[5]) < 2.95) return null; /* 唔泊入輕鐵範圍 */ if (!one) xs.push(o); return o; }; for (const d of [far, far + 9.2, far + 18.4, far + 27.6, far + 36.8, far + 46]) for (const k of [-1, 1]) put(d * k, -1); if (wide && kind !== 'bus') for (const d of [far, far + 9.2, far + 18.4]) for (const k of [-1, 1]) put(d * k, 1); if (bld) put(0, -1); }
    inc.slots = xs; inc.door = (p => { const q = f.at(0); return { x: p.x - q[3] * .8, z: p.z + q[2] * .8 }; })(fp(0));
    inc.xs = []; inc.cl = () => { const A = inc.slots.concat(inc.xs).filter(q => q.v).map(q => q.es), a = Math.min(f.s - 13 * U, ...A) - 7, b = Math.max(f.s + 13 * U, ...A) + 7; return { a, b, l: -f.sg * (e0.w / 2) * (kind === 'bus' ? .64 : wide ? .28 : .46) }; };
  }
  function spawn(sid, o0 = {}) {
    let sc = Data.sc[sid]; if (sc.k === 'drown' && !City.sites.sea.length) sc = Data.sc[sid = 'arrest']; const kind = sc.k, o = { ...sc.o, ...o0 }, cat = Data.cat[sc.c];
    const P = place(kind, o, sc), f = P.f, fp = lx => { const q = f.at(lx), d = P.b && P.b.o ? City.face(P.b, lx) : f.fr; return { x: q[0] + q[3] * d, z: q[1] - q[2] * d }; }, L = f.L;
    const inc = { id: uid++, k: kind, sid, sc, cat, D: cat, n: sc.t, lines: 1, target: cat.t * MIN, sent: new Set(), f, L, th: f.th, x: f.x, z: f.z, seg: P.seg, b: P.b || null, dw: P.dw || 9, o, t0: G.t, known: false, done: false, slots: [], cordon: false, crowd: 0, crowdT: 0, residents: 0, evacT: 0, dmg: 0, spots: [], safeN: 0, sec: false, addr: P.road || City.name, place: P.place || (kind === 'slide' ? '山邊護土牆' : kind === 'drown' ? '對出水邊' : City.placeOf(f)), say: [...sc.say], hydP: hyd(f), report: '', fp, tg: tgOf(f), no: P.no };
    const bld = !!inc.b;
    layout(inc);
    const V = (sev, a, b, q = {}) => { const p = L(a, b), wp = q.wx === undefined ? null : fp(q.wx); return victim(inc, sev, p.x, p.z, Object.assign(q, { wp })); }, F = (a, y, b, hp, g) => { const p = g ? L(a, b) : fp(a); return fire(inc, p.x, y, p.z, hp, g, a); };
    const H = (h, need, a, b, q) => { const z0 = Object.assign({ id: uid++, inc, h, need, prog: 0, ...L(a, b), done: false }, q); G.hazards.push(z0); return z0; };
    const S = (a, b, m) => { const s = { id: uid++, inc, ...L(a, b), a: 0, m, st: 'act', t: 0, wp: null, by: null }; G.suspects.push(s); return s; };
    const x = 0, onRd = ['crash', 'carfire', 'bus', 'tree', 'slide'].includes(kind) || kind === 'haz' && o.block, z = onRd ? kind === 'bus' ? -2.1 : o.wk === 'lrt' ? -2.75 : -1.9 : 0, fz = -City.FRONT; inc.oz = z; const hard = 1 + G.li * .02;
    const facade = (cols, y0, n) => { const f = []; for (let r = 0; r < n; r++) for (let c = 0; c < cols; c++) f.push({ x: x + (c - (cols - 1) / 2) * (inc.b.w / (cols + .4)), y: (y0 + r * 2) * 1.5, z: fz + .15 }); return f; };
    const vs = o.v || [], tr = o.tr || [];
    if (kind === 'med') vs.forEach((q, i) => V(q, x + (i - (vs.length - 1) / 2) * 2.3 + rr(-.5, .5), z - 4.6));
    if (kind === 'crash') { inc.wreck = o.wk || (o.one ? 'car' : sid === 'moto' ? 'moto' : 'crash'); vs.forEach((q, i) => V(q, [x - 3.6, x + 4.2, x - 5.6][i % 3], [z + 1.3, z - 1.7, z - 1.6][i % 3])); tr.forEach((q, i) => V(q, x + (i ? -1.4 : 1.7), z + (i ? 1.1 : .9), { trap: 14, car: 1 })); if (o.job) H('jam', 9, x, z + 2.6); if (o.chk) H('check', 7, x + .6, z + 1.8); }
    if (kind === 'smoke') { H('check', 9, x, z - 4.9); inc.residents = 2; }
    if (kind === 'bin') { F(x, .5, z - 4.8, 52, 1); inc.bin = 1; }
    if (kind === 'lift') { for (let i = 0; i < o.n; i++) V('G', x, z, { inside: 1, floor: 3, ok: 1 }); vs.forEach(q => V(q, x, z, { inside: 1, floor: 3 })); }
    if (kind === 'carfire') { inc.wreck = 'car'; F(x - .4, .9, z, 60, 1); inc.spots = [{ x: x + 1, y: 1.2, z: z + .2, g: 1 }, { x: x - 1.6, y: .4, z: z - .6, g: 1 }]; V('Y', x - 5, z - 4.4); }
    if (kind === 'haz') { if (o.wk) inc.wreck = o.wk; H(o.h, o.need, x + (o.block ? 1 : 0), o.block ? z : z - 4.8); vs.forEach((q, i) => V(q, x - 2.4 - i * 1.8, o.block ? z + 1.4 : z - 4.4)); tr.forEach((q, i) => V(q, x + .6 + i * 2, z + 1.2, { trap: 13, car: o.wk ? 1 : 0 })); }
    if (kind === 'grass') { for (let i = 0; i < o.f; i++) F(x - 3.4 + i * 3.2, .3, z - 5.4 - (i % 2) * 1.6, 62, 1); inc.spots = [0, 1, 2].map(i => ({ x: x - 5 + i * 3.4, y: .3, z: z - 6.4, g: 1 })); }
    if (kind === 'kitchen') { const f = facade(2, 3, 3); for (let i = 0; i < o.f; i++) { const a = f.splice(Math.floor(R() * 2), 1)[0]; F(a.x, a.y, a.z, 60); } inc.spots = f; vs.forEach((q, i) => V(q, x, z, { inside: 1, floor: 1 + i })); inc.residents = 3; }
    if (kind === 'tower') { const f = facade(3, 3, 4); for (let i = 0; i < o.f; i++) { const a = f.splice(Math.floor(R() * Math.min(6, f.length)), 1)[0]; F(a.x, a.y, a.z, 66); } inc.spots = f; const top = inc.b.floors - 1; for (let i = 0; i < o.high; i++) V(pick(['Y', 'Y', 'R']), x + (i % 3 - 1) * 2.6, z, { inside: 1, high: 1, floor: top - Math.floor(i / 3), wx: x + (i % 3 - 1) * 2.6 }); vs.forEach(q => V(q, x, z, { inside: 1, floor: 1 })); inc.residents = 6; }
    if (kind === 'rob') { inc.loot = 1; S(x - 1, z - 4.9, 'rob'); S(x + 1, z - 4.7, 'rob'); vs.forEach(q => V(q, x + 3, z - 4.8)); }
    if (kind === 'brawl') { for (let i = 0; i < o.n; i++) S(x + (i - (o.n - 1) / 2) * 1.5, z - .5 + (i % 2) * 1.2, 'brawl'); vs.forEach((q, i) => V(q, x + (i ? 4.6 : -4.6), z - 1.5)); }
    if (kind === 'indus') { inc.lift = tr.length ? 'press' : 'fork'; vs.forEach(q => V(q, x - 1.8, z - 4.3)); tr.forEach(q => V(q, x + 1.3, z - 4.5, { trap: 13 })); inc.residents = 2; }
    if (kind === 'ask') { H(o.calm ? 'calm' : 'ask', o.need, x, z - 4.6, { men: o.men || 1 }); if (o.calm) V('Y', x, z - 4.6, { hold: 1 }); vs.forEach(q => V(q, x + 3.4, z - 4.5)); if (o.men > 1) inc.crowd = 4; }
    if (kind === 'tree') { H('tree', 16, x + 1, z); vs.forEach(q => V(q, x - 1.4, z + .6, { trap: 13 })); }
    if (kind === 'slide') { H('mud', 30, x + 1, z - 1.2); [[-3, 1.4, 'Y'], [.4, 1.7, 'R'], [3.4, 1.5, 'Y']].forEach(a => V(a[2], x + a[0], z + a[1], { trap: 13 })); }
    if (kind === 'drown') { V('R', x, inc.dw + 2.6, { trap: 6, water: 1 }); if (o.wk) { inc.wreck = o.wk; inc.oz = inc.dw + 5.2; } }
    if (kind === 'gas') { H('leak', 13, x, z - 4.8, { timer: 62 / hard, max: 62 / hard }); V('Y', x - 2.6, z - 4.4); inc.residents = 6; inc.spots = facade(2, 1.4, 2); }
    if (kind === 'petrol') { for (let i = 0; i < 4; i++) F(x - 5 + i * 3.2, .3, z - 8.5 - (i % 2) * 2.4, 75, 1); inc.spots = [0, 1, 2, 3, 4].map(i => ({ x: x - 6.5 + i * 3.2, y: .3, z: z - 6.6 - (i % 2) * 5, g: 1 })); H('leak', 18, x + 6.6, z - 5.4, { timer: 80, max: 80 });['R', 'R', 'Y', 'Y', 'G', 'G'].forEach((s, i) => V(s, x - 6 + i * 2.4, z - 4.2 + (i % 2) * 1.6)); inc.residents = 5; }
    if (kind === 'bus') { inc.wreck = 'bus'; F(x + 5.6, .4, z - .6, 40, 1); inc.spots = [{ x: x + 4.4, y: 1.4, z: z + .4, g: 1 }];['R', 'Y', 'R'].forEach((s, i) => V(s, x - 2.6 + i * 2.3, z + .4, { trap: 13, car: 1 }));['A', 'R', 'Y', 'Y', 'G', 'G'].forEach((s, i) => V(s, x - 6 + i * 2.4, z + 2.5 + (i % 2) * .95)); }
    if (kind === 'crane') { H('steel', 30, x + 1, z - 5); [[-4, 'Y'], [-.8, 'R'], [2.6, 'R'], [5, 'Y']].forEach((a, i) => V(a[1], x + a[0], z - 4.4 + (i % 2) * 1.2, { trap: 13 })); V('Y', x - 7, z - 4.6); inc.residents = 3; }
    for (let i = 0; i < (o.sus || 0); i++) S(x + 4.4 + i * 1.3, z - (kind === 'rob' ? 4.7 : 3.6), kind === 'rob' ? 'rob' : 'brawl');
    settle(inc);
    inc.spots = inc.spots.map(q => ({ ...q, ...(q.g ? L(q.x, q.z) : fp(q.x)), lx: q.x })); inc.road = !bld && !['med', 'bin', 'drown', 'ask', 'grass', 'chase'].includes(kind) && !(kind === 'haz' && !o.block);
    if (!G.dry && kind !== 'chase') { const q = inc.cl(); Traffic.close.set(f.e, q); Traffic.scn.set(f.e, q); }
    if (P.rx && !G.dry) Traffic.crash(P.rx, inc);
    G.incidents.push(inc); inc.ideal = need(inc); if (sc.prank) for (const k in inc.ideal) inc.ideal[k] = 0; G.st.cases++; noise(inc);
    emit('call', { inc }); return inc;
  }
  /* 落位：傷者、當事人唔好瞓／企喺牆、樹幹、撞爛嘅車、水、路軌同準備泊車嘅位入面；瞓低嘅盡量順住行人路，兩邊留位畀救護員跪低。 */
  let OB = null; function obst() { // 圍欄、樹、燈柱、路牌（真位置）
    if (OB && OB.id === City.id) return OB; const s = City.raw && City.raw.str, f = k => s && s.M && s.M[k] ? Float32Array.from(s.v(k), v => v / 20) : new Float32Array(0); OB = { id: City.id, n: s ? s.v('ln') : [], x: f('lx'), z: f('ly'), P: s ? [['p8', .45], ['p0', .2], ['p5', .2], ['p3', .25], ['p1', .3]].map(([k, r]) => [f(k + 'x'), f(k + 'y'), r]) : [] }; return OB;
  }
  const segD = (x, z, a) => { const dx = a[2] - a[0], dz = a[3] - a[1], t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1), 0, 1); return hyp(a[0] + dx * t - x, a[1] + dz * t - z); };
  function room0(inc, R = 17) { // 現場附近嘅障礙
    const O = obst(), X = inc.x, Z = inc.z, S = [], P = [], W = [], B = []; let q = 0; for (let i = 0; i < O.n.length; i++) { const n = O.n[i]; for (let j = 1; j < n; j++) { const a = q + j - 1, b = q + j; if (Math.min(O.x[a], O.x[b]) < X + R && Math.max(O.x[a], O.x[b]) > X - R && Math.min(O.z[a], O.z[b]) < Z + R && Math.max(O.z[a], O.z[b]) > Z - R) S.push([O.x[a], O.z[a], O.x[b], O.z[b]]); } q += n; }
    for (const [x, z, r] of O.P) for (let i = 0; i < x.length; i++) if (Math.abs(x[i] - X) < R && Math.abs(z[i] - Z) < R) P.push([x[i], z[i], r]);
    for (const b of City.B) { if (b.x0 > X + R || b.x1 < X - R || b.z0 > Z + R || b.z1 < Z - R || b.t === 9) continue; for (const [s, l] of b.R) for (let i = 0; i < l; i++) { const j = s + (i + 1) % l; B.push([City.bx[s + i], City.bz[s + i], City.bx[j], City.bz[j]]); } }
    if (inc.wreck) { const o = inc.L(0, inc.oz || 0), c = Math.cos(inc.th), k = Math.sin(inc.th); for (const w of Data.wreck[inc.wreck] || Data.wreck.other) { const z = Data.wsz[w[0]] || Data.wsz.civ, x = w[2] * 1.2, y = w[3] * 1.2; W.push([o.x + x * c + y * k, o.z - x * k + y * c, inc.th + w[4], z[0] / 2, (w[5] > 1 ? z[1] : z[2]) / 2]); } }
    if (inc.k === 'slide') { const q = inc.f.at(0), d = q[4] / 2 + 4.5; W.push([q[0] + q[3] * d, q[1] - q[2] * d, Math.atan2(q[2], q[3]), 6.6, 8.3]); } /* 泥堆 */
    for (const s of inc.slots) if (hyp(s.x - X, s.z - Z) < R + 4) W.push([s.x, s.z, s.th, 4.6, 1.4, 1]); return { S, P, W, B, T: [], road: ['crash', 'carfire', 'bus', 'tree', 'slide', 'brawl'].includes(inc.k) || inc.o && inc.o.block };
  }
  function badAt(E, x, z, r) { let c = 0; const v = City.val(x, z); if (v & 1) c += 1.6; if (v & 4) c += 4; if (v & 2 && !E.road) c += .5; c += Math.min(2.5, City.cv(x, z) * 2); /* 樹叢入面 */ let wd = 9; for (const b of E.B) wd = Math.min(wd, segD(x, z, b)); if (wd < r) c += 2.4 * (1 - wd / r) + .6; else if (wd < r + .9) c += .16 * (1 - (wd - r) / .9); /* 盡量離牆遠少少 */ for (const s of E.S) { const d = segD(x, z, s); if (d < r) c += .5; } for (const p of E.P) if (hyp(p[0] - x, p[1] - z) < r + p[2]) c += 1; for (const w of E.W) { const dx = x - w[0], dz = z - w[1], s = Math.sin(w[2]), k = Math.cos(w[2]); if (Math.abs(dx * s + dz * k) < w[3] + r && Math.abs(dx * k - dz * s) < w[4] + r) c += w[5] ? 1.2 : 2.6; } if (Traffic.railNear && !(E.lrt) && Traffic.railNear(x, z, City.gy(x, z)) < 1.9) c += 2; return c; }
  function put(E, inc, x0, z0, a0, ly) { // 由原位向外揾，第一個乾淨嘅位就用
    const A = ly ? [a0, inc.th + 1.5708, inc.th - 1.5708, inc.th + 1.2, inc.th - 1.2] : [a0], PT = ly ? [[-1.25, 0], [-.75, 0], [-.4, .5], [-.4, -.5], [.1, 0], [.8, 0]] : [[0, 0]], rr0 = ly ? .3 : .5; let b = null; for (const r of [0, .7, 1.4, 2.2, 3, 4, 5.2, 6.6]) { for (let q = 0; q < (r ? 10 : 1); q++) { const an = q * .628 + r, x = x0 + Math.cos(an) * r, z = z0 + Math.sin(an) * r; let near = 0; for (const t of E.T) { const d = hyp(t[0] - x, t[1] - z), m = ly || t[2] ? 2.1 : 1; if (d < m) near += 3 * (1 - d / m) + .5; } for (const a of A) { const s = Math.sin(a), c = Math.cos(a); let k = near + r * .2 + (a === a0 ? 0 : .05); for (const [u, w] of PT) k += badAt(E, x + s * u + c * w, z + c * u - s * w, rr0); if (!b || k < b.k) b = { k, x, z, a }; } } if (b.k < .35 + r * .2) break; } E.T.push([b.x, b.z, ly]); return b;
  }
  function settle(inc, one) {
    if (G.dry) return; const V = one ? [one] : G.victims.filter(v => v.inc === inc && !v.inside && !v.water && !v.trap && !v.car), H = one ? [] : G.hazards.filter(h => h.inc === inc && PH.includes(h.h) && h.h !== 'jam'); if (!V.length && !H.length && !G.suspects.some(s => s.inc === inc)) return; const E = inc.env || (inc.env = room0(inc)); E.lrt = inc.wreck === 'lrt'; if (!one) E.T = [];
    H.forEach(h => { const p = put(E, inc, h.x, h.z, inc.th + 1.5708, 1); h.x = p.x; h.z = p.z; V.forEach(v => { if (v.hold) { v.x = p.x; v.z = p.z; } }); }); (one ? [] : G.suspects.filter(s => s.inc === inc)).forEach(s => { const p = put(E, inc, s.x, s.z, s.a, 0); s.x = p.x; s.z = p.z; }); V.forEach(v => { if (v.hold) return; const ly = v.sev !== 'G', p = put(E, inc, v.x, v.z, v.a, ly); v.x = p.x; v.z = p.z; if (ly) v.a = p.a; });
  }
  /* 報案虛實：vague 講唔清楚最緊要嗰句，exag 報大數。追問（ask）會用時間換真相 */
  function noise(inc) { if (G.tut || G.dry || inc.sc.big || inc.sc.prank || inc.k === 'chase' || G.li < Data.at.noise || G.cn < 2) return; const q = R(), n = Object.values(inc.ideal).reduce((a, b) => a + b, 0); if (q < .2) { inc.vague = 1; inc.say[inc.say.length - 1] = pick(Data.vague); } else if (q < .33 && n < 3) { inc.exag = 1; inc.say.push(pick(Data.exag)); } }
  function truth(inc) {
    if (inc.sc.prank) return '「嘻嘻…」對方笑咗兩聲。應該係惡作劇。'; const V = iv(inc).filter(live), c = f => V.filter(f).length, a = [], A = c(v => v.sev === 'A' && !v.ok), Rr = c(v => v.sev === 'R' && !v.ok), Yy = c(v => v.sev === 'Y' && !v.ok && !v.hold), Gg = c(v => v.sev === 'G' && !v.ok), t = c(v => v.trap || v.inside), f = ifr(inc).length, u = is(inc).length, z = ih(inc);
    if (A) a.push(`${A} 個冇呼吸`); if (Rr) a.push(`${Rr} 個重傷`); if (Yy) a.push(`${Yy} 個受傷`); if (Gg) a.push(`${Gg} 個輕傷`); if (!a.length) a.push(z.some(h => h.h === 'calm') ? '當事人要睇醫生' : '冇人受傷'); if (t) a.push(`${t} 個困住咗`); if (f) a.push(f > 1 ? `燒緊 ${f} 處` : '得一個火頭'); if (u) a.push(`${u} 個疑犯`); if (z.some(h => h.h === 'leak')) a.push('有嘢漏緊'); if (z.some(h => h.men > 1)) a.push('要多啲警員先勸得住'); return '「我睇清楚喇：' + a.join('，') + '。」';
  }
  const canAsk = inc => !inc.known && !inc.done && inc.lines >= inc.say.length && !inc.asking && !inc.asked2;
  function ask(inc) { if (!canAsk(inc)) return false; inc.asking = G.t + 1.6; return true; }
  // 唔派車，收線。惡作劇就啱；真係有事就會再打嚟
  function hang(inc) {
    if (inc.known || inc.done || [...inc.sent].some(v => v.inc === inc)) return ''; if (inc.sc.prank) { inc.known = true; inc.n = inc.sc.real; inc.resp = 0; inc.ont = true; G.st.ont++; G.st.prank++; finish(inc); return 'ok'; }
    if (inc.hung) return 'no'; inc.hung = 1; trust(-6, inc.x, inc.z, '收錯線'); inc.vague = 0; inc.asked2 = 1; inc.say.push(truth(inc)); inc.lines = inc.say.length; say('報案人再打嚟：真係有事呀！', 'bad', inc); return 'bad';
  }
  function victim(inc, sev, x, z, q = {}) {
    const v = Object.assign({ id: uid++, inc, sev, x, z, a: rr(0, 6), life: sev === 'A' ? 70 : sev === 'R' ? 82 : 100, stab: 0, st: 'out', trap: 0, cut: 0, inside: 0, high: 0, floor: 0, skin: Math.floor(R() * 5), cpr: -9, by: null }, q);
    G.victims.push(v); return v;
  }
  function fire(inc, x, y, z, hp, g, lx) { const f = { id: uid++, inc, x, y, z, lx: lx || 0, hp, g: g || 0, sp: rr(9, 16), wet: 0 }; G.fires.push(f); return f; }
  const iv = inc => G.victims.filter(v => v.inc === inc), ifr = inc => G.fires.filter(f => f.inc === inc && f.hp > 0), ih = inc => G.hazards.filter(h => h.inc === inc && !h.done), is = inc => G.suspects.filter(s => s.inc === inc && ['act', 'flee', 'grab', 'held'].includes(s.st));
  const PH = ['jam', 'calm', 'ask']; // 警察處理嘅項目
  const live = v => ['out', 'carry'].includes(v.st);
  const heat = inc => ifr(inc).reduce((a, f) => a + f.hp, 0) / 3.6;
  const at = inc => G.vehicles.filter(v => v.inc === inc && v.st === 'scene');
  const pumpAt = inc => at(inc).filter(v => v.T.tank && (v.hyd || v.water > 0)).sort((a, b) => (b.hyd - a.hyd) || (b.T.tank - a.T.tank))[0];
  const upv = (k, r) => 1 + (G.up[k] || 0) * r;

  function reportOf(inc) {
    const v = iv(inc).filter(live), t = v.filter(a => a.trap || a.inside).length, a = [];
    if (v.length) a.push(v.length + ' 名傷者'); if (t) a.push(t + ' 人被困'); const f = ifr(inc).length; if (f) a.push(f + ' 個火頭');
    const s = is(inc).length; if (s) a.push(s + ' 名疑犯'); if (ih(inc).some(h => h.h === 'calm')) a.push('要慢慢安撫'); if (ih(inc).some(h => h.h === 'leak')) a.push('有氣體洩漏，隨時爆炸'); if (v.some(q => q.high)) a.push('高層要鋼梯');
    return a.join('、') || '情況受控';
  }
  // 現場真正需要幾多車（家族：amb / fire / ladder / pol）
  function need(inc) {
    if (inc.k === 'chase') return { amb: 0, fire: 0, ladder: 0, pol: inc.chs === 'stop' ? Math.ceil(is(inc).length / 2) : 2 };
    const V = iv(inc).filter(v => v.st === 'out' || v.st === 'carry'), hurt = V.filter(v => !v.ok), n = hurt.filter(v => v.sev !== 'G').length, cap = G.up.stretch ? 2 : 1, fr = ifr(inc), hz = ih(inc), su = is(inc).length;
    const o = { amb: Math.max(Math.ceil(n / cap), hurt.length - n), fire: 0, ladder: 0, pol: 0 };
    if (fr.length) o.fire = Math.ceil(fr.length / 2); if (V.some(v => v.inside || v.trap > v.cut) || hz.some(h => !PH.includes(h.h))) o.fire = Math.max(1, o.fire); if (V.filter(v => v.trap > v.cut).length > 2 || (fr.length && V.some(v => v.inside))) o.fire = Math.max(2, o.fire);
    if (V.some(v => v.high)) o.ladder = 1; if (su) o.pol = Math.ceil(su / 2); hz.forEach(h => { if (h.men) o.pol = Math.max(h.men, o.pol); }); if (hz.some(h => h.h === 'jam') || (inc.road && !inc.cordon && (hurt.length || fr.length)) || inc.residents > 3) o.pol = Math.max(1, o.pol); return o;
  }
  const fam = v => v.type === 'mctc' ? 'mct' : v.svc === 'A' ? 'amb' : ['ladder', 'hp'].includes(v.type) ? 'ladder' : v.svc === 'F' ? 'fire' : 'pol';
  function lack(inc) {
    if (!inc.known) return []; const n = need(inc), h = { amb: 0, fire: 0, ladder: 0, pol: 0, mct: 0 }, nf = ifr(inc).length; G.vehicles.forEach(v => { if (v.inc === inc && ['go', 'scene'].includes(v.st)) h[fam(v)] += ['rescue', 'lru'].includes(v.type) && (nf > 1 || nf && v.st === 'scene' && v.water <= 0) ? 0 : v.type === 'amb' ? (v.load.length < v.cap ? 1 : 0) : v.type === 'van' ? 2 : v.type === 'moto' ? 0 : 1; });
    const o = []; for (const k in n) { let d = n[k] - h[k]; if (k === 'ladder' && !G.vehicles.some(v => fam(v) === 'ladder')) d = 0; if (d > 0) o.push([k, d]); } return o;
  }
  const FAM = { amb: '救護車', fire: '泵車', res: '搶救車或泵車', ladder: '鋼梯車', pol: '警車' }, lackText = inc => lack(inc).map(l => FAM[l[0] === 'fire' && !ifr(inc).length ? 'res' : l[0]] + (l[1] > 1 ? ' ×' + l[1] : '')).join('、');
  /* 提示模式：建議而家應該派邊幾部車。回傳 { w: 仲欠嘅家族, v: 車輛 }；最近、啱用、唔多唔少 */
  function suggest(inc) {
    const w = {}, have = { amb: 0, fire: 0, ladder: 0, pol: 0 }; if (inc.known) lack(inc).forEach(l => w[l[0]] = l[1]); else { G.vehicles.forEach(v => { if (v.inc === inc && ['go', 'scene'].includes(v.st) && v.type !== 'moto' && v.type !== 'mctc') have[fam(v)] += v.type === 'van' ? 2 : 1; }); for (const k in inc.ideal) { const d = inc.ideal[k] - have[k]; if (d > 0) w[k] = d; } }
    const A = G.vehicles.filter(v => ['idle', 'back'].includes(v.st) && !v.load.length && v.inc !== inc).map(v => ({ v, e: eta(v, inc) })), out = [], nf = ifr(inc).length, trapN = iv(inc).some(q => q.trap > q.cut) || ih(inc).some(h => ['tree', 'mud', 'steel', 'leak'].includes(h.h));
    const take = (f, n, c) => { const L = A.filter(q => f(q.v) && !out.includes(q.v)).sort((a, b) => (c ? c(a) - c(b) : a.e - b.e)); while (n > 0 && L.length) { const q = L.shift(); out.push(q.v); n -= q.v.type === 'van' ? 2 : 1; } };
    if (w.amb) take(v => v.type === 'amb', w.amb);
    if (w.fire) take(v => nf > 1 ? v.type === 'pump' : ['pump', 'lru', 'rescue'].includes(v.type), w.fire, q => q.e * (trapN && q.v.T.tool ? .75 : 1));
    if (w.ladder) take(v => fam(v) === 'ladder', w.ladder); if (w.pol) take(v => v.svc === 'P', w.pol, q => q.e + (q.v.type === 'van' && w.pol < 2 ? 6 : 0));
    // 心臟停頓：最近嘅泵車或者電單車快過救護車好多，就叫埋佢先遣急救
    if (!inc.known && inc.sid === 'arrest' && !inc.sent.size) { const a = out.find(v => v.type === 'amb'), e = a ? eta(a, inc) : 1e9, m = A.filter(q => q.v.type === 'moto').sort((x, y) => x.e - y.e)[0], p = A.filter(q => q.v.type === 'pump').sort((x, y) => x.e - y.e)[0]; if (m && m.e < e - 1) out.push(m.v); else if (p && p.e < e - 3) out.push(p.v); }
    return { w, v: out };
  }
  // ---------- 派車 ----------
  const tired = v => v.fat >= Data.fat.tired, vspd = v => v.T.speed / 17 * G.spd * G.mod.spd * (1 + upv('speed', .08) - 1) * (1 + v.lv * Data.xp.drive) * (tired(v) ? .88 : 1);
  /* 有任務在身（途中、現場、送院）唔可以再派；想改派要先召回，變返「回程」先得 */
  const canGo = v => ['idle', 'back'].includes(v.st) && !v.load.length && !v.inn;
  // 最近真實街井（冇就用路邊）
  const hyd = f => { const H = City.hyd; let b = null, bd = 60; if (H) for (const h of H) { const d = hyp(h[0] - f.x, h[1] - f.z); if (d < bd) { bd = d; b = h; } } return b ? { x: b[0], z: b[1], real: 1 } : f.L(9, -5); };
  /* ETA：每單個案計一次「去呢度嘅成本場」，所有車即刻查到，守單程、禁轉、真實路程 */
  const EK = 1 / 3.55, fld = q => q.fd || (q.fd = City.N.field(q.tg)), eta0 = (v, q) => { const F = fld(q); let b = 1e9; Traffic.srcOf(v).forEach(p => { const c = p.c + City.N.togo(F, q.tg, p.d, p.s); if (c < b) b = c; }); return b * EK / vspd(v); };
  function eta(v, inc) { if (v.inc === inc && v.st === 'scene') return 0; return eta0(v, inc) + (v.st === 'idle' ? 1.6 : 0); }
  // 剩返幾多秒到目的地
  const left = v => v.path ? Traffic.left(v, vspd(v) * (v.st === 'back' ? .66 : 1)) + Math.max(0, v.wait) : 0;
  function free(v) { if (v.slot) { v.slot.v = null; v.slot = null; } }
  function dispatch(v, inc) {
    if (!canGo(v) || inc.done || (v.inc === inc && v.st !== 'back') || inc.k === 'chase' && v.svc !== 'P') return false;
    if (v.st === 'scene' || (v.st === 'board')) { board(v, { inc }); inc.sent.add(v); return true; }
    free(v); if (!go(v, inc)) return false; inc.sent.add(v); return true;
  }
  const atBay = v => { const st = City.st[v.bsv][v.si], b = v.bay; return { k: 'bay', out: [[b.x, b.z], [b.out.x, b.out.z], ...st.w], join: st.j, z: st.zo, key: Traffic.reg('O' + st.sk, YD(st), 1) }; };
  // 局站閘口使用權：出車共用一條 key，入車每部獨立，令出入唔會撞
  const YD = st => { const i = 'AFPH'.indexOf(st.t) * 10 + (City.st[st.t].indexOf(st)); return [[-8e5 - i * 99, 0], [-8e5 - i * 99, 1]]; };
  // 泊位 → 行車目標
  function goalAt(v, inc, s) { const N = City.N, f = inc.f, e = N.E[f.e], lat = s.mid ? 0 : s.sd * (e.w / 2 - v.wid / 2 - .3), g = { T: {}, of: d => s.mid ? (d & 1 ? -1 : 1) * inc.cl().l : (d & 1 ? -1 : 1) * f.sg > 0 ? -lat : lat }; for (const k of [0, 1]) { const d = f.e * 2 + k; if (N.ok(d) && (inc.tg[d] != null)) g.T[d] = clamp(k ? e.L - e.t1 - s.es : s.es - e.t0, 2, N.len(d) - 2); } return g; }
  /* 到埗先定泊位：邊架先到邊架泊近啲，後到嘅跟住前面嗰架車尾泊，唔使穿過已經泊好嘅車，亦唔會塞住 */
  function reslot(v) {
    v.rsl = 1; const inc = v.inc, N = City.N, P = v.path; if (!inc || !P || !P.end || P.end.d >> 1 !== inc.f.e || !v.slot) return; const f = inc.f, e = N.E[f.e], side = -(P.end.d & 1 ? -1 : 1) * f.sg, sg = f.sg * side, GAP = 3.6;
    const K = G.vehicles.filter(o => o !== v && o.slot && o.slot.e === f.e && (['scene', 'board'].includes(o.st) || o.st === 'go' && o.rsl)).map(o => ({ u: (o.slot.es - f.s) * sg, sd: o.slot.mid ? 0 : o.slot.sd, l: o.len })), u0 = (inc.k === 'bus' ? 13 : inc.b ? 10.5 : 9.4) * U + Math.max(0, v.len - 6.7) / 2, C = [];
    if (fam(v) === 'ladder' && inc.b && !K.some(o => Math.abs(o.u) < (o.l + v.len) / 2 + 1.5)) C.push([-9, 0, -1, K.some(o => o.sd <= 0 && o.u > 0 && o.u < 30) ? 1 : 0]);
    for (const sd of e.w >= 12.4 && inc.k !== 'bus' ? [-1, 1] : [-1]) { let u = u0; K.filter(o => (o.sd === sd || !o.sd) && o.u > -4).sort((a, b) => a.u - b.u).forEach(o => { if (o.u + (o.l + v.len) / 2 + GAP > u) u = o.u + (o.l + v.len) / 2 + GAP; }); C.push([u + (sd > 0 ? 7 : 0), u, sd, 0]); let w = -u0; K.filter(o => o.sd === sd && o.u < 4).sort((a, b) => b.u - a.u).forEach(o => { if (o.u - (o.l + v.len) / 2 - 17 < w) w = o.u - (o.l + v.len) / 2 - 17; }); C.push([-w + 45 + (sd > 0 ? 7 : 0), w, sd, 0]); }
    C.sort((a, b) => a[0] - b[0]); if (api.dbs) api.dbs(v, K, C, u0, side, e); for (const [, u, sd, mid] of C) { const q = inc.mk(side * u / U, sd, 1); if (!q) continue; { const d = P.end.d, sd0 = d & 1 ? e.L - e.t1 - q.es : q.es - e.t0, g = goalAt(v, inc, q); if (!mid && sd0 - v.len / 2 < 20 && Math.abs(g.of(d) - N.off(d, N.nl(d) - 1, e.w)) < v.wid / 2 + 1.9) continue; } /* 唔好泊喺路口出嚟嗰條線，會塞住後面啲車 */ if (!mid && !v.slot.mid && v.slot.sd === sd && Math.abs(q.es - v.slot.es) < 1.2) return; const was = v.slot; was.v = null; q.v = v; q.mid = mid; v.slot = q; inc.xs.push(q); const c = inc.cl(); Traffic.close.set(f.e, c); Traffic.scn.set(f.e, c); const g = goalAt(v, inc, q); { let m = u < 0 && !mid ? 15 : 24; if (!mid) K.forEach(o => { if (o.sd === sd) { const b = (u < 0 ? o.u - u : o.u - u) - (o.l + v.len) / 2; if (b > 0) m = Math.min(m, b + 3); } }); g.tl = Math.max(7, m); } if (Traffic.plan(v, g, blockedSet(inc))) { v.goal = g; return; } was.v = v; v.slot = was; q.v = null; return; }
  }
  // 出位：前面泊住嘅車離我車頭幾遠（冇就 0）。好近就要原地擺車頭，唔太近就早啲打軚
  const tight = v => { const a = v.at; if (!a || a.k !== 'rd') return 0; const p = City.N.dat(a.d, a.s, []); let m = 0; for (const o of G.vehicles) { if (o === v || o.hide || o.path || !['scene', 'board', 'unload'].includes(o.st)) continue; const dx = o.x - v.x, dz = o.z - v.z, f = dx * p[2] + dz * p[3] - (v.len + o.len) / 2, l = Math.abs(dx * p[3] - dz * p[2]); if (f > -v.len / 2 && f < 26 && l < 2.3 && (!m || f < m)) m = Math.max(.1, f); } return m; };
  function go(v, inc) {
    if (inc.chs === 'run') return Chase.go(kit, v, inc);
    const N = City.N, f = inc.f, e = N.E[f.e], bl = blockedSet(inc), pk = Traffic.peek(v, inc.tg, bl); if (!pk) return false;
    // 由邊邊嚟就泊邊邊，由近現場嗰格開始，唔使穿過其他車
    const tu = (pk.d & 1 ? -1 : 1) * f.sg, side = -tu, lad = fam(v) === 'ladder', rank = q => (Math.abs(q.lx) < 5 ? lad ? -50 : 90 : Math.abs(q.lx)) + (Math.sign(q.lx) === side || !q.lx ? 0 : 19) + (q.sd > 0 ? 6 : 0);
    // 已經有車泊咗／正駛去嘅位（包括隔籬個案）唔再揀；短路泊滿就喺成條路揾最闊落嗰格
    const occ = G.vehicles.filter(o => o !== v && o.slot && ['go', 'scene', 'board'].includes(o.st)).map(o => o.slot), gap = q => occ.reduce((m, o) => Math.min(m, hyp(o.x - q.x, o.z - q.z)), 99);
    const s = inc.slots.filter(q => !q.v && gap(q) > 7.4).sort((a, b) => rank(a) - rank(b))[0] || (() => { let b = null, bg = -1; for (let es = e.t0 + 5; es <= e.L - e.t1 - 5; es += 3) for (const sd of e.w >= 8.4 ? [-1, 1] : [-1]) { const q = inc.mk((es - f.s) / (f.sg * U), sd, 1); if (!q) continue; const g = Math.min(gap(q), 11) - Math.abs(es - f.s) * .02 - (sd > 0 ? .5 : 0); if (g > bg) { bg = g; b = q; } } if (b) b.tmp = 1; return b; })() || (q => ({ ...q, lx: q.lx + side * 6, tmp: 1 }))(inc.slots[inc.slots.length - 1] || { x: f.x, z: f.z, lx: side * 9, lz: -3, sd: -1, es: f.s, th: f.th });
    const G0 = goalAt(v, inc, s); v.rsl = 0;
    s.v = v; v.slot = s; const c0 = inc.cl(); Traffic.close.set(f.e, c0); Traffic.scn.set(f.e, c0); const was = v.st; v.sir = 1; if (!Traffic.plan(v, G0, bl)) { free(v); return false; }
    v.inc = inc; v.wait = was === 'idle' ? 1.3 + 1.1 * G.vehicles.filter(o => o !== v && o.bsv === v.bsv && o.si === v.si && o.st === 'go' && hyp(o.x - o.bay.x, o.z - o.bay.z) < 9).length : 0; v.st = 'go'; v.hyd = false; v.goal = G0; emit('go', { v, inc }); return true;
  }
  const blockedSet = me => { const b = new Set(); if (G.block) { b.add(G.block.k * 2); b.add(G.block.k * 2 + 1); } G.incidents.forEach(i => { if (!i.done && i !== me && i.chs !== 'run' && i.f.e !== (me && me.f.e)) { b.add(i.f.e * 2); b.add(i.f.e * 2 + 1); } }); return b; };
  function board(v, next) { v.next = next; v.st = 'board'; v.ladder = null; v.crew.forEach(p => { if (p.st !== 'in') setTask(p, { k: 'board' }); }); }
  function recall(v) { if (v.st === 'scene') board(v, { base: 1 }); else if (v.st === 'go') { free(v); if (v.wait > 0 && v.at && v.at.k === 'bay' && !(v.s > .3)) { park(v); v.wait = 0; v.st = 'idle'; v.inc = null; return; } /* 仲未開出車房就唔使兜一圈 */ v.inc = null; v.st = 'back'; home(v); } }
  /* 頂更：將車調去另一間局站候命。救護車可以去救護站或者消防局；消防車只可以去消防局，
     救護站同消防局同址先例外；警車只喺警署之間調動。 */
  const canStand = (v, sv, si) => !isOpen(sv, si) ? false : v.type === 'moto' ? motoOk(sv, si) : sv === v.svc || v.svc === 'A' && sv === 'F' || v.svc === 'F' && sv === 'A' && Data.coSite.includes(City.st.A[si].g);
  function standby(v, sv, si) {
    if (!['idle', 'back'].includes(v.st) || v.load.length || v.inn || !canStand(v, sv, si) || v.bsv === sv && v.si === si) return false; const bi = bayFree(sv, si); if (bi < 0) return false;
    v.bsv = sv; v.si = si; v.bi = bi; v.bay = City.bay(sv, [si, bi]); v.join = City.st[sv][si].j; home(v); return true;
  }
  const away = v => v.bsv !== v.hsv || v.si !== v.hsi;
  function hospital(v) { if (v.st === 'scene' && v.load.length) { board(v, { hosp: 1 }); return true; } return false; }
  // 歸隊：到閘口 → 入院 → 原地轉向 → 倒車入位；冇院落嘅站就由馬路直接倒車入位
  function home(v) {
    const N = City.N, st = City.st[v.bsv][v.si], b = v.bay, e = N.E[st.j.e], T = {}, hx = Math.sin(b.th), hz = Math.cos(b.th), yd = st.w.length; v.st = 'back'; v.inc = null; v.hyd = false; v.sir = 0; const j = yd ? st.j : N.near(b.x + hx * 7, b.z + hz * 7, q => q.i === st.j.e, 90) || st.j;
    for (const k of [0, 1]) { const d = st.j.e * 2 + k; if (N.ok(d)) T[d] = clamp((k ? e.L - e.t1 - j.s : j.s - e.t0) + (yd ? -9 : 7.5), 1, N.len(d) - 1); }
    const g = { T, calm: 1, fin: (P, d, s, free) => { const a = N.dat(d, s, []), n = P.X.length - 1, x = P.X[n], z = P.Z[n], s0 = P.L, Y = City.y; let c; if (yd) { const W = st.w.slice().reverse(), q = W[1] || [b.out.x, b.out.z], l = hyp(q[0] - W[0][0], q[1] - W[0][1]) || 1; c = N.bez([x, z, a[2], a[3]], [W[0][0], W[0][1], (q[0] - W[0][0]) / l, (q[1] - W[0][1]) / l], []); { const o = [b.out.x, b.out.z], L = []; for (let k = 0; k <= Math.min(2, W.length - 1); k++) L.push(c.map(p => [p[0], p[1]]).concat(W.slice(1, W.length - k), [o])); free(P, Traffic.pickWay(L, st.sk + v.bi + '>' + d), 17, 0, Y, undefined, 1); } const m = P.X.length - 1; P.pv.push({ s: P.L, a0: Math.atan2(P.X[m] - P.X[m - 1], P.Z[m] - P.Z[m - 1]), a1: b.th, t: 2 }); free(P, [[b.out.x, b.out.z], [b.x, b.z]], 7, 1, Y); } else { c = N.bez([x, z, -a[2], -a[3]], [b.x, b.z, -hx, -hz], []); free(P, c, 9, 1, Y); } P.inn = s0; P.zn.push({ z: st.zo, key: Traffic.reg('I' + st.sk + ':' + v.id, YD(st), 1), s0: s0 + 1, s1: P.L + 20 }); } };
    v.goal = g; if (!Traffic.plan(v, g, blockedSet())) { v.path = null; park(v); }
  }
  const park = v => { const b = v.bay; if (v.path) Traffic.drop(v); v.path = null; v.inn = 0; v.x = b.x; v.z = b.z; v.a = b.th; v.y = City.y(b.x, b.z); v.at = atBay(v); v.sp = 0; v.lat = 0; v.sir = 0; v.hide = 0; };

  // 急症室要等幾耐（秒）
  const hwait = h => (4 + h.base + Math.floor(h.q) * 2.4 + G.vehicles.filter(o => o.st === 'unload' && o.hosp === h).length * 2) * G.mod.hosp;
  const heta = (v, h) => eta0(v, h) + hwait(h);
  // 急症室門口使用權：同一個方向嘅可以跟住行，對頭嘅就輪流過
  const hzk = (h, k) => { const i = G.hosps.indexOf(h); return Traffic.reg('HX' + i + k, [[-7e5 - i * 99, 0], [-7e5 - i * 99, 1]], 1); };
  /* 送院。急症室門口：最早到嗰架泊最入，後到嘅跟住前面嗰架車尾泊（到門口先定位），唔使穿過其他車 */
  function toHosp(v, h, re) {
    const N = City.N; if (!re) v.rs = 0; v.hosp = h; v.hospN = h.n; v.hf = h.f || null; v.sir = 1; let g; if (h.ext) { g = { T: h.tg }; v.hs = -1; } else {
      const f = h.f, e = N.E[f.e], pk = Traffic.peek(v, h.tg, null), d = v.path && v.path.end && v.path.end.d >> 1 === f.e && re ? v.path.end.d : pk ? pk.d : f.e * 2, L = N.len(d), c0 = d & 1 ? e.L - e.t1 - f.s : f.s - e.t0, deep = clamp(Math.max(c0 + 7, Math.min(L - 12, 34)), 5, L - 3), pos = o => o.hsd === d ? o.hss : null;
      let s = deep; if (re) G.vehicles.filter(o => o !== v && o.hosp === h && o.hsd === d && (o.st === 'unload' || o.st === 'hosp' && o.rs || o.st === 'back' && o.path && o.s < 3)).map(o => ({ s: pos(o), l: o.len })).sort((a, b) => b.s - a.s).forEach(o => { const q = o.s - (o.l + v.len) / 2 - 2.8; if (q < s) s = q; }); if (s < 4) s = Math.min(L - 3, deep + 9.6); if (re && Math.abs(s - v.hss) < .6) return; v.hs = 0; v.hsd = d; v.hss = s; const lat = -(e.w / 2 - v.wid / 2 - .25), T = { [d]: s }; if (!re && !e.one) T[d ^ 1] = L - s;
      g = { T, of: q => !e.one || (q & 1 ? -1 : 1) * f.sg > 0 ? -lat : lat, /* 雙程院內路一定泊左邊，唔逆線 */ fin: P => { v.hsd = P.end.d; if (P.end.d !== d) v.hss = P.end.s; P.zn.push({ z: h.st.zo, key: hzk(h, 'D' + (P.end.d & 1)), s0: Math.max(0, P.L - 26), s1: P.L + 20 }); P.zn.sort((a, b) => a.s0 - b.s0); } }; }
    v.goal = g; if (!Traffic.plan(v, g, blockedSet())) { v.path = null; arrive(v); }
  }
  function divert(v, i) { const h = G.hosps[i]; if (v.st !== 'hosp' || !h || v.hosp === h) return false; toHosp(v, h); say(`${v.name} 改送${h.n}`, 'info', v.from); return true; }
  function vehTick(v, dt) {
    { const F = Data.fat, fk = G.mod.fat; if (v.st === 'scene') v.fat = Math.min(100, v.fat + F.scene * fk * dt * (1 - v.lv * .15)); else if (['go', 'hosp'].includes(v.st)) v.fat = Math.min(100, v.fat + F.go * fk * dt); else if (v.st === 'idle') v.fat = Math.max(0, v.fat - F.rest * dt); if (tired(v) && !v.tw) { v.tw = 1; if (G.du) G.du.c.ti++; if (!G.tut) say(`${v.name} 隊員好攰，返局抖下先會快返`, 'warn'); } else if (v.fat < 40) v.tw = 0; }
    if (v.st === 'broke') { v.t -= dt; if (v.t <= 0) { v.st = 'idle'; say(v.name + ' 修理好，可以再派', 'good'); } return; }
    if (v.wait > 0) { v.wait -= dt; return; } if (v.late) { v.late = 0; v.hide = 0; home(v); return; }
    if (['go', 'back', 'hosp'].includes(v.st) && v.path) {
      if (v.st === 'go' && !v.rsl) { const E = v.path.end, i = v.inc, e = City.N.E[i.f.e]; if (E && E.d >> 1 === i.f.e ? v.path.L - v.s + (E.d & 1 ? e.L - e.t1 - i.f.s : i.f.s - e.t0) - E.s < 110 : v.path.L - v.s < 95) reslot(v); } /* 用離現場幾遠計先後，咁排隊次序先啱 */
      const k = vspd(v) * (v.st === 'back' ? .66 : 1) * (G.green > 0 ? 1.6 : 1) * (G.storm ? .92 : 1) * (v.jam ? .7 : 1); v.inn = v.path.inn != null && v.s > v.path.inn - 2 ? 1 : 0;
      if (v.st === 'hosp' && !v.rs && v.hs >= 0 && v.path.L - v.s < 75) { v.rs = 1; toHosp(v, v.hosp, 1); if (!v.path) return; }
      if (Traffic.step(v, dt, k, v.sir)) { const E = v.path.end, of = v.goal && v.goal.of ? v.goal.of(E.d) : 0; if (v.st === 'go' && v.inc && v.inc.chs === 'run') { v.path = null; v.at = Chase.onRoad(v) || v.at; return; } /* 飛車：去到兜截點就攔路等 */ v.path = null; v.at = { k: 'rd', d: E.d, s: E.s, of }; if (v.st === 'hosp') v.at.uc = 200; /* 醫院：順住院內環路離開，唔好喺急症室門口掉頭 */ arrive(v); } return;
    }
    if (v.st === 'scene' && v.at0 != null) { turn(v, v.at0, dt * 3.5); if (Math.abs(v.a - v.at0) < .004) { v.a = v.at0; v.at0 = null; } }
    if (v.st === 'scene') {
      const I = v.inc, idle = v.crew.every(p => p.st === 'idle' && !p.task && p.idle > 1);
      // 夠人就走：載咗傷者，而重傷者有人睇住先開車
      if (v.load.length && v.full && !(iv(I).some(q => q.st === 'out' && 'AR'.includes(q.sev) && q.stab < 100 && !q.inside) && !at(I).some(o => o !== v && o.svc !== 'P'))) { v.full = 0; const g = iv(I).find(q => q.st === 'out' && q.sev === 'G' && !q.inside && !q.ok && !q.hold && !I.sc.no); if (g && !v.load.some(q => q.sev === 'G')) { G.people.forEach(p => { if (p.task && p.task.t === g) setTask(p, null); }); g.st = 'veh'; g.car = v; v.load.push(g); } hospital(v); return; }
      if (idle && I.known) { v.free += dt; const n = need(I), rest = at(I).filter(o => o !== v && fam(o) === fam(v)).length; if (v.free > 3 && !v.load.length && (v.type === 'moto' && !iv(I).some(q => q.hold) || n[fam(v)] === 0 || rest >= n[fam(v)]) && !(v.svc === 'P' && !rest && I.road && !I.done)) { v.free = 0; say(v.name + ' 現場唔使幫手，歸隊候命', 'info', I); board(v, { base: 1 }); return; } } else v.free = 0;
    }
    if (v.st === 'idle') v.water = Math.min(tank(v), v.water + 20 * dt);
    if (v.st === 'back' && !v.path) home(v);
    if (v.st === 'board' && v.crew.every(p => p.st === 'in')) {
      const n = v.next || {}; free(v); v.next = null; v.hyd = false; if (v.at) v.at.sq = tight(v);
      if (v.load.length) { v.st = 'hosp'; v.inc = null; const h = G.hosps.filter(h => !h.ext).sort((a, b) => eta0(v, a) - eta0(v, b))[0]; v.from = v.load[0].inc; toHosp(v, h); say(`${v.name} 送院中，去${h.n}`, 'info', v.from); emit('hosp', { v }); }
      else if (n.inc && !n.inc.done) { v.st = 'back'; if (!go(v, n.inc)) home(v); } else home(v);
    }
    if (v.st === 'unload') { v.t -= dt; if (v.t <= 0) { if (v.at) v.at.sq = tight(v); v.load.forEach(q => save(q, v)); v.load = []; v.from = null; if (v.hs < 0) { const d = City.entry.in, p = City.N.dat(d, 3, []); v.hide = 0; v.x = p[0]; v.z = p[1]; v.y = p[5]; v.a = Math.atan2(p[2], p[3]); v.at = { k: 'rd', d, s: 3, of: 0, nou: 1 }; } else if (v.at && v.hosp && v.hosp.st) { v.at.z = v.hosp.st.zo; v.at.key = hzk(v.hosp, 'D' + (v.at.d & 1)); } say(`${v.name} 交收完傷者，回程，可以再派`, 'good'); home(v); } }
    if (v.ladder) ladderTick(v, dt);
  }
  function turn(o, a, k) { let d = a - o.a; while (d > Math.PI) d -= 6.2832; while (d < -Math.PI) d += 6.2832; o.a += d * Math.min(1, k); }
  function arrive(v) {
    if (v.st === 'back') { v.st = 'idle'; v.inc = null; park(v); if (v.held) { v.held = 0; } if (v.bye) { leave(v); return; } emit('home', { v }); return; }
    if (v.st === 'hosp') { v.t = v.tt = G.hospOn ? hwait(v.hosp) : (4 + G.vehicles.filter(o => o.st === 'unload' && o.hosp === v.hosp).length * 2.5) * G.mod.hosp; if (v.type === 'amb' && top(v)) v.t = v.tt = v.t / 2; if (G.up.crewA) v.t = v.tt = v.t * .7; v.st = 'unload'; if (v.hosp.ext) v.hide = 1; if (G.hospOn && v.hosp.q >= 1) v.hosp.q += .6; return; }
    const inc = v.inc; if (!inc || inc.done) { free(v); home(v); return; }
    if (v.slot && v.slot.th != null) { let d = v.slot.th - v.a; d -= Math.round(d / Math.PI) * Math.PI; if (Math.abs(d) < .6) v.at0 = v.a + d; } v.st = 'scene'; v.sc0 = { inc }; v.jobs++; v.slotTh = v.a; const lv = inc.f.I(v.x, v.z), c = lv.z > 0 ? 1 : -1;
    v.crew.forEach((p, i) => { p.st = 'idle'; { const w = inc.L(lv.x + (i - (v.crew.length - 1) / 2) * 1.1, lv.z + c * 1.9); p.x = w.x; p.z = w.z; } p.idle = 0; p.task = null; p.wp = null; p.src = null; });
    // 火警早到：火未蔓延，慳返好多車
    if (v.svc === 'F' && !inc.f1 && !G.tut) { inc.f1 = 1; const L = ifr(inc); if (L.length && !inc.sc.big && G.t - inc.t0 < inc.target * .62) { L.forEach(f => { f.hp *= .65; }); G.money += 30; say('消防早到，火勢未及蔓延', 'good', inc); } }
    if (!inc.known) { inc.known = true; inc.n = inc.sc.real; inc.report = reportOf(inc); say(v.name + ' 報告：' + inc.n + '，' + inc.report, 'arrive', inc); }
    if (inc.resp === undefined && (inc.sc.c === 'med' ? v.svc !== 'P' : inc.sc.c === 'crime' ? v.svc === 'P' : ['fire', 'special'].includes(inc.sc.c) ? v.svc === 'F' : true)) { inc.resp = G.t - inc.t0; inc.ont = inc.resp <= inc.target; G.st.resp.push(inc.resp); if (inc.ont) G.st.ont++; else trust(-4, inc.x, inc.z, '遲到'); emit('ontime', { inc }); }
    inc.askT = 0; if (G.mod.cordon && inc.road && !inc.cordon) { inc.cordon = true; inc.crowd = Math.min(inc.crowd, 2); say('交通部已經封好條路', 'good', inc); }
    emit('arrive', { v, inc }); if (v.svc === 'P' && inc.k === 'rob' && !inc.qd) tryAsk(inc, 1);
  }
  function save(q, v) {
    q.st = 'saved'; q.inc.savedN = (q.inc.savedN || 0) + 1; G.st.saved++; const m = Math.round(({ G: 20, Y: 50, R: 90, A: 120 })[q.sev0 || q.sev] * (.5 + q.life / 200)); G.money += m; cp(q.sev === 'G' ? 5 : 12); emit('saved', { q, m, v });
  }
  const trust = (n, x, z, why) => { if (n < 0 && !G.tut) n = -Math.max(1, Math.round(-n * G.mod.loss * (G.mode === 'end' ? .9 + (G.hr || 0) * .12 : Data.ease.loss))); if (n > 0 && G.mode === 'end') n = Math.max(0, Math.round(n * Math.max(0, 1 - (G.hr || 0) * .1))); G.trust = clamp(G.trust + n, 0, 100); emit('trust', { n, x, z, why }); };
  const cp = n => { G.cp = clamp(G.cp + (n > 0 ? n * G.mod.cp : n), 0, 100); };

  // ---------- 小人 ----------
  function setTask(p, t) {
    const o = p.task;
    if (o) { if (o.k === 'load' && p.carry) { p.carry.st = 'out'; p.carry.by = null; p.carry.x = p.x; p.carry.z = p.z + .6; p.carry = null; } if (o.t && o.t.by === p) o.t.by = null; if (p.st === 'inside') { p.x = p.inc0.door.x; p.z = p.inc0.door.z; } if (o.sus && o.sus.st === 'held') { o.sus.st = 'act'; o.sus.by = null; o.sus.cool = 0; } if (o.sus && o.sus.st === 'grab') { o.sus.st = 'act'; o.sus.by = null; } if (o.k === 'ladder' && p.v.ladder && p.v.ladder.p === p) p.v.ladder = null; }
    if (t && t.k !== 'ext') p.src = null; /* 冇射水就冇喉 */ p.task = t; p.idle = 0; p.wp = null; p.st = t ? 'busy' : 'idle'; p.anim = 'idle';
  }
  function moveTo(p, x, z, range, dt, spd) {
    const d = hyp(x - p.x, z - p.z); if (d <= range) { p.wp = null; return true; }
    if (!p.wp || hyp(p.wx - x, p.wz - z) > 1) { p.wp = City.walk(p.x, p.z, x, z); p.wx = x; p.wz = z; }
    const q = p.wp[0]; if (!q) { p.wp = null; return true; }
    const dx = q.x - p.x, dz = q.z - p.z, l = hyp(dx, dz), m = (spd || 5) * 1.35 * dt; turn(p, Math.atan2(dx, dz), dt * 12); p.anim = 'walk';
    if (l <= m) { p.x = q.x; p.z = q.z; p.wp.shift(); if (!p.wp.length) { p.wp = null; return hyp(x - p.x, z - p.z) <= range + .3; } } else { p.x += dx / l * m; p.z += dz / l * m; }
    return false;
  }
  const face = (p, x, z, dt) => turn(p, Math.atan2(x - p.x, z - p.z), dt * 10);
  const eff = p => (1 + p.v.lv * Data.xp.work) * (tired(p.v) ? .75 : 1) * (1 - (p.v.inc && !p.v.inc.cordon ? p.v.inc.crowd * .035 : 0));
  /* 傷者身邊嘅位（跟傷者瞓嘅方向：頭喺 -a、腳喺 +a）：c＝胸口側做心外壓、d＝對面側、h＝頭位（氣囊）。t.sd＝心外壓嗰邊 */
  const SEAT = { c: [-.42, .43, 1], d: [-.5, .6, -1], l: [.32, .5, -1], h: [-1.29, 0, 1] };
  function seat(t, k, p) {
    const s = Math.sin(t.a), c = Math.cos(t.a), at2 = (al, lt) => ({ x: t.x + s * al + c * lt, z: t.z + c * al - s * lt }); if (!t.sd) { const A = at2(-.42, .6), B = at2(-.42, -.6), E = t.inc && t.inc.env, f = q => (E ? badAt(E, q.x, q.z, .28) * 6 : City.val(q.x, q.z) & 1 ? 50 : 0) + hyp(q.x - p.x, q.z - p.z); /* 跪喺冇嘢阻住嗰邊 */ t.sd = f(A) <= f(B) ? 1 : -1; }
    const [al, l0, m] = SEAT[k], lt = l0 * m * t.sd, o = at2(al, lt); o.a = k === 'h' ? t.a : Math.atan2(-c * Math.sign(lt), s * Math.sign(lt)); return o;
  }
  const lying = t => t.sev !== 'G' && !(t.trap > t.cut);
  const around = (p, r) => ({ x: Math.cos(p.id * 2.4) * r, z: Math.sin(p.id * 2.4) * r });

  // 目標清單
  function targets(k, p) {
    const inc = p.v.inc; if (!inc || p.v.st !== 'scene') return [];
    const V = iv(inc).filter(v => v.st === 'out');
    switch (k) {
      case 'ext': return pumpAt(inc) ? ifr(inc) : [];
      case 'hyd': return !ifr(inc).length ? [] : at(inc).filter(v => v.type === 'pump' && !v.hyd);
      case 'search': return V.filter(v => v.inside && (!v.by || v.by === p));
      case 'ladder': return fam(p.v) === 'ladder' && (!p.v.ladder || p.v.ladder.p === p) ? V.filter(v => v.inside && v.high && (!v.by || v.by === p)) : [];
      case 'cut': return V.filter(v => v.trap > v.cut && !v.water);
      case 'swim': return V.filter(v => v.trap > v.cut && v.water);
      case 'seal': return ih(inc).filter(h => h.h === 'leak');
      case 'check': return ih(inc).filter(h => h.h === 'check');
      case 'tow': return ih(inc).filter(h => h.h === 'jam');
      case 'talk': return ih(inc).filter(h => h.h === 'calm' || h.h === 'ask');
      case 'clear': return ih(inc).filter(h => !['leak', 'check', ...PH].includes(h.h));
      case 'aid': return V.filter(v => !v.ok && !v.hold && !v.inside && !(v.water && v.trap > v.cut) && v.stab < 100 && (v.sev !== 'G' || !at(inc).some(q => q.svc === 'A')));
      case 'treat': return V.filter(v => !v.ok && !v.hold && !v.inside && !(v.water && v.trap > v.cut) && v.stab < 100);
      case 'help': return V.filter(v => v.stab < 100 && lying(v) && !v.ok && !v.hold && !v.inside && (p.role === 'A' ? 'ARY'.includes(v.sev) && tag('treat', v) : v.sev === 'A' && tag('aid', v)) && G.people.filter(q => q !== p && q.task && q.task.k === 'help' && q.task.t === v).length < (v.sev === 'A' ? 2 : 1));
      case 'load': return room(inc, p) ? V.filter(v => !v.inside && !v.hold && v.trap <= v.cut && (v.sev !== 'G' || !inc.sc.no && v.stab >= 100 && !V.some(q => q.sev !== 'G' && !q.ok)) && (!v.by || v.by === p)) : [];
      case 'arrest': return is(inc).filter(s => ['act', 'flee'].includes(s.st) && !s.hold && (!s.by || s.by === p));
      case 'cordon': return inc.cordon ? [] : [inc];
      case 'evac': return inc.residents > 0 || inc.crowd > 3 ? [inc] : [];
    } return [];
  }
  const room = (inc, p) => { const f = v => v.cap > v.load.length + v.crew.concat(...at(inc).filter(a => a !== v).map(a => a.crew)).filter(q => q !== p && q.task && q.task.k === 'load' && q.task.car === v).length; return p.v.cap && f(p.v) ? p.v : at(inc).find(v => v.cap && f(v)); };
  const SOLO = ['aid', 'search', 'ladder', 'treat', 'load', 'arrest', 'cordon', 'hyd', 'swim'];
  const sevW = { A: -60, R: -40, Y: -15, G: 0 };
  const tag = (k, t) => G.people.filter(q => q.task && q.task.k === k && q.task.t === t).length;
  function assign(p, k, t) {
    if (p.st === 'in' || p.v.st !== 'scene') return false;
    const inc = p.v.inc; if (p.task && p.task.k === k && (!t || p.task.t === t)) return true; let L = targets(k, p); if (t) L = L.filter(q => q === t);
    if (SOLO.includes(k)) L = L.filter(q => q === (p.task && p.task.t) || !(tag(k, q) || k === 'aid' && tag('treat', q)));
    if (!L.length) return false;
    if (k === 'search' && heat(inc) > 85) { emit('deny', { txt: '火勢太猛入唔到屋，先射水壓低火頭', p }); return false; }
    const c = q => hyp((q.x || inc.x) - p.x, (q.z || inc.z) - p.z) * .6 + tag(k, q) * (k === 'ext' ? 3 : 9) + (q.sev ? sevW[q.sev] : 0) - (k === 'ext' ? q.hp * .05 : 0);
    L.sort((a, b) => c(a) - c(b)); if (k === 'ladder' && !L[0]) return false;
    const T = { k, t: L[0], w: 0 }; if (k === 'load') T.car = room(inc, p); if (k === 'arrest') { T.sus = L[0]; }
    setTask(p, T); p.inc0 = inc; if (['search', 'load', 'arrest', 'ladder'].includes(k)) L[0].by = p; return true;
  }
  const AUTO = { F: ['ladder', 'hyd', 'ext!', 'swim', 'seal', 'cut', 'search', 'ext', 'check', 'aid', 'clear', 'help'], P: ['arrest', 'talk', 'cordon', 'evac', 'tow'], A: ['treat!', 'load!', 'treat', 'help', 'load'] };
  function autoPick(p) {
    const inc = p.v.inc;
    for (const k0 of AUTO[p.role]) {
      const k = k0.replace('!', '');
      if (k0 === 'treat!') { const L = targets('treat', p).filter(v => 'AR'.includes(v.sev)).sort((a, b) => a.life - b.life); if (L.some(v => !tag('treat', v) && assign(p, 'treat', v))) return true; continue; }
      if (k0 === 'ext!' && heat(inc) < 70) continue;
      if (k === 'hyd' && !(ifr(inc).length && !pumpAt(inc) || targets('hyd', p).some(v => v.water < 60 && ifr(inc).length && at(inc).filter(a => a.hyd).length === 0))) continue;
      if (k === 'load') { const L = targets('load', p).filter(v => v.stab >= 100 || (k0 === 'load' && p.idle > 3 && !tag('treat', v) && !tag('aid', v) /* 有人救緊就唔好搬走 */)).sort((a, b) => sevW[a.sev] - sevW[b.sev]); if (L.some(v => assign(p, 'load', v))) return true; continue; }
      if (k === 'search' && heat(inc) > 85) continue; if (assign(p, k)) return true;
    }
    return false;
  }

  function pTick(p, dt) {
    if (p.st === 'in') return;
    const T = p.task, v = p.v, inc = v.inc; if (p.st !== 'inside') p.anim = 'idle';
    if (!T) { p.idle += dt; if (v.auto && v.st === 'scene' && p.idle > .3 && (p.idle * 3 | 0) !== ((p.idle - dt) * 3 | 0) && autoPick(p)) return; if (v.st === 'scene' && v.svc === 'A') { const q = v.crew.find(q => q !== p && q.carry && q.carry.sev !== 'G'); if (q) { const n = v.crew.filter(o => o !== q && !o.task).indexOf(p), a0 = (p.x - q.x) * Math.sin(q.a) + (p.z - q.z) * Math.cos(q.a), l0 = (p.x - q.x) * Math.cos(q.a) - (p.z - q.z) * Math.sin(q.a), sd = l0 < 0 ? -1 : 1, al = n ? 1.35 : 2.55, lt = n ? .85 * sd : a0 < 2.1 ? .95 * sd : 0, /* 由床邊行去前面，唔會穿過張床 */ x = q.x + Math.sin(q.a) * al + Math.cos(q.a) * lt, z = q.z + Math.cos(q.a) * al - Math.sin(q.a) * lt; if (moveTo(p, x, z, .25, dt, 5.6 * (G.up.crewA ? 1.5 : 1)) || hyp(x - p.x, z - p.z) < 1.2) { turn(p, q.a, dt * 10); p.anim = n ? 'walk' : 'pull'; } return; } } if (v.st === 'scene' && p.idle > .6) { const n = v.crew.indexOf(p), w = v.svc === 'P' && inc.cordon && !n ? inc.L(-11 + 22 * (v.id % 2), 2.8) : { x: v.x + Math.cos(v.a) * 1.9 + Math.sin(v.a) * (n - 1.5) * 1.1, z: v.z - Math.sin(v.a) * 1.9 + Math.cos(v.a) * (n - 1.5) * 1.1 }; if (moveTo(p, w.x, w.z, .5, dt, 4)) { face(p, inc.x, inc.z, dt); if (v.svc === 'P' && !n && inc.cordon) p.anim = 'wave'; } } return; }
    const e = eff(p) * dt, t = T.t, done = () => setTask(p, null);
    const nextSame = () => { setTask(p, null); if (v.st === 'scene') assign(p, T.k); };
    const tool = upv('tool', .25) * toolOf(v), pol = v.svc === 'P' && top(v) ? 1.3 : 1;
    switch (T.k) {
      case 'move': if (moveTo(p, T.x, T.z, .2, dt)) done(); break;
      case 'board': if (moveTo(p, v.x + Math.cos(v.a) * 1.5, v.z - Math.sin(v.a) * 1.5, 1.3, dt, 7.5)) { p.st = 'in'; p.task = null; } break;
      case 'ext': {
        if (t.hp <= 0) return nextSame(); const pv = pumpAt(inc); if (!pv) { emit('deny', { txt: v.name + '：冇水喇！要接街井', p }); return done(); }
        if (!T.px) { const o = around(p, 1); if (t.g) { const a = (() => { const i = inc.f.I(p.x, p.z), j = inc.f.I(t.x, t.z); return Math.atan2(i.x - j.x, Math.max(1, i.z - j.z)) * .7 + o.x * .35; })(), j = inc.f.I(t.x, t.z), w = inc.L(j.x + Math.sin(a) * 5, j.z + Math.cos(a) * 5); T.px = w.x; T.pz = w.z; } else { const w = inc.L(t.lx + o.x * 3.4, -1.4 + o.z * .9); T.px = w.x; T.pz = w.z; } }
        if (moveTo(p, T.px, T.pz, .4, dt)) { face(p, t.x, t.z, dt); p.anim = 'spray'; p.src = pv; t.hp -= 4.6 * e * upv('water', .18) * (v.type === 'hp' ? 2 : 1); t.wet = .5; if (!pv.hyd) { pv.water = Math.max(0, pv.water - .8 * dt); if (pv.water <= 0) say(pv.name + ' 水缸用完，即刻接街井！', 'warn', inc); else if (pv.water < 35 && !pv.lowW) { pv.lowW = 1; say(pv.name + ' 水缸剩返三成，接街井啦', 'warn', inc); } } if (t.hp <= 0) { t.hp = 0; emit('fireout', { f: t }); G.st.fires++; if (!ifr(inc).length) { cp(10); say('火警救熄', 'good', inc); } nextSame(); } }
        break;
      }
      case 'hyd': if (t.hyd || t.inc !== inc) return done(); if (moveTo(p, inc.hydP.x, inc.hydP.z + .8, .5, dt)) { p.anim = 'work'; T.w += e / 3.5; if (T.w >= 1) { t.hyd = true; say(t.name + ' 接通街井，水源充足', 'good', inc); emit('ding', {}); done(); } } break;
      case 'search': {
        if (t.st !== 'out' || !t.inside) return nextSame();
        if (p.st !== 'inside') { if (moveTo(p, inc.door.x, inc.door.z, .6, dt)) { p.st = 'inside'; T.dur = (3.5 + t.floor * (t.high ? 2 : 1)) * (1 + heat(inc) / 120) * (t.ok ? 1.3 : 2); } }
        else { T.w += e / T.dur; if (T.w >= .5) t.life = Math.max(t.life, 1); if (T.w >= 1) { p.st = 'busy'; p.x = inc.door.x; p.z = inc.door.z; out(t, inc); emit('rescued', { q: t }); say('救出一名被困人士', 'good', inc); nextSame(); } }
        break;
      }
      case 'ladder': if (t.st !== 'out' || !t.inside) return nextSame(); if (moveTo(p, v.x + Math.cos(v.a) * 1.9, v.z - Math.sin(v.a) * 1.9, 1, dt)) { p.anim = 'work'; if (!v.ladder) v.ladder = { p, t, e: 0, ph: 0, hold: 0 }; } break;
      case 'cut': case 'swim': if (t.st !== 'out' || t.cut >= t.trap) return nextSame(); { const o = around(p, 1.1), w = t.water ? inc.L(0, inc.dw - 1.2) : { x: t.x + o.x, z: t.z + Math.abs(o.z) }; if (moveTo(p, w.x, w.z, .5, dt)) { face(p, t.x, t.z, dt); p.anim = 'work'; p.fx = t.water ? 'splash' : 'spark'; t.cut += e * (t.water ? 1 : tool); if (t.cut >= t.trap) { t.cut = t.trap; if (t.water) { const w = inc.L(1.5, 5.4); t.x = w.x; t.z = w.z; } else out(t, inc); emit('rescued', { q: t }); say(t.water ? '墮海人士救返上岸' : '被困傷者救出', 'good', inc); nextSame(); } } } break;
      case 'seal': case 'clear': case 'check': case 'tow': case 'talk': if (t.done) return nextSame(); { const o = around(p, 1.5); if (moveTo(p, t.x + o.x, t.z + Math.abs(o.z) + (t.h === 'leak' ? 0 : 1), .5, dt)) { face(p, t.x, t.z, dt); p.anim = T.k === 'talk' ? 'talk' : 'work'; p.fx = ['leak', 'check', ...PH].includes(t.h) ? '' : 'spark'; t.prog += e * (T.k === 'talk' ? pol : tool) / (t.men > 1 && tag('talk', t) < 2 ? 2.2 : 1); if (t.prog >= t.need) { t.done = true; cp(8); emit('ding', {}); if (t.h === 'calm') iv(inc).forEach(q => q.hold = 0); say({ leak: '洩漏已經堵塞，解除爆炸危險', check: '調查完，現場安全', jam: '現場處理完，交通回復正常', calm: '當事人冷靜返，願意去醫院', ask: '傾掂咗，事件平息', flood: '積水退咗，道路暢通', rope: '搜救完成，人已經落到安全地方', scaf: '棚架清走，現場安全', cat: '貓咪平安落地', jamf: '現場處理好，可以安全救人' }[t.h] || '障礙物清走，道路暢通', 'good', inc); nextSame(); } } } break;
      case 'aid': case 'treat': {
        if (T.k === 'aid' && tag('treat', t)) return done(); if (t.st !== 'out' || t.stab >= 100) return afterTreat(p, t); const ly = lying(t), o = ly ? seat(t, 'c', p) : t.sev === 'G' ? { x: t.x + Math.sin(t.a) * .72, z: t.z + Math.cos(t.a) * .72, a: t.a + Math.PI } : { x: t.x + (p.id % 2 ? .75 : -.75), z: t.z + .35 };
        if (moveTo(p, o.x, o.z, .1, dt)) { o.a === undefined ? face(p, t.x, t.z, dt) : turn(p, o.a, dt * 10); p.anim = ly ? t.sev === 'A' ? 'cpr' : 'tend' : 'check'; t.cpr = G.t; const r = { A: 8.5, R: 11, Y: 15, G: 22 }[t.sev] * upv('medic', .2) * G.mod.medic * (T.k === 'aid' ? .6 : 1) * (at(inc).reduce((a, q) => q.type === 'mctc' ? Math.max(a, top(q) ? 1.9 : 1.6) : a, 1)) * (v.type === 'moto' && top(v) ? 1.25 : 1) * (G.t - (t.hlp || -9) < .3 ? 1.5 : 1); t.stab += r * e; if (t.stab >= 100) { t.stab = 100; if (t.sev === 'A') { t.sev0 = 'A'; t.sev = 'R'; t.life = Math.max(t.life, 45); say('傷者恢復心跳！', 'good', inc); emit('rosc', { q: t }); } else emit('ding', {}); if (t.sev === 'G' && inc.sc.no) { t.st = 'walkoff'; inc.refuse = inc.sc.no === 1 ? '病人治理後自行離去' : '傷者拒絕送院，已簽名作實'; save2(t); say(inc.refuse, 'good', inc); } T.k === 'aid' ? done() : afterTreat(p, t); } }
        break;
      }
      case 'help': { // 幫手：心臟驟停一個揸氣囊、一個理 AED；其他傷者就喺對面側幫手包紮
        if (t.st !== 'out' || t.stab >= 100 || !(tag('treat', t) || tag('aid', t))) { done(); p.idle = .3; return; }
        if ((T.q = (T.q || .4) - dt) <= 0) { T.q = .5; if (p.role === 'A' ? targets('treat', p).some(q => !tag('treat', q)) : AUTO.F.some(k => { k = k.replace('!', ''); return !['help', 'aid', 'hyd'].includes(k) && targets(k, p).length; })) { done(); p.idle = .3; return; } }
        if (!T.r) T.r = t.sev === 'A' && !G.people.some(q => q !== p && q.task && q.task.k === 'help' && q.task.t === t && q.task.r === 'h') ? 'h' : t.sev === 'A' ? 'd' : 'l'; const o = seat(t, T.r, p); if (moveTo(p, o.x, o.z, .1, dt)) { turn(p, o.a, dt * 10); p.anim = T.r === 'h' ? 'bag' : 'tend'; t.hlp = G.t; }
        break;
      }
      case 'load': {
        const car = T.car; if (!p.carry && (t.st !== 'out')) return nextSame(); if (car.st !== 'scene') { const c2 = room(inc, p); if (!c2) return done(); T.car = c2; return; }
        if (!p.carry) { if (moveTo(p, t.x, t.z + .5, .5, dt)) { p.carry = t; t.st = 'carry'; t.by = p; } }
        else { t.x = p.x + Math.sin(p.a) * 1; t.z = p.z + Math.cos(p.a) * 1; t.a = p.a; const bx = car.x - Math.sin(car.a) * (car.len / 2 + .5), bz = car.z - Math.cos(car.a) * (car.len / 2 + .5); if (moveTo(p, bx, bz, .7, dt, 3.8 * (G.up.crewA ? 1.6 : 1))) { p.carry = null; t.st = 'veh'; t.car = car; car.load.push(t); emit('loaded', { q: t, v: car }); done(); car.full = car.load.length >= car.cap || !iv(inc).some(q => q.st === 'out' && q.sev !== 'G' && !q.ok); } }
        break;
      }
      case 'arrest': {
        const s = T.sus; if (s.st === 'gone' || s.st === 'caught') return nextSame();
        if (s.st !== 'held') { if (moveTo(p, s.x, s.z, 1.1, dt, 6.4)) { s.st = 'grab'; s.by = p; p.anim = 'work'; T.w += e * pol / 1.8; if (T.w >= 1) s.st = 'held'; } else if (s.st === 'grab') s.st = 'flee'; }
        else { s.x = p.x + Math.sin(p.a) * .9; s.z = p.z + Math.cos(p.a) * .9; s.a = p.a; if (moveTo(p, v.x, v.z, 2, dt, 5.2)) { s.st = 'caught'; v.held++; G.st.arrests++; G.money += 40; cp(8); emit('arrest', { s, m: 40 }); say(v.name + ' 拘捕一名疑犯', 'good', inc); nextSame(); } }
        break;
      }
      case 'cordon': { if (inc.cordon) return done(); const k = T.w < 1 ? -1 : 1; if (moveTo(p, inc.L(k * 12.6, 1).x, inc.L(k * 12.6, 1).z, .6, dt, 6)) { p.anim = 'work'; T.w += e / 1.4; if (T.w >= 1 && !inc.c1) inc.c1 = 1; if (T.w >= 2) { inc.cordon = true; inc.crowd = Math.min(inc.crowd, 2); emit('ding', {}); say('已經封路，現場安全', 'good', inc); done(); } } break; }
      case 'evac': if (inc.residents <= 0 && inc.crowd <= 2) { if (!inc.evd) { inc.evd = 1; say('疏散完成', 'good', inc); } return done(); } if (moveTo(p, inc.L(around(p, 2).x, -4 + p.id % 2).x, inc.L(around(p, 2).x, -4 + p.id % 2).z, .5, dt)) { p.anim = 'wave'; T.w += e; if (T.w > 1.3) { T.w = 0; if (inc.residents > 0) { inc.residents--; emit('evac', { inc }); } else inc.crowd = Math.max(0, inc.crowd - 1); } } break;
    }
  }
  const save2 = q => { q.inc.savedN = (q.inc.savedN || 0) + 1; G.st.saved++; G.money += 20; cp(5); emit('saved', { q, m: 20 }); };
  function afterTreat(p, t) { setTask(p, null); if (p.v.st !== 'scene') return; if (!iv(p.v.inc).some(q => q.st === 'out' && q !== t && 'AR'.includes(q.sev) && q.stab < 100 && !q.inside && !tag('treat', q)) && t.st === 'out' && t.trap <= t.cut && !t.inside && (t.sev !== 'G' || !p.v.inc.sc.no) && p.v.cap > p.v.load.length && assign(p, 'load', t)) return; p.idle = .3; }
  function out(t, inc) { const i = inc.safeN++; t.inside = 0; t.high = 0; t.trap = 0; t.cut = 0; if (t.ok) { t.x = inc.L(i * 1.6, -4.8).x; t.z = inc.L(i * 1.6, -4.8).z; t.st = 'walkoff'; save2(t); return; } const l = inc.f.I(t.x, t.z), w = inc.b ? inc.L(-5.5 + (i % 6) * 1.9, -4.7 + (i / 6 | 0) * 1.6) : inc.L(l.x, 2.8); t.x = w.x; t.z = w.z; settle(inc, t); }
  function ladderTick(v, dt) {
    const L = v.ladder, t = L.t, hp = v.type === 'hp', hs = (hp ? 1.35 : 1) / (top(v) ? 1.4 : 1); if (t.st !== 'out' || !L.p.task || L.p.task.k !== 'ladder') { v.ladder = null; return; }
    if (L.ph === 0) { L.e += dt / 2.6 / hs; if (L.e >= 1) { L.e = 1; L.ph = 1; } } else if (L.ph === 1) { L.hold += dt; if (L.hold > 1.2) L.ph = 2; } else { L.e -= dt / 2.4 / hs; if (L.e <= 0) { v.ladder = null; out(t, v.inc); if (hp) { const t2 = iv(v.inc).find(q => q.st === 'out' && q.inside && q.high && !q.by); if (t2) out(t2, v.inc); } emit('rescued', { q: t }); say('鋼梯救出一名高層住戶', 'good', v.inc); } }
  }

  // ---------- 現場演變 ----------
  function worldTick(dt) {
    const wet = G.storm ? .55 : 1;
    for (const f of G.fires) {
      if (f.hp <= 0) continue; f.wet -= dt; if (f.wet < 0) f.hp = Math.min(100, f.hp + (f.inc.bin ? .3 : ifr(f.inc).length > 2 ? 2.6 : 1.7) * G.hard * wet * G.mod.fire * dt); f.inc.dmg += f.hp * dt * .0035;
      if (!G.tut && f.hp > 78) { f.sp -= dt * wet * G.mod.fire; if (f.sp <= 0) { f.sp = rr(13, 20); const s = f.inc.spots; if (s.length) { s.sort((a, b) => hyp(a.x - f.x, a.y - f.y) - hyp(b.x - f.x, b.y - f.y)); const n = s.shift(); fire(f.inc, n.x, n.y, n.z, 25, n.g, n.lx); say('火勢蔓延！', 'warn', f.inc); } } }
    }
    for (const v of G.victims) {
      if (!['out', 'carry', 'veh'].includes(v.st) || v.held) continue;
      let d = { A: 1.35, R: .72, Y: .27, G: .02 }[v.sev]; if (v.ok || v.hold) d = 0; if (v.stab >= 100) d *= .12; else if (G.t - v.cpr < .3) d *= .1; if (v.st === 'veh') d *= .4; if (v.inside) d += Math.min(.5, heat(v.inc) * .006); if (v.water && v.trap > v.cut) d += .45;
      v.life -= d * dt * G.hard * 1.15 * G.mod.decay;
      if (!G.tut && v.sev === 'Y' && v.life < 45 && v.stab < 100) { v.sev = 'R'; say('一名傷者情況惡化', 'warn', v.inc); }
      if (v.life <= 0) { v.life = 0; if (v.st === 'veh') v.car.load = v.car.load.filter(q => q !== v); if (v.by && v.by.carry === v) v.by.carry = null; v.st = 'dead'; G.st.lost++; v.inc.lostN = (v.inc.lostN || 0) + 1; G.streak = 0; trust(-12, v.x, v.z, '失救'); v.dt = G.t; emit('lost', { q: v }); say('一名傷者不治', 'bad', v.inc); }
    }
    for (const s of G.suspects) {
      s.t += dt; if (['held', 'caught', 'gone', 'grab'].includes(s.st)) continue; const inc = s.inc;
      if (s.st === 'act') {
        s.a += Math.sin(s.t * 9 + s.id) * dt * 3;
        if (s.m === 'rob' && !s.hold && (s.t > 34 || at(inc).some(v => v.svc === 'P'))) { s.st = 'flee'; const L = City.N.N.filter(n => { const d = hyp(n.x - inc.x, n.z - inc.z); return d > 55 && d < 120; }); s.goal = L[(s.id * 7) % L.length] || inc.L(40, 2); if (!inc.fl) { inc.fl = 1; say('疑犯逃走！派警員追！', 'warn', inc); } }
        if (s.m === 'brawl' && s.t > 26 && !inc.b2) { inc.b2 = 1; victim(inc, 'Y', s.x + 2, s.z + 1.6); say('打鬥升級，又有人受傷', 'warn', inc); }
      } else if (moveTo(s, s.goal.x, s.goal.z, .6, dt, 3.5)) { s.st = 'gone'; G.st.gone++; trust(-5, s.x, s.z, '走甩'); say('有疑犯走甩咗', 'bad', inc); emit('gone', { s }); if (s.m === 'rob' && chaseOk() && R() < .6 && !G.suspects.some(o => o !== s && o.inc === inc && o.st === 'flee')) G.chq = { sid: 'chrob', at: [s.x, s.z], t: G.t + 2.5 }; }
    }
    for (const h of G.hazards) if (h.h === 'leak' && !h.done && !h.inc.done) { h.timer -= G.tut ? 0 : dt; if (h.timer < 15 && !h.w) { h.w = 1; say('仲有 15 秒就會爆炸！', 'warn', h.inc); } if (h.timer <= 0) explode(h); }
    for (const inc of G.incidents) if (!inc.done && inc.chs !== 'run') {
      const age = G.t - inc.t0, L = inc.say; if (inc.asking && G.t >= inc.asking) { inc.asking = 0; inc.asked2 = 1; if (!inc.known) { inc.say.push(truth(inc)); inc.lines = inc.say.length; emit('line', { inc }); } } if (!inc.known && inc.lines < L.length && !inc.asked2 && age > inc.lines * .9) { inc.lines++; emit('line', { inc }); }
      if (!inc.known && !G.tut && ![...inc.sent].some(v => v.inc === inc) && age > (inc.nag || 0) * 20 + inc.target * .8 + 8) { inc.nag = (inc.nag || 0) + 1; trust(-3, inc.x, inc.z, '催促'); say('報案人再打嚟：「點解仲未有人嚟？」', 'warn', inc); }
      if (inc.sc.prank && !inc.known && !inc.asking && age > inc.target * 1.6 && ![...inc.sent].some(v => v.inc === inc)) { inc.known = true; inc.n = inc.sc.real; inc.resp = 0; inc.ont = true; G.st.ont++; inc.asks = 1; say('對方收咗線，原來係惡作劇', 'info', inc); finish(inc); continue; }
      if (inc.known) { inc.askT = (inc.askT || 0) + dt; const t = lackText(inc); if (inc.askT > .4 && t && t !== inc.asked) { inc.asked = t; inc.asks = (inc.asks || 0) + 1; if (!G.tut) trust(-2, inc.x, inc.z, '人手不足'); say('現場求援：' + inc.n + '要' + t, 'warn', inc); emit('ask', { inc }); } if (!t) inc.asked = ''; }
      inc.crowdT += dt; if (inc.crowdT > 7) { inc.crowdT = 0; if (!G.tut && !inc.cordon && inc.crowd < 8) inc.crowd++; }
      if (!G.tut && inc.road && !inc.cordon && !inc.sec && G.svc.P && G.li >= Data.at.chain && G.t - inc.t0 > 34) { inc.sec = true; { const w = inc.L(6, 2.6); victim(inc, 'Y', w.x, w.z); emit('boom', { x: w.x, z: w.z, s: .3 }); say('冇人封路，發生二次意外！', 'bad', inc); } }
      if (inc.known && !iv(inc).some(live) && !ifr(inc).length && !ih(inc).length && !is(inc).length) finish(inc);
      else if (inc.dead) finish(inc);
    }
  }
  // 連鎖風險：而家唔處理就會惡化嘅嘢
  function risk(inc) {
    if (G.tut || inc.done || G.li < Data.at.chain || inc.ch) return ''; const a = G.t - inc.t0, has = s => G.vehicles.some(v => v.inc === inc && v.svc === s && ['go', 'scene'].includes(v.st));
    if (inc.road && !inc.cordon && !inc.sec && G.svc.P && a > 10 && !has('P')) return '冇人封路，隨時有車再撞埋嚟'; if (ifr(inc).length && inc.spots.length && a > 8 && !at(inc).some(v => v.T.tank)) return '火勢就快蔓延，要更多車先救得熄'; if (is(inc).some(q => q.m === 'brawl') && !inc.b2 && a > 10 && !at(inc).some(v => v.svc === 'P')) return '打鬥就快升級，會多個人受傷'; return '';
  }
  // ---------- 突發 ----------
  function event(kind) {
    const li = G.li, K = kind || pick(['block', 'broke', 'party', ...(G.storm ? ['block'] : [])]);
    if (K === 'block') { const N = City.N, S = City.sites.road.filter(q => N.E[q.seg].cls < 3 && N.E[q.seg].L > 70 && G.incidents.every(i => i.done || hyp(i.x - q.f.x, i.z - q.f.z) > 180 && i.f.e !== q.seg) && G.vehicles.every(v => hyp(v.x - q.f.x, v.z - q.f.z) > 160 && !(v.path && v.path.seg.some(g => (g.d >> 1) === q.seg)))); if (!S.length) return; const q = pick(S), f = q.f; Traffic.close.set(q.seg, { a: f.s - 12, b: f.s + 12 }); G.block = { k: q.seg, x: f.x, z: f.z, y: City.y(f.x, f.z), th: Math.atan2(f.ux, f.uz), w: f.hw * 2, road: q.road }; const e = { k: 'block', n: G.storm ? '水浸封路' : '爆水管封路', x: G.block.x, z: G.block.z, t: 60 }; G.evs.push(e); emit('event', { e, txt: `${G.block.road || '有條路'}暫時行唔到，部分車要兜路。睇清楚邊間局先係最快。` }); return e; }
    if (K === 'broke') { const L = G.vehicles.filter(v => v.st === 'idle' && G.vehicles.filter(o => o.type === v.type && o.st === 'idle').length > 1); if (!L.length) return; const v = pick(L); v.st = 'broke'; v.t = 45; const e = { k: 'broke', n: v.name + ' 壞車', x: v.x, z: v.z, t: 45 }; G.evs.push(e); emit('event', { e, txt: `${v.name} 開唔到車，要等修理。嗰區少咗一部，要唔要調車頂更？` }); return e; }
    const PO = City.st.lm.filter(o => /公園|廣場|運動場|大會堂|商場|街市/.test(o.n) && (G.all || ['F', 'A', 'P'].some(k => City.st[k].some((s, i) => isOpen(k, i) && reach(s, o.f) < 12 * MIN * .74)))); if (!PO.length) return; const o = pick(PO), e = { k: 'party', n: o.n + '有活動', x: o.f.x, z: o.f.z, t: 70 }, c = ['faint', 'fall', 'arrest', 'chest', 'sugar', 'nose', 'stroke', 'heat', 'asthma'].filter(k => able(k) && unseen(k)); if (c.length < 2) c.push(...['faint', 'chest'].filter(able)); G.evs.push(e); [16, 40].forEach(d => G.q.push({ t: G.t + d, s: note(c.splice(Math.floor(R() * c.length), 1)[0] || 'faint'), o: { at: [o.f.x, o.f.z] } })); G.q.sort((a, b) => a.t - b.t); emit('event', { e, txt: `好多人聚集，一陣好可能有人唔舒服。可以預先調救護車去附近頂更。` }); return e;
  }
  function worldEv(dt) {
    G.evs.forEach(e => { e.t -= dt; if (e.t <= 0 && e.k === 'block') { if (G.block) Traffic.close.delete(G.block.k); G.block = null; say('道路解封，交通回復正常', 'good'); } }); G.evs = G.evs.filter(e => e.t > 0);
    if (G.evq.length && G.t >= G.evq[0].t) { G.evq.shift(); event(); }
    if (G.hospOn) { G.hospT -= dt; if (G.hospT <= 0) { G.hospT = rr(22, 34); G.hosps.forEach(h => { if (h.ext) return; const o = h.tq; h.tq = R() < .45 ? rr(2.5, 5) : rr(0, 1.6); if (h.tq > 3 && o <= 3) say(h.n + ' 急症室好多人，送院要等耐啲', 'warn'); }); } G.hosps.forEach(h => { h.q += (h.tq - h.q) * Math.min(1, dt * .12); }); }
    if (G.run) { if (!G.q.length && !G.bossQ && !G.du.hold) { const g = G.L.gap, k = G.clr ? 1 : G.li % 1; G.lastS = draw(); G.q.push({ t: G.t + Data.pace.slow * (g[0] + (g[1] - g[0]) * k) * rr(.75, 1.25), s: G.lastS }); if (G.mod.gap !== 1) G.q[0].t = G.t + (G.q[0].t - G.t) * G.mod.gap; if (G.li >= Data.at.event && ++G.evn % 8 === 0) G.evq.push({ t: G.t + rr(5, 20) }); } }
    if (G.mode === 'end') { const hr = G.t / 60 * (24 / 60) * 1; G.hr = G.t / (60 * MIN); G.hard = Data.ease.hard + .1 + G.hr * .07; if (!G.q.length || G.q[G.q.length - 1].t < G.t + 25) { const l = G.q.length ? G.q[G.q.length - 1].t : G.t, g = Math.max(8, 30 - G.hr * 2.3); G.wave = (G.wave || 0) + 1; const B = ['bus', 'petrol', 'works', 'tower', 'slide'].filter(able); G.q.push({ t: l + g * rr(.75, 1.25), s: G.wave % 14 === 0 && B.length ? pick(B) : draw() }); G.lastS = G.q[G.q.length - 1].s; if (G.wave % 6 === 0) G.evq.push({ t: G.t + rr(5, 25) }); } }
  }
  function explode(h) {
    const inc = h.inc; h.done = true; inc.dmg += 25; trust(-8, h.x, h.z, '爆炸'); emit('boom', { x: h.x, z: h.z, s: 1 }); say('爆炸呀！現場情況惡化！', 'bad', inc);
    for (let i = 0; i < 3 && inc.spots.length; i++) { const s = inc.spots.shift(); fire(inc, s.x, s.y, s.z, 60, s.g, s.lx); }
    const n = Math.min(3, inc.residents); for (let i = 0; i < n; i++) victim(inc, i ? 'Y' : 'R', inc.L(-3 + i * 2.6, -3.6).x, inc.L(-3 + i * 2.6, -3.6).z); inc.residents = 0;
  }
  // 心臟停頓派泵車先遣急救係啱嘅，唔當派多
  const sidHot = inc => ['arrest', 'chest'].includes(inc.sid);
  function finish(inc) {
    inc.done = true; const S = { amb: 0, fire: 0, ladder: 0, pol: 0 }; inc.sent.forEach(v => { if (!['moto', 'mctc'].includes(v.type) || !inc.ideal.amb) S[v.svc === 'A' ? 'amb' : fam(v)]++; }); let over = 0; if (inc.sc.prank) over = inc.sent.size; else for (const k in S) over += Math.max(0, S[k] - Math.max(inc.ideal[k], k === 'fire' && sidHot(inc) ? 1 : 0)); const lost = inc.lostN || 0, exact = !lost && inc.ont && over === 0 && !inc.asks;
    inc.pr = Math.max(0, 1 - inc.dmg / 60); if (inc.resp === undefined) { inc.resp = G.t - inc.t0; inc.ont = false; }
    const good = !lost && inc.ont; if (good) { G.streak++; G.best = Math.max(G.best, G.streak); } else G.streak = 0; G.st.over += over; if (exact) G.st.exact++; else if (good && over <= 1 && (inc.asks || 0) <= 1) G.st.near = (G.st.near || 0) + 1;
    const mul = 1 + Math.min(5, Math.max(0, G.streak - 1)) * .2, m = Math.round((30 + 50 * inc.pr + (inc.ont ? 30 : 0) + (exact ? 50 : 0)) * mul); G.money += Math.round(m * G.mod.pay); cp(exact ? 14 : good ? 9 : 3);
    const dt = lost ? 0 : (good ? 3 : 1) + (exact ? 1 : 0) + (inc.sc.big ? 5 : 0); if (dt) trust(dt, inc.x, inc.z, ''); if (inc.exag && exact) say('報大數都俾你識穿，慳返好多車', 'good', inc); if (over && !G.tut) trust(G.mod.strict ? -over * 5 : -Math.min(4, over * 2), inc.x, inc.z, '派多咗');
    inc.verdict = { good, exact, over, asks: inc.asks || 0, lost, m, min: inc.resp / MIN, tr: dt }; inc.t1 = G.t; G.incN++; if (G.du) Duty.log(G, inc); emit('done', { inc, m });
    G.vehicles.forEach(v => { if (v.inc === inc) { if (v.st === 'scene') board(v, { base: 1 }); else if (v.st === 'go') recall(v); } if (v.next && v.next.inc === inc) v.next = { base: 1 }; });
    inc.clr = G.t + 4; if (G.run) progress(inc);
  }

  // ---------- 現場請示（題目喺 ask.js） ----------
  const kit = { get G() { return G; }, iv, ifr, ih, is, at, heat, victim, out, r: () => R(), up: k => G.up[k] || 0, cp: n => cp(n), trust: (n, i, why) => trust(n, i.x, i.z, why || '現場決定'), fire: (i, x, y, z, hp, g, lx) => fire(i, x, y, z, hp, g, lx), boom: (x, z, s) => emit('boom', { x, z, s }), pay: n => { G.money += n; emit('pay', { n }); }, saved: i => { G.st.saved++; i.savedN = (i.savedN || 0) + 1; emit('saved', { q: { x: i.x, z: i.z }, m: 0 }); }, walk: v => { v.st = 'walkoff'; save2(v); }, cars: i => G.vehicles.filter(v => v.inc === i && v.svc === 'P' && v.st === 'go'), id: () => uid++, MIN, emit, isOpen, tgOf, layout, get spd() { return vspd; }, get spawn() { return spawn; }, get arrive() { return arrive; }, get recall() { return recall; }, get finish() { return finish; }, say: (a, b, c) => say(a, b, c), ask: (i, h) => tryAsk(i, h), suspect: (inc, x, z, m) => { const s = { id: uid++, inc, x, z, a: 0, m, st: 'act', t: 0, wp: null, by: null }; G.suspects.push(s); return s; }, heli: i => emit('heli', { k: 'heli', x: i.x, z: i.z }), later: (s, i, t) => { G.q.push({ t: G.t + t, s, o: { at: [i.x, i.z] } }); G.q.sort((a, b) => a.t - b.t); } };
  function tryAsk(inc, hot) {
    if (G.ask || !G.asks || G.tut || G.li < Data.at.ask || inc.done || !inc.known || inc.qd > (inc.sc.big ? 1 : 0)) return false; const q = Ask.find(inc, kit, hot, G.qh); if (!q) return false; const X = inc.qx = inc.qx || {}; if (X[q.id] === undefined) X[q.id] = R() < (q.pr || (q.w > 3 ? .8 : q.w > 2 ? .6 : .4)) ? 1 : 0; if (!X[q.id]) return false; X[q.id] = 0; const v = Ask.who(q, inc, kit); if (!v) return false;
    const D = hot ? 7 : 6; if (hot === 1) is(inc).forEach(s => { s.hold = 1; }); inc.qd = (inc.qd || 0) + 1; G.qh.push(q.id); if (G.qh.length > 9) G.qh.shift(); G.ask = { q, i: inc, v, t0: G.t, D, p: [Ask.chance(q.a, inc, kit, v), Ask.chance(q.b, inc, kit, v)] }; emit('dq', G.ask); return true;
  }
  // 答：n＝0 第一個、1 第二個；auto＝冇答，隊長自己決定
  function answer(n, auto) {
    const A = G.ask; if (!A) return null; G.ask = null; G.askT = G.t + 16; const r = Ask.run(A.q, n, A.i, kit, A.v, A.p[n]); is(A.i).forEach(s => { s.hold = 0; }); if (G.du && !auto) G.du.c.dec++; G.st.dec = (G.st.dec || 0) + 1; const o = { ...r, n, auto: !!auto, q: A.q, i: A.i, v: A.v }; say(`${A.v.name}：${r.txt}`, r.good ? 'good' : 'warn', A.i); emit('da', o); return o;
  }
  function askTick(dt) {
    const A = G.ask; if (A) { if (A.i.done || !G.vehicles.includes(A.v) || A.q.hot === 'c' && A.i.chs !== 'run') { G.ask = null; is(A.i).forEach(s => { s.hold = 0; }); emit('da', { cancel: 1, i: A.i }); } else if (G.t - A.t0 > A.D) answer(A.q.df, 1); return; }
    if (G.t < G.askT || G.hands || (G.askC = (G.askC || 0) + dt) < .7) return; G.askC = 0; for (const i of G.incidents) if (!i.done && i.known && at(i).length && tryAsk(i)) return;
  }
  // ---------- 飛車（邏輯喺 chase.js） ----------
  const chaseOk = () => G.svc.P && G.li >= Data.at.chase && !G.tut && G.mode !== 'day' && !G.ch && !G.chq && G.vehicles.filter(v => v.svc === 'P').length > 1;
  // 每更最多一次，喺第 2 至 6 單之間；亦可以由劫案走甩嘅賊人引起
  function chaseTick() {
    if (G.chq) { if (G.t >= G.chq.t && G.incidents.filter(i => !i.done).length < 4) { const q = G.chq; G.chq = null; G.chN = 1; Chase.start(kit, q.sid, q.at); } return; } if (!chaseOk() || G.bossQ || G.ask) return; const d = G.du, k = d ? d.k : G.incN % 8, n = d ? d.n : G.incN >> 3; if (d && (d.hold || d.end)) return; if (G.chW !== n) { G.chW = n; G.chK = d && !G.chF || R() < .62 ? 2 + Math.floor(R() * 4) : 99; }
    if (k >= G.chK && G.incidents.filter(i => !i.done && !i.sent.size).length === 0 && G.vehicles.filter(v => v.svc === 'P' && canGo(v)).length > 0) { G.chK = 99; G.chF = 1; const L = ['chsteal', 'chsteal', 'chdrunk', ...(G.sky === 'night' ? ['chrace', 'chrace'] : [])]; G.chq = { sid: pick(L), t: G.t + 1 }; G.q.forEach(q => { if (!q.boss) q.t = Math.max(q.t, G.t + 32); }); }
  }
  // ---------- 更次（卡同目標喺 duty.js） ----------
  function shiftTick() {
    const d = G.du; if (d.end) { if (G.t - d.et > 40) nextShift(''); return; } if (d.k >= Duty.NEED && !d.hold && !G.bossQ) { d.hold = 1; G.q = G.q.filter(q => q.boss || q.o); if (G.incidents.some(i => !i.done)) say('夠鐘交更，處理埋手上嘅個案先', 'info'); }
    if (d.hold && !G.bossQ && !G.fly && !G.ask && !G.q.length && G.incidents.every(i => i.done) && G.t - (d.t1 || 0) > 3.5) { d.end = 1; d.et = G.t; const o = Duty.sum(G); if (o.ok) { G.pt += o.dev; trust(4); cp(20); } trust(3); emit('shift', o); }
  }
  // 借調車：由入城路口駛入嚟，今更有效；交更就歸隊
  function aidIn(t) { const sv = Data.veh[t].svc, c = City.st[sv].map((_, i) => based(sv, i).filter(v => v.type === t).length), i = c.map((q, j) => [q, j]).filter(q => isOpen(sv, q[1])).sort((a, b) => a[0] - b[0]).find(q => bayFree(sv, q[1]) >= 0); const v = i && addVeh(t, sv, i[1], true); if (v) v.du = 1; return !!v; }
  function leave(v) { if (v.path) Traffic.drop(v); free(v); G.vehicles = G.vehicles.filter(o => o !== v); G.people = G.people.filter(p => p.v !== v); }
  function nextShift(id) { if (!G.du || !G.du.end) return false; G.vehicles.filter(v => v.aid).forEach(v => { if (['idle', 'back'].includes(v.st) && !v.load.length) leave(v); else v.bye = 1; }); const L = Duty.next(G, id); G.ts = G.t; stage(); L.forEach(aidIn); emit('shift2', { d: G.du }); return true; }

  // ---------- 技能 ----------
  function skill(k, inc) {
    const S = Data.skill[k], fr = k === 'heli' && G.mod.heli > 0; if (S.at > G.li && !fr) return '技能未解鎖'; if (G.cp < S.cp && !fr) return '指揮點數未夠';
    if (k === 'green') G.green = 15;
    if (k === 'aid') { let n = 0; ['amb', 'amb', 'pump'].forEach(t => { const sv = Data.veh[t].svc, c = City.st[sv].map((_, i) => based(sv, i).filter(v => v.st === 'idle').length), i = c.map((q, j) => [q, j]).filter(q => isOpen(sv, q[1])).sort((a, b) => a[0] - b[0]).find(q => bayFree(sv, q[1]) >= 0); if (i && addVeh(t, sv, i[1], true)) n++; }); if (!n) return '局站車位已滿'; say('鄰區支援車隊入緊嚟', 'good'); }
    if (k === 'heli') { const L = G.victims.filter(v => v.st === 'out' && v.inc.known && !v.inside && v.trap <= v.cut && v.sev !== 'G' && !v.held).sort((a, b) => a.life - b.life), q = L[0]; if (!q) return '而家冇可以接走嘅傷者'; q.held = 1; emit('heli', { k, x: q.x, z: q.z }); G.fly = { t: 4.6, f: () => { if (q.by) setTask(q.by, null); G.people.forEach(p => { if (p.task && p.task.t === q) setTask(p, null); }); save(q); } }; }
    if (fr) G.mod.heli--; else G.cp -= S.cp; emit('skill', { k }); return '';
  }

  // ---------- 主循環 ----------
  function tick(dt) {
    if (!G || G.over) return; G.t += dt; if (G.run && (G.pr = (G.pr || 0) + dt) > 10) { G.pr = 0; prune(); } G.green = Math.max(0, G.green - dt); cp(dt * .12);
    if (G.fly) { G.fly.t -= dt; if (G.fly.t <= 0) { const f = G.fly.f; G.fly = null; f(); } }
    // 仲有電話未處理就唔好再響：考調派，唔係考手快
    if (!G.tut && G.q.length && G.q[0].t <= G.t && G.incidents.filter(i => !i.done && !i.sent.size).length >= (G.mode === 'end' ? 2 + Math.floor((G.hr || 0) / 4) : Data.pace.wait(G.li))) G.q.forEach(q => q.t += 4);
    while (G.q.length && G.q[0].t <= G.t) { const e = G.q.shift(); G.cn++; if (!e.boss && !G.tut && e.s === G.lastSp) e.s = draw(); G.lastSp = e.s; if (G.seed) R = Base.rng(G.seed * 7 + G.cn * 131); const i = spawn(e.s, e.o); R = Math.random; if (e.boss) i.boss = 1; if (i.sc.big) emit('disaster', { inc: i }); }
    if (G.q.length && !G.tut && G.incidents.length && G.incidents.every(i => i.done) && G.q[0].t > G.t + 7) { const d = G.q[0].t - G.t - 7; G.q.forEach(q => q.t -= d); }
    Traffic.now += dt; Traffic.evs = G.ch && !G.ch.car.hide ? G.vehicles.concat(G.ch.car) : G.vehicles; Traffic.rail(dt); if (G.ch) Chase.tick(kit, dt); if (G.incidents.some(i => i.clr && G.t > i.clr)) for (const i of G.incidents) if (i.clr && G.t > i.clr && !G.vehicles.some(v => v.inc === i || v.at && v.at.k === 'rd' && !v.path && (v.at.d >> 1) === i.f.e && hyp(v.x - i.x, v.z - i.z) < 90)) { i.clr = 0; if (!G.incidents.some(o => o !== i && !o.done && o.f.e === i.f.e)) { Traffic.close.delete(i.f.e); Traffic.scn.delete(i.f.e); } }
    G.vehicles.forEach(v => vehTick(v, dt)); G.people.forEach(p => pTick(p, dt)); worldTick(dt); if (!G.tut) { worldEv(dt); askTick(dt); chaseTick(); if (G.du) shiftTick(); }
    if (G.trust <= 0 && !G.tut) { G.fail = true; return end(); }
    if (!G.tutHold && !G.run && G.mode !== 'end' && !G.q.length && G.incidents.length && G.incidents.every(i => i.done) && !G.victims.some(v => ['veh', 'out', 'carry'].includes(v.st)) && !G.fly) { G.endT += dt; if (G.endT > 2) end(); }
  }
  const prank0 = () => typeof Store !== 'undefined' && typeof Base !== 'undefined' ? Base.rank().i : 0; // 職級每級獎金加 5%
  function end() {
    G.over = true; const s = G.st, tot = s.saved + s.lost, sv = tot ? s.saved / tot : 1, on = s.cases ? s.ont / s.cases : 1, ex = s.cases ? (s.exact + (s.near || 0) * .5) / s.cases : 1, rs = s.resp.reduce((a, b) => a + b, 0) / (s.resp.length || 1);
    const score = G.tut ? 100 : Math.round(sv * 25 + on * 20 + ex * 40 + G.trust * .15), stars = G.mode === 'end' ? 0 : G.fail ? 0 : G.tut ? 3 : score >= Data.ease.star[0] ? 3 : score >= Data.ease.star[1] ? 2 : 1, pay = Math.round((G.L.pay * [.2, .6, 1, 1.4][stars] + G.money * (G.mode === 'end' ? .35 : .55)) * (1 + (prank0() * .05)));
    G.res = { score, stars, pay, saved: s.saved, lost: s.lost, resp: rs / MIN, ont: s.ont, cases: s.cases, exact: s.exact, trust: Math.round(G.trust), best: G.best, fail: G.fail, arrests: s.arrests, gone: s.gone, prank: s.prank, over: s.over, hours: Math.floor(G.hr || 0) }; emit('end', G.res);
  }
  return Object.assign(api, { _home: home, answer, nextShift, startChase: (s, at) => Chase.start(kit, s || 'chsteal', at), join, MIN, end, ask, canAsk, hang, risk, event, divert, heta, hwait, tired, isOpen, left, start, tick, need, fam, lackText, suggest, standby, canStand, away, based, bayFree, FAM, on, dispatch, recall, hospital, canGo, eta, targets, assign, setTask, skill, spawn, iv, ifr, ih, is, heat, at, live, lack, reportOf, get0: () => G });
})();
if (typeof module !== 'undefined') module.exports = Sim;
