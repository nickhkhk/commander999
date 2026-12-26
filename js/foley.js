/* 現場聲同語音導演：睇住遊戲狀態，決定播咩環境聲、AED 流程、讀邊張個案卡、幾時轉緊張音樂。
   只讀遊戲狀態，唔會影響勝負。聲音由 Sfx／Music／Voice 發出。 */
const Foley = (() => {
  let G = null, tk = 0, hot = 0, rd = null, aed = new Map(), beep = 0, ask = new Map();
  const near = (x, z, r = 1) => { const g = View.rig, z0 = Math.max(0, Math.min(1, (125 - g.d) / 75)); return z0 * Math.max(0, Math.min(1, 1.25 - Math.hypot(x - g.x, z - g.z) / (g.d * .62 + 6) * r)); };
  const S = () => Store.d.set, say = (t, o) => Voice.say(t, o), where = i => i.addr || i.place || '';
  function apply() { const s = S(), m = Store.d.mute; Sfx.fx = !!+s.sfx; Voice.on = !m && !!+s.voice; Music.vol(m ? 0 : [0, .3, .62][+s.music] || 0); if (Sfx.ctx) Music.attach(Sfx.ctx, Sfx.music); if (!Sfx.fx) quiet(); }
  function quiet() { Sfx.siren(0); Sfx.loops({}); }
  function on(t, d) {
    G = Sim.G; if (t === 'go') Sfx.depart(d.v); if (t === 'call' && d.inc.k !== 'chase') { const i = d.inc; say(`新個案，${i.n}，${where(i)}`, { tag: 'n' + i.id, rate: 1.18 }); } if (t === 'disaster') say(`大型災難！${d.inc.n}，${where(d.inc)}`, { pri: 2 }); if (t === 'dq') say(`${d.v.T ? d.v.T.n : ''}隊長請示。${d.q.q}`, { pri: 2, tag: 'dq' }); if (t === 'da') { Voice.drop('dq'); if (!d.cancel) say(d.txt, { pri: 2, rate: 1.2 }); } if (t === 'chase') say(`飛車追捕！${d.i.n}，${where(d.i)}`, { pri: 2 }); if (t === 'chaseEnd') say(d.r === 'stop' ? '截停賊車' : '賊車走甩咗', { pri: 2 });
    if (t === 'rosc') { const a = aed.get(d.q); if (a && a.k > 1 && a.k < AED.length) { a.k = AED.length; aedDo(d.q, AED[AED.length - 1]); } } // 恢復心跳之前一定電過
    if (!Sfx.fx) return; if (t === 'loaded') { const g = near(d.v.x, d.v.z); if (g > .1) Sfx.fxp('door', g); } if (t === 'arrest') { const g = near(d.s.x, d.s.z); if (g > .1) Sfx.fxp('cuff', g); } if (t === 'arrive') { const g = near(d.v.x, d.v.z); if (g > .1) Sfx.fxp('brake', g); }
  }
  // AED：分析 → 充電 → 電擊 → 繼續心外壓
  const AED = [[1.3, 'pads', ''], [2.4, 'scan', '分析心律，請勿觸碰傷者'], [3.5, 'charge', '正在充電'], [4.9, 'shock', '已電擊，繼續心外壓']];
  // 要離手：分析心律嗰陣、電擊前後
  const hold = t => { const a = aed.get(t); return !!a && (a.t > 2.4 && a.t < 3.5 || a.t > 4.45 && a.t < 5.5); };
  function aedDo(t, [, k, tx]) { const g = near(t.x, t.z); if (k === 'shock') { t.shk = performance.now(); if (g > .05) View.floater(t.x, t.z, '電擊！', '#1b5fc9'); } if (g > .12) { if (Sfx.fx) Sfx.fxp('aed_' + k, g); if (tx) say(tx, { tag: 'aed', rate: 1.2, pitch: 1.1 }); } }
  function aedTick(dt) {
    const act = new Set(); for (const p of G.people) { const T = p.task; if (T && (T.k === 'aid' || T.k === 'treat') && T.t && T.t.sev === 'A' && p.anim === 'cpr') { act.add(T.t); T.t.aed = 1; } }
    for (const t of act) { let a = aed.get(t); if (!a) aed.set(t, a = { t: 0, k: 0 }); a.t += dt; while (a.k < AED.length && a.t >= AED[a.k][0]) aedDo(t, AED[a.k++]); }
    for (const [t, a] of aed) if (t.st === 'carry' && a.k === AED.length - 1) aedDo(t, AED[a.k++]);
    for (const t of aed.keys()) if (!G.victims.includes(t) || t.sev !== 'A') aed.delete(t);
  }
  function cards() {
    const i = UI.screen === 'play' ? UI.S.inc : null; if (rd && rd !== i) { Voice.drop('c' + rd.id); rd = null; } if (i && !i.done && !i.known) { if (rd !== i) { rd = i; Voice.drop('n' + i.id); } i.spk = i.spk || 0; const n = Math.min(i.lines, i.say.length); while (i.spk < n) say(i.say[i.spk++], { tag: 'c' + i.id, pitch: 1.12 }); } else if (rd && i === rd && i.known) rd = null;
    G.incidents.forEach((i, n) => { if (i.done) { ask.delete(i); return; } if (!i.known || i.chs === 'run') return; const l = Sim.lackText(i), o = ask.get(i) || { l: '', w: 0 }; if (!l) { o.l = ''; o.w = 0; } else if (l !== o.l) { o.w += .15; if (o.w > .9) { const up = !o.l || l.length >= o.l.length; o.l = l; o.w = 0; if (up) { Voice.drop('a' + i.id); say(`${i.n}，${where(i)}，需要增援，${l}`, { pri: 2, tag: 'a' + i.id }); } } } ask.set(i, o); });
  }
  function mood(dt) {
    let t = false; if (G && !G.over && G.mode && UI.screen === 'play' && G.li >= 1) { const L = G.incidents.filter(i => !i.done), w = L.filter(i => !i.known && ![...i.sent].some(v => v.inc === i)); t = G.trust < 35 || !!G.boss || G.ch && G.ch.st === 'run' || L.some(i => i.sc.big) || w.length > 2 || w.some(i => G.t - i.t0 > i.target * .55) || L.some(i => i.known && Sim.lack(i).length && Sim.risk(i)); }
    if (t) hot = 14; else hot = Math.max(0, hot - dt); Music.mood(hot > 0 ? 'tense' : 'calm');
  }
  function tick(rdt, g, sp) {
    tk += rdt; if (tk < .15) return; const dt = tk; tk = 0; if (g !== G) { G = g; aed.clear(); ask.clear(); rd = null; hot = 0; Voice.stop(); } mood(dt); if (!G || G.over) { Sfx.loops({}); return; } cards(); if (!sp || UI.screen !== 'play') { Sfx.loops({}); return; } aedTick(dt * Math.min(sp, 1.5)); if (!Sfx.fx) return;
    const L = { water: 0, fire: 0, saw: 0, gas: 0, chop: 0, rain: G.storm ? .5 : 0 }, up = (k, v) => { if (v > L[k]) L[k] = v; };
    for (const p of G.people) { if (p.anim === 'spray') up('water', near(p.x, p.z)); else if (p.task && p.task.k === 'cut' && p.anim === 'work') up('saw', near(p.x, p.z)); }
    for (const f of G.fires) if (f.hp > 0) up('fire', near(f.x, f.z) * Math.min(1, .35 + f.hp / 90)); for (const h of G.hazards) if (h.h === 'leak' && !h.done) up('gas', near(h.x, h.z)); if (View.helis) for (const h of View.helis) up('chop', Math.max(.35, near(h.o.x, h.o.z)));
    Sfx.loops(L); beep -= dt; if (beep <= 0) { beep = .95; let m = 0; for (const p of G.people) { const T = p.task; if (T && T.k === 'treat' && p.anim === 'tend' && T.t.sev === 'R') m = Math.max(m, near(p.x, p.z)); } if (m > .2) Sfx.fxp('monitor', m); }
  }
  Voice.hook(b => Music.duck(b)); return { on, tick, apply, quiet, near, hold };
})();
