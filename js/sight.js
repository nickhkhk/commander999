/* 模組：視線。近距離觀看用。兩件事：
   1. Sight.look(…)：由每個目標射線去鏡頭，睇有冇樓、橋、車、樹、山坡擋住，喺一圈方向入面揀最睇得清楚嗰個。
   2. Sight.ray(樓, 目標, 鏡頭)：某座樓有冇擋住某條視線（用真實外牆，唔係方盒），World 靠佢決定隱藏邊座。
   只讀 City／World／Props 嘅資料，冇狀態。座標：x 東、z 南、y 高，單位米。目標＝[x, y, z, 重要性]。 */
const Sight = (() => {
  const hyp = Math.hypot, sin = Math.sin, cos = Math.cos;
  // 線段 a→a+d 同一組環嘅交點（參數 0–1，由細到大）；X/Z 係頂點
  function cuts(X, Z, R, ax, az, dx, dz) { const t = []; for (const [s, l] of R) for (let i = 0, j = l - 1; i < l; j = i++) { const p = s + j, q = s + i, x0 = X[p] - ax, z0 = Z[p] - az, ex = X[q] - X[p], ez = Z[q] - Z[p], den = dx * ez - dz * ex; if (den < 1e-9 && den > -1e-9) continue; const u = (x0 * ez - z0 * ex) / den, v = (x0 * dz - z0 * dx) / den; if (v >= 0 && v < 1 && u > 0 && u < 1) t.push(u); } return t.sort((a, b) => a - b); }
  function inside(X, Z, R, x, z) { let c = false; for (const [s, l] of R) for (let i = 0, j = l - 1; i < l; j = i++) { const ax = X[s + i], az = Z[s + i], bx = X[s + j], bz = Z[s + j]; if ((az > z) !== (bz > z) && x < (bx - ax) * (z - az) / (bz - az) + ax) c = !c; } return c; }
  /* 樓 b 有冇擋住 目標 t → 鏡頭 c：冇就 null；有就 [射線入樓嗰點嘅高度, 目標係咪喺樓入面] */
  function ray(b, t, c) {
    const dx = c.x - t[0], dy = c.y - t[1], dz = c.z - t[2]; if (Math.max(t[0], c.x) < b.x0 || Math.min(t[0], c.x) > b.x1 || Math.max(t[2], c.z) < b.z0 || Math.min(t[2], c.z) > b.z1) return null;
    const top = b.y + b.h + .9, ins = t[0] > b.x0 && t[0] < b.x1 && t[2] > b.z0 && t[2] < b.z1 && inside(City.bx, City.bz, b.R, t[0], t[2]), L = cuts(City.bx, City.bz, b.R, t[0], t[2], dx, dz); if (ins) L.unshift(0); if (!L.length) return null; if (L.length & 1) L.push(1);
    const base = b.t === 9 ? b.y + b.h - .9 : b.y - 1.6; for (let i = 0; i + 1 < L.length; i += 2) { const y0 = t[1] + dy * L[i], y1 = t[1] + dy * L[i + 1]; if (y0 < top && y1 > base) return [y0, ins]; } return null;
  }
  // 高架橋、行人天橋：射線喺橋身範圍入面穿過橋面
  function deck(P, o, t, c) { const b = o.b, dx = c.x - t[0], dy = c.y - t[1], dz = c.z - t[2]; if (Math.max(t[0], c.x) < b[0] || Math.min(t[0], c.x) > b[2] || Math.max(t[2], c.z) < b[1] || Math.min(t[2], c.z) > b[3]) return false; const L = cuts(P.X, P.Z, o.R, t[0], t[2], dx, dz); if (inside(P.X, P.Z, o.R, t[0], t[2])) L.unshift(0); if (!L.length) return false; if (L.length & 1) L.push(1); let h = 0, n = 0; const [s, l] = o.R[0]; for (let i = 0; i < l; i += Math.max(1, l >> 3)) { h += P.Y[s + i]; n++; } /* 長橋有斜度：用最近嗰點 */ let bd = 1e9; for (let i = 0; i < l; i++) { const d = (P.X[s + i] - t[0]) ** 2 + (P.Z[s + i] - t[2]) ** 2; if (d < bd) { bd = d; h = P.Y[s + i]; n = 1; } } h /= n; for (let i = 0; i + 1 < L.length; i += 2) if (t[1] + dy * L[i] < h + 1 && t[1] + dy * L[i + 1] > h - 1.4) return true; return false; }
  // 車身（長方盒）
  function box(v, t, c) { const s = sin(v.a), k = cos(v.a), f = (x, z) => [x * k - z * s, x * s + z * k], p = f(t[0] - v.x, t[2] - v.z), d = f(c.x - t[0], c.z - t[2]), dy = c.y - t[1]; if (Math.abs(p[0]) < v.wid / 2 + .2 && Math.abs(p[1]) < v.len / 2 + .2) return false; /* 目標貼住車身（例如送緊上車）就唔計 */ let a = 0, b = 1; for (const [q, e, h] of [[p[0], d[0], v.wid / 2 + .15], [p[1], d[1], v.len / 2 + .15]]) { if (Math.abs(e) < 1e-6) { if (Math.abs(q) > h) return false; continue; } const u = (-h - q) / e, w = (h - q) / e; a = Math.max(a, Math.min(u, w)); b = Math.min(b, Math.max(u, w)); } return a < b && t[1] + dy * a < v.y + v.h && t[1] + dy * b > v.y; }
  /* 揀方向。q＝{ T 目標, x, y, z 焦點, d 距離, p 俯角, now 而家方向, want 想要方向, ww 想要幾多, veh 車, ppl 人, air 火同煙 [x, z, 半徑, 底, 高], keep 出事嗰座樓, hide 收起一座樓嘅代價 }
     回傳 { yaw, p, c 平均遮擋 0–1, n 要隱藏幾多座樓 } */
  function look(q) {
    const r = q.d + 14, B = [...World.inB(q.x - r, q.z - r, q.x + r, q.z + r)], W = World.W.D, K = [...World.inD(W.deck, q.x - r, q.z - r, q.x + r, q.z + r)], F = [...World.inD(W.fb, q.x - r, q.z - r, q.x + r, q.z + r)], tr = []; Props.trees(q.x, q.z, r, o => { const h = o.h / 2; if (h > 1.6) tr.push([o.x, o.z, Math.max(.8, o.r / 4 * .85), City.gy(o.x, o.z), h]); });
    let best = null, now = null; const N = 24, tw = q.T.reduce((a, t) => a + (t[3] || 1), 0) || 1;
    for (const p of [q.p, q.p + .22, q.p + .45]) {
      for (let i = 0; i < N; i++) {
        const yaw = q.now + i / N * 6.28319, c = { x: q.x + sin(yaw) * cos(p) * q.d, y: q.y + sin(p) * q.d, z: q.z + cos(yaw) * cos(p) * q.d }; let s = 0; const hid = new Set();
        for (const t of q.T) {
          let k = 0; for (const b of B) if (b.h > 1.2 && !(t[4] && b.i === q.keep && cos(yaw - (q.want || 0)) > .1) && ray(b, t, c)) { hid.add(b.i); k = Math.max(k, b.i === q.keep ? 1.5 : q.hide || 1); } if (k < 1) { for (const o of K) if (deck(W.deck, o, t, c)) { k = Math.max(k, .55); break; } for (const o of F) if (deck(W.fb, o, t, c)) { k = Math.max(k, .5); break; } }
          for (const v of q.veh || []) if (box(v, t, c)) { k = Math.max(k, .95); break; } if (k < .3) for (const o of tr) { const dx = c.x - t[0], dz = c.z - t[2], u = ((o[0] - t[0]) * dx + (o[1] - t[2]) * dz) / (dx * dx + dz * dz || 1); if (u < 0 || u > 1 || hyp(t[0] + dx * u - o[0], t[2] + dz * u - o[1]) > o[2]) continue; const y = t[1] + (c.y - t[1]) * u; if (y > o[3] + o[4] * .3 && y < o[3] + o[4]) { k = .3; break; } }
          if (q.air && k < .85) for (const o of q.air) { const dx = c.x - t[0], dz = c.z - t[2], l2 = dx * dx + dz * dz || 1, ox = o[0] - t[0], oz = o[1] - t[2]; if (ox * ox + oz * oz < 2.6) continue; /* 睇緊嗰個火頭 */ const u = (ox * dx + oz * dz) / l2, w = Math.sqrt(Math.max(0, o[2] * o[2] - (ox * dz - oz * dx) ** 2 / l2) / l2); if (!w || u + w < 0 || u - w > 1) continue; const ya = t[1] + (c.y - t[1]) * Math.max(0, u - w), yb = t[1] + (c.y - t[1]) * Math.min(1, u + w); if (yb > o[3] && ya < o[3] + o[4]) { k = .85; break; } } /* 火焰、濃煙 */
          if (q.ppl && k < .75) { const lx = c.x - t[0], lz = c.z - t[2], l = hyp(lx, lz), ux = lx / l, uz = lz / l, sl = (c.y - t[1]) / l; for (const o of q.ppl) { const ox = o.x - t[0], oz = o.z - t[2], f = ox * ux + oz * uz; if (f < .25 || f > l * .7 || Math.abs(ox * uz - oz * ux) > .33) continue; if (t[1] + sl * (f - .2) < o.y + o.h) { k = .75; break; } } } /* 隊員、途人企喺中間 */
          for (let u = .2; u <= 1; u += .2) if (City.gy(t[0] + (c.x - t[0]) * u, t[2] + (c.z - t[2]) * u) > t[1] + (c.y - t[1]) * u - .3) { k = Math.max(k, 1.3); break; } s += k * (t[3] || 1);
        }
        s /= tw; const f = s + hid.size * .06 + (q.want == null ? 0 : (q.ww || .3) * (1 - cos(yaw - q.want)) / 2) + .1 * (1 - cos(yaw - q.now)) / 2 + (p - q.p) * .5; if (!i && (now == null || Math.abs(p - (q.pn == null ? q.p : q.pn)) < .12)) now = s; if (!best || f < best.f) best = { f, yaw, p, c: s, n: hid.size };
      }
      if (best.c < .22) break; // 而家個俯角已經睇得清楚，唔使再俯
    }
    if (best) best.now = now; /* 而家呢個方向有幾遮 */ return best;
  }
  return { look, ray, deck, box, cuts, inside };
})();
if (typeof module !== 'undefined') module.exports = Sight;
