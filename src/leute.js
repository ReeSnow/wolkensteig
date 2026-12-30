// Einfache, runde Figuren: grosser Kopf, Punktaugen, weiche Kleidung. Wenige feste Teile (Rumpf, Kopf, Arme, Beine), dadurch leicht zu zeichnen.
// leute({ g: 'w' | 'm', haut, haar, stoff, akzent, hose, schuh, augen }) -> THREE.Group mit anim(dt, tempo, luft, winken) und body
import * as THREE from 'three';
const PI = Math.PI, TAU = PI * 2, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t, ss = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const V = (x, y, z) => new THREE.Vector3(x, y, z), misch = (a, b, t) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), t).getHexString();
const mat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
// Anime-Haar: feine Strähnenlinien, gezackter Glanzring, dunklere Spitzen. str = (Strähne quer, 0 Wirbel .. 1 Spitze; -1 = kein Haar)
const haarMat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }); haarMat.onBeforeCompile = s => {
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 str;varying vec2 vS;varying vec3 vO;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvS=str;vO=position;');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec2 vS;varying vec3 vO;
float hz(float n){return fract(sin(n*91.17+3.7)*4375.85);}
// eine Lage Strähnen: x = Linie am Rand, y = Lage in der Strähne, z = Zufall
vec3 lage(float u,float k,float v){float q=u*k+sin(v*5.+u*2.3)*.16,c=floor(q),f=q-c,h=hz(c+k*17.),w=fwidth(q),d=min(f,1.-f),an=1.-smoothstep(.35,1.1,w);float dick=(.035+.075*h)*smoothstep(.12+.3*h,.55+.3*h,v);return vec3((1.-smoothstep(dick,dick+w*1.3+.02,d))*step(.004,dick)*an,f,h);}`)
    .replace('#include <color_fragment>', `#include <color_fragment>
if(vS.y>-.5){float v=clamp(vS.y,0.,1.);vec3 A=lage(vS.x,1.,v),B=lage(vS.x+7.3,2.,v),c=diffuseColor.rgb;float hl=dot(c,vec3(.3,.6,.1));
vec3 tief=c*mix(vec3(.62,.54,.6),vec3(.5),.3),licht=c*(1.75-.35*hl)+vec3(.1,.07,.035);
c*=mix(1.06,.8,smoothstep(.45,1.,v));c*=.96+.08*A.z;
c=mix(c,tief,A.x*.5);c=mix(c,tief,B.x*.18);
float w0=atan(vO.x,vO.z),zack=1.-abs(2.*A.y-1.),mitte=.238+.018*sin(w0*3.),luecke=smoothstep(-.35,.25,sin(w0*2.+1.1)+.55*sin(w0*5.+.4)),e=fwidth(vO.y)*1.3+.004,y0=vO.y-mitte;
float oben=(.012+.03*A.z)*(.3+.7*zack),unten=(.012+.075*A.z)*(.1+.9*zack*zack),ring=smoothstep(oben+e,oben-e,y0)*smoothstep(-unten-e,-unten+e,y0)*luecke;
float vorn=.5+.5*smoothstep(-.6,.5,vO.z);c=mix(c,licht,ring*.7*vorn*step(.03,v));diffuseColor.rgb=c;}`);
};
class Netz {
  constructor() { this.p = []; this.n = []; this.c = []; this.s = []; }
  add(g, farbe, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1) { return this.addM(g, farbe, new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), Array.isArray(s) ? V(...s) : V(s, s, s))); }
  addM(g0, farbe, M) {                                                 // farbe: Ton oder Funktion (Punkt in Teil-Koordinaten) -> Ton
    const g = g0.index ? g0.toNonIndexed() : g0, P = g.attributes.position, N = g.attributes.normal, U = typeof farbe === 'function' ? g.attributes.str || g.attributes.uv : null, uk = g.attributes.str ? 1 : 9, R = new THREE.Matrix3().getNormalMatrix(M), p = V(), q = V(), c = new THREE.Color();
    for (let i = 0; i < P.count; i++) { p.fromBufferAttribute(P, i); { const v = typeof farbe === 'function' ? farbe(p, i) : farbe; v.isColor ? c.copy(v) : c.set(v); } p.applyMatrix4(M); q.fromBufferAttribute(N, i).applyMatrix3(R).normalize(); this.p.push(p.x, p.y, p.z); this.n.push(q.x, q.y, q.z); this.c.push(c.r, c.g, c.b); if (U) this.s.push(U.getX(i) * uk, U.getY(i)); else this.s.push(0, -1); }
    return this;
  }
  mesh(stoff = mat) { const g = new THREE.BufferGeometry(); for (const [k, a] of [['position', this.p], ['normal', this.n], ['color', this.c]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, 3)); if (stoff !== mat) g.setAttribute('str', new THREE.Float32BufferAttribute(this.s, 2)); const m = new THREE.Mesh(g, stoff); m.castShadow = true; return m; }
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
// ---- Kopf: hohe runde Stirn, feine Einbuchtung auf Augenhöhe, volle Wangen, breiter weicher Kiefer. a = Winkel ab Gesichtsmitte, e = Höhenwinkel
const KR = [.385, .435, .372], kurve = T => { const n = T.length, m = T.map((q, i) => i && i < n - 1 ? (T[i + 1][1] - T[i - 1][1]) / (T[i + 1][0] - T[i - 1][0]) : 0); m[0] = (T[1][1] - T[0][1]) / (T[1][0] - T[0][0]); m[n - 1] = (T[n - 1][1] - T[n - 2][1]) / (T[n - 1][0] - T[n - 2][0]); return y => { y = clamp(y, T[0][0], T[n - 1][0]); let i = 0; while (i < n - 2 && y > T[i + 1][0]) i++; const h = T[i + 1][0] - T[i][0], t = (y - T[i][0]) / h, t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * T[i][1] + (t3 - 2 * t2 + t) * h * m[i] + (3 * t2 - 2 * t3) * T[i + 1][1] + (t3 - t2) * h * m[i + 1]; }; };
// Halbmesser je Höhe (Winkel e): Seite, Gesicht, Hinterkopf
const G = L => kurve(L.map(([y, r]) => [Math.asin(y), r])), BX = G([[-1, 0], [-.985, .2], [-.95, .37], [-.88, .56], [-.78, .725], [-.67, .83], [-.57, .885], [-.46, .912], [-.35, .915], [-.22, .92], [-.08, .945], [.08, .98], [.27, 1], [.5, .925], [.7, .765], [.88, .505], [.97, .25], [1, 0]]), BV = G([[-1, 0], [-.985, .22], [-.95, .4], [-.88, .61], [-.78, .785], [-.67, .895], [-.57, .945], [-.46, .96], [-.35, .945], [-.22, .925], [-.08, .925], [.08, .945], [.27, .955], [.5, .885], [.7, .74], [.88, .495], [.97, .25], [1, 0]]), BH = G([[-1, 0], [-.985, .17], [-.95, .31], [-.88, .46], [-.78, .605], [-.67, .725], [-.57, .81], [-.46, .885], [-.22, .985], [.08, 1.045], [.27, 1.05], [.5, .96], [.7, .785], [.88, .515], [.97, .25], [1, 0]]);
const flach = y => y > 0 ? y * (1 - .15 * ss(0, .75, y)) : y, kopf = (a, e, d = 0, er = e) => { const S = Math.sin(a), C = Math.cos(a), k = 1 - .1 * ss(.1, -.45, er) * ss(-.2, .5, C), pot = v => Math.sign(v) * Math.pow(Math.abs(v), k); return [pot(S) * BX(er) * (KR[0] + d), flach(Math.sin(e)) * (KR[1] + d), C > 0 ? pot(C) * BV(er) * (KR[2] + d) : C * BH(er) * (KR[2] + d)]; };
const aufKopf = (a, e, d = 0) => { const p = V(...kopf(a, e, d)), u = V(...kopf(a + .02, e, d)).sub(V(...kopf(a - .02, e, d))), v = V(...kopf(a, e + .02, d)).sub(V(...kopf(a, e - .02, d))), n = u.cross(v).normalize(), x = V(0, 1, 0).cross(n).normalize(), y = n.clone().cross(x); return new THREE.Matrix4().makeBasis(x, y, n).setPosition(p); };
const hellUnten = g => { const n = g.attributes.normal; for (let i = 0; i < n.count; i++) { let x = n.getX(i), y = n.getY(i), z = n.getZ(i); if (y < 0) { y *= .12; z += .12; } const l = Math.hypot(x, y, z) || 1; n.setXYZ(i, x / l, y / l, z / l); } return g; };   // Kinn bleibt hell statt im Schatten zu verschwinden
// ---- Augen: gemalt auf eine kleine Fläche, die der Gesichtswölbung folgt. x nach aussen, 512 x 512
function augenflaeche(s, a0 = .47, e0 = -.37, da = .455, de = .345) { const n = 12, pos = [], uv = [], idx = [], nor = []; for (let i = 0; i <= n; i++) for (let j = 0; j <= n; j++) { const u = j / n, v = i / n, a = a0 + (u * 2 - 1) * da, e = e0 + (v * 2 - 1) * de; pos.push(...kopf(s * a, e, .0035)); uv.push(s > 0 ? u : 1 - u, v); nor.push(s * Math.sin(a) * .6, .1, .8); } for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const q = i * (n + 1) + j, b = q + n + 1; s > 0 ? idx.push(q, q + 1, b, q + 1, b + 1, b) : idx.push(q, b, q + 1, q + 1, b, b + 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); return g; }
const augenlager = new Map();
function augenstoff(s, w, iris, zu) {
  const key = [s, w, iris, zu].join(); if (augenlager.has(key)) return augenlager.get(key);
  const c = document.createElement('canvas'), x = c.getContext('2d'), D = '#2b1a1c'; c.width = c.height = 512; x.lineCap = x.lineJoin = 'round'; if (s < 0) { x.translate(512, 0); x.scale(-1, 1); }
  const linie = (P, b, f = D) => { x.strokeStyle = f; x.lineWidth = b; x.beginPath(); x.moveTo(P[0], P[1]); x.bezierCurveTo(...P.slice(2)); x.stroke(); }, flaeche = (f, fn) => { x.fillStyle = f; x.beginPath(); fn(); x.closePath(); x.fill(); }, oval = (cx, cy, rx, ry, f, dreh = 0) => { x.fillStyle = f; x.beginPath(); x.ellipse(cx, cy, rx, ry, dreh, 0, TAU); x.fill(); };
  if (zu) { linie([130, 288, 180, 344, 340, 346, 398, 282], w ? 20 : 16); if (w) { linie([346, 322, 372, 334, 394, 340, 414, 336], 9); linie([380, 300, 402, 308, 422, 308, 438, 298], 9); } }
  else {
    const o = w ? 0 : 14, auge = () => { x.moveTo(126, 268); x.bezierCurveTo(130, 168 + o, 188, 116 + o, 264, 116 + o); x.bezierCurveTo(342, 116 + o, 398, 168 + o, 402, 254); x.bezierCurveTo(404, 334, 344, 383, 264, 383); x.bezierCurveTo(182, 383, 126, 340, 126, 268); };
    flaeche('#fffaf4', auge); x.save(); x.beginPath(); auge(); x.clip();
    const cx = 257, cy = 242 + o * .4, rx = 102, ry = 122, I = new THREE.Color(iris), ton = k => '#' + (k > 1 ? I.clone().lerp(new THREE.Color('#fff2cf'), k - 1) : I.clone().multiplyScalar(k)).getHexString();
    oval(cx, cy, rx, ry, D); let g = x.createLinearGradient(0, cy - ry, 0, cy + ry); g.addColorStop(0, ton(.16)); g.addColorStop(.36, ton(.36)); g.addColorStop(.66, ton(.85)); g.addColorStop(1, ton(1.35)); oval(cx, cy, rx - 10, ry - 10, g);
    x.save(); x.beginPath(); x.ellipse(cx, cy, rx - 10, ry - 10, 0, 0, TAU); x.clip(); oval(cx, cy + ry * .82, rx * .66, ry * .3, ton(1.4)); x.restore();
    oval(cx, cy, rx * .5, ry * .52, '#20130f');
    g = x.createLinearGradient(0, 128 + o, 0, 232 + o); g.addColorStop(0, 'rgba(60,34,50,.62)'); g.addColorStop(1, 'rgba(60,34,50,0)'); x.fillStyle = g; x.fillRect(80, 90, 360, 160 + o); x.restore();
    // Glanz: auf beiden Augen von derselben Seite
    oval(cx - s * 36, cy - 44, 27, 31, '#ffffff', -s * .3); oval(cx + s * 38, cy + 52, 11, 13, 'rgba(255,255,255,.92)');
    // Lidstrich, aussen dicker; Frau mit Schwung und Wimpern
    if (w) { flaeche(D, () => { x.moveTo(108, 286); x.bezierCurveTo(108, 152, 176, 88, 264, 88); x.bezierCurveTo(350, 88, 404, 138, 416, 206); x.quadraticCurveTo(436, 206, 460, 182); x.quadraticCurveTo(454, 236, 408, 260); x.bezierCurveTo(398, 176, 342, 126, 264, 126); x.bezierCurveTo(188, 126, 136, 178, 132, 272); x.quadraticCurveTo(122, 288, 108, 286); }); for (const [a, b, d, e] of [[384, 152, 440, 116], [344, 118, 388, 76]]) flaeche(D, () => { x.moveTo(a - 20, b - 6); x.quadraticCurveTo(a + 22, b - 12, d, e); x.quadraticCurveTo(a + 38, b + 14, a + 12, b + 24); }); }
    else flaeche(D, () => { x.moveTo(114, 278); x.bezierCurveTo(116, 174, 182, 108, 264, 108); x.bezierCurveTo(348, 108, 408, 166, 416, 248); x.quadraticCurveTo(414, 262, 402, 254); x.bezierCurveTo(394, 190, 340, 140, 264, 140); x.bezierCurveTo(190, 140, 138, 190, 132, 268); x.quadraticCurveTo(124, 284, 114, 278); });
    linie([222, 391, 252, 399, 296, 397, 330, 383], 6, 'rgba(110,60,48,.55)');
  }
  const T = new THREE.CanvasTexture(c); T.colorSpace = THREE.SRGBColorSpace; T.anisotropy = 4; const M = new THREE.MeshLambertMaterial({ map: T, transparent: true, depthWrite: false, side: THREE.DoubleSide }); augenlager.set(key, M); return M;
}
function kopfnetz(na = 40, nv = 28) { const pos = [], idx = []; for (let v = 0; v <= nv; v++) for (let u = 0; u <= na; u++) pos.push(...kopf(u / na * TAU, lerp(PI / 2, -PI / 2, v / nv))); for (let v = 0; v < nv; v++) for (let u = 0; u < na; u++) { const q = v * (na + 1) + u, b = q + na + 1; idx.push(q, b, q + 1, q + 1, b, b + 1); } return fertig(pos, idx); }
function fleck(a, e, ra, re) { const pos = [], idx = [], n = 22; for (let i = 0; i <= 3; i++) for (let k = 0; k <= n; k++) { const w = k / n * TAU, r = i / 3; pos.push(...kopf(a + Math.cos(w) * ra * r, e + Math.sin(w) * re * r, .004)); } for (let i = 0; i < 3; i++) for (let k = 0; k < n; k++) { const q = i * (n + 1) + k, b = q + n + 1; idx.push(q, b, q + 1, q + 1, b, b + 1); } const g = fertig(pos, idx); g.userData = { n: n + 1 }; return g; }
// Eine Haarpartie: glatte Fläche vom Wirbel bis zur Spitze, wie aus Ton. Nachbarn teilen sich dieselbe Grenzlinie, dadurch gibt es keine Überschneidungen.
// a: [links, rechts] unten, b: dasselbe oben, y: Höhe des Saums links und rechts (1 Scheitel, 0 Mitte, unter -1 fallend), tief: Länge der Spitze, haeng: 0 folgt dem Kopf .. 1 fällt gerade
function partie({ a, b = a, y, tief = .2, schief = 1, spitz = 0, d = .06, aus = 0, haeng = 0, welle = 0, nq = 13, m = 8 }) {
  const pos = [], idx = [], st = [], w = m + 3, von = PI / 2;
  for (let i = 0; i <= nq + 3; i++) for (let j = -1; j <= m + 1; j++) {
    const s = clamp(j / m), rand = j < 0 || j > m, q = Math.min(1, i / nq), sk = Math.pow(s, schief), bogen = lerp(Math.pow(Math.max(0, Math.sin(PI * sk)), .85), Math.pow(1 - Math.abs(2 * sk - 1), .95), spitz), Y = lerp(y[0], y[1], s) - tief * bogen, ziel = Y >= 0 ? von - Math.asin(Math.min(1, Y)) : von - Y, l = q * ziel;
    const hy = l < von ? Math.cos(l) : von - l, e = l < von ? von - l : Math.asin(Math.max(-.999, hy)), er = hy < 0 ? lerp(e, lerp(0, e, .12), haeng) : e, az = lerp(lerp(b[0], b[1], s), lerp(a[0], a[1], s), Math.pow(q, .8));
    const ruecken = 1 - Math.pow(Math.abs(2 * s - 1), 2.6), end = i <= nq ? Math.sqrt(1 - .85 * Math.pow(q, 8)) : [.08, -.3, -.6][i - nq - 1], D = (rand ? -.035 : d * (1 - .52 * (1 - ruecken) * ss(.34, .95, q)) * end) + (aus * Math.pow(q, 5) * (.35 + .65 * bogen)) + (welle ? Math.sin(q * 9.5) * welle * ss(.45, .8, q) : 0);
    const p = kopf(az, l < von ? e : 0, D, er); if (l >= von) p[1] = hy * KR[1]; if (i > nq) p[1] += (i - nq) * .014; pos.push(...p); st.push(lerp(a[0], a[1], s) * 5, q); }
  for (let i = 0; i < nq + 3; i++) for (let j = 0; j < w - 1; j++) { const q = i * w + j, r = q + w; idx.push(q, r, q + 1, q + 1, r, r + 1); } const g = fertig(pos, idx); g.setAttribute('str', new THREE.Float32BufferAttribute(st, 2)); return g;
}
// Eine Strähne: flacher, geschwungener Körper entlang einer Kurve, liegt mit der Breitseite am Kopf und läuft spitz aus
function locke(P, W, D = .5, m = 14, n = 8) {
  const K = new THREE.CatmullRomCurve3(P.map(p => V(...p)), false, 'centripetal'), pos = [], idx = [], st = []; let seite = null;
  for (let i = 0; i <= m; i++) { const t = i / m, c = K.getPoint(t), T = K.getTangent(t), aus = V(c.x, (c.y - .02) * .55, c.z).normalize(), neu = T.clone().cross(aus), l = neu.length(); neu.normalize(); if (seite) { if (neu.dot(seite) < 0) neu.negate(); neu.lerp(seite, l < .4 ? .92 : .45); } seite = neu.addScaledVector(T, -neu.dot(T)).normalize().clone(); const nor = seite.clone().cross(T).normalize(), q = t * (W.length - 1), j = Math.min(W.length - 2, Math.floor(q)), f = q - j, w = lerp(W[j], W[j + 1], f * f * (3 - 2 * f));
    for (let k = 0; k <= n; k++) { const a = k / n * TAU; pos.push(...c.clone().addScaledVector(seite, Math.cos(a) * w).addScaledVector(nor, Math.sin(a) * w * D).toArray()); st.push(k / n * 7, t); } }
  for (let i = 0; i < m; i++) for (let k = 0; k < n; k++) { const a = i * (n + 1) + k, b = a + n + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); } const g = fertig(pos, idx); g.setAttribute('str', new THREE.Float32BufferAttribute(st, 2)); return g;
}
// ---- Frisuren: glatte Kappe, darüber geschwungene Strähnen
const HK = new THREE.Color('#cfd6ff');
export const FRISUREN = { halboffen: 'Halboffen mit Flechtkranz', wellen: 'Wellen', dutts: 'Zwei Dutts', seitenzopf: 'Seitenzopf', schwanz: 'Pferdeschwanz', lang: 'Lange Haare', strubbel: 'Strubbel', stachel: 'Stacheln', scheitel: 'Seitenscheitel' };
function frisur(n, st, hc, band = '#f2c14e') {
  const F0 = new THREE.Color(hc), mal = k => F0.clone().multiplyScalar(k), T = [1, 1.09, .92], X1 = new THREE.Color(), dkl = F0.r + F0.g + F0.b < .35, ton = i => p => { const unten = 1 - .3 * ss(.05, -.6, p.y), glanz = Math.exp(-(((p.y - .3 - .035 * Math.cos(Math.atan2(p.x, p.z) * 5)) / .075) ** 2)); X1.copy(mal(T[i % 3] * unten * (1 + glanz * (dkl ? .3 : .06)))); if (dkl) X1.lerp(HK, glanz * .06); return X1; };
  let z = 0; const L = (P, W, D = .6, m) => n.add(locke(P, W, D, m, 12), ton(z++)), H = (a, y, d) => kopf(a, Math.asin(y), d), F = (a, y, r) => [Math.sin(a) * r, y, Math.cos(a) * r * .97];
  // oben laufen die Partien der Stirn zum Scheitel p zusammen
  const zug = st === 'strubbel' || st === 'halboffen' ? .8 : .55, oben = p => a => { let q = a; while (q > PI) q -= TAU; return a - (q - p) * zug * (1 - ss(.45, 1.7, Math.abs(q))); }, legen = (p, a0, a1, y0, y1, o) => { const g = oben(p); n.add(partie({ a: [a0, a1], b: [g(a0), g(a1)], y: [y0, y1], ...o }), ton(z++)); };
  // Pony: Grenzen mit Höhe des Saums; o.tief je Partie
  const pony = (p, K, tief, o = {}) => { for (let i = 0; i < K.length - 1; i++) { const M = (K[i][0] + K[i + 1][0]) / 2; legen(p, K[i][0], K[i + 1][0], K[i][1] - .2, K[i + 1][1] - .2, { tief: tief[i], schief: M < p ? .72 : 1.4, d: .068, ...o, ...(o.je ? o.je(i) : {}) }); } };
  const rund = (p, von, N, y, o = {}) => { const g = oben(p); for (let i = 0; i < N; i++) { const an = k => lerp(von, TAU - von, k / N) + (k > 0 && k < N ? Math.sin(k * 2.4 + N) * .11 : 0), a0 = an(i), a1 = an(i + 1), M = (a0 + a1) / 2; n.add(partie({ a: [a0, a1], b: [g(a0), g(a1)], y: [y, y], tief: .2 , schief: M < PI ? .8 : 1.25, ...o, ...(o.je ? o.je(i, N) : {}) }), ton(z++)); } };
  const wirbel = (g = 1, s = 1) => L([[-s * .05, .4, -.05], [s * .03 * g, .455, -.045], [s * .13 * g, .485, -.03], [s * .22 * g, .465, -.005]], [.03, .055 * g, .042 * g, .005], .62, 12);
  const kugel = (x, y, zz, r, dr = 1) => { const na = 40, nv = 18, pos = [], idx = [], sk = []; for (let v = 0; v <= nv; v++) for (let u = 0; u <= na; u++) { const t = v / nv * PI, a = u / na * TAU, R = r * (1 - .17 * Math.pow(Math.abs(Math.cos(a * 1.5 + dr * t * 1.8)), 7) * Math.sin(t)); pos.push(x + Math.sin(t) * Math.cos(a) * R, y + Math.cos(t) * R * .94, zz + Math.sin(t) * Math.sin(a) * R); sk.push(a * 2 + dr * t * 1.4, .3 + t * .2); } for (let v = 0; v < nv; v++) for (let u = 0; u < na; u++) { const q = v * (na + 1) + u, b = q + na + 1; idx.push(q, b, q + 1, q + 1, b, b + 1); } const g = fertig(pos, idx); g.setAttribute('str', new THREE.Float32BufferAttribute(sk, 2)); n.add(g, ton(z++)); };
  const schleife = (x, y, zz, g = 1, ry = 0) => { const M = new THREE.Matrix4().compose(V(x, y, zz), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, 0)), V(g, g, g)), am = (geo, tx, ty, rz, sk) => n.addM(geo, band, M.clone().multiply(new THREE.Matrix4().compose(V(tx, ty, 0), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, rz)), V(...sk)))); for (const q of [-1, 1]) { am(ball(12, 8), q * .072, .012, q * .35, [.068, .046, .03]); am(ball(10, 8), q * .035, -.06, -q * .5, [.022, .06, .014]); } am(ball(10, 8), 0, 0, 0, [.026, .028, .036]); };
  const locken = (s, a = 1.12, y1 = -.5, w = .05) => L([H(s * a, .1, .03), F(s * (a + .02), -.12, .425), F(s * (a + .06), y1 * .62, .445), F(s * (a + .02), y1 + .04, .425), F(s * (a + .12), y1 - .03, .45), F(s * (a + .24), y1 + .02, .47)], [w * .7, w, w * .95, w * .85, w * .6, .006], .7, 18);
  const weich2 = [[-1.06, .06], [-.56, .36], [-.08, .46], [.34, .58], [.72, .42], [1.06, .06]];
  if (st === 'halboffen') { rund(-.42, 1.2, 6, -1.42, { haeng: .85, tief: .22, aus: .05, welle: .028, d: .07, nq: 24 });
    pony(-.42, [[-1.22, .1], [-.42, .8], [.1, .42], [.66, .24], [1.22, .06]], [.36, .2, .17, .25], { d: .08, je: i => ({ schief: [.6, 1.55, 1.45, 1.6][i], spitz: [.3, .2, .15, .3][i], aus: [.04, .01, .02, .06][i] }) });
    for (const s of [-1, 1]) { locken(s, 1.1, -.66, .055);             // Flechtkranz von der Schläfe zum Dutt
      for (let i = 0; i < 15; i++) { const t = i / 14, a = s * lerp(1.1, 2.86, t), P = kopf(a, Math.asin(lerp(.2, .64, t)), .07), q = i % 2 ? 1 : -1, g = ball(14, 10), U = g.attributes.uv; for (let k = 0; k < U.count; k++) U.setX(k, U.getX(k) * .45); n.add(g, ton(i), P[0], P[1] + q * .016, P[2], 0, a, s * (.2 + q * .62), [.057, .034, .04]); } }
    kugel(0, .4, -.2, .135, 1); schleife(0, .32, -.335, 1.35, PI); }
  else if (st === 'wellen') { rund(.34, 1.06, 6, -1.0, { haeng: .9, tief: .22, aus: .15, welle: .04, d: .075, nq: 22 }); pony(.34, weich2, [.17, .2, .2, .2, .17]); }
  else if (st === 'dutts') { rund(0, 1.06, 5, -.5, { tief: .16, d: .06 }); pony(0, [[-1.06, .08], [-.6, .26], [-.02, .5], [.6, .26], [1.06, .08]], [.2, .26, .26, .2]); for (const s of [-1, 1]) { kugel(s * .29, .4, -.05, .155, s); n.add(new THREE.TorusGeometry(.092, .026, 8, 20), band, s * .225, .3, -.045, 0, 0, s * -.65 + PI / 2 * 0, 1); locken(s); } }
  else if (st === 'seitenzopf') { rund(.5, 1.06, 5, -.55, { tief: .17, d: .065 }); pony(.5, [[-1.06, .02], [-.6, .32], [-.08, .46], [.5, .58], [1.06, .08]], [.18, .2, .22, .2]);
    const X = i => .4 - i * .004, Y = i => -.17 - i * .088, Zz = i => .15 + i * .02; for (let i = 0; i < 6; i++) { const w = lerp(.08, .052, i / 5), q = i % 2 ? 1 : -1; for (const s of [q, -q]) n.add(ball(14, 10), ton(s > 0 ? 0 : 1), X(i) + s * w * .42, Y(i) - (s === q ? 0 : .044), Zz(i) + (s === q ? .012 : 0), 0, 0, s * .75, [w * .68, w * .98, w * .72]); }
    schleife(X(6), Y(6) + .02, Zz(6) + .045, .8, .4); L([[X(6), Y(6) + .02, Zz(6)], [X(6) + .005, Y(6) - .06, Zz(6) + .01], [X(6) + .015, Y(6) - .15, Zz(6) + .02]], [.03, .052, .006], .8, 10); }
  else if (st === 'schwanz') { rund(.2, 1.06, 7, -.52, { tief: .08, d: .06 }); pony(.2, weich2.map(([a, y], i) => [a - (i > 1 && i < 4 ? .12 : 0), y]), [.17, .2, .2, .2, .17]);
    for (const [dx, dz, k, w] of [[0, 0, 0, 1], [.075, .035, .05, .8], [-.035, .06, .1, .75], [.03, -.07, .08, .8]]) L([[.17, .34, -.17], [.29 + dx * .4, .5, -.2 + dz * .5], [.46 + dx, .4, -.18 + dz], [.5 + dx, .08, -.15 + dz], [.45 + dx, -.24 + k, -.12 + dz], [.52 + dx, -.45 + k, -.08 + dz], [.62 + dx, -.43 + k, -.05 + dz]], [.05, .09 * w, .115 * w, .118 * w, .1 * w, .055 * w, .006], .85, 22); schleife(.215, .455, -.1, 1.4, .3); for (const s of [-1, 1]) locken(s, 1.1, -.42, .04); }
  else if (st === 'lang') { rund(.0, 1.06, 6, -1.75, { haeng: 1, tief: .16, d: .075, nq: 18, aus: .015 }); pony(0, [[-1.06, .04], [-.64, .3], [-.22, .38], [.22, .38], [.64, .3], [1.06, .04]], [.18, .17, .17, .17, .18]); }
  else if (st === 'stachel') { const S = { spitz: .8, haeng: .3 }; rund(-.1, 1.12, 6, -.42, { ...S, tief: .42, aus: .1, d: .055 }); rund(-.1, 1.0, 7, .08, { ...S, tief: .34, aus: .2, d: .085 }); rund(-.1, 1.15, 5, .56, { ...S, tief: .26, aus: .2, d: .115 }); pony(-.1, [[-1.08, .12], [-.62, .3], [-.1, .52], [.3, .4], [.7, .3], [1.08, .12]], [.26, .28, .26, .28, .28], { spitz: .6, d: .1, aus: .04 }); for (const [x, w] of [[.11, 1], [-.1, -1], [.0, .2]]) L([[x * .3, .4, -.05], [x * .7, .5, -.06], [x * 1.4 + w * .04, .57 + (1 - Math.abs(w)) * .05, -.06]], [.08, .062, .005], .75, 9); }
  else if (st === 'strubbel') { rund(.6, 1.14, 5, -.42, { tief: .2, d: .055, haeng: .25, je: i => ({ aus: [.09, .03, .02, .03, .07][i], spitz: .3 }) }); rund(.6, 1.3, 4, .02, { tief: .26, d: .08, haeng: .3, je: i => ({ aus: [.1, .03, .04, .12][i], spitz: .35 }) });
    pony(.6, [[-1.24, .06], [-.7, .2], [-.02, .32], [.6, .8], [1.22, .12]], [.22, .15, .22, .34], { d: .1, je: i => ({ aus: [.2, .03, .02, .06][i], spitz: [.4, .1, .35, .35][i], schief: [.6, .8, .62, 1.7][i] }) }); }
  else { rund(-.6, 1.12, 5, -.45, { tief: .12, d: .055 }); pony(-.6, [[-1.12, .12], [-.6, .6], [-.1, .56], [.4, .42], [.84, .24], [1.12, -.02]], [.12, .16, .2, .22, .2], { d: .085, aus: .015 }); }
}
const um = (a, m) => { let q = a - m; while (q > PI) q -= TAU; while (q < -PI) q += TAU; return q; };

const GR = 1.13;                                                        // Grösse in der Welt
export function leute(o = {}) {
  const w = o.g !== 'm', haut = o.haut || '#f3c9a8', hc = o.haar || (w ? '#c8703c' : '#6b4630'), st = o.stoff || (w ? '#d9818a' : '#4f8f8a'), ak = o.akzent || (w ? '#fbeed6' : '#e8a04a'), hose = o.hose || (w ? '#f6e6cc' : '#7a6450'), schuh = o.schuh || '#7d5038', auge = o.augen || '#3b2a2e';
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body); const HY = .47, SY = .925, SZ = .82;
  // ---- Rumpf: schmale Schultern, nach unten breiter (w: Kleid, m: Hemd und kurze Hose)
  const RP = [[.0, .985], [.08, .984], [.108, .965], [.128, .925], [.15, .85], [.176, .75], [.201, .65], ...(w ? [[.224, .57], [.256, .46], [.282, .365], [.286, .34], [.27, .33], [.2, .35], [0, .36]] : [[.221, .57], [.222, .55], [.2, .542], [0, .54]])], RY = kurve(RP.slice(2, w ? 10 : 8).map(([r, y]) => [y, r]).reverse()), vorn = (a, y, d = 0) => { const q = RY(y) + d; return [Math.sin(a) * q, y, Math.cos(a) * q * SZ]; };
  body.add(netz(n => {
    n.add(dreh([...RP].reverse(), 30), p => w && p.y < .39 ? ak : st, 0, 0, 0, 0, 0, 0, [1, 1, SZ]);
    n.add(hellUnten(schlauch([[0, .92, 0], [0, 1.0, 0], [0, 1.12, .004]], [.076, .068, .07], 16)), haut); n.add(new THREE.TorusGeometry(.088, .015, 9, 26), misch(st, '#fff3dc', .14), 0, .982, 0, PI / 2, 0, 0, [1, .94, 1]);
    const knopf = y => n.add(ball(10, 8), '#e2b04e', ...vorn(0, y, .002), 0, 0, 0, [.019, .019, .012]); knopf(.87); knopf(.79);
    if (w) for (const s of [-1, 1]) { const [x, y, z] = vorn(s * .55, .55, -.002); n.add(ball(14, 10), misch(st, '#fff3dc', .3), x, y, z, -.3, s * .5, 0, [.058, .052, .017]); n.add(schlauch([[-.05, 0, 0], [0, -.004, .004], [.05, 0, 0]], [.01, .011, .01], 7), ak, x, y + .036, z - .008, -.3, s * .5); }
    else { n.add(dreh([[.2, .535], [.232, .54], [.238, .557], [.23, .575], [.2, .578]], 28), ak, 0, 0, 0, 0, 0, 0, [1, 1, SZ + .01]); n.add(hellUnten(dreh([[0, .44], [.1, .445], [.17, .465], [.208, .505], [.219, .555], [0, .565]], 28)), hose, 0, 0, 0, 0, 0, 0, [1, 1, .7]); }
  }));
  // ---- Kopf
  const kg = new THREE.Group(); kg.position.set(0, 1.386, .012); kg.scale.setScalar(.87); body.add(kg);
  kg.add(netz(n => {
    n.add(hellUnten(kopfnetz()), haut);
    const rot = misch(haut, '#ee7f74', .42); for (const s of [-1, 1]) { const f = fleck(s * .8, -.68, .17, .11), k = f.userData.n, idx = f.index.array; hellUnten(f); n.addM(f, (p, i) => misch(rot, haut, [0, .06, .35, 1][Math.floor(idx[i] / k)]), new THREE.Matrix4()); }
    const strich = misch(haut, '#7a3a30', .75); n.add(schlauch([[-.13, -.775], [-.075, -.82], [0, -.836], [.075, -.82], [.13, -.775]].map(([a, e]) => kopf(a, e, .002)), [.005, .0065, .007, .0065, .005], 7), strich);
    n.addM(ball(14, 10), misch(haut, '#e8866a', .16), aufKopf(0, -.565, -.004).scale(V(.028, .02, .024)));
    for (const s of [-1, 1]) { n.add(schlauch((w ? [[.3, -.055], [.43, -.005], [.58, -.01], [.7, -.065]] : [[.3, -.06], [.43, -.02], [.58, -.025], [.7, -.07]]).map(([a, e]) => kopf(s * a, e, .003)), w ? [.004, .0085, .008, .002] : [.006, .0105, .009, .003], 8), misch(hc, '#2a1626', .35));
      if (['wellen', 'lang', 'halboffen'].includes(o.frisur || (w ? 'halboffen' : ''))) continue; n.add(ball(18, 12), haut, s * .408, -.2, -.02, 0, s * .32, s * -.1, [.082, .095, .046]); n.add(ball(14, 10), misch(haut, '#d8695a', .2), s * .418, -.2, .012, 0, s * .4, s * -.1, [.053, .065, .03]); }
  }));
  { const h = new Netz(); frisur(h, o.frisur || (w ? 'halboffen' : 'strubbel'), hc, o.band); kg.add(h.mesh(haarMat)); }
  // Augen einzeln, damit die Figur blinzeln kann
  const augen = [-1, 1].map(s => { const m = new THREE.Mesh(augenflaeche(s), augenstoff(s, w, o.iris || (w ? '#4f9d86' : '#a06a38'), false)), zu = new THREE.Mesh(m.geometry, augenstoff(s, w, '', true)); zu.visible = false; m.renderOrder = zu.renderOrder = 1; kg.add(m, zu); return [m, zu]; });
  // ---- Beine mit runden Stiefeln
  const glied = (x, y, z, fn) => { const p = new THREE.Group(); p.position.set(x, y, z); p.add(netz(fn)); body.add(p); return p; };
  const BXX = .128, hell2 = misch(schuh, '#fff0d8', .5), B = [-1, 1].map(s => glied(s * BXX, HY, 0, n => {
    n.add(schlauch([[-s * .012, .04, 0], [0, -.1, 0], [0, -.3, 0]], [.08, .08, .076], 12), w ? hose : haut);
    if (!w) { n.add(dreh([[0, -.165], [.095, -.165], [.107, -.15], [.107, -.04], [.1, .05], [.08, .085], [0, .09]], 22), hose, 0, 0, 0, 0, 0, 0, [1, 1, 1.3]); n.add(dreh([[.09, -.17], [.115, -.168], [.122, -.15], [.116, -.128], [.09, -.126]], 22), misch(hose, '#fff0d8', .2), 0, 0, 0, 0, 0, 0, [1, 1, 1.24]); }
    n.add(dreh([[0, -.44], [.085, -.435], [.094, -.38], [.091, -.3], [.093, -.268], [.07, -.262]], 20), schuh); n.add(dreh([[.082, -.288], [.1, -.285], [.107, -.268], [.1, -.25], [.08, -.249]], 20), hell2);
    n.add(ball(20, 12), schuh, 0, -.385, .045, 0, s * .1, 0, [.106, .078, .143]); n.add(schlauch([[-.07, -.33, .075], [0, -.308, .088], [.07, -.33, .075]], [.012, .016, .012], 8), hell2, 0, 0, .012, 0, s * .1);
    n.add(dreh([[0, -.47], [.092, -.47], [.104, -.462], [.105, -.44], [.095, -.432], [0, -.432]], 26), misch(schuh, '#2a1626', .3), 0, 0, .042, 0, s * .1, 0, [1.03, 1, 1.36]); }));
  // ---- Arme: kurze Ärmel, Armband, Fäustlingshände
  const A = [-1, 1].map(s => glied(s * .118, SY, 0, n => { n.add(schlauch([[-s * .02, .03, 0], [0, -.1, 0], [0, -.25, .008], [0, -.36, .018]], [.045, .056, .055, .05], 12), haut);
    n.add(dreh([[0, .04], [.034, .035], [.056, .005], [.067, -.06], [.078, -.13], [.08, -.158], [.07, -.166], [.05, -.16]].reverse(), 18), misch(st, '#fff3dc', .07));
    n.add(new THREE.TorusGeometry(.056, .02, 9, 18), w ? ak : schuh, 0, -.325, .015, PI / 2 - .06, 0, 0); n.add(ball(14, 10), haut, 0, -.405, .024, 0, 0, 0, [.063, .078, .068]); n.add(ball(12, 9), haut, -s * .036, -.39, .066, .35, 0, s * .3, [.027, .042, .029]); }));
  let ph = 0, zeit = Math.random() * 9, wk = 0; const phase = Math.random() * 4;
  g.anim = (dt, sp = 0, luft = 0, winken = 0) => {
    ph += dt * (4.6 + sp * 1.25); zeit += dt; const k = Math.min(1, sp / 4), s = Math.sin(ph) * .8 * k, at = Math.sin(zeit * 1.9); wk += ((winken && !luft ? 1 : 0) - wk) * (1 - Math.exp(-dt * 7));
    B.forEach((b, i) => { b.rotation.x = luft ? .45 - i * .3 : i ? s : -s; }); A.forEach((a, i) => { const v = i ? 1 : -1, hoch = i ? wk : 0; a.rotation.x = luft === 2 ? 0 : (i ? -s : s) * .75 * (1 - hoch) - hoch * .62; a.rotation.z = v * lerp(luft === 2 ? 1.75 : luft ? 1.1 : (w ? .47 : .42) + at * .025 * (1 - k), 1.82 + Math.sin(zeit * 9) * .24, hoch); });
    body.position.y = Math.abs(Math.sin(ph)) * .06 * k; body.scale.set(GR - at * .006 * (1 - k), GR + at * .009 * (1 - k), GR - at * .006 * (1 - k)); body.rotation.z = Math.sin(ph) * .045 * k; kg.rotation.z = -Math.sin(ph) * .03 * k + Math.sin(zeit * .6) * .035 * (1 - k) + wk * .09; kg.rotation.x = Math.sin(zeit * .47) * .025;
    const zu = (zeit + phase) % 4.3 < .13; for (const [m, z] of augen) { m.visible = !zu; z.visible = zu; }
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
