// Bewegliches: Figuren, Gleiter, Luftschiffe
import * as THREE from 'three';
import { Batch, C } from './kit.js';
import { surface } from './materials.js';
import { FORMEN, METALLE, STANDARD, tuchfarbe } from './gleiter.js';
const shared = surface({}, true);
const mk = fn => { const b = new Batch(); fn(b); const m = b.mesh(shared); m.castShadow = true; return m; };
export function person({ coat = '#4a6a6c', skin = '#dba582', hair = '#7a4a30', hat = 'bowler', scarf = C.coral, legs = '#5a4a3c', dress = false } = {}) {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  body.add(mk(b => {
    b.cyl(.27, dress ? .62 : .43, dress ? 1.05 : .72, 0, dress ? .12 : .48, 0, coat, 16);
    b.ball(.3, 0, 1.2, 0, coat, .8, 2); b.cyl(.3, .32, .1, 0, .72, 0, C.wood, 16);
    b.add(new THREE.TorusGeometry(.21, .1, 5, 9), scarf, 0, 1.38, 0, Math.PI / 2); b.box(.16, .5, .08, .12, .98, .3, scarf, 0, .1);
    b.ball(.36, 0, 1.75, 0, skin, .96, 2); b.ball(.375, 0, 1.82, -.07, hair, .9, 2);
    b.ball(.05, -.13, 1.75, .335, '#3a2f4a', 1.3); b.ball(.05, .13, 1.75, .335, '#3a2f4a', 1.3); b.ball(.055, -.22, 1.66, .28, '#c9785f', .7); b.ball(.055, .22, 1.66, .28, '#c9785f', .7);
    if (hat === 'bowler' || hat === 'top') { const t = hat === 'top' ? .55 : .3, c = hat === 'top' ? '#38353a' : '#5f4130'; b.cyl(.56, .56, .06, 0, 1.98, 0, c, 20); b.cyl(hat === 'top' ? .34 : .26, .35, t, 0, 2.02, 0, c, 18); b.cyl(.36, .37, .1, 0, 2.04, 0, C.wood, 18);
      if (hat === 'bowler') for (const s of [-1, 1]) { b.add(new THREE.CylinderGeometry(.12, .12, .1, 8), C.brass, s * .15, 2.14, .34, Math.PI / 2); b.add(new THREE.CylinderGeometry(.085, .085, .12, 8), C.glass, s * .15, 2.14, .35, Math.PI / 2); } }
    if (hat === 'sun') { b.cyl(.72, .75, .06, 0, 1.97, 0, '#ddcfae', 12); b.ball(.35, 0, 2.05, 0, '#ddcfae', .7); b.ball(.12, .3, 2.12, .2, C.coral); b.ball(.32, 0, 1.78, -.3, hair); }
  }));
  const limb = (x, y, fn) => { const p = new THREE.Group(); p.position.set(x, y, 0); p.add(mk(fn)); body.add(p); return p; };
  const L = dress ? [] : [-1, 1].map(s => limb(s * .17, .55, b => { b.cyl(.13, .11, .45, 0, -.42, 0, legs, 10); b.box(.21, .18, .34, 0, -.56, .05, '#5f4130'); }));
  const A = [-1, 1].map(s => limb(s * .34, 1.24, b => { b.cyl(.11, .1, .5, 0, -.48, 0, coat, 10); b.ball(.1, 0, -.53, 0, skin); }));
  let ph = 0;
  g.anim = (dt, sp, air) => { ph += dt * (4 + sp * 1.15); const k = Math.min(1, sp / 5), s = Math.sin(ph) * .85 * k; L.forEach((l, i) => l.rotation.x = air ? .5 : (i ? s : -s)); A.forEach((a, i) => { a.rotation.x = air === 2 ? 0 : (i ? -s : s) * .8; a.rotation.z = (i ? 1 : -1) * (air === 2 ? 2.2 : air ? 1 : .16); }); body.position.y = Math.abs(Math.sin(ph)) * .09 * k + Math.sin(ph * .5) * .012; body.rotation.z = Math.sin(ph) * .035 * k; };
  g.body = body; return g;
}
export const wingMat = new THREE.MeshBasicMaterial({ vertexColors: true });
// Luftgleiter zum Umschnallen: zwei Schwingen mit Messingrippen, die am Rücken sitzen. Masse im Körper der Figur: y entlang des Rückens, z nach hinten negativ
export function wings(o = STANDARD) {
  const { J, E, K, ein: EIN } = FORMEN[o.form], [, ME, KU] = METALLE[o.m];
  const V = (x, y, z) => new THREE.Vector3(x, y, z), rohr = (b, P, r, c, n = 14) => { const K = new THREE.CatmullRomCurve3(P.map(p => V(...p))); b.add(new THREE.TubeGeometry(K, n, r, 6), c, 0, 0, 0); }, ST = '#6b4530', g = new THREE.Group(), seiten = [];
  for (const s of [-1, 1]) { const m = mk(b => { const q = p => [s * p[0], p[1], p[2]];
      const tuch = (o, a, c, f, f2, ein) => { const n = 8, k = 5, O = V(...q(o)), A = V(...q(a)), B = V(...q(c)), P = (i, j) => { const t = i / n, r = j / k, e = A.clone().lerp(B, t), bo = Math.sin(t * Math.PI); e.lerp(O, ein * bo); const p = O.clone().lerp(e, r); p.z -= .085 * bo * Math.sin(r * Math.PI * .75) * e.distanceTo(O); return p; }; for (const [j0, j1, fa] of [[0, k - 1, f], [k - 1, k, f2]]) { const v = []; for (let j = j0; j < j1; j++) for (let i = 0; i < n; i++) { const a = P(i, j), c = P(i + 1, j), d = P(i, j + 1), e = P(i + 1, j + 1); for (const T of [[a, d, c], [c, d, e]]) for (const p of [...T, T[0], T[2], T[1]]) v.push(p.x, p.y, p.z); } const h = new THREE.BufferGeometry(); h.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); h.computeVertexNormals(); const N = h.attributes.normal; for (let i = 0; i < N.count; i++) if (N.getZ(i) > 0) N.setXYZ(i, -N.getX(i), -N.getY(i), -N.getZ(i));   // Tuch leuchtet auch von unten, als schiene die Sonne hindurch
        b.add(h, fa, 0, 0, 0); } };
      for (let i = 0; i < K.length - 1; i++) tuch(E, K[i], K[i + 1], ...tuchfarbe(o, i, K.length), EIN); { const c = tuchfarbe(o, K.length - 1, K.length)[0]; tuch(E, K[K.length - 1], J, c, c, 0); }
      rohr(b, [q(J), q([(J[0] + E[0]) / 2 - .06, (J[1] + E[1]) / 2 + .045, -.3]), q(E)], .036, ME); rohr(b, [q(E), q([(E[0] + K[0][0]) / 2 + .06, (E[1] + K[0][1]) / 2 + .11, -.46]), q(K[0])], .03, ME); for (const e of K.slice(1)) rohr(b, [q(E), q([(E[0] + e[0]) / 2, (E[1] + e[1]) / 2, (E[2] + e[2]) / 2 - .07]), q(e)], .017, KU, 10); rohr(b, [q(J), q([.18, .4, -.27]), q(K[K.length - 1])], .02, KU, 8);
      for (const e of K) b.ball(.032, ...q(e), ME, 1, 1); b.ball(.065, ...q(E), ME, 1, 2); b.add(new THREE.TorusGeometry(.085, .02, 6, 16), KU, ...q(E)); for (let i = 0; i < 8; i++) b.add(new THREE.BoxGeometry(.03, .035, .03), KU, s * E[0] + Math.sin(i * .785) * .11, E[1] + Math.cos(i * .785) * .11, E[2], 0, 0, -i * .785);
      rohr(b, [q([.42, J[1] + (E[1] - J[1]) * .34 + .04, -.29]), q([.5, 1.1, -.12]), q([.52, 1.03, .03])], .016, ME, 8); rohr(b, [q([.52, 1.12, .02]), q([.52, .92, .05])], .024, ST, 3); }); seiten.push(m); g.add(m); }
  // Rückenteil mit Zahnrad und Lederriemen über Schultern, Brust und Hüfte
  g.add(mk(b => { b.box(.25, .36, .1, 0, .62, -.24, ST); b.box(.19, .28, .05, 0, .66, -.3, ME); b.add(new THREE.TorusGeometry(.07, .02, 6, 18), KU, 0, .82, -.335); for (let i = 0; i < 8; i++) b.add(new THREE.BoxGeometry(.03, .035, .03), KU, Math.sin(i * .785) * .092, .82 + Math.cos(i * .785) * .092, -.335, 0, 0, -i * .785); b.ball(.035, 0, .82, -.335, '#8fd0c8', 1, 1); for (const s of [-1, 1]) { b.cyl(.045, .045, .26, s * .16, .66, -.25, KU, 10); b.ball(.045, s * .16, .92, -.25, ME, 1, 1); rohr(b, [[s * .085, .9, -.2], [s * .1, 1.015, -.08], [s * .115, .99, .07], [s * .085, .86, .175], [s * .03, .8, .19]], .02, ST); rohr(b, [[s * .03, .8, .19], [s * .12, .72, .17], [s * .2, .69, .03], [s * .13, .7, -.2]], .017, ST); } b.add(new THREE.TorusGeometry(.04, .016, 6, 16), ME, 0, .8, .195); b.ball(.024, 0, .8, .2, o.a, 1, 1); }));
  g.falte = k => { g.visible = k > .02; for (const m of seiten) { m.scale.set(.08 + .92 * k, .55 + .45 * k, 1); m.position.y = (1 - k) * .4; } }; g.falte(1); return g;
}
