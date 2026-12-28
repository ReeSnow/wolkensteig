// Baukasten: alle festen Bauteile werden in einem einzigen Mesh gesammelt.
import * as THREE from 'three';
import { rnd } from './terrain.js';
export class Batch {
  constructor() { this.p = []; this.c = []; this.m = new THREE.Matrix4(); this.stack = []; }
  push(x, y, z, ry = 0, s = 1) {
    this.stack.push(this.m.clone());
    this.m.multiply(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, 0)), new THREE.Vector3(s, s, s)));
  }
  pop() { this.m = this.stack.pop(); }
  add(geo, color, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx, jit = .03) {
    const g = geo.index ? geo.toNonIndexed() : geo, a = g.attributes.position, v = new THREE.Vector3();
    const M = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz)).premultiply(this.m);
    const c = new THREE.Color(color), k = 1 + (rnd() - .5) * 2 * jit;
    for (let i = 0; i < a.count; i++) { v.fromBufferAttribute(a, i).applyMatrix4(M); this.p.push(v.x, v.y, v.z); this.c.push(c.r * k, c.g * k, c.b * k); }
  }
  box(w, h, d, x, y, z, col, ry = 0, rz = 0, rx = 0) { this.add(BOX, col, x, y + h / 2, z, rx, ry, rz, w, h, d); }
  cyl(r1, r2, h, x, y, z, col, n = 8, ry = 0) { this.add(new THREE.CylinderGeometry(r1, r2, h, n), col, x, y + h / 2, z, 0, ry); }
  ball(r, x, y, z, col, sy = 1, d = 1) { this.add(new THREE.IcosahedronGeometry(1, d), col, x, y, z, rnd() * 3, rnd() * 3, 0, r, r * sy, r); }
  mesh(mat) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    g.computeVertexNormals(); this.p = this.c = null; return new THREE.Mesh(g, mat);
  }
}
const BOX = new THREE.BoxGeometry(1, 1, 1);
export function gearGeo(r, t, n = 10) {
  const s = new THREE.Shape(), k = n * 4;
  for (let i = 0; i <= k; i++) { const a = i / k * Math.PI * 2, q = (i % 4 < 2) ? r : r * .8; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); }
  for (let i = 0; i < 4; i++) { const h = new THREE.Path(), a = i * Math.PI / 2 + .4; h.absarc(Math.cos(a) * r * .43, Math.sin(a) * r * .43, r * .2, 0, 6.29, true); s.holes.push(h); }
  return new THREE.ExtrudeGeometry(s, { depth: t, bevelEnabled: false, curveSegments: 4 });
}
export const C = { brass: '#e8ad3c', copper: '#d9824e', verdi: '#3fb3a0', teal: '#2c9aa0', coral: '#ee6f57', plum: '#8a68ab', navy: '#38608f',
  cream: '#fff3da', trim: '#fffaf0', stone: '#efe2cb', stone2: '#dccbb4', iron: '#3f6f73', glass: '#8fd0e8', wood: '#b9794a',
  walls: ['#fff0cf', '#ffc9b5', '#ffe08f', '#c5ebd3', '#c3e1f5', '#f9d2df'], roofs: ['#36a79f', '#ee7259', '#8d6db0', '#3f7fb0'] };
