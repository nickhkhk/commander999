/* 模組：語音讀出，用手機／電腦內置嘅朗讀功能（speechSynthesis），揀廣東話聲。可以單獨搬去其他項目。
   用法：Voice.say(文字, { pri, tag, pitch })，pri 2 ＝插隊；Voice.drop(tag) 取消；Voice.unlock() 要喺撳掣嗰下叫一次（iPhone 規定）。Voice.hook(fn) 開始／停止講嘢時通知。 */
const Voice = (() => {
  const S = window.speechSynthesis, U = window.SpeechSynthesisUtterance; let on = true, v = null, lang = '', q = [], cur = null, wd = 0, hook = () => { }, un = false;
  function choose() { if (!S) return; let L = []; try { L = S.getVoices() || []; } catch (e) { } const f = r => L.filter(x => r.test(x.lang.replace('_', '-') + ' ' + x.name)), a = f(/yue|zh-HK|Cantonese|廣東|粤/i); if (a.length) { v = a.find(x => /premium|enhanced|善怡|Sin-?ji/i.test(x.name)) || a[0]; lang = 'yue'; } else { const b = f(/^(zh|cmn)/i); v = b[0] || null; lang = b.length ? 'zh' : L.length ? 'none' : ''; } }
  if (S) { choose(); try { S.addEventListener('voiceschanged', choose); } catch (e) { S.onvoiceschanged = choose; } }
  const clean = t => t.replace(/[（）「」]/g, '，').replace(/×\s*(\d+)/g, (m, n) => ({ 1: '一', 2: '兩', 3: '三', 4: '四', 5: '五' }[n] || n) + '部').replace(/^，+|，+$/g, '');
  function end(c) { if (c && c !== cur) return; cur = null; clearTimeout(wd); if (q.length) next(); else hook(false); }
  function next() { if (!S || cur) return; const n = performance.now(); q = q.filter(e => n - e.at < (e.pri > 1 ? 20000 : 11000)); const e = q.shift(); if (!e) return hook(false); cur = e; const u = new U(clean(e.t)); e.u = u; u.lang = v ? v.lang : 'zh-HK'; if (v) u.voice = v; u.rate = e.rate || 1.12; u.pitch = e.pitch || 1; u.onend = u.onerror = () => end(e); wd = setTimeout(() => { try { S.cancel(); } catch (x) { } end(e); }, 3500 + e.t.length * 420); hook(true); try { S.speak(u); } catch (x) { end(e); } }
  return {
    get ok() { return !!(S && U); }, get lang() { if (!lang) choose(); return lang; }, get on() { return on; }, set on(o) { on = o; if (!o) this.stop(); }, hook(f) { hook = f; },
    unlock() { if (un || !S || !U) return; un = true; try { const u = new U(' '); u.volume = 0; S.speak(u); } catch (e) { } choose(); },
    say(t, o = {}) { if (!on || !S || !U || !t) return; const e = { t, pri: 1, at: performance.now(), ...o }; if (e.pri > 1) { let i = q.findIndex(x => x.pri < 2); if (i < 0) i = q.length; q.splice(i, 0, e); } else { q.push(e); while (q.length > 6) q.shift(); } next(); },
    drop(tag) { q = q.filter(e => e.tag !== tag); if (cur && cur.tag === tag) { const c = cur; try { S.cancel(); } catch (e) { } end(c); } }, stop() { q = []; const c = cur; if (S) try { S.cancel(); } catch (e) { } if (c) end(c); }, get busy() { return !!cur; }, get queue() { return q.map(e => e.t); }
  };
})();
