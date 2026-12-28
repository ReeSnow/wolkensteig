// Bewegliches: Figuren, Gleiter, Luftschiffe
import * as THREE from 'three';
import { Batch, C } from './kit.js';
export const flat = o => new THREE.MeshLambertMaterial({ vertexColors: true, ...o });
const mk = fn => { const b = new Batch(); fn(b); const m = b.mesh(flat()); m.castShadow = true; return m; };
export function person({ coat = C.teal, skin = '#ffd3b0', hair = '#a8583a', hat = 'bowler', scarf = C.coral, legs = '#5d4a78', dress = false } = {}) {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  body.add(mk(b => {
    b.cyl(.27, dress ? .62 : .43, dress ? 1.05 : .72, 0, dress ? .12 : .48, 0, coat, 9);
    b.ball(.3, 0, 1.2, 0, coat, .8); b.cyl(.3, .32, .1, 0, .72, 0, C.brass, 9);
    b.add(new THREE.TorusGeometry(.21, .1, 5, 9), scarf, 0, 1.38, 0, Math.PI / 2); b.box(.16, .5, .08, .12, .98, .3, scarf, 0, .1);
    b.ball(.36, 0, 1.75, 0, skin, .96, 2); b.ball(.375, 0, 1.82, -.07, hair, .9, 1);
    b.ball(.05, -.13, 1.75, .335, '#3a2f4a', 1.3); b.ball(.05, .13, 1.75, .335, '#3a2f4a', 1.3); b.ball(.055, -.22, 1.66, .28, '#ff9f8f', .7); b.ball(.055, .22, 1.66, .28, '#ff9f8f', .7);
    if (hat === 'bowler' || hat === 'top') { const t = hat === 'top' ? .55 : .3, c = hat === 'top' ? '#4b3f6b' : '#7a4f3a'; b.cyl(.56, .56, .06, 0, 1.98, 0, c, 12); b.cyl(hat === 'top' ? .34 : .26, .35, t, 0, 2.02, 0, c, 10); b.cyl(.36, .37, .1, 0, 2.04, 0, C.brass, 10);
      if (hat === 'bowler') for (const s of [-1, 1]) { b.add(new THREE.CylinderGeometry(.12, .12, .1, 8), C.brass, s * .15, 2.14, .34, Math.PI / 2); b.add(new THREE.CylinderGeometry(.085, .085, .12, 8), C.glass, s * .15, 2.14, .35, Math.PI / 2); } }
    if (hat === 'sun') { b.cyl(.72, .75, .06, 0, 1.97, 0, '#fff0cf', 12); b.ball(.35, 0, 2.05, 0, '#fff0cf', .7); b.ball(.12, .3, 2.12, .2, C.coral); b.ball(.32, 0, 1.78, -.3, hair); }
  }));
  const limb = (x, y, fn) => { const p = new THREE.Group(); p.position.set(x, y, 0); p.add(mk(fn)); body.add(p); return p; };
  const L = dress ? [] : [-1, 1].map(s => limb(s * .17, .55, b => { b.cyl(.13, .11, .45, 0, -.42, 0, legs, 6); b.box(.21, .18, .34, 0, -.56, .05, '#7a4f3a'); }));
  const A = [-1, 1].map(s => limb(s * .34, 1.24, b => { b.cyl(.11, .1, .5, 0, -.48, 0, coat, 6); b.ball(.1, 0, -.53, 0, skin); }));
  let ph = 0;
  g.anim = (dt, sp, air) => { ph += dt * (4 + sp * 1.15); const k = Math.min(1, sp / 5), s = Math.sin(ph) * .85 * k; L.forEach((l, i) => l.rotation.x = air ? .5 : (i ? s : -s)); A.forEach((a, i) => { a.rotation.x = air === 2 ? 0 : (i ? -s : s) * .8; a.rotation.z = (i ? 1 : -1) * (air === 2 ? 2.2 : air ? 1 : .16); }); body.position.y = Math.abs(Math.sin(ph)) * .09 * k + Math.sin(ph * .5) * .012; body.rotation.z = Math.sin(ph) * .035 * k; };
  g.body = body; return g;
}
export const wingMat = new THREE.MeshBasicMaterial({ vertexColors: true });
export function wings() {
  const m = mk(b => { for (const s of [-1, 1]) { for (let i = 0; i < 5; i++) { const sh = new THREE.BufferGeometry(); const a = i * .3, c = (i + 1) * .3, r = 3.4 - i * .28, r2 = 3.4 - (i + 1) * .28; const v = [0, 0, .4, s * Math.cos(a) * r, .35, .5 - Math.sin(a) * r, s * Math.cos(c) * r2, .3, .5 - Math.sin(c) * r2]; sh.setAttribute('position', new THREE.Float32BufferAttribute([...v, ...v.slice(3, 6), ...v.slice(0, 3), ...v.slice(6)], 3)); b.add(sh, i % 2 ? '#fff6e2' : C.coral, 0, 0, 0); const len = r; b.add(new THREE.CylinderGeometry(.035, .05, len, 4), C.brass, s * Math.cos(a) * r / 2, .19, .45 - Math.sin(a) * r / 2, Math.PI / 2, 0, -s * (Math.PI / 2 - a) , 1); } } b.box(.35, .5, .3, 0, -.45, .1, C.brass); });
  m.material = wingMat; return m;
}
export function airship(c1, c2, s = 1) {
  const g = new THREE.Group();
  g.add(mk(b => {
    const n = 12, pts = []; for (let i = 0; i <= 12; i++) { const t = i / 12; pts.push(new THREE.Vector2(Math.max(.02, Math.pow(Math.sin(Math.PI * Math.pow(t, .85)), .72)) * 3.6, (t - .5) * 17)); }
    for (let i = 0; i < n; i++) b.add(new THREE.LatheGeometry(pts, 2, i / n * 6.2832, 6.2832 / n), i % 2 ? c1 : c2, 0, 0, 0, -Math.PI / 2, 0, 0);
    for (const z of [-5, 0, 4.6]) b.add(new THREE.TorusGeometry(z === 0 ? 3.68 : 3.2, .14, 5, 20), C.brass, 0, 0, z);
    b.add(new THREE.ConeGeometry(.7, 1.6, 8), C.brass, 0, 0, 9, Math.PI / 2);
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; b.push(0, 0, 0); b.add(new THREE.BoxGeometry(.18, 3.4, 3), i % 2 ? C.verdi : c1, Math.sin(a) * 2.6, Math.cos(a) * 2.6, -7.3, 0, 0, -a); b.pop(); }
    b.box(2, 1.5, 6.4, 0, -5.6, .3, C.wood); b.box(2.3, .22, 6.8, 0, -4.15, .3, C.brass); b.box(1.6, 1, 3, 0, -4, .8, C.cream); b.box(2, .25, 3.5, 0, -3.05, .8, C.verdi);
    for (let i = 0; i < 4; i++) for (const q of [-1, 1]) { b.add(new THREE.CylinderGeometry(.34, .34, .1, 10), C.brass, q * 1.02, -4.85, -2 + i * 1.5, 0, 0, Math.PI / 2); b.add(new THREE.CylinderGeometry(.25, .25, .14, 10), C.glass, q * 1.03, -4.85, -2 + i * 1.5, 0, 0, Math.PI / 2); }
    for (const x of [-1, 1]) for (const z of [-2.6, 3]) b.box(.07, 2.4, .07, x, -4.1, z, C.wood);
    b.add(new THREE.ConeGeometry(1, 2, 4), C.wood, 0, -4.95, 4.4, Math.PI / 2, 0, Math.PI / 4, 1, 1, .9);
    for (const x of [-1, 1]) { b.box(1.6, .14, .3, x * 1.7, -4.7, -1.8, C.brass); b.add(new THREE.CylinderGeometry(.4, .3, 1.3, 8), C.copper, x * 2.5, -4.6, -1.8, Math.PI / 2); }
  }));
  g.props = [-1, 1].map(x => { const p = mk(b => { for (let i = 0; i < 3; i++) b.add(new THREE.BoxGeometry(.3, 1.5, .08), '#fff0cf', Math.sin(i * 2.094) * .75, Math.cos(i * 2.094) * .75, 0, 0, .4, -i * 2.094); b.ball(.2, 0, 0, 0, C.brass); }); p.position.set(x * 2.5, -4.6, -2.6); g.add(p); return p; });
  g.scale.setScalar(s); return g;
}
