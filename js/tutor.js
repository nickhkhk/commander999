/* 模組：逐步教學。每步有講解、箭嘴目標（CSS 選擇器）同完成條件；玩家做到先去下一步。 */
const Tutor = (() => {
  const $ = i => document.getElementById(i); let G = null, w = 0, k = -1, last = '';
  const cur = () => G.incidents[G.incidents.length - 1], on = f => G.vehicles.filter(v => v.inc === cur() && f(v)).length, sent = f => [...cur().sent].filter(f).length;
  const near = (t, n = 0) => { const v = G.vehicles.filter(v => v.type === t && v.st === 'idle' && !UI.S.pick.has(v)).sort((a, b) => Sim.eta(a, cur()) - Sim.eta(b, cur()))[n]; return v && `[data-a="t:${v.id}"]`; };
  const picked = t => [...UI.S.pick].filter(v => v.type === t).length, card = () => `[data-a="inc:${cur().id}"]`, call = (s, at) => Sim.spawn(s, at ? { at } : {});
  // 帶住玩家揀齊指定車種先撳出動
  const guide = w => () => { if (UI.S.inc !== cur()) return card(); for (const t in w) if (picked(t) + sent(v => v.type === t) < w[t]) return near(t); return '[data-a=go]'; };
  const stn = (sv, i) => { const f = City.st[sv][i].f; return [f.x, f.z]; };
  const S = [
    { t: () => '你係 999 調派主任。下面係調派總台：每行一間局站，每粒掣一部車，印住車輛編號，彩色就派得。', nx: 1 },
    { t: () => '有電話入嚟！撳張紅色卡，聽下發生咩事。', on: () => call('fall', stn('A', 0)), s: card, ok: () => UI.S.inc === cur() },
    { t: () => '報案人逐句講。得一個人受傷，一部救護車就夠。綠色字寫住邊間救護站最快，揀嗰度一部救護車。', s: () => UI.S.inc !== cur() ? card() : near('amb'), ok: () => picked('amb') || on(() => 1) },
    { t: () => '撳「出動」。', s: guide({ amb: 1 }), ok: () => on(() => 1) },
    { t: () => '到場之後小人自己識做：急救、抬上車、送院。想睇真啲，撳下面「近距離觀看」；撳「加派車」就開返總台。', on: () => { w = 0; }, ok: () => { if (!w && cur().known && !UI.cine) { w = 1; UI.watch(cur()); } return cur().known && Sim.iv(cur()).every(v => v.st !== 'out'); }, nx: 1 },
    { t: () => '呢單好急！冇呼吸嘅人等唔到。派最近嘅泵車先到做心外壓，再派救護車送院。', on: () => { UI.clear(); call('arrest', stn('F', 2)); View.face(0); }, s: guide({ pump: 1, amb: 1 }), ok: () => sent(v => v.type === 'pump') && sent(v => v.type === 'amb') },
    { t: () => '消防員同救護員會接力急救。睇下佢哋做嘢。', on: () => { w = 0; }, ok: () => { if (!w && cur().known && !UI.cine) { w = 1; UI.watch(cur()); } return cur().done || Sim.iv(cur()).every(v => v.stab >= 100); }, nx: 1 },
    { t: () => { const v = G.vehicles.find(v => v.st === 'hosp'); return v ? '救護車送院中。撳寫住「送院中」嗰張卡，或者總台嘅灰色掣，睇佢去到邊、行邊條路。' : '灰色掣即係做緊嘢，撳佢可以追蹤位置。等救護車開去醫院。'; }, s: () => { const v = G.vehicles.find(v => v.st === 'hosp'); return v && (document.querySelector(`[data-a="hk:${v.id}"]`) ? `[data-a="hk:${v.id}"]` : `[data-a="k:${v.id}"]`); }, ok: () => UI.S.track, nx: 1 },
    { t: () => '粗線就係行車路線。去到醫院交收完傷者，先會變「回程」。車輛「回程」嗰陣已經可以再派，唔使等返到局站。', nx: 1 },
    { t: () => '住宅火警，有人被困！火警要快，先派兩部泵車、一部救護車、一部警車。', on: () => { UI.clear(); call('flat'); View.face(0); View.fly(...View.home()); }, s: guide({ pump: 2, amb: 1, car: 1 }), ok: () => sent(v => v.type === 'pump') >= 1 && cur().sent.size >= 3 },
    { t: () => '前線到場會報告真實情況。唔夠車，張卡會變黃寫「求援」，撳張卡睇路線，再撳一下就可以加派。', s: () => Sim.lack(cur()).length ? (UI.S.inc !== cur() ? card() : UI.S.pick.size ? '[data-a=go]' : near({ amb: 'amb', fire: 'pump', pol: 'car', ladder: 'ladder' }[Sim.lack(cur())[0][0]])) : null, ok: () => cur().done },
    { t: () => '上面係市民信心：準時、一次過派啱車會升；遲到、失救會跌，跌到零就要落更。記住：派多咗，下一單就冇車。某區冇車，可以調其他局嘅車過去頂更。', nx: 1 }
  ];
  function go(i) { k = i; last = ''; if (k >= S.length) { G.tutHold = false; stop(); return; } if (S[k].on) S[k].on(); }
  function draw() { if (!G || k < 0) return; if (S[k].ok && S[k].ok()) { Sfx.play('ding'); go(k + 1); if (k < 0) return; } const h = `<div class="bt"><small>教學 ${k + 1} / ${S.length}</small><button data-a="tutskip">跳過教學</button>${S[k].nx ? '<button class="nx" data-a="tutnext">下一步</button>' : ''}</div><p>${S[k].t()}</p>`; if (h !== last) { last = h; $('tut').innerHTML = h; $('tut').hidden = false; } }
  function arrow() {
    const a = $('arr'); let p = null; if (G && k >= 0 && UI.screen === 'play' && !G.over && S[k].s) { const s = S[k].s(), e = s && (document.querySelector(s) || document.querySelector('[data-a=mini].cl')); if (e) { const b = e.closest('.board'), r0 = Scr.rect(e); if (b) { const q = Scr.rect(b); if (r0.top < q.top || r0.bottom > q.bottom) e.scrollIntoView({ block: 'nearest' }); } const r = Scr.rect(e); if (r.width) p = e.classList.contains('call') ? { x: Math.min(r.right, Scr.W - 66), y: r.top + r.height / 2, l: 1 } : { x: r.left + r.width / 2, y: r.top }; } }
    a.hidden = !p; if (p) { a.className = p.l ? 'lf' : ''; a.style.transform = `translate(${p.x}px,${p.y}px)`; }
  }
  function stop() { G = null; k = -1; $('tut').hidden = true; $('arr').hidden = true; }
  return { start(g) { G = g; g.tutHold = true; go(0); }, stop, draw, arrow, next: () => go(k + 1), get k() { return k; }, get S() { return S; } };
})();
