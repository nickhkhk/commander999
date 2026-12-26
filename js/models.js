/* 模組：低面數 Q 版模型。Kit 係通用積木工具，Models 係呢個遊戲嘅車、人、城市。 */
const Kit = (() => {
  const C = new THREE.Color(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), V = new THREE.Vector3(), O = new THREE.Vector3(1, 1, 1);
  function builder() {
    const P = [], N = [], K = [];
    const api = { pre: null, get n() { return P.length; },
      add(g, col, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
        if (g.index) g = g.toNonIndexed(); M.compose(V.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), O); if (api.pre) M.premultiply(api.pre); g.applyMatrix4(M);
        C.set(col); const p = g.attributes.position.array, n = g.attributes.normal.array;
        for (let i = 0; i < p.length; i++) { P.push(p[i]); N.push(n[i]); } for (let i = 0; i < p.length; i += 3) K.push(C.r, C.g, C.b); return api;
      },
      box: (w, h, d, col, x, y, z, rx, ry, rz) => api.add(new THREE.BoxGeometry(w, h, d), col, x, y, z, rx, ry, rz),
      rbox(w, h, d, r, col, x, y, z, rx, ry, rz) {
        const s = new THREE.Shape(), a = w / 2 - r, b = h / 2 - r; s.moveTo(-a, -b); s.lineTo(a, -b); s.lineTo(a, b); s.lineTo(-a, b); s.closePath();
        const g = new THREE.ExtrudeGeometry(s, { depth: Math.max(.01, d - 2 * r), bevelEnabled: true, bevelThickness: r, bevelSize: r, bevelSegments: 2, steps: 1 }); g.translate(0, 0, -(d - 2 * r) / 2); g.deleteAttribute('uv'); return api.add(g, col, x, y, z, rx, ry, rz);
      },
      // 側面輪廓擠出：pts = [[z, y], …]，w = 車闊
      prof(pts, w, col, r = .07, x = 0) { const s = new THREE.Shape(); pts.forEach((p, i) => i ? s.lineTo(p[0], p[1]) : s.moveTo(p[0], p[1])); s.closePath(); const g = new THREE.ExtrudeGeometry(s, { depth: w - 2 * r, bevelEnabled: true, bevelThickness: r, bevelSize: r, bevelOffset: -r, bevelSegments: 2, steps: 1 }); g.translate(0, 0, -(w - 2 * r) / 2); g.rotateY(-Math.PI / 2); g.deleteAttribute('uv'); return api.add(g, col, x); },
      cyl: (a, b, h, n, col, x, y, z, rx, ry, rz) => api.add(new THREE.CylinderGeometry(a, b, h, n), col, x, y, z, rx, ry, rz),
      sph: (r, col, x, y, z, w = 10, h = 7) => api.add(new THREE.SphereGeometry(r, w, h), col, x, y, z),
      ico: (r, col, x, y, z, ry) => api.add(new THREE.IcosahedronGeometry(r, 0), col, x, y, z, 0, ry || 0, 0),
      geo() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); g.computeBoundingSphere(); return g; }
    }; return api;
  }
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .42, metalness: .08 }); mat.envMapIntensity = .75;
  // 文字招牌圖集
  function atlas(size = 1024) {
    const cv = document.createElement('canvas'); cv.width = cv.height = size; const x = cv.getContext('2d'); let cx = 0, cy = 0, rh = 0; const P = [], N = [], U = [], I = [];
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
    const cache = {};
    function cell(t, bg, fg, pw, ph, vert, font) {
      const k = [t, bg, fg, pw, ph, vert].join(); if (cache[k]) return cache[k]; if (cx + pw > size) { cx = 0; cy += rh + 2; rh = 0; } const r = { x: cx, y: cy, w: pw, h: ph }; cx += pw + 2; rh = Math.max(rh, ph);
      x.fillStyle = bg; x.fillRect(r.x, r.y, pw, ph); x.fillStyle = fg; x.textAlign = 'center'; x.textBaseline = 'middle'; const ch = [...t];
      if (vert) { const s = Math.min(pw * .8, ph / ch.length * .92); x.font = `900 ${s}px "Noto Sans HK","PingFang HK","Noto Sans CJK HK",sans-serif`; ch.forEach((c, i) => x.fillText(c, r.x + pw / 2, r.y + ph * (i + .53) / ch.length)); }
      else { let s = ph * .74; x.font = `900 ${s}px "Noto Sans HK","PingFang HK","Noto Sans CJK HK",sans-serif`; const w = x.measureText(t).width; if (w > pw * .92) { s *= pw * .92 / w; x.font = `900 ${s}px "Noto Sans HK","PingFang HK","Noto Sans CJK HK",sans-serif`; } x.fillText(t, r.x + pw / 2, r.y + ph * .54); }
      tex.needsUpdate = true; return cache[k] = [r.x / size, 1 - (r.y + ph) / size, (r.x + pw) / size, 1 - r.y / size];
    }
    function plane(uv, w, h) { const g = new THREE.PlaneGeometry(w, h), u = g.attributes.uv; u.setXY(0, uv[0], uv[3]); u.setXY(1, uv[2], uv[3]); u.setXY(2, uv[0], uv[1]); u.setXY(3, uv[2], uv[1]); return g; }
    return {
      tex, cell, plane,
      put(uv, w, h, px, py, pz, ry = 0, rx = 0) { const g = plane(uv, w, h).toNonIndexed(); M.compose(V.set(px, py, pz), Q.setFromEuler(E.set(rx, ry, 0)), O); if (this.pre) M.premultiply(this.pre); g.applyMatrix4(M); P.push(...g.attributes.position.array); N.push(...g.attributes.normal.array); U.push(...g.attributes.uv.array); },
      flush() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); P.length = N.length = U.length = 0; return g; }
    };
  }
  // 剖視：現場前面擋住鏡頭嘅樓宇會隱去。cut.f = 座標框，cut.a = 1 開
  const cut = { uF: { value: new THREE.Vector4(0, 0, 1, 0) }, uA: { value: 0 } };
  let ck = 0; function cutaway(m, extra) { const id = 'cut' + (extra ? ++ck : 0); m.customProgramCacheKey = () => id; m.onBeforeCompile = s => { s.uniforms.uF = cut.uF; s.uniforms.uA = cut.uA; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW; varying float vU;').replace('#include <project_vertex>', '#include <project_vertex>\nvW = (modelMatrix * vec4(transformed, 1.)).xyz; vU = normal.y;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vW; varying float vU; uniform vec4 uF; uniform float uA;').replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nif (uA > .5 && vW.y > .02) { vec2 q = vW.xz - uF.xy; float a = dot(q, uF.zw), b = dot(q, vec2(-uF.w, uF.z)); if (b > 4.7 && b < 36. && abs(a) < 21.) discard; }'); if (extra) extra(s); }; return m; }
  return { builder, mat, atlas, cut, cutaway };
})();

const Models = (() => {
  const B = Kit.builder, WH = '#22242b';
  const wheel = (b, x, y, z, r, w = .34) => { b.cyl(r, r, w, 16, '#1b1d22', x, y, z, 0, 0, Math.PI / 2); b.cyl(r * .62, r * .62, w + .03, 10, '#c4cad0', x, y, z, 0, 0, Math.PI / 2); b.cyl(r * .22, r * .22, w + .08, 6, '#5d646c', x, y, z, 0, 0, Math.PI / 2); for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283; b.box(w + .05, r * .16, r * .16, '#5d646c', x, y + Math.cos(a) * r * .43, z + Math.sin(a) * r * .43, a, 0, 0); } };
  const glass = '#2b4252', cache = {};
  // 車身外形喺 fleet.js，加入 V。車輪由 veh() 加
  const V = {};
  const PROTAG = ['amb', 'moto', 'mctc', 'pump', 'lru', 'rescue', 'ladder', 'hp', 'car', 'van'];
  // veh 回傳 g 車身、d 圖案、w 輪軸 [z, 半徑, 闊, 單輪]
  const veh = (t, c) => { const k = t + (c || ''); if (cache[k]) return cache[k]; const D = V[t](c), A = Art.C[t]; D.d = Art.car(t); D.w = D.w || (A ? A.a.map(z => [z, A.r, .34]) : []); D.wg = D.w.map(q => { const b = B(); if (q[3]) wheel(b, 0, 0, 0, q[1], q[2]); else for (const s of [1, -1]) wheel(b, s * (A.W / 2 - .11), 0, 0, q[1], q[2]); return b.geo(); }); return cache[k] = D; };
  // 整部車（街車、殘骸、圖示用）
  // 警告燈：救護藍、消防紅、警察紅藍
  const beaconCol = (t, i) => { const s = Data.veh[t].svc; return s === 'A' ? '#3f7bff' : s === 'F' ? '#ff3b30' : i ? '#3f7bff' : '#ff3b30'; };
  const prop = (t, c) => { const D = veh(t, c), g = new THREE.Group(), m = new THREE.Mesh(D.g, Kit.mat); m.castShadow = true; g.add(m); if (D.d) g.add(new THREE.Mesh(D.d, Art.mat)); D.w.forEach((q, i) => { const w = new THREE.Mesh(D.wg[i], Kit.mat); w.position.set(0, q[1], q[0]); w.castShadow = true; g.add(w); }); if (PROTAG.includes(t)) D.l.forEach((p, i) => { const l = new THREE.Mesh(new THREE.BoxGeometry(D.sl ? D.sl * .7 : .5, D.sh || .2, D.sh || .34), new THREE.MeshBasicMaterial({ color: beaconCol(t, i) })); l.position.set(...p); g.add(l); }); if (D.rd) g.add(new THREE.Mesh(D.rd, Kit.mat)); if (D.fold) g.add(new THREE.Mesh(D.fold, Kit.mat)); else if (D.lad) { const l = new THREE.Mesh(small('ladA'), Kit.mat), q = new THREE.Mesh(small('cage'), Kit.mat); l.position.set(0, 2.62, -1.6); q.position.set(0, 2.62, 4); l.scale.z = 5.6 / 6; g.add(l, q); } return g; };

  // 小人：大頭、短身
  const SK = ['#f6cfae', '#eebf97', '#e2ab7f', '#f8d9bd', '#d99f74'], SH = ['#4a90d9', '#e2628a', '#57b08a', '#f0a63a', '#8b6fd0', '#e8e4da'];
  const P = {};
  // 真人比例：全高約 1.75 米（1 單位＝1 米）
  function body(kind, n = 0) {
    const k = kind + n; if (P[k]) return P[k]; const b = B(), sk = SK[n % 5];
    const jac = { A: '#e8661a', F: '#b98f45', P: '#6f9fd2', S: '#2a2a30', C: SH[n % 6] }[kind];
    b.rbox(.4, .56, .24, .07, jac, 0, 1.17, 0); b.rbox(.34, .16, .22, .05, { A: '#1b2540', F: '#a98038', P: '#121b30', S: '#1e1e24', C: '#39435a' }[kind], 0, .88, 0); b.cyl(.055, .06, .1, 8, sk, 0, 1.47, 0); b.add(new THREE.SphereGeometry(.115, 12, 10).scale(.92, 1.12, 1), kind === 'S' ? '#1c1c22' : sk, 0, 1.6, .01);
    if (kind === 'S') b.box(.17, .045, .04, sk, 0, 1.62, .1);
    if (kind === 'A') { b.box(.415, .05, .255, '#eef4c4', 0, 1.06, 0); b.box(.415, .05, .255, '#eef4c4', 0, 1.24, 0); b.add(new THREE.SphereGeometry(.122, 12, 6, 0, 6.3, 0, 1.45).scale(.96, 1, 1.04), '#18233e', 0, 1.625, 0); b.box(.16, .015, .1, '#18233e', 0, 1.64, .14); b.rbox(.3, .36, .16, .04, '#c8281f', 0, 1.18, -.2); b.box(.14, .14, .01, '#ffffff', 0, 1.2, -.285); }
    if (kind === 'F') { b.box(.415, .045, .255, '#e6f27c', 0, .98, 0); b.box(.415, .045, .255, '#e6f27c', 0, 1.24, 0); b.add(new THREE.SphereGeometry(.15, 14, 7, 0, 6.3, 0, 1.55).scale(.95, 1, 1.12), '#f5c400', 0, 1.6, -.005); b.cyl(.165, .17, .02, 16, '#f5c400', 0, 1.605, -.01); b.box(.03, .03, .3, '#c2151f', 0, 1.755, 0); b.cyl(.075, .075, .44, 10, '#d8b21c', 0, 1.17, -.2); b.box(.26, .4, .05, '#26292e', 0, 1.17, -.14); }
    if (kind === 'P') { b.rbox(.42, .4, .265, .05, '#131d36', 0, 1.2, 0); b.box(.2, .06, .01, '#e8ecf2', 0, 1.27, .137); b.box(.24, .08, .01, '#e8ecf2', 0, 1.25, -.137); b.cyl(.145, .125, .05, 14, '#121b30', 0, 1.72, 0); b.cyl(.124, .124, .05, 14, '#0c1322', 0, 1.68, 0); b.box(.17, .012, .09, '#080c15', 0, 1.66, .13); b.box(.36, .05, .25, '#0e1016', 0, .93, 0); }
    if (kind === 'C') { const h = ['#231d1a', '#33251c', '#85888f', '#19181c', '#4d3220'][n % 5]; b.add(new THREE.SphereGeometry(.125, 12, 7, 0, 6.3, 0, 1.5), h, 0, 1.625, -.012, -.2); }
    return P[k] = b.geo();
  }
  const limb = (kind, n = 0) => { const k = 'l' + kind + n; if (P[k]) return P[k]; const c = { A: '#1b2540', F: '#a98038', P: '#121b30', S: '#1e1e24', C: ['#39435a', '#5e5042', '#2b3f50', '#7b6e5b'][n % 4] }[kind]; const b = B(); b.rbox(.145, .74, .17, .04, c, 0, -.36, 0); if (kind === 'F') b.box(.155, .05, .18, '#e6f27c', 0, -.56, 0); b.rbox(.13, .1, .27, .03, '#1a1a1e', 0, -.79, .04); return P[k] = b.geo(); };
  // 跪低：大髀垂直、小腿向後貼地（胯到膝 .44 米）
  const kneel = (kind, n = 0) => { const k = 'k' + kind + n; if (P[k]) return P[k]; const c = { A: '#1b2540', F: '#a98038', P: '#121b30', S: '#1e1e24', C: ['#39435a', '#5e5042', '#2b3f50', '#7b6e5b'][n % 4] }[kind]; const b = B(); b.rbox(.15, .46, .18, .045, c, 0, -.2, .02); b.rbox(.145, .14, .46, .045, c, 0, -.43, -.16); if (kind === 'F') b.box(.152, .145, .05, '#e6f27c', 0, -.43, -.26); b.rbox(.12, .2, .11, .03, '#1a1a1e', 0, -.4, -.42); return P[k] = b.geo(); };
  const arm = (kind, n = 0) => { const k = 'a' + kind + n; if (P[k]) return P[k]; const c = { A: '#e8661a', F: '#b98f45', P: '#6f9fd2', S: '#2a2a30', C: SH[n % 6] }[kind]; const b = B(); b.rbox(.115, .56, .13, .035, c, 0, -.25, 0); if (kind === 'F' || kind === 'A') b.box(.122, .045, .138, kind === 'F' ? '#e6f27c' : '#eef4c4', 0, -.36, 0); b.sph(.055, kind === 'F' ? '#26292e' : SK[n % 5], 0, -.57, 0, 7, 5); return P[k] = b.geo(); };
  function person(kind, n = 0) {
    const g = new THREE.Group(), m = Kit.mat, bd = new THREE.Mesh(body(kind, n), m), L = [], A = [];
    g.add(bd); for (const s of [.095, -.095]) { const l = new THREE.Mesh(limb(kind, n), m); l.position.set(s, .85, 0); l.castShadow = true; g.add(l); L.push(l); } for (const s of [.255, -.255]) { const a = new THREE.Mesh(arm(kind, n), m); a.position.set(s, 1.4, 0); bd.add(a); A.push(a); }
    bd.castShadow = true; return { g, bd, L, A, lg: limb(kind, n), kg: kneel(kind, n) };
  }
  function small(k) {
    if (P['s' + k]) return P['s' + k]; const b = B();
    if (k === 'cone') { b.box(.5, .06, .5, '#33363e', 0, .03, 0); b.cyl(.05, .2, .75, 10, '#ff5a1f', 0, .42, 0); b.cyl(.11, .15, .18, 10, '#fff', 0, .45, 0); }
    if (k === 'barrier') { for (const s of [1, -1]) b.box(.1, .9, .5, '#33363e', s * .9, .45, 0); for (let i = 0; i < 6; i++) b.box(.36, .3, .08, i % 2 ? '#fff' : '#1b5fc9', -.9 + i * .36, .78, 0); }
    if (k === 'stretcher') { b.rbox(.7, .1, 1.8, .04, '#ffb01f', 0, .62, 0); b.box(.62, .08, 1.5, '#fff', 0, .7, -.05); b.box(.5, .14, .35, '#dfe8ef', 0, .78, .6); for (const x of [.3, -.3]) for (const z of [.7, -.7]) { b.box(.05, .5, .05, '#9aa1a8', x, .35, z); b.sph(.09, WH, x, .09, z, 6, 5); } }
    if (k === 'aed') { b.rbox(.34, .13, .27, .03, '#2f9a4e', 0, .075, 0); b.box(.3, .012, .23, '#e9ece8', 0, .143, 0); b.box(.13, .014, .08, '#14202a', -.06, .149, -.05); b.cyl(.026, .026, .02, 12, '#ff8a1c', .08, .152, .05); b.cyl(.02, .02, .02, 12, '#38e06a', .08, .152, -.02); b.rbox(.34, .03, .27, .012, '#2f9a4e', 0, .26, -.17, 1.25); b.box(.12, .035, .008, '#ffffff', 0, .27, -.146, 1.25); b.box(.035, .12, .008, '#ffffff', 0, .27, -.146, 1.25); }
    if (k === 'pads') { b.rbox(.1, .13, .012, .004, '#f4f6f5', .11, 1.35, .128); b.rbox(.1, .13, .012, .004, '#f4f6f5', -.13, 1.08, .126); b.box(.012, .3, .008, '#d8dbd8', .15, 1.21, .13, 0, 0, .1); }
    if (k === 'bvm') { b.cyl(.075, .035, .07, 12, '#dfeef0', 0, 0, 0); b.cyl(.022, .022, .06, 8, '#f2f4f3', 0, .06, 0); b.add(new THREE.SphereGeometry(.075, 12, 9).scale(1, .85, 1.55), '#5fb7bd', 0, .1, -.1); }
    if (k === 'hydrant') { b.cyl(.2, .24, .7, 10, '#ffd21a', 0, .35, 0); b.sph(.22, '#d8152c', 0, .74, 0); b.cyl(.09, .09, .6, 8, '#d8152c', 0, .5, 0, 0, 0, Math.PI / 2); }
    if (k === 'tree') { b.cyl(.3, .45, 6, 8, '#7a5236', 0, .5, 0, 0, 0, Math.PI / 2 - .06); b.ico(1.5, '#4ea35a', 3.2, 1.3, 0); b.ico(1.2, '#6fbd62', 4.3, 1, .8); b.ico(1.1, '#3f8f50', 3.8, 1.2, -1); b.ico(.6, '#7a5236', -3, .5, 0); }
    if (k === 'mud') { b.ico(2.2, '#9b7048', 0, .1, 0); b.ico(1.8, '#8a6240', 2.2, 0, .4, 1); b.ico(1.7, '#a87d52', -2.3, 0, .2, 2); b.ico(.7, '#8f9094', 1, 1.6, 1.2); b.ico(.5, '#7d7f84', -1.6, 1.2, 1.3); b.ico(.8, '#5aa45c', -.6, 1.8, -.6); }
    if (k === 'steel') { for (let i = 0; i < 7; i++) b.box(6 + i % 3, .35, .35, i % 2 ? '#ffb81f' : '#e89a12', (i % 3) - 1, .4 + i * .22, (i - 3) * .5, 0, (i - 3) * .28, (i % 2 ? .12 : -.1)); b.box(2, 1, 1.4, '#ffb81f', 3, .8, .4, 0, .4, .3); b.ico(1, '#a9abb0', -2.6, .3, .8); b.ico(.8, '#8f9196', 1, .3, 1.2); }
    if (k === 'scar') { b.prof([[-5.8, .1], [-9.3, 4.9], [-13.4, 9.1], [-14, 8.6], [-10, 4], [-7, .1]], 7.5, '#8a6240', .3); b.prof([[-4.6, .1], [-6.6, 1.6], [-9.5, 4.9], [-9, .1]], 9, '#9b7048', .4); for (const q of [[-3, 1.2, -5.6, .8], [2.6, 1, -5.2, .9], [.4, 2.8, -7.4, .7], [-1.6, 5.2, -9.6, .6], [2.2, 6.4, -11, .7]]) b.ico(q[3], '#8f9094', q[0], q[1], q[2]); b.cyl(.2, .26, 4, 6, '#7a5236', 1, 2, -6.2, .4, 0, 1.2); b.ico(1, '#5aa45c', 2.8, 2.7, -6.4); }
    if (k === 'fork') { b.rbox(1.4, .7, 2, .08, '#ffb81f', 0, .75, 0); b.box(1.2, .1, 1.2, '#33363e', 0, 2.1, -.1); for (const q of [.5, -.5]) for (const w of [.4, -.6]) b.box(.08, 1.2, .08, '#33363e', q, 1.55, w); for (const q of [.3, -.3]) { b.box(.12, 2.2, .12, '#4a4f59', q, 1.3, 1.1); b.box(.14, .07, 1.1, '#4a4f59', q, .25, 1.7); } for (const q of [.62, -.62]) for (const w of [.65, -.65]) b.cyl(.32, .32, .22, 10, WH, q, .32, w, 0, 0, Math.PI / 2); b.box(1.3, 1, 1, '#c79a63', 0, .8, 1.9); }
    if (k === 'press') { b.rbox(2.2, .7, 1.4, .06, '#5a7d95', 0, .35, 0); b.rbox(2.2, .6, 1.4, .06, '#5a7d95', 0, 2.2, 0); for (const q of [.95, -.95]) b.box(.22, 1.4, 1.1, '#46657a', q, 1.3, 0); b.box(1.1, .5, .9, '#c9ced2', 0, 1.7, 0); b.box(2.24, .16, 1.44, '#ffd21f', 0, .74, 0); b.cyl(.12, .12, .3, 8, '#e2132c', 1.2, 1.5, .5, 0, 0, Math.PI / 2); }
    if (k === 'leak') { b.cyl(.18, .18, 3, 8, '#d9b21f', 0, .3, 0, 0, 0, Math.PI / 2); b.cyl(.32, .32, .3, 10, '#d8152c', 0, .7, 0); b.box(1.4, .1, 1, '#4a4d55', 0, .05, 0); }
    if (k === 'chev1' || k === 'chev2') for (let i = 0; i < +k[4] + 1; i++) for (const q of [1, -1]) { b.box(.66, .05, .22, '#16181d', q * .27, 0, -i * .27, 0, q * .5, 0); b.box(.6, .07, .13, '#ffc21a', q * .27, .01, -i * .27, 0, q * .5, 0); }
    if (k === 'flood') { b.cyl(6.4, 6.4, .1, 26, '#6fa3b8', 0, .08, 0); b.cyl(4.6, 4.6, .11, 22, '#86b8ca', -.6, .1, .3); for (let i = 0; i < 6; i++) b.box(.7, .1, .4, i % 2 ? '#a9793f' : '#5f8a45', Math.sin(i * 2.2) * 3.6, .18, Math.cos(i * 1.7) * 2.6, 0, i, 0); }
    if (k === 'rope') { for (const q of [[-1.6, .7, 0, '#8d8878'], [1.5, .55, -.6, '#9a9484'], [.3, .9, -1.2, '#7f7a6b']]) b.ico(q[1], q[3], q[0], q[1] * .6, q[2]); for (const s of [1, -1]) b.cyl(.06, .06, 2, 6, '#e8731c', s * .9, 1, .7); b.box(1.9, .07, .07, '#ffcf1f', 0, 1.6, .7); b.box(1.9, .07, .07, '#ffcf1f', 0, 1, .7); }
    if (k === 'scaf') for (let i = 0; i < 16; i++) b.cyl(.07, .07, 4.6, 6, i % 3 ? '#c9a24f' : '#a9843a', Math.sin(i * 2.4) * 1.5, .25 + (i % 5) * .2, Math.cos(i * 1.9) * 1.1, 1.5708, i * .7, 0);
    if (k === 'cat') { b.cyl(.16, .24, 2.4, 8, '#7b5a3c', 0, 1.2, 0); b.ico(1.25, '#4f9a4c', -.3, 3, -.2); b.ico(.9, '#62ad58', .7, 2.7, .2); b.rbox(.32, .3, .56, .08, '#f0962e', 0, 2.2, 1.0); b.sph(.22, '#f0962e', 0, 2.5, 1.32, 10, 8); for (const s of [.1, -.1]) b.box(.09, .13, .05, '#d97f1d', s, 2.72, 1.32); b.box(.07, .4, .07, '#f0962e', 0, 2.45, .74, .5); }
    if (k === 'jamf') { for (let i = 0; i < 6; i++) b.cyl(.05, .05, 1.3, 6, '#6c757d', -1.2 + i * .48, .65, 0); b.box(2.7, .09, .09, '#8b949b', 0, 1.3, 0); b.box(2.7, .09, .09, '#8b949b', 0, .25, 0); }
    if (k === 'heli') { const T = '#3d5a66', D = '#2b434d', W = '#f4f6f5'; b.prof([[-2.2, -.35], [-2.5, .55], [-1.3, 1.05], [.9, 1.05], [1.9, .55], [2.9, -.1], [2.7, -.5], [1.8, -.8], [-1.5, -.8]], 1.9, T, .3); b.prof([[-1.9, .9], [-1.5, 1.5], [.5, 1.5], [1.0, 1.0]], 1.1, D, .16); b.prof([[1.0, .9], [1.02, 1.13], [1.96, .68], [2.72, .16], [2.5, .05], [1.7, .5]], 1.5, '#17242c', .05); b.box(.07, .05, 1.7, W, 0, .72, 1.95, .53); b.cyl(.52, .2, 4.6, 10, T, 0, .55, -4.2, Math.PI / 2 + .04); b.prof([[-6.3, .5], [-7.2, 1.9], [-6.75, 1.9], [-5.7, .7]], .16, D, .04); b.box(2.2, .07, .5, T, 0, .6, -5.7); b.box(.06, 1.7, .14, WH, .2, 1.6, -6.85); b.box(.06, .14, 1.7, '#e8c33a', .2, 1.6, -6.85);
      for (const s of [1, -1]) { for (const z of [.55, -.3, -1.15]) { b.rbox(.05, .62, .7, .02, W, s * .96, .22, z); b.rbox(.06, .46, .54, .02, '#17242c', s * .975, .22, z); } b.rbox(.05, .5, .6, .02, W, s * .9, .16, 1.42); b.rbox(.06, .36, .46, .02, '#17242c', s * .915, .16, 1.42); b.cyl(.2, .2, .14, 10, WH, s * .85, -1.05, -1.0, 0, 0, Math.PI / 2); b.box(.08, .4, .08, W, s * .85, -.85, -1.0); b.box(.03, .06, 3.2, W, s * .97, -.36, -.4); } b.cyl(.16, .16, .12, 10, WH, 0, -1.05, 1.9, 0, 0, Math.PI / 2); b.box(.07, .4, .07, W, 0, -.85, 1.9); b.cyl(.16, .2, .5, 8, WH, 0, 1.7, -.35); }
    if (k === 'rotor') { for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283; b.box(.3, .05, 5, '#2c3238', Math.sin(a) * 2.6, 0, Math.cos(a) * 2.6, 0, a, 0); b.box(.3, .055, .5, '#e8c33a', Math.sin(a) * 4.9, 0, Math.cos(a) * 4.9, 0, a, 0); } b.cyl(.3, .3, .16, 10, '#2c3238', 0, 0, 0); }
    if (k === 'ladA') { for (const s of [.48, -.48]) { b.box(.09, .1, 6, '#dfe4e8', s, -.12, 3); b.box(.07, .07, 6, '#eef1f3', s, .42, 3); for (let i = 0; i < 10; i++) b.box(.05, .05, .78, '#c3cad0', s, .15, .3 + i * .6, i % 2 ? .72 : -.72); } for (let i = 0; i < 14; i++) b.box(.9, .05, .06, '#aab2b9', 0, -.1, .2 + i * .43); for (const s of [.34, -.34]) b.box(.07, .08, 5, '#f4f6f7', s, .05, 3.3); }
    if (k === 'boom') { b.rbox(.6, .6, 6, .08, '#f3f4f2', 0, 0, 3); b.rbox(.42, .42, 3, .06, '#dfe4e8', 0, .3, 4.4); for (const s of [.32, -.32]) { b.box(.05, .05, 5.8, '#c3cad0', s, .56, 3); for (let i = 0; i < 9; i++) b.box(.04, .3, .04, '#c3cad0', s, .42, .4 + i * .65); } }
    if (k === 'bigcage') { b.rbox(2.1, .1, 1.2, .03, '#c3cad0', 0, 0, .2); for (const q of [1.02, -1.02]) b.box(.06, .85, 1.2, '#d5161f', q, .42, .2); for (const q of [.78, -.38]) for (const y of [.35, .85]) b.box(2.1, .06, .06, '#d5161f', 0, y, q); b.cyl(.1, .14, .8, 8, '#ffd400', .7, 1, .8, Math.PI / 2); }
    if (k === 'cage') { b.box(1.9, .08, .9, '#aab2b9', 0, -.1, .3); for (const s of [.92, -.92]) b.box(.06, .8, .9, '#c3161f', s, .3, .3); for (let i = 0; i < 8; i++) b.box(.25, .62, .07, i % 2 ? '#ffd400' : '#d5161f', -.86 + i * .246, .26, .76); b.box(1.95, .07, .07, '#dfe4e8', 0, .72, .76); b.rbox(.7, .4, .06, .02, '#d5161f', 0, .28, .8); b.box(.5, .1, .02, '#ffd400', 0, .28, .84); }
    if (k === 'cloth') b.rbox(.9, .3, 1.9, .12, '#eef0f2', 0, .16, 0);
    if (k === 'bin') { b.cyl(.5, .42, 1.1, 10, '#e8731f', 0, .55, 0); b.cyl(.54, .54, .16, 10, '#33363e', 0, 1.1, 0); }
    if (k === 'none') b.box(.01, .01, .01, '#999', 0, 0, 0);
    if (k === 'ring') b.add(new THREE.TorusGeometry(.6, .18, 8, 16), '#ff5a1f', 0, .1, 0, Math.PI / 2);
    return P['s' + k] = b.geo();
  }

  const city = null;
  return { V, veh, prop, person, small, city, SK };
})();
