import * as THREE from 'three';
import { CURVE, LEDGES, CLEFTS, cleftX, cleftY, wayDist } from './layout.js';
export { CURVE };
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
export const inCleft = (x, z) => { for (const c of CLEFTS) if (Math.abs(x - cleftX(c, z)) < c.w) return c; return null; };
const ridge = v => 1 - Math.abs(noise(v, 3.3));
function crag(x, z) {                                   // zerklüftete Wand: Pfeiler, Spalten, Simse
  const zc = z - x * x * CURVE; let y = 25 + (62 - zc) / .72;
  for (let i = 0; i < 4; i++) { const yy = clamp(y, -30, 125); y = 25 + (62 - zc - (1 - ridge(x * .075 + noise(yy * .03, 2) * .5)) * 15 + 2 - Math.pow(Math.abs(noise(x * .19 + 4, yy * .035)), .7) * 4.5) / .72; }
  if (y < 118) { const q = y / 8.5 + noise(x * .07, z * .05) * 1.1 + noise(x * .02, 9) * 2, f = Math.floor(q), t = q - f; y += ((f + ss(.5, .98, t)) - q) * 8.5 * .85; }
  y += noise(x * .31, z * .31) * 1.5 + noise(x * .7, z * .7) * .5;
  const cap = 107 + noise(x * .05, z * .05) * 5; if (y > cap) y = cap + (1 - Math.exp(-(y - cap) / 14)) * 4;
  const n = noise(x * .05, z * .05), r = Math.pow(1 - Math.abs(noise(x * .028 + 3, z * .028)), 2);
  y += ss(-31, -45, zc + n * 3) * (30 + r * 10) + Math.max(0, -45 - zc) * .75 + ss(-50, -85, zc) * (r * 46 - 8) + ss(-40, -60, zc) * noise(x * .16, z * .16) * 5;
  return y;
}
function raw(x, z) {
  let h = crag(x, z); const n2 = noise(x * .17 + 9, z * .17);
  const edge = Math.max(ss(112, 146, Math.abs(x) + n2 * 6), ss(-128, -166, z + n2 * 6)); h = lerp(h, -26, edge); h = Math.max(h, -26);
  for (const l of Object.values(LEDGES)) { const dx = x - l.x, dz = z - l.z, d = Math.hypot(dx, dz); if (d > l.r + 9) continue; const a = Math.atan2(dz, dx), R = l.r * (l.flat ? 1 : 1 + .13 * noise(Math.cos(a) * 1.6 + l.x, Math.sin(a) * 1.6));
    if (l.pillar) { const t = (d - R) / 5.5 + noise(a * 2.2 + l.x, 1) * .12; h = Math.max(h, t < 0 ? l.y : l.y - Math.pow(t, .55) * 24 * (1 + .25 * noise(a * 3, d * .5)) - ss(.6, 1.4, t) * 60); }
    h = lerp(l.y, h, ss(R, R + 1.9, d)); }
  for (const c of CLEFTS) { const g = Math.abs(x - cleftX(c, z)); if (g < c.w + 4) h = lerp(h, Math.min(h, cleftY(c, z) + n2 * .6), 1 - ss(c.w + .2, c.w + 2.6 + n2, g)); }
  wayDist(x, z, (d, y, w) => { h = lerp(h, Math.min(h, y - .32), 1 - ss(w.w / 2 + .5, w.w / 2 + 1.7, d)); });
  return h;
}
export const X0 = -150, Z0 = -170, CELL = 1, NX = 300, NZ = 300;
const H = new Float32Array((NX + 1) * (NZ + 1));
for (let j = 0; j <= NZ; j++) for (let i = 0; i <= NX; i++) H[j * (NX + 1) + i] = raw(X0 + i * CELL, Z0 + j * CELL);
export function height(x, z) {
  const fx = (x - X0) / CELL, fz = (z - Z0) / CELL, i = Math.floor(fx), j = Math.floor(fz);
  if (i < 0 || j < 0 || i >= NX || j >= NZ) return -40;
  const u = fx - i, v = fz - j, k = j * (NX + 1) + i, a = H[k], b = H[k + 1], c = H[k + NX + 1], d = H[k + NX + 2];
  return u + v < 1 ? a + (b - a) * u + (c - a) * v : d + (c - d) * (1 - u) + (b - d) * (1 - v);
}
export function isPath(x, z) {
  for (const l of Object.values(LEDGES)) { const d = Math.hypot(x - l.x, z - l.z); if (d < l.r * (l.flat ? .93 : .74)) return true; }
  return false;
}
export function buildTerrain() {
  const n = (NX + 1) * (NZ + 1), pos = new Float32Array(n * 3), pm = new Float32Array(n), idx = [];
  for (let j = 0; j <= NZ; j++) for (let i = 0; i <= NX; i++) { const k = j * (NX + 1) + i, x = X0 + i * CELL, z = Z0 + j * CELL; pos.set([x, H[k], z], k * 3); pm[k] = isPath(x, z) && !inCleft(x, z) ? 1 : 0; if (i < NX && j < NZ) { const a = k, b = k + 1, d = k + NX + 1, e = d + 1; idx.push(a, d, b, b, d, e); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('pathM', new THREE.BufferAttribute(pm, 1)); g.setIndex(idx); g.computeVertexNormals();
  const tex = new Float32Array(n * 4), nn = g.attributes.normal; for (let k = 0; k < n; k++) { const x = pos[k * 3], z = pos[k * 3 + 2]; tex[k * 4] = H[k]; tex[k * 4 + 1] = nn.getY(k) > .74 && !pm[k] && H[k] > 26 && H[k] < 118 && !inCleft(x, z) ? 1 : 0; }
  g.heightTex = new THREE.DataTexture(tex, NX + 1, NZ + 1, THREE.RGBAFormat, THREE.FloatType); g.heightTex.needsUpdate = true; return g;
}
