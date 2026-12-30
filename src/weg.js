// Wegsuche für den Wegweiser: findet den Fussweg über Strassen, Treppen, Stege und Lifte. Sucht in kleinen Häppchen, damit das Spiel flüssig bleibt.
import { height, isPath } from './terrain.js';
import { wayDist } from './layout.js';
const C = .8, D8 = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
export function createWeg({ begehbar, WG, lifts, nass }) {
  const key = (i, j, y) => (i + 1024) * 2097152 + (j + 1024) * 1024 + Math.round((y + 20) / 1.4);
  // Geländer: weder darüber laufen noch hineinragen
  function zaun(x0, z0, x1, z1, y) { const l = WG.get(Math.floor(x1 / 4) * 4096 + Math.floor(z1 / 4)); if (!l) return 0; let knapp = 0; for (const [ax, ay, az, bx, by, bz] of l) { const dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz; if (L2 < .0025) continue; const t = ((x1 - ax) * dx + (z1 - az) * dz) / L2, c = t < 0 ? 0 : t > 1 ? 1 : t, wy = ay + (by - ay) * c; if (y > wy + .85 || y < wy - 1.3) continue; const d = Math.hypot(x1 - ax - dx * c, z1 - az - dz * c); if (d < .26) return 9; if (d < .7) knapp = 1; const s0 = (x0 - ax) * -dz + (z0 - az) * dx, s1 = (x1 - ax) * -dz + (z1 - az) * dx; if (s0 * s1 < 0) { const u = s0 / (s0 - s1), px = x0 + (x1 - x0) * u, pz = z0 + (z1 - z0) * u, v = ((px - ax) * dx + (pz - az) * dz) / L2; if (v > -.02 && v < 1.02) return 9; } } return knapp; }
  const schacht = (x, z) => lifts.some(l => Math.abs(l.x - x) < 2.4 && Math.abs(l.z - z) < 2.4 && Math.hypot(l.x - x, l.z - z) < 2.3);
  // Ein Schritt in zwei halben, damit steile Treppen erlaubt sind. Ergebnis: neue Höhe oder null
  function schritt(x0, z0, y0, x1, z1) { let y = y0; for (const t of [.5, 1]) { const x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t, h = begehbar(x, z, y, .43); if (h === null || nass(x, z, h)) return null; y = h; } return y; }
  const tore = lifts.map(l => { const n = [Math.sin(l.ry), Math.cos(l.ry)], pt = y => { const L = []; for (const s of [1, -1]) for (const d of [2.7, 3.3]) { const x = l.x + n[0] * s * d, z = l.z + n[1] * s * d, h = begehbar(x, z, y); if (h !== null) { L.push([x, z, h]); break; } } return L; }; return { l, pt }; });
  function* suche(A, Z, r = 3, max = 260000) {
    // Start und Ziel auf begehbaren Boden setzen
    const fest = (p, R) => { for (let q = 0; q <= R; q += .8) for (let a = 0; a < (q ? 12 : 1); a++) { const x = p.x + Math.sin(a * .5236) * q, z = p.z + Math.cos(a * .5236) * q; for (const dy of [0, -.8, .8, 1.8, -1.8]) { const h = begehbar(x, z, p.y + dy); if (h !== null && !nass(x, z, h) && !schacht(x, z)) return { x, y: h, z }; } } return null; };
    const a = fest(A, 5), z = fest(Z, 8); if (!a || !z) return null;
    const G = new Map(), H = [], hf = [], push = (n, f) => { let i = H.length; H.push(n); hf.push(f); while (i) { const p = (i - 1) >> 1; if (hf[p] <= f) break; H[i] = H[p]; hf[i] = hf[p]; i = p; } H[i] = n; hf[i] = f; }, pop = () => { const n = H[0], e = H.pop(), f = hf.pop(), L = H.length; if (L) { let i = 0; for (;;) { let c = i * 2 + 1; if (c >= L) break; if (c + 1 < L && hf[c + 1] < hf[c]) c++; if (hf[c] >= f) break; H[i] = H[c]; hf[i] = hf[c]; i = c; } H[i] = e; hf[i] = f; } return n; };
    const est = (x, zz, y) => Math.hypot(x - z.x, zz - z.z) * 1.05 + Math.abs(y - z.y) * 1.3; const i0 = Math.round(a.x / C), j0 = Math.round(a.z / C); let best = null, bh = 1e9, n = 0;
    const st = { x: a.x, y: a.y, z: a.z, i: i0, j: j0, g: 0, p: null }; G.set(key(i0, j0, a.y), st); push(st, est(a.x, a.z, a.y));
    while (H.length && n < max) { const q = pop(); if (q.zu) continue; q.zu = 1; if (++n % 24 === 0) yield n; const h = Math.hypot(q.x - z.x, q.z - z.z) + Math.abs(q.y - z.y) * 2; if (h < bh) { bh = h; best = q; } if (Math.hypot(q.x - z.x, q.z - z.z) < Math.min(r, 1.4) && Math.abs(q.y - z.y) < 1.3) { best = q; bh = 0; break; }
      const neu = (x, zz, y, i, j, k, lift) => { const K = key(i, j, y), o = G.get(K), g = q.g + k; if (o && (o.zu || o.g <= g)) return; const m = { x, y, z: zz, i, j, g, p: q, lift }; G.set(K, m); push(m, g + est(x, zz, y)); };
      for (const [di, dj] of D8) { const i = q.i + di, j = q.j + dj, x = i * C, zz = j * C, v = G.get(key(i, j, q.y)); if (v?.zu || schacht(x, zz)) continue; const y = schritt(q.x, q.z, q.y, x, zz); if (y === null) continue; const w = zaun(q.x, q.z, x, zz, y); if (w > 1) continue; const l = Math.hypot(x - q.x, zz - q.z), weg = y > height(x, zz) + .08 || isPath(x, zz); neu(x, zz, y, i, j, l * (weg ? 1 : 1.55) + w * .5 * l + Math.abs(y - q.y) * .5); }
      for (const t of tore) { const l = t.l; if (Math.abs(l.x - q.x) > 4 || Math.abs(l.z - q.z) > 4) continue; for (const [u, o] of [[l.y0, l.y1], [l.y1, l.y0]]) if (Math.abs(q.y - u) < 1.1 && (t[u] ||= t.pt(u)).some(p => Math.hypot(p[0] - q.x, p[1] - q.z) < 1)) for (const p of t[o] ||= t.pt(o)) neu(p[0], p[1], p[2], Math.round(p[0] / C), Math.round(p[1] / C), 32, { x: l.x, z: l.z, y0: u, y1: o, d: l.d }); }
    }
    if (!best) return null; const P = []; for (let q = best; q; q = q.p) P.push(q); P.reverse(); return { P: glatt(P), ganz: bh < 4, n, laenge: best.g, rest: bh };
  }
  // Zacken des Rasters glätten, Lifte bleiben stehen
  function glatt(P) { const Q = P.map(p => ({ x: p.x, y: p.y, z: p.z, lift: p.lift })); for (let r = 0; r < 3; r++) for (let i = 1; i < Q.length - 1; i++) { if (Q[i].lift || Q[i + 1].lift) continue; const a = Q[i - 1], c = Q[i + 1], x = (a.x + Q[i].x * 2 + c.x) / 4, z = (a.z + Q[i].z * 2 + c.z) / 4, y = linie(a, { x, z, y: Q[i].y }); if (y !== null && linie({ x, y, z }, c) !== null) Object.assign(Q[i], { x, y, z }); } return Q; }
  // Kommt man auf gerader Linie von a nach b? Ergebnis: Höhe am Ende
  function linie(a, b) { const L = Math.hypot(b.x - a.x, b.z - a.z), n = Math.max(1, Math.ceil(L / .8)); let { x, y, z } = a; for (let i = 1; i <= n; i++) { const X = a.x + (b.x - a.x) * i / n, Z = a.z + (b.z - a.z) * i / n, h = schritt(x, z, y, X, Z); if (h === null || zaun(x, z, X, Z, h) > 1) return null; x = X; z = Z; y = h; } return Math.abs(y - b.y) < .7 ? y : null; }
  const stufen = p => { if (p.y > height(p.x, p.z) + .15) return true; let ja = false; wayDist(p.x, p.z, (d, wy, w) => { if (d < w.w / 2 + .3 && Math.abs(wy - p.y) < 1) ja = true; }); return ja; };
  return { suche, stufen, linie };
}
