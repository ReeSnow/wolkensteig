import * as THREE from 'three';
import { VAL, LAKE, TOP, RP, LEDGES, CLEFTS, cleftOff, cleftY, wayDist, face, passX, passY, HARB, street, wrap, Hash } from './layout.js';
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const ss = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const lerp = (a, b, t) => a + (b - a) * t;
let seed = 7; export const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
export const reseed = n => { seed = n; }, ruhe = fn => { const s = seed; fn(); seed = s; };   // ruhe: ohne den Zufall weiterzudrehen. Jeder Bauabschnitt hat seinen eigenen Zufall: Änderungen verschieben die übrige Stadt nicht
const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
export function noise(x, y) { const i = Math.floor(x), j = Math.floor(y), u = ss(0, 1, x - i), v = ss(0, 1, y - j); return lerp(lerp(hash(i, j), hash(i + 1, j), u), lerp(hash(i, j + 1), hash(i + 1, j + 1), u), v) * 2 - 1; }
export const inCleft = (x, z, m = 0) => { const rho = Math.hypot(x, z); if (rho < 42 || rho > 131) return null; for (const c of CLEFTS) if (Math.abs(cleftOff(c, x, z)) < c.w + m) return c; return null; };
export const facing = (x, z) => Math.atan2(x, z);
const LH = new Hash(24); Object.values(LEDGES).forEach(l => LH.add(l, l.r + 13));
export const ledgesAt = (x, z) => LH.at(x, z);
const valley = (x, z) => VAL + noise(x * .018, z * .018) * 1.3 + noise(x * .06, z * .06) * .35;
function crag(x, z) {                                                // Stadtberg: Pfeiler, Spalten, Simse
  const rho = Math.hypot(x, z) || .01, X = x / rho * 92, Z = z / rho * 92; let y = 22 + (130 - rho) / .625; if (y < 4) return -50;
  for (let i = 0; i < 3; i++) { const yy = clamp(y, 0, 170); y = 22 + (130 - rho - (1 - Math.abs(noise(X * .052 + yy * .012, Z * .052))) * 12 + 5 - Math.pow(Math.abs(noise(X * .13 + 4, Z * .13 + yy * .024)), .7) * 5) / .625; }
  const q = y / 11 + noise(x * .05, z * .05) * 1.1, f = Math.floor(q), t = q - f; y += ((f + ss(.45, .98, t)) - q) * 11 * .85; y += noise(x * .22, z * .22) * 2;
  return y > TOP - 2 ? TOP - 2 + (1 - Math.exp(-(y - TOP + 2) / 10)) * 2 : y;
}
function range(x, z) {                                               // Gebirgsring und Seebecken
  const rho = Math.hypot(x, z), th = Math.atan2(x, z), X = Math.sin(th) * 6, Z = Math.cos(th) * 6, a = 118 + noise(X * .7, Z * .7) * 46, r = Math.pow(1 - Math.abs(noise(x * .02 + 3, z * .02)), 2), up = ss(256, 352, rho + noise(x * .03, z * .03) * 14), dn = ss(392, 505, rho + noise(x * .02, z * .02 + 5) * 26);
  let h = valley(x, z) + up * (1 - dn) * (a + r * 62 - 20 + noise(x * .07, z * .07) * 12); return lerp(h, -14, dn * dn);
}
function base(x, z) { const rho = Math.hypot(x, z); return rho > 245 ? range(x, z) : Math.max(valley(x, z), crag(x, z)); }
const cells = new Map(), BS = 5;                                     // Felsblöcke: Voronoi-Zellen mit flacher Oberseite
function cell(i, j) { const k = i * 9999 + j; let c = cells.get(k); if (!c) { const x = (i + .15 + .7 * hash(i, j)) * BS, z = (j + .15 + .7 * hash(j + 51, i)) * BS; c = [x, z, base(x, z) + (hash(i + 7, j) - .5) * 2.2, (hash(i, j + 3) - .5) * .22, (hash(i + 5, j + 9) - .5) * .22]; cells.set(k, c); } return c; }
function blocks(x, z) { const i = Math.floor(x / BS), j = Math.floor(z / BS); let a = 1e9, b = 1e9, A, B; for (let q = -1; q <= 1; q++) for (let r = -1; r <= 1; r++) { const c = cell(i + q, j + r), d = Math.hypot(c[0] - x, c[1] - z); if (d < a) { b = a; B = A; a = d; A = c; } else if (d < b) { b = d; B = c; } } const y = c => c[2] + (x - c[0]) * c[3] + (z - c[1]) * c[4]; return lerp((y(A) + y(B)) / 2, y(A), ss(0, 1.2, b - a)); }
function raw(x, z, fine) {
  const rho = Math.hypot(x, z), v = valley(x, z), rock = rho > 245 ? ss(250, 280, rho) : 1; let h = base(x, z);
  if (fine && h > v + 2.5) h = lerp(h, blocks(x, z), ss(2.5, 7, h - v)); const n2 = noise(x * .17 + 9, z * .17);
  if (rho < 262) h = Math.max(h, v);
  // Pass und Hafen
  if (z > 236 && z < 600 && Math.abs(x) < 130) { const d = Math.abs(x - passX(z)), py = passY(z); if (z < 480) h = lerp(py, h, ss(7.5 + n2, 17 + n2 * 3, d) * ss(250, 268, z) + (1 - ss(250, 268, z))); if (z > 462) { const kx = 1 - ss(HARB.w, HARB.w + 14, Math.abs(x) + n2 * 3), kz = ss(464, 474, z); if (z < HARB.z1) h = lerp(h, HARB.y, kx * kz); else h = lerp(h, -12, kx * ss(HARB.z1, HARB.z1 + 1.5, z)); } }
  for (const l of [...ledgesAt(x, z)].sort((a, b) => (b.pillar ? 1 : 0) - (a.pillar ? 1 : 0))) { if (!l.rho && l.id !== 'PAL') continue; const dx = x - l.x, dz = z - l.z, d = Math.hypot(dx, dz); if (d > l.r + 13) continue; const a = Math.atan2(dz, dx), R = l.r * (l.flat ? 1 : 1 + .12 * noise(Math.cos(a) * 1.6 + l.x, Math.sin(a) * 1.6));
    if (l.pillar) { const t = (d - R) / 7 + noise(a * 2.2 + l.x, 1) * .1; h = Math.max(h, t < 0 ? l.y : l.y - Math.pow(t, .55) * 34 * (1 + .2 * noise(a * 3, d * .5)) - ss(.5, 1.5, t) * 90); }
    h = lerp(l.y, h, ss(R, R + (l.foot ? 7 : 2), d)); }
  if (rho > 40 && rho < 136) for (const c of CLEFTS) { const g = Math.abs(cleftOff(c, x, z)); if (g < c.w + 4) h = lerp(h, Math.min(h, cleftY(c, rho) + n2 * .5), 1 - ss(c.w + .2, c.w + 2.6 + n2, g)); }
  if (rho >= 118 && rho < 150) for (const c of CLEFTS) { const [px, pz] = [Math.sin(c.th) * 134, Math.cos(c.th) * 134]; h = lerp(17.6, h, ss(7, 10.5, Math.hypot(x - px, z - pz) + n2)); }   // Becken am Fuss
  let on = null; for (const l of ledgesAt(x, z)) if (Math.hypot(x - l.x, z - l.z) < l.r * .86) on = l;
  wayDist(x, z, (d, y, w) => { if (on && Math.abs(y - on.y) < .18) { if (h > on.y + .1) h = lerp(h, on.y, 1 - ss(w.w / 2 + .5, w.w / 2 + 1.9, d)); return; } h = lerp(h, Math.min(h, y - .32), 1 - ss(w.w / 2 + .5, w.w / 2 + 1.9, d)); });
  return h;
}
export const inPool = (x, z) => CLEFTS.some(c => Math.hypot(x - Math.sin(c.th) * 134, z - Math.cos(c.th) * 134) < 8.5);
export const NASS = [];                                               // nachträglich angelegte Gewässer: (x, z) => liegt hier Wasser?
export const ZONEN = [];                                              // gepflasterte Plätze mit grüner Mitte, nachträglich angelegt
export function isPath(x, z) { for (const f of NASS) if (f(x, z)) return false; for (const q of ZONEN) { const d = Math.hypot(x - q.x, z - q.z); if (d < q.r) return d > q.i; } for (const l of ledgesAt(x, z)) { const d = Math.hypot(x - l.x, z - l.z); if (d < l.r * (l.flat || l.foot ? .94 : .76)) return true; } return street(x, z) < 0 && !inPool(x, z); }
class Patch {
  constructor(x0, z0, nx, nz, cell, fine, h = (x, z) => raw(x, z, fine)) { Object.assign(this, { x0, z0, nx, nz, cell, fine }); this.H = new Float32Array((nx + 1) * (nz + 1)); for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) this.H[j * (nx + 1) + i] = h(x0 + i * cell, z0 + j * cell); }
  has(x, z) { return x >= this.x0 && z >= this.z0 && x < this.x0 + this.nx * this.cell && z < this.z0 + this.nz * this.cell; }
  at(x, z) { const fx = (x - this.x0) / this.cell, fz = (z - this.z0) / this.cell, i = Math.floor(fx), j = Math.floor(fz), N = this.nx + 1, H = this.H; if (i < 0 || j < 0 || i >= this.nx || j >= this.nz) return -40; const u = fx - i, v = fz - j, k = j * N + i, a = H[k], b = H[k + 1], c = H[k + N], d = H[k + N + 1]; return u + v < 1 ? a + (b - a) * u + (c - a) * v : d + (c - d) * (1 - u) + (b - d) * (1 - v); }
  geo(skip) {
    const { nx, nz, cell, x0, z0, H } = this, N = nx + 1, n = N * (nz + 1), pos = [], pm = [], idx = []; for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const x = x0 + i * cell, z = z0 + j * cell, h = H[j * N + i]; pos.push(x, h, z); pm.push(this.fine && isPath(x, z) && !inCleft(x, z) ? 1 : 0); if (i < nx && j < nz && !(skip && skip(x, z, cell))) { const a = j * N + i, b = a + 1, d = a + N, e = d + 1; idx.push(a, d, b, b, d, e); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); const nn = Array.from(g.attributes.normal.array);
    if (this.fine) { const add = (i, j) => { const k = j * N + i; pos.push(pos[k * 3], pos[k * 3 + 1] - 9, pos[k * 3 + 2]); nn.push(nn[k * 3], nn[k * 3 + 1], nn[k * 3 + 2]); pm.push(0); return pos.length / 3 - 1; }, edge = L => { let pk = -1, pq = -1; for (const [i, j] of L) { const k = j * N + i, q = add(i, j); if (pk >= 0) idx.push(pk, pq, k, k, pq, q, pk, k, pq, k, q, pq); pk = k; pq = q; } }; edge(Array.from({ length: N }, (_, i) => [i, 0])); edge(Array.from({ length: N }, (_, i) => [i, nz])); edge(Array.from({ length: nz + 1 }, (_, j) => [0, j])); edge(Array.from({ length: nz + 1 }, (_, j) => [nx, j])); }   // Schürze gegen Ritzen
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nn, 3)); g.setAttribute('pathM', new THREE.Float32BufferAttribute(pm, 1)); g.setIndex(idx);
    if (this.fine) { const tex = new Float32Array(n * 4); for (let k = 0; k < n; k++) { const x = pos[k * 3], z = pos[k * 3 + 2]; tex[k * 4] = H[k]; tex[k * 4 + 1] = nn[k * 3 + 1] > .74 && !pm[k] && H[k] > LAKE + 1 && H[k] < 175 && !inCleft(x, z) && !inPool(x, z) && !NASS.some(f => f(x, z)) ? 1 : 0; } this.tex = new THREE.DataTexture(tex, N, nz + 1, THREE.RGBAFormat, THREE.FloatType); this.tex.needsUpdate = true; }
    return g;
  }
}
export const PA = new Patch(-240, -240, 400, 400, 1.2, true), PB = new Patch(-120, 240, 120, 170, 2, true), PC = new Patch(-880, -880, 220, 220, 8, false);
// Feinere Stücke des Gebirges, durch die die beiden Flüsse ziehen. Zu Beginn liegen sie genau auf dem groben Gelände
export const PD = new Patch(240, 16, 136, 120, 2, true, (x, z) => PC.at(x, z)), PE = new Patch(-352, -432, 136, 96, 2, true, (x, z) => PC.at(x, z));
export const feiner = f => { for (const p of [PA, PB, PD, PE]) for (let j = 0; j <= p.nz; j++) for (let i = 0; i <= p.nx; i++) { const k = j * (p.nx + 1) + i, y = f(p.x0 + i * p.cell, p.z0 + j * p.cell, p.H[k], p); if (y != null) p.H[k] = y; } };
export const roh = (x, z) => raw(x, z, true);
export function ebneWo(f) { for (const p of [PA, PB]) for (let j = 0; j <= p.nz; j++) for (let i = 0; i <= p.nx; i++) { const k = j * (p.nx + 1) + i, y = f(p.x0 + i * p.cell, p.z0 + j * p.cell, p.H[k]); if (y != null) p.H[k] = y; } }
export function ebne(x, z, y, r0, r1) { for (const p of [PA, PB]) for (let j = 0; j <= p.nz; j++) for (let i = 0; i <= p.nx; i++) { const d = Math.hypot(p.x0 + i * p.cell - x, p.z0 + j * p.cell - z), k = j * (p.nx + 1) + i; if (d < r1) p.H[k] = lerp(y, p.H[k], ss(r0, r1, d)); } }
export const height = (x, z) => PA.has(x, z) ? PA.at(x, z) : PB.has(x, z) ? PB.at(x, z) : PD.has(x, z) ? PD.at(x, z) : PE.has(x, z) ? PE.at(x, z) : PC.at(x, z);
export const coarseSkip = (x, z, c) => (x >= -240 && x + c <= 240 && z >= -240 && z + c <= 240) || (x >= -120 && x + c <= 120 && z >= 240 && z + c <= 580) || [PD, PE].some(p => x >= p.x0 && z >= p.z0 && x + c <= p.x0 + p.nx * p.cell && z + c <= p.z0 + p.nz * p.cell);
