import * as THREE from 'three';
import { Batch, Leaves, gearGeo, C } from './kit.js';
import { height, facing, rnd, inCleft, isPath, lerp, noise, ss } from './terrain.js';
import { LEDGES, CLEFTS, WAYS, cleftX, cleftY, face, wayDist } from './layout.js';
export const colliders = [], decks = [], chimneys = [], spinners = [], places = [];
export const S = new Batch(), G = new Batch();       // S: fest, G: Glas und Laternen (leuchten abends)
const pick = a => a[Math.floor(rnd() * a.length)];
const solid = (x, z, hw, hd, ry, top, bot = top - 60) => colliders.push({ x, z, hw, hd, ry, top, bot });
function local(x, z, ry, lx, lz) { return [x + lx * Math.cos(ry) + lz * Math.sin(ry), z - lx * Math.sin(ry) + lz * Math.cos(ry)]; }

function win(x, y, z, ry, w = .9, h = 1.5, arch = true) {
  S.push(x, y, z, ry); G.push(x, y, z, ry);
  S.box(w + .35, h + .1, .14, 0, -.1, 0, C.trim); S.box(w + .6, .16, .4, 0, -.2, .08, C.trim);
  G.box(w, h, .1, 0, 0, .06, C.glass);
  if (arch) { S.add(new THREE.CylinderGeometry(w / 2 + .18, w / 2 + .18, .14, 10, 1, false, Math.PI / 2, Math.PI), C.trim, 0, h, 0, Math.PI / 2);
    G.add(new THREE.CylinderGeometry(w / 2, w / 2, .1, 10, 1, false, Math.PI / 2, Math.PI), C.glass, 0, h, .06, Math.PI / 2); }
  S.box(.07, h + (arch ? w / 2 : 0), .06, 0, 0, .12, C.trim); S.box(w, .07, .06, 0, h * .62, .12, C.trim);
  S.pop(); G.pop();
}
function mansard(w, d, y, col, h = 2.8) {
  const g = new THREE.CylinderGeometry(.5, .7071, 1, 4, 1); g.rotateY(Math.PI / 4);
  S.box(w + .7, .35, d + .7, 0, y, 0, C.trim);
  S.add(g, col, 0, y + .35 + h / 2, 0, 0, 0, 0, w + .3, h, d + .3);
  S.box(w * .74, .22, d * .74, 0, y + h + .3, 0, C.roofs[2]); for (const q of [-1, 1]) { S.box(w * .74, .12, .1, 0, y + h + .52, q * d * .36, C.iron); }
  for (let i = -3; i <= 3; i++) S.add(new THREE.ConeGeometry(.09, .7, 4), C.iron, i * w * .11, y + h + .8, d * .36);
}
function dormer(x, y, z, ry, roof) {
  S.push(x, y, z, ry); S.box(1.5, 1.6, 1.5, 0, 0, -.5, C.trim);
  S.add(new THREE.CylinderGeometry(.95, .95, 1.8, 8, 1, false, Math.PI / 2, Math.PI), roof, 0, 1.55, -.45, Math.PI / 2); S.pop();
  const m = S.m; G.stack.push(G.m.clone()); G.m = m.clone(); G.push(x, y, z, ry); G.box(.8, 1.1, .1, 0, .25, .28, C.glass); G.pop(); G.pop();
}
function awning(w, x, y, z, a, b) { const n = Math.round(w / .5); for (let i = 0; i < n; i++) S.box(w / n, .1, 1.5, x - w / 2 + (i + .5) * w / n, y, z + .65, i % 2 ? a : b, 0, 0, .38); }
function onion(x, y, z, r, col) {
  const pts = [[1, 0], [1.12, .35], [1, .8], [.62, 1.25], [.22, 1.6], [.08, 2.1], [0, 2.6]].map(p => new THREE.Vector2(p[0] * r, p[1] * r));
  S.add(new THREE.LatheGeometry(pts, 10), col, x, y, z); S.ball(r * .16, x, y + r * 2.6, z, C.brass);
}
let SC = 1, FY = null; function frame(x, z, extra = 0) { const ry = facing(x) + extra, y = FY ?? height(x, z); S.push(x, y, z, ry, SC); G.push(x, y, z, ry, SC); return { x, y, z, ry }; }
const end = () => { S.pop(); G.pop(); };
function smoke(f, lx, ly, lz) { const [a, b] = local(f.x, f.z, f.ry, lx * SC, lz * SC); chimneys.push([a, f.y + ly * SC, b]); }
function gear(f, lx, ly, lz, r, v) { const [a, b] = local(f.x, f.z, f.ry, lx * SC, lz * SC); spinners.push({ x: a, y: f.y + ly * SC, z: b, ry: f.ry, r: r * SC, v }); }

export const IVY = new Leaves(), bushes = [], trees = [];
const ivyC = ['#4a6a2c', '#5d7d34', '#3f5c2b', '#6f8a3c'].map(c => new THREE.Color(c));
function ivy(P2, f, cx, dz, top, s, spread) {           // rankt um die Hausecke nach oben
  for (let i = 0; i < 190; i++) { const t = Math.pow(rnd(), .8), y = t * top, wd = spread * (1 - t * .75) * (.55 + .45 * Math.sin(y * 1.9 + cx)), a = (rnd() * 1.7 - .7) * wd; let lx, lz, nx, nz; if (a > 0) { lx = cx - s * a; lz = dz + .16; nx = 0; nz = 1; } else { lx = cx + s * .16; lz = dz + a; nx = s; nz = 0; }
    const [x, z] = P2(lx, lz), k = Math.sin(f.ry), q = Math.cos(f.ry); IVY.leaf(x, f.y + y, z, nx * q + nz * k, .35, -nx * k + nz * q, .2 + rnd() * .12, ivyC[i % 4], .3, .4); }
}
function bush(x, y, z, s) { bushes.push([x, y + s * .35, z, s]); }
export function house(x, ze, o = {}) {
  const w = o.w || 8, d = o.d || 7, n = o.n || 2, fh = 3.3, wall = o.wall || pick(C.walls), roof = o.roof || pick(C.roofs), f = frame(x, ze, o.turn || 0), H = n * fh + .5;
  S.box(w + .5, 7, d + .5, 0, -6.4, 0, C.stone); S.box(w, H, d, 0, 0, 0, wall);
  for (let k = 1; k < n; k++) S.box(w + .35, .25, d + .35, 0, k * fh + .25, 0, C.trim);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) S.box(.5, H, .5, sx * w / 2, 0, sz * d / 2, C.trim);
  const c = Math.max(2, Math.round(w / 2.5));
  for (let k = 0; k < n; k++) for (let i = 0; i < c; i++) {
    const wx = (i - (c - 1) / 2) * (w / c);
    if (!(k === 0 && i === Math.floor(c / 2))) win(wx, k * fh + 1.2, d / 2 + .05, 0);
    win(wx, k * fh + 1.2, -d / 2 - .05, Math.PI);
    if (i < 2) { win(w / 2 + .05, k * fh + 1.2, (i - .5) * d * .45, Math.PI / 2); win(-w / 2 - .05, k * fh + 1.2, (i - .5) * d * .45, -Math.PI / 2); }
  }
  const base = o.stone ?? rnd() < .55; if (base) S.box(w + .13, fh + .2, d + .13, 0, 0, 0, C.stone);
  if (n > 1 && (o.timber ?? rnd() < .42)) for (let k = 1; k < n; k++) { const y0 = k * fh + .5, th = fh - .25;
    for (const sz of [-1, 1]) { for (let i = 0; i <= c; i++) S.box(.24, th, .2, (i - c / 2) * (w / c), y0, sz * (d / 2 + .02), C.beam); S.box(w, .2, .2, 0, y0 + .35, sz * (d / 2 + .01), C.beam); for (const q of [-1, 1]) S.box(.18, th * .5, .16, q * (w / 2 - w / c * .22), y0 + th * .02, sz * (d / 2 + .01), C.beam, 0, q * .5); }
    for (const sx of [-1, 1]) for (let i = 0; i <= 3; i++) S.box(.2, th, .24, sx * (w / 2 + .02), y0, (i / 3 - .5) * d, C.beam); }
  const dx = (Math.floor(c / 2) - (c - 1) / 2) * (w / c);
  S.box(1.7, 2.7, .2, dx, .1, d / 2 + .05, C.trim); S.box(1.25, 2.35, .16, dx, .1, d / 2 + .12, pick([C.teal, C.coral, C.navy])); S.box(2.2, .3, 1.1, dx, 0, d / 2 + .5, C.stone);
  S.ball(.09, dx + .4, 1.2, d / 2 + .24, C.brass, 1, 0);
  if (o.shop) awning(w * .9, 0, 2.95, d / 2 + .1, o.shop, C.trim);
  if (n > 1 && !o.shop) { S.box(3.2, .2, 1.2, dx, fh + .45, d / 2 + .6, C.trim); for (let i = 0; i <= 6; i++) S.box(.07, .85, .07, dx - 1.5 + i * .5, fh + .6, d / 2 + 1.1, C.iron); S.box(3.2, .1, .12, dx, fh + 1.4, d / 2 + 1.1, C.brass); }
  for (let i = 0; i < c; i++) { const bx = (i - (c - 1) / 2) * (w / c); const by = fh * (n - 1); if (n === 1) continue; S.box(1.5, .3, .42, bx, by + .72, d / 2 + .42, C.copper); for (let q = -2; q <= 2; q++) S.ball(.2, bx + q * .3, by + 1.12, d / 2 + .45, q % 2 ? pick(['#b8453f', '#d8b04a', '#e8e0d0']) : '#5b7a3c', 1, 0); }
  mansard(w, d, H, roof); for (const s of [-1, 1]) dormer(s * w * .22, H + .75, d / 2 - .1, 0, roof);
  const cx = -w * .34; S.cyl(.38, .42, 3.4, cx, H + 1, -d * .2, C.copper, 8); S.cyl(.55, .42, .5, cx, H + 4.3, -d * .2, C.brass, 8); if (rnd() > .35) smoke(f, cx, H + 5, -d * .2);
  if (o.pipe) { S.cyl(.18, .18, H, w / 2 + .4, 0, d * .32, C.brass); S.add(new THREE.TorusGeometry(.45, .1, 5, 10), C.coral, w / 2 + .4, 2, d * .32 + .25); }
  if (o.gear) gear(f, w * .3, H - 1.2, d / 2 + .45, 1.1, .5);
  if (o.turret) { const tx = o.turret * w / 2, tz = d / 2; S.cyl(1.5, 1.5, H + 2, tx, 0, tz, wall, 10); S.cyl(1.75, 1.75, .35, tx, H + 2, tz, C.trim, 10); onion(tx, H + 2.3, tz, 1.55, roof); for (let k = 0; k < n; k++) win(tx, k * fh + 1.2, tz + 1.5, 0, .8); solid(...local(x, f.z, f.ry, tx, tz), 1.5, 1.5, f.ry, f.y + H + 4); }
  end(); solid(x, f.z, w / 2 + .3, d / 2 + .3, f.ry, f.y + H + 3); const P2 = (a, b) => local(x, f.z, f.ry, a, b); for (const s of [-1, 1]) if (rnd() < .62) ivy(P2, f, s * w / 2, d / 2, H * (.45 + rnd() * .5), s, w * .3); for (let i = 0; i < 7; i++) { const a = (rnd() - .5) * w; if (Math.abs(a - dx) < 1.6) continue; const [bx, bz] = P2(a, d / 2 + .75); bush(bx, height(bx, bz), bz, .4 + rnd() * .35); } for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const [bx, bz] = P2(s * (w / 2 + .7), (rnd() - .5) * d); if (!isPath(bx, bz)) bush(bx, height(bx, bz), bz, .45 + rnd() * .45); } return f;
}
function clockTower(x, ze) {
  const f = frame(x, ze);
  S.box(8, 8, 8, 0, -6, 0, C.stone); S.box(6.4, 21, 6.4, 0, 0, 0, C.walls[1]);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { S.box(.9, 22, .9, sx * 3.1, 0, sz * 3.1, C.trim); onion(sx * 3.1, 22, sz * 3.1, .6, C.verdi); }
  for (const y of [5, 10, 14, 21]) S.box(7.4, .5, 7.4, 0, y, 0, C.trim);
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2, s = Math.sin(a), c = Math.cos(a);
    win(s * 3.25, 6.2, c * 3.25, a, 1.3, 2.4); win(s * 3.25, 11, c * 3.25, a, 1.3, 1.8);
    S.push(0, 17.8, 0, a); G.push(0, 17.8, 0, a);
    S.add(new THREE.CylinderGeometry(2.5, 2.5, .5, 20), C.brass, 0, 0, 3.3, Math.PI / 2); G.add(new THREE.CylinderGeometry(2.1, 2.1, .2, 20), '#efe6cf', 0, 0, 3.55, Math.PI / 2);
    for (let k = 0; k < 12; k++) S.box(.14, .4, .1, Math.sin(k * Math.PI / 6) * 1.75, Math.cos(k * Math.PI / 6) * 1.75 - .2, 3.68, C.navy, 0, -k * Math.PI / 6);
    S.box(.2, 1.1, .1, .42, 0, 3.74, C.navy, 0, -1); S.box(.14, 1.6, .1, -.3, 0, 3.76, C.navy, 0, .35); S.pop(); G.pop(); }
  S.box(3, 3.6, .3, 0, 0, 3.2, C.trim); S.box(2.2, 3.1, .3, 0, 0, 3.3, C.teal);
  mansard(6.8, 6.8, 21.4, C.verdi, 4); S.cyl(1.5, 1.5, 2.6, 0, 26, 0, C.trim, 8); onion(0, 28.6, 0, 1.7, C.verdi); S.cyl(.06, .1, 3, 0, 32.6, 0, C.brass, 5);
  gear(f, -4.1, 8, 3.6, 1.7, .35); gear(f, -4.4, 5.4, 3.7, 1.05, -.55); end(); solid(x, f.z, 3.8 * SC, 3.8 * SC, f.ry, f.y + 25 * SC); smoke(f, 4.2, 9, -3); S.push(...[f.x, f.y, f.z]); S.pop();
}
function glassHouse(x, ze) {
  const f = frame(x, ze); S.box(17, 7, 9, 0, -6.2, 0, C.stone);
  const rib = (r, L, x0, y0) => { for (let i = 0; i <= L; i += 2) S.add(new THREE.TorusGeometry(r, .11, 4, 12, Math.PI), C.trim, x0 - L / 2 + i, y0, 0, 0, Math.PI / 2); };
  glassParts.push({ m: S.m.clone() });
  for (let i = 0; i <= 8; i++) for (const s of [-1, 1]) S.box(.16, 3, .16, -8 + i * 2, .8, s * 4, C.trim);
  for (const s of [-1, 1]) { S.box(16.3, .2, .2, 0, 3.8, s * 4, C.brass); S.box(16.3, .5, .3, 0, .6, s * 4, C.trim); }
  rib(4, 16, 0, 3.8); S.box(16.3, .2, .2, 0, 7.75, 0, C.brass);
  for (let i = 0; i < 9; i++) { const px = -7 + i * 1.75, pz = (i % 2 ? 1 : -1) * 1.6; S.cyl(.12, .2, 2.6, px, .7, pz, C.wood, 5); for (let k = 0; k < 6; k++) S.add(new THREE.ConeGeometry(.35, 2, 4), pick(['#5d7f3e', '#6f8f45', '#4c6b38']), px + Math.cos(k) * .7, 3.4, pz + Math.sin(k) * .7, Math.sin(k) * 1.2, 0, -Math.cos(k) * 1.2); S.ball(.5, px + .6, 1.1, pz + .9, pick(['#a34a44', '#c79a48', '#6f8f45']), .8, 0); }
  onion(0, 7.7, 0, 1.3, C.verdi); end(); solid(x, f.z, 8.5 * SC, 4.4 * SC, f.ry, f.y + 7 * SC);
}
export const glassParts = [];
function observatory(x, ze) {
  const f = frame(x, ze); S.cyl(7.4, 7.8, 7, 0, -6, 0, C.stone, 16); S.cyl(6, 6, 7, 0, 0, 0, C.walls[4], 16); S.cyl(6.6, 6.6, .5, 0, 7, 0, C.trim, 16);
  for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283; if (i) win(Math.sin(a) * 5.98, 2, Math.cos(a) * 5.98, a, 1.1, 2.6); S.push(Math.sin(a + .31) * 6.15, 0, Math.cos(a + .31) * 6.15, a); S.cyl(.28, .33, 7, 0, 0, 0, C.trim, 6); S.pop(); }
  S.box(2.2, 3.4, .6, 0, 0, 5.9, C.trim); S.box(1.5, 2.9, .6, 0, 0, 6.05, C.navy);
  S.add(new THREE.SphereGeometry(5.7, 14, 7, 0, 6.283, 0, Math.PI / 2), C.navy, 0, 7.4, 0); for (let i = 0; i < 7; i++) S.add(new THREE.TorusGeometry(5.72, .1, 4, 14, Math.PI), C.brass, 0, 7.4, 0, 0, i * Math.PI / 7);
  S.add(new THREE.CylinderGeometry(.85, 1.15, 7.5, 10), C.brass, 0, 12.5, 4, .85); S.add(new THREE.CylinderGeometry(1.05, 1.05, .7, 10), C.copper, 0, 14.9, 6.7, .85);
  gear(f, 5.2, 9, 4.6, 1.5, .3); end(); solid(x, f.z, 5.5 * SC, 5.5 * SC, f.ry, f.y + 12 * SC);
}
function hotel(x, ze) {
  house(x, ze, { w: 18, d: 9, n: 4, wall: C.walls[0], roof: C.verdi });
  const f = frame(x, ze); for (const s of [-1, 1]) { S.cyl(2.3, 2.3, 18, s * 9, -2, 4, C.walls[0], 12); S.cyl(2.7, 2.7, .5, s * 9, 16, 4, C.trim, 12); onion(s * 9, 16.4, 4, 2.4, C.verdi); for (let k = 0; k < 4; k++) win(s * 9, 1.4 + k * 3.7, 6.32, 0, 1, 1.7); solid(...local(x, f.z, f.ry, s * 9, 4), 2.1, 2.1, f.ry, f.y + 18); }
  S.add(new THREE.SphereGeometry(2.8, 12, 6, 0, 6.283, 0, Math.PI / 2), C.brass, 0, 17, 0); S.cyl(2.8, 2.9, 1.4, 0, 15.6, 0, C.trim, 12); S.cyl(.06, .1, 4, 0, 19.8, 0, C.brass, 5);
  S.box(9, .3, 3, 0, 3.9, 6, C.verdi); for (const s of [-4, -1.5, 1.5, 4]) S.cyl(.13, .18, 3.9, s, 0, 7.2, C.brass, 6); gear(f, 0, 12.6, 5.1, 1.3, .4); end();
}
function lantern(x, z, y = height(x, z)) { S.cyl(.1, .22, 3, x, y, z, C.iron, 6); S.cyl(.32, .1, .3, x, y + 2.9, z, C.brass, 6); G.cyl(.27, .22, .55, x, y + 3.2, z, '#f0dfb0', 6); S.add(new THREE.ConeGeometry(.42, .4, 6), C.verdi, x, y + 3.95, z); }
function fountain(x, ze) { const f = frame(x, ze); S.cyl(3.6, 3.8, .8, 0, 0, 0, C.trim, 14); S.cyl(3.2, 3.2, .1, 0, .75, 0, '#4f7675', 14); S.cyl(.4, .7, 2, 0, .4, 0, C.brass, 8); S.cyl(1.5, .5, .4, 0, 2.3, 0, C.trim, 10); S.cyl(1.3, 1.3, .06, 0, 2.7, 0, '#6f9896', 10); S.ball(.45, 0, 3.4, 0, C.brass); gear(f, 0, 4.4, -.1, .9, .8); end(); solid(x, f.z, 3.1 * SC, 3.1 * SC, f.ry, f.y + SC); }
function bandstand(x, ze) { const f = frame(x, ze); S.cyl(4.2, 4.4, .5, 0, 0, 0, C.stone, 8); for (let i = 0; i < 8; i++) { const a = (i + .5) / 8 * 6.283; S.cyl(.12, .15, 3.6, Math.sin(a) * 3.7, .5, Math.cos(a) * 3.7, C.trim, 6); S.ball(.22, Math.sin(a) * 3.7, 4, Math.cos(a) * 3.7, C.brass, 1, 0); } S.add(new THREE.ConeGeometry(4.7, 1.9, 8), C.coral, 0, 5, 0); S.cyl(4.6, 4.6, .3, 0, 3.9, 0, C.trim, 8); onion(0, 5.7, 0, .7, C.brass); end(); decks.push({ x, z: f.z, r: 4.2 * SC, y: f.y + .5 * SC }); }
function table(x, ze, col) { const f = frame(x, ze); S.cyl(.75, .75, .1, 0, .95, 0, C.trim, 10); S.cyl(.07, .25, 1, 0, 0, 0, C.iron, 5); S.cyl(.05, .05, 3, 0, 0, 0, C.wood, 5); for (let i = 0; i < 8; i++) S.add(new THREE.ConeGeometry(1.8, .75, 2, 1, false, i * Math.PI / 4, Math.PI / 4), i % 2 ? col : C.trim, 0, 3, 0); for (const s of [-1, 1]) { S.box(.55, .1, .55, s * 1.25, .55, 0, C.verdi); S.box(.08, .8, .55, s * 1.5, .6, 0, C.verdi); S.box(.4, .55, .4, s * 1.25, 0, 0, C.iron); } S.cyl(.12, .09, .16, .3, 1.05, .2, '#e6dfd0', 6); end(); }
function flags(x0, z0, x1, z1, y0, y1) { const n = 14, cs = ['#a8503c', '#c9a357', '#5f8078', '#e6dfd0', '#7d8a94']; const ry = -Math.atan2(z1 - z0, x1 - x0); for (let i = 0; i < n; i++) { const t = (i + .5) / n, y = lerp(y0, y1, t) - Math.sin(t * Math.PI) * .8; S.add(new THREE.ConeGeometry(.33, .8, 3), cs[i % 5], lerp(x0, x1, t), y - .4, lerp(z0, z1, t), Math.PI, ry, 0, 1, 1, .15); S.box(Math.hypot(x1 - x0, z1 - z0) / n, .04, .04, lerp(x0, x1, t), y, lerp(z0, z1, t), C.wood, ry); } }
function tree(x, z, y, k) { trees.push([x, y - .15, z, .8 + rnd() * .7, k, rnd() * 6]); }

const scaled = (k, fn, y = null) => { SC = k; FY = y; fn(); SC = 1; FY = null; };
const R0 = [C.roofs[0], C.roofs[1], C.roofs[1], C.roofs[2], C.roofs[3], '#a58449'];
function gable(W, D, y, col, k = 1.2, wall = C.walls[0]) {     // Satteldach, First entlang x
  const sp = D / 2 + .55, rise = sp * k, L = Math.hypot(sp, rise), t = Math.atan2(sp, rise);
  for (const s of [-1, 1]) { S.add(BX, col, 0, y + rise / 2 + .1, s * sp / 2, -s * t, 0, 0, W + 1, L, .2); S.add(BX, col, 0, y - .16, s * (sp + .3), -s * (t + .32), 0, 0, W + 1.1, .95, .16);
    for (const q of [-1, 1]) S.add(BX, C.beam, q * (W / 2 + .46), y + rise / 2 + .02, s * sp / 2, -s * t, 0, 0, .16, L, .3); }
  S.box(W + 1.1, .22, .34, 0, y + rise + .04, 0, C.beam);
  const sh = new THREE.Shape(); sh.moveTo(-D / 2, 0); sh.lineTo(D / 2, 0); sh.lineTo(0, rise * .93); S.add(new THREE.ExtrudeGeometry(sh, { depth: W, bevelEnabled: false }), wall, -W / 2, y, 0, 0, Math.PI / 2, 0);
  for (const q of [-1, 1]) { const x = q * (W / 2 + .03); S.box(.14, rise * .86, .2, x, y, 0, C.beam); S.box(.14, .2, D, x, y, 0, C.beam); S.box(.14, .18, D * .5, x, y + rise * .45, 0, C.beam); }
  return rise;
}
const BX = new THREE.BoxGeometry(1, 1, 1);
export const hs = [];                                          // belegte Volumen
export function cottage(x, y, z, ry, o = {}) {
  const w = o.w, d = o.d, n = o.n, fh = 2.75, H = n * fh, wall = o.wall || pick(C.walls), roof = o.roof || pick(R0), f = { x, y, z, ry };
  S.push(x, y, z, ry); G.push(x, y, z, ry); if (rnd() < .75) S.box(w, fh, d, 0, 0, 0, C.stone); else S.box(w, fh, d, 0, 0, 0, wall);
  if (o.hang) { const g = new THREE.CylinderGeometry(.7071, .32, 1, 4, 1); g.rotateY(Math.PI / 4); S.add(g, C.stone, 0, -1.6, -.4, 0, 0, 0, w, 3.2, d); S.box(w + .5, .28, d + .5, 0, -.2, 0, C.beam); for (const s of [-1, 0, 1]) S.add(BX, C.beam, s * w * .42, -1.9, d * .12, .72, 0, 0, .24, 5, .24); }
  else S.box(w + .3, 5, d + .3, 0, -4.8, 0, C.stone);
  let ww = w, dd = d; const c = Math.max(2, Math.round(w / 2));
  for (let k = 1; k < n; k++) { ww += .5; dd += .4; const y0 = k * fh; S.box(ww, fh, dd, 0, y0, 0, wall);
    S.box(ww + .12, .24, dd + .12, 0, y0 - .06, 0, C.beam); for (let i = 0; i <= c * 2; i++) S.box(.18, .2, dd + .5, (i / (c * 2) - .5) * (ww - .2), y0 - .24, 0, C.beam);
    for (const s of [-1, 1]) { const Z = s * (dd / 2 + .03), X = s * (ww / 2 + .03); for (let i = 0; i <= c; i++) S.box(.22, fh, .14, (i / c - .5) * (ww - .16), y0, Z, C.beam); S.box(ww, .16, .13, 0, y0 + .95, Z, C.beam); S.box(ww, .2, .14, 0, y0 + fh - .2, Z, C.beam);
      for (const q of [-1, 1]) { S.box(.15, 1.05, .12, q * (ww / 2 - .42), y0 + .02, Z, C.beam, 0, q * .62); S.add(BX, C.beam, X, y0 + fh / 2, q * dd * .3, q * .5, 0, 0, .12, fh * .95, .16); }
      for (let i = 0; i <= 2; i++) S.box(.14, fh, .2, X, y0, (i / 2 - .5) * (dd - .16), C.beam); S.box(.13, .16, dd, X, y0 + .95, 0, C.beam); } }
  for (let k = 0; k < n; k++) for (let i = 0; i < c; i++) { const kw = w + k * .5, kd = d + k * .4, wx = (i + .5) / c * kw - kw / 2; if (k || i !== (o.door ?? 0)) { win(wx, k * fh + 1.05, kd / 2 + .06, 0, .72, k ? 1.15 : 1, !k); if (k && rnd() < .55) { S.box(1.1, .24, .34, wx, k * fh + .72, kd / 2 + .3, C.wood); for (let q = -1; q <= 1; q++) S.ball(.17, wx + q * .33, k * fh + 1.02, kd / 2 + .32, q ? pick(['#b8453f', '#d8b04a', '#e8e0d0']) : '#5b7a3c', 1, 0); } } if (i < 1) for (const s of [-1, 1]) win(s * (kw / 2 + .06), k * fh + 1.05, dd * .02, s * Math.PI / 2, .68, 1.05, !k); }
  const dx = ((o.door ?? 0) + .5) / c * w - w / 2; S.box(1.35, 2.25, .2, dx, 0, d / 2 + .02, C.beam); S.box(1, 2, .16, dx, 0, d / 2 + .1, pick([C.wood, C.teal, C.coral, C.navy])); S.box(1.5, .16, .9, dx, -.02, d / 2 + .4, C.stone);
  if (o.shop) awning(w * .8, 0, 2.5, d / 2 + .1, o.shop, C.trim); if (o.balc) { S.box(ww + .2, .16, 1.5, 0, H - fh, dd / 2 + .7, C.wood); for (let i = 0; i <= 6; i++) S.box(.1, .95, .1, (i / 6 - .5) * ww, H - fh, dd / 2 + 1.38, C.beam); S.box(ww + .2, .12, .14, 0, H - fh + .9, dd / 2 + 1.38, C.beam); for (const s of [-1, 1]) S.add(BX, C.beam, s * ww * .42, H - fh - .7, dd / 2 + .6, .8, 0, 0, .16, 1.9, .16); }
  const gf = o.gable ?? rnd() < .55; let rise; if (gf) { S.push(0, 0, 0, Math.PI / 2); rise = gable(dd, ww, H, roof, o.k || 1.25 + rnd() * .35, wall); S.pop(); win(0, H + .75, dd / 2 + .12, 0, .55, .75, true); } else { rise = gable(ww, dd, H, roof, o.k || 1.2 + rnd() * .3, wall); S.push(ww * .2 * (rnd() < .5 ? 1 : -1), 0, dd * .16, Math.PI / 2); gable(dd * .62, 1.7, H + .55, roof, 1.15, wall); S.pop(); }
  const chx = -ww * .3, chz = -dd * .22; S.box(.7, rise + 1, .7, chx, H, chz, C.stone); S.box(.9, .22, .9, chx, H + rise + .9, chz, C.trim); S.cyl(.17, .2, .55, chx, H + rise + 1.1, chz, C.copper); if (rnd() < .5) smoke(f, chx, H + rise + 1.8, chz);
  if (o.turret) { const tx = o.turret * w / 2, tz = d / 2; S.cyl(1.25, 1.25, H * .75 + 1, tx, H * .25, tz, wall, 12); S.add(new THREE.ConeGeometry(1.25, 2, 12), C.stone, tx, H * .25 - 1, tz, Math.PI); S.cyl(1.4, 1.4, .25, tx, H + 1, tz, C.beam, 12); S.add(new THREE.ConeGeometry(1.65, 4.2, 12), roof, tx, H + 3.3, tz); S.cyl(.04, .07, 1.2, tx, H + 5.2, tz, C.brass, 5); win(tx, H * .55, tz + 1.24, 0, .6, 1.2); }
  if (o.gear) gear(f, w * .5 - .3, fh * .62 + (n > 1 ? 0 : 1), d / 2 + .5, .85, .5); if (o.pipe || rnd() < .25) { S.cyl(.13, .13, H, ww / 2 + .25, 0, d * .28, C.copper); S.cyl(.2, .2, .2, ww / 2 + .25, H * .5, d * .28, C.brass); }
  S.pop(); G.pop(); solid(x, z, ww / 2 + .15, dd / 2 + .15, ry, y + H + rise * .55, y - (o.hang ? 3 : 1.4)); hs.push({ x, y, z, R: Math.max(ww, dd) * .62, lo: y - 3, hi: y + H + rise + 1, ry, w, d, ww, dd });
  const P2 = (a, b) => local(x, z, ry, a, b); for (const s of [-1, 1]) if (rnd() < .5) ivy(P2, f, s * w / 2, d / 2, H * (.55 + rnd() * .45), s, w * .34); if (o.hang && rnd() < .6) for (let q = 0; q < 70; q++) { const t = rnd(), [ix, iz] = P2((rnd() - .5) * w, d / 2 + .3); IVY.leaf(ix, y - .1 - t * t * 3.5, iz, Math.sin(ry), .3, Math.cos(ry), .2 + rnd() * .1, ivyC[q % 4], .35, .7); }
  return f;
}
const wayHit = (x, z, R, lo, hi) => { let hit = false; wayDist(x, z, (d, y, w) => { if (d < R + w.w / 2 && y > lo && y < hi) hit = true; }); return hit; };
const houseHit = (x, z, R, lo, hi, gap = .2) => hs.some(h => Math.hypot(h.x - x, h.z - z) < h.R + R + gap && h.lo < hi && h.hi > lo);
function spire(x, y, z, r, h, wall, roof, rh, n = 12) { S.push(x, y, z); G.push(x, y, z); S.cyl(r, r * 1.08, h + 4, 0, -4, 0, wall, n); S.cyl(r * 1.22, r, .9, 0, h - .6, 0, C.trim, n); for (let i = 0; i < 8; i++) { const a = i * .785; S.box(.5, .8, .4, Math.sin(a) * r * 1.12, h + .25, Math.cos(a) * r * 1.12, C.trim, a); } S.add(new THREE.ConeGeometry(r * 1.12, rh, n), roof, 0, h + .3 + rh / 2, 0); S.cyl(.05, .1, 1.8, 0, h + rh, 0, C.brass, 5); S.ball(.2, 0, h + rh + .4, 0, C.brass);
  for (let k = 0; k < Math.floor(h / 6); k++) for (const a of [0, 1.57, -1.57]) win(Math.sin(a) * r * 1.02, 3 + k * 6, Math.cos(a) * r * 1.02, a, .7, 2); S.pop(); G.pop(); solid(x, z, r, r, 0, y + h + rh * .3); }
function castle(l) {
  const { x, y, z } = l, W = C.walls[2], Q = C.stone, B = C.roofs[3]; const bx = (dx, dz, w, h, d, n) => { S.push(x + dx, y, z + dz); G.push(x + dx, y, z + dz); S.box(w, h + 3, d, 0, -3, 0, W); S.box(w + .5, 2.4, d + .5, 0, -1, 0, Q); for (let i = 0; i <= n; i++) S.box(.7, h, .9, (i / n - .5) * w, 0, d / 2 + .2, C.trim); for (let i = 0; i < n; i++) { win(((i + .5) / n - .5) * w, 3, d / 2 + .06, 0, 1.2, h * .5); win(((i + .5) / n - .5) * w, 3, -d / 2 - .06, Math.PI, 1.2, h * .5); } const rise = gable(w, d, h, B, 1.5, W); S.pop(); G.pop(); solid(x + dx, z + dz, w / 2 + .3, d / 2 + .4, 0, y + h + rise * .5); };
  bx(0, -6, 15, 13, 8, 5); bx(-10.5, -4, 6, 8, 6, 2); bx(10.5, -4, 6, 8, 6, 2);
  spire(x, y, z - 8, 3.3, 30, W, B, 12, 14); spire(x - 7.6, y, z - 2, 1.9, 19, W, B, 8); spire(x + 7.6, y, z - 2, 1.9, 19, W, B, 8); spire(x - 13.8, y, z - 1.5, 1.7, 12, W, B, 6.5); spire(x + 13.8, y, z - 1.5, 1.7, 12, W, B, 6.5); spire(x - 5.2, y, z - 11, 1.6, 23, W, B, 7.5); spire(x + 5.6, y, z - 11, 1.6, 25, W, B, 8);
  S.push(x, y, z - 1.9); G.push(x, y, z - 1.9); S.box(4.4, 6.4, 1.2, 0, 0, 0, C.trim); S.box(2.4, 4, 1.3, 0, 0, .05, C.wood); S.add(new THREE.CylinderGeometry(1.2, 1.2, 1.3, 14, 1, false, Math.PI / 2, Math.PI), C.wood, 0, 4, .05, Math.PI / 2); G.add(new THREE.CylinderGeometry(2, 2, .3, 24), C.glass, 0, 9.6, -.2, Math.PI / 2); for (let i = 0; i < 6; i++) S.box(.16, 4, .3, 0, 7.6, 0, C.trim, 0, 0); S.add(new THREE.TorusGeometry(2.05, .22, 6, 24), C.trim, 0, 9.6, 0); S.pop(); G.pop(); spinners.push({ x, y: y + 9.6, z: z - 1.65, ry: 0, r: 1.5, v: .2 });
}
function windmill(x, z, y, ry, r = 5.6, h = 11) { S.push(x, y, z, ry); G.push(x, y, z, ry); S.cyl(1.9, 2.6, h + 4, 0, -4, 0, C.walls[2], 12); S.cyl(2.75, 2.9, 2.4, 0, -.6, 0, C.stone, 12); for (let i = 0; i < 6; i++) { const a = i * 1.047; S.add(BX, C.beam, Math.sin(a) * 2.3, h * .62, Math.cos(a) * 2.3, -.07, a, 0, .2, h * .7, .16); } S.cyl(2.5, 2.3, .35, 0, h, 0, C.beam, 12); S.add(new THREE.ConeGeometry(2.7, 3.6, 12), C.roofs[1], 0, h + 2.1, 0); win(0, 4.6, 2.3, 0, .8, 1.2); S.box(1.2, 2.2, .3, 0, 0, 2.62, C.wood); S.add(new THREE.CylinderGeometry(.3, .3, 3, 10), C.brass, 0, h + .6, 2.4, Math.PI / 2); S.pop(); G.pop(); solid(x, z, 2.3, 2.3, ry, y + h + 2); const [a, b] = local(x, z, ry, 0, 4); spinners.push({ x: a, y: y + h + .6, z: b, ry, r, v: .45, sail: 1 }); hs.push({ x, y, z, R: 2.9, lo: y - 3, hi: y + h + 5 }); }
function drawWay(w) {
  const P = w.pts, stone = w.kind === 'stone', br = w.bridge; let acc = 0;
  if (w.kind === 'arch') { const a = P[1], b = P[P.length - 2], L = Math.hypot(b[0] - a[0], b[2] - a[2]), ry = -Math.atan2(b[2] - a[2], b[0] - a[0]); S.push((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, ry); const N = 3, sp = L / N; for (let i = 0; i < N; i++) { const sh = new THREE.Shape(), h = sp / 2; sh.moveTo(-h, .7); sh.lineTo(h, .7); sh.lineTo(h, -16 - (i === N - 1 ? 0 : 14)); sh.lineTo(h - .9, -16 - (i === N - 1 ? 0 : 14)); sh.lineTo(h - .9, -6); sh.absarc(0, -6, h - .9, 0, Math.PI, false); sh.lineTo(-h + .9, -16 - (i ? 14 : 0)); sh.lineTo(-h, -16 - (i ? 14 : 0)); S.add(new THREE.ExtrudeGeometry(sh, { depth: w.w, bevelEnabled: false, curveSegments: 12 }), C.stone, (i - (N - 1) / 2) * sp, -.45, -w.w / 2); } S.pop(); }
  for (let i = 0; i < P.length - 1; i++) { const [ax, ay, az] = P[i], [bx, by, bz] = P[i + 1], L = Math.hypot(bx - ax, bz - az); if (L < .05) continue; const ry = -Math.atan2(bz - az, bx - ax), n = br ? Math.max(1, Math.round(L / .36)) : Math.max(1, Math.round(L / .5)), nx = Math.sin(ry), nz = Math.cos(ry);
    for (let k = 0; k < n; k++) { const t = (k + .5) / n, x = lerp(ax, bx, t), y = lerp(ay, by, t), z = lerp(az, bz, t); if (w.kind === 'arch') S.box(L / n + .04, .4, w.w, x, y - .38, z, k % 2 ? C.stone : C.stone2, ry); else if (stone) S.box(L / n + .1, .42, w.w + (k % 2) * .08, x, y - .4, z, k % 2 ? C.stone : C.stone2, ry); else S.box(L / n * (br ? .84 : 1.05), .12, w.w + (rnd() - .5) * .22, x, y - .12, z, C.wood, ry + (rnd() - .5) * .05); }
    const mx = (ax + bx) / 2, mz = (az + bz) / 2, my = (ay + by) / 2, g = height(mx, mz), gap = my - g, tilt = Math.atan2(by - ay, L);
    if (!stone && w.kind !== 'arch') for (const s of [-1, 1]) S.add(BX, C.beam, mx + nx * s * w.w * .4, my - .25, mz + nz * s * w.w * .4, 0, 0, 0, .001, .001, .001), S.push(mx + nx * s * w.w * .4, my - .24, mz + nz * s * w.w * .4, ry), S.box(Math.hypot(L, by - ay) + .1, .24, .18, 0, -.1, 0, C.beam, 0, tilt), S.pop();
    acc += L; const sd = az + nz < az - nz ? -1 : 1; const both = br || Math.abs(bx - ax) < Math.abs(bz - az);
    for (const s of both ? [-1, 1] : [Math.sign(nz) || 1]) { const ex = nx * s * (w.w / 2 - .08), ez = nz * s * (w.w / 2 - .08), post = w.kind === 'arch' ? C.stone : C.beam; const hh = w.kind === 'arch' ? .8 : 1; S.box(.14 + (w.kind === 'arch' ? .3 : 0), hh, .14 + (w.kind === 'arch' ? .3 : 0), ax + ex, ay, az + ez, post, ry); S.push(mx + ex, my + hh - .06, mz + ez, ry); S.box(Math.hypot(L, by - ay) + .06, w.kind === 'rope' ? .06 : .11, w.kind === 'arch' ? .4 : .1, 0, 0, 0, w.kind === 'arch' ? C.trim : w.kind === 'rope' ? '#b6a37e' : C.beam, 0, tilt); if (w.kind !== 'arch') S.box(Math.hypot(L, by - ay), .05, .05, 0, -.42, 0, w.kind === 'rope' ? '#b6a37e' : C.beam, 0, tilt); S.pop(); }
    if (!br && gap > .6) { if (stone && gap < 5) S.box(L + .1, gap + .4, w.w * .92, mx, g - .3, mz, C.stone, ry); else { for (const s of [-1, 1]) { const px = mx + nx * s * w.w * .38, pz = mz + nz * s * w.w * .38, hg = my - height(px, pz); if (hg > .3 && hg < 9) S.box(.2, hg + .3, .2, px, my - hg - .4, pz, C.beam, ry); } S.add(BX, C.beam, mx, my - 1.5, mz - .9, .85, 0, 0, .2, 3.6, .2); } }
    if (br && w.kind === 'bridge' && i > 0 && i < P.length - 2 && (i === 1 || i === P.length - 3)) S.box(.22, 2.6, .22, mx, my - 2.7, mz, C.beam, ry, (i === 1 ? 1 : -1) * .8);
    if (acc > 9) { acc = 0; const s = Math.sign(nz) || 1; post(ax + nx * s * (w.w / 2 - .08), ay, az + nz * s * (w.w / 2 - .08)); } }
}
function post(x, y, z) { S.box(.14, 2.3, .14, x, y, z, C.beam); S.box(.5, .08, .08, x + .2, y + 2.2, z, C.iron); G.cyl(.15, .12, .34, x + .4, y + 1.74, z, '#f0dfb0', 6); S.add(new THREE.ConeGeometry(.24, .22, 6), C.iron, x + .4, y + 2.18, z); }
function rim(l) { const n = Math.round(l.r * 6.283 / 1.5); for (let i = 0; i < n; i++) { const a = i / n * 6.283, b = (i + 1) / n * 6.283, r = l.r - .55, X = l.x + Math.cos(a) * r, Z = l.z + Math.sin(a) * r, X2 = l.x + Math.cos(b) * r, Z2 = l.z + Math.sin(b) * r, mx = (X + X2) / 2, mz = (Z + Z2) / 2; if (height(l.x + Math.cos((a + b) / 2) * (l.r + 2.6), l.z + Math.sin((a + b) / 2) * (l.r + 2.6)) > l.y - 1.2 || wayHit(mx, mz, .7, l.y - 1.4, l.y + 2) || houseHit(mx, mz, -.6, l.y, l.y + 2, 0)) continue; const ry = -Math.atan2(Z2 - Z, X2 - X), st = l.flat; S.box(st ? .36 : .16, 1, st ? .36 : .16, X, l.y - .06, Z, st ? C.trim : C.beam, ry); S.box(1.6, st ? .18 : .12, st ? .32 : .12, mx, l.y + .84, mz, st ? C.trim : C.beam, ry); if (st) for (const t of [.33, .66]) S.box(.14, .85, .14, lerp(X, X2, t), l.y, lerp(Z, Z2, t), C.trim); else S.box(1.5, .09, .08, mx, l.y + .42, mz, C.beam, ry); } }
function arcade(l, h) { const st = 3.9 / l.r; for (let a = Math.PI / 2 - Math.floor(1.45 / st) * st; a < Math.PI / 2 + 1.5; a += st) { const x = l.x + Math.cos(a) * (l.r + .5), z = l.z + Math.sin(a) * (l.r + .5); if (inCleft(x, z) || wayHit(x, z, 1.6, l.y - h, l.y - .5)) continue; const ry = Math.PI / 2 - a; S.push(x, l.y - h - .1, z, ry); S.box(4.05, h, 2.4, 0, 0, -1, C.stone); S.box(4.2, .4, 2.7, 0, h - .35, -1, C.trim); S.box(.75, h - .3, .5, 2, 0, .3, C.trim); S.box(2.3, h * .5, .1, 0, h * .12, .22, '#3d3933'); S.add(new THREE.CylinderGeometry(1.15, 1.15, .1, 12, 1, false, Math.PI / 2, Math.PI), '#3d3933', 0, h * .62, .22, Math.PI / 2); S.pop(); for (let q = 0; q < 22; q++) { const t = rnd(), [ix, iz] = local(x, z, ry, (rnd() - .5) * 3.8, .55); IVY.leaf(ix, l.y - .2 - t * t * h * .7, iz, Math.sin(ry), .3, Math.cos(ry), .2 + rnd() * .1, ivyC[q % 4], .35, .5); } } }
export function buildWorld() {
  const E = LEDGES, P = (name, l, r) => places.push({ name, x: l.x, z: l.z, y: l.y, r: r || l.r + 1 });
  castle(E.C); scaled(.62, () => clockTower(E.A3.x + 2.8, E.A3.z + 3.2), E.A3.y); hs.push({ x: E.A3.x + 2.8, z: E.A3.z + 6, R: 4.5, lo: 38, hi: 49 }, { x: E.C.x, z: E.C.z, R: 20, lo: 88, hi: 103 }, { x: E.A3.x + 2.8, z: E.A3.z + 3.2, R: 2.8, lo: 50, hi: 76 });
  scaled(.56, () => observatory(E.B8.x, E.B8.z - 2.6), E.B8.y); hs.push({ x: E.B8.x, z: E.B8.z - 2.6, R: 3.9, lo: 94, hi: 110 }); scaled(.44, () => glassHouse(E.B4.x - 1, E.B4.z + 3.6), E.B4.y); hs.push({ x: E.B4.x - 1, z: E.B4.z + 3.6, R: 3.6, lo: 58, hi: 66 });
  scaled(.6, () => fountain(E.A0.x + 1, E.A0.z + 1), E.A0.y); hs.push({ x: E.A0.x + 1, z: E.A0.z + 1, R: 2.8, lo: 30, hi: 34 }); scaled(.62, () => bandstand(E.B0.x - 1, E.B0.z + 1), E.B0.y); hs.push({ x: E.B0.x - 1, z: E.B0.z + 1, R: 3, lo: 28, hi: 34 });
  windmill(E.P1.x - 1, E.P1.z - .5, E.P1.y, .25); windmill(E.D2.x + 1, E.D2.z + 3, E.D2.y, -.5, 4.6, 8.5); windmill(E.B6.x + .5, E.B6.z + 3, E.B6.y, .35, 4.6, 8.5);
  // Häuser auf den Felsplätzen
  const plan = { A0: 5, A1: 2, A2: 3, A3: 3, A4: 3, A5: 3, A6: 3, A7: 2, A8: 2, B0: 3, B1: 3, B2: 3, B3: 3, B4: 2, B5: 2, B6: 1, B7: 3, B8: 1, D1: 3, D2: 1, D3: 2, D4: 3, P2: 1, P3: 1 };
  for (const id in plan) { const l = E[id]; let got = 0; for (let t = 0; t < 260 && got < plan[id]; t++) { const w = 3.6 + rnd() * 1.9, d = 3.4 + rnd() * 1.2, n = l.flat ? 2 + (rnd() < .65) : 2 + (rnd() < .5) - (rnd() < .15), a = (l.pillar ? rnd() * 6.283 : -Math.PI / 2 + (rnd() - .5) * 4.4), q = l.r - (l.pillar ? 2.4 : 1.2 + rnd() * 1.6), x = l.x + Math.cos(a) * q, z = l.z + Math.sin(a) * q, R = Math.max(w + .5 * n - .5, d + .4 * n - .4) * .64 + .25; if (inCleft(x - R, z) || inCleft(x + R, z)) continue; if (wayHit(x, z, R + .45, l.y - 3.4, l.y + n * 2.75 + 4) || houseHit(x, z, R, l.y - 1, l.y + 12, -.5)) continue; const ry = Math.atan2(l.x - x, l.z + l.r * 1.1 - z); cottage(x, l.y, z, ry, { w, d, n, shop: got === 0 && rnd() < .6 ? pick([C.coral, C.teal, C.ocher]) : 0, turret: rnd() < .22 ? (rnd() < .5 ? 1 : -1) : 0, gear: rnd() < .3, balc: n > 2 && rnd() < .4 }); got++; } }
  // Häuser, die an der Felswand hängen
  let hung = 0; for (let t = 0; t < 9000 && hung < 80; t++) { const x = -86 + rnd() * 180, y = 27 + rnd() * 72, w = 3 + rnd() * 1.8, d = 3 + rnd() * 1, n = 1 + (rnd() < .75) + (rnd() < .25), R = Math.max(w + .5 * n - .5, d + .4 * n - .4) * .64; let z = face(x, y) + 9; while (z > face(x, y) - 18 && height(x, z - d * .55) < y + 1.5) z -= .6; z += .3; if (height(x, z + d / 2) > y + .4 || height(x - w / 2, z - d / 2) < y - 2.5 || height(x + w / 2, z - d / 2) < y - 2.5 || height(x, z - d * .7) < y) continue; if (CLEFTS.some(c => Math.abs(x - cleftX(c, z)) < c.w + R + .4)) continue; const hi = y + n * 2.75 + 4; if (Object.values(E).some(l => Math.hypot(l.x - x, l.z - z) < l.r + R - .4 && l.y > y - 4 && l.y < hi + 1)) continue; if (wayHit(x, z, R + .5, y - 4.9, hi + 1) || houseHit(x, z, R, y - 3, hi, .1)) continue; cottage(x, y, z, facing(x) + (rnd() - .5) * .5, { w, d, n, hang: 1, balc: n > 1 && rnd() < .45, turret: rnd() < .12 ? 1 : 0, gear: rnd() < .15 }); hung++; }
  // Holzstege von Haus zu Haus
  let links = 0; for (let i = 0; i < hs.length && links < 16; i++) for (let j = i + 1; j < hs.length; j++) { const a = hs[i], b = hs[j]; if (!a.w || !b.w || links >= 16) continue; const D = Math.hypot(a.x - b.x, a.z - b.z); if (D < a.R + b.R + 1.2 || D > 15 || Math.abs(a.y - b.y) > 3.2) continue; const s = Math.sign(b.x - a.x), p = local(a.x, a.z, a.ry, s * a.w * .3, a.d / 2 + .9), q = local(b.x, b.z, b.ry, -s * b.w * .3, b.d / 2 + .9), pts = []; let ok = true; for (let k = 0; k <= 7; k++) { const t = k / 7, X = lerp(p[0], q[0], t), Z = lerp(p[1], q[1], t), Y = lerp(a.y, b.y, t) - Math.sin(t * 3.14) * .35; pts.push([X, Y, Z]); if (k && k < 7 && (height(X, Z) > Y - .3 || wayHit(X, Z, .6, Y - 2.4, Y + 2.4) || hs.some((h, m) => m !== i && m !== j && Math.hypot(h.x - X, h.z - Z) < h.R && h.lo < Y + 2 && h.hi > Y))) ok = false; } if (!ok) continue; WAYS.push({ pts, w: 1.5, kind: 'rope', bridge: true, extra: true }); links++; }
  WAYS.forEach(drawWay); Object.values(E).forEach(rim); arcade(E.A0, 11); arcade(E.A3, 8); arcade(E.B4, 8); arcade(E.C, 10);
  // Leitern und Seilzüge
  for (const h of hs) if (h.w && rnd() < .3) { const [x, z] = local(h.x, h.z, h.ry, h.w * .3, h.d / 2 + 1), L = 3 + rnd() * 4; if (height(x, z) > h.y - L) continue; S.box(h.w, .14, 1.3, h.x + Math.sin(h.ry) * (h.d / 2 + .6), h.y - .14, h.z + Math.cos(h.ry) * (h.d / 2 + .6), C.wood, h.ry); for (const s of [-.25, .25]) S.box(.07, L, .07, x + s, h.y - L, z, C.beam); for (let q = .3; q < L; q += .4) S.box(.55, .06, .06, x, h.y - q, z, C.beam); }
  for (const l of [E.A0, E.B1, E.A5, E.D1]) { const x = l.x + (l.x > 0 ? 1 : -1) * (l.r - 1), z = l.z + l.r * .45; S.box(.3, 4.2, .3, x, l.y, z, C.beam); S.box(.24, .24, 4.4, x, l.y + 4, z + 1.4, C.beam); S.box(.04, 9, .04, x, l.y - 5, z + 3.4, '#b6a37e'); S.box(1.1, .9, 1.1, x, l.y - 5.9, z + 3.4, C.wood); spinners.push({ x: x + .2, y: l.y + 3.3, z, ry: 0, r: .6, v: .6 }); }
  // Laternen, Tische, Wimpel
  for (const l of Object.values(E)) for (const a of [.7, 2.5]) { const x = l.x + Math.cos(a) * (l.r - 1.5), z = l.z + Math.sin(a) * (l.r - 1.5); if (!wayHit(x, z, .5, l.y - 2, l.y + 3) && !houseHit(x, z, .3, l.y, l.y + 3, 0)) S.push(0, 0, 0), S.pop(), lantern(x, z, l.y); }
  scaled(.85, () => { for (const [id, a, r, c] of [['A0', .9, 6.2, C.coral], ['A0', 2.2, 6.4, C.teal], ['A3', 1.1, 5, C.ocher], ['A3', 2, 5, C.coral], ['A6', 1.5, 4, C.teal], ['B4', 1.4, 4.6, C.ocher], ['B7', 1.6, 4, C.coral]]) { const l = E[id], x = l.x + Math.cos(a) * r, z = l.z + Math.sin(a) * r; if (!wayHit(x, z, 1, l.y - 2, l.y + 3)) { FY = l.y; table(x, z, c); FY = null; colliders.push({ x, z, hw: .3, hd: .3, ry: 0, top: l.y + 2.3, bot: l.y - 1, tree: 1 }); } } });
  for (const [id, h] of [['A0', 4.6], ['A3', 4.6], ['B0', 4.4], ['B4', 4.4]]) { const l = E[id]; flags(l.x - l.r * .8, l.z + l.r * .3, l.x + l.r * .8, l.z + l.r * .3, l.y + h, l.y + h); for (const s of [-1, 1]) S.box(.14, h + .1, .14, l.x + s * l.r * .8, l.y, l.z + l.r * .3, C.beam); }
  // Luftschiff-Anleger auf der Felsnadel
  { const l = E.P2, L = 14, z0 = l.z + l.r - 1.5; decks.push({ x: l.x, z: z0 + L / 2, hw: 1.9, hd: L / 2, y: l.y + .12 }); for (let i = 0; i < 28; i++) S.box(3.8, .14, .46, l.x, l.y - .02, z0 + i * .5 + .25, C.wood); for (let i = 0; i < 4; i++) for (const s of [-1, 1]) { S.box(.2, 1.1, .2, l.x + s * 1.8, l.y, z0 + 1.6 + i * 4, C.beam); S.add(BX, C.beam, l.x + s * 1.5, l.y - 2.6, z0 + 1 + i * 2.4, .75, 0, 0, .24, 6.5, .24); } for (const s of [-1, 1]) S.box(.12, .12, L - 1, l.x + s * 1.8, l.y + 1, z0 + L / 2, C.beam); S.cyl(.22, .4, 12, l.x - 1.4, l.y, z0 + L - 1, C.beam, 8); S.cyl(.9, .7, .4, l.x - 1.4, l.y + 12.5, z0 + L - 1, C.brass, 10); lantern(l.x + 1.3, z0 + L - .6, l.y + .1); }
  // Bäume, Büsche, Blumen
  let n = 0; for (let t = 0; t < 26000 && n < 620; t++) { const x = (rnd() - .5) * 250, z = -120 + rnd() * 225, y = height(x, z); if (y < 12 || y > 146 || inCleft(x, z) || inCleft(x + 2, z) || inCleft(x - 2, z)) continue; const sl = Math.max(Math.abs(height(x + 1, z) - y), Math.abs(height(x, z + 1) - y)); if (sl > 1.3) continue; const l = Object.values(E).find(l => Math.hypot(l.x - x, l.z - z) < l.r + .5); if (l && (rnd() > .1 || Math.hypot(l.x - x, l.z - z) < l.r * .6)) continue; if (wayHit(x, z, 1.1, y - 2, y + 7) || houseHit(x, z, .7, y - 1, y + 6, 0)) continue; const town = Math.abs(x) < 90 && y < 106; if (!town && rnd() < .35) continue; tree(x, z, y, y > 112 ? 0 : pick(town ? [1, 1, 1, 1, 2, 3, 0] : [0, 0, 1])); if (town) { trees[trees.length - 1][3] *= .72; colliders.push({ x, z, hw: .3, hd: .3, ry: 0, top: y + 2.6, bot: y - 1, tree: 1 }); } n++; }
  for (let t = 0, m = 0; t < 14000 && m < 420; t++) { const x = (rnd() - .5) * 190, z = -10 + rnd() * 105, y = height(x, z); if (y < 8 || inCleft(x, z) || isPath(x, z)) continue; if (wayHit(x, z, .5, y - 1, y + 2.6) || houseHit(x, z, .1, y - 1, y + 2, 0)) continue; bush(x, y - .15, z, .4 + rnd() * .75); m++; }
  for (let i = 0; i < 1300; i++) { const l = pick(Object.values(E)), a = rnd() * 6.283, q = l.r * (.75 + rnd() * .3), x = l.x + Math.cos(a) * q, z = l.z + Math.sin(a) * q, y = height(x, z); if (isPath(x, z) || Math.abs(y - l.y) > .3) continue; const fc = pick(['#e9e4d4', '#e2bf52', '#e9e4d4', '#8d7fb0', '#b5503f']); for (let q = 0; q < 3; q++) S.add(new THREE.OctahedronGeometry(.07), fc, x + (rnd() - .5) * .7, y + .25 + rnd() * .15, z + (rnd() - .5) * .7, 0, 0, 0, 1, .7); }
  P('Marktplatz am Wolkentor', E.A0); P('Platz der Grossen Uhr', E.A3); P('Kupfergasse', E.A2); P('Am Wasserfall', E.A4); P('Oberer Markt', E.A6); P('Himmelsburg', E.C, 16); P('Musikplatz', E.B0); P('Webersteig', E.B2); P('Palmenhaus', E.B4); P('Sternwarte', E.B8); P('Windmüller Nadel', E.P1); P('Luftschiff-Anleger', E.P2, 10); P('Haus auf der Nadel', E.P3); P('Mühlenfels', E.D2); P('Falkennest', E.D4);
}
export function buildWater() {
  const p = [], u = [], step = .4;
  for (const c of CLEFTS) { let L = 0; const o = c.x * c.x * .003, q = z => [cleftX(c, z), Math.max(cleftY(c, z), -26) + 1.3, z]; for (let z = -72 + o; z < c.steps[c.steps.length - 1][0] + 4 + o; z += step) { const a = q(z), b = q(z + step), w = c.w + .7, l = Math.hypot(b[1] - a[1], step), A = [a[0] - w, a[1], a[2]], B = [a[0] + w, a[1], a[2]], C1 = [b[0] - w, b[1], b[2]], D = [b[0] + w, b[1], b[2]], s = l > .9 ? 1 : 0; p.push(...A, ...C1, ...B, ...B, ...C1, ...D); for (const [x, y] of [[0, L], [0, L + l], [1, L], [1, L], [0, L + l], [1, L + l]]) u.push(x, y, s); L += l; } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('w', new THREE.Float32BufferAttribute(u, 3)); return g;
}
