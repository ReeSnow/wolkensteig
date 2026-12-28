import * as THREE from 'three';
export const CURVE = 0.0035;
export const LV = [30, 44, 60];
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const ss = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const lerp = (a, b, t) => a + (b - a) * t;
export const zAt = (x, ze) => ze + x * x * CURVE;           // Hangkoordinate -> Welt
export const facing = x => Math.atan2(-2 * CURVE * x, 1);   // Ausrichtung zum Tal
let seed = 7; export const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
export function noise(x, y) {
  const i = Math.floor(x), j = Math.floor(y), u = ss(0, 1, x - i), v = ss(0, 1, y - j);
  return lerp(lerp(hash(i, j), hash(i + 1, j), u), lerp(hash(i, j + 1), hash(i + 1, j + 1), u), v) * 2 - 1;
}
export const gorgeX = z => 6 * Math.sin(z * 0.045);
export function gorgeBottom(z) {
  let b = 84;
  b = lerp(b, 47, ss(-79, -76.5, z)); b = lerp(b, 31, ss(-28, -25.5, z));
  b = lerp(b, 17, ss(17, 19.5, z)); return lerp(b, -22, ss(68, 73, z));
}
// Treppenwege: [xUnten, zeUnten, yUnten, xOben, zeOben, yOben]
export const RAMPS = [];
for (const s of [1, -1]) {
  RAMPS.push([s * 28, 27, 30, s * 62, 12, 44]);
  RAMPS.push([s * 58, -18, 44, s * 22, -35, 60]);
}
export const RW = RAMPS.map(([a, b, c, d, e, f]) => ({ ax: a, az: zAt(a, b), ay: c, bx: d, bz: zAt(d, e), by: f }));
export function rampAt(x, z) {
  let best = null;
  for (const r of RW) {
    const dx = r.bx - r.ax, dz = r.bz - r.az;
    const t = clamp(((x - r.ax) * dx + (z - r.az) * dz) / (dx * dx + dz * dz), 0, 1);
    const d = Math.hypot(x - r.ax - dx * t, z - r.az - dz * t);
    if (!best || d < best.d) best = { d, y: lerp(r.ay, r.by, t), t };
  }
  return best;
}
function raw(x, z) {
  const ze = z - x * x * CURVE, n = noise(x * .06, z * .06), n2 = noise(x * .17 + 9, z * .17);
  let h = 30;
  h = lerp(h, 44, ss(23, 15, ze)); h = lerp(h, 60, ss(-22, -31, ze));
  h += ss(-64, -76, ze) * 26;
  if (ze < -76) h += (-76 - ze) * .85 + (n * 13 + n2 * 4) * ss(-76, -100, ze);
  h = lerp(h, -20, ss(62, 88, ze + n * 5));
  const wild = ss(72, 95, Math.abs(x));
  h += wild * (n * 5 + n2 * 1.5);
  const r = rampAt(x, z); h = lerp(h, r.y, 1 - ss(2.9, 5.5, r.d));
  const gd = Math.abs(x - gorgeX(z));
  h = lerp(h, Math.min(h, gorgeBottom(z) + n2 * .6), 1 - ss(4.6, 8.5, gd));
  const edge = Math.max(ss(118, 148, Math.abs(x) + n * 7), ss(-128, -166, z + n * 7), ss(92, 125, z + n * 6));
  return lerp(h, -22, edge);
}
export const X0 = -150, Z0 = -170, CELL = 1.25, NX = 240, NZ = 240;
const H = new Float32Array((NX + 1) * (NZ + 1));
for (let j = 0; j <= NZ; j++) for (let i = 0; i <= NX; i++) H[j * (NX + 1) + i] = raw(X0 + i * CELL, Z0 + j * CELL);
export function height(x, z) {
  const fx = (x - X0) / CELL, fz = (z - Z0) / CELL, i = Math.floor(fx), j = Math.floor(fz);
  if (i < 0 || j < 0 || i >= NX || j >= NZ) return -40;
  const u = fx - i, v = fz - j, k = j * (NX + 1) + i, a = H[k], b = H[k + 1], c = H[k + NX + 1], d = H[k + NX + 2];
  return u + v < 1 ? a + (b - a) * u + (c - a) * v : d + (c - d) * (1 - u) + (b - d) * (1 - v);
}
export const PLAZAS = [[30, 2, 10], [-30, 2, 10], [38, 52, 11], [-30, -44, 9], [32, -42, 9]];
export function isPath(x, z) {
  const ze = z - x * x * CURVE, ax = Math.abs(x);
  if (rampAt(x, z).d < 3.4) return true;
  if (ax < 74 && (Math.abs(ze - 7) < 2.6 || Math.abs(ze + 40) < 2.6 || Math.abs(ze - 49) < 2.6)) return true;
  if (Math.abs(ax - 60) < 2.6 && ze > -20 && ze < 9) return true;
  if (Math.abs(ax - 27) < 2.6 && ze > 26 && ze < 49) return true;
  return PLAZAS.some(([px, pz, r]) => Math.hypot(x - px, z - zAt(px, pz)) < r);
}
export function buildTerrain() {
  const pos = new Float32Array(NX * NZ * 18), col = new Float32Array(NX * NZ * 18);
  let p = 0; const c = new THREE.Color(), A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), N = new THREE.Vector3();
  const pal = (h => Object.fromEntries(Object.entries(h).map(([k, v]) => [k, v.map(q => new THREE.Color(q))])))({
    grass: ['#93d765', '#a5e06f', '#84cd63'], rock: ['#c3b3d6', '#b4a5cc', '#d3c2da'], snow: ['#ffffff', '#f1f6ff'],
    path: ['#f8e6c0', '#f2dbb0', '#fbecce'], moss: ['#7cc26c', '#8bcb74'] });
  const tri = (a, b, d) => {
    A.set(...a); B.set(...b); C.set(...d);
    N.copy(B).sub(A).cross(C.clone().sub(A)).normalize();
    const mx = (a[0] + b[0] + d[0]) / 3, my = (a[1] + b[1] + d[1]) / 3, mz = (a[2] + b[2] + d[2]) / 3, r = hash(mx, mz);
    const sn = noise(mx * .08, mz * .08) * 9;
    let set = N.y < .66 ? pal.rock : my > 118 + sn ? pal.snow : my > 96 + sn ? pal.moss : pal.grass;
    if (my > 128 + sn && N.y > .45) set = pal.snow;
    if (N.y > .8 && isPath(mx, mz) && Math.abs(mx - gorgeX(mz)) > 7) set = pal.path;
    c.copy(set[Math.floor(r * set.length)]);
    for (const q of [a, b, d]) { pos.set(q, p); col.set([c.r, c.g, c.b], p); p += 3; }
  };
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
    const P = (u, v) => [X0 + (i + u) * CELL, H[(j + v) * (NX + 1) + i + u], Z0 + (j + v) * CELL];
    const a = P(0, 0), b = P(1, 0), d = P(0, 1), e = P(1, 1); tri(a, d, b); tri(b, d, e);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.computeVertexNormals(); return g;
}
