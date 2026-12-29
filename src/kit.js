// Baukasten: alle festen Bauteile werden in einem einzigen Mesh gesammelt.
import * as THREE from 'three';
import { rnd } from './terrain.js';
import { MAT } from './materials.js';
export const C = { brass: '#b98d42', copper: '#94674c', verdi: '#6f9a86', teal: '#4d7470', coral: '#9c5a47', plum: '#6d5a66', navy: '#44586b', ocher: '#c29a4c',
  cream: '#e9dfcb', trim: '#e6dfd0', stone: '#a39a8a', stone2: '#8f877a', iron: '#46504d', glass: '#5f757c', wood: '#7d6349', beam: '#5a4837',
  walls: ['#ece2cc', '#d9c49c', '#f1ece0', '#cdb68f', '#d3cdc1', '#e6d8bb'], roofs: ['#80503f', '#7d6a4c', '#5b6b79', '#8a5c46', '#6e6a62', '#6d6348'] };
const MATOF = new Map(); const reg = (id, ...cs) => cs.flat().forEach(c => MATOF.set(c, id));
reg(MAT.plaster, C.walls); reg(MAT.roof, C.roofs, C.verdi); reg(MAT.stone, C.stone, C.stone2); reg(MAT.wood, C.wood, C.beam); reg(MAT.trim, C.trim, C.cream); reg(MAT.metal, C.brass, C.copper, C.iron);
export class Batch {
  constructor() { this.p = []; this.c = []; this.n = []; this.u = []; this.m = new THREE.Matrix4(); this.stack = []; this.mat = null; }
  push(x, y, z, ry = 0, s = 1) {
    this.stack.push(this.m.clone());
    this.m.multiply(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, 0)), new THREE.Vector3(s, s, s)));
  }
  pop() { this.m = this.stack.pop(); }
  add(geo, color, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx, jit = .03) {
    const g = geo.index ? geo.toNonIndexed() : geo, q = geo.parameters || {};
    if (!g.attributes.normal || (q.radialSegments && q.radialSegments <= 6 && geo.type !== 'TorusGeometry')) g.computeVertexNormals();
    const a = g.attributes.position, nn = g.attributes.normal, v = new THREE.Vector3(), id = this.mat ?? MATOF.get(color) ?? 0;
    const M = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz)).premultiply(this.m), NM = new THREE.Matrix3().getNormalMatrix(M);
    const c = new THREE.Color(color), k = 1 + (rnd() - .5) * 2 * jit, ox = Math.floor(rnd() * 40), A = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()], F = new THREE.Vector3(), E1 = new THREE.Vector3();
    for (let i = 0; i < a.count; i += 3) {
      for (let j = 0; j < 3; j++) { A[j].fromBufferAttribute(a, i + j); A[j].x *= sx; A[j].y *= sy; A[j].z *= sz; }
      F.copy(A[1]).sub(A[0]).cross(E1.copy(A[2]).sub(A[0])).normalize(); const top = Math.abs(F.y) > .72, hl = Math.hypot(F.x, F.z) || 1, tx = F.z / hl, tz = -F.x / hl, sl = 1 / Math.max(.3, Math.sqrt(1 - Math.min(.99, F.y * F.y)));
      const plankX = id === MAT.wood && sx > sy && sx > sz, long = id === MAT.wood && !top && plankX;
      for (let j = 0; j < 3; j++) {
        let U = top ? A[j].x : A[j].x * tx + A[j].z * tz, V = top ? A[j].z : A[j].y * sl; if (long || (id === MAT.wood && top && plankX)) [U, V] = [V, U];
        this.u.push(U + ox, V + 20, id); this.c.push(c.r * k, c.g * k, c.b * k);
        v.fromBufferAttribute(a, i + j).applyMatrix4(M); this.p.push(v.x, v.y, v.z); v.fromBufferAttribute(nn, i + j).applyMatrix3(NM).normalize(); this.n.push(v.x, v.y, v.z);
      }
    }
  }
  box(w, h, d, x, y, z, col, ry = 0, rz = 0, rx = 0) { this.add(BOX, col, x, y + h / 2, z, rx, ry, rz, w, h, d); }
  cyl(r1, r2, h, x, y, z, col, n = 8, ry = 0) { this.add(new THREE.CylinderGeometry(r1, r2, h, n), col, x, y + h / 2, z, 0, ry); }
  ball(r, x, y, z, col, sy = 1, d = 1) { this.add(new THREE.IcosahedronGeometry(1, d), col, x, y, z, rnd() * 3, rnd() * 3, 0, r, r * sy, r); }
  mesh(mat, cell = 0) {
    const mk = (P, C, N, U) => { const g = new THREE.BufferGeometry(), f = (n, a) => g.setAttribute(n, new THREE.Float32BufferAttribute(a, 3)); f('position', P); f('color', C); f('normal', N); f('mt', U); return new THREE.Mesh(g, mat); };
    if (!cell) { const m = mk(this.p, this.c, this.n, this.u); this.p = this.c = this.n = this.u = null; return m; }
    const L = new Map(), p = this.p; for (let i = 0; i < p.length; i += 9) { const k = Math.floor(p[i] / cell) * 999 + Math.floor(p[i + 2] / cell); let l = L.get(k); if (!l) L.set(k, l = []); l.push(i); }
    const G = new THREE.Group(); for (const l of L.values()) { const o = [this.p, this.c, this.n, this.u].map(a => { const r = new Float32Array(l.length * 9); l.forEach((i, j) => { for (let q = 0; q < 9; q++) r[j * 9 + q] = a[i + q]; }); return r; }); const m = mk(...o); m.castShadow = m.receiveShadow = true; G.add(m); }
    this.p = this.c = this.n = this.u = null; return G;
  }
}
const BOX = new THREE.BoxGeometry(1, 1, 1);
export class Leaves {                                   // viele kleine Blätter
  constructor() { this.p = []; this.n = []; this.c = []; this.s = []; this.t = []; }
  leaf(x, y, z, nx, ny, nz, r, col, tilt = .7, sway = 1) {
    const N = new THREE.Vector3(nx, ny, nz).normalize(), D = N.clone().add(new THREE.Vector3(rnd() - .5, rnd() - .5, rnd() - .5).multiplyScalar(tilt * 2)).normalize(), T = new THREE.Vector3(rnd() - .5, rnd() - .5, rnd() - .5).cross(D).normalize(), B = D.clone().cross(T);
    const q = [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([k, l]) => [x + (T.x * k + B.x * l) * r, y + (T.y * k + B.y * l) * r, z + (T.z * k + B.z * l) * r]), k = .78 + rnd() * .44;
    for (const i of [0, 1, 2, 0, 2, 3]) { this.p.push(...q[i]); this.t.push(...[[1, 1], [0, 1], [0, 0], [1, 0]][i]); this.n.push(N.x, N.y, N.z); this.c.push(col.r * k, col.g * k, col.b * k); this.s.push(sway); }
  }
  blob(x, y, z, r, sy, n, size, cols) {
    const c = cols.map(q => new THREE.Color(q));
    for (let i = 0; i < n; i++) { const u = rnd() * 2 - 1, a = rnd() * 6.283, s = Math.sqrt(1 - u * u), X = Math.cos(a) * s, Z = Math.sin(a) * s, d = r * (.78 + rnd() * .3), q = c[Math.floor(rnd() * c.length)].clone().multiplyScalar(.72 + .36 * (u * .5 + .5)); this.leaf(x + X * d, y + u * d * sy, z + Z * d, X, u + .25, Z, size * (.75 + rnd() * .5), q); }
    this.solid(new THREE.IcosahedronGeometry(r * .82, 1), c[0].clone().multiplyScalar(.5), x, y, z, 1, sy);
  }
  solid(geo, col, x, y, z, s = 1, sy = 1, sw = .6) { const g = geo.index ? geo.toNonIndexed() : geo, a = g.attributes.position, n = g.attributes.normal; col = new THREE.Color(col); for (let i = 0; i < a.count; i++) { this.t.push(-1, -1); this.p.push(a.getX(i) * s + x, a.getY(i) * sy * s + y, a.getZ(i) * s + z); this.n.push(n.getX(i), n.getY(i), n.getZ(i)); this.c.push(col.r, col.g, col.b); this.s.push(sw); } }
  geo() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setAttribute('luv', new THREE.Float32BufferAttribute(this.t, 2)); g.setAttribute('sway', new THREE.Float32BufferAttribute(this.s, 1)); return g; }
}
export function gearGeo(r, t, n = 10) {
  const s = new THREE.Shape(), k = n * 4;
  for (let i = 0; i <= k; i++) { const a = i / k * Math.PI * 2, q = (i % 4 < 2) ? r : r * .8; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); }
  for (let i = 0; i < 4; i++) { const h = new THREE.Path(), a = i * Math.PI / 2 + .4; h.absarc(Math.cos(a) * r * .43, Math.sin(a) * r * .43, r * .2, 0, 6.29, true); s.holes.push(h); }
  return new THREE.ExtrudeGeometry(s, { depth: t, bevelEnabled: false, curveSegments: 5 });
}
