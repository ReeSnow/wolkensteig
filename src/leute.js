// Einfache, runde Figuren: grosser Kopf, Punktaugen, weiche Kleidung. Wenige feste Teile (Rumpf, Kopf, Arme, Beine), dadurch leicht zu zeichnen.
// leute({ g: 'w' | 'm', haut, haar, stoff, akzent, hose, schuh, augen }) -> THREE.Group mit anim(dt, tempo, luft, winken) und body
import * as THREE from 'three';
const PI = Math.PI, TAU = PI * 2, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t, ss = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const V = (x, y, z) => new THREE.Vector3(x, y, z), misch = (a, b, t) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), t).getHexString();
const mat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
class Netz {
  constructor() { this.p = []; this.n = []; this.c = []; }
  add(g, farbe, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1) { return this.addM(g, farbe, new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), Array.isArray(s) ? V(...s) : V(s, s, s))); }
  addM(g0, farbe, M) {                                                 // farbe: Ton oder Funktion (Punkt in Teil-Koordinaten) -> Ton
    const g = g0.index ? g0.toNonIndexed() : g0, P = g.attributes.position, N = g.attributes.normal, R = new THREE.Matrix3().getNormalMatrix(M), p = V(), q = V(), c = new THREE.Color();
    for (let i = 0; i < P.count; i++) { p.fromBufferAttribute(P, i); { const v = typeof farbe === 'function' ? farbe(p, i) : farbe; v.isColor ? c.copy(v) : c.set(v); } p.applyMatrix4(M); q.fromBufferAttribute(N, i).applyMatrix3(R).normalize(); this.p.push(p.x, p.y, p.z); this.n.push(q.x, q.y, q.z); this.c.push(c.r, c.g, c.b); }
    return this;
  }
  mesh() { const g = new THREE.BufferGeometry(); for (const [k, a] of [['position', this.p], ['normal', this.n], ['color', this.c]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, 3)); const m = new THREE.Mesh(g, mat); m.castShadow = true; return m; }
}
const netz = fn => { const n = new Netz(); fn(n); return n.mesh(); };
const ball = (n = 14, m = 10) => new THREE.SphereGeometry(1, n, m);
const weich = (P, n = 3) => new THREE.CatmullRomCurve3(P.map(q => V(q[0], q[1], 0)), false, 'centripetal').getPoints((P.length - 1) * n).map(q => new THREE.Vector2(Math.max(0, q.x), q.y));
const dreh = (P, n = 24) => new THREE.LatheGeometry(weich(P), n);
function schlauch(P, R, n = 8) {                                      // weicher Schlauch mit runden Enden
  const K = new THREE.CatmullRomCurve3(P.map(p => V(...p))), m = Math.max(8, (P.length - 1) * 3), F = K.computeFrenetFrames(m), pos = [], idx = [], L = K.getLength();
  for (let i = 0; i <= m; i++) { const t = i / m, q = t * (R.length - 1), j = Math.min(R.length - 2, Math.floor(q)); let r = lerp(R[j], R[j + 1], q - j); const e = Math.min(t, 1 - t) * L; if (e < r) r *= Math.sqrt(Math.max(0, 1 - (1 - e / r) ** 2)); const c = K.getPointAt(t); for (let k = 0; k <= n; k++) { const a = k / n * TAU; pos.push(...c.clone().addScaledVector(F.normals[i], Math.cos(a) * r).addScaledVector(F.binormals[i], Math.sin(a) * r).toArray()); } }
  for (let i = 0; i < m; i++) for (let k = 0; k < n; k++) { const a = i * (n + 1) + k, b = a + n + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
  return fertig(pos, idx);
}
function fertig(pos, idx) {                                            // glatte Normalen, auch über die Naht hinweg
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); const n = g.attributes.normal, M = new Map();
  for (let i = 0; i < n.count; i++) { const k = [0, 1, 2].map(j => Math.round(pos[i * 3 + j] * 5e3)).join(); M.has(k) ? M.get(k).push(i) : M.set(k, [i]); }
  for (const l of M.values()) if (l.length > 1) { const s = V(0, 0, 0); for (const i of l) s.add(V(n.getX(i), n.getY(i), n.getZ(i))); s.normalize(); for (const i of l) n.setXYZ(i, s.x, s.y, s.z); } return g;
}
// ---- Chibi-Kopf: hohe runde Stirn, volle Wangen weit unten, kleines Kinn, flacheres Gesicht. a = Winkel ab Gesichtsmitte, e = Höhenwinkel
const KR = [.392, .412, .392], kopf = (a, e, d = 0, pw = 1) => {
  const c = Math.pow(Math.max(0, Math.cos(e)), pw), y = Math.sin(e), t = Math.max(0, -y), vorn = Math.max(0, Math.cos(a)), wange = Math.exp(-(((y + .46) / .26) ** 2)) * ss(-.1, .45, Math.cos(a)), kinn = ss(.5, 1, t);
  let x = Math.sin(a) * c * (1 + .085 * wange * Math.min(1, Math.abs(Math.sin(a)) * 1.6)) * (1 - .14 * kinn), z = Math.cos(a) * c; if (z > 0) z *= 1 - .1 * vorn * c + .05 * wange * (1 - Math.abs(Math.sin(a))) + .04 * kinn; else z *= 1.07 - .2 * ss(.25, 1, t);
  return [x * (KR[0] + d), (y < 0 ? y * (1 - .05 * ss(.45, 1, t)) : y * 1.02) * (KR[1] + d), z * (KR[2] + d)]; };
const aufKopf = (a, e, d = 0) => { const p = V(...kopf(a, e, d)), u = V(...kopf(a + .02, e, d)).sub(V(...kopf(a - .02, e, d))), v = V(...kopf(a, e + .02, d)).sub(V(...kopf(a, e - .02, d))), n = u.cross(v).normalize(), x = V(0, 1, 0).cross(n).normalize(), y = n.clone().cross(x); return new THREE.Matrix4().makeBasis(x, y, n).setPosition(p); };
function kopfnetz(na = 34, nv = 24) { const pos = [], idx = []; for (let v = 0; v <= nv; v++) for (let u = 0; u <= na; u++) pos.push(...kopf(u / na * TAU, lerp(PI / 2, -PI / 2, v / nv))); for (let v = 0; v < nv; v++) for (let u = 0; u < na; u++) { const q = v * (na + 1) + u, b = q + na + 1; idx.push(q, b, q + 1, q + 1, b, b + 1); } return fertig(pos, idx); }
function fleck(a, e, ra, re) { const pos = [], idx = [], n = 22; for (let i = 0; i <= 3; i++) for (let k = 0; k <= n; k++) { const w = k / n * TAU, r = i / 3; pos.push(...kopf(a + Math.cos(w) * ra * r, e + Math.sin(w) * re * r, .004)); } for (let i = 0; i < 3; i++) for (let k = 0; k < n; k++) { const q = i * (n + 1) + k, b = q + n + 1; idx.push(q, b, q + 1, q + 1, b, b + 1); } const g = fertig(pos, idx); g.userData = { n: n + 1 }; return g; }
// Haarhülle in einem Stück: saum(a) = Höhenwinkel der Haarkante, haeng(a) = 0 anliegend .. 1 fällt gerade herab, welle(a, t) = Strähnen
function haarhuelle({ saum, haeng = () => 0, d = .05, welle = () => 0 }) {
  const na = 108, nv = 12, pos = [], idx = []; for (let v = 0; v <= nv + 3; v++) for (let u = 0; u <= na; u++) {
    const a = u / na * TAU - PI, S = saum(a), h = haeng(a), t = Math.min(1, v / nv), e = lerp(PI / 2, S, t), rand = v <= nv ? Math.sqrt(1 - Math.pow(t, 7) * .72) : [.1, -.25, -.7][v - nv - 1], D = d * rand + (v <= nv ? welle(a, t) : 0), p = kopf(a, e, D, e < 0 ? lerp(1, .2, h) : 1); if (v > nv) p[1] += (v - nv - 1) * .02; pos.push(...p); }
  for (let v = 0; v < nv + 3; v++) for (let u = 0; u < na; u++) { const q = v * (na + 1) + u, b = q + na + 1; idx.push(q, b, q + 1, q + 1, b, b + 1); } return fertig(pos, idx);
}
// Eine Strähne: flacher, geschwungener Körper entlang einer Kurve, liegt mit der Breitseite am Kopf und läuft spitz aus
function locke(P, W, D = .5, m = 14, n = 8) {
  const K = new THREE.CatmullRomCurve3(P.map(p => V(...p)), false, 'centripetal'), pos = [], idx = []; let seite = null;
  for (let i = 0; i <= m; i++) { const t = i / m, c = K.getPoint(t), T = K.getTangent(t), aus = V(c.x, (c.y - .02) * .55, c.z).normalize(), neu = T.clone().cross(aus), l = neu.length(); neu.normalize(); if (seite) { if (neu.dot(seite) < 0) neu.negate(); neu.lerp(seite, l < .4 ? .92 : .45); } seite = neu.addScaledVector(T, -neu.dot(T)).normalize().clone(); const nor = seite.clone().cross(T).normalize(), q = t * (W.length - 1), j = Math.min(W.length - 2, Math.floor(q)), f = q - j, w = lerp(W[j], W[j + 1], f * f * (3 - 2 * f));
    for (let k = 0; k <= n; k++) { const a = k / n * TAU; pos.push(...c.clone().addScaledVector(seite, Math.cos(a) * w).addScaledVector(nor, Math.sin(a) * w * D).toArray()); } }
  for (let i = 0; i < m; i++) for (let k = 0; k < n; k++) { const a = i * (n + 1) + k, b = a + n + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); } return fertig(pos, idx);
}
// ---- Frisuren: glatte Kappe, darüber geschwungene Strähnen
const HK = new THREE.Color('#cfd6ff');
export const FRISUREN = { wellen: 'Wellen', dutts: 'Zwei Dutts', seitenzopf: 'Seitenzopf', schwanz: 'Pferdeschwanz', lang: 'Lange Haare', strubbel: 'Strubbel', stachel: 'Stacheln', scheitel: 'Seitenscheitel' };
function frisur(n, st, hc, band = '#f2c14e') {
  const F0 = new THREE.Color(hc), mal = k => F0.clone().multiplyScalar(k), T = [1, 1.09, .92], X1 = new THREE.Color(), dkl = F0.r + F0.g + F0.b < .35, ton = i => p => { const unten = 1 - .3 * ss(.05, -.6, p.y), glanz = Math.exp(-(((p.y - .3 - .035 * Math.cos(Math.atan2(p.x, p.z) * 5)) / .075) ** 2)); X1.copy(mal(T[i % 3] * unten * (1 + glanz * (dkl ? .75 : .3)))); if (dkl) X1.lerp(HK, glanz * .06); return X1; };
  let z = 0; const L = (P, W, D, m) => n.add(locke(P, W, D, m), ton(z++)), H = (a, e, d) => kopf(a, e, d), F = (a, y, r) => [Math.sin(a) * r, y, Math.cos(a) * r * .97], R0 = .43;
  const kappe = (hinten, seite, p = 0) => n.add(haarhuelle({ saum: a => { const q = Math.abs(a), v = lerp(1.06, .42, Math.pow(clamp(Math.abs(a - p) / .62), .75)); return lerp(lerp(v, seite, ss(.75, 1.15, q)), hinten, ss(1.45, 1.9, q)); }, d: .05 }), ton(0));
  // Vorhang: Strähnen vom Scheitel nach links und rechts über die Stirn, die äusseren am längsten
  const vorhang = (p, seiten, w = .1) => { for (const [ae, ee, fl, b = 1] of seiten) { const s = Math.sign(ae - p), k = Math.abs(ae - p); L([H(p - s * .05, 1.3, .035), H(lerp(p, ae, .34), .98, .068), H(lerp(p, ae, .78), lerp(.62, ee, .42), .085), H(ae, ee + .02, .062), H(ae + s * fl * .5, ee - .15, .06 + fl * .3)], [.02, w * b * .95, w * b * 1.18, w * b * .72, .003], .34); } };
  const wirbel = (r = .1, s = 1) => L([[.0, .41, -.03], [s * .02, .41 + r * .8, -.03], [s * (.03 + r * .8), .43 + r, .0], [s * (.05 + r * 1.6), .41 + r * .55, .03]], [.026, .036, .034, .003], .6, 10);
  const haken = (a, y0, y1, r, w, roll = .09, q = 1, kopfan = 0) => { const s = Math.sign(a) || 1, P = kopfan ? [H(a, 1.42, .03), H(a, .95, .058), H(a, .4, .07)] : [F(a, y0, r)]; P.push(F(a * 1.02, lerp(y0, y1, .45), r + .04), F(a + s * .02, y1 + .07, r + .012), F(a + s * .07 * q, y1 - .015, r + .045), F(a + s * .15 * q, y1 - .015, r + .06 + roll), F(a + s * .19 * q, y1 + .055, r + .06 + roll), F(a + s * .16 * q, y1 + .075, r + .035 + roll * .7)); L(P, kopfan ? [.03, w * .75, w, w * 1.02, w * .95, w * .74, w * .48, w * .26, .003] : [w * .5, w, w * .95, w * .74, w * .48, w * .26, .003], .4, kopfan ? 26 : 20); };
  const schleife = (x, y, zz, g = 1, ry = 0) => { const M = new THREE.Matrix4().compose(V(x, y, zz), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, 0)), V(g, g, g)), am = (geo, tx, ty, rz, sk) => n.addM(geo, band, M.clone().multiply(new THREE.Matrix4().compose(V(tx, ty, 0), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, rz)), V(...sk)))); for (const q of [-1, 1]) { am(ball(12, 8), q * .072, .012, q * .35, [.068, .046, .026]); am(ball(10, 8), q * .035, -.06, -q * .5, [.022, .06, .012]); } am(ball(10, 8), 0, 0, 0, [.026, .028, .032]); };
  const bahn = (a, y1, w, aus = .03, dr = 0, hoch = 0, unten = 0) => { const Y = Math.max(y1, -.2), tief = y1 < -.3; const P = [H(a, 1.42, .03), H(a, .95, .058), H(a, .42, .072)]; if (tief) P.push(F(a + dr * .1, -.06, .462), F(a + dr * .3, y1 + .16, .452 + unten)); else P.push(F(a + dr * .3, lerp(.16, y1, .55), .455)); P.push(F(a + dr * .7, y1 + .03, .435 + unten + aus * .5), F(a + dr, y1 - .02 + hoch, .44 + unten + aus)); L(P, tief ? [.03, w * .75, w, w * 1.04, w * .95, w * .55, .003] : [.03, w * .75, w, w * .9, w * .55, .003], .34, 16); };
  const nacken = (N, y1, w, roll, bis = 1.05) => { for (let i = 0; i < N; i++) { const a = lerp(bis, TAU - bis, i / (N - 1)), A = a > PI ? a - TAU : a; haken(A, .02, y1 + (i % 2 ? .04 : -.02), R0, w, roll * (i % 2 ? .75 : 1.1), i % 2 ? .6 : 1, 1); } };
  if (st === 'wellen') { kappe(-.55, -.4, .28); nacken(12, -.36, .135, .07); vorhang(.28, [[-1.12, -.12, .12, 1.1], [-.78, .1, .1], [-.36, .27, .1, .95], [1.14, -.12, .12, 1.05], [.82, .12, .1, .9]]); wirbel(.1); }
  else if (st === 'dutts') { kappe(-.5, -.1, 0); for (let i = 0; i < 12; i++) bahn(lerp(1.32, TAU - 1.32, i / 11), -.27 - (i % 2) * .03, .125, -.05);
    for (const s of [-1, 1]) { const C = V(s * .3, .39, -.04); for (let i = 0; i < 6; i++) { const w = i / 6 * TAU, u = V(Math.cos(w), 0, Math.sin(w)), v = V(Math.cos(w + 1.5), 0, Math.sin(w + 1.5)); L([C.clone().addScaledVector(u, .05).add(V(0, -.09, 0)), C.clone().addScaledVector(u, .125), C.clone().addScaledVector(u, .07).addScaledVector(v, .05).add(V(0, .1, 0)), C.clone().addScaledVector(v, .02).add(V(0, .12, 0))].map(q => q.toArray()), [.045, .078, .066, .015], .5, 10); } n.add(ball(14, 10), ton(2), C.x, C.y, C.z, 0, 0, 0, .115); n.add(new THREE.TorusGeometry(.085, .024, 8, 18), band, s * .262, .305, -.04, PI / 2, 0, 0); L([H(s * 1.12, .25, .05), F(s * 1.16, -.1, .425), F(s * 1.2, -.27, .455), F(s * 1.12, -.42, .43), F(s * 1.24, -.53, .455), F(s * 1.3, -.5, .5)], [.04, .056, .05, .044, .026, .004], .6, 18); }
    vorhang(.0, [[-1.08, -.06, .1, 1], [-.7, .12, .1], [-.3, .3, .06, .8], [1.08, -.06, .1, 1], [.7, .12, .1], [.3, .3, .06, .8]]); }
  else if (st === 'seitenzopf') { kappe(-.55, -.2, .42); for (let i = 0; i < 12; i++) bahn(lerp(1.2, TAU - 1.2, i / 11), -.3 - (i % 2) * .03, .135, -.05);
    vorhang(.42, [[-1.2, -.18, .06, 1.15], [-.86, .08, .1, 1.05], [-.45, .24, .1], [1.14, -.14, .16, 1], [.86, .14, .12, .85]]); wirbel(.08);
    const X = i => .43 - i * .006, Y = i => -.2 - i * .073, Zz = i => .13 + i * .022; for (let i = 0; i < 7; i++) { const w = lerp(.075, .044, i / 6); for (const s of [-1, 1]) L([[X(i) + s * w * .95, Y(i) + .055, Zz(i)], [X(i) + s * w * .75, Y(i) - .005, Zz(i) + .035], [X(i) - s * w * .15, Y(i) - .06, Zz(i) + .03]], [w * .35, w * .78, w * .3], .75, 8); n.add(ball(10, 8), ton(2), X(i), Y(i), Zz(i) - .01, 0, 0, 0, [w * .95, .06, w * .7]); } schleife(X(7) - .005, Y(7) + .015, Zz(7) + .035, .72, .5); for (const s of [-1, 0, 1]) L([[X(7), Y(7), Zz(7)], [X(7) + s * .03, Y(7) - .06, Zz(7) + .01], [X(7) + s * .02 + .02, Y(7) - .13, Zz(7) + .02]], [.024, .034, .003], .7, 8); }
  else if (st === 'schwanz') { kappe(-.5, -.1, .2); for (let i = 0; i < 15; i++) { const a = lerp(1.1, TAU - 1.1, i / 14); L([H(a, -.4 - .1 * Math.cos(a), .01), H(a, .05, .055), H(a + (a < PI ? -.1 : .1), .6, .06), [.17, .42, -.17]], [.02, .1, .1, .04], .34); }
    const C = [.21, .43, -.2]; for (let i = 0; i < 7; i++) { const w = i / 7 * TAU, dx = Math.cos(w) * .06, dz = Math.sin(w) * .06, k = i % 2 ? .04 : 0; L([C, [C[0] + .13 + dx, C[1] + .1 + dz * .4, C[2] - .03 + dz], [C[0] + .29 + dx * 1.3, C[1] - .08, C[2] + dz * 1.5], [C[0] + .27 + dx * 1.3, C[1] - .36, C[2] + dz * 1.5], [C[0] + .3 + dx, C[1] - .62 + k, C[2] + .02 + dz], [C[0] + .4 + dx * .8, C[1] - .72 + k, C[2] + .05 + dz * .8], [C[0] + .43 + dx * .5, C[1] - .65 + k, C[2] + .06]], [.04, .08, .094, .088, .066, .03, .004], .7, 20); }
    schleife(.215, .455, -.1, 1.5, .25); vorhang(.2, [[-1.1, -.16, .1, 1.05], [-.74, .08, .1], [-.32, .26, .08, .9], [1.12, -.16, .12, 1], [.8, .12, .1, .9]]); for (const s of [-1, 1]) haken(s * 1.2, .1, -.42, .4, .045, .07); }
  else if (st === 'lang') { kappe(-.6, -.45, .12); for (let i = 0; i < 15; i++) { const a = lerp(1.02, TAU - 1.02, i / 14); bahn(a, -.76 + (i % 2) * .05, .14, .02, 0, 0, Math.abs(a - PI) > 1.4 ? .02 : -.01); } vorhang(.12, [[-1.16, -.3, .02, 1.15], [-.84, -.02, .06, 1.05], [-.44, .24, .06, .95], [1.16, -.3, .02, 1.15], [.86, .0, .06, 1.0], [.52, .26, .06, .8]]); wirbel(.06); }
  else if (st === 'stachel') { kappe(-.45, -.08, -.12); const S = (a, e, len, w, hoch = 0) => { const A = H(a, Math.min(1.45, e + .75), -.005), B = H(a, e + .12, .075), c = H(a, e - .08, .1 + len * .45), D = H(a, e - .2, .06 + len); D[1] += hoch; L([A, B, c, D], [w * .35, w * 1.12, w * .74, .003], .42, 12); };
    for (let i = 0; i < 9; i++) S(lerp(1.75, TAU - 1.75, i / 8), -.42 + (i % 2) * .08, .1, .1, -.03); for (let i = 0; i < 9; i++) S(lerp(1.3, TAU - 1.3, i / 8), .05 + (i % 2) * .1, .17, .11, .02); for (let i = 0; i < 7; i++) S(lerp(1.15, TAU - 1.15, i / 6) + .2, .55, .19, .11, .07); for (const s of [-1, 1]) S(s * 1.22, -.12, .1, .085, -.03);
    vorhang(-.12, [[-1.06, .02, .3, .95], [-.7, .16, .2, .95], [-.36, .3, .1, .8], [1.06, .02, .3, 1], [.72, .1, .24, 1], [.3, .24, .16, .9]]); for (const [x, w] of [[.12, 1], [-.1, -1], [.02, .3]]) L([[x * .3, .39, -.04], [x * .6, .48, -.05], [x * 1.3 + w * .05, .53 + (1 - Math.abs(w)) * .05, -.05]], [.075, .06, .003], .6, 9); }
  else if (st === 'strubbel') { kappe(-.45, -.08, -.26);
    for (let i = 0; i < 11; i++) { const a = lerp(1.62, TAU - 1.62, i / 10); bahn(a, -.24 - (i % 2) * .05, .13, .05, (i % 2 ? .16 : -.12), .02); } for (let i = 0; i < 9; i++) { const a = lerp(1.32, TAU - 1.32, i / 8), v = a > PI ? -1 : 1; bahn(a, -.0 - (i % 3) * .05, .13, .055, v * (i % 2 ? .22 : .12), .0); } for (const s of [-1, 1]) L([H(s * 1.14, .4, .04), H(s * 1.17, .05, .06), H(s * 1.16, -.2, .055), H(s * 1.26, -.38, .06)], [.035, .06, .046, .003], .5, 10);
    vorhang(-.26, [[-1.1, .0, .34, 1], [-.76, .16, .2, .85], [1.1, -.0, .36, 1.05], [.78, .08, .26, 1.05], [.4, .18, .2, 1], [.02, .3, .16, .8]]); wirbel(.095, 1); wirbel(.06, -1); }
  else { kappe(-.5, -.05, -.55); for (let i = 0; i < 12; i++) bahn(lerp(1.55, TAU - 1.55, i / 11), -.2 - (i % 2) * .04, .125, -.03); for (const s of [-1, 1]) L([H(s * 1.18, .5, .04), H(s * 1.18, .15, .05), H(s * 1.16, -.16, .035)], [.05, .07, .006], .4, 8);
    vorhang(-.55, [[-1.12, .12, .1, .9], [1.14, .06, .16, 1.15], [.86, .24, .18, 1.15], [.42, .36, .18, 1.1], [-.02, .46, .16, .9]]); wirbel(.05, 1); }
}
const um = (a, m) => { let q = a - m; while (q > PI) q -= TAU; while (q < -PI) q += TAU; return q; };

const GR = 1.18;                                                        // Grösse in der Welt
export function leute(o = {}) {
  const w = o.g !== 'm', haut = o.haut || '#f3c9a8', hc = o.haar || (w ? '#c8703c' : '#6b4630'), st = o.stoff || (w ? '#d9818a' : '#4f8f8a'), ak = o.akzent || (w ? '#fbeed6' : '#e8a04a'), hose = o.hose || (w ? '#f6e6cc' : '#7a6450'), schuh = o.schuh || '#7d5038', auge = o.augen || '#3b2a2e';
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body); const HY = .42, SY = 1.0;
  // ---- Rumpf: ein weicher Kittel in A-Form
  const saumY = w ? .33 : .43, saumR = w ? .365 : .31;
  body.add(netz(n => {
    const sz = .86, K = [[.0, saumY + .05], [saumR * .8, saumY + .035], [saumR * .97, saumY + .002], [saumR, saumY + .03], [saumR * .965, saumY + .1], [lerp(saumR, .17, .45), .68], [.2, .88], [.172, .98], [.12, 1.05], [0, 1.07]];
    n.add(dreh(K), p => p.y < saumY + .068 ? ak : st, 0, 0, 0, 0, 0, 0, [1, 1, sz]);
    if (w) {                                                           // Kleid: runder Kragen, Schürzentasche, Knöpfe
      n.add(dreh([[.09, 1.075], [.15, 1.045], [.205, .985], [.212, .965], [.196, .962], [.14, 1.0]], 24), ak, 0, .008, 0, 0, 0, 0, [1, 1, .92]);
      for (const s of [-1, 1]) n.add(ball(14, 10), ak, s * .068, .978, .152, -.55, 0, s * .28, [.078, .052, .022]);
      n.add(ball(10, 8), '#e2b04e', 0, .935, .176, 0, 0, 0, [.02, .02, .013]); n.add(ball(10, 8), '#e2b04e', 0, .865, .187, 0, 0, 0, [.02, .02, .013]);
      for (const s of [-1, 1]) n.add(ball(14, 10), misch(st, '#fff3dc', .3), s * .135, .6, .234, -.27, s * .42, 0, [.068, .06, .018]);
      for (const s of [-1, 1]) n.add(schlauch([[-.058, 0, 0], [0, -.004, .004], [.058, 0, 0]], [.011, .012, .011], 7), ak, s * .139, .642, .23, -.27, s * .42);
    } else {                                                           // Kittel: Gürtel, Knopfleiste, Schal
      n.add(dreh([[.2, .665], [.262, .668], [.266, .69], [.257, .72], [.2, .725]], 24), schuh, 0, 0, 0, 0, 0, 0, [1.0, 1, sz + .01]); n.add(new THREE.TorusGeometry(.034, .011, 8, 18), '#e2b04e', 0, .695, .234);
      for (const y of [.79, .87]) n.add(ball(10, 8), '#e2b04e', 0, y, .196 - (y - .79) * .3, 0, 0, 0, [.02, .02, .013]);
      n.add(new THREE.TorusGeometry(.138, .062, 8, 24), ak, 0, 1.035, .004, PI / 2 - .06, 0, 0, [1.06, .98, .95]);
      n.add(schlauch([[.07, 1.0, .165], [.1, .9, .215], [.105, .79, .232]], [.042, .046, .05], 10), misch(ak, '#a8502e', .12)); n.add(schlauch([[.03, 1.0, .175], [.035, .93, .215], [.02, .85, .222]], [.038, .042, .044], 10), ak);
    }
  }));
  // ---- Kopf
  const kg = new THREE.Group(); kg.position.set(0, 1.33, .01); kg.scale.setScalar(.78); body.add(kg);
  kg.add(netz(n => {
    n.add(kopfnetz(), haut);
    const rot = misch(haut, '#ee7f74', .46); for (const s of [-1, 1]) { const f = fleck(s * .74, -.44, .17, .105), k = f.userData.n, idx = f.index.array; n.addM(f, (p, i) => misch(rot, haut, [0, .06, .35, 1][Math.floor(idx[i] / k)]), new THREE.Matrix4()); }
    const strich = misch(haut, '#7a3434', .72); n.add(schlauch([[-.085, -.468], [-.045, -.5], [0, -.512], [.045, -.5], [.085, -.468]].map(([a, e]) => kopf(a, e, .002)), [.006, .008, .008, .008, .006], 7), strich);
    n.addM(ball(10, 8), misch(haut, '#e0705a', .3), aufKopf(0, -.345, .001).scale(V(.017, .0125, .011)));
    for (const s of [-1, 1]) { n.add(schlauch([[.35, .055], [.42, .085], [.49, .065]].map(([a, e]) => kopf(s * a, e, .001)), [.0045, .0065, .0045], 6), misch(hc, '#2a1626', .3));
      if (w) continue; n.add(ball(14, 10), haut, s * .402, -.085, -.02, 0, s * .35, 0, [.05, .076, .058]); n.add(ball(10, 8), misch(haut, '#d8695a', .3), s * .422, -.085, .012, 0, s * .5, 0, [.026, .046, .034]); }
    frisur(n, o.frisur || (w ? 'wellen' : 'strubbel'), hc, o.band);
  }));
  // Augen einzeln, damit die Figur blinzeln kann
  const augen = [-1, 1].map(s => { const hellA = misch(auge, '#b8785a', .55), m = netz(n => { n.add(ball(20, 14), p => misch(auge, hellA, ss(-.1, -1, p.y) * .8), 0, 0, 0, 0, 0, 0, [.05, .07, .01]); n.add(ball(12, 8), '#fffaf0', .014, .03, .0075, 0, 0, 0, [.017, .02, .005]); n.add(ball(10, 6), '#fff0dc', -.016, -.032, .0065, 0, 0, 0, [.009, .01, .004]); }); m.castShadow = false; const M = aufKopf(s * .43, -.2, .001); m.position.setFromMatrixPosition(M); m.quaternion.setFromRotationMatrix(M); kg.add(m); return m; });
  // ---- Beine mit runden Stiefeln
  const glied = (x, y, z, fn) => { const p = new THREE.Group(); p.position.set(x, y, z); p.add(netz(fn)); body.add(p); return p; };
  const B = [-1, 1].map(s => glied(s * .115, HY, 0, n => { n.add(schlauch([[0, .1, 0], [0, -.08, 0], [0, -.3, 0]], [.088, .086, .08], 12), hose);
    n.add(dreh([[0, -.385], [.07, -.38], [.092, -.33], [.09, -.25], [.098, -.2], [.1, -.185], [.08, -.18]], 16), schuh); n.add(dreh([[.085, -.205], [.106, -.202], [.112, -.185], [.105, -.168], [.085, -.168]], 16), misch(schuh, '#fff0d8', .5));
    n.add(ball(16, 10), schuh, 0, -.345, .04, 0, s * .1, 0, [.094, .07, .135]); n.add(ball(16, 6), misch(schuh, '#2a1626', .35), 0, -.4, .035, 0, s * .1, 0, [.086, .016, .127]); }));
  // ---- Arme mit Fäustlingshänden
  const A = [-1, 1].map(s => glied(s * .165, SY - .03, 0, n => { n.add(schlauch([[-s * .03, .015, 0], [s * .012, -.1, 0], [s * .02, -.24, .01], [s * .015, -.36, .02]], w ? [.082, .092, .088, .07] : [.08, .08, .082, .082], 12), misch(st, '#fff3dc', .07));
    n.add(new THREE.TorusGeometry(.06, .021, 8, 18), ak, s * .016, -.335, .018, PI / 2, 0, 0); n.add(ball(12, 9), haut, s * .015, -.39, .022, 0, 0, 0, [.062, .072, .066]); n.add(ball(10, 8), haut, -s * .025, -.375, .062, 0, 0, 0, [.028, .038, .03]); }));
  let ph = 0, zeit = Math.random() * 9, wk = 0; const phase = Math.random() * 4;
  g.anim = (dt, sp = 0, luft = 0, winken = 0) => {
    ph += dt * (4.6 + sp * 1.25); zeit += dt; const k = Math.min(1, sp / 4), s = Math.sin(ph) * .8 * k, at = Math.sin(zeit * 1.9); wk += ((winken && !luft ? 1 : 0) - wk) * (1 - Math.exp(-dt * 7));
    B.forEach((b, i) => { b.rotation.x = luft ? .45 - i * .3 : i ? s : -s; }); A.forEach((a, i) => { const v = i ? 1 : -1, hoch = i ? wk : 0; a.rotation.x = luft === 2 ? 0 : (i ? -s : s) * .75 * (1 - hoch) - hoch * .25; a.rotation.z = v * lerp(luft === 2 ? 1.75 : luft ? 1.1 : .27 + at * .025 * (1 - k), 1.82 + Math.sin(zeit * 9) * .24, hoch); });
    body.position.y = Math.abs(Math.sin(ph)) * .06 * k; body.scale.set(GR - at * .006 * (1 - k), GR + at * .009 * (1 - k), GR - at * .006 * (1 - k)); body.rotation.z = Math.sin(ph) * .045 * k; kg.rotation.z = -Math.sin(ph) * .03 * k + Math.sin(zeit * .6) * .035 * (1 - k) + wk * .09; kg.rotation.x = Math.sin(zeit * .47) * .025;
    const l = (zeit + phase) % 4.1, zu = l < .16 ? Math.sin(l / .16 * PI) : 0; for (const m of augen) m.scale.y = 1 - zu * .9;
  };
  g.body = body; g.anim(0); return g;
}

// Zwei Entwürfe auf dem Rathausplatz: spazieren im Kreis, bleiben in der Nähe der Spielfigur stehen, drehen sich um und winken.
export function leuteschau({ scene, platz, hoehe }) {
  const L = [{ g: leute({ g: 'w' }), x: platz.x + .4, z: platz.z + 2, R: 4.2 }, { g: leute({ g: 'm' }), x: platz.x + 2.2, z: platz.z + 1.6, R: 5.2 }]; const dreht = (g, r, dt) => { g.rotation.y += um(r, g.rotation.y) * (1 - Math.exp(-dt * 5)); };
  for (const e of L) { e.g.position.set(e.x, hoehe(e.x, e.z), e.z); scene.add(e.g); }
  return (dt, p) => { for (const e of L) { const q = e.g.position, d = Math.hypot(q.x - p.x, q.z - p.z); e.g.visible = d < 120; if (!e.g.visible) continue; e.da = d < (e.da ? 7 : 5.6) && Math.abs(q.y - p.y) < 3; let v = 0;
    if (e.da) { e.seit = (e.seit || 0) + dt; dreht(e.g, Math.atan2(p.x - q.x, p.z - q.z), dt); } else { e.seit = 0; v = 1.25; const X = q.x - platz.x, Z = q.z - platz.z, r = Math.hypot(X, Z) || 1, a = Math.atan2(X, Z) + .35, zx = platz.x + Math.sin(a) * e.R - q.x, zz = platz.z + Math.cos(a) * e.R - q.z; dreht(e.g, Math.atan2(zx, zz), dt); q.x += Math.sin(e.g.rotation.y) * v * dt; q.z += Math.cos(e.g.rotation.y) * v * dt; q.y = hoehe(q.x, q.z); }
    e.g.anim(dt, v * 1.6, 0, e.da && e.seit % 7 > .4 && e.seit % 7 < 2.8); } };
}
