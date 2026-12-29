// Fachwerkhäuser. Alle Masse in Metern und gross genug, um sie später zu betreten (Türen 1.4 x 2.6 m, Räume ab 3 m Höhe).
import * as THREE from 'three';
import { Batch, Leaves, C } from './kit.js';
import { rnd } from './terrain.js';
export const S = new Batch(), G = new Batch(), IVY = new Leaves();
export const pick = a => a[Math.floor(rnd() * a.length)];
export const colliders = [], chimneys = [], spinners = [], hs = [];
export const local = (x, z, ry, lx, lz) => [x + lx * Math.cos(ry) + lz * Math.sin(ry), z - lx * Math.sin(ry) + lz * Math.cos(ry)];
const BX = new THREE.BoxGeometry(1, 1, 1), SH = ['#5f74a8', '#6f9a86', '#8fa355', '#8a6aa6', '#5f8fa6'];
export const G0 = 3.4, FH = 3.05, JET = .35;                       // Erdgeschoss, Obergeschoss, Auskragung
export const push = (...a) => { S.push(...a); G.push(...a); }, pop = () => { S.pop(); G.pop(); };
const col = a => a.map(c => new THREE.Color(c)), ivyC = col(['#6f9433', '#86ab3f', '#5b8030', '#9dbb4c']), wist = col(['#a07ad6', '#bd9aea', '#8a5fc6']), petals = [col(['#ef86b6', '#f7bcd6', '#dc5f9d']), col(['#fff4ec', '#fbdce6', '#f3e6c8']), col(['#c58af0', '#e3b6f6', '#a066d8'])], blooms = [col(['#ef6f9d', '#f79ab8']), col(['#fff2e6', '#f6c94f']), col(['#a878e0', '#e58ac0']), col(['#f6c040', '#f08a4a'])];
const beam = (w, h, d, x, y, z, rz = 0) => S.box(w, h, rz ? .1 : w > h ? .27 : .19, x, y, z, C.beam, 0, rz);
const cache = {}; function archG(w, h, d) { const k = [w, h, d].join(); if (!cache[k]) { const s = new THREE.Shape(), r = w / 2; s.moveTo(-r, 0); s.lineTo(r, 0); s.lineTo(r, h - r); s.absarc(0, h - r, r, 0, Math.PI, false); s.lineTo(-r, 0); cache[k] = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: 7 }); } return cache[k]; }
const leafAt = (lx, ly, lz, nx, ny, nz, r, c, t = .35, sw = .5) => { const v = new THREE.Vector3(lx, ly, lz).applyMatrix4(S.m), n = new THREE.Vector3(nx, ny, nz).transformDirection(S.m); IVY.leaf(v.x, v.y, v.z, n.x, n.y, n.z, r, c, t, sw); };

export function win(x, y, z, ry, w, h, o = {}) {                    // Sprossenfenster, optional Läden, Blumenkasten, Steinrahmen
  push(x, y, z, ry); const fr = o.stone ? C.trim : C.beam;
  if (o.arch) S.add(archG(w + .34, h + .2, .12), fr, 0, -.12, 0); else S.box(w + .34, h + .3, .13, 0, -.15, .05, fr);
  if (o.arch) G.add(archG(w, h, .08), C.glass, 0, 0, .08); else G.box(w, h, .08, 0, 0, .1, C.glass);
  S.box(.07, h - (o.arch ? .04 : 0), .05, 0, 0, .17, C.trim); const n = Math.max(2, Math.round(h / .42)); for (let i = 1; i < n; i++) S.box(w, .04, .04, 0, h * i / n, .165, C.trim); if (w > .9) for (const s of [-1, 1]) S.box(.035, h, .04, s * w / 4, 0, .165, C.trim);
  S.box(w + .5, .13, .3, 0, -.24, .1, o.stone ? C.trim : C.beam);
  if (o.shut) for (const s of [-1, 1]) { S.mat = 4; S.box(w * .54, h + .06, .07, s * (w * .77 + .2), -.03, .15, o.shut); S.mat = null; for (const q of [.16, .78]) S.box(w * .54, .09, .04, s * (w * .77 + .2), h * q, .2, o.shut); }
  if (o.box) { S.box(w + .2, .28, .34, 0, -.42, .32, C.wood); const b = pick(blooms); for (let i = 0; i < 13; i++) { const lx = (rnd() - .5) * w * 1.1; leafAt(lx, -.1 + rnd() * .16, .36 + rnd() * .14, lx * .5, 1, .6, .15 + rnd() * .06, i % 3 ? ivyC[i % 4] : b[i % b.length], .7); } for (let i = 0; i < 5; i++) leafAt((rnd() - .5) * w, -.32 - rnd() * .25, .52, 0, .3, 1, .13, ivyC[i % 4]); }
  pop();
}
function door(x, z, big = 1) {                                       // Rundbogentür mit Steinrahmen
  const w = 1.4 * big, h = 2.6, r = w / 2; push(x, 0, z, 0); S.add(archG(w + .1, h + .05, .1), '#2b241d', 0, 0, -.02); S.add(archG(w, h, .1), C.wood, 0, 0, .06);
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) S.box(.34 + (i % 2) * .14, (h - r) / 4 - .02, .3, s * (r + .17 + (i % 2) * .07), i * (h - r) / 4, .06, i % 2 ? C.trim : '#dcc39a');
  for (let i = 0; i < 7; i++) { const a = (i + .5) / 7 * Math.PI; S.add(BX, i % 2 ? C.trim : '#dcc39a', Math.cos(a) * (r + .19), h - r + Math.sin(a) * (r + .19), .06, 0, 0, a - Math.PI / 2, (r + .2) * Math.PI / 7 * 1.04, .38, .3); }
  for (const q of [.55, 1.65]) S.box(w * .8, .07, .04, 0, q, .17, C.iron); S.box(.05, h - .1, .03, 0, 0, .165, '#4a3828'); S.ball(.07, r * .35, 1.15, .2, C.brass, 1, 1); S.box(w + 1, .16, .95, 0, -.02, .45, C.stone); pop();
}
function lampion(x, y, z, s) { S.box(.07, .5, .07, x, y - .35, z, C.iron); S.box(.7, .07, .07, x + s * .33, y + .1, z, C.iron); S.box(.03, .28, .03, x + s * .6, y - .16, z, C.iron); S.add(new THREE.ConeGeometry(.24, .24, 6), C.iron, x + s * .6, y - .22, z); G.cyl(.17, .12, .4, x + s * .6, y - .74, z, '#f3d9a0', 6); S.cyl(.13, .13, .05, x + s * .6, y - .79, z, C.iron, 6); }
function roofX(W, D, y, zc, c, k, wall, o = {}) {                   // steiles Satteldach, First entlang x
  const sp = D / 2, rise = sp * k, L = Math.hypot(sp, rise), t = Math.atan2(sp, rise), ov = o.ov ?? .55, xo = o.xo || 0;
  for (const s of [-1, 1]) { S.add(BX, c, xo, y + rise / 2 + .12, zc + s * sp / 2, -s * t, 0, 0, W + ov * 2, L + .1, .2); S.add(BX, c, xo, y - .2, zc + s * (sp + .27), -s * (t + .3), 0, 0, W + ov * 2 - .06, .95, .17);
    for (const q of [-1, 1]) { S.add(BX, C.beam, xo + q * (W / 2 + ov), y + rise / 2 - .05, zc + s * sp / 2, -s * t, 0, 0, .16, L + .1, .34); S.add(BX, C.beam, xo + q * (W / 2 + ov + .03), y - .36, zc + s * (sp + .25), -s * (t + .3), 0, 0, .15, .9, .26); } }
  const n = Math.ceil((W + ov * 2) / .55); for (let i = 0; i < n; i++) S.add(BX, c, xo + (i + .5) / n * (W + ov * 2) - W / 2 - ov, y + rise + .13, zc, 0, 0, (i % 2 - .5) * .06, (W + ov * 2) / n * 1.04, .17, .42);
  const sh = new THREE.Shape(); sh.moveTo(-sp, 0); sh.lineTo(sp, 0); sh.lineTo(0, rise * .96); S.add(new THREE.ExtrudeGeometry(sh, { depth: W, bevelEnabled: false }), wall, xo - W / 2, y, zc, 0, Math.PI / 2, 0);
  for (const q of [-1, 1]) { const x = xo + q * (W / 2 + .05); S.box(.16, .26, D + .1, x, y - .1, zc, C.beam); S.box(.15, rise * .9, .2, x, y, zc, C.beam); S.box(.15, .18, D * .46, x, y + rise * .5, zc, C.beam); for (const s of [-1, 1]) { S.add(BX, C.beam, x, y + rise * .25, zc + s * D * .24, s * .42, 0, 0, .13, rise * .5, .16); S.add(BX, C.beam, x, y + rise * .64, zc + s * D * .08, -s * .5, 0, 0, .12, rise * .24, .13); } }
  return rise;
}
function panel(x0, x1, y, z, h, windows, o) {                       // Fachwerkfeld auf einer Wand, Blick +z
  const n = windows.length, bw = (x1 - x0) / n; for (let i = 0; i <= n; i++) beam(i % n ? .2 : .3, h, .16, x0 + i * bw + (i === 0 ? .13 : i === n ? -.13 : 0), y, z);
  beam(x1 - x0, .2, .15, (x0 + x1) / 2, y + h - .2, z); beam(x1 - x0, .24, .18, (x0 + x1) / 2, y - .02, z);
  for (let i = 0; i < n; i++) { const c = x0 + (i + .5) * bw, w = windows[i]; if (w) { const hw = w / 2 + .28; for (const s of [-1, 1]) beam(.15, h, .13, c + s * hw, y, z); beam(hw * 2, .15, .13, c, y + .78, z); for (const s of [-1, 1]) { beam(.12, .74, .11, c + s * hw * .5, y + .14, z, s * .55); const g = bw / 2 - hw; if (g > .45) beam(.16, h * .95, .12, c + s * (hw + g * .5), y + .06, z, -s * Math.atan2(g * .8, h)); } win(c, y + 1.06, z - .02, 0, w, o.wh || 1.4, { shut: o.shut && bw > w * 2 + .8 ? o.shut : 0, box: o.box && rnd() < .6 }); }
    else { for (const s of [-1, 1]) beam(.16, h * 1.02, .12, c + s * bw * .02, y, z, s * Math.atan2(bw * .8, h)); } }
}
function block(b) {                                                  // ein Hauskörper: Erdgeschoss aus Stein/Putz, darüber Fachwerk
  const { x, w, d, n, wall, roof, k } = b, hy = i => i ? G0 + (i - 1) * FH : 0, H = hy(n), cnt = Math.max(1, Math.round(w / 2.9)); push(x, 0, b.z || 0, 0);
  S.box(w, G0, d, 0, 0, 0, b.g0); if (b.g0 !== C.stone) { for (const sx of [-1, 1]) for (let i = 0; i < 6; i++) S.box(.46 + (i % 2) * .28, .54, .5, sx * (w / 2 - .2 - (i % 2) * .14), i * .565, d / 2 - .19, i % 2 ? C.trim : '#dfc69c'); S.box(w + .12, .5, d + .12, 0, -.1, 0, C.stone); }
  for (let i = 0; i < cnt; i++) { const c = (i + .5) / cnt * w - w / 2; if (b.door === i) door(c, d / 2); else win(c, 1.15, d / 2, 0, Math.min(1.25, w / cnt * .42), 1.35, { stone: 1, shut: b.g0 !== C.stone && rnd() < .4 && w / cnt > 2.9 ? b.shut : 0, box: rnd() < .35 }); }
  for (const s of b.sides) win(s * w / 2, 1.2, -.3, s * Math.PI / 2, 1, 1.25, { stone: 1 }); if (b.back) win(0, 1.2, -d / 2, Math.PI, 1, 1.25, { stone: 1 });
  let D = d; for (let i = 1; i < n; i++) { D = d + JET * i; const zc = JET * i / 2, y = hy(i), zf = zc + D / 2; S.box(w, FH, D, 0, y, zc, wall); const jo = Math.round(w / .75); for (let q = 0; q <= jo; q++) S.box(.2, .22, .55, (q / jo - .5) * (w - .24), y - .2, zf - .15, C.beam);
    if (i === 1) for (const s of [-1, 1]) S.add(BX, C.beam, s * (w / 2 - .14), y - .6, zf - .32, .55, 0, 0, .2, 1.15, .2);
    panel(-w / 2, w / 2, y, zf + .03, FH, Array.from({ length: cnt }, () => rnd() < .9 ? Math.min(1.25, w / cnt * .42) : 0), b);
    for (const s of b.sides) { push(s * (w / 2 + .03), 0, zc, s * Math.PI / 2); panel(-D / 2, D / 2, y, 0, FH, rnd() < .5 ? [0, .95, 0] : [.95, .95], {}); pop(); } if (b.back) { push(0, 0, -d / 2 - .03, Math.PI); panel(-w / 2, w / 2, y, 0, FH, [1, 0], {}); pop(); } }
  const zc = JET * (n - 1) / 2, zf = zc + D / 2; let rise; if (b.gable) { push(0, 0, zc, Math.PI / 2); rise = roofX(D, w, H, 0, roof, k, wall); pop(); if (rise > 2.9) win(0, H + .55, zf + .1, 0, .75, 1.15, { arch: 1, shut: b.shut, box: 0 }); }
  else { rise = roofX(w, D, H, zc, roof, k, wall); if (b.dorm) for (let i = 0; i < b.dorm; i++) { const dx = ((i + .5) / b.dorm - .5) * w * .85, dz = zc + D / 2 * .52, dy = H + rise * .3; push(dx, dy, dz, 0); S.box(1.35, 1.35, 2, 0, 0, -.6, wall); for (const s of [-1, 1]) beam(.14, 1.35, .14, s * .62, 0, .42); win(0, .22, .4, 0, .68, .9); S.push(0, 0, -.6, Math.PI / 2); roofX(2, 1.45, 1.35, 0, roof, 1.15, wall, { ov: .28 }); S.pop(); pop(); } }
  pop(); return { H, rise, zf, D, hy };
}
export function ivy(jf, cx, dz, top, s, spread, flower) {           // rankt um die Hausecke nach oben
  const n = Math.round(24 * top); for (let i = 0; i < n; i++) { const t = Math.pow(rnd(), .85), y = t * top, wd = spread * (1 - t * .7) * (.5 + .5 * Math.abs(Math.sin(y * .9 + cx))), a = (rnd() * 1.7 - .7) * wd, z = dz + jf(y); if (a > 0) leafAt(cx - s * a, y, z + .2, 0, .35, 1, .2 + rnd() * .13, ivyC[i % 4], .3); else leafAt(cx + s * .2, y, z + a, s, .35, 0, .2 + rnd() * .13, ivyC[i % 4], .3); }
  const pt = pick(petals); if (!flower || rnd() < .5) for (let i = 0; i < top * 5; i++) { const y = top * Math.pow(rnd(), .7), wd = spread * (1 - y / top * .7), a = (rnd() * 1.6 - .6) * wd, z = dz + jf(y), c = pt[i % 3]; if (a > 0) leafAt(cx - s * a, y, z + .3, 0, .2, 1, .13 + rnd() * .06, c, .25); else leafAt(cx + s * .3, y, z + a, s, .2, 0, .13 + rnd() * .06, c, .25); }
  if (flower) for (let q = 0; q < 9; q++) { const y = top * (.4 + rnd() * .6), a = rnd() * spread * .8, z = dz + jf(y) + .34; for (let i = 0; i < 11; i++) leafAt(cx - s * a + (rnd() - .5) * .16, y - i * .075, z + (rnd() - .5) * .14, 0, .2, 1, .11 - i * .005, wist[i % 3], .6, .8); }
}
const SL = '#69759a';
export function makeHouse(o) {                                       // Zufälliger Entwurf: liefert Masse, gebaut wird in placeHouse
  const kind = o.kind || pick(['twin', 'twin', 'gable', 'gable', 'eave', 'tower']), n = o.n || pick([2, 3, 3, 3, 4]), d = 5.6 + rnd() * 1.3;
  const w = kind === 'twin' ? 8.2 + rnd() * 1.6 : kind === 'gable' ? 4.7 + rnd() * 1.4 : kind === 'eave' ? 6 + rnd() * 1.6 : 7.6 + rnd() * 1.2;
  if (o.slim) return { kind, n, w: 4.1 + rnd() * .9, d: 5 + rnd() * .8, k: 1.6 + rnd() * .5, H: G0 + (n - 1) * FH };
  return { kind, n: kind === 'tower' ? Math.min(3, Math.max(2, n - 1)) : n, w, d, k: 1.55 + rnd() * .45, H: G0 + (n - 1) * FH };
}
export function placeHouse(p, x, y, z, ry, o = {}) {
  const { kind, n, w, d, k } = p, wall = pick(C.walls), roof = pick(C.roofs), g0 = rnd() < .45 ? C.stone : pick(['#ecc98f', '#e0bb82', '#f5dfb4']), shut = pick(SH), B = { wall, roof, g0, shut, box: 1, k, d, back: o.back }; push(x, y, z, ry); let r, top;
  if (kind === 'twin') { const wb = w * (.46 + rnd() * .08), wa = w - wb, s = rnd() < .5 ? 1 : -1, nb = n, na = Math.max(2, n - (rnd() < .6 ? 1 : 0)); const a = block({ ...B, x: -s * wb / 2, w: wa, n: na, sides: [-s], k: 1.25, dorm: rnd() < .5 ? 1 : 0, door: rnd() < .5 ? 0 : -1, d: d - .3 }); r = block({ ...B, x: s * wa / 2, w: wb, n: nb, sides: na < nb ? [s, -s] : [s], gable: 1, door: 0, z: .15 }); S.box(.12, r.H, .12, s * (wa / 2 - wb / 2), .3, d / 2 + .35, C.copper); top = r.H + r.rise; lampion(-s * (w / 2), 3.1, d / 2 + .1, -s); lampion(s * w / 2, 3.1, d / 2 + .1, s); chim(-s * (w / 2 - .7), a.H, a.rise + a.H + .9, -.8); if (rnd() < .5) sign(s * (wa / 2) - s * wb * .5 + s * .1, d / 2 + .2); }
  else if (kind === 'gable') { r = block({ ...B, x: 0, w, n, sides: [-1, 1], gable: 1, door: w > 5.9 ? (rnd() < .5 ? 0 : 1) : 0 }); top = r.H + r.rise; chim(w * .27 * (rnd() < .5 ? 1 : -1), r.H, r.H + r.rise * .85 + .8, -d * .2); lampion((rnd() < .5 ? 1 : -1) * w / 2, 3.1, d / 2 + .1, 1); if (rnd() < .4) sign(w * .3, d / 2 + .2); }
  else if (kind === 'eave') { r = block({ ...B, x: 0, w, n, sides: [-1, 1], dorm: 1 + (w > 6.8), door: rnd() < .5 ? 0 : 1, k: 1.3 }); top = r.H + r.rise; chim(w * .32, r.H, top + .9, -d * .12); if (rnd() < .55) bay(-w * .22, r); lampion(-w / 2, 3.1, d / 2 + .1, -1); }
  else { r = block({ ...B, x: .5, w: w - 1, n, sides: [-1, 1], dorm: 1, k: 1.5, door: 1, roof: pick(['#737f98', '#a08064', '#857b92']) }); top = r.H + r.rise; const gw = 3.1, gz = r.zf; S.push(-w * .1, 0, gz - .9, Math.PI / 2); roofX(2.2, gw, r.H, 0, roof, 1.7, wall, { ov: .3 }); S.pop(); S.box(gw, FH, 1.1, -w * .1, r.H - FH, gz - .35, wall); push(0, 0, 0); panel(-w * .1 - gw / 2, -w * .1 + gw / 2, r.H - FH, gz + .23, FH, [1.1], { shut: 0, box: 1 }); pop(); win(-w * .1, r.H + .45, gz + .28, 0, .7, 1.05, { arch: 1 });
    turret(-w / 2 + .3, d / 2 - .4, 1.7, r.H + 1.6, wall); chim(w * .34, r.H, top + 1, -d * .1); porch(w * .25, d / 2, w * .5); lampion(w * .5, 3.1, d / 2, 1); }
  if (o.balc && kind !== 'tower') { const yb = G0 + (n - 2) * FH, zb = d / 2 + JET * (n - 1); S.box(w * .8, .16, 1.35, 0, yb - .02, zb + .6, C.wood); for (let i = 0; i <= 8; i++) S.box(.11, 1, .11, (i / 8 - .5) * w * .78, yb, zb + 1.2, C.beam); S.box(w * .82, .13, .16, 0, yb + .95, zb + 1.2, C.beam); for (const s of [-1, 0, 1]) S.add(BX, C.beam, s * w * .36, yb - .75, zb + .45, .75, 0, 0, .18, 2, .18); }
  if (o.hang) { S.box(w + .04, .3, d + .3, 0, -.36, 0, C.beam); S.box(w + .1, .16, 1.75, 0, -.15, d / 2 + .84, C.wood); S.box(w + .06, .24, .16, 0, -.36, d / 2 + 1.62, C.beam); for (let q = 0; q < 26; q++) { const t = rnd(); leafAt((rnd() - .5) * w, -.2 - t * t * 2.4, d / 2 + 1.76, 0, .3, 1, .2 + rnd() * .1, ivyC[q % 4], .35, .7); } }
  else S.box(w + .3, 6, d + .3, 0, -5.95, 0, C.stone);
  const jf = q => q < G0 ? 0 : JET * Math.min(n - 1, 1 + Math.floor((q - G0) / FH)); for (const s of [-1, 1]) if (rnd() < .68) ivy(jf, s * w / 2, d / 2, r.H * (.5 + rnd() * .5), s, w * .24, rnd() < .4);
  if (rnd() < .16) { const [a, b] = local(x, z, ry, w * .32, d / 2 + .3); spinners.push({ x: a, y: y + 2.9, z: b, ry, r: .7, v: .5 }); }
  pop(); colliders.push({ x, z, hw: w / 2, hd: d / 2, ry, top: y + r.H + r.rise * .5, roof: y + r.H + r.rise * .9, eave: y + r.H - 1.3, bot: y - (o.hang ? .5 : 1.4) }); if (kind === 'tower') { const [a, b] = local(x, z, ry, -w / 2 + .3, d / 2 - .4); colliders.push({ x: a, z: b, hw: 1.5, hd: 1.5, ry, top: y + r.H + 4, bot: y - 1.4 }); }
  function chim(cx, y0, y1, cz) { S.box(.95, y1 - y0 + 1.5, .95, cx, y0 - 1.5, cz, C.stone); S.box(1.2, .2, 1.2, cx, y1, cz, C.trim); for (const s of [-1, 1]) S.cyl(.15, .19, .62, cx + s * .24, y1 + .18, cz, C.copper, 8); if (rnd() < .4) { const [a, b] = local(x, z, ry, cx, cz); chimneys.push([a, y + y1 + .9, b]); } }
  function sign(sx, sz) { S.box(.08, .08, 1.3, sx, 3, sz + .5, C.iron); S.box(.07, .72, .95, sx, 2.12, sz + .62, C.wood); S.add(new THREE.CylinderGeometry(.24, .24, .1, 12), C.brass, sx, 2.48, sz + .62, 0, 0, Math.PI / 2); }
  function bay(bx, r) { const y0 = G0 + .75, z0 = r.zf; S.box(2.1, .3, .95, bx, y0 - .28, z0 - JET * (n - 2) + .4 - .05, C.beam); const zz = d / 2 + JET + .42; S.box(2, 1.75, .9, bx, y0, zz, C.beam); for (const q of [-.62, 0, .62]) win(bx + q, y0 + .22, zz + .42, 0, .46, 1.25); const g = new THREE.CylinderGeometry(.42, .7071, 1, 4, 1); g.rotateY(Math.PI / 4); S.add(g, SL, bx, y0 + 2.1, zz - .05, 0, 0, 0, 2.5, .75, 1.35); }
  function turret(tx, tz, R, h, wl) { S.cyl(R, R * 1.05, G0 + .1, tx, 0, tz, C.stone, 12); S.cyl(R + .12, R, .3, tx, G0 - .1, tz, C.beam, 12); S.cyl(R, R, h - G0, tx, G0, tz, wl, 12); for (let i = 0; i < 9; i++) { const a = i * .698; S.push(tx + Math.sin(a) * R, G0, tz + Math.cos(a) * R, a); S.box(.2, h - G0, .14, 0, 0, 0, C.beam); S.pop(); } S.cyl(R + .16, R + .1, .26, tx, h - .2, tz, C.beam, 12); for (const a of [-.35, -1.4, 1.05]) win(tx + Math.sin(a) * R, h - 1.9, tz + Math.cos(a) * R, a, .62, 1.3, { arch: 1 }); S.add(new THREE.ConeGeometry(R + .5, 4.6, 12), SL, tx, h + 2.35, tz); S.add(new THREE.CylinderGeometry(R + .5, R + .85, .5, 12), SL, tx, h + .05, tz); S.add(new THREE.ConeGeometry(.24, 1, 8), C.verdi, tx, h + 4.6, tz); S.ball(.17, tx, h + 5.15, tz, C.verdi); S.cyl(.02, .05, .9, tx, h + 5.2, tz, C.verdi, 5); }
  function porch(px, pz, pw) { S.add(BX, roof, px, 3.18, pz + .95, .42, 0, 0, pw + .5, .16, 2.3); S.box(pw + .3, .2, .2, px, 2.62, pz + 1.75, C.beam); for (const s of [-1, 1]) { S.box(.24, 2.65, .24, px + s * pw / 2, 0, pz + 1.75, C.beam); S.add(BX, C.beam, px + s * (pw / 2 - .35), 2.35, pz + 1.75, 0, 0, s * .8, .14, .9, .14); } }
}
export const blooming = blooms, ivyCols = ivyC;
