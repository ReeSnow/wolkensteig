// Flussbett, Schlucht, Wasser und Steinbrücken der beiden Flüsse. Läuft nach dem Bau der Stadt, damit sich dort kein Zufallswert verschiebt.
import * as THREE from 'three';
import { C } from './kit.js';
import { feiner, roh, height, rnd, noise, lerp, ss, NASS, PA, PD, PE } from './terrain.js';
import { LAKE, CLEFTS, cleftOff, addWay, pol } from './layout.js';
import { S, IVY, leafGroup, newObj, noObj, colliders, CH, ivyC, BX, solid } from './house.js';
import { Netz, balken, pfeiler, boeden, BLUM } from './dorf.js';
import { FLUESSE, R0, R1, QUER, bieg, breit, spiegel, mitte, ufer, imFluss } from './fluss.js';
export const BRUECKEN = [];
// Höhe der Fahrbahn, falls hier eine Brücke steht. Für Bewohner, die den Ringstrassen folgen
export function brueckeHoehe(x, z) { for (const b of BRUECKEN) { const dx = x - b.x, dz = z - b.z, u = dx * b.t[0] + dz * b.t[1], v = dx * b.t[1] - dz * b.t[0]; if (Math.abs(u) < b.L && Math.abs(v) < 3.4) return b.y(u); } return -99; }
// ---- Gelände: Bett, flache Ufer, im Gebirge eine Schlucht
function graben() {
  const rand = (p, x, z) => p === PA ? 1 : ss(0, 18, Math.min(p === PD ? 1e9 : x - p.x0, p.x0 + p.nx * p.cell - x, z - p.z0, p === PE ? 1e9 : p.z0 + p.nz * p.cell - z));
  // Verbindung vom Fuss des Wasserfalls ins Becken
  feiner((x, z, h, p) => { if (p !== PA) return null; const rho = Math.hypot(x, z); if (rho < 114 || rho > 136) return null; for (const c of CLEFTS) { const g = Math.abs(cleftOff(c, x, z)); if (g < c.w + 3) return lerp(Math.min(h, lerp(19.6, 17.6, ss(116, 122, rho))), h, ss(c.w - .6, c.w + 2.6, g)); } return null; });
  feiner((x, z, h, p) => { const q = ufer(x, z); if (!q || q.d > 95) return null; const { rho, d } = q, w = spiegel(rho), n = noise(x * .11, z * .11), n2 = noise(x * .3 + 5, z * .3), k = rand(p, x, z); let y = h;
    if (p !== PA && k > 0) y = lerp(h, Math.max(roh(x, z), h - 9), k * .85 * ss(LAKE + 2, LAKE + 9, h));        // Felsblöcke statt der groben Flächen
    // Am Wasserrand steigt das Ufer gleichmässig an, sonst zeichnet sich das Raster des Geländes als Zacken ab. Im Becken unter dem Wasserfall bleibt der Grund, wie er ist
    const hang = w + (d + .15) * .5, [px, pz] = pol(q.f.th, 134), becken = Math.hypot(x - px, z - pz) < 11; if (d > .9) { const e = d - .9, f = ss(236, 275, rho), deckel = w + .52 + Math.min(e, 3.2) * (.22 + .1 * n2) + Math.max(0, e - 3.2 - f * 1.5) * (1.1 + f * (1.5 + n * .9)) + f * Math.max(0, e - 14) * .9; y = Math.min(y, deckel + (e > 4 ? n2 * f * 1.6 : 0)); if (e < 2.4 && rho < 470 && !becken) y = Math.max(y, Math.min(hang, w + .52) - ss(.9, 2.4, e) * 1.2); return k < 1 ? lerp(h, y, k) : y; }
    y = Math.max(w - 1.15 + n2 * .22 * ss(-1.6, -3, d), hang); return rho > 440 || becken ? Math.min(h, y) : y; });
}
const raeumeAus = (A, f) => { for (let i = A.length - 1; i >= 0; i--) if (f(A[i])) A.splice(i, 1); };
export function fluesse({ trees, bushes, spikes, stones, rocks, walls, imWeg }) {
  const vor = new Map(), nahe = (x, z) => { const q = ufer(x, z); return q && q.d < 100 ? q : null; }, alt = [trees, bushes, spikes, stones, rocks].map(A => A.filter(e => nahe(e[0], e[2]))); for (const e of alt.flat()) vor.set(e, height(e[0], e[2]));
  graben(); NASS.push((x, z) => imFluss(x, z, .7));
  // Bewuchs im Wasser verschwindet, der Rest rutscht mit dem Gelände
  const T = new Set(colliders.filter(c => c.tree && imFluss(c.x, c.z, 1.4))); for (let i = colliders.length - 1; i >= 0; i--) if (T.has(colliders[i])) colliders.splice(i, 1); for (const [k, l] of CH.m) if (l.some(c => T.has(c))) CH.m.set(k, l.filter(c => !T.has(c)));
  const haengt = (x, z, r, top) => { for (let k = 0; k < 10; k++) if (height(x + Math.cos(k * .628) * r * 1.25, z + Math.sin(k * .628) * r * 1.25) < top - r * 3.9) return true; return false; };   // Fuss des Felspfeilers wäre in der Luft
  const steil = (x, z) => Math.hypot(height(x + 1.6, z) - height(x - 1.6, z), height(x, z + 1.6) - height(x, z - 1.6)) / 3.2;
  [trees, bushes, spikes, stones, rocks].forEach((A, i) => { const rad = i === 4 ? 3 : i === 3 ? 3 : -1; raeumeAus(A, e => { if (!vor.has(e)) return false; const q = ufer(e[0], e[2]); if (q.d < (rad > 0 ? e[rad] * 1.05 + .4 : i ? .9 : 1.5)) return true; const dy = height(e[0], e[2]) - vor.get(e); if (i === 4 && Math.abs(dy) > .3 && haengt(e[0], e[2], e[3], e[1] + dy)) return true; if (Math.abs(dy) < .05) return false; if (i === 4 && dy < -2 || !i && steil(e[0], e[2]) > 1.3) return true; e[1] += dy; return false; }); });
  // Felsen an den Wänden der Schlucht, Steine und Schilf am Ufer
  for (const f of FLUESSE) {
    for (let t = 0, n = 0; t < 5000 && n < 330; t++) { const rho = 256 + rnd() * 190, s = rnd() < .5 ? -1 : 1, d = 5 + Math.pow(rnd(), 1.5) * 60, a = bieg(f, rho) + s * (breit(rho) + d) / rho, [x, z] = pol(a, rho), y = height(x, z), st = steil(x, z); if (y < 8 || st < .75) continue; const r = Math.min(1.6 + rnd() * rnd() * 4.6, d * .55); const top = y + .2 + rnd() * 1.1, dreh = rnd() * 6.28; if (haengt(x, z, r, top)) continue; rocks.push([x, top, z, r, dreh]); n++; }
    for (let i = 0; i < 190; i++) { const rho = R0 + 7 + Math.pow(rnd(), .8) * 290, s = rnd() < .5 ? -1 : 1, im = rho > 250 && rnd() < .5, d = im ? -rnd() * 4.4 : .5 + rnd() * 1.4, a = bieg(f, rho) + s * (breit(rho) + d) / rho, [x, z] = pol(a, rho), r = (im ? .35 : .22) + rnd() * rnd() * (rho > 250 ? 1.2 : .6); if (QUER.some(q => Math.abs(q - rho) < 6) || imWeg(x, z)) continue; stones.push([x, Math.max(height(x, z), im ? spiegel(rho) - .3 : 0) + r * .3, z, r, rnd() * 6.28]); }
    for (let i = 0; i < 420; i++) { const rho = R0 + 9 + rnd() * 120, s = rnd() < .5 ? -1 : 1, k = noise(rho * .16, s * 7 + f.i * 3); if (k < -.1 || QUER.some(q => Math.abs(q - rho) < 5.2)) continue; const a = bieg(f, rho) + s * (breit(rho) - .1 + rnd() * 1.1) / rho, [x, z] = pol(a, rho); if (imWeg(x, z)) continue; spikes.push([x, height(x, z) - .05, z, .8 + rnd() * .8, i % 3 ? 9 : 10, rnd() * 6]); if (i % 9 === 0) { const [X, Z] = pol(bieg(f, rho) + s * (breit(rho) + 2 + rnd() * 1.6) / rho, rho); if (!imWeg(X, Z)) { const g = .45 + rnd() * .5; bushes.push([X, height(X, Z) + g * .3, Z, g, [5, 7, 8][i % 3]]); } } }
  }
  for (const f of FLUESSE) for (const R of QUER) bruecke(f, R, walls);
}
// ---- Steinbrücke mit einem weiten Bogen, gewölbter Fahrbahn und gemauerter Brüstung
function bruecke(f, R, walls) {
  const th = bieg(f, R), [x, z] = pol(th, R), t = [Math.cos(th), -Math.sin(th)], L = breit(R) + 7.4, B = 3.25, a = breit(R) + 1.15, w = spiegel(R), n = [Math.sin(th), Math.cos(th)], P = (u, v, y) => [x + t[0] * u + n[0] * v, y, z + t[1] * u + n[1] * v];
  const ende = s => { let q = -99; for (const v of [-2, 0, 2]) { const p = P(s * (L + .2), v, 0); q = Math.max(q, height(p[0], p[2])); } return q + .05; }, y0 = ende(-1), y1 = ende(1), H = 2.05, Y = u => { const c = Math.min(1, Math.abs(u) / L); return lerp(y0, y1, (u / L + 1) / 2) + H * (.5 + .5 * Math.cos(Math.PI * c)); };
  const fuss = w - .35, hoch = Y(0) - .72 - fuss, U = u => Math.abs(u) >= a ? null : fuss + hoch * Math.sqrt(1 - (u / a) ** 2), N = 56, W = [0, 1, 0]; newObj('bruecke', 'Steinbrücke', x, Y(0), z);
  const top = new Netz(), wand = new Netz(), innen = new Netz(), bord = new Netz(), quer = [...t, 0], tief = Math.min(y0, y1) - 2.6;
  for (let i = 0; i < N; i++) { const u0 = lerp(-L, L, i / N), u1 = lerp(-L, L, (i + 1) / N), ya = Y(u0), yb = Y(u1); top.v(P(u0, -B, ya), P(u1, -B, yb), P(u1, B, yb), P(u0, B, ya), W); }
  // Seitenwände: links und rechts vom Bogen bis in den Boden, darüber bis an die Bogenlinie
  const M = 44, K = [...Array.from({ length: 7 }, (_, i) => lerp(-L, -a, i / 7)), ...Array.from({ length: M + 1 }, (_, i) => -a * Math.cos(Math.PI * i / M)), ...Array.from({ length: 7 }, (_, i) => lerp(a, L, (i + 1) / 7))];
  for (let i = 0; i < K.length - 1; i++) { const u0 = K[i], u1 = K[i + 1], ia = Math.abs((u0 + u1) / 2) < a, p = ia ? U(u0) ?? fuss : tief, q = ia ? U(u1) ?? fuss : tief; for (const s of [-1, 1]) wand.v(P(u0, s * B, p), P(u1, s * B, q), P(u1, s * B, Y(u1)), P(u0, s * B, Y(u0)), [n[0] * s, 0, n[1] * s], u0 + 40, u1 + 40); if (ia) innen.v(P(u0, -B, p), P(u1, -B, q), P(u1, B, q), P(u0, B, p), [-t[0] * u0 * .2, -1, -t[1] * u0 * .2]); }
  for (const s of [-1, 1]) innen.v(P(s * a, -B, fuss), P(s * a, B, fuss), P(s * a, B, tief), P(s * a, -B, tief), [-s * t[0], 0, -s * t[1]]);
  // Brüstung: aussen bündig, innen .38 dick, oben eine Deckplatte
  const bh = .82, bd = .38; for (let i = 0; i < N; i++) { const u0 = lerp(-L, L, i / N), u1 = lerp(-L, L, (i + 1) / N), ya = Y(u0), yb = Y(u1); for (const s of [-1, 1]) { bord.v(P(u0, s * B, ya), P(u1, s * B, yb), P(u1, s * B, yb + bh), P(u0, s * B, ya + bh), [n[0] * s, 0, n[1] * s], u0 + 40, u1 + 40); bord.v(P(u0, s * (B - bd), ya), P(u1, s * (B - bd), yb), P(u1, s * (B - bd), yb + bh), P(u0, s * (B - bd), ya + bh), [-n[0] * s, 0, -n[1] * s], u0 + 40, u1 + 40); } }
  wand.add(C.stone, 5); innen.add(C.stone2, 5); bord.add(C.stone2, 5); S.slot = 10;
  for (let i = 0; i < N / 2; i++) { const u0 = lerp(-L, L, i * 2 / N), u1 = lerp(-L, L, (i * 2 + 2) / N); for (const s of [-1, 1]) { balken(P(u0, s * (B - bd / 2), Y(u0) + bh + .06), P(u1, s * (B - bd / 2), Y(u1) + bh + .06), .54, .15, i % 2 ? C.trim : C.cream); balken(P(u0, s * (B + .03), Y(u0) - .1), P(u1, s * (B + .03), Y(u1) - .1), .2, .2, C.trim); } }
  // Keilsteine um den Bogen, in der Mitte ein Schlussstein
  const ry = Math.atan2(n[0], n[1]), nb = 21; for (let i = 0; i < nb; i++) { const g = Math.PI * (i + .5) / nb, u = -Math.cos(g) * a, y = fuss + Math.sin(g) * hoch, mi = i * 2 === nb - 1, ne = Math.atan2(hoch * Math.cos(g), a * Math.sin(g)), bl = Math.hypot(a * Math.sin(g), hoch * Math.cos(g)) * Math.PI / nb; for (const s of [-1, 1]) { const p = P(u, s * (B + .04), y); S.push(p[0], p[1], p[2], ry + (s < 0 ? Math.PI : 0)); S.add(BX, mi ? C.cream : i % 2 ? C.trim : C.stone2, 0, mi ? .2 : .16, 0, 0, 0, ne * s, bl * (mi ? 1.12 : 1), mi ? 1.02 : .6, mi ? .42 : .26 + (i % 2) * .06); S.pop(); } }
  S.slot = null; for (const s of [-1, 1]) for (const e of [-1, 1]) { const p = P(e * (L - .1), s * (B - .19), 0); pfeiler(p[0], Y(e * L) - .02, p[2], ry, 1); const m = P(e * a * 1.13, s * (B + .16), 0); S.push(m[0], tief, m[2], ry); S.box(.95, fuss + 1.1 - tief, .62, 0, 0, 0, C.stone); S.slot = 10; S.box(1.12, .2, .8, 0, fuss + 1.1 - tief, 0, C.trim); S.slot = null; S.pop(); }
  noObj();
  leafGroup('Efeu', () => { for (let q = 0; q < 520; q++) { const u = (rnd() * 2 - 1) * L * .97, s = q % 2 ? 1 : -1, k = noise(u * .34 + R, s * 4 + f.i * 9); if (k < .02) continue; const d = Math.pow(rnd(), 1.5) * (.8 + k * 3.4), y = Y(u) + bh - d, un = U(u); if (un !== null && y < un + .1) continue; const p = P(u, s * (B + .07 + rnd() * .1), y); IVY.leaf(...p, n[0] * s, .3, n[1] * s, .18 + rnd() * .13, q % 8 ? ivyC[q % 4] : BLUM[q % 3], .4, .5); } });
  boeden.p.push(...top.p.map((v, i) => i % 3 === 1 ? v + .012 : v)); boeden.n.push(...top.n); top.add(C.stone2, 5);
  const pts = []; for (let i = 0; i <= 26; i++) { const u = lerp(-L - .5, L + .5, i / 26); pts.push(P(u, 0, Y(u))); } addWay({ pts, w: 2 * (B - bd) - .1, kind: 'stone', extra: true, bogen: 1 });
  for (let i = 0; i < 18; i++) { const u0 = lerp(-L, L, i / 18), u1 = lerp(-L, L, (i + 1) / 18); for (const s of [-1, 1]) walls.push([...P(u0, s * (B - bd), Y(u0)), ...P(u1, s * (B - bd), Y(u1))]); }
  for (const s of [-1, 1]) { const q = P(s * (a + L) / 2, 0, 0); solid({ x: q[0], z: q[2], hw: (L - a) / 2, hd: B, ry: Math.atan2(n[0], n[1]), top: Math.min(Y(s * L), Y(s * a)) - .4, bot: tief, obj: null }); }
  BRUECKEN.push({ x, z, t, L, y: Y, f: f.i });
}
// ---- Wasser: Band entlang des Laufs. w = (quer 0..1, Lauflänge, Schaum)
export function flussWasser() {
  const p = [], w = [], step = 1.6; for (const f of FLUESSE) { let l = 0; const q = rho => { const [x, z] = mitte(f, rho), [X, Z] = mitte(f, rho + .5), L = Math.hypot(X - x, Z - z) || 1, b = breit(rho) + .75, nx = (Z - z) / L, nz = -(X - x) / L, y = spiegel(rho), g = Math.min(1, Math.max(0, (spiegel(rho - 2) - spiegel(rho + 2)) / 4 * 9)); return { a: [x - nx * b, y, z - nz * b], m: [x, y, z], b: [x + nx * b, y, z + nz * b], g }; };
    for (let rho = R0; rho < R1; rho += step) { const A = q(rho), B = q(rho + step), d = Math.hypot(B.m[0] - A.m[0], B.m[2] - A.m[2]), v = (P, X, Y, g) => { p.push(...P); w.push(X, Y, g); }; for (const [e, h, s, r] of [['a', 'm', 0, .5], ['m', 'b', .5, 1]]) { v(A[e], s, l, A.g); v(A[h], r, l, A.g); v(B[e], s, l + d, B.g); v(B[e], s, l + d, B.g); v(A[h], r, l, A.g); v(B[h], r, l + d, B.g); } l += d; } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('w', new THREE.Float32BufferAttribute(w, 3)); return g;
}
