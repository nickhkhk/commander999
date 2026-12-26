/* 模組：手繪貼圖。Art.car(種類) 出車身兩側／車頭／車尾圖案，Art.cell(名) 出外牆窗格。全部用 canvas 即時畫，唔使下載圖片。 */
const Art = (() => {
  const mk = s => { const c = document.createElement('canvas'); c.width = c.height = s; return c; };
  const tx = c => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
  // ---------- 車身 ----------
  const S = 64, cv = mk(2048), CH = cv.height = 2048, x = cv.getContext('2d'); let cx = 2, cy = 2, rh = 0;
  const tex = tx(cv), mat = new THREE.MeshStandardMaterial({ roughness: .4, metalness: .05, map: tex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  function slot(w, h) { w = Math.ceil(w); h = Math.ceil(h); if (cx + w > 2046) { cx = 2; cy += rh + 4; rh = 0; } const r = { x: cx, y: cy, w, h }; cx += w + 4; rh = Math.max(rh, h); return r; }
  // 畫筆：單位同 3D 世界一樣，u 由左到右，y 由地面向上
  function pen(r, U, H) {
    const X = u => r.x + (u + U / 2) * S, Y = y => r.y + (H - y) * S, q = {
      r(u, y, w, h, c, rad = 0) { x.fillStyle = c; x.beginPath(); rad && x.roundRect ? x.roundRect(X(u), Y(y + h), w * S, h * S, rad * S) : x.rect(X(u), Y(y + h), w * S, h * S); x.fill(); return q; },
      s(u, y, w, h, c = 'rgba(20,24,32,.45)', l = 1.6, rad = .05) { x.strokeStyle = c; x.lineWidth = l; x.beginPath(); x.roundRect ? x.roundRect(X(u), Y(y + h), w * S, h * S, rad * S) : x.rect(X(u), Y(y + h), w * S, h * S); x.stroke(); return q; },
      l(a, b, c, d, col = 'rgba(20,24,32,.45)', w = 1.6) { x.strokeStyle = col; x.lineWidth = w; x.beginPath(); x.moveTo(X(a), Y(b)); x.lineTo(X(c), Y(d)); x.stroke(); return q; },
      p(pts, c) { x.fillStyle = c; x.beginPath(); pts.forEach((p, i) => i ? x.lineTo(X(p[0]), Y(p[1])) : x.moveTo(X(p[0]), Y(p[1]))); x.closePath(); x.fill(); return q; },
      c(u, y, rad, c) { x.fillStyle = c; x.beginPath(); x.arc(X(u), Y(y), rad * S, 0, 7); x.fill(); return q; },
      glass(pts) { q.p(pts, '#1d2b38'); x.save(); x.clip(); const ys = pts.map(p => p[1]), us = pts.map(p => p[0]), a = Math.min(...us), b = Math.max(...us), t = Math.max(...ys), m = Math.min(...ys), g = x.createLinearGradient(0, Y(t), 0, Y(m)); g.addColorStop(0, '#87b4cc'); g.addColorStop(.5, '#3f647a'); g.addColorStop(1, '#263b4a'); x.fillStyle = g; x.fillRect(X(a), Y(t), (b - a) * S, (t - m) * S); x.fillStyle = 'rgba(255,255,255,.28)'; const w = (b - a) * .22; for (const k of [.2, .52]) { const o = a + (b - a) * k; x.beginPath(); x.moveTo(X(o + w), Y(t)); x.lineTo(X(o + w * 1.6), Y(t)); x.lineTo(X(o + w * .6), Y(m)); x.lineTo(X(o), Y(m)); x.fill(); } x.restore(); x.strokeStyle = '#11151b'; x.lineWidth = 2.6; x.beginPath(); pts.forEach((p, i) => i ? x.lineTo(X(p[0]), Y(p[1])) : x.moveTo(X(p[0]), Y(p[1]))); x.closePath(); x.stroke(); return q; },
      g(u, y, w, h) { return q.glass([[u, y], [u, y + h], [u + w, y + h], [u + w, y]]); },
      // 捲閘
      shut(u, y, w, h) { q.r(u, y, w, h, '#aeb6bd', .04); for (let k = 0; k < h / .085; k++) q.r(u + .03, y + k * .085, w - .06, .045, k % 2 ? '#d9dee2' : '#c4cbd1'); q.r(u + .03, y + .05, w - .06, .05, '#6d757d'); return q.s(u, y, w, h, '#5d1018', 2); },
      // 反光格仔帶
      bat(a, b, y, h, c1, c2, st = .5) { for (let u = a, i = 0; u < b - .01; u += st, i++) { q.r(u, y + h / 2, Math.min(st, b - u), h / 2, i % 2 ? c1 : c2); q.r(u, y, Math.min(st, b - u), h / 2, i % 2 ? c2 : c1); } return q; },
      arch(u, rad) { x.fillStyle = '#15171c'; x.beginPath(); x.arc(X(u), Y(rad * .92), rad * 1.2 * S, 0, 7); x.fill(); return q; },
      lamp(u, y, w, h) { q.r(u, y, w, h, '#20242b', .06).r(u + .04, y + .04, w - .08, h - .08, '#fffbe6', .05); q.r(u + .07, y + h * .5, w - .14, h * .28, '#ffffff', .03); return q; },
      tail(u, y, w, h) { return q.r(u, y, w, h, '#7a0c14', .04).r(u + .03, y + h * .4, w - .06, h * .5, '#ff2d2d', .03).r(u + .03, y + .03, w - .06, h * .28, '#ffb028', .03); },
      grille(u, y, w, h) { q.r(u, y, w, h, '#1b1e24', .05); for (let k = 1; k < h / .09; k++) q.r(u + .05, y + k * .09, w - .1, .025, '#767e87'); return q; },
      chev(a, b, y, h, c1, c2) { x.save(); x.beginPath(); x.rect(X(a), Y(y + h), (b - a) * S, h * S); x.clip(); q.r(a, y, b - a, h, c1); const m = (a + b) / 2; for (let k = -1; k < 7; k++) for (const s of [1, -1]) { const e = m + s * k * .42; q.p([[e, y], [e + s * .21, y], [e + s * .21 - s * h * .8 + s * h * .8 * 0 + s * h * .8, y + h], [e + s * h * .8, y + h]], c2); } x.restore(); return q; },
      t(s, u, y, h, c, w) { x.fillStyle = c; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `900 ${h * S}px "Noto Sans HK","PingFang HK",sans-serif`; if (q.mir) { x.save(); x.translate(X(u), 0); x.scale(-1, 1); x.fillText(s, 0, Y(y), w ? w * S : undefined); x.restore(); } else x.fillText(s, X(u), Y(y), w ? w * S : undefined); return q; },
      ol(pts, c = 'rgba(20,24,32,.45)', w = 1.6) { x.strokeStyle = c; x.lineWidth = w; x.beginPath(); pts.forEach((p, i) => i ? x.lineTo(X(p[0]), Y(p[1])) : x.moveTo(X(p[0]), Y(p[1]))); x.stroke(); return q; },
      // 斜紋警示帶、格仔帶、波浪線
      haz(a, b, y, h, c1, c2, st = .2) { x.save(); x.beginPath(); x.rect(X(a), Y(y + h), (b - a) * S, h * S); x.clip(); q.r(a, y, b - a, h, c1); for (let u = a - h - st; u < b + st; u += st * 2) q.p([[u, y], [u + st, y], [u + st + h, y + h], [u + h, y + h]], c2); x.restore(); return q; },
      chk(a, b, y, h, c1, c2) { const n = 3, d = h / n; for (let i = 0; i < (b - a) / d - .01; i++) for (let k = 0; k < n; k++) q.r(a + i * d, y + k * d, Math.min(d, b - a - i * d) + .004, d + .004, (i + k) % 2 ? c1 : c2); return q; },
      wav(a, b, y, amp, w, c) { x.strokeStyle = c; x.lineWidth = w * S; x.beginPath(); for (let u = a; u <= b; u += .1) { const v = y + Math.sin(u * 1.15) * amp; u === a ? x.moveTo(X(u), Y(v)) : x.lineTo(X(u), Y(v)); } x.stroke(); return q; }
    }; return q;
  }
  // 每款車嘅圖案喺 fleet.js：{ L 長, W 闊, H 圖高, a 輪位, r 輪半徑, txt 有字（左右要分開畫）, side／front／back, px 額外貼片 }
  const C = {};
  const M4 = new THREE.Matrix4(), cache = {};
  function quad(o, r, w, h, fl, m) { const s = cv.width, u0 = r.x / s, u1 = (r.x + r.w) / s, v0 = 1 - (r.y + r.h) / CH, v1 = 1 - r.y / CH, a = fl ? u1 : u0, b = fl ? u0 : u1; const g = new THREE.PlaneGeometry(w, h), u = g.attributes.uv; u.setXY(0, a, v1); u.setXY(1, b, v1); u.setXY(2, a, v0); u.setXY(3, b, v0); const n = g.toNonIndexed(); n.applyMatrix4(m); o.P.push(...n.attributes.position.array); o.N.push(...n.attributes.normal.array); o.U.push(...n.attributes.uv.array); }
  const geo = o => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(o.P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(o.N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(o.U, 2)); return g; };
  function car(t) {
    const c = C[t]; if (!c) return null; if (cache[t]) return cache[t]; const L = c.L, W = c.W, H = c.H, o = { P: [], N: [], U: [] }, e = .02;
    const draw = (w, h, f, mir) => { const r = slot(w * S, h * S), q = pen(r, w, h); q.mir = mir; x.save(); x.beginPath(); x.rect(r.x, r.y, r.w, r.h); x.clip(); f(q); x.restore(); return r; };
    const side = q => { c.side(q); c.a.forEach(a => q.arch(a, c.r)); }, sl = draw(L, H, side, 0), sr = c.txt ? draw(L, H, side, 1) : sl, fr = draw(W, H, q => c.front(q)), bk = draw(W, H, q => c.back(q));
    quad(o, sr, L, H, 1, M4.makeRotationY(Math.PI / 2).setPosition(W / 2 + e, H / 2, 0)); quad(o, sl, L, H, 0, M4.makeRotationY(-Math.PI / 2).setPosition(-W / 2 - e, H / 2, 0)); quad(o, fr, W, H, 0, M4.identity().setPosition(0, H / 2, L / 2 + e)); quad(o, bk, W, H, 0, M4.makeRotationY(Math.PI).setPosition(0, H / 2, -L / 2 - e));
    (c.px || []).forEach(p => { const r = draw(p.w, p.h, q => p.draw(q)); quad(o, r, p.w, p.h, 0, M4.makeRotationX(p.rx || 0).setPosition(p.x || 0, p.y, p.z)); });
    tex.needsUpdate = true; return cache[t] = geo(o);
  }

  // ---------- 外牆 ----------
  const N = 8, Z = 128, fc = mk(1024), fe = mk(1024), f = fc.getContext('2d'), k = fe.getContext('2d'); k.fillStyle = '#000'; k.fillRect(0, 0, 1024, 1024); let n = 0; const cells = {}; let sd = 5; const rn = () => (sd = sd * 16807 % 2147483647) / 2147483647, pk = a => a[Math.floor(rn() * a.length)];
  const rect = (c, a, b, w, h, col) => { c.fillStyle = col; c.fillRect(a, b, w, h); };
  function cell(name, fn) { const i = n++, ox = i % N * Z, oy = (i / N | 0) * Z; for (const c of [f, k]) { c.save(); c.beginPath(); c.rect(ox, oy, Z, Z); c.clip(); c.translate(ox, oy); } fn(); f.restore(); k.restore(); const p = 1.2 / 1024; (cells[name] = cells[name] || []).push([ox / 1024 + p, 1 - (oy + Z) / 1024 + p, (ox + Z) / 1024 - p, 1 - oy / 1024 - p]); }
  const pane = (a, b, w, h, lit, cur) => { const g = f.createLinearGradient(0, b, 0, b + h); if (lit) { g.addColorStop(0, '#ffe9b4'); g.addColorStop(1, '#ffc873'); } else { g.addColorStop(0, '#a9cfe0'); g.addColorStop(.55, '#5f8ba3'); g.addColorStop(1, '#46697d'); } f.fillStyle = g; f.fillRect(a, b, w, h); if (lit) { const e = k.createLinearGradient(0, b, 0, b + h); e.addColorStop(0, '#ffd890'); e.addColorStop(1, '#d98f3c'); k.fillStyle = e; k.fillRect(a, b, w, h); } if (cur) { rect(f, a, b, w * .3, h, cur); rect(f, a + w * .78, b, w * .22, h, cur); if (lit) { rect(k, a, b, w * .3, h, '#7a5226'); rect(k, a + w * .78, b, w * .22, h, '#7a5226'); } } else if (!lit) { f.fillStyle = 'rgba(255,255,255,.3)'; f.beginPath(); f.moveTo(a + w * .55, b); f.lineTo(a + w * .8, b); f.lineTo(a + w * .35, b + h); f.lineTo(a + w * .1, b + h); f.fill(); } };
  const ac = (a, b) => { rect(f, a - 1, b - 1, 28, 21, '#6f7780'); rect(f, a, b, 26, 18, '#e6eaec'); for (let i = 0; i < 4; i++) rect(f, a + 3, b + 3 + i * 4, 13, 2, '#98a1a8'); rect(f, a + 18, b + 4, 5, 10, '#b5bdc3'); rect(f, a - 1, b + 19, 28, 4, 'rgba(0,0,0,.25)'); rect(f, a + 12, b + 23, 2, 60, 'rgba(60,50,40,.16)'); };
  const slab = (c = 'rgba(0,0,0,.13)') => { rect(f, 0, 0, Z, 5, 'rgba(255,255,255,.5)'); rect(f, 0, 5, Z, 5, c); };
  const CUR = ['#f3ead6', '#e9b9a4', '#b8d3c0', '#d8c4e2', '#f4dd9b', null, null];
  function build() {
    for (const lit of [0, 1]) for (let i = 0; i < 8; i++) cell(lit ? 'H1' : 'H0', () => { // 屋邨窗
      slab(); const a = 20, b = 30, w = 72, h = 56; rect(f, a - 6, b - 6, w + 12, h + 12, '#f7f7f2'); rect(f, a - 2, b - 2, w + 4, h + 4, '#58646e'); const c = pk(CUR); pane(a, b, w, h, lit, c); rect(f, a + w / 2 - 2, b, 4, h, '#eef1f2'); rect(f, a, b + 16, w, 3, '#eef1f2'); rect(f, a - 8, b + h + 6, w + 16, 6, '#ffffff'); rect(f, a - 8, b + h + 12, w + 16, 6, 'rgba(0,0,0,.24)'); if (i % 2) ac(98, 66); if (i % 4 === 2) { rect(f, 10, 104, 90, 2, '#7a7f86'); for (let q = 0; q < 6; q++) { const g = pk(['#e2628a', '#ffffff', '#4a90d9', '#f0b63a', '#57b08a', '#d8dde2']); rect(f, 14 + q * 14, 105, 10, 13 + rn() * 9, g); } } });
    for (const lit of [0, 1]) for (let i = 0; i < 7; i++) cell(lit ? 'T1' : 'T0', () => { // 唐樓窗
      slab('rgba(0,0,0,.2)'); const fr = pk(['#3f7a62', '#ffffff', '#6d5a4a', '#ffffff']), a = 10, b = 26, w = 108, h = 58; rect(f, a - 3, b - 3, w + 6, h + 6, fr); for (let q = 0; q < 4; q++) pane(a + 2 + q * 27, b, 24, h, lit && (q + i) % 4 !== 1, q === 1 ? pk(CUR) : null); rect(f, a, b + 17, w, 3, fr); rect(f, a - 6, b + h + 4, w + 12, 7, '#f3efe4'); rect(f, a - 6, b + h + 11, w + 12, 6, 'rgba(0,0,0,.26)'); if (i % 3 === 0) { rect(f, 20, 60, 54, 30, 'rgba(60,66,74,.35)'); f.strokeStyle = '#c9ced2'; f.lineWidth = 2; for (let q = 0; q <= 6; q++) { f.beginPath(); f.moveTo(20 + q * 9, 58); f.lineTo(20 + q * 9, 92); f.stroke(); } rect(f, 18, 58, 58, 3, '#c9ced2'); rect(f, 18, 90, 58, 3, '#c9ced2'); for (let q = 0; q < 4; q++) { f.fillStyle = '#4f9a57'; f.beginPath(); f.arc(28 + q * 12, 82, 7, 0, 7); f.fill(); } } if (i % 3 !== 1) ac(94, 88); });
    for (const lit of [0, 1]) for (let i = 0; i < 3; i++) cell(lit ? 'O1' : 'O0', () => { slab(); rect(f, 0, 24, Z, 76, '#eef2f3'); for (let q = 0; q < 4; q++) pane(3 + q * 32, 28, 27, 68, lit && (q * 3 + i) % 4 !== 0, null); rect(f, 0, 100, Z, 7, 'rgba(0,0,0,.18)'); });
    const GOOD = ['#e23b3b', '#ffb81f', '#57b08a', '#4a90d9', '#f4f1ea', '#e2628a'];
    for (let i = 0; i < 4; i++) cell('S', () => { rect(f, 0, 6, Z, 122, '#3a3f48'); pane(5, 12, 118, 100, 1, null); for (let r = 0; r < 3; r++) { rect(f, 8, 46 + r * 24, 76, 3, '#8a5a34'); for (let q = 0; q < 7; q++) { rect(f, 10 + q * 10.5, 46 + r * 24 - 8 - rn() * 9, 8, 17, pk(GOOD)); } } rect(f, 88, 12, 4, 112, '#3a3f48'); rect(f, 94, 40, 28, 84, 'rgba(120,70,20,.45)'); rect(f, 97, 78, 4, 14, '#fff'); rect(f, 0, 116, 88, 12, pk(['#b3563c', '#5b6b78', '#3f7a62'])); });
    for (let i = 0; i < 2; i++) cell('SX', () => { rect(f, 2, 6, 124, 122, '#8d969d'); for (let q = 0; q < 14; q++) rect(f, 4, 9 + q * 8.6, 120, 4.5, q % 2 ? '#c3cad0' : '#b2bac0'); rect(f, 40, 50, 48, 28, '#fff'); rect(f, 46, 58, 36, 4, '#c4122a'); rect(f, 46, 66, 26, 3, '#666'); });
    cell('L', () => { rect(f, 8, 10, 112, 118, '#e7e2d6'); pane(18, 24, 92, 104, 1, null); rect(f, 61, 24, 5, 104, '#5a636c'); rect(f, 14, 20, 100, 5, '#5a636c'); rect(f, 50, 76, 5, 16, '#fff'); rect(f, 72, 76, 5, 16, '#fff'); });
    cell('W', () => { slab(); rect(f, 58, 0, 6, Z, 'rgba(255,255,255,.55)'); rect(f, 64, 0, 3, Z, 'rgba(0,0,0,.22)'); rect(f, 58, 40, 9, 5, 'rgba(0,0,0,.3)'); });
    cell('AO', () => { const d = f.createImageData(Z, Z); for (let j = 0; j < Z; j++) for (let i = 0; i < Z; i++) { const a = Math.max(0, Math.abs(i - 63.5) / 64 - .72) / .28, b = Math.max(0, Math.abs(j - 63.5) / 64 - .72) / .28, v = Math.max(0, 1 - Math.hypot(a, b)); d.data[(j * Z + i) * 4 + 3] = v * v * 120; d.data[(j * Z + i) * 4 + 2] = 40; d.data[(j * Z + i) * 4] = 20; d.data[(j * Z + i) * 4 + 1] = 24; } f.putImageData(d, (n - 1) % N * Z, ((n - 1) / N | 0) * Z); });
    cell('AR', () => { const g = f.createRadialGradient(64, 64, 6, 64, 64, 63); g.addColorStop(0, 'rgba(20,30,34,.5)'); g.addColorStop(1, 'rgba(20,30,34,0)'); f.fillStyle = g; f.fillRect(0, 0, Z, Z); });
    cell('D', () => { rect(f, 0, 0, Z, Z, 'rgba(0,0,0,.35)'); for (let q = 0; q < 6; q++) { rect(f, 4, 4 + q * 21, 120, 18, 'rgba(255,255,255,.16)'); rect(f, 4, 4 + q * 21, 120, 2, 'rgba(255,255,255,.5)'); } for (let q = 0; q < 4; q++) pane(10 + q * 28, 27, 22, 14, 0, null); rect(f, 0, 118, Z, 10, '#ffd21f'); for (let q = 0; q < 7; q++) { f.fillStyle = '#17181c'; f.beginPath(); f.moveTo(q * 20, 128); f.lineTo(q * 20 + 10, 128); f.lineTo(q * 20 + 20, 118); f.lineTo(q * 20 + 10, 118); f.fill(); } });
  }
  let ft, et; const wall = () => { if (!ft) { build(); ft = tx(fc); et = tx(fe); } return { map: ft, em: et, cells }; };
  return { car, mat, C, wall, get used() { return cy + rh; } };
})();
