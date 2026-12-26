/* 模組：版圖同成長。Base 管：開發路線（steps／next）、邊個局站幾時開、每局有咩車（編號固定）、買車、車位、車輛柴級、職級、成就、收更獎勵、每日一更。
   全部資料存喺 Store.d；規則喺 Data.terr / rank / ach，調平衡改 data.js。 */
const Base = (() => {
  const P = () => Store.d, N = () => Data.levels.length - 1, SV = ['F', 'A', 'P'];
  // 玩到第幾更（未過嘅第一更）
  const reach = () => Math.max(1, ...Object.values(P().lv || {}));
  /* 開發路線：每張版圖一串步驟，每步＝新局站／新車／新玩法／技能／大考驗。{ at, stn:[k], veh:[[k,t]], feat:[id], skill:[id], boss } */
  const ST = {}; function steps(id) {
    if (ST[id]) return ST[id]; const m = new Map(), lo = Math.floor(Data.terr[id][0].at), hi = Data.boss[id][Data.boss[id].length - 1][0], g = at => { if (!m.has(at)) m.set(at, { at, m: id, stn: [], veh: [], feat: [], skill: [], boss: null }); return m.get(at); }, ok = a => a >= lo && a <= hi;
    Data.levels.forEach((l, i) => { if (i && l.map === id) g(i); }); Data.terr[id].forEach(s => { if (ok(s.at)) g(s.at).stn.push(s.k); (s.add || []).forEach(a => { if (ok(a[0])) g(a[0]).veh.push([s.k, a[1]]); }); });
    Object.keys(Data.feat).forEach(k => { if (ok(Data.at[k])) g(Data.at[k]).feat.push(k); }); Object.entries(Data.skill).forEach(([k, s]) => { if (ok(s.at)) g(s.at).skill.push(k); }); Data.boss[id].forEach(b => { g(b[0]).boss = b[1]; });
    return ST[id] = [...m.values()].sort((a, b) => a.at - b.at);
  }
  const next = (id, at) => steps(id).find(s => s.at > at + 1e-6) || null, stepAt = (id, at) => steps(id).find(s => Math.abs(s.at - at) < 1e-6);
  const stepN = s => s.boss ? '大考驗：' + Data.sc[s.boss].real : s.stn.length ? s.stn.map(k => name(s.m, k)).join('、') : s.veh.length ? [...new Set(s.veh.map(v => Data.veh[v[1]].n))].join('、') : s.feat.length ? s.feat.map(k => Data.feat[k][0]).join('、') : s.skill.length ? '技能：' + s.skill.map(k => Data.skill[k].n).join('、') : Data.levels[Math.floor(s.at)].n;
  const isOpenMap = id => (P().lv || {})[id] !== undefined, cur = () => { const o = Data.maps.filter(m => isOpenMap(m.id)); return o.find(m => P().clr[m.id] === undefined) || o[o.length - 1]; };
  const prog = id => { const S = steps(id), v = (P().lv || {})[id]; return [v === undefined ? 0 : S.filter(s => s.at <= v && !(s.boss && s.at === v && P().clr[id] === undefined)).length, S.length]; };
  // 見過（已解鎖）嘅車種先買得
  const seen = t => Object.values(Data.terr).some(T => T.some(s => s.at <= reach() && (s.v.includes(t) || (s.add || []).some(a => a[1] === t && a[0] <= reach()))));
  const full = (id, li) => Data.terr[id].filter(s => s.at <= li).map(s => ({ ...s, v: [...s.v, ...(s.add || []).filter(a => a[0] <= li).map(a => a[1])] }));
  // 編號：先排好全部局站最終車隊，再排買返嚟嘅車，所以每部車永遠係同一個編號
  function numbers(id, buys) {
    const c = {}, out = {}, no = t => { const L = Data.no[t], n = c[t] = (c[t] || 0) + 1; return L[(Math.floor(L.length * Data.off[id]) + n - 1) % L.length]; };
    Data.terr[id].forEach(s => { out[s.k] = s.v.map(t => ({ t, at: s.at, n: no(t) })); }); Data.terr[id].forEach(s => (s.add || []).forEach(a => out[s.k].push({ t: a[1], at: Math.max(a[0], s.at), n: no(a[1]) }))); (buys || []).filter(b => b.m === id).forEach(b => out[b.k] && out[b.k].push({ t: b.t, at: 0, n: no(b.t), buy: 1 })); return out;
  }
  // 出更名單：{ F: [null 未開 | [{t, n}]], … }
  function roster(id, li, buys) { const T = Data.terr[id], num = numbers(id, buys), r = {}; SV.forEach(sv => { r[sv] = []; }); T.forEach(s => { const sv = s.k[0], i = +s.k[1]; r[sv][i] = s.at <= li ? num[s.k].filter(v => v.at <= li).slice(0, 6) : null; }); return r; }
  const vehs = (id, k, li = reach()) => { const s = Data.terr[id].find(q => q.k === k); return s.at <= li ? numbers(id, P().buy)[k].filter(v => v.at <= li).slice(0, 6) : []; };
  const cap = (id, k) => { const n = vehs(id, k).filter(v => !v.buy).length; return Math.min(6, n + 1 + (P().ext[id + k] || 0)); };
  const price = t => Math.round(Data.veh[t].price * (1 + .25 * P().buy.filter(b => b.t === t).length) / 10) * 10, extP = (id, k) => 400 + 350 * (P().ext[id + k] || 0);
  // 編制：計埋之後會自動派嚟嘅車，唔會買多咗。回傳唔加得嘅原因，加得就空字串
  const hiOf = id => Data.boss[id][Data.boss[id].length - 1][0];
  function fit(id, k, t, buys = P().buy) {
    const F = Data.fleet, N = numbers(id, buys), S = N[k].filter(v => v.at <= hiOf(id)), M = Object.values(N).flat().filter(v => v.at <= hiOf(id)), c = (L, q) => L.filter(v => v.t === q).length, now = vehs(id, k), nowM = Data.terr[id].flatMap(s => vehs(id, s.k)), nm = Data.veh[t].n;
    if (t === 'moto' && !Data.motoAt.includes(name(id, k).replace('救護站', ''))) return '呢間冇電單車'; if (F.st[t] && c(S, t) >= F.st[t]) return c(now, t) < c(S, t) ? '之後會派嚟' : F.st[t] === 1 ? '已有 1 部' : `上限 ${F.st[t]} 部`; if (F.map[t] && c(M, t) >= F.map[t]) return `每區 ${F.map[t]} 部`;
    const p = F.pre[t], q = F.preM[t]; if (p && c(now, p[0]) < p[1]) return `先要 ${p[1]} 部${Data.veh[p[0]].n}`; if (q && c(nowM, q[0]) < q[1]) return `先要${Data.veh[q[0]].n}`; return '';
  }
  // 舊存檔買多咗嘅車（例如一間站兩部電單車）換做基本車種，差價退返
  function tidy() { const p = P(), base = { A: 'amb', F: 'pump', P: 'car' }, out = []; let n = 0; for (const b of p.buy) { const t0 = b.t, F = Data.fleet, bs = out.concat(b), N = numbers(b.m, bs), S = (N[b.k] || []).filter(v => v.at <= hiOf(b.m)), M = Object.values(N).flat().filter(v => v.at <= hiOf(b.m)), c = L => L.filter(v => v.t === t0).length; if (t0 !== base[b.k[0]] && (F.st[t0] && c(S) > F.st[t0] || F.map[t0] && c(M) > F.map[t0])) { b.t = base[b.k[0]]; p.money += Math.max(0, Data.veh[t0].price - Data.veh[b.t].price); n++; } out.push(b); } if (n) Store.save(); return n; }
  const can = (id, k, t) => { const T = Data.veh[t]; if (T.svc !== k[0]) return '唔啱車種'; if (!seen(t)) return '未解鎖'; const w = fit(id, k, t); if (w) return w; if (vehs(id, k).length >= cap(id, k)) return '車位滿'; return ''; };
  function buy(id, k, t, free) { if (!free && (can(id, k, t) || P().money < price(t))) return false; if (!free) P().money -= price(t); P().buy.push({ m: id, k, t }); if (free && vehs(id, k).length > cap(id, k)) P().ext[id + k] = (P().ext[id + k] || 0) + 1; Store.save(); return true; }
  function extend(id, k) { const c = extP(id, k); if (P().money < c || cap(id, k) >= 6) return false; P().money -= c; P().ext[id + k] = (P().ext[id + k] || 0) + 1; Store.save(); return true; }
  /* 車輛柴級：出勤夠次數就可以俾錢升。l：0 標準、1 兩柴、2 三柴 */
  const chev = (n, t) => { const C = Data.chev, l = (P().vl || {})[n] || 0, jobs = P().crew[n] || 0, mx = l >= C.need.length, need = mx ? 0 : C.need[l], cost = mx ? 0 : Math.round(Data.veh[t].price * C.cost[l] / 10) * 10; return { l, n: C.n[l], nx: C.n[l + 1], mx, jobs, need, lack: Math.max(0, need - jobs), cost, ok: !mx && jobs >= need, buy: !mx && jobs >= need && P().money >= cost }; };
  function upVeh(n, t) { const c = chev(n, t); if (!c.buy) return false; P().money -= c.cost; P().vl[n] = c.l + 1; Store.save(); return true; }
  // 出勤次數
    const names = {}; const name = (id, k) => names[id + k] || k;
  // 地圖略圖（開機時預先計好，之後唔會再郁 City）
  const geo = {}; function scan() { for (const id of ['yl', 'st', 'tm']) { const S = City.STN[id], g = (typeof GEO !== 'undefined' && GEO[id]) || { W: 1500, H: 2100, roads: [], segs: [], sea: [] }, st = {}; SV.forEach(sv => S[sv].forEach((s, i) => { st[sv + i] = { x: s.b[0], z: s.b[1], n: s.n }; names[id + sv + i] = s.n; })); geo[id] = Object.assign({ k: 1, st }, g); } }
  // 職級
  const rank = (xp = P().xp) => { const R = Data.rank; let i = 0; while (i < R.length - 1 && xp >= R[i + 1][0]) i++; return { i, n: R[i][1], xp, lo: R[i][0], hi: R[i + 1] ? R[i + 1][0] : null, next: R[i + 1] && R[i + 1][1] }; };
  // 三揀一獎勵
  function offers(li) { const id = Data.levels[li].map, L = [], st = full(id, li), pk = a => a[Math.floor(Math.random() * a.length)]; const T = Object.keys(Data.veh).filter(seen); for (let g = 0; g < 30 && L.length < 1; g++) { const t = pk(T), ks = st.filter(s => s.k[0] === Data.veh[t].svc && vehs(id, s.k, li).length && vehs(id, s.k, li).length < 6 && !fit(id, s.k, t)); if (ks.length) L.push({ y: 'veh', t, m: id, k: pk(ks).k }); } const U = Object.keys(Data.up).filter(k => (P().up[k] || 0) < Data.up[k].p.length && Data.up[k].p.length > 1 && (!['water', 'tool'].includes(k) || li > 1)); if (U.length) L.push({ y: 'up', k: pk(U) }); if (li % 2) L.push({ y: 'cash', n: 300 + li * 60 }); else { const s = pk(st.filter(s => vehs(id, s.k, li).length)); if (s) L.push({ y: 'xp', m: id, k: s.k, n: 4 }); else L.push({ y: 'cash', n: 300 + li * 60 }); } return L; }
  function take(o) { const p = P(); if (o.y === 'veh') buy(o.m, o.k, o.t, 1); if (o.y === 'up') p.up[o.k] = (p.up[o.k] || 0) + 1; if (o.y === 'cash') p.money += o.n; if (o.y === 'xp') vehs(o.m, o.k).forEach(v => { p.crew[v.n] = (p.crew[v.n] || 0) + o.n; }); p.rw = null; Store.save(); }
  const offerText = o => ({ veh: () => [Data.veh[o.t].n, `免費駐${name(o.m, o.k)}`], up: () => [Data.up[o.k].n, Data.up[o.k].d], cash: () => ['獎金 $' + o.n, '留返買車或者訓練'], xp: () => ['集訓', `${name(o.m, o.k)}全部車出勤次數加 ${o.n}，快啲升柴`] }[o.y])();
  // 每日一更：香港日期做種子，人人一樣
  const today = () => { const d = new Date(Date.now() + 8 * 36e5); return d.getUTCFullYear() * 1e4 + (d.getUTCMonth() + 1) * 100 + d.getUTCDate(); };
  const rng = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  function daily(d = today()) { const r = rng(d), L = Data.levels.filter((l, i) => i > 3 && !l.tut), b = L[Math.floor(r() * L.length)], sky = ['day', 'dusk', 'night', 'storm'][Math.floor(r() * 4)], all = {}; L.filter(l => l.map === b.map).forEach(l => Object.entries(l.pool).forEach(([k, v]) => { all[k] = Math.max(all[k] || 0, v); })); return { n: '每日一更', pl: b.pl, map: b.map, sky, pay: 700, dur: 150, gap: [18, 11], pool: all, set: r() < .5 && b.big ? b.set.filter(e => Data.sc[e[1]].big).slice(0, 1).map(e => [40, e[1]]) : [], day: d, d: '今日人人都係呢一更。' }; }
  function endless(id) { const all = {}, L = Data.levels.filter(l => l.map === id && !l.tut); L.forEach(l => Object.entries(l.pool).forEach(([k, v]) => { all[k] = Math.max(all[k] || 0, v); })); return { n: '無盡更', pl: L[0].pl, map: id, sky: 'dusk', pay: 0, dur: 0, gap: [16, 7], pool: all, set: [], endless: 1, d: '冇收工時間，信心跌到零先完。' }; }
  // 收更：存經驗、圖鑑、職級、成就。回傳今次有咩進步
  function log(G, inc) {
    const p = P(), v = inc.verdict, out = { crew: [], ach: [], rank0: rank(), sids: [], pay: Math.round(v.m * .35 * G.mod.pay * (1 + rank().i * .05)) + (G.mod.strict && v.exact ? 80 : 0) }; p.money += out.pay; v.m = out.pay;
    G.vehicles.forEach(q => { if (q.aid || q.jobs <= (q.jb || 0)) return; const a = chev(q.name, q.type).ok; p.crew[q.name] = (p.crew[q.name] || 0) + q.jobs - (q.jb || 0); q.jb = q.jobs; const b = chev(q.name, q.type); if (b.ok && !a) out.crew.push({ n: q.name, t: q.type, c: b }); });
    if (!p.book[inc.sid]) out.sids.push(inc.sid); p.book[inc.sid] = (p.book[inc.sid] || 0) + 1; const T = p.tot; T.cases = (T.cases || 0) + 1; if (v.exact) T.exact = (T.exact || 0) + 1; T.prank = (T.prank || 0) + (inc.sc.prank && !inc.asks ? 1 : 0);
    p.xp += v.exact ? 10 : v.good ? 6 : 3; out.rank = rank(); const s = G.st; award(G, { stars: 0, cases: G.incN, exact: s.exact, ont: s.ont, saved: s.saved, lost: s.lost, best: G.best }, out); return out;
  }
  function award(G, r, out) { const p = P(); for (const a of Data.ach) if (!p.ach[a.id] && a.f(r, G, p, Base)) { p.ach[a.id] = 1; p.money += a.m || 200; out.ach.push(a); } }
  // 通關星數：成張版圖累計嘅成績
  const grade = q => { const sv = q.sv + q.lo ? q.sv / (q.sv + q.lo) : 1, s = Math.round(sv * 25 + q.on / q.c * 20 + (q.ex + q.ne * .5) / q.c * 40 + 12); return { score: s, stars: s >= Data.ease.star[0] ? 3 : s >= Data.ease.star[1] ? 2 : 1 }; };
  function settle(G, r) {
    const p = P(), out = { crew: [], ach: [], rank0: rank(), sids: [] }; if (G.tut) return out;
    if (G.mode !== 'day') G.vehicles.forEach(v => { if (v.aid || !v.jobs) return; const a = chev(v.name, v.type).ok; p.crew[v.name] = (p.crew[v.name] || 0) + v.jobs; const b = chev(v.name, v.type); if (b.ok && !a) out.crew.push({ n: v.name, t: v.type, c: b }); });
    G.incidents.forEach(i => { if (i.known) { if (!p.book[i.sid]) out.sids.push(i.sid); p.book[i.sid] = (p.book[i.sid] || 0) + 1; } }); const T = p.tot; T.cases = (T.cases || 0) + r.cases; T.saved = (T.saved || 0) + r.saved; T.exact = (T.exact || 0) + r.exact; T.prank = (T.prank || 0) + (G.st.prank || 0);
    p.xp += Math.round(r.score * (G.mode === 'end' ? 1 : .6 + r.stars * .2)); out.rank = rank();
    for (const a of Data.ach) if (!p.ach[a.id] && a.f(r, G, p, Base)) { p.ach[a.id] = 1; p.money += a.m || 200; out.ach.push(a); } return out;
  }
  return { steps, next, stepAt, stepN, isOpenMap, cur, prog, seen, log, award, grade, reach, full, roster, vehs, cap, price, extP, can, buy, extend, fit, tidy, chev, upVeh, name, geo, scan, rank, offers, take, offerText, today, daily, endless, rng, settle };
})();
if (typeof module !== 'undefined') module.exports = Base;
