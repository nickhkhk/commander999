/* 模組：畫面方向同全螢幕。Scr.W／Scr.H 係遊戲自己嘅闊高；揀咗橫向而部機仲係直揸，就將成個 #app 轉 90 度。
   事件座標要用 Scr.pt(clientX, clientY) 換算，元素位置用 Scr.rect(el)。 */
const Scr = (() => {
  const app = document.getElementById('app'), root = document.documentElement, L = []; let land = false; const o = { W: innerWidth, H: innerHeight, rot: false };
  const fsEl = () => document.fullscreenElement || document.webkitFullscreenElement, can = () => !!((document.fullscreenEnabled || document.webkitFullscreenEnabled) && (root.requestFullscreen || root.webkitRequestFullscreen));
  function update() {
    const w = innerWidth, h = innerHeight; o.rot = land && w < h; o.W = o.rot ? h : w; o.H = o.rot ? w : h;
    app.style.cssText = o.rot ? `width:${h}px;height:${w}px;transform:translateX(${w}px) rotate(90deg)` : `width:${w}px;height:${h}px`;
    root.classList.toggle('wide', o.W >= 860); root.classList.toggle('short', o.H <= 480 && o.W > o.H); root.classList.toggle('rot', o.rot); root.style.setProperty('--vh', o.H / 100 + 'px'); L.forEach(f => f());
  }
  const lock = () => { try { const p = screen.orientation && (land ? screen.orientation.lock && screen.orientation.lock('landscape') : screen.orientation.unlock && screen.orientation.unlock()); if (p && p.catch) p.catch(() => { }); } catch (e) { } };
  addEventListener('resize', update); for (const e of ['fullscreenchange', 'webkitfullscreenchange']) document.addEventListener(e, () => { if (fsEl()) lock(); setTimeout(update, 60); });
  return Object.assign(o, {
    on: f => L.push(f), update, can, get full() { return !!fsEl(); }, get land() { return land; },
    setLand(v) { land = !!v; lock(); update(); },
    async toggle() { try { if (fsEl()) await (document.exitFullscreen || document.webkitExitFullscreen).call(document); else await (root.requestFullscreen || root.webkitRequestFullscreen).call(root, { navigationUI: 'hide' }); return true; } catch (e) { return false; } },
    pt: (x, y) => o.rot ? { x: y, y: innerWidth - x } : { x, y },
    rect(el) { const r = el.getBoundingClientRect(); return o.rot ? { left: r.top, right: r.bottom, top: innerWidth - r.right, bottom: innerWidth - r.left, width: r.height, height: r.width } : r; }
  });
})();
