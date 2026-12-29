// Häuser. Alle Masse in Metern und gross genug, um sie später zu betreten (Türen 1.4 x 2.6 m, Räume ab 3 m Höhe).
import * as THREE from 'three';
import { Batch, Leaves, C } from './kit.js';
import { rnd } from './terrain.js';
import { Hash } from './layout.js';
export const S = new Batch(), G = new Batch(), IVY = new Leaves();
export const pick = a => a[Math.floor(rnd() * a.length)];
export const colliders = [], CH = new Hash(16), chimneys = [], wheels = [], flags = [], OBJS = [null];
export const solid = c => { colliders.push(c); CH.add(c, Math.hypot(c.hw, c.hd) + 2.4); return c; };
// Jedes Bauwerk bekommt eine Nummer und einen dauerhaften Schlüssel aus Art und Position (für Notizen und Gestaltung)
export function newObj(type, name, x, y, z) { const id = OBJS.length; OBJS.push({ id, type, name, key: `${type}@${Math.round(x)},${Math.round(y)},${Math.round(z)}`, x, y, z }); S.obj = G.obj = id; return id; }
export const noObj = () => { S.obj = G.obj = 0; };
export const local = (x, z, ry, lx, lz) => [x + lx * Math.cos(ry) + lz * Math.sin(ry), z - lx * Math.sin(ry) + lz * Math.cos(ry)];
export const BX = new THREE.BoxGeometry(1, 1, 1), PL = new THREE.PlaneGeometry(1, 1);
export const G0 = 3.4, FH = 3.05;                                  // Erdgeschoss, Obergeschoss
export const push = (...a) => { S.push(...a); G.push(...a); }, pop = () => { S.pop(); G.pop(); };
export const fine = fn => { S.dt = G.dt = true; fn(); S.dt = G.dt = false; };
const col = a => a.map(c => new THREE.Color(c)); export const ivyC = col(['#6f9433', '#86ab3f', '#5b8030', '#9dbb4c']); const wist = col(['#a07ad6', '#bd9aea', '#8a5fc6']), petals = [col(['#ef86b6', '#f7bcd6', '#dc5f9d']), col(['#fff4ec', '#fbdce6', '#f3e6c8']), col(['#c58af0', '#e3b6f6', '#a066d8'])], blooms = [col(['#ef6f9d', '#f79ab8']), col(['#fff2e6', '#f6c94f']), col(['#a878e0', '#e58ac0']), col(['#f6c040', '#f08a4a'])];
const beam = (w, h, x, y, z, rz = 0) => S.box(w, h, rz ? .1 : w > h ? .27 : .19, x, y, z, C.beam, 0, rz);
const cache = {}; export function archG(w, h, d) { const k = [w.toFixed(2), h.toFixed(2), d].join(); if (!cache[k]) { const s = new THREE.Shape(), r = w / 2; s.moveTo(-r, 0); s.lineTo(r, 0); s.lineTo(r, h - r); s.absarc(0, h - r, r, 0, Math.PI, false); s.lineTo(-r, 0); cache[k] = d ? new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: 7 }) : new THREE.ShapeGeometry(s, 7); } return cache[k]; }
const LV = new THREE.Vector3(), LN = new THREE.Vector3(); export const leafAt = (lx, ly, lz, nx, ny, nz, r, c, t = .35, sw = .5) => { LV.set(lx, ly, lz).applyMatrix4(S.m); LN.set(nx, ny, nz).transformDirection(S.m); IVY.leaf(LV.x, LV.y, LV.z, LN.x, LN.y, LN.z, r, c, t, sw); };
let RM = null, WM = null, WC = null;                                 // Material von Dach und Fassade des aktuellen Hauses
const roofAdd = (...a) => { S.mat = RM; S.slot = 1; S.add(...a); S.mat = S.slot = null; };
const wallAdd = (g, ...a) => { S.mat = WM; S.slot = 2; S.add(g, WC, ...a); S.mat = S.slot = null; };
const wallBox = (w, h, d, x, y, z) => wallAdd(BX, x, y + h / 2, z, 0, 0, 0, w, h, d);
export const setLook = (rm, wm, wc) => { RM = rm; WM = wm; WC = wc; };

export function win(x, y, z, ry, w, h, o = {}) {                    // Fenster: Rahmen und Scheibe, Sprossen zeichnet das Material
  push(x, y, z, ry); const fr = o.stone ? C.trim : C.beam; S.slot = 10;
  if (o.arch) { S.add(archG(w + .34, h + .2, .12), fr, 0, -.12, 0); G.mat = o.pat || null; G.add(archG(w, h, 0), C.glass, 0, 0, .15); } else { S.box(w + .34, h + .3, .13, 0, -.15, .05, fr); G.mat = o.pat || null; G.add(PL, C.glass, 0, h / 2, .14, 0, 0, 0, w, h, 1); } G.mat = null; S.slot = null;
  if (o.shut) for (const s of [-1, 1]) S.box(w * .54, h + .06, .07, s * (w * .77 + .2), -.03, .13, o.shut);
  fine(() => { S.slot = 10; S.box(w + .5, .13, .3, 0, -.24, .1, fr); S.slot = null; if (o.shut) for (const s of [-1, 1]) for (const q of [.16, .78]) S.box(w * .54, .09, .04, s * (w * .77 + .2), h * q, .19, o.shut); if (o.box) S.box(w + .2, .28, .34, 0, -.42, .32, C.beam); });
  if (o.box) { const b = pick(blooms); for (let i = 0; i < 11; i++) { const lx = (rnd() - .5) * w * 1.1; leafAt(lx, -.1 + rnd() * .16, .36 + rnd() * .14, lx * .5, 1, .6, .16 + rnd() * .06, i % 3 ? ivyC[i % 4] : b[i % b.length], .7); } for (let i = 0; i < 4; i++) leafAt((rnd() - .5) * w, -.32 - rnd() * .25, .52, 0, .3, 1, .13, ivyC[i % 4]); }
  pop();
}
export function door(x, z, big = 1, c = C.door) {                    // Rundbogentür mit Steinrahmen
  const w = 1.4 * big, h = 2.6 * Math.sqrt(big), r = w / 2; push(x, 0, z, 0); S.slot = 10; S.add(archG(w + .5, h + .28, .12), C.trim, 0, 0, -.02); S.slot = 7; S.add(archG(w, h, .1), c, 0, 0, .1); S.slot = null;
  fine(() => { S.slot = 10; for (const s of [-1, 1]) for (let i = 0; i < 4; i++) S.box(.34 + (i % 2) * .14, (h - r) / 4 - .02, .3, s * (r + .17 + (i % 2) * .07), i * (h - r) / 4, .06, i % 2 ? C.trim : C.cream); for (let i = 0; i < 7; i++) { const a = (i + .5) / 7 * Math.PI; S.add(BX, i % 2 ? C.trim : C.cream, Math.cos(a) * (r + .19), h - r + Math.sin(a) * (r + .19), .06, 0, 0, a - Math.PI / 2, (r + .2) * Math.PI / 7 * 1.04, .38, .3); } S.slot = null; for (const q of [.22, .64]) S.box(w * .8, .07, .04, 0, h * q, .21, C.iron); S.ball(.07, r * .35, 1.15, .24, C.brass, 1, 1); S.box(w + 1, .16, .95, 0, -.02, .45, C.stone); }); pop();
}
export function lampion(x, y, z, s) { fine(() => { S.box(.07, .5, .07, x, y - .35, z, C.iron); S.box(.7, .07, .07, x + s * .33, y + .1, z, C.iron); S.box(.03, .28, .03, x + s * .6, y - .16, z, C.iron); S.add(new THREE.ConeGeometry(.24, .24, 6), C.iron, x + s * .6, y - .22, z); G.cyl(.17, .12, .4, x + s * .6, y - .74, z, '#f3d9a0', 6); }); }
export function roofX(W, D, y, zc, c, k, o = {}) {                   // steiles Satteldach, First entlang x; Giebel in Fassadenfarbe
  const sp = D / 2, rise = sp * k, L = Math.hypot(sp, rise), t = Math.atan2(sp, rise), ov = o.ov ?? .55;
  for (const s of [-1, 1]) { roofAdd(BX, c, 0, y + rise / 2 + .12, zc + s * sp / 2, -s * t, 0, 0, W + ov * 2, L + .1, .2); roofAdd(BX, c, 0, y - .2, zc + s * (sp + .27), -s * (t + .3), 0, 0, W + ov * 2 - .06, .95, .17);
    for (const q of [-1, 1]) S.add(BX, C.beam, q * (W / 2 + ov), y + rise / 2 - .05, zc + s * sp / 2, -s * t, 0, 0, .16, L + .1, .34); }
  fine(() => { const n = Math.ceil((W + ov * 2) / .6); for (let i = 0; i < n; i++) roofAdd(BX, c, (i + .5) / n * (W + ov * 2) - W / 2 - ov, y + rise + .13, zc, 0, 0, (i % 2 - .5) * .06, (W + ov * 2) / n * 1.04, .17, .42); });
  const sh = new THREE.Shape(); sh.moveTo(-sp, 0); sh.lineTo(sp, 0); sh.lineTo(0, rise * .96); const gm = [WM, WC]; if (o.clad) { WM = 4; WC = o.clad; } wallAdd(new THREE.ExtrudeGeometry(sh, { depth: W, bevelEnabled: false }), -W / 2, y, zc, 0, Math.PI / 2, 0); [WM, WC] = gm;
  if (o.timber) for (const q of [-1, 1]) { const x = q * (W / 2 + .05); S.box(.16, .26, D + .1, x, y - .1, zc, C.beam); S.box(.15, rise * .9, .2, x, y, zc, C.beam); S.box(.15, .18, D * .46, x, y + rise * .5, zc, C.beam); for (const s of [-1, 1]) { S.add(BX, C.beam, x, y + rise * .25, zc + s * D * .24, s * .42, 0, 0, .13, rise * .5, .16); S.add(BX, C.beam, x, y + rise * .64, zc + s * D * .08, -s * .5, 0, 0, .12, rise * .24, .13); } }
  return rise;
}
export function roofHip(W, D, y, zc, c, k) { const rise = Math.min(W, D) / 2 * k, g = new THREE.CylinderGeometry(.13, .7071, 1, 4, 1); g.rotateY(Math.PI / 4); roofAdd(g, c, 0, y + rise / 2, zc, 0, 0, 0, W + 1.1, rise, D + 1.1); S.box(W + .7, .22, D + .7, 0, y - .16, zc, C.beam); S.cyl(.03, .07, 1.1, 0, y + rise, zc, C.brass, 6); S.ball(.15, 0, y + rise + .5, zc, C.brass); return rise; }
function panel(x0, x1, y, z, h, wins, o) {                           // Fachwerkfeld auf einer Wand, Blick +z
  const n = wins.length, bw = (x1 - x0) / n; for (let i = 0; i <= n; i++) beam(i % n ? .2 : .3, h, x0 + i * bw + (i === 0 ? .13 : i === n ? -.13 : 0), y, z); beam(x1 - x0, .2, (x0 + x1) / 2, y + h - .2, z); beam(x1 - x0, .24, (x0 + x1) / 2, y - .02, z);
  for (let i = 0; i < n; i++) { const c = x0 + (i + .5) * bw, w = wins[i]; if (w) { const hw = w / 2 + .28; for (const s of [-1, 1]) beam(.15, h, c + s * hw, y, z); beam(hw * 2, .15, c, y + .78, z); for (const s of [-1, 1]) { fine(() => beam(.12, .74, c + s * hw * .5, y + .14, z, s * .55)); const g = bw / 2 - hw; if (g > .45) beam(.16, h * .95, c + s * (hw + g * .5), y + .06, z, -s * Math.atan2(g * .8, h)); } win(c, y + 1.06, z - .02, 0, w, 1.4, { shut: o.shut && bw > w * 2 + .8 ? o.shut : 0, box: o.box && rnd() < .5, pat: o.pat }); }
    else for (const s of [-1, 1]) beam(.16, h * 1.02, c, y, z, s * Math.atan2(bw * .8, h)); }
}
function plain(x0, x1, y, z, h, wins, o) {                           // schlichte Wand: nur Fenster
  const n = wins.length, bw = (x1 - x0) / n; for (let i = 0; i < n; i++) if (wins[i]) win(x0 + (i + .5) * bw, y + .98, z - .02, 0, wins[i], 1.5, { stone: o.style !== 'holz', arch: o.arch, shut: o.shut && bw > wins[i] * 2 + .8 ? o.shut : 0, box: o.box && rnd() < .3, pat: o.pat });
}
function block(b) {                                                  // ein Hauskörper
  const { x, w, d, n, roof, k, style, jet } = b, hy = i => i ? G0 + (i - 1) * FH : 0, H = hy(n), cnt = Math.max(1, Math.round(w / 2.9)), fach = style === 'fach', solidW = style === 'stein' || style === 'ziegel', field = fach ? panel : plain; push(x, 0, b.z || 0, 0);
  if (solidW || b.g0 === 'wall') wallBox(w, G0, d, 0, 0, 0); else { S.slot = 5; S.mat = b.g0 === C.stone ? null : 11; S.box(w, G0, d, 0, 0, 0, b.g0); S.mat = S.slot = null; }
  if (b.g0 !== C.stone) S.box(w + .12, .5, d + .12, 0, -.1, 0, C.stone); if (b.quoin) fine(() => { S.slot = 10; const m = Math.floor((fach ? G0 : H) / .565); for (const sx of [-1, 1]) for (let i = 0; i < m; i++) S.box(.46 + (i % 2) * .28, .54, .5, sx * (w / 2 - .2 - (i % 2) * .14), i * .565, d / 2 - .19, i % 2 ? C.trim : C.cream); S.slot = null; });
  for (let i = 0; i < cnt; i++) { const c = (i + .5) / cnt * w - w / 2; if (b.door === i) door(c, d / 2, 1, b.dc); else win(c, 1.15, d / 2, 0, Math.min(1.25, w / cnt * .42), 1.35, { stone: 1, box: rnd() < .3, pat: b.pat }); }
  for (const s of b.sides) win(s * w / 2, 1.2, -.3, s * Math.PI / 2, 1, 1.25, { stone: 1, pat: b.pat }); if (b.back) win(0, 1.2, -d / 2, Math.PI, 1, 1.25, { stone: 1 });
  let D = d; for (let i = 1; i < n; i++) { D = d + jet * i; const zc = jet * i / 2, y = hy(i), zf = zc + D / 2, last = i === n - 1 && b.clad, gm = [WM, WC]; if (last) { WM = 4; WC = b.clad; } wallBox(w, FH, D, 0, y, zc); [WM, WC] = gm;
    if (jet) fine(() => { const jo = Math.round(w / .8); for (let q = 0; q <= jo; q++) S.box(.2, .22, .55, (q / jo - .5) * (w - .24), y - .2, zf - .15, C.beam); if (i === 1) for (const s of [-1, 1]) S.add(BX, C.beam, s * (w / 2 - .14), y - .6, zf - .32, .55, 0, 0, .2, 1.15, .2); }); else if (!fach) { S.slot = 10; S.box(w + .16, .17, D + .16, 0, y - .1, zc, style === 'holz' ? C.beam : C.trim); S.slot = null; }
    const o = { ...b, style: last ? 'holz' : style }; field(-w / 2, w / 2, y, zf + .03, FH, Array.from({ length: cnt }, () => rnd() < .92 ? Math.min(1.25, w / cnt * .42) : 0), o);
    for (const s of b.sides) { push(s * (w / 2 + .03), 0, zc, s * Math.PI / 2); field(-D / 2, D / 2, y, 0, FH, rnd() < .5 ? [0, .95, 0] : [.95, .95], { pat: b.pat, style: o.style }); pop(); } if (b.back) { push(0, 0, -d / 2 - .03, Math.PI); field(-w / 2, w / 2, y, 0, FH, [1, 0], { pat: b.pat, style: o.style }); pop(); } }
  const zc = jet * (n - 1) / 2, zf = zc + D / 2; let rise; const ro = { timber: fach || b.clad, clad: b.clad };
  if (b.hip) rise = roofHip(w, D, H, zc, roof, k * .95); else if (b.gable) { push(0, 0, zc, Math.PI / 2); rise = roofX(D, w, H, 0, roof, k, ro); pop(); if (rise > 2.9) win(0, H + .55, zf + .1, 0, .75, 1.15, { arch: 1, stone: !fach, shut: b.shut, pat: b.pat }); }
  else { rise = roofX(w, D, H, zc, roof, k, ro); if (b.dorm) for (let i = 0; i < b.dorm; i++) { const dx = ((i + .5) / b.dorm - .5) * w * .85, dz = zc + D / 2 * .52, dy = H + rise * .3; push(dx, dy, dz, 0); wallBox(1.35, 1.35, 2, 0, 0, -.6); win(0, .22, .4, 0, .68, .9, { pat: b.pat }); S.push(0, 0, -.6, Math.PI / 2); roofX(2, 1.45, 1.35, 0, roof, 1.15, { ov: .28 }); S.pop(); pop(); } }
  pop(); return { H, rise, zf, D, hy };
}
export function ivy(jf, cx, dz, top, s, spread, flower) {           // rankt um die Hausecke nach oben
  const n = Math.round(17 * top); for (let i = 0; i < n; i++) { const t = Math.pow(rnd(), .85), y = t * top, wd = spread * (1 - t * .7) * (.5 + .5 * Math.abs(Math.sin(y * .9 + cx))), a = (rnd() * 1.7 - .7) * wd, z = dz + jf(y); if (a > 0) leafAt(cx - s * a, y, z + .2, 0, .35, 1, .22 + rnd() * .15, ivyC[i % 4], .3); else leafAt(cx + s * .2, y, z + a, s, .35, 0, .22 + rnd() * .15, ivyC[i % 4], .3); }
  const pt = pick(petals); for (let i = 0; i < top * 3.5; i++) { const y = top * Math.pow(rnd(), .7), wd = spread * (1 - y / top * .7), a = (rnd() * 1.6 - .6) * wd, z = dz + jf(y), c = pt[i % 3]; if (a > 0) leafAt(cx - s * a, y, z + .3, 0, .2, 1, .14 + rnd() * .06, c, .25); else leafAt(cx + s * .3, y, z + a, s, .2, 0, .14 + rnd() * .06, c, .25); }
  if (flower) for (let q = 0; q < 6; q++) { const y = top * (.4 + rnd() * .6), a = rnd() * spread * .8, z = dz + jf(y) + .34; for (let i = 0; i < 10; i++) leafAt(cx - s * a + (rnd() - .5) * .16, y - i * .08, z + (rnd() - .5) * .14, 0, .2, 1, .12 - i * .006, wist[i % 3], .6, .8); }
}
const wpick = o => { let s = 0, r = rnd() * Object.values(o).reduce((a, b) => a + b, 0); for (const k in o) { s += o[k]; if (r < s) return k; } return Object.keys(o)[0]; };
export function makeHouse(o = {}) {                                  // Entwurf. h = Lage 0 (unten) bis 1 (oben): je höher, desto leichter die Baustoffe
  const h = o.h ?? .3, style = o.style || wpick(h < .22 ? { putz: 34, stein: 22, ziegel: 17, fach: 21, misch: 6 } : h < .55 ? { fach: 33, putz: 27, ziegel: 9, misch: 19, holz: 12 } : { holz: 37, fach: 29, misch: 22, putz: 12 });
  const kind = o.kind || (o.slim ? 'gable' : wpick({ twin: 24, gable: 30, eave: 24, tower: 9, hip: 13 })), n = Math.max(1, o.n || pick(h < .3 ? [2, 3, 3, 4] : h < .65 ? [2, 3, 3] : [2, 2, 3])), jet = style === 'fach' ? .35 : style === 'misch' ? .22 : 0, d = o.slim ? 5 + rnd() * .8 : 5.6 + rnd() * 1.3;
  const w = o.slim ? 4.2 + rnd() * .9 : { twin: 8.2 + rnd() * 1.6, gable: 4.8 + rnd() * 1.6, eave: 6 + rnd() * 1.8, tower: 7.6 + rnd() * 1.2, hip: 5.6 + rnd() * 1.6 }[kind], N = kind === 'tower' ? Math.min(3, Math.max(2, n)) : n;
  return { kind, style, n: N, w, d, jet, k: kind === 'eave' ? 1.1 + rnd() * .5 : 1.3 + rnd() * .75, H: G0 + (N - 1) * FH };
}
export function placeHouse(p, x, y, z, ry, o = {}) {
  const { kind, style, n, w, d, k, jet } = p, st = { fach: [2, pick(C.walls)], misch: [11, pick(C.walls)], putz: [rnd() < .5 ? 11 : 2, pick(C.walls)], stein: [rnd() < .5 ? 12 : 1, pick(['#d9c6a6', '#cdb793', '#e2d6c2', '#c4b8a8'])], ziegel: [7, pick(C.brick)], holz: [4, pick(C.clad)] }[style];
  const roof = pick(C.roofs), rm = { '#69748c': 8, '#737f98': 8, '#5f6a72': 8, '#857b92': 8, '#5a9a96': 10, '#d0a24c': rnd() < .6 ? 9 : 3 }[roof] ?? 3, clad = style === 'misch' ? pick(C.clad) : 0, r0 = rnd(), g0 = style === 'putz' ? (r0 < .6 ? 'wall' : C.stone) : r0 < .5 ? C.stone : pick(['#ecc98f', '#e0bb82', '#f5dfb4', '#e9dcc4']), pat = pick([20, 20, 20, 21, 21, 23, rnd() < .25 ? 22 : 20]);
  newObj('haus', { fach: 'Fachwerkhaus', misch: 'Putzhaus mit Holzgiebel', putz: 'Putzhaus', stein: 'Steinhaus', ziegel: 'Ziegelhaus', holz: 'Holzhaus' }[style], x, y, z); setLook(rm, ...st); const B = { roof, g0, style, jet, clad, shut: rnd() < .7 ? pick(C.shut) : 0, dc: rnd() < .55 ? C.door : pick(C.shut), box: 1, k, d, pat, back: o.back, quoin: style === 'putz' ? rnd() < .55 : g0 !== C.stone && style === 'fach' }; push(x, y, z, ry); let r, top;
  if (kind === 'twin') { const wb = w * (.46 + rnd() * .08), wa = w - wb, s = rnd() < .5 ? 1 : -1, nb = n, na = Math.max(1, n - (rnd() < .65 ? 1 : 0)), a = block({ ...B, x: -s * wb / 2, w: wa, n: na, sides: [-s], k: 1.25, dorm: rnd() < .5 ? 1 : 0, door: rnd() < .5 ? 0 : -1, d: d - .3 }); r = block({ ...B, x: s * wa / 2, w: wb, n: nb, sides: na < nb ? [s, -s] : [s], gable: 1, door: 0, z: .15 }); top = r.H + r.rise; lampion(-s * w / 2, 3.1, d / 2 + .1, -s); chim(-s * (w / 2 - .7), a.H, a.rise + a.H + .9, -.8); if (rnd() < .4) sign(s * (wa / 2) - s * wb * .4, d / 2 + .2); }
  else if (kind === 'gable') { r = block({ ...B, x: 0, w, n, sides: [-1, 1], gable: 1, door: w > 5.9 ? (rnd() < .5 ? 0 : 1) : 0 }); top = r.H + r.rise; chim(w * .27 * (rnd() < .5 ? 1 : -1), r.H, r.H + r.rise * .85 + .8, -d * .2); lampion((rnd() < .5 ? 1 : -1) * w / 2, 3.1, d / 2 + .1, 1); if (rnd() < .3) sign(w * .3, d / 2 + .2); }
  else if (kind === 'eave') { r = block({ ...B, x: 0, w, n, sides: [-1, 1], dorm: 1 + (w > 6.8), door: rnd() < .5 ? 0 : 1 }); top = r.H + r.rise; chim(w * .32, r.H, top + .9, -d * .12); if (n > 1 && rnd() < .45) bay(-w * .22, r); lampion(-w / 2, 3.1, d / 2 + .1, -1); }
  else if (kind === 'hip') { r = block({ ...B, x: 0, w, n, sides: [-1, 1], hip: 1, door: rnd() < .5 ? 0 : 1, arch: rnd() < .5 }); top = r.H + r.rise; chim(w * .3, r.H, r.H + r.rise * .6 + .9, -d * .2); lampion(w / 2, 3.1, d / 2 + .1, 1); }
  else { r = block({ ...B, x: .5, w: w - 1, n, sides: [-1, 1], dorm: 2, k: 1.4, door: 1 }); top = r.H + r.rise; turret(-w / 2 + .3, d / 2 - .4, 1.7, r.H + 1.6); chim(w * .34, r.H, top + 1, -d * .1); if (rnd() < .6) porch(w * .25, d / 2, w * .5); lampion(w * .5, 3.1, d / 2, 1); }
  if (o.balc && n > 1 && kind !== 'tower') { const yb = G0 + (n - 2) * FH, zb = d / 2 + jet * (n - 1); S.slot = 9; S.box(w * .8, .16, 1.35, 0, yb - .02, zb + .6, C.wood); S.box(w * .82, .13, .16, 0, yb + .95, zb + 1.2, C.beam); fine(() => { for (let i = 0; i <= 8; i++) S.box(.11, 1, .11, (i / 8 - .5) * w * .78, yb, zb + 1.2, C.beam); }); S.slot = null; for (const s of [-1, 1]) S.add(BX, C.beam, s * w * .36, yb - .75, zb + .45, .75, 0, 0, .18, 2, .18); }
  const jf = q => q < G0 ? 0 : jet * Math.min(n - 1, 1 + Math.floor((q - G0) / FH)); for (const s of [-1, 1]) if (rnd() < (style === 'fach' ? .4 : .5)) ivy(jf, s * w / 2, d / 2, r.H * (.5 + rnd() * .5), s, w * .24, rnd() < .35);
  if (!o.hang) S.box(w + .3, o.deep || 5, d + .3, 0, -(o.deep || 5) + .05, 0, C.stone);
  const [tx, tz] = local(x, z, ry, w * (rnd() - .5) * .5, 0), wr = rnd(); if (wr < .24) wheels.push({ x: tx, y: y + top + 1.5, z: tz, r: .7 + rnd() * .7, pole: 2.4, c: Math.floor(rnd() * 8) }); else if (wr < .5) flags.push([tx, y + top - .3, tz, 1.5 + rnd(), Math.floor(rnd() * 9)]);
  pop(); noObj(); solid({ x, z, hw: w / 2, hd: d / 2, ry, top: y + r.H + r.rise * .5, roof: y + r.H + r.rise * .9, eave: y + r.H - 1.3, bot: y - (o.hang ? .5 : 1.4) }); if (kind === 'tower') { const [a, b] = local(x, z, ry, -w / 2 + .3, d / 2 - .4); solid({ x: a, z: b, hw: 1.5, hd: 1.5, ry, top: y + r.H + 4, bot: y - 1.4 }); }
  return { top: y + top };
  function chim(cx, y0, y1, cz) { S.slot = 10; S.box(.95, y1 - y0 + 1.5, .95, cx, y0 - 1.5, cz, C.stone); fine(() => { S.box(1.2, .2, 1.2, cx, y1, cz, C.trim); for (const s of [-1, 1]) S.cyl(.15, .19, .62, cx + s * .24, y1 + .18, cz, C.copper, 8); }); S.slot = null; if (rnd() < .3) { const [a, b] = local(x, z, ry, cx, cz); chimneys.push([a, y + y1 + .9, b]); } }
  function sign(sx, sz) { fine(() => { S.box(.08, .08, 1.3, sx, 3, sz + .5, C.iron); S.box(.07, .72, .95, sx, 2.12, sz + .62, C.wood); S.add(new THREE.CylinderGeometry(.24, .24, .1, 12), C.brass, sx, 2.48, sz + .62, 0, 0, Math.PI / 2); }); }
  function bay(bx) { const y0 = G0 + .75, zz = d / 2 + jet + .42; S.box(2, 1.75, .9, bx, y0, zz, C.beam); for (const q of [-.62, 0, .62]) win(bx + q, y0 + .22, zz + .42, 0, .46, 1.25, { pat }); const g = new THREE.CylinderGeometry(.42, .7071, 1, 4, 1); g.rotateY(Math.PI / 4); roofAdd(g, roof, bx, y0 + 2.1, zz - .05, 0, 0, 0, 2.5, .75, 1.35); }
  function turret(tx, tz, R, h) { S.cyl(R, R * 1.05, G0 + .1, tx, 0, tz, C.stone, 12); wallAdd(new THREE.CylinderGeometry(R, R, h - G0, 12), tx, G0 + (h - G0) / 2, tz); S.cyl(R + .16, R + .1, .26, tx, h - .2, tz, C.beam, 12); if (style === 'fach') for (let i = 0; i < 9; i++) { const a = i * .698; S.push(tx + Math.sin(a) * R, G0, tz + Math.cos(a) * R, a); S.box(.2, h - G0, .14, 0, 0, 0, C.beam); S.pop(); } for (const a of [-.35, -1.4, 1.05]) win(tx + Math.sin(a) * R, h - 1.9, tz + Math.cos(a) * R, a, .62, 1.3, { arch: 1, pat }); roofAdd(new THREE.ConeGeometry(R + .5, 4.6, 12), roof, tx, h + 2.35, tz); roofAdd(new THREE.CylinderGeometry(R + .5, R + .85, .5, 12), roof, tx, h + .05, tz); S.slot = 10; S.add(new THREE.ConeGeometry(.24, 1, 8), C.brass, tx, h + 4.6, tz); S.slot = null; const [a, b] = local(x, z, ry, tx, tz); flags.push([a, y + h + 4.8, b, 1.6, Math.floor(rnd() * 9)]); }
  function porch(px, pz, pw) { roofAdd(BX, roof, px, 3.18, pz + .95, .42, 0, 0, pw + .5, .16, 2.3); S.box(pw + .3, .2, .2, px, 2.62, pz + 1.75, C.beam); for (const s of [-1, 1]) S.box(.24, 2.65, .24, px + s * pw / 2, 0, pz + 1.75, C.beam); }
}
