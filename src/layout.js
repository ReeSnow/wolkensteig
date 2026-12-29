// Der Stadtplan: Felsplätze, Felsnadeln, Treppen und Brücken. Neue Orte werden hier eingetragen.
export const K = 1.38;                                                  // Massstab der Stadt (so gewählt, dass Häuser begehbar gross sind)
export const CURVE = 0.003;
export const face = (x, y) => K * (62 + x * x / K / K * CURVE - (y / K - 25) * .72);        // mittlere Felswand: Tiefe z zu Höhe y
// id: [x, y, Radius, zVersatz]
const L = { A0: [26, 32, 10, 5], A1: [8, 40, 6, 0], A2: [44, 46, 6.5, 0], A3: [24, 52, 8, 1], A4: [9, 61, 6, 0], A5: [42, 64, 6.5, 0], A6: [26, 73, 7, 0], A7: [8, 80, 5.5, 0], A8: [45, 83, 6, 0], C: [24, 104, 18, -13],
  B0: [-24, 30, 8, 3], B1: [-44, 38, 6.5, 0], B2: [-22, 47, 6.5, 0], B3: [-62, 50, 6.5, 0], B4: [-41, 60, 7.5, 0], B5: [-20, 66, 6, 0], B6: [-58, 76, 6.5, 0], B7: [-34, 80, 7, 0], B8: [-48, 96, 8, 0],
  D1: [72, 42, 7, 0], D2: [80, 58, 6.5, 0], D3: [66, 70, 6, 0], D4: [78, 88, 6.5, 0] };
export const LEDGES = Object.fromEntries(Object.entries(L).map(([id, [x, y, r, o]]) => [id, { id, x: x * K, y: y * K, r: r * K, z: face(x * K, y * K) + o * K, flat: ['A0', 'A3', 'B4', 'C'].includes(id) }]));
for (const [id, x, z, y, r] of [['P1', -36, 90, 44, 6.5], ['P2', 40, 95, 36, 7], ['P3', 3, 86, 50, 5]]) LEDGES[id] = { id, x: x * K, y: y * K, z: z * K, r: r * K, pillar: true };
// Schluchten mit Wasserfällen: Stufen [z, Höhe darunter]
export const CLEFTS = [{ x: -6, w: 4.4, top: 141, steps: [[-44, 100], [-7, 78], [14, 52], [34, 26], [57, -26]] }, { x: 57, w: 3.6, top: 138, steps: [[-44, 96], [2, 66], [26, 36], [50, -26]] }];
for (const c of CLEFTS) c.W = c.w * K;
export const cleftX = (c, z) => K * (c.x + 1.6 * Math.sin(z / K * .09 + c.x));
export const cleftZ = (c, z) => z - c.x * c.x * CURVE;
const sm = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
export function cleftY(c, z) { z = cleftZ(c, z / K); let y = c.top; for (const [s, b] of c.steps) y += (b - y) * sm(s - 1.2, s + 1.2, z); return y * K; }
export const WAYS = [];
const lerp = (a, b, t) => a + (b - a) * t;
function stairs(a, b, xs, kind = 'wood', w = 2.4) {
  xs = xs.map(x => x * K); const A = LEDGES[a], B = LEDGES[b], run = xs.slice(1).reduce((s, x, i) => s + Math.abs(x - xs[i]), 0), pts = [], d0 = Math.sign(xs[1] - xs[0]); let done = 0, back = 0;
  const zOf = (x, y, off = 0, wide = 0) => { const k = 1 - sm(A.r * .75, A.r + 2.5, Math.abs(x - A.x)), t = (y - A.y) / (B.y - A.y); let z = face(x, y) + .9 * Math.sin(x * .55 + y) * Math.sin(Math.PI * t) - k * A.r * .55 + (A.z - face(A.x, A.y)) * k + off, q = z;
    for (const l of Object.values(LEDGES)) if (l !== A && !l.pillar && l.y > y - .5) { const R = l.r + w / 2 + 1.7 + wide, d = Math.abs(x - l.x); if (d < R) q = Math.max(q, l === B ? lerp(l.z + Math.sqrt(R * R - d * d), z + l.r * .4, sm(.86, 1, t)) : l.z + Math.sqrt(R * R - d * d)); }   // aussen um Felsnasen herum
    return q; };
  pts.push([A.x + (xs[0] - A.x) * .6 - d0 * 1.2, A.y, A.z - A.r * .1]);
  for (let i = 0; i < xs.length - 1; i++) { const len = Math.abs(xs[i + 1] - xs[i]), n = Math.max(3, Math.round(len / 1.1)); for (let k = i ? 1 : 0; k <= n; k++) { const x = xs[i] + (xs[i + 1] - xs[i]) * k / n, y = A.y + (B.y - A.y) * (done + len * k / n) / run; pts.push([x, y, zOf(x, y, back * (i === xs.length - 2 ? 1 - k / n : 1), (xs.length - 2 - i) * 3)]); } done += len;
    if (i < xs.length - 2) { const q = pts[pts.length - 1], d = Math.sign(xs[i + 1] - xs[i]); pts.push([q[0] + d * 1.5, q[1], q[2]], [q[0] + d * 1.5, q[1], q[2] - 2.8]); back = -2.8; } }
  for (let r = 0; r < 2; r++) for (let i = 2; i < pts.length - 1; i++) if (pts[i - 1][1] !== pts[i][1] && pts[i][1] !== pts[i + 1][1]) pts[i][2] = pts[i][2] * .5 + (pts[i - 1][2] + pts[i + 1][2]) * .25;
  let S = 0; const q = [0]; for (let i = 1; i < pts.length; i++) { const f = i === 1 || pts[i][1] === pts[i - 1][1]; S += f ? 0 : Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][2] - pts[i - 1][2]); q.push(S); } pts.forEach((p, i) => p[1] = A.y + (B.y - A.y) * q[i] / S);
  const e = pts[pts.length - 1]; pts.push([B.x + (e[0] - B.x) * .6, B.y, B.z + (e[2] - B.z) * .7]); WAYS.push({ a, b, pts, w, kind });
}
function bridge(a, b, kind = 'bridge', w = 2.5, sag = 1) {
  const A = LEDGES[a], B = LEDGES[b], D = Math.hypot(B.x - A.x, B.z - A.z), ux = (B.x - A.x) / D, uz = (B.z - A.z) / D, p = [A.x + ux * (A.r - 1), A.z + uz * (A.r - 1)], q = [B.x - ux * (B.r - 1), B.z - uz * (B.r - 1)], n = Math.max(6, Math.round(D / 2)), pts = [[p[0] - ux * 1.5, A.y, p[1] - uz * 1.5]];
  for (let i = 0; i <= n; i++) { const t = i / n; pts.push([p[0] + (q[0] - p[0]) * t, A.y + (B.y - A.y) * t - Math.sin(Math.PI * t) * sag, p[1] + (q[1] - p[1]) * t]); }
  pts.push([q[0] + ux * 1.5, B.y, q[1] + uz * 1.5]); WAYS.push({ a, b, pts, w, kind, bridge: true });
}
stairs('A0', 'A1', [25, 12.8], 'stone'); stairs('A0', 'A2', [28, 36, 29.5, 38.8]); stairs('A1', 'A3', [3.4, 17.6], 'wood'); stairs('A2', 'A3', [47, 30.4]); stairs('A3', 'A4', [25, 13.8]); stairs('A3', 'A5', [27, 35.5, 29, 36.8], 'wood'); stairs('A4', 'A6', [4.6, 20.4]); stairs('A5', 'A6', [46, 31.6], 'wood'); stairs('A6', 'A7', [25, 12.4], 'wood'); stairs('A6', 'A8', [27.5, 40.2]); stairs('A8', 'C', [48, 38, 49.5, 37]);
stairs('B0', 'B1', [-24, -38.8], 'stone'); stairs('B1', 'B2', [-41.5, -27.2]); stairs('B1', 'B3', [-43.5, -56.8], 'wood'); stairs('B2', 'B4', [-18, -35]); stairs('B4', 'B5', [-40, -24.8], 'wood'); stairs('B3', 'B6', [-58, -70, -56, -70, -63.2]); stairs('B4', 'B7', [-42.5, -53, -39.6]); stairs('B6', 'B8', [-54, -69, -54.4], 'wood'); stairs('B7', 'B8', [-31, -23.5, -41.6]);
stairs('D1', 'D2', [77, 65, 74.8], 'stone'); stairs('D2', 'D3', [85.5, 70.8], 'wood'); stairs('D3', 'D4', [69, 78, 65, 72.8]);
bridge('A0', 'B0', 'arch', 4.4, -1.4); bridge('A1', 'B2'); bridge('A4', 'B5'); bridge('A7', 'B7', 'rope'); bridge('A2', 'D1'); bridge('A5', 'D3', 'rope'); bridge('A8', 'D4'); bridge('P1', 'B1'); bridge('P2', 'A0', 'bridge', 3.2, .3); bridge('P3', 'A1'); bridge('P3', 'P1', 'rope', 2.1, 2.4); bridge('P3', 'P2', 'rope', 2.1, 2);
// Wegsegmente in Rasterzellen, damit Abfragen schnell bleiben
const CS = 7, grid = new Map(); export function addWay(w) { WAYS.push(w); index(w); }
function index(w) { for (let i = 0; i < w.pts.length - 1; i++) { const p = w.pts[i], q = w.pts[i + 1]; for (let a = Math.floor((Math.min(p[0], q[0]) - 6) / CS); a <= Math.floor((Math.max(p[0], q[0]) + 6) / CS); a++) for (let b = Math.floor((Math.min(p[2], q[2]) - 6) / CS); b <= Math.floor((Math.max(p[2], q[2]) + 6) / CS); b++) { const k = a * 4096 + b; if (!grid.has(k)) grid.set(k, []); grid.get(k).push([w, p, q]); } } }
WAYS.forEach(index);
export const wayDist = (x, z, cb) => { const l = grid.get(Math.floor(x / CS) * 4096 + Math.floor(z / CS)); if (l) for (const [w, p, q] of l) { const dx = q[0] - p[0], dz = q[2] - p[2], t = Math.min(1, Math.max(0, ((x - p[0]) * dx + (z - p[2]) * dz) / (dx * dx + dz * dz || 1))), ax = x - p[0] - dx * t, az = z - p[2] - dz * t, d = ax * ax + az * az; if (d < 36) cb(Math.sqrt(d), p[1] + (q[1] - p[1]) * t, w); } };
