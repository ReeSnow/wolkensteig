// Stadtplan von Sindaril. Winkel th: 0 = Süden (Pass, Tor, Hafen), im Gegenuhrzeigersinn. Punkt = (sin th * rho, y, cos th * rho).
export const TAU = Math.PI * 2, VAL = 20, LAKE = 6;                  // Talboden, Seespiegel
export const TOP = 168, RP = 35;                                     // Palastplateau
export const face = y => 130 - (y - 22) * .625;                     // Radius der Felswand auf Höhe y
export const pol = (th, rho) => [Math.sin(th) * rho, Math.cos(th) * rho];
export const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
const lerp = (a, b, t) => a + (b - a) * t, cl = (v, a, b) => Math.min(b, Math.max(a, v));
const sm = (a, b, v) => { const t = cl((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const hs = n => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };
export const LEDGES = {};
const led = (id, th, y, r, o = {}) => { const rho = o.rho ?? face(y) + (o.off ?? 0), [x, z] = pol(th, rho); return LEDGES[id] = { id, th: wrap(th), y, r, rho, x, z, ...o }; };
// Etagen: [Höhe, Anzahl Plätze, Radius, Versatz]
export const TIERS = [[36, 7, 10, 0], [54, 7, 9.5, .5], [72, 6, 9.5, 0], [90, 6, 9, .5], [108, 5, 9, 0], [126, 5, 8.5, .5], [146, 4, 8.5, 0]];
const BIG = { '0_0': 15, '2_2': 14, '4_3': 13 };                     // grosse Plateaus: Dorfplatz und Luftschiffhafen
TIERS.forEach(([y, n, r, off], t) => { for (let i = 0; i < n; i++) { const k = t + '_' + i, big = BIG[k]; led('T' + k, (i + off) / n * TAU, y + (big ? 0 : (hs(t * 17 + i * 5) - .5) * 4), big || r, { tier: t, i, big: !!big, flat: !!big, off: big ? 4 : 1 }); } });
led('PAL', 0, TOP, RP, { rho: 0, flat: true });
// Felsnadeln vor dem Berg
[[.62, 62, 152, 7], [1.75, 88, 146, 6.5], [2.95, 66, 154, 7.5], [4.05, 98, 142, 6], [5.35, 74, 150, 7]].forEach(([th, y, rho, r], i) => led('N' + i, th, y, r, { rho, pillar: true }));
// Fusspunkte der grossen Treppen im Tal
[[.42, 0], [2.3, 1], [4.25, 2]].forEach(([th, i]) => led('F' + i, th, VAL + .4, 8, { rho: 141, foot: true }));
// Schluchten mit Wasserfällen
export const CLEFTS = [{ th: 1.22, w: 5, steps: [[45, 118], [65, 84], [86, 50], [107, 19.5]] }, { th: 3.72, w: 4.4, steps: [[45, 126], [60, 92], [81, 58], [102, 19.5]] }];
export const cleftOff = (c, x, z) => { const rho = Math.hypot(x, z), d = wrap(Math.atan2(x, z) - c.th - .03 * Math.sin(rho * .07)); return Math.abs(d) > .6 ? 99 : d * rho; };
export function cleftY(c, rho) { let y = 150; for (const [s, b] of c.steps) y += (b - y) * sm(s - 1.4, s + 1.4, rho); return y; }
// Gebirgspass vom Hafen in den Talkessel
export const passX = z => 16 * Math.sin((z - 250) * .024) * sm(250, 285, z) * (1 - sm(425, 455, z));
export const passY = z => lerp(VAL, 10.5, sm(262, 462, z));
export const GATE = { z: 468, y: 10.5 }, HARB = { z0: 474, z1: 532, w: 78, y: 10.5 };
// Strassen im Tal: Ringe und Speichen
export const RINGS = [166, 208], SPOKES = [0, .78, 1.57, 2.36, 3.14, 3.93, 4.71, 5.5];
export function street(x, z) {                                       // Abstand zur nächsten Strasse
  const rho = Math.hypot(x, z), th = Math.atan2(x, z); let d = 99;
  if (rho > 136 && rho < 262) { for (const r of RINGS) d = Math.min(d, Math.abs(rho - r) - 3.2); if (rho < 232 || Math.abs(th) < .3) for (const s of SPOKES) { const a = wrap(th - s); if (Math.abs(a) < 1) d = Math.min(d, Math.abs(a) * rho - (s ? 2.4 : 4)); } }
  if (z > 225 && z < 476) d = Math.min(d, Math.abs(x - passX(z)) - 3.6); if (z > 466 && z < HARB.z1 && Math.abs(x) < HARB.w) d = Math.min(d, Math.abs(z - 498) - 4, Math.abs(z - 526) - 5, Math.abs(x) - 4); return d;
}
export const WAYS = [];
function stairs(a, b, kind, w = 2.4) {
  const A = LEDGES[a], B = LEDGES[b], dt = wrap(B.th - A.th), s = Math.sign(dt) || 1, rise = B.y - A.y, Rm = (Math.min(A.rho, face(A.y) + 6) + face(B.y)) / 2, te = B.th - s * B.r * .8 / face(B.y), need = Math.abs(rise) / .74; let ts = A.th + s * A.r * .3 / A.rho; const run = q => wrap(te - q) * s * Rm; if (run(ts) < need) ts = A.th - s * A.r * .62 / A.rho; if (run(ts) < need) return false;
  const n = Math.max(6, Math.round(run(ts) / 1.15)), P = [], D = wrap(te - ts);
  for (let i = 0; i <= n; i++) { const t = i / n, th = ts + D * t, y = lerp(A.y, B.y, t), k = 1 - sm(A.r * .7, A.r + 3, Math.abs(wrap(th - A.th)) * A.rho), kb = sm(.86, 1, t); let rho = face(y) + 1 + .8 * Math.sin(th * 40) * Math.sin(Math.PI * t); rho = lerp(rho, A.rho - A.r * .42, k); let q = rho;
    for (const l of Object.values(LEDGES)) if (l !== A && !l.pillar && !l.foot && l.rho > 0 && l.y > y - .5) { const R = l.r + w / 2 + 1.7, d = Math.abs(wrap(th - l.th)) * l.rho; if (d < R) { const o = l.rho + Math.sqrt(R * R - d * d); q = Math.max(q, l === B ? lerp(o, l.rho + l.r * .35, kb) : o); } } P.push([th, y, q]); }
  finish(P, A, B, w, kind, [-.1, .7]); return true;
}
function finish(P, A, B, w, kind, extra) {
  for (let r = 0; r < 3; r++) for (let i = 1; i < P.length - 1; i++) P[i][2] = P[i][2] * .5 + (P[i - 1][2] + P[i + 1][2]) * .25;
  const X = P.map(([th, y, r]) => { const [x, z] = pol(th, r); return [x, y, z]; }); let S = 0; const q = [0]; for (let i = 1; i < X.length; i++) { S += Math.hypot(X[i][0] - X[i - 1][0], X[i][2] - X[i - 1][2]); q.push(S); } X.forEach((p, i) => p[1] = lerp(A.y, B.y, q[i] / S));
  const cap = (l, p) => { const dx = l.x - p[0], dz = l.z - p[2], L = Math.hypot(dx, dz) || 1, k = Math.min(3, L * .5); return [p[0] + dx / L * k, l.y, p[2] + dz / L * k]; }; WAYS.push({ a: A.id, b: B.id, pts: [cap(A, X[0]), ...X, cap(B, X[X.length - 1])], w, kind });
}
function ring(a, b, kind, w = 2.6) {                                 // Pfad auf gleicher Etage um die Felswand
  const A = LEDGES[a], B = LEDGES[b], ta = A.th + A.r * .82 / A.rho, D = wrap(B.th - A.th) < 0 ? wrap(B.th - A.th) + TAU : wrap(B.th - A.th), te = A.th + D - B.r * .82 / B.rho, n = Math.max(6, Math.round((te - ta) * A.rho / 1.5)), P = [];
  for (let i = 0; i <= n; i++) { const t = i / n, th = lerp(ta, te, t), y = lerp(A.y, B.y, t); let rho = face(y) + 2.4 + 1.2 * Math.sin(th * 23) * Math.sin(Math.PI * t); rho = lerp(rho, A.rho + A.r * .3, 1 - sm(0, .14, t)); rho = lerp(rho, B.rho + B.r * .3, sm(.86, 1, t)); P.push([th, y, rho]); } finish(P, A, B, w, kind);
}
export function bridge(a, b, kind = 'rope', w = 2.2, sag = 1.6) {
  const A = LEDGES[a], B = LEDGES[b], D = Math.hypot(B.x - A.x, B.z - A.z), ux = (B.x - A.x) / D, uz = (B.z - A.z) / D, p = [A.x + ux * (A.r - 1), A.z + uz * (A.r - 1)], q = [B.x - ux * (B.r - 1), B.z - uz * (B.r - 1)], n = Math.max(6, Math.round(D / 2)), pts = [[p[0] - ux * 1.5, A.y, p[1] - uz * 1.5]];
  for (let i = 0; i <= n; i++) { const t = i / n; pts.push([lerp(p[0], q[0], t), lerp(A.y, B.y, t) - Math.sin(Math.PI * t) * sag, lerp(p[1], q[1], t)]); } pts.push([q[0] + ux * 1.5, B.y, q[1] + uz * 1.5]); WAYS.push({ a, b, pts, w, kind, bridge: true });
}
TIERS.forEach(([, n], t) => { for (let i = 0; i < n; i++) ring(`T${t}_${i}`, `T${t}_${(i + 1) % n}`, t < 2 ? 'stone' : 'wood'); });
export const LINKS = []; for (let t = 1; t < TIERS.length; t++) { const used = {}; const c = []; for (let i = 0; i < TIERS[t][1]; i++) for (let j = 0; j < TIERS[t - 1][1]; j++) { const A = LEDGES[`T${t - 1}_${j}`], B = LEDGES[`T${t}_${i}`]; c.push([Math.abs(wrap(B.th - A.th)) * A.rho, A.id, B.id]); } c.sort((a, b) => a[0] - b[0]); for (const [d, a, b] of c) { if (used[b] || (used['f' + a] || 0) > 0 || d > 75) continue; if (stairs(a, b, t < 3 ? 'stone' : 'wood')) { used[b] = 1; used['f' + a] = 1; LINKS.push([a, b]); } } }
['F0', 'F1', 'F2'].forEach(f => { const c = Object.values(LEDGES).filter(l => l.tier === 0).sort((p, q) => Math.abs(wrap(p.th - LEDGES[f].th)) - Math.abs(wrap(q.th - LEDGES[f].th))); for (const l of c.slice(0, 4)) if (stairs(f, l.id, 'stone', 3.4)) break; });
{ const P0 = LEDGES.PAL, c = Object.values(LEDGES).filter(l => l.tier === 6);      // zwei Palasttreppen
  for (const A of [c[0], c[2]]) { const P = [], n = 34, ts = A.th + .1, D = 1.02; for (let i = 0; i <= n; i++) { const t = i / n, y = lerp(A.y, TOP, t); P.push([ts + D * t, y, lerp(lerp(face(y) + 1.4, A.rho - 2, 1 - sm(0, .15, t)), RP - 1.2, sm(.9, 1, t))]); } finish(P, A, { ...P0, x: pol(ts + D, 20)[0], z: pol(ts + D, 20)[1] }, 3, 'stone'); } }
for (const N of Object.values(LEDGES).filter(l => l.pillar)) { const c = Object.values(LEDGES).filter(l => l.tier >= 0 && Math.abs(l.y - N.y) < 13).map(l => [Math.hypot(l.x - N.x, l.z - N.z), l]).sort((a, b) => a[0] - b[0]); let k = 0; for (const [d, l] of c) if (k < 2 && d < 85) { bridge(l.id, N.id, 'rope', 2.2, Math.min(3, d * .035)); k++; } }
// Rasterindex der Wege
const CS = 7, grid = new Map(); export function addWay(w) { WAYS.push(w); index(w); }
function index(w) { for (let i = 0; i < w.pts.length - 1; i++) { const p = w.pts[i], q = w.pts[i + 1]; for (let a = Math.floor((Math.min(p[0], q[0]) - 6) / CS); a <= Math.floor((Math.max(p[0], q[0]) + 6) / CS); a++) for (let b = Math.floor((Math.min(p[2], q[2]) - 6) / CS); b <= Math.floor((Math.max(p[2], q[2]) + 6) / CS); b++) { const k = a * 4096 + b; if (!grid.has(k)) grid.set(k, []); grid.get(k).push([w, p, q]); } } }
WAYS.forEach(index);
export const wayDist = (x, z, cb) => { const l = grid.get(Math.floor(x / CS) * 4096 + Math.floor(z / CS)); if (l) for (const [w, p, q] of l) { const dx = q[0] - p[0], dz = q[2] - p[2], t = Math.min(1, Math.max(0, ((x - p[0]) * dx + (z - p[2]) * dz) / (dx * dx + dz * dz || 1))), ax = x - p[0] - dx * t, az = z - p[2] - dz * t, d = ax * ax + az * az; if (d < 36) cb(Math.sqrt(d), p[1] + (q[1] - p[1]) * t, w); } };
// Räumlicher Index für Häuser, Kollision und Plattformen
export class Hash { constructor(c = 16) { this.c = c; this.m = new Map(); } add(o, r) { const c = this.c; for (let a = Math.floor((o.x - r) / c); a <= Math.floor((o.x + r) / c); a++) for (let b = Math.floor((o.z - r) / c); b <= Math.floor((o.z + r) / c); b++) { const k = a * 4096 + b; let l = this.m.get(k); if (!l) this.m.set(k, l = []); l.push(o); } } at(x, z) { return this.m.get(Math.floor(x / this.c) * 4096 + Math.floor(z / this.c)) || Hash.none; } }
Hash.none = [];
// Windkanal: eine Luftströmung, die sich um den Berg nach oben schraubt
const WR = Array.from({ length: 121 }, (_, i) => { const t = i / 120, y = lerp(34, 186, t), th = .5 + t * TAU * 1.35; let r = Math.max(62, face(y) + 44); for (const N of Object.values(LEDGES)) if (N.pillar && y < N.y + 16 && Math.abs(wrap(th - N.th)) * N.rho < 62) r = Math.max(r, N.rho + N.r + 24); return r; });   // der Kanal weicht den Felsnadeln nach aussen aus
export const WIND = WR.map((_, i) => { const t = i / 120; let r = 0, n = 0; for (let k = -9; k <= 9; k++) if (WR[i + k]) { r += WR[i + k]; n++; } const [x, z] = pol(.5 + t * TAU * 1.35, r / n); return [x, lerp(34, 186, t), z]; });
