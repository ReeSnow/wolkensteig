import * as THREE from 'three';
import { Batch, Leaves, gearGeo, C } from './kit.js';
import { height, zAt, facing, RW, rnd, gorgeX, gorgeBottom, LV, isPath, lerp, noise, CURVE } from './terrain.js';
export const colliders = [], decks = [], chimneys = [], spinners = [], places = [];
export const S = new Batch(), G = new Batch();       // S: fest, G: Glas und Laternen (leuchten abends)
const pick = a => a[Math.floor(rnd() * a.length)];
const solid = (x, z, hw, hd, ry, top) => colliders.push({ x, z, hw, hd, ry, top });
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
function frame(x, ze, extra = 0) { const z = zAt(x, ze), ry = facing(x) + extra, y = height(x, z); S.push(x, y, z, ry); G.push(x, y, z, ry); return { x, y, z, ry }; }
const end = () => { S.pop(); G.pop(); };
function smoke(f, lx, ly, lz) { const [a, b] = local(f.x, f.z, f.ry, lx, lz); chimneys.push([a, f.y + ly, b]); }
function gear(f, lx, ly, lz, r, v) { const [a, b] = local(f.x, f.z, f.ry, lx, lz); spinners.push({ x: a, y: f.y + ly, z: b, ry: f.ry, r, v }); }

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
  gear(f, -4.1, 8, 3.6, 1.7, .35); gear(f, -4.4, 5.4, 3.7, 1.05, -.55); end(); solid(x, f.z, 3.8, 3.8, f.ry, f.y + 25); smoke(f, 4.2, 9, -3); S.push(...[f.x, f.y, f.z]); S.pop();
}
function glassHouse(x, ze) {
  const f = frame(x, ze); S.box(17, 7, 9, 0, -6.2, 0, C.stone);
  const rib = (r, L, x0, y0) => { for (let i = 0; i <= L; i += 2) S.add(new THREE.TorusGeometry(r, .11, 4, 12, Math.PI), C.trim, x0 - L / 2 + i, y0, 0, 0, Math.PI / 2); };
  glassParts.push({ m: S.m.clone() });
  for (let i = 0; i <= 8; i++) for (const s of [-1, 1]) S.box(.16, 3, .16, -8 + i * 2, .8, s * 4, C.trim);
  for (const s of [-1, 1]) { S.box(16.3, .2, .2, 0, 3.8, s * 4, C.brass); S.box(16.3, .5, .3, 0, .6, s * 4, C.trim); }
  rib(4, 16, 0, 3.8); S.box(16.3, .2, .2, 0, 7.75, 0, C.brass);
  for (let i = 0; i < 9; i++) { const px = -7 + i * 1.75, pz = (i % 2 ? 1 : -1) * 1.6; S.cyl(.12, .2, 2.6, px, .7, pz, C.wood, 5); for (let k = 0; k < 6; k++) S.add(new THREE.ConeGeometry(.35, 2, 4), pick(['#5d7f3e', '#6f8f45', '#4c6b38']), px + Math.cos(k) * .7, 3.4, pz + Math.sin(k) * .7, Math.sin(k) * 1.2, 0, -Math.cos(k) * 1.2); S.ball(.5, px + .6, 1.1, pz + .9, pick(['#a34a44', '#c79a48', '#6f8f45']), .8, 0); }
  onion(0, 7.7, 0, 1.3, C.verdi); end(); solid(x, f.z, 8.5, 4.4, f.ry, f.y + 7);
}
export const glassParts = [];
function observatory(x, ze) {
  const f = frame(x, ze); S.cyl(7.4, 7.8, 7, 0, -6, 0, C.stone, 16); S.cyl(6, 6, 7, 0, 0, 0, C.walls[4], 16); S.cyl(6.6, 6.6, .5, 0, 7, 0, C.trim, 16);
  for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283; if (i) win(Math.sin(a) * 5.98, 2, Math.cos(a) * 5.98, a, 1.1, 2.6); S.push(Math.sin(a + .31) * 6.15, 0, Math.cos(a + .31) * 6.15, a); S.cyl(.28, .33, 7, 0, 0, 0, C.trim, 6); S.pop(); }
  S.box(2.2, 3.4, .6, 0, 0, 5.9, C.trim); S.box(1.5, 2.9, .6, 0, 0, 6.05, C.navy);
  S.add(new THREE.SphereGeometry(5.7, 14, 7, 0, 6.283, 0, Math.PI / 2), C.navy, 0, 7.4, 0); for (let i = 0; i < 7; i++) S.add(new THREE.TorusGeometry(5.72, .1, 4, 14, Math.PI), C.brass, 0, 7.4, 0, 0, i * Math.PI / 7);
  S.add(new THREE.CylinderGeometry(.85, 1.15, 7.5, 10), C.brass, 0, 12.5, 4, .85); S.add(new THREE.CylinderGeometry(1.05, 1.05, .7, 10), C.copper, 0, 14.9, 6.7, .85);
  gear(f, 5.2, 9, 4.6, 1.5, .3); end(); solid(x, f.z, 5.5, 5.5, f.ry, f.y + 12);
}
function hotel(x, ze) {
  house(x, ze, { w: 18, d: 9, n: 4, wall: C.walls[0], roof: C.verdi });
  const f = frame(x, ze); for (const s of [-1, 1]) { S.cyl(2.3, 2.3, 18, s * 9, -2, 4, C.walls[0], 12); S.cyl(2.7, 2.7, .5, s * 9, 16, 4, C.trim, 12); onion(s * 9, 16.4, 4, 2.4, C.verdi); for (let k = 0; k < 4; k++) win(s * 9, 1.4 + k * 3.7, 6.32, 0, 1, 1.7); solid(...local(x, f.z, f.ry, s * 9, 4), 2.1, 2.1, f.ry, f.y + 18); }
  S.add(new THREE.SphereGeometry(2.8, 12, 6, 0, 6.283, 0, Math.PI / 2), C.brass, 0, 17, 0); S.cyl(2.8, 2.9, 1.4, 0, 15.6, 0, C.trim, 12); S.cyl(.06, .1, 4, 0, 19.8, 0, C.brass, 5);
  S.box(9, .3, 3, 0, 3.9, 6, C.verdi); for (const s of [-4, -1.5, 1.5, 4]) S.cyl(.13, .18, 3.9, s, 0, 7.2, C.brass, 6); gear(f, 0, 12.6, 5.1, 1.3, .4); end();
}
function lantern(x, z, y = height(x, z)) { S.cyl(.1, .22, 3, x, y, z, C.iron, 6); S.cyl(.32, .1, .3, x, y + 2.9, z, C.brass, 6); G.cyl(.27, .22, .55, x, y + 3.2, z, '#f0dfb0', 6); S.add(new THREE.ConeGeometry(.42, .4, 6), C.verdi, x, y + 3.95, z); }
function fountain(x, ze) { const f = frame(x, ze); S.cyl(3.6, 3.8, .8, 0, 0, 0, C.trim, 14); S.cyl(3.2, 3.2, .1, 0, .75, 0, '#4f7675', 14); S.cyl(.4, .7, 2, 0, .4, 0, C.brass, 8); S.cyl(1.5, .5, .4, 0, 2.3, 0, C.trim, 10); S.cyl(1.3, 1.3, .06, 0, 2.7, 0, '#6f9896', 10); S.ball(.45, 0, 3.4, 0, C.brass); gear(f, 0, 4.4, -.1, .9, .8); end(); solid(x, f.z, 3.1, 3.1, f.ry, f.y + 1); }
function bandstand(x, ze) { const f = frame(x, ze); S.cyl(4.2, 4.4, .5, 0, 0, 0, C.stone, 8); for (let i = 0; i < 8; i++) { const a = (i + .5) / 8 * 6.283; S.cyl(.12, .15, 3.6, Math.sin(a) * 3.7, .5, Math.cos(a) * 3.7, C.trim, 6); S.ball(.22, Math.sin(a) * 3.7, 4, Math.cos(a) * 3.7, C.brass, 1, 0); } S.add(new THREE.ConeGeometry(4.7, 1.9, 8), C.coral, 0, 5, 0); S.cyl(4.6, 4.6, .3, 0, 3.9, 0, C.trim, 8); onion(0, 5.7, 0, .7, C.brass); end(); decks.push({ x, z: f.z, r: 4.2, y: f.y + .5 }); }
function table(x, ze, col) { const f = frame(x, ze); S.cyl(.75, .75, .1, 0, .95, 0, C.trim, 10); S.cyl(.07, .25, 1, 0, 0, 0, C.iron, 5); S.cyl(.05, .05, 3, 0, 0, 0, C.wood, 5); for (let i = 0; i < 8; i++) S.add(new THREE.ConeGeometry(1.8, .75, 2, 1, false, i * Math.PI / 4, Math.PI / 4), i % 2 ? col : C.trim, 0, 3, 0); for (const s of [-1, 1]) { S.box(.55, .1, .55, s * 1.25, .55, 0, C.verdi); S.box(.08, .8, .55, s * 1.5, .6, 0, C.verdi); S.box(.4, .55, .4, s * 1.25, 0, 0, C.iron); } S.cyl(.12, .09, .16, .3, 1.05, .2, '#e6dfd0', 6); end(); }
function bridge(ze, y, iron) {
  const z = zAt(0, ze), cx = gorgeX(z), L = 22, w = 5.4; decks.push({ x: cx, z, hw: L / 2, hd: w / 2, y: y + .25 });
  S.box(L, .6, w, cx, y - .35, z, iron ? C.stone : C.trim);
  for (const s of [-1, 1]) { const zz = z + s * w / 2;
    if (iron) { S.add(new THREE.TorusGeometry(9.5, .28, 5, 18, Math.PI), C.verdi, cx, y - 6.5, zz, 0, 0, 0, 1, 1.1, 1); S.add(new THREE.TorusGeometry(9.5, .16, 5, 18, Math.PI), C.brass, cx, y - 7.6, zz, 0, 0, 0, 1, 1.1, 1); for (let i = -4; i <= 4; i++) { const hx = i * 2, hy = y - 6.5 + Math.sqrt(Math.max(0, 90 - hx * hx)) * 1.1; S.box(.16, Math.abs(hy - y), .16, cx + hx, Math.min(y, hy), zz, C.verdi); } }
    else { const sh = new THREE.Shape(); sh.moveTo(-11, 0); sh.lineTo(11, 0); sh.lineTo(11, -11); sh.lineTo(6.5, -11); sh.absarc(0, -8, 6.5, 0, Math.PI, false); sh.lineTo(-6.5, -11); sh.lineTo(-11, -11); if (s > 0) S.add(new THREE.ExtrudeGeometry(sh, { depth: w - .2, bevelEnabled: false, curveSegments: 10 }), C.stone, cx, y - .3, z - w / 2 + .1); }
    S.box(L, .14, .2, cx, y + 1.3, zz, C.brass); for (let i = -10; i <= 10; i++) S.box(.1, 1.1, .1, cx + i * 1.08, y + .25, zz, iron ? C.verdi : C.trim);
    for (const e of [-1, 1]) { S.box(.8, 1.9, .8, cx + e * 10.8, y, zz, C.trim); lantern(cx + e * 10.8, zz, y + 1.8); } }
}
function balustrade(x0, x1, ze, y, skip) { for (let x = x0; x < x1; x += 1.6) { if (skip && x + 1.6 > skip[0] && x < skip[1]) continue; for (const s of [1, -1]) { const a = s * x, b = s * (x + 1.6), za = zAt(a, ze), zb = zAt(b, ze), m = (a + b) / 2, zm = (za + zb) / 2, ry = -Math.atan2(zb - za, b - a); S.box(.42, 1.15, .42, a, y - .1, za, C.trim); S.box(1.7, .2, .36, m, y + .9, zm, C.trim, ry); for (const t of [.3, .5, .7]) S.box(.15, .9, .15, lerp(a, b, t), y, lerp(za, zb, t), C.trim); } } }
function flags(x0, z0, x1, z1, y0, y1) { const n = 14, cs = ['#a8503c', '#c9a357', '#5f8078', '#e6dfd0', '#7d8a94']; const ry = -Math.atan2(z1 - z0, x1 - x0); for (let i = 0; i < n; i++) { const t = (i + .5) / n, y = lerp(y0, y1, t) - Math.sin(t * Math.PI) * .8; S.add(new THREE.ConeGeometry(.33, .8, 3), cs[i % 5], lerp(x0, x1, t), y - .4, lerp(z0, z1, t), Math.PI, ry, 0, 1, 1, .15); S.box(Math.hypot(x1 - x0, z1 - z0) / n, .04, .04, lerp(x0, x1, t), y, lerp(z0, z1, t), C.wood, ry); } }
function tree(x, z, y, k) { trees.push([x, y - .15, z, .8 + rnd() * .7, k, rnd() * 6]); }
export function buildWorld() {
  const P = (name, x, ze, r, y) => places.push({ name, x, z: zAt(x, ze), r, y });
  // Untere Terrasse
  house(42, 38, { w: 16, d: 8, n: 2, wall: C.walls[1], roof: C.roofs[1], gear: 1, turret: -1, pipe: 1 });
  house(68, 40, { n: 2, gear: 1 }); house(80, 41, { n: 3 }); house(-18, 38, { n: 3, turret: 1, shop: C.coral }); house(-40, 38, { w: 10, n: 2, shop: C.teal, pipe: 1 }); house(-54, 38, { n: 3 }); house(-67, 39, { n: 2, gear: 1 }); house(15, 38, { w: 7, n: 3, roof: C.roofs[2] });
  // Mittlere Terrasse
  clockTower(15.5, -12);
  house(27, -14, { n: 3, shop: C.coral, turret: 1, wall: C.walls[2], roof: C.roofs[1] }); house(39, -14, { w: 9, n: 3, wall: C.walls[4], gear: 1, roof: C.roofs[2] }); house(50, -13, { n: 2, shop: C.ocher, wall: C.walls[3], roof: C.roofs[0] }); house(70, -8, { n: 3 }); house(80, 1, { n: 2 });
  glassHouse(-32, -12); house(-16, -14, { n: 4, wall: C.walls[5], turret: -1, roof: C.roofs[3] }); house(-49, -13, { w: 9, n: 3, wall: C.walls[1], roof: C.roofs[1], gear: 1 }); house(-70, -8, { n: 2, pipe: 1 }); house(-80, 1, { n: 3 });
  fountain(30, 2); bandstand(-30, 1);
  table(21, -5, C.coral); table(25, -4, C.teal); table(37, -4, C.ocher); table(42, -5, C.coral);
  // Obere Terrasse
  hotel(34, -54); observatory(-30, -53); house(-14, -55, { n: 3, roof: C.roofs[0] }); house(-48, -54, { n: 3, turret: 1 }); house(-62, -52, { n: 2 }); house(60, -53, { n: 3, gear: 1 }); house(72, -50, { n: 2 }); house(15, -55, { w: 7, n: 2, wall: C.walls[1] });
  bridge(49, 30, false); bridge(7, 44, true); bridge(-40, 60, true);
  for (const s of [1, -1]) { balustrade(12, 74, 13.2, 44, [56, 68]); break; } balustrade(11, 74, -33.2, 60, [15, 29]); balustrade(12, 74, 60, 30, [33, 43]);
  // Arkaden unter der mittleren Terrasse
  for (const s of [1, -1]) for (let x = 13; x < 27; x += 4.4) { const f = zAt(s * x, 22.6); S.push(s * x, 30, f, facing(s * x)); S.box(4.4, 13.9, 8, 0, 0, -4, C.stone); S.box(4.6, .5, .6, 0, 13.4, .1, C.trim); S.box(.7, 13.4, .5, 2.1, 0, .1, C.trim); for (const [yy, hh] of [[.2, 4.4], [7.3, 3.4]]) { for (let q = 0; q < 26; q++) { const t = rnd(), [ix, iz] = local(s * x, f, facing(s * x), (rnd() - .5) * 4.4, .42); IVY.leaf(ix, 43.6 - t * t * 5, iz, 0, .3, 1, .16 + rnd() * .1, ivyC[q % 4], .35, .5); } S.box(2.6, hh, .1, 0, yy, .06, '#4f4a44'); S.add(new THREE.CylinderGeometry(1.3, 1.3, .1, 10, 1, false, Math.PI / 2, Math.PI), '#4f4a44', 0, yy + hh, .11, Math.PI / 2); } S.pop(); }
  // Treppen
  for (const r of RW) { const L = Math.hypot(r.bx - r.ax, r.bz - r.az), n = Math.round(L / .75), ry = -Math.atan2(r.bz - r.az, r.bx - r.ax); for (let i = 0; i < n; i++) { const t = (i + .5) / n, x = lerp(r.ax, r.bx, t), z = lerp(r.az, r.bz, t), y = lerp(r.ay, r.by, t); S.push(x, y, z, ry); S.box(.8, .5, 5.2, 0, -.42, 0, i % 2 ? C.stone : C.trim); if (i % 3 === 0) for (const s of [-1, 1]) S.box(.3, 1.1, .3, 0, 0, s * 2.7, C.trim); S.pop(); if (i % 12 === 6) { const o = 2.7; lantern(x + Math.sin(ry) * o, z + Math.cos(ry) * o, y); } } for (const s of [-1, 1]) { const ang = Math.atan2(r.by - r.ay, L); S.push((r.ax + r.bx) / 2 + Math.sin(ry) * 2.7 * s, (r.ay + r.by) / 2 + 1, (r.az + r.bz) / 2 + Math.cos(ry) * 2.7 * s, ry); S.box(Math.hypot(L, r.by - r.ay), .16, .3, 0, 0, 0, C.brass, 0, ang); S.pop(); } }
  // Laternen und Wimpel
  for (const [ze, a] of [[10.6, 18], [-36.8, 34], [52.6, 18], [3.6, 50]]) for (let x = a; x < 74; x += 11) for (const s of [1, -1]) lantern(s * x, zAt(s * x, ze));
  flags(18, zAt(18, 10), 30, zAt(30, 2), 47.6, 48.5); flags(30, zAt(30, 2), 42, zAt(42, 10), 48.5, 47.6); flags(-41, zAt(-41, 10), -30, zAt(-30, 1), 47.6, 50); flags(-30, zAt(-30, 1), -19, zAt(-19, 10), 50, 47.6);
  // Luftschiff-Pier
  { const x = 38, z0 = zAt(x, 57), L = 30; decks.push({ x, z: z0 + L / 2, hw: 2.6, hd: L / 2, y: 30.2 }); decks.push({ x, z: z0 + L + 3, hw: 6, hd: 4, y: 30.2 });
    S.box(5.2, .4, L, x, 29.8, z0 + L / 2, C.wood); S.box(12, .4, 8, x, 29.8, z0 + L + 3, C.wood);
    for (let i = 0; i < 7; i++) { const z = z0 + 4 + i * 4.6; for (const s of [-1, 1]) { S.box(.35, 8, .35, x + s * 2.3, 22, z, C.verdi, 0, s * .12); S.box(.22, 1.2, .22, x + s * 2.5, 30.2, z, C.brass); } S.box(5.4, .3, .3, x, 26, z, C.verdi); }
    for (const s of [-1, 1]) S.box(.14, .12, L - 2, x + s * 2.5, 31.3, z0 + L / 2 - 1, C.brass);
    S.cyl(.5, 1.6, 16, x + 4.6, 28, z0 + L + 5, C.verdi, 6); solid(x + 4.6, z0 + L + 5, 1.1, 1.1, 0, 44); S.cyl(1.4, 1, .5, x + 4.6, 44, z0 + L + 5, C.brass, 8); lantern(x - 5.4, z0 + L + 6.3, 30.2); lantern(x - 5.4, z0 + L - .3, 30.2);
    for (const [a, b, c] of [[-3, 1, C.coral], [-4, 2, C.wood], [3, 1.4, C.teal], [2.4, 0, C.wood]]) S.box(1.2, .8 + b * .2, .9, x + a, 30.2, z0 + L + 1 + b, c, b); }
  // Bäume und Blumen
  let n = 0; for (let t = 0; t < 5200 && n < 520; t++) { const x = (rnd() - .5) * 270, z = -140 + rnd() * 235, y = height(x, z), ze = z - x * x * CURVE; if (y < 14 || y > 122) continue; if (Math.abs(height(x + 1, z) - y) > .85 || Math.abs(height(x, z + 1) - y) > .85) continue; if (isPath(x, z) || isPath(x + 1.6, z) || isPath(x - 1.6, z) || Math.abs(x - gorgeX(z)) < 9.5) continue; if (colliders.some(c => Math.hypot(c.x - x, c.z - z) < Math.max(c.hw, c.hd) + 2.8)) continue; const town = Math.abs(x) < 74 && ze > -62 && ze < 62; if (town && rnd() > .3) continue; tree(x, z, y, town ? pick([1, 1, 1, 2, 3]) : ze < -60 ? 0 : pick([0, 0, 1, 1, 1])); if (town) colliders.push({ x, z, hw: .35, hd: .35, ry: 0, top: y + 3 }); n++; }
  for (let i = 0; i < 1500; i++) { const x = (rnd() - .5) * 170, z = zAt(x, -62 + rnd() * 122), y = height(x, z); if (isPath(x, z) || y < 28 || Math.abs(x - gorgeX(z)) < 8.5 || noise(x * .15, z * .15) < -.1 || Math.abs(height(x + .6, z) - y) > .4) continue; const fc = pick(['#e9e4d4', '#e2bf52', '#e9e4d4', '#8d7fb0', '#b5503f']); for (let q = 0; q < 3; q++) S.add(new THREE.OctahedronGeometry(.075), fc, x + (rnd() - .5) * .7, y + .3 + rnd() * .15, z + (rnd() - .5) * .7, 0, 0, 0, 1, .7); }
  P('Luftschiff-Pier Aurora', 38, 90, 13); P('Stationsplatz', 38, 50, 13); P('Uhrturm Grande Heure', 15.5, -5, 8); P('Place de la Vapeur', 30, 2, 12); P('Musikpavillon', -30, 1, 9); P('Palmenhaus', -32, -8, 12); P('Sternwarte', -30, -43, 11); P('Hôtel Belle Altitude', 34, -44, 13); P('Brücke der Wasserfälle', 0, -40, 9); P('Untere Gasse', -36, 48, 16);
}
export function buildWater() {
  const p = [], u = [], step = .5; let L = 0;
  for (let z = -104; z < 77; z += step) { const q = zz => [gorgeX(zz), zz < -80 ? Math.max(gorgeBottom(zz), height(gorgeX(zz), zz)) + .9 : gorgeBottom(zz) + 1.6, zz]; const a = q(z), b = q(z + step), w = 5.6, l = Math.hypot(b[1] - a[1], step); const A = [a[0] - w, a[1], a[2]], B = [a[0] + w, a[1], a[2]], C1 = [b[0] - w, b[1], b[2]], D = [b[0] + w, b[1], b[2]], s = l > 1 ? 1 : 0; p.push(...A, ...C1, ...B, ...B, ...C1, ...D); for (const [x, y] of [[0, L], [0, L + l], [1, L], [1, L], [0, L + l], [1, L + l]]) u.push(x, y, s); L += l; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('w', new THREE.Float32BufferAttribute(u, 3)); return g;
}
