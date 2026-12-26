/* 模組：背景音樂，全部即場合成，冇音檔、冇版權問題。可以單獨搬去其他項目。
   用法：Music.attach(audioContext, 輸出節點)；Music.vol(0..1)；Music.mood('calm'|'tense')；Music.duck(true) 讀語音時調細；Music.stop()
   轉情緒會等到一小節完先轉，兩邊漸入漸出。測試：Music.render(秒, 情緒) 回傳 AudioBuffer。 */
const Music = (() => {
  let ac, B, timer = null, next = 0, n = 0, want = 'calm', now = 'calm', V = 0, dk = 1;
  const hz = m => 440 * 2 ** ((m - 69) / 12), rnd = Math.random, pick = a => a[rnd() * a.length | 0];
  function buses(ac, dest) {
    const mk = (v, d) => { const g = ac.createGain(); g.gain.value = v; g.connect(d); return g; }, out = mk(1, dest), len = ac.sampleRate * 2.4 | 0, ir = ac.createBuffer(2, len, ac.sampleRate);
    for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let y = 0; for (let i = 0; i < len; i++) { y += ((rnd() * 2 - 1) - y) * .35; d[i] = y * (1 - i / len) ** 2.6; } }
    const rv = ac.createConvolver(); rv.buffer = ir; rv.connect(mk(.5, out)); const calm = mk(1, out), tense = mk(0, out), cs = mk(.55, rv), ts = mk(.22, rv); calm.connect(cs); tense.connect(ts); return { ac, out, calm, tense };
  }
  // 一粒音：波形、起音、長度、低通
  function note(b, bus, t, f, d, g, ty = 'sine', at = .01, lp = 0, det = 0) { const { ac } = b, o = ac.createOscillator(), a = ac.createGain(); o.type = ty; o.frequency.value = f; o.detune.value = det; a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(g, t + at); a.gain.exponentialRampToValueAtTime(.0008, t + d); if (lp) { const q = ac.createBiquadFilter(); q.type = 'lowpass'; q.frequency.value = lp; o.connect(q); q.connect(a); } else o.connect(a); a.connect(bus); o.start(t); o.stop(t + d + .03); return o; }
  function pad(b, bus, t, m, d, g, ty, lp) { const { ac } = b, a = ac.createGain(), q = ac.createBiquadFilter(); q.type = 'lowpass'; q.frequency.value = lp; a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(g, t + d * .35); a.gain.setValueAtTime(g, t + d * .75); a.gain.linearRampToValueAtTime(0, t + d * 1.3); q.connect(a); a.connect(bus); for (const c of [-6, 6]) { const o = ac.createOscillator(); o.type = ty; o.frequency.value = hz(m); o.detune.value = c; o.connect(q); o.start(t); o.stop(t + d * 1.32); } }
  const keys = (b, t, m, g, d = 2.2) => { note(b, b.calm, t, hz(m), d, g, 'sine', .008); note(b, b.calm, t, hz(m + 12), d * .55, g * .22, 'sine', .006); note(b, b.calm, t, hz(m) * 3, d * .25, g * .07, 'sine', .004); };
  const hit = (b, t, d, g, f, ty) => { const { ac } = b, l = ac.sampleRate * d | 0, u = ac.createBuffer(1, l, ac.sampleRate), c = u.getChannelData(0); for (let i = 0; i < l; i++) c[i] = (rnd() * 2 - 1) * (1 - i / l) ** 3; const s = ac.createBufferSource(), q = ac.createBiquadFilter(), a = ac.createGain(); s.buffer = u; q.type = ty; q.frequency.value = f; a.gain.value = g; s.connect(q); q.connect(a); a.connect(b.tense); s.start(t); };
  // 柔和：D 大調，72 拍，鋪底和弦＋輕鋼琴
  const CA = { I: [38, [54, 57, 61, 64]], vi: [35, [54, 57, 61, 62]], IV: [43, [54, 57, 59, 62]], V: [33, [52, 57, 59, 62]], ii: [40, [55, 59, 62, 66]] }, FORM = [['I', 'IV', 'vi', 'V'], ['I', 'IV', 'ii', 'V'], ['vi', 'IV', 'I', 'V'], ['IV', 'I', 'ii', 'V']], PEN = [62, 64, 66, 69, 71, 74, 76, 78, 81], RH = [[0, 3, 4], [0, 2, 3, 6], [1, 4, 6], [0, 4], [2, 3, 4, 7], [0, 1.5, 4, 6]];
  let mel = 4, motif = null;
  function calm(b, t, i) {
    const q = 60 / 72, D = q * 4, [bs, ch] = CA[FORM[(i >> 2) % 4][i % 4]]; ch.forEach(m => pad(b, b.calm, t, m, D, .02, 'triangle', 900)); note(b, b.calm, t, hz(bs), D * .95, .1, 'sine', .05); if (i % 2) note(b, b.calm, t + q * 2, hz(bs + 7), D * .45, .045, 'sine', .05);
    const ar = [0, 2, 1, 3, 2, 1, 3, 2]; ar.forEach((k, s) => { if (s % 2 === 0 || rnd() < .55) keys(b, t + s * q / 2 + rnd() * .012, ch[k], .028 + rnd() * .012, 1.5); });
    if (i % 8 === 7 || i < 1) return D; if (i % 2 === 0 || !motif) motif = pick(RH); motif.forEach((s, k) => { if (k && rnd() < .15) return; mel = Math.max(0, Math.min(8, mel + pick([-2, -1, -1, 0, 1, 1, 2]))); let m = PEN[mel]; if (!k) m = PEN.reduce((a, p) => { const o = p => ch.some(c => (p - c) % 12 === 0) ? 0 : 5; return Math.abs(p - m) + o(p) < Math.abs(a - m) + o(a) ? p : a; }, m); mel = PEN.indexOf(m); keys(b, t + s * q / 2 + rnd() * .015, m, .075 + rnd() * .02 - k * .006, 2.6); }); return D;
  }
  // 緊張：D 小調，112 拍，脈動低音＋弦樂短弓＋心跳鼓
  const TA = [[38, [50, 53, 57]], [34, [50, 53, 58]], [31, [50, 55, 58]], [33, [49, 52, 57]]];
  function tense(b, t, i) {
    const q = 60 / 112, D = q * 4, [bs, ch] = TA[(i >> 1) % 4], hi = [ch[0] + 12, ch[1] + 12, ch[2] + 12, ch[1] + 12], big = i % 8 > 3; for (const m of ch) pad(b, b.tense, t, m, D, .015, 'sawtooth', big ? 1500 : 1000);
    for (let s = 0; s < 8; s++) note(b, b.tense, t + s * q / 2, hz(bs + 12 * (s === 7 && i % 2 ? 1 : 0)), q * .46, s % 4 ? .05 : .075, 'sawtooth', .008, s % 4 ? 620 : 950);
    for (let s = 0; s < 16; s++) if (big || s % 4 !== 3) note(b, b.tense, t + s * q / 4, hz(hi[s % 4]), .16, s % 4 ? .055 : .08, 'triangle', .004, 2600);
    for (const s of big ? [0, .5, 2, 2.5] : [0, 2]) { const o = note(b, b.tense, t + s * q, 92, .24, s % 1 ? .12 : .2); o.frequency.exponentialRampToValueAtTime(40, t + s * q + .2); } for (let s = 1; s < 8; s += 2) hit(b, t + s * q / 2, .05, .05, 6500, 'highpass'); if (i % 8 === 7) for (let s = 8; s < 16; s++) hit(b, t + s * q / 4, .09, .02 + (s - 8) * .009, 1500, 'bandpass'); return D;
  }
  const PLAY = { calm, tense };
  function tick() { if (!ac || ac.state !== 'running') return; const t = ac.currentTime; if (next < t) next = t + .1; while (next < t + .9) { if (want !== now) { now = want; n = 0; const e = now === 'tense' ? 1.2 : 2.6; for (const k of ['calm', 'tense']) { const g = B[k].gain; g.cancelScheduledValues(t); g.setTargetAtTime(k === now ? 1 : 0, next, e / 3); } } next += PLAY[now](B, next, n++); } }
  const gain = () => { if (B) B.out.gain.setTargetAtTime(V * dk, ac.currentTime, .25); };
  return {
    attach(c, d) { if (ac) return; ac = c; B = buses(c, d); B.out.gain.value = 0; this.vol(V); }, vol(v) { V = v; if (!ac) return; gain(); if (v > 0 && !timer) { next = 0; timer = setInterval(tick, 200); tick(); } if (!v && timer) { clearInterval(timer); timer = null; } }, stop() { this.vol(0); },
    mood(m) { want = m; }, duck(o) { const k = o ? .38 : 1; if (k !== dk) { dk = k; gain(); } }, get state() { return { now, want, V, n, on: !!timer }; },
    render(s, m) { const O = new OfflineAudioContext(2, 44100 * s, 44100), b = buses(O, O.destination); b.calm.gain.value = m === 'calm' ? 1 : 0; b.tense.gain.value = m === 'tense' ? 1 : 0; let t = .05, i = 0; while (t < s - 1) t += PLAY[m](b, t, i++); return O.startRendering(); }
  };
})();
