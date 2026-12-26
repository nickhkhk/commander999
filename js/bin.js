/* 模組：地圖資料解碼。資料檔叫 MD(區, 組, base64)；Bin.open → { v(名) 整數陣列, u(名) 位元組, j(名) JSON }。zlib + varint 差分。 */
const MapData = {}; function MD(r, k, s) { (MapData[r] = MapData[r] || {})[k] = s; }
const Bin = (() => {
  // 後備解壓（舊瀏覽器冇 DecompressionStream）
  function inflate(src) {
    let p = 2, bb = 0, bn = 0, out = new Uint8Array(src.length * 4), n = 0; const need = k => { if (n + k > out.length) { const o = new Uint8Array(Math.max(out.length * 2, n + k)); o.set(out); out = o; } }, bits = k => { while (bn < k) { bb |= src[p++] << bn; bn += 8; } const v = bb & ((1 << k) - 1); bb >>>= k; bn -= k; return v; };
    const tree = L => { const c = new Uint16Array(16), o = new Uint16Array(16), s = new Uint16Array(L.length); L.forEach(l => c[l]++); c[0] = 0; for (let i = 1; i < 16; i++) o[i] = o[i - 1] + c[i - 1]; L.forEach((l, i) => { if (l) s[o[l]++] = i; }); return { c, s }; }, sym = t => { let code = 0, first = 0, idx = 0; for (let l = 1; l < 16; l++) { code |= bits(1); const c = t.c[l]; if (code - c < first) return t.s[idx + (code - first)]; idx += c; first = (first + c) << 1; code <<= 1; } throw 0; };
    const LB = [3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31, 35, 43, 51, 59, 67, 83, 99, 115, 131, 163, 195, 227, 258], LX = [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 0], DB = [1, 2, 3, 4, 5, 7, 9, 13, 17, 25, 33, 49, 65, 97, 129, 193, 257, 385, 513, 769, 1025, 1537, 2049, 3073, 4097, 6145, 8193, 12289, 16385, 24577], DX = [0, 0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11, 12, 12, 13, 13], OR = [16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15];
    for (let last = 0; !last;) { last = bits(1); const t = bits(2); if (t === 0) { bb = bn = 0; const l = src[p] | src[p + 1] << 8; p += 4; need(l); out.set(src.subarray(p, p + l), n); n += l; p += l; continue; } let lt, dt; if (t === 1) { const L = []; for (let i = 0; i < 288; i++) L.push(i < 144 ? 8 : i < 256 ? 9 : i < 280 ? 7 : 8); lt = tree(L); dt = tree(new Array(30).fill(5)); } else { const hl = bits(5) + 257, hd = bits(5) + 1, hc = bits(4) + 4, C = new Array(19).fill(0); for (let i = 0; i < hc; i++) C[OR[i]] = bits(3); const ct = tree(C), L = []; while (L.length < hl + hd) { const s = sym(ct); if (s < 16) L.push(s); else { const v = s === 16 ? L[L.length - 1] : 0; let r = s === 16 ? 3 + bits(2) : s === 17 ? 3 + bits(3) : 11 + bits(7); while (r--) L.push(v); } } lt = tree(L.slice(0, hl)); dt = tree(L.slice(hl)); }
      for (; ;) { const s = sym(lt); if (s < 256) { need(1); out[n++] = s; } else if (s === 256) break; else { const l = LB[s - 257] + bits(LX[s - 257]), q = sym(dt), d = DB[q] + bits(DX[q]); need(l); for (let i = 0; i < l; i++, n++) out[n] = out[n - d]; } } }
    return out.subarray(0, n);
  }
  function parse(raw) {
    const hl = raw[0] | raw[1] << 8 | raw[2] << 16 | raw[3] << 24, td = new TextDecoder(), H = JSON.parse(td.decode(raw.subarray(4, 4 + hl))), M = {}; let p = 4 + hl; H.forEach(h => { M[h[0]] = { t: h[1], n: h[2], o: p, l: h[3] }; p += h[3]; });
    const v = k => { const m = M[k], o = new Int32Array(m.n); let p = m.o, a = 0; for (let i = 0; i < m.n; i++) { let r = 0, s = 0, b; do { b = raw[p++]; r |= (b & 127) << s; s += 7; } while (b & 128); const q = (r >>> 1) ^ -(r & 1); if (m.t === 'd') o[i] = a += q; else o[i] = q; } return o; };
    return { M, v, u: k => raw.subarray(M[k].o, M[k].o + M[k].l), j: k => JSON.parse(td.decode(raw.subarray(M[k].o, M[k].o + M[k].l))) };
  }
  const bytes = s => { const b = atob(s), n = b.length, o = new Uint8Array(n); for (let i = 0; i < n; i++) o[i] = b.charCodeAt(i); return o; };
  async function open(s) { const b = bytes(s); let raw = null; if (typeof DecompressionStream !== 'undefined') try { raw = new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer()); } catch (e) { raw = null; } return parse(raw || inflate(b)); }
  const openSync = s => parse(typeof require !== 'undefined' ? new Uint8Array(require('zlib').inflateSync(Buffer.from(s, 'base64'))) : inflate(bytes(s)));
  return { open, openSync, inflate, parse, bytes };
})();
if (typeof module !== 'undefined') module.exports = { Bin, MapData, MD };
