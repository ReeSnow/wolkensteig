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
    for (let i = 0; i < P.count; i++) { p.fromBufferAttribute(P, i); c.set(typeof farbe === 'function' ? farbe(p, i) : farbe); p.applyMatrix4(M); q.fromBufferAttribute(N, i).applyMatrix3(R).normalize(); this.p.push(p.x, p.y, p.z); this.n.push(q.x, q.y, q.z); this.c.push(c.r, c.g, c.b); }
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
  let x = Math.sin(a) * c * (1 + .085 * wange * Math.min(1, Math.abs(Math.sin(a)) * 1.6)) * (1 - .2 * kinn), z = Math.cos(a) * c; if (z > 0) z *= 1 - .1 * vorn * c + .05 * wange * (1 - Math.abs(Math.sin(a))) + .04 * kinn; else z *= 1.07 - .2 * ss(.25, 1, t);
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
const spitz = q => 1 - Math.abs(Math.sin(q));                          // 1 an der Strähnenspitze, 0 dazwischen
const um = (a, m) => { let q = a - m; while (q > PI) q -= TAU; while (q < -PI) q += TAU; return q; };

const GR = 1.1;                                                        // Grösse in der Welt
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
  const kg = new THREE.Group(); kg.position.set(0, 1.4, .01); body.add(kg);
  kg.add(netz(n => {
    n.add(kopfnetz(), haut);
    const rot = misch(haut, '#ee7f74', .46); for (const s of [-1, 1]) { const f = fleck(s * .74, -.44, .17, .105), k = f.userData.n, idx = f.index.array; n.addM(f, (p, i) => misch(rot, haut, [0, .06, .35, 1][Math.floor(idx[i] / k)]), new THREE.Matrix4()); }
    const strich = misch(haut, '#7a3434', .72); n.add(schlauch([[-.085, -.468], [-.045, -.5], [0, -.512], [.045, -.5], [.085, -.468]].map(([a, e]) => kopf(a, e, .002)), [.006, .008, .008, .008, .006], 7), strich);
    n.addM(ball(10, 8), misch(haut, '#e0705a', .3), aufKopf(0, -.345, .001).scale(V(.017, .0125, .011)));
    for (const s of [-1, 1]) { n.add(schlauch([[.35, .055], [.42, .085], [.49, .065]].map(([a, e]) => kopf(s * a, e, .001)), [.0045, .0065, .0045], 6), misch(hc, '#2a1626', .3));
      if (w) continue; n.add(ball(14, 10), haut, s * .402, -.085, -.02, 0, s * .35, 0, [.05, .076, .058]); n.add(ball(10, 8), misch(haut, '#d8695a', .3), s * .422, -.085, .012, 0, s * .5, 0, [.026, .046, .034]); }
    const HL = misch(hc, '#ffe2b0', .16), HD = misch(hc, '#2a1626', .14);
    if (w) {
      const sch = .22, st2 = a => (a - sch) * 4.5 + PI / 2, saum = a => { const q = Math.abs(a), vorn = .37 - .2 * ss(.2, 1.1, Math.abs(a - sch)) - .17 * spitz(st2(a)); return lerp(vorn, -.72 - .1 * spitz(a * 4.5), ss(.94, 1.1, q)); };
      n.add(haarhuelle({ saum, haeng: a => ss(.95, 1.3, Math.abs(a)), d: .054, welle: (a, t) => (spitz(Math.abs(a) < 1 ? st2(a) : a * 4.5) - .35) * .032 * ss(.12, .7, t) }), p => misch(HD, HL, ss(-.32, .4, p.y)));
      n.add(schlauch([[.02, .42, -.04], [.06, .5, -.02], [.15, .515, .03]], [.03, .026, .008], 8), HL);
      for (const s of [-1, 1]) {                                       // kurze Zöpfe mit Bändern, Blütenspange
        for (let i = 0; i < 4; i++) for (const q of [-1, 1]) n.add(ball(10, 8), i % 2 ? HL : hc, s * (.385 + i * .004) + q * .019, -.29 - i * .066, .1 + i * .012, 0, 0, q * .55, [.047 - i * .004, .052 - i * .002, .044 - i * .003]);
        n.add(new THREE.TorusGeometry(.032, .013, 7, 14), '#f2c14e', s * .397, -.535, .146, PI / 2); n.add(schlauch([[s * .397, -.53, .146], [s * .401, -.59, .152], [s * .395, -.64, .15]], [.03, .036, .01], 8), hc);
        for (const q of [-1, 1]) n.add(ball(10, 8), '#f2c14e', s * .397 + q * .036, -.532, .182, 0, 0, q * .4, [.036, .025, .016]); }
      { const M = aufKopf(.72, .5, .07); for (let i = 0; i < 5; i++) { const w5 = i / 5 * TAU; n.addM(ball(10, 8), '#fff6e6', M.clone().multiply(new THREE.Matrix4().makeTranslation(Math.cos(w5) * .042, Math.sin(w5) * .042, .012)).scale(V(.034, .034, .015))); } n.addM(ball(10, 8), '#f2c14e', M.clone().multiply(new THREE.Matrix4().makeTranslation(0, 0, .026)).scale(V(.024, .024, .014))); }
    } else {
      const sch = -.3, st2 = a => (a - sch) * 4.3 + PI / 2, saum = a => { const q = Math.abs(a), vorn = .42 - .2 * ss(.15, 1.1, Math.abs(a - sch)) - .2 * spitz(st2(a)); let e = lerp(vorn, -.2, ss(1.0, 1.12, q)); e = lerp(e, .16, ss(1.2, 1.36, q)); return lerp(e, -.5 - .14 * spitz(a * 4.5), ss(1.8, 2.08, q)); };
      n.add(haarhuelle({ saum, d: .056, welle: (a, t) => (spitz(Math.abs(a) < 1.05 ? st2(a) : a * 4.5) - .35) * .036 * ss(.12, .7, t) }), p => misch(HD, HL, ss(-.25, .42, p.y)));
      for (const [x, z, dx, dz, h, r] of [[.0, -.03, .15, .05, .12, .07], [-.05, -.08, -.13, -.02, .1, .062], [.04, -.14, .05, -.13, .08, .055]]) n.add(schlauch([[x, .4, z], [x + dx * .25, .4 + h * .75, z + dz * .3], [x + dx, .4 + h, z + dz]], [r, r * .85, .01], 9), HL);
    }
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
