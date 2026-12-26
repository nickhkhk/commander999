/* 模組：共用高清貼圖。同類樓宇／地面用同一套圖，全部疊埋做貼圖陣列（一次上載，唔使逐座樓載相）。
   await Tex.load(renderer, 512|256) → Tex.wall（外牆＋天台，每層＝2 格窗 × 2 層樓）、Tex.gnd（地面）。
   透明度：外牆 1＝牆身（會染色）.5＝唔染色 0＝玻璃（夜晚開燈）。圖喺 tex/*.webp，由 tools/tex 畫出嚟。 */
const Tex = (() => {
  // 外牆每層：[一格窗闊, 一層樓高]（米）
  const W = [[3.2, 2.95], [3.4, 3], [2.9, 2.8], [2.9, 2.8], [3.2, 2.95], [3.6, 3.05], [3.6, 3.05], [4.6, 4.1], [4.6, 4.1], [2.4, 3.9], [5, 4.6], [3, 3.5], [3.2, 3.6], [4, 4.5], [3, 3], [4.6, 3.3], [4.4, 4.2], [4.4, 4.2], [4.4, 4.6], [4.4, 4.6], [3.2, 2.95], [3.6, 3.6], [4.8, 4.8], [3.6, 3.6], [3, 3]];
  const K = { tower: 0, balcony: 1, estate: 2, gallery: 3, tong: 4, village: 5, villageSide: 6, factory: 7, louvre: 8, glass: 9, mall: 10, school: 11, gov: 12, temple: 13, metal: 14, park: 15, shop: 16, lobby: 17, dock: 18, engine: 19, blank: 20, concrete: 21, roof: 22, roofTile: 23, roofMetal: 24 };
  // 地面每層：[名, 一張圖幾多米]
  const G = { asphalt: [0, 4], slab: [1, 6], brick: [2, 3.2], grass: [3, 4], canopy: [4, 24], soil: [5, 6], plain: [6, 4], ballast: [7, 2.4], farm: [8, 8], water: [9, 10] };
  const T = { W, K, G, n: 0, wall: null, gnd: null, ok: false };
  const img = u => new Promise((r, j) => { const i = new Image(); i.decoding = 'async'; i.onload = () => (i.decode ? i.decode().then(() => r(i), () => r(i)) : r(i)); i.onerror = () => j(new Error('貼圖載入唔到 ' + u)); i.src = u; });
  function arr(rd, c, n, count, m, flip) {
    const D = new Uint8Array(n * n * 4 * count), cv = document.createElement('canvas'); cv.width = cv.height = n; const x = cv.getContext('2d', { willReadFrequently: true }); x.imageSmoothingQuality = 'high'; const S = c.width / 5, Sm = m ? m.width / 5 : 0;
    const cut = (im, s, i) => { x.setTransform(1, 0, 0, flip ? -1 : 1, 0, flip ? n : 0); x.drawImage(im, i % 5 * s, (i / 5 | 0) * s, s, s, 0, 0, n, n); return x.getImageData(0, 0, n, n).data; };
    for (let i = 0; i < count; i++) { const o = i * n * n * 4; D.set(cut(c, S, i), o); if (m) { const a = cut(m, Sm, i); for (let p = 0; p < n * n; p++) D[o + p * 4 + 3] = a[p * 4]; } }
    const t = new THREE.DataArrayTexture(D, n, n, count); t.format = THREE.RGBAFormat; t.type = THREE.UnsignedByteType; t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = Math.min(8, rd.capabilities.getMaxAnisotropy()); t.onUpdate = q => { q.image.data = null; q.onUpdate = null; }; /* 上載完放返記憶體 */ t.needsUpdate = true; rd.initTexture(t); return t;
  }
  let busy = null; function load(rd, n = 512) {
    if (T.ok && T.n === n) return Promise.resolve(T); if (busy) return busy.then(() => load(rd, n));
    return busy = Promise.all(['w', 'm', 'g'].map(k => img(`tex/${k}.webp`))).then(([w, m, g]) => { const o = [T.wall, T.gnd]; T.wall = arr(rd, w, n, W.length, m, true); T.gnd = arr(rd, g, n, 10, null, false); T.n = n; T.ok = true; o.forEach(t => t && t.dispose()); return T; }).finally(() => { busy = null; });
  }
  /* 靜態模型上載到顯示卡之後，放返主記憶體嗰份 */
  const drop = function () { this.array = null; }; T.lean = g => { for (const k in g.attributes) if (!g.attributes[k].keep) g.attributes[k].onUpload(drop); if (g.index && !g.index.keep) g.index.onUpload(drop); return g; };
  T.load = load; return T;
})();
