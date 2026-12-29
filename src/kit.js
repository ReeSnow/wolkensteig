// Baukasten: alle festen Bauteile werden in einem einzigen Mesh gesammelt.
import * as THREE from 'three';
import { rnd } from './terrain.js';
import { MAT } from './materials.js';
import { SLOT } from './variants.js';
export const C = { brass: '#d9a441', copper: '#bf7a52', verdi: '#6fae94', teal: '#4f7f92', coral: '#cf6350', plum: '#8f6a9a', navy: '#4a5f96', ocher: '#e0b04e',
  cream: '#f6e6c4', trim: '#f1dfbd', stone: '#c8b190', stone2: '#b8a07e', iron: '#544a4c', glass: '#6d7f94', wood: '#c99f6e', beam: '#ab8152', door: '#a9794c', gold: '#e6b84c', marble: '#f3ead8',
  walls: ['#f2dcb0', '#e6c78f', '#f8ead0', '#dcb987', '#ead6b6', '#f0d3a2', '#f6f0e2', '#d6cdbd', '#efc9b8', '#d3d9b6', '#c6d5da', '#e9bf74'],
  roofs: ['#69748c', '#b0614a', '#737f98', '#a08064', '#857b92', '#c88455', '#6f8a5a', '#5a9a96', '#86708f', '#d0a24c', '#5f6a72', '#9a4f48'], brick: ['#c08a68', '#b57a5e', '#c99a78'], clad: ['#c9a274', '#b58c60', '#9c7a58', '#d8bf98', '#8f9aa0', '#a9b28e'], shut: ['#5f74a8', '#6f9a86', '#8fa355', '#8a6aa6', '#5f8fa6', '#b5675a'] };
const MATOF = new Map(), SLOTOF = new Map(); const reg = (id, slot, ...cs) => cs.flat().forEach(c => { MATOF.set(c, id); if (slot) SLOTOF.set(c, slot); });
reg(MAT.roof, SLOT.roof, C.roofs, C.verdi); reg(MAT.plaster, SLOT.wall, C.walls); reg(MAT.brick, SLOT.wall, C.brick); reg(MAT.wood, SLOT.wall, C.clad); reg(MAT.stone, SLOT.base, C.stone, C.stone2); reg(MAT.wood, SLOT.deck, C.wood); reg(MAT.wood, SLOT.beam, C.beam); reg(MAT.wood, SLOT.door, C.door); reg(MAT.wood, SLOT.shutter, C.shut); reg(MAT.trim, SLOT.frame, C.trim, C.cream, C.marble); reg(MAT.metal, 0, C.brass, C.copper, C.iron, C.gold); reg(20, SLOT.glass, C.glass);
class Grow { constructor(T, w) { this.T = T; this.w = w; this.a = new T(w * 4096); this.n = 0; } push(...v) { if (this.n + v.length > this.a.length) { const b = new this.T(this.a.length * 2); b.set(this.a); this.a = b; } for (const q of v) this.a[this.n++] = q; } }
const store = () => ({ p: new Grow(Float32Array, 3), n: new Grow(Int8Array, 4), c: new Grow(Uint8Array, 4), u: new Grow(Uint16Array, 4) });
const v = new THREE.Vector3(), F = new THREE.Vector3(), E1 = new THREE.Vector3(), AA = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()], eu = new THREE.Euler(), qa = new THREE.Quaternion(), ps = new THREE.Vector3(), sc = new THREE.Vector3();
export class Batch {                                                  // sammelt feste Bauteile; dt = true legt feine Details in eine eigene Ebene, die in der Ferne ausgeblendet wird
  constructor() { this.st = [store(), store()]; this.m = new THREE.Matrix4(); this.stack = []; this.mat = null; this.slot = null; this.obj = 0; this.part = 0; this.dt = false; }
  push(x, y, z, ry = 0, s = 1) { this.stack.push(this.m.clone()); this.m.multiply(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, 0)), new THREE.Vector3(s, s, s))); }
  pop() { this.m = this.stack.pop(); }
  add(geo, color, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx, jit = .03) {
    let g = geo._ni; const q = geo.parameters || {}; if (!g) { g = geo.index ? geo.toNonIndexed() : geo; if (!g.attributes.normal || (q.radialSegments && q.radialSegments <= 6 && geo.type !== 'TorusGeometry')) g.computeVertexNormals(); geo._ni = g; }
    const o = this.st[this.dt ? 1 : 0], a = g.attributes.position, nn = g.attributes.normal, id = this.mat ?? MATOF.get(color) ?? 0, slot = this.slot ?? SLOTOF.get(color) ?? 0;
    const M = new THREE.Matrix4().compose(ps.set(x, y, z), qa.setFromEuler(eu.set(rx, ry, rz)), sc.set(sx, sy, sz)).premultiply(this.m), NM = new THREE.Matrix3().getNormalMatrix(M);
    const c = new THREE.Color(color), k = 1 + (rnd() - .5) * 2 * jit, ox = 20 + 4 * Math.floor(rnd() * 11), pack = id + slot * 256, R = Math.min(255, c.r * k * 255), Gg = Math.min(255, c.g * k * 255), B = Math.min(255, c.b * k * 255);
    for (let i = 0; i < a.count; i += 3) {
      for (let j = 0; j < 3; j++) { AA[j].fromBufferAttribute(a, i + j); AA[j].x *= sx; AA[j].y *= sy; AA[j].z *= sz; }
      F.copy(AA[1]).sub(AA[0]).cross(E1.copy(AA[2]).sub(AA[0])).normalize(); const top = Math.abs(F.y) > .72, hl = Math.hypot(F.x, F.z) || 1, tx = F.z / hl, tz = -F.x / hl, sl = 1 / Math.max(.3, Math.sqrt(1 - Math.min(.99, F.y * F.y))), swap = id === MAT.wood && sx > sy && sx > sz;
      for (let j = 0; j < 3; j++) { let U = top ? AA[j].x : AA[j].x * tx + AA[j].z * tz, V = top ? AA[j].z : AA[j].y * sl; if (geo.userData.U && !top) U = geo.userData.U[i + j]; if (swap) [U, V] = [V, U]; o.u.push(Math.max(0, U + ox) * 256, Math.max(0, V + 60) * 256, pack, this.obj); o.c.push(R, Gg, B, this.part); v.fromBufferAttribute(a, i + j).applyMatrix4(M); o.p.push(v.x, v.y, v.z); v.fromBufferAttribute(nn, i + j).applyMatrix3(NM).normalize(); o.n.push(v.x * 127, v.y * 127, v.z * 127, 0); }
    }
  }
  box(w, h, d, x, y, z, col, ry = 0, rz = 0, rx = 0) { this.add(BOX, col, x, y + h / 2, z, rx, ry, rz, w, h, d); }
  cyl(r1, r2, h, x, y, z, col, n = 8, ry = 0) { this.add(new THREE.CylinderGeometry(r1, r2, h, n), col, x, y + h / 2, z, 0, ry); }
  ball(r, x, y, z, col, sy = 1, d = 1) { this.add(new THREE.IcosahedronGeometry(1, d), col, x, y, z, rnd() * 3, rnd() * 3, 0, r, r * sy, r); }
  mesh(mat, cell = 0, lv = 0) {                                       // cell = Kachelgrösse: jede Kachel wird für sich ein- und ausgeblendet
    const o = this.st[lv], p = o.p.a, N = o.p.n, G = new THREE.Group(), L = new Map(); for (let i = 0; i < N; i += 9) { const k = cell ? Math.floor(p[i] / cell) * 999 + Math.floor(p[i + 2] / cell) : 0; let l = L.get(k); if (!l) L.set(k, l = []); l.push(i / 9); }
    for (const l of L.values()) { const g = new THREE.BufferGeometry(), pk = (A, w, per) => { const r = new A.T(l.length * per); for (let j = 0; j < l.length; j++) r.set(A.a.subarray(l[j] * per, l[j] * per + per), j * per); return r; }; g.setAttribute('position', new THREE.BufferAttribute(pk(o.p, 3, 9), 3)); g.setAttribute('normal', new THREE.BufferAttribute(pk(o.n, 4, 12), 4, true)); g.setAttribute('color', new THREE.BufferAttribute(pk(o.c, 4, 12), 4, true)); g.setAttribute('mt', new THREE.BufferAttribute(pk(o.u, 4, 12), 4)); g.computeBoundingSphere(); const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = true; m.matrixAutoUpdate = false; G.add(m); }
    this.st[lv] = store(); return cell ? G : (G.children[0] || new THREE.Mesh(new THREE.BufferGeometry(), mat));
  }
}
const BOX = new THREE.BoxGeometry(1, 1, 1);
export class Leaves {                                   // viele kleine Blätter
  constructor() { this.p = []; this.n = []; this.c = []; this.s = []; this.t = []; this.g = []; this.grp = 0; }
  leaf(x, y, z, nx, ny, nz, r, col, tilt = .7, sway = 1) {
    const N = new THREE.Vector3(nx, ny, nz).normalize(), D = N.clone().add(new THREE.Vector3(rnd() - .5, rnd() - .5, rnd() - .5).multiplyScalar(tilt * 2)).normalize(), T = new THREE.Vector3(rnd() - .5, rnd() - .5, rnd() - .5).cross(D).normalize(), B = D.clone().cross(T);
    const q = [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([k, l]) => [x + (T.x * k + B.x * l) * r, y + (T.y * k + B.y * l) * r, z + (T.z * k + B.z * l) * r]), k = .78 + rnd() * .44;
    for (const i of [0, 1, 2, 0, 2, 3]) { this.p.push(...q[i]); this.t.push(...[[1, 1], [0, 1], [0, 0], [1, 0]][i]); this.n.push(N.x, N.y, N.z); this.c.push(col.r * k, col.g * k, col.b * k); this.s.push(sway); this.g.push(this.grp); }
  }
  blob(x, y, z, r, sy, n, size, cols) {
    const c = cols.map(q => new THREE.Color(q));
    for (let i = 0; i < n; i++) { const u = rnd() * 2 - 1, a = rnd() * 6.283, s = Math.sqrt(1 - u * u), X = Math.cos(a) * s, Z = Math.sin(a) * s, d = r * (.78 + rnd() * .3), q = c[Math.floor(rnd() * c.length)].clone().multiplyScalar(.72 + .36 * (u * .5 + .5)); this.leaf(x + X * d, y + u * d * sy, z + Z * d, X, u + .25, Z, size * (.75 + rnd() * .5), q); }
    this.solid(new THREE.IcosahedronGeometry(r * .82, 1), c[0].clone().multiplyScalar(.5), x, y, z, 1, sy); if (r > .28) this.cap(x, y, z, r * 1.1, sy);
  }
  // Baumstamm oder Ast von a nach b: weich und rund, am Boden sanft verbreitert. luv trägt Umfang, Dicke und Länge für die Rinde im Shader
  stamm(a, b, r0, r1, col, wurzel, m) {
    if (wurzel) a = [a[0], a[1] - .3, a[2]];                          // Fuss reicht in den Boden, damit kein Rand sichtbar ist
    const A = new THREE.Vector3(...a), D = new THREE.Vector3(...b).sub(A), L = D.length(); D.divideScalar(L); const X = new THREE.Vector3(Math.abs(D.x) > .9 ? 0 : 1, 0, 0).cross(D).normalize(), Z = new THREE.Vector3().crossVectors(D, X), dick = r0 > .1, nu = wurzel ? 20 : dick ? 11 : 6, nv = wurzel ? 11 : m ? 6 : Math.max(1, Math.round(L / (dick ? .35 : .9))), c = new THREE.Color(col), f = A.x * 3 + A.z * 5 + L, k = Math.min(9, Math.round((r0 + r1) / 2 / .05)), Q = [];
    for (let j = 0; j <= nv; j++) { const t = wurzel ? (j / nv) ** 1.7 : j / nv, h = t * L, fuss = wurzel ? Math.exp(-(h - .25) / (r0 * 1.7)) : 0, bg = wurzel && !m ? Math.sin(Math.PI * t) * r0 * .5 : 0, q2 = m ? 2 * t * (1 - t) : 0, bx = Math.cos(f * 1.7) * bg + (m ? q2 * (m[0] - (a[0] + b[0]) / 2) * 1.6 : 0), bz = Math.sin(f * 1.7) * bg + (m ? q2 * (m[2] - (a[2] + b[2]) / 2) * 1.6 : 0), by = m ? q2 * (m[1] - (a[1] + b[1]) / 2) * 1.6 : 0, row = []; for (let i = 0; i <= nu; i++) { const w = i / nu * Math.PI * 2, lp = .5 + .5 * Math.sin(w * 3 + f), kn = wurzel ? .03 * Math.sin(w * 2 + f) : 0, r = (r0 + (r1 - r0) * t) * 1.1 * (1 + kn + fuss * (.5 + .22 * lp)), s = Math.sin(w) * r, q = Math.cos(w) * r; row.push([A.x + bx + D.x * h + X.x * q + Z.x * s, A.y + by + D.y * h + X.y * q + Z.y * s, A.z + bz + D.z * h + X.z * q + Z.z * s, i / nu, h]); } Q.push(row); }
    const nr = Q.map((row, j) => row.map((p, i) => { const u = row[(i + 1) % nu], v = row[(i + nu - 1) % nu], o = Q[Math.min(nv, j + 1)][i], m = Q[Math.max(0, j - 1)][i], e = [u[0] - v[0], u[1] - v[1], u[2] - v[2]], g = [o[0] - m[0], o[1] - m[1], o[2] - m[2]], n = [e[1] * g[2] - e[2] * g[1], e[2] * g[0] - e[0] * g[2], e[0] * g[1] - e[1] * g[0]], l = Math.hypot(...n) || 1, q = i / nu * Math.PI * 2, au = [X.x * Math.cos(q) + Z.x * Math.sin(q), X.y * Math.cos(q) + Z.y * Math.sin(q), X.z * Math.cos(q) + Z.z * Math.sin(q)], sg = n[0] * au[0] + n[1] * au[1] + n[2] * au[2] < 0 ? -1 : 1; return n.map(v => v / l * sg); }));
    const put = (j, i) => { const p = Q[j][i], n = nr[j][i]; this.p.push(p[0], p[1], p[2]); this.n.push(...n); this.c.push(c.r, c.g, c.b); this.s.push(0); this.t.push(-2 - k * 2 - p[3], wurzel ? p[4] - .4 : p[4] + 3); this.g.push(this.grp); }; for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { put(j, i); put(j + 1, i); put(j + 1, i + 1); put(j, i); put(j + 1, i + 1); put(j, i + 1); }
  }
  // Knorriger, gewundener Strang durch mehrere Punkte: Stämme und Wurzeln alter Bäume
  ranke(P, r0, r1, col, tw = 1.2, moos = 3, ende = 1) {
    const K = new THREE.CatmullRomCurve3(P.map(p => new THREE.Vector3(...p))), L = K.getLength(), nv = Math.max(6, Math.round(L / .11)), nu = r0 > .1 ? 18 : 9, F = K.computeFrenetFrames(nv), c = new THREE.Color(col), k = Math.min(9, Math.round((r0 + r1) / 2 / .05)), f = P[0][0] * 9 + P[0][2] * 5, Q = [], q = new THREE.Vector3();
    for (let j = 0; j <= nv; j++) { const t = j / nv, R = (r0 + (r1 - r0) * Math.pow(t, ende)); K.getPointAt(t, q); const row = []; for (let i = 0; i < nu; i++) { const w = i / nu * Math.PI * 2, g = w + t * L * tw, r = R * (1 + .13 * Math.sin(g * 3 + f) + .07 * Math.sin(g * 5 - f) + .06 * Math.sin(t * L * 5 + f)), s = Math.sin(w) * r, u = Math.cos(w) * r, A = F.normals[j], B = F.binormals[j]; row.push([q.x + A.x * u + B.x * s, q.y + A.y * u + B.y * s, q.z + A.z * u + B.z * s]); } Q.push(row); }
    const nr = Q.map((row, j) => row.map((p, i) => { const u = row[(i + 1) % nu], v = row[(i + nu - 1) % nu], o = Q[Math.min(nv, j + 1)][i], m = Q[Math.max(0, j - 1)][i], e = [u[0] - v[0], u[1] - v[1], u[2] - v[2]], g = [o[0] - m[0], o[1] - m[1], o[2] - m[2]], n = [e[1] * g[2] - e[2] * g[1], e[2] * g[0] - e[0] * g[2], e[0] * g[1] - e[1] * g[0]], l = Math.hypot(...n) || 1, z = row.reduce((a, b) => [a[0] + b[0] / nu, a[1] + b[1] / nu, a[2] + b[2] / nu], [0, 0, 0]), sg = n[0] * (p[0] - z[0]) + n[1] * (p[1] - z[1]) + n[2] * (p[2] - z[2]) < 0 ? -1 : 1; return n.map(v => v / l * sg); }));
    const put = (j, i) => { const p = Q[j][i % nu]; this.p.push(...p); this.n.push(...nr[j][i % nu]); this.c.push(c.r, c.g, c.b); this.s.push(0); this.t.push(-2 - k * 2 - i / nu, j / nv * L + moos); this.g.push(this.grp); }; for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { put(j, i); put(j + 1, i); put(j + 1, i + 1); put(j, i); put(j + 1, i + 1); put(j, i + 1); }
  }
  solid(geo, col, x, y, z, s = 1, sy = 1, sw = .6) { const g = geo.index ? geo.toNonIndexed() : geo, a = g.attributes.position, n = g.attributes.normal; col = new THREE.Color(col); for (let i = 0; i < a.count; i++) { this.t.push(-1, -1); this.p.push(a.getX(i) * s + x, a.getY(i) * sy * s + y, a.getZ(i) * s + z); this.n.push(n.getX(i), n.getY(i), n.getZ(i)); this.c.push(col.r, col.g, col.b); this.s.push(sw); this.g.push(this.grp); } }
  cap(x, y, z, R, sy = .8, w = 1) {                                   // Schneehaube: nur im Winter sichtbar (sway = -1), überhängender runder Rand
    const nf = 11, rg = [0, .42, .82, 1.12, 1.3], P = [], f0 = (x * 7.3 + z * 3.1 + y) % 6.28; for (let j = 0; j < rg.length; j++) for (let i = 0; i < nf; i++) { const a = i / nf * 6.2832, lo = 1 + (.13 * Math.sin(a * 2 + f0) + .16 * Math.sin(a * 3 - f0 * 1.7)) * w, t = rg[j] * (j > 1 ? lo : 1), k = R * (1.05 + .04 * Math.sin(a * 2 + f0 + j)) * (j === 4 ? .86 : 1); P.push([Math.cos(a) * Math.sin(t) * k, Math.cos(t) * k * sy - (j === 4 ? .05 * R : 0), Math.sin(a) * Math.sin(t) * k]); }
    const nrm = p => { const l = Math.hypot(p[0], p[1] / sy, p[2]) || 1; return [p[0] / l, p[1] / sy / l + .15, p[2] / l]; }, put = q => { const p = P[q], n = nrm(p); this.p.push(x + p[0], y + p[1], z + p[2]); this.n.push(...n); this.c.push(1, 1, 1); this.s.push(-1); this.t.push(-1, -1); this.g.push(this.grp); };
    for (let j = 0; j < rg.length - 1; j++) for (let i = 0; i < nf; i++) { const a = j * nf + i, b = j * nf + (i + 1) % nf; if (j) for (const q of [a, b, b + nf]) put(q); for (const q of [a, b + nf, a + nf]) put(q); }
  }
  chunks(cell) { const L = new Map(), p = this.p; for (let i = 0; i < p.length; i += 9) { const k = Math.floor(p[i] / cell) * 999 + Math.floor(p[i + 2] / cell); let l = L.get(k); if (!l) L.set(k, l = []); l.push(i / 9); } return [...L.values()].map(l => { const g = new THREE.BufferGeometry(), f = (A, w) => { const r = new Float32Array(l.length * 3 * w); let n = 0; for (const t of l) for (let q = 0; q < 3 * w; q++) r[n++] = A[t * 3 * w + q]; return new THREE.BufferAttribute(r, w); }; g.setAttribute('position', f(this.p, 3)); g.setAttribute('normal', f(this.n, 3)); g.setAttribute('color', f(this.c, 3)); g.setAttribute('luv', f(this.t, 2)); g.setAttribute('sway', f(this.s, 1)); g.setAttribute('lg', f(this.g, 1)); return g; }); }
  geo() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setAttribute('luv', new THREE.Float32BufferAttribute(this.t, 2)); g.setAttribute('sway', new THREE.Float32BufferAttribute(this.s, 1)); return g; }
}
export function gearGeo(r, t, n = 10) {
  const s = new THREE.Shape(), k = n * 4;
  for (let i = 0; i <= k; i++) { const a = i / k * Math.PI * 2, q = (i % 4 < 2) ? r : r * .8; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); }
  for (let i = 0; i < 4; i++) { const h = new THREE.Path(), a = i * Math.PI / 2 + .4; h.absarc(Math.cos(a) * r * .43, Math.sin(a) * r * .43, r * .2, 0, 6.29, true); s.holes.push(h); }
  return new THREE.ExtrudeGeometry(s, { depth: t, bevelEnabled: false, curveSegments: 5 });
}
