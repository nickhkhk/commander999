/* 模組：飛車追捕。賊車喺真實路網逃走；警車會自己計喺邊度兜截，前面有警車佢就會轉路或者掉頭。
   純邏輯，冇畫面，Node 都行得。由 Sim 俾工具 K：Chase.start(K, 個案代號, 位置) 開始；Chase.tick(K, dt) 每步；Chase.go(K, 車, 個案) 派警車；Chase.view(c) 俾畫面攞預計路線。
   狀態 c：{ i 個案, car 賊車, hp 逃走意志 100→0, st: run｜stop｜gone, near 有幾多部警車貼住 }。hp 歸零或者俾人塞停就截到。 */
const Chase = (() => {
  const hyp = Math.hypot, clamp = (v, a, b) => v < a ? a : v > b ? b : v, EK = 1 / 3.55;
  // k 賊車車速倍數、lim 最多走幾耐（秒）、R 貼身距離、back／front 尾隨同迎頭每秒減幾多意志、duo 兩部車以上嘅倍數
  const CFG = { k: 1.1, lim: 100, R: 38, back: 9, front: 34, duo: 1.6, rest: 1.4, leg: 1700 };
  const V = { d: 0, s: 0 };
  // 方向邊上面嘅位置（車而家喺邊度）
  function onRoad(v) { const N = City.N, n = N.near(v.x, v.z, e => !e.inn && !e.tun && Math.abs(N.at(e, e.L / 2, [])[5] - v.y) < 9, 70) || N.near(v.x, v.z, e => !e.inn, 120); if (!n) return null; const p = N.at(n.e, n.s, []), fw = n.e.one ? true : p[2] * Math.sin(v.a) + p[3] * Math.cos(v.a) >= 0, d = n.e.i * 2 + (fw ? 0 : 1), s = clamp(d & 1 ? n.e.L - n.e.t1 - n.s : n.s - n.e.t0, 0, N.len(d)), q = N.dat(d, s, []); return { k: 'rd', d, s, of: (v.x - q[0]) * q[3] - (v.z - q[1]) * q[2], e: n.e, es: n.s }; }
  // 逃走目標：周邊大路，行程大約啱啱好；避開警車嗰邊
  function pickGoal(K, c, F) {
    const N = City.N, W = City.W, H = City.H, want = c.k * 78 / EK, P = K.cars(c.i); let b = null, bs = 1e9; for (const e of N.E) { if (e.inn || e.tun || !e.scc || e.cls > 2) continue; for (const k of [0, 1]) { const d = e.i * 2 + k; if (!N.ok(d) || F[d] > 1e8 || N.len(d) < 30) continue; const p = N.dat(d, N.len(d) * .5, V.p = V.p || []), ed = Math.max(Math.abs(p[0]) / W, Math.abs(p[1]) / H); if (ed < .55) continue; let q = Math.abs(F[d] - want) / want * 3 + (ed < .85 ? .5 : 0) + e.cls * .15 + K.r() * .5; for (const v of P) q += Math.max(0, 1 - hyp(v.x - p[0], v.z - p[1]) / 1100); if (q < bs) { bs = q; b = d; } } } return b;
  }
  function plan(K, c, block) {
    const N = City.N, v = c.car, src = Traffic.srcOf(v); let d = c.goal; if (d == null || block) d = pickGoal(K, c, N.flood(src)); if (d == null) return false; c.goal = d; let r = null; for (const q of src) { const o = N.route([q], { [d]: N.len(d) * .6 }, block || null); if (o && (!r || o.c + q.c < r.c)) r = { c: o.c + q.c, ds: o.ds, s: q.s }; } if (!r) return false;
    // 路線一段段計（每段約 1.7 公里），唔使一次過砌晒成條，部機先唔會窒
    let l = -r.s, e = d; c.last = 1; for (const q of r.ds) { l += N.len(q); if (l > CFG.leg && q !== d) { e = q; c.last = 0; break; } } const ok = Traffic.plan(v, { T: { [e]: N.len(e) * .6 } }, block || null); c.cand = null; return !!ok;
  }
  const KIND = { chsteal: ['#b01f2e', 1], chdrunk: ['#e8e6df', 1], chrob: ['#1d2126', 2], chrace: ['#e0a51c', 1] };
  function start(K, sid, at) {
    const N = City.N, G = K.G; let o = at; if (!o) { // 揀一個離警署唔近唔遠嘅大路
      const S = City.st.P.filter((_, i) => K.isOpen('P', i)), L = City.sites.road.filter(q => { const e = N.E[q.seg]; if (e.cls > 2 || e.tun || !e.scc) return false; const m = Math.min(...S.map(s => hyp(s.x - q.f.x, s.z - q.f.z))); return m > 500 && m < 1900; }); const q = L.length ? L[Math.floor(K.r() * L.length)] : City.sites.road[0]; o = [q.f.x, q.f.z]; }
    const i = K.spawn(sid, { at: o }), f = i.f, e = N.E[f.e], ds = [e.i * 2, e.i * 2 + 1].filter(d => N.ok(d) && (N.nx[d] || []).length), d = ds[Math.floor(K.r() * ds.length)]; if (d == null) { i.done = true; return null; }
    const s = clamp(d & 1 ? e.L - e.t1 - f.s : f.s - e.t0, 1, N.len(d) - 1), p = N.dat(d, s, []), of = N.off(d, N.nl(d) - 1, p[4]), kd = KIND[sid] || KIND.chsteal, car = { id: K.id(), ch: 1, name: '賊車', type: 'civ', svc: 'S', len: 4.6, wid: 1.82, col: kd[0], x: p[0] + p[3] * of, z: p[1] - p[2] * of, y: p[5], a: Math.atan2(p[2], p[3]), sp: 0, s: 0, st: 'run', sir: 1, path: null, at: { k: 'rd', d, s, of }, wait: 0, lv: 0, load: [], crew: [] };
    const c = G.ch = { i, car, hp: 100, st: 'run', t: 0, n: kd[1], k: CFG.k * (G.storm ? .94 : 1), near: 0, fr: 0, dc: 0, dt: 0, ct: 0, pi: 0, goal: null, road: '' }; Object.assign(i, { ch: c, chs: 'run', known: true, lines: 99, n: i.sc.real, x: car.x, z: car.z, y: car.y, target: 14 * K.MIN, ideal: { amb: 0, fire: 0, ladder: 0, pol: 3 } }); if (!plan(K, c)) { i.done = true; G.ch = null; return null; }
    look(K, c); K.emit('chase', { i }); return c;
  }
  // 預計路線上面幾個兜截點：{ d, s, t 賊車幾多秒後到, x, z, F 去嗰點嘅成本場 }
  function look(K, c) {
    const N = City.N, v = c.car, P = v.path; c.cand = []; if (!P) return; let t = 0, i = 1; while (i < P.S.length && P.S[i] < v.s) i++; let last = v.s; const Q = [110, 260, 450, 700, 1000, 1400]; for (const g of P.seg) { if (g.s1 < v.s + 60 || g.k !== 'e' || N.E[g.d >> 1].tun) continue; while (Q.length > 1 && v.s + Q[1] < g.s0 + 8) Q.shift(); if (Q.length && v.s + Q[0] < g.s0 + 8) Q[0] = g.s0 + 8.01 - v.s; while (Q.length && v.s + Q[0] <= g.s1 - 5) { const s = v.s + Q.shift(); for (; i < P.S.length && P.S[i] <= s; i++) { t += (P.S[i] - last) / Math.max(5, P.V[i] * c.k * .9); last = P.S[i]; } const d = g.d, q = clamp(g.a + s - g.s0, 2, N.len(d) - 2), p = Traffic.pt(P, s, []); c.cand.push({ d, s: q, t, x: p[0], z: p[1], F: null }); } if (!Q.length) break; }
    const m = c.cand[Math.min(2, c.cand.length - 1)]; if (m) { c.i.tg = T0(m); c.i.fd = null; }
  }
  const T0 = q => { const N = City.N, T = { [q.d]: q.s }; if (!N.E[q.d >> 1].one) T[q.d ^ 1] = clamp(N.len(q.d) - q.s, 1, N.len(q.d) - 1); return T; };
  const eta = (K, p, q) => { if (!q.F) q.F = City.N.field(T0(q)); let b = 1e9; const T = T0(q); Traffic.srcOf(p).forEach(o => { const v = o.c + City.N.togo(q.F, T, o.d, o.s); if (v < b) b = v; }); return b * EK / K.spd(p) + Math.max(0, p.wait || 0); };
  /* 每部警車揀最早截得到嗰點；兩部車會盡量揀唔同嘅點（一部兜前面、一部跟尾）。去到就打橫攔路 */
  function aim(K, c, p) {
    const N = City.N, L = c.cand; if (!L || !L.length) return; const used = K.cars(c.i).filter(o => o !== p && o.cq).map(o => o.cq); let b = null; for (const q of L) { if (eta(K, p, q) < q.t - .6 && !used.some(u => u.d === q.d && Math.abs(u.s - q.s) < 60)) { b = q; break; } } b = b || L[hyp(p.x - c.car.x, p.z - c.car.z) < 160 ? Math.min(1, L.length - 1) : 0]; if (p.path && p.cq && p.cq.d === b.d && Math.abs(p.cq.s - b.s) < 70) return; if (!p.path && p.cq && c.car.path.seg.some(g => g.k === 'e' && g.d === p.cq.d && g.s1 > c.car.s)) return; /* 已經喺前面攔住條路 */
    p.cq = { d: b.d, s: b.s }; const lane = d => { const w = N.dat(b.d, b.s, [])[4], o = N.off(b.d, N.nl(b.d) - 1, w); return d === b.d ? o : -o; }; Traffic.plan(p, { T: T0(b), of: lane, tl: 18 }, null);
  }
  function go(K, p, i) { const c = i.ch; if (p.svc !== 'P') return false; const was = p.st; p.slot = null; p.cq = null; p.rsl = 1; p.sir = 1; if (!c.cand || !c.cand.length) look(K, c); if (!c.cand.length) return false; const o = p.path; aim(K, c, p); if (!p.path || p.path === o && was !== 'go') return false; p.inc = i; p.st = 'go'; p.wait = was === 'idle' ? 1.3 + .9 * K.cars(i).filter(q => q !== p && q.bsv === p.bsv && q.si === p.si && q.wait > 0).length : 0; p.hyd = false; p.goal = null; K.emit('go', { v: p, inc: i }); return true; }
  function tick(K, dt) {
    const G = K.G, c = G.ch; if (!c) return; const i = c.i, v = c.car; if (c.st !== 'run') { if (i.done) { c.et = (c.et || 0) + dt; if (c.et > 5) G.ch = null; } return; }
    c.t += dt; c.dt -= dt; const P = K.cars(i), sx = Math.sin(v.a), cz = Math.cos(v.a); let near = 0, fr = 0, dr = 0, nd = 1e9, lead = null, front = null;
    for (const p of P) { if (p.wait > 0 || p.hide) continue; const dx = p.x - v.x, dz = p.z - v.z, D = hyp(dx, dz); if (Math.abs((p.y || 0) - v.y) > 4.5) continue; const al = dx * sx + dz * cz; if (D < nd) { nd = D; lead = p; } if (D < CFG.R) { near++; if (al > 1) { fr++; dr += CFG.front; } else dr += CFG.back; } if (al > 10 && D < 170 && !front) front = p; }
    c.near = near; c.fr = fr; c.nd = nd; i.lead = lead; if (near && i.resp === undefined) { i.resp = G.t - i.t0; i.ont = i.resp <= i.target; G.st.resp.push(i.resp); if (i.ont) G.st.ont++; K.say(`${lead.name} 追到喇，貼住賊車`, 'good', i); K.emit('ontime', { inc: i }); }
    if (near && !c.qa && c.t > 4) { c.qa = 1; K.ask(i, 'c'); } if (c.hold > 0) { c.hold -= dt; dr *= .35; } c.hp = clamp(c.hp + (near ? -dr * (near > 1 ? CFG.duo : 1) : CFG.rest) * dt, 0, 100);
    // 前面見到警車：轉入第二條路或者掉頭，每次都會攰啲
    if (front && c.dt <= 0 && c.dc < 5 && v.path && !(v.pvt > 0)) { c.dt = 5; const b = new Set(), N = City.N, r = onRoad(front); if (r) { b.add(r.d); b.add(r.d ^ 1); const now = Traffic.segAt(v.path, v.s); if (now.k !== 'e' || now.d >> 1 !== r.d >> 1 || nd > 60) { const o = v.path.seg.filter(g => g.k === 'e').map(g => g.d).join(); if (plan(K, c, b)) { if (v.path.seg.filter(g => g.k === 'e').map(g => g.d).join() !== o) { c.dc++; c.hp -= 9; if (c.dc < 3) K.say(['賊車見到警車，轉咗第二條路', '賊車突然轉向！'][c.dc % 2], 'warn', i); } } } } }
    if (!c.last && v.path && v.path.L - v.s < 620 && !(v.pvt > 0)) plan(K, c); const done = v.path ? Traffic.step(v, dt, c.k * (c.hp < 35 ? .9 : 1), 1) && c.last : true; i.x = v.x; i.z = v.z; i.y = v.y; c.ss = v.sp < 3 && nd < 24 && c.t > 3 ? (c.ss || 0) + dt : 0;
    { const g = v.path && Traffic.segAt(v.path, v.s), n = g && g.d != null ? City.N.E[g.d >> 1].name : ''; if (n && n !== c.road) { const f = !c.road; c.road = n; i.addr = n; i.place = '賊車而家位置'; if (!f && c.t - (c.rt || -9) > 7) { c.rt = c.t; K.say(`賊車轉入${n}`, 'info', i); } } }
    if (c.hp <= 0 || c.ss > 1) return stop(K, c); if (done || c.t > CFG.lim) return gone(K, c);
    if ((c.ct -= dt) <= 0) { c.ct = 1.4; look(K, c); } if (P.length && (c.pt = (c.pt || 0) - dt) <= 0) { c.pt = Math.max(.3, 1.2 / P.length); const p = P[c.pi++ % P.length]; if (!(p.wait > 0) && p.st === 'go') aim(K, c, p); }
  }
  // 截停：架車停喺路邊，警員落車拉人
  function stop(K, c) {
    const i = c.i, v = c.car, N = City.N, r = onRoad(v); c.st = 'stop'; i.chs = 'stop'; Traffic.drop(v); v.path = null; v.sp = 0; v.sir = 0; v.st = 'stop'; if (r) { v.at = r; const e = r.e, f = City.frameOf(N, e, clamp(r.es, Math.min(e.t0 + 5, e.L * .45), Math.max(e.L - e.t1 - 5, e.L * .55)), 1, 0); Object.assign(i, { f, L: f.L, th: f.th, seg: e.i, addr: e.name || i.addr, place: City.placeOf(f), tg: K.tgOf(f), fd: null, fp: lx => { const q = f.at(lx); return { x: q[0] + q[3] * f.fr, z: q[1] - q[2] * f.fr }; } }); K.layout(i); Traffic.close.set(e.i, { a: r.es - 13, b: r.es + 13 }); }
    i.x = v.x; i.z = v.z; const cx = Math.cos(v.a), sn = Math.sin(v.a); for (let k = 0; k < c.n; k++) { const s = k ? -1 : 1; K.suspect(i, v.x + cx * s * 1.75 + sn * .4, v.z - sn * s * 1.75 + cx * .4, 'sit'); }
    K.say('截停賊車！警員落車拉人', 'good', i); K.trust(4, i, '截停賊車'); K.cp(14); K.emit('chaseEnd', { i, r: 'stop', t: c.t }); const L = K.cars(i).map(p => ({ p, d: p.wait > 0 ? 9e9 : hyp(p.x - v.x, p.z - v.z) })).sort((a, b) => a.d - b.d); L.forEach(({ p, d }, k) => { p.cq = null; if (k < 1 || d < 110) { Traffic.drop(p); p.path = null; p.sp = 0; p.at = onRoad(p) || p.at; K.arrive(p); } else K.recall(p); });
  }
  function gone(K, c) { const i = c.i; c.st = 'gone'; i.chs = 'gone'; Traffic.drop(c.car); c.car.path = null; c.car.hide = 1; i.gone = 1; i.ont = false; if (i.resp === undefined) i.resp = K.G.t - i.t0; K.G.st.gone++; K.say('賊車走甩咗，出晒城', 'bad', i); K.trust(-5, i, '俾賊車走甩'); K.emit('chaseEnd', { i, r: 'gone', t: c.t }); K.finish(i); }
  // 畫面用：未來幾百米嘅路線
  const view = (c, len = 700) => { const v = c.car, P = v.path, o = [[v.x, v.z, v.y]]; if (P) for (let i = 0; i < P.S.length; i++) if (P.S[i] > v.s && P.S[i] < v.s + len) o.push([P.X[i], P.Z[i], P.Y[i]]); return o; };
  return { CFG, KIND, start, tick, go, eta, view, onRoad };
})();
if (typeof module !== 'undefined') module.exports = Chase;
