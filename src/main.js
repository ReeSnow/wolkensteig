import * as THREE from 'three';
import { K, LEDGES, CLEFTS, WAYS, cleftX, cleftY, wayDist } from './layout.js';
import { buildTerrain, X0, Z0, CELL, height, inCleft, lerp, ss, rnd, noise } from './terrain.js';
import { buildWorld, buildWater, rockGeo, S, G, colliders, decks, chimneys, spinners, inBox, walls, spikes, trees, bushes, rocks, stones, IVY } from './build.js';
import { gearGeo, C, Batch, Leaves } from './kit.js';
import { surface, groundMat, leafMat, grass, wind } from './materials.js';
import { person, wings, wingMat, airship } from './actors.js';
import { createInput } from './input.js';
const $ = s => document.querySelector(s), reduce = matchMedia('(prefers-reduced-motion:reduce)').matches, coarse = matchMedia('(pointer:coarse)').matches;
const canvas = $('#c');
let R; try { R = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); } catch (e) { $('#wait').textContent = 'Dein Browser kann hier keine 3D-Grafik (WebGL) anzeigen. Bitte schalte die Hardwarebeschleunigung ein oder öffne die Seite in einem anderen Browser.'; throw e; }
let ratio = Math.min(devicePixelRatio, coarse ? 1.5 : 2); R.setPixelRatio(ratio); R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap; R.shadowMap.autoUpdate = false; R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.02;
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(55, 1, .5, 1500); scene.fog = new THREE.Fog('#fff', 90, 800);
const sun = new THREE.DirectionalLight('#fff', 3), hemi = new THREE.HemisphereLight('#fff', '#fff', 2); scene.add(sun, sun.target, hemi);
sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -62, right: 62, top: 62, bottom: -62, near: 10, far: 560 }); sun.shadow.normalBias = .35; sun.shadow.bias = -.0004;

// ---- Himmel ----
const skyU = { top: { value: new THREE.Color() }, mid: { value: new THREE.Color() }, low: { value: new THREE.Color() }, sunD: { value: new THREE.Vector3() }, sunC: { value: new THREE.Color() } };
const sky = new THREE.Mesh(new THREE.SphereGeometry(1300, 24, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: skyU,
  vertexShader: 'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: 'varying vec3 d;uniform vec3 top,mid,low,sunD,sunC;void main(){vec3 n=normalize(d);float h=n.y;vec3 c=mix(low,mid,smoothstep(-.02,.16,h));c=mix(c,top,smoothstep(.12,.62,h));float s=max(dot(n,sunD),0.);c=mix(c,sunC,smoothstep(.9975,.9982,s)+pow(s,60.)*.35);gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}' })); sky.renderOrder = -2; scene.add(sky);

// ---- Welt ----
buildWorld();
const ground = new THREE.Mesh(buildTerrain(), groundMat()); ground.receiveShadow = ground.castShadow = true; scene.add(ground);
const town = S.mesh(surface(), 44); scene.add(town);
const glowMat = surface({ emissive: '#ffab4a', emissiveIntensity: 0 }), glow = G.mesh(glowMat, 44); scene.add(glow);
// ---- Laub, Büsche, Gras ----
const lm = leafMat(), dm = new THREE.Object3D(), tint = new THREE.Color();
{ const V = []; const mk = fn => { const l = new Leaves(); fn(l); V.push(l.geo()); }, trunk = (l, r, h) => l.solid(new THREE.CylinderGeometry(r * .7, r * 1.25, h, 8), '#8a6242', 0, h / 2, 0, 1, 1, 0);
  const G1 = ['#7d9f36', '#98b843', '#b6c955', '#6b8f33'], G2 = ['#a3b344', '#c4c456', '#d8cb62'];
  mk(l => { trunk(l, .2, 1.8); for (let i = 0; i < 5; i++) { const y = 1.3 + i * .95, r = 1.75 - i * .33, n = 46 - i * 7; l.solid(new THREE.ConeGeometry(r * .8, 1.5, 9), '#3a5a32', 0, y + .5, 0); for (let k = 0; k < n; k++) { const a = rnd() * 6.283, q = Math.sqrt(rnd()), X = Math.cos(a), Z = Math.sin(a); l.leaf(X * r * q, y + (1 - q) * 1.2 - .1, Z * r * q, X, .7, Z, .4, new THREE.Color(['#5a8048', '#6f9652', '#4d7043'][k % 3]).multiplyScalar(.7 + q * .45), .4); } } });
  for (const g of [G1, G2]) mk(l => { trunk(l, .27, 2.6); l.blob(0, 3.3, 0, 1.45, .85, 150, .42, g); l.blob(1, 2.8, .5, 1, .85, 80, .38, g); l.blob(-.95, 3, -.2, 1.05, .85, 80, .38, g); l.blob(.1, 2.75, -1, .95, .85, 66, .38, g); l.blob(-.2, 4.3, .2, .95, .85, 66, .38, g); });
  mk(l => { trunk(l, .2, 2.2); const g = ['#ee93bd', '#f7bcd5', '#e06fa8', '#fbd9e4']; l.blob(0, 2.9, 0, 1.25, .8, 120, .36, g); l.blob(.95, 2.5, .2, .85, .8, 66, .32, g); l.blob(-.8, 2.6, .5, .85, .8, 66, .32, g); });
  mk(l => { trunk(l, .13, .9); for (let k = 0; k < 200; k++) { const t = rnd(), a = rnd() * 6.283, r = Math.sin(Math.PI * Math.pow(t, .6)) * .62 + .05, X = Math.cos(a), Z = Math.sin(a); l.leaf(X * r, .7 + t * 4.7, Z * r, X, .3, Z, .28, new THREE.Color(['#66883f', '#7b9e4a', '#587a3a'][k % 3]), .3); } l.solid(new THREE.ConeGeometry(.45, 4.4, 8), '#3c5a2c', 0, 2.9, 0); });
  mk(l => l.blob(0, 0, 0, 1, .8, 80, .34, ['#769a35', '#92b442', '#adc552', '#648a31']));
  const hue = (l, g, s) => { trunk(l, .2, 2.3); l.blob(0, 3, 0, 1.4, .82, 130, .38, g); l.blob(1, 2.5, .3, .95, .82, 70, .34, g); l.blob(-.9, 2.7, .4, .95, .82, 70, .34, g); l.blob(.1, 3.8, -.2, .85, .8, 56, .33, g); }; mk(l => hue(l, ['#a274da', '#c099ee', '#8a5bc8', '#d6b6f4']));
  for (const f of [['#ee7fb4', '#f8b4d2', '#fff0f0'], ['#a877e6', '#cba4f4', '#e79ad0']]) mk(l => { l.blob(0, 0, 0, 1, .8, 62, .34, ['#769a35', '#92b442', '#648a31']); for (let i = 0; i < 46; i++) { const u = rnd() * 1.5 - .5, a = rnd() * 6.283, s = Math.sqrt(Math.max(0, 1 - u * u)); l.leaf(Math.cos(a) * s * 1.06, u * .86, Math.sin(a) * s * 1.06, Math.cos(a) * s, u + .3, Math.sin(a) * s, .19, new THREE.Color(f[i % 3]), .5); } });
  for (const f of [['#8d5fd8', '#a97cf0', '#7348c0'], ['#e86fae', '#f79cc8', '#c65fd0']]) mk(l => { l.solid(new THREE.CylinderGeometry(.012, .02, .6, 4), '#7d9f36', 0, .3, 0); for (let i = 0; i < 4; i++) { const a = i * 1.6; l.leaf(Math.cos(a) * .1, .12, Math.sin(a) * .1, Math.cos(a), .8, Math.sin(a), .13, new THREE.Color('#88ab3f'), .4); } for (let i = 0; i < 13; i++) { const t = i / 13, a = i * 2.4, r = .1 * (1 - t * .75); l.leaf(Math.cos(a) * r, .32 + t * .62, Math.sin(a) * r, Math.cos(a), .4, Math.sin(a), .1 * (1.15 - t * .7), new THREE.Color(f[i % 3]), .4, 1.4); } });
  const by = V.map(() => []); for (const t of trees) by[t[4] === 0 ? 0 : t[4] === 1 ? (t[5] > 4 ? 2 : 1) : t[4] === 4 ? 6 : t[4] + 1].push(t); for (const b of bushes) by[b[4]].push([b[0], b[1], b[2], b[3], b[4], b[3] * 20]); for (const p of spikes) by[p[4]].push(p);
  const split = []; by.forEach((L, i) => { const M = new Map(); for (const t of L) { const k = Math.floor(t[0] / 50) * 99 + Math.floor(t[2] / 50); if (!M.has(k)) M.set(k, []); M.get(k).push(t); } for (const l of M.values()) split.push([l, i]); }); split.forEach(([L, i]) => { const m = new THREE.InstancedMesh(V[i], lm, L.length); L.forEach((t, k) => { dm.position.set(t[0], t[1], t[2]); dm.rotation.set(0, t[5], 0); dm.scale.setScalar(t[3] * (i === 5 || i > 6 ? 1 : 1.15)); dm.updateMatrix(); m.setMatrixAt(k, dm.matrix); m.setColorAt(k, tint.setScalar(.85 + rnd() * .3)); }); m.castShadow = i < 5 || i === 6; m.receiveShadow = true; scene.add(m); });
  const iv = new THREE.Mesh(IVY.geo(), lm); iv.receiveShadow = true; scene.add(iv); }
{ // Felspfeiler und lose Steine
  const gm = groundMat(), geos = [11, 57, 203, 911, 1777].map(rockGeo), M = new Map(); [...rocks, ...stones.map(s => [s[0], s[1], s[2], s[3], s[4], 1])].forEach((r, i) => { const k = (i % geos.length) + '|' + Math.floor(r[0] / 60) + '|' + Math.floor(r[2] / 60); if (!M.has(k)) M.set(k, []); M.get(k).push(r); });
  for (const [k, L] of M) { const m = new THREE.InstancedMesh(geos[+k[0]], gm, L.length); L.forEach((r, i) => { dm.position.set(r[0], r[1], r[2]); dm.rotation.set(r[5] ? (r[4] % 1 - .5) * .5 : 0, r[4], 0); dm.scale.set(r[3], r[5] ? r[3] * .55 : r[3], r[3]); dm.updateMatrix(); m.setMatrixAt(i, dm.matrix); }); m.castShadow = m.receiveShadow = true; scene.add(m); } }
const lawn = grass(ground.geometry.heightTex, { x0: X0, z0: Z0, cell: CELL }, coarse ? 22000 : 70000, coarse ? 44 : 64); scene.add(lawn);
const gears = spinners.map(s => { const m = new THREE.Mesh(gearGeo(s.r, .25), new THREE.MeshLambertMaterial({ color: s.v > 0 ? C.brass : C.copper })); m.position.set(s.x, s.y, s.z); m.rotation.y = s.ry; m.castShadow = true; m.v = s.v; scene.add(m); return m; });
const waterU = { t: { value: 0 }, k: { value: new THREE.Color('#fff') } };
scene.add(new THREE.Mesh(buildWater(), new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: waterU, vertexShader: 'attribute vec3 w;varying vec3 v;void main(){v=w;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: 'varying vec3 v;uniform float t;uniform vec3 k;float h(vec2 p){return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5);}float n(vec2 p){vec2 i=floor(p),q=fract(p);q=q*q*(3.-2.*q);return mix(mix(h(i),h(i+vec2(1,0)),q.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),q.x),q.y);}void main(){float f=v.z;float y=v.y;float a=n(vec2(v.x*mix(7.,30.,f),y*mix(.5,.13,f)-t*mix(.5,1.5,f))),b=n(vec2(v.x*mix(16.,70.,f)+9.,y*mix(1.1,.3,f)-t*mix(.8,2.6,f)));float e=1.-min(v.x,1.-v.x)*2.;float s=smoothstep(mix(.66,.3,f),mix(.86,.8,f),a*.62+b*.38+pow(e,5.)*.3);vec3 c=mix(vec3(.05,.17,.17),vec3(.12,.31,.29),a);c=mix(c,vec3(.36,.5,.51),f);c=mix(c,vec3(.8,.88,.88),s*mix(.55,.95,f));c*=k;gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}' })));
const dummy = new THREE.Object3D(), ico = new THREE.IcosahedronGeometry(1, 2);
function puffs(n, mat, set) { const m = new THREE.InstancedMesh(ico, mat, n); m.frustumCulled = false; m.upd = t => { for (let i = 0; i < n; i++) { set(i, t, dummy); dummy.updateMatrix(); m.setMatrixAt(i, dummy.matrix); } m.instanceMatrix.needsUpdate = true; }; m.upd(0); scene.add(m); return m; }
const cloudMat = new THREE.MeshLambertMaterial({ color: '#f4f1ea', emissive: '#dfe6ea', emissiveIntensity: .22 });
const seaD = Array.from({ length: 620 }, () => { const a = rnd() * 6.283, r = 135 + Math.pow(rnd(), .8) * 560; return [Math.cos(a) * r, Math.sin(a) * r - 20, 11 + rnd() * 20 + r * .035, rnd() * 6]; });
const sea = puffs(620, cloudMat, (i, t, o) => { const d = seaD[i]; o.position.set(d[0], -1 + Math.sin(t * .25 + d[3]) * 1.6 - d[2] * .1, d[1]); o.scale.set(d[2], d[2] * .42, d[2]); o.rotation.set(0, d[3], 0); });
const floor = new THREE.Mesh(new THREE.CircleGeometry(1250, 40), new THREE.MeshBasicMaterial({ color: '#fff' })); floor.rotation.x = -Math.PI / 2; floor.position.y = -13; scene.add(floor);
const skyC = Array.from({ length: 16 }, (_, i) => ({ a: i / 16 * 6.283 + rnd(), r: 330 + rnd() * 300, y: 170 + rnd() * 110, s: 9 + rnd() * 9, p: Array.from({ length: 5 }, (_, k) => [(k - 2) * 1.15 + rnd() * .4, rnd() * .5, rnd() - .5, .8 + rnd() * .7 - Math.abs(k - 2) * .22]) }));
const drift = puffs(80, cloudMat, (i, t, o) => { const c = skyC[i / 5 | 0], p = c.p[i % 5], a = c.a + t * .0025, cx = Math.cos(a) * c.r, cz = Math.sin(a) * c.r; o.position.set(cx - Math.sin(a) * p[0] * c.s, c.y + p[1] * c.s, cz + Math.cos(a) * p[0] * c.s + p[2] * 4); o.scale.set(p[3] * c.s, p[3] * c.s * .62, p[3] * c.s); o.rotation.set(0, i, 0); });
const smokeMat = new THREE.MeshLambertMaterial({ color: '#e9e6df', transparent: true, opacity: .32, depthWrite: false, emissive: '#cfd3d4', emissiveIntensity: .15 });
const smoke = puffs(chimneys.length * 5, smokeMat, (i, t, o) => { const c = chimneys[i / 5 | 0], k = ((t * .16 + i * .2 + (i / 5 | 0) * .37) % 1); o.position.set(c[0] + k * k * 3.5, c[1] + k * 7, c[2] + Math.sin(i + k * 4) * .3); o.scale.setScalar((.13 + k * .34) * Math.min(1, (1 - k) * 3)); });
const falls = CLEFTS.flatMap(c => c.steps.slice(0, -1).map(([z, y]) => [cleftX(c, z * K), y * K + 1.6, (z + c.x * c.x * .003) * K + 2, c.W]));
const foam = puffs(falls.length * 16, cloudMat, (i, t, o) => { const [x, y, z, w] = falls[i % falls.length], a = i * 2.4, k = (t * .5 + i * .17) % 1; o.position.set(x + Math.cos(a) * w * (i % 7) / 6, y + Math.sin(k * 3.14) * 1.2 - .6, z + Math.sin(a) * 1.1); o.scale.setScalar(.45 + Math.sin(k * 3.14) * .75); });
const THERM = [[-14, 146], [27, 158], [-86, 128], [88, 134]];
const thermMat = new THREE.MeshBasicMaterial({ color: '#fffbe0', transparent: true, opacity: .7 });
const therm = puffs(THERM.length * 26, thermMat, (i, t, o) => { const c = THERM[i / 26 | 0], k = (t * .13 + i * .0385) % 1, a = k * 9 + i * 2.4; o.position.set(c[0] + Math.cos(a) * 4.5, 8 + k * 155, c[1] + Math.sin(a) * 4.5); o.scale.setScalar(.2 * Math.sin(k * 3.14) + .02); });
// Ferne Berge, gleiches Material wie der Boden
{ const P3 = [], I3 = []; for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283 + rnd() * .15, r = 440 + (i % 3) * 100 + rnd() * 50, H0 = 150 + rnd() * 110 + (i % 3) * 25, w = 125 + rnd() * 70, cx = Math.cos(a) * r, cz = Math.sin(a) * r - 20; if (Math.sin(a) > .15 && i % 3 === 0) continue; const b = P3.length / 3, na = 40, nr = 18;
    for (let q = 0; q <= nr; q++) for (let k = 0; k < na; k++) { const t = q / nr, th = k / na * 6.283, X = Math.cos(th), Z = Math.sin(th), rg = Math.abs(noise(X * 2.2 + i * 7, Z * 2.2 + t * 1.2)), rr = w * t * (.75 + rg * .7), y = H0 * Math.pow(1 - t, 1.25) + (noise(cx + X * t * 6, cz + Z * t * 6) * 16 - rg * 24) * Math.sin(Math.PI * t) - 18; P3.push(cx + X * rr, y, cz + Z * rr); if (q < nr) { const n = b + q * na + k, m = b + q * na + (k + 1) % na; I3.push(n, m, n + na, m, m + na, n + na); } } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P3, 3)); g.setAttribute('pathM', new THREE.Float32BufferAttribute(new Float32Array(P3.length / 3), 1)); g.setIndex(I3); g.computeVertexNormals(); scene.add(new THREE.Mesh(g, groundMat())); }

// ---- Luftschiffe, Gleiter, Leute ----
const ships = [[C.coral, '#e8dfcd', 1.7, 85, 124, .026, 3.75, 172], [C.navy, '#d9c8ab', 1.4, 116, 158, -.034, 5.5, 196], ['#8b7355', '#e8dfcd', 2.3, 250, 215, .018, 4.25, 235], [C.ocher, '#e8dfcd', 1.3, 150, 84, -.026, 3.4, 210]].map(([a, b, s, r, y, v, p, cz]) => { const g = airship(a, b, s); scene.add(g); return { g, r, y, v, p, cz }; });
const moored = airship(C.coral, '#e8dfcd', 1.35); scene.add(moored);
const fliers = [0, 1, 2, 3].map(i => { const g = person({ coat: C.roofs[i], scarf: C.ocher, hat: 'bowler' }); const w = wings(); w.position.y = 1.3; g.add(w); g.anim(0, 0, 2); scene.add(g); return { g, r: 26 + i * 9, y: 100 + i * 13, v: (i % 2 ? -1 : 1) * (.3 - i * .03), p: i * 1.7 }; });
const look = i => ({ coat: ['#b08a86', '#4f5d70', '#b99a5b', '#6f6470', '#5f7a6c', '#96543f'][i % 6], dress: i % 2 === 0, hat: i % 2 ? 'top' : 'sun', hair: ['#6b4230', '#e2a94c', '#3d3350', '#b9583c'][i % 4], scarf: ['#e6dfd0', '#c29a4c', '#96543f'][i % 3], skin: ['#dba582', '#a87450', '#74492f', '#c99570'][i % 4] });
const folk = WAYS.filter(w => !w.extra && w.kind !== 'rope').filter((_, i) => i % 3 === 0).map((w, i) => { const g = person(look(i)); scene.add(g); const seg = []; let L = 0; for (let k = 0; k < w.pts.length - 1; k++) { const a = w.pts[k], b = w.pts[k + 1], l = Math.hypot(b[0] - a[0], b[2] - a[2]); seg.push([L, l, a, b]); L += l; } return { g, seg, L, v: 1 + (i % 3) * .2, t: rnd() * 60 }; });
for (const [i, l] of ['A0', 'A3', 'B0', 'B4', 'A6', 'C', 'P2'].map(k => LEDGES[k]).entries()) { const g = person(look(i + 3)); scene.add(g); folk.push({ g, ring: l, v: .9, t: rnd() * 30, q: l.r * (l.id === 'C' ? .5 : .62) }); }

// ---- Spielfigur ----
const me = person(), wing = wings(); wing.position.set(0, 1.35, -.1); wing.scale.setScalar(.001); me.body.add(wing); scene.add(me);
const P = { x: LEDGES.A0.x - 1, y: 0, z: LEDGES.A0.z + 7, vx: 0, vy: 0, vz: 0, dir: Math.PI, sp: 0, ground: true, glide: false, bank: 0 }; P.y = height(P.x, P.z);
let safe = { ...P }, camYaw = .12, camPitch = .2, camD = 9.5, lookT = -9, playing = false;
function groundAt(x, z, y) {
  let g = height(x, z);
  for (const d of decks) { const inn = d.r ? Math.hypot(x - d.x, z - d.z) < d.r : inBox(d, x, z, 0); if (inn && y > d.y - 1.1) g = Math.max(g, d.y); }
  const near = new Map(); wayDist(x, z, (d, wy, w) => { if (d > w.w / 2 + .12 || y < wy - 1.15) return; const lvl = wy > y - 1.4 ? 0 : 1, o = near.get(w); if (!o || lvl < o[0] || (lvl === o[0] && (lvl ? wy > o[2] : d < o[1]))) near.set(w, [lvl, d, wy]); });
  for (const [w, o] of near) if (!w.extra && o[1] < w.w / 2 - .1) for (const [v, q] of near) if (v.extra && Math.abs(q[2] - o[2]) < 1.6) near.delete(v);
  const lv = [...near.values()].map(o => o[2]), low = lv.filter(v => v < y + .55); for (const v of low.length ? low : lv) g = Math.max(g, v);
  for (const c of colliders) { if (y < c.top - .8) continue; const q = loc(c, x, z); if (Math.abs(q[0]) < c.hw && Math.abs(q[1]) < c.hd) g = Math.max(g, c.top); }
  return g;
}
function loc(c, x, z) { const dx = x - c.x, dz = z - c.z, s = Math.sin(c.ry), k = Math.cos(c.ry); return [dx * k - dz * s, dx * s + dz * k]; }
function pushOut(p, r) { for (const c of colliders) { if (p.y > c.top - .8 || p.y + 1.6 < c.bot || Math.abs(p.x - c.x) > 14 || Math.abs(p.z - c.z) > 14) continue; const [u, v] = loc(c, p.x, p.z), a = c.hw + r - Math.abs(u), b = c.hd + r - Math.abs(v); if (a <= 0 || b <= 0) continue; const s = Math.sin(c.ry), k = Math.cos(c.ry); let du = 0, dv = 0; if (a < b) du = a * Math.sign(u || 1); else dv = b * Math.sign(v || 1); p.x += du * k + dv * s; p.z += -du * s + dv * k; } }
let bob = 0;
// Geländer und Zäune: feste Linien, nur im Sprung zu überwinden
const WG = new Map(); for (const w of walls) for (let a = Math.floor((Math.min(w[0], w[3]) - 1) / 4); a <= Math.floor((Math.max(w[0], w[3]) + 1) / 4); a++) for (let b = Math.floor((Math.min(w[2], w[5]) - 1) / 4); b <= Math.floor((Math.max(w[2], w[5]) + 1) / 4); b++) { const k = a * 4096 + b; if (!WG.has(k)) WG.set(k, []); WG.get(k).push(w); }
function fences(ox, oz) { const l = WG.get(Math.floor(P.x / 4) * 4096 + Math.floor(P.z / 4)), r = .32; if (l) for (const [ax, ay, az, bx, by, bz] of l) { const dx = bx - ax, dz = bz - az, L = Math.hypot(dx, dz); if (L < .05) continue; const nx = -dz / L, nz = dx / L, t = ((P.x - ax) * dx + (P.z - az) * dz) / (L * L), c = Math.min(1, Math.max(0, t)), wy = ay + (by - ay) * c; if (P.y > wy + .85 || P.y < wy - 1.3) continue;
  const s0 = (ox - ax) * nx + (oz - az) * nz, s1 = (P.x - ax) * nx + (P.z - az) * nz; if (t >= 0 && t <= 1) { const side = s0 >= 0 ? 1 : -1; if (s1 * side < r) { const k = r - s1 * side; if (k < 1.2) { P.x += nx * side * k; P.z += nz * side * k; } } } else { const qx = ax + dx * c, qz = az + dz * c, ex = P.x - qx, ez = P.z - qz, d = Math.hypot(ex, ez); if (d < r * .95 && d > 1e-4) { P.x = qx + ex / d * r * .95; P.z = qz + ez / d * r * .95; } } } }
const ang = a => Math.atan2(Math.sin(a), Math.cos(a));
function rescue(msg) { Object.assign(P, { x: safe.x, y: safe.y + 5, z: safe.z, vx: 0, vy: 0, vz: 0, glide: false, ground: false, sp: 0 }); note(msg); }
function move(dt, I) {
  const mag = Math.hypot(I.x, I.y);
  if (I.jump) { if (P.ground) { P.vy = 8.6; P.ground = false; } else { P.glide = !P.glide; if (P.glide) { P.sp = Math.max(P.sp, 9); P.vy = Math.max(P.vy, 1.5); hint('glide'); } } }
  let up = 0; for (const [x, z] of THERM) if (Math.hypot(P.x - x, P.z - z) < 9 && P.y < 165) up = 13;
  if (P.glide) {
    P.bank = lerp(P.bank, I.x, 1 - Math.exp(-dt * 4)); P.dir -= P.bank * dt * 1.55;
    P.sp = lerp(P.sp, I.run ? 21 : 13 + I.y * 4, 1 - Math.exp(-dt * 1.4));
    P.vy = lerp(P.vy, (I.run ? -5 : -2.1 - I.y * 2.4) + up, 1 - Math.exp(-dt * 2));
    P.vx = Math.sin(P.dir) * P.sp; P.vz = Math.cos(P.dir) * P.sp;
  } else {
    P.bank = lerp(P.bank, 0, .2); const want = mag * (I.run ? (pov ? 8.5 : 11) : pov ? 4.6 : 6.2); P.sp = lerp(P.sp, want, 1 - Math.exp(-dt * 10));
    if (mag > .05) { const t = Math.atan2(-Math.sin(camYaw) * I.y + Math.cos(camYaw) * I.x, -Math.cos(camYaw) * I.y - Math.sin(camYaw) * I.x); P.dir += ang(t - P.dir) * (1 - Math.exp(-dt * 11)); }
    P.vx = Math.sin(P.dir) * P.sp; P.vz = Math.cos(P.dir) * P.sp; if (!P.ground) P.vy -= 21 * dt;
  }
  const ox = P.x, oz = P.z, oy = P.y; { const N = Math.max(1, Math.ceil(Math.hypot(P.vx, P.vz) * dt / .1)); for (let i = 0; i < N; i++) { const qx = P.x, qz = P.z; P.x += P.vx * dt / N; P.z += P.vz * dt / N; pushOut(P, .42); fences(qx, qz); fences(qx, qz); } }
  let g = groundAt(P.x, P.z, oy); const step = Math.hypot(P.x - ox, P.z - oz);
  const steep = (gy) => gy - oy > step * 1.25 + (gy > height(P.x, P.z) + .06 ? .56 : .22);   // auf Holz und Stein darf man eine Stufe hochsteigen
  if (steep(g)) { const gx = groundAt(P.x, oz, oy), gz = groundAt(ox, P.z, oy); if (!steep(gx)) { P.z = oz; g = gx; } else if (!steep(gz)) { P.x = ox; g = gz; } else { P.x = ox; P.z = oz; g = groundAt(ox, oz, oy); if (P.glide) { P.glide = false; P.sp = 0; } } }
  if (P.ground) { if (P.y - g > 1) P.ground = false; else { P.y = lerp(P.y, g, 1 - Math.exp(-dt * 22)); P.vy = 0; } }
  if (!P.ground) { P.y += P.vy * dt; if (P.y <= g) { P.y = g; P.ground = true; P.glide = false; P.vy = 0; } }
  if (P.ground && P.y > 28 && !inCleft(P.x, P.z)) safe = { x: P.x, y: P.y, z: P.z };
  if (P.y < 1) rescue('Die Wolken haben dich sanft zurückgetragen.');
  else if (inCleft(P.x, P.z) && P.y < cleftY(inCleft(P.x, P.z), P.z) + 1.2) rescue('Platsch! Das Wasser ist eisig. Zurück ans Ufer.');
}
const camP = new THREE.Vector3(), camT = new THREE.Vector3();
function blocked(x, y, z) { if (y < height(x, z) + .5) return true; for (const c of colliders) if (c.tree) { if (y > c.top - 1.7 && y < c.top + 2.6 && Math.hypot(x - c.x, z - c.z) < 1.7) return true; } else if (c.hw > .5 && y < (c.roof ?? c.top - 1) && y > c.bot) { const q = loc(c, x, z), m = c.eave && y > c.eave ? 2 : .35; if (Math.abs(q[0]) < c.hw + m && Math.abs(q[1]) < c.hd + m + (m > 1 ? .6 : 0)) return true; } return false; }
let camCur = 9, pov = false; const EYE = 1.72;
function setPov(v) { pov = v; size(); if (v) { camYaw = P.dir + Math.PI; camPitch = .02; } else { camPitch = .2; camD = Math.max(camD, 7); if (document.pointerLockElement) document.exitPointerLock(); } $('#pov').textContent = v ? 'Von aussen' : 'Ich-Perspektive'; $('#pov').setAttribute('aria-pressed', v); }
function camera(dt, I, t) {
  if (I.lx || I.ly) { camYaw -= I.lx; camPitch = Math.min(pov ? 1.35 : 1.25, Math.max(pov ? -1.35 : -.35, camPitch + I.ly)); lookT = t; }
  if (I.view) setPov(!pov); else if (!pov && I.zoom < 0 && camD <= 4.5) setPov(true); else if (pov && I.zoom > 0) { setPov(false); camD = 5.5; I.zoom = 0; }
  camD = Math.min(24, Math.max(4.5, camD + I.zoom * 1.1));
  if (pov) { if (P.glide) camYaw += ang(P.dir + Math.PI - camYaw) * (1 - Math.exp(-dt * (t - lookT > .8 ? 3 : 0))); bob += dt * P.sp * 1.5; const b = P.ground ? Math.sin(bob) * .035 * Math.min(1, P.sp / 4) : 0, k = Math.cos(camPitch); cam.position.set(P.x, P.y + (P.glide ? 1.2 : EYE) + b, P.z); cam.lookAt(P.x - Math.sin(camYaw) * k, cam.position.y - Math.sin(camPitch), P.z - Math.cos(camYaw) * k); me.visible = false; return; }
  if (t - lookT > 1.4 && P.sp > 1 && !I.dragging) { const k = P.glide ? 2 : .75 * Math.abs(Math.sin(ang(P.dir + Math.PI - camYaw))); camYaw += ang(P.dir + Math.PI - camYaw) * (1 - Math.exp(-dt * k)); camPitch = lerp(camPitch, P.glide ? .3 : .22, 1 - Math.exp(-dt * .8)); }
  const D = camD + (P.glide ? 4 : 0), ty = P.y + 2, dx = Math.sin(camYaw) * Math.cos(camPitch), dy = Math.sin(camPitch), dz = Math.cos(camYaw) * Math.cos(camPitch);
  let d = D; for (let k = 1.2; k <= D; k += .4) if (blocked(P.x + dx * k, ty + dy * k, P.z + dz * k)) { d = Math.max(1.6, k - .5); break; }
  camCur = lerp(camCur, d, 1 - Math.exp(-dt * (d < camCur ? 18 : 3)));
  camP.set(P.x + dx * camCur, ty + dy * camCur, P.z + dz * camCur); camT.set(P.x, ty, P.z); cam.position.copy(camP); cam.lookAt(camT); me.visible = camCur > 1.9;
}

// ---- Stimmungen ----
const MOOD = { tag: { top: '#5d9be6', mid: '#c3d8f0', low: '#ffe9c6', fog: '#d9d6e2', sun: '#ffdda6', si: 4.5, sky: '#cfd0f2', gr: '#c09a68', hi: 1.95, d: [.62, .68, .55], glow: .1, cl: .3, w: '#ffffff' },
  gold: { top: '#7d8edb', mid: '#efb4c6', low: '#ffd08a', fog: '#e6c6c8', sun: '#ffd09c', si: 4.4, sky: '#d2c4f0', gr: '#b7a078', hi: 2.05, d: [.8, .46, .56], glow: .55, cl: .24, w: '#ffe9d6' },
  abend: { top: '#3b3f86', mid: '#a878b4', low: '#ff9f78', fog: '#8f77a6', sun: '#ffa882', si: 1.9, sky: '#a9a4e6', gr: '#8a6a7c', hi: 2.5, d: [-.8, .3, .3], glow: 1.6, cl: .1, w: '#9a8fc0' } };
let from = null, to = null, mt = 1; const parse = m => Object.fromEntries(Object.entries(m).map(([k, v]) => [k, typeof v === 'string' ? new THREE.Color(v) : Array.isArray(v) ? new THREE.Vector3(...v).normalize() : v])); const sunDir = new THREE.Vector3(); let now = null;
function applyMood(k) { now = {}; for (const q in to) now[q] = typeof to[q] === 'number' ? lerp(from[q], to[q], k) : from[q].clone().lerp(to[q], k); skyU.top.value.copy(now.top); skyU.mid.value.copy(now.mid); skyU.low.value.copy(now.low); skyU.sunC.value.copy(now.sun).lerp(new THREE.Color('#fff'), .5); sunDir.copy(now.d).normalize(); skyU.sunD.value.copy(sunDir); scene.fog.color.copy(now.fog); floor.material.color.copy(now.low).lerp(now.fog, .5); sun.color.copy(now.sun); sun.intensity = now.si; hemi.color.copy(now.sky); hemi.groundColor.copy(now.gr); hemi.intensity = now.hi; glowMat.emissiveIntensity = now.glow; cloudMat.emissiveIntensity = now.cl; waterU.k.value.copy(now.w); wingMat.color.copy(now.w).multiplyScalar(.95); }
function mood(n, instant) { to = parse(MOOD[n]); from = now || to; mt = instant ? 1 : 0; if (instant) applyMood(1); for (const b of document.querySelectorAll('[data-mood]')) b.setAttribute('aria-pressed', b.dataset.mood === n); }
for (const b of document.querySelectorAll('[data-mood]')) b.onclick = () => { mood(b.dataset.mood); b.blur(); };
mood('gold', true);

// ---- Oberfläche ----
let nT = 0; function note(t) { $('#note').textContent = t; $('#note').classList.add('on'); clearTimeout(nT); nT = setTimeout(() => $('#note').classList.remove('on'), 4200); }
let hinted = false; function hint(k) { if (k === 'glide' && !hinted) { hinted = true; note(input.last === 'touch' ? 'Links und rechts lenken, nach vorn sinkst du schneller. In den Lichtwirbeln trägt dich die Luft nach oben.' : 'A und D lenken, W beschleunigt nach unten, S bremst. In den Lichtwirbeln trägt dich die Luft nach oben.'); } }
const input = createInput(canvas, { pov: () => pov && playing, touch() { document.body.classList.add('touch'); input.last = 'touch'; }, stick(s) { const e = $('#stick'); e.hidden = !s; if (s) { e.style.left = s.x + 'px'; e.style.top = s.y + 'px'; e.firstElementChild.style.transform = `translate(${s.dx * 40}px,${s.dy * 40}px)`; } } });
if (coarse) { document.body.classList.add('touch'); input.last = 'touch'; }
$('#jump').addEventListener('pointerdown', e => { e.preventDefault(); input.pressJump(); });
$('#jump').addEventListener('click', e => { if (e.detail === 0) input.pressJump(); });
function start() { if (playing) return; playing = true; document.body.classList.add('play'); size(); $('#go').blur(); canvas.focus();  }
$('#go').onclick = start; $('#pov').onclick = e => { setPov(!pov); e.currentTarget.blur(); }; $('#go').disabled = false; $('#go').textContent = 'Losgehen'; $('#wait').hidden = true;

function size() { const w = innerWidth, h = innerHeight; R.setSize(w, h, false); cam.aspect = w / h; cam.near = pov ? .22 : playing ? .5 : 6; cam.fov = (w < h ? 68 : 55) + (pov ? 14 : 0); cam.updateProjectionMatrix(); } addEventListener('resize', size); size();
const sR = new THREE.Vector3(), sU = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0); let T = 0, last = performance.now(), slow = 0, frames = 0;
function update(dt) {
  T += dt; const t = reduce ? T * .4 : T;
  if (mt < 1) { mt = Math.min(1, mt + dt / 1.6); applyMood(ss(0, 1, mt)); }
  const I = input.read(dt);
  if (playing) { move(dt, I); camera(dt, I, T); }
  else { if (I.jump) start(); const a = .32 + (reduce ? 0 : Math.sin(T * .09) * .3), por = innerWidth < innerHeight; const q = por ? 275 : 192; cam.position.set(Math.sin(a) * q, por ? 126 : 104, 42 + Math.cos(a) * q); cam.lookAt(por ? 2 : -28, por ? 90 : 98, 35); }
  me.position.set(P.x, P.y, P.z); me.rotation.set(0, P.dir, 0); me.body.rotation.x = lerp(me.body.rotation.x, P.glide ? .95 : 0, 1 - Math.exp(-dt * 7)); me.anim(dt, P.ground ? P.sp : 0, P.glide ? 2 : P.ground ? 0 : 1); if (P.glide) me.body.rotation.z = P.bank * .55;
  const ws = lerp(wing.scale.x, P.glide ? 1 : .001, 1 - Math.exp(-dt * 9)); wing.scale.setScalar(ws); wing.visible = ws > .02; wing.rotation.x = -.35;
  for (const s of ships) { const a = s.p + t * s.v; s.g.position.set(Math.cos(a) * s.r, s.y + Math.sin(t * .5 + s.p) * 1.5, Math.sin(a) * s.r * .75 + s.cz); s.g.rotation.set(0, -a + (s.v > 0 ? 0 : Math.PI), Math.sin(t * .4 + s.p) * .03); s.g.props.forEach(p => p.rotation.z = t * 9); }
  moored.position.set(LEDGES.P2.x + 1.5, LEDGES.P2.y + 15.5 + Math.sin(t * .7) * .35, LEDGES.P2.z + 33); moored.rotation.set(0, Math.PI / 2, Math.sin(t * .5) * .02); moored.props.forEach(p => p.rotation.z = t * .8);
  for (const f of fliers) { const a = f.p + t * f.v; f.g.position.set(Math.cos(a) * f.r, f.y + Math.sin(t * .6 + f.p) * 3, 158 + Math.sin(a) * f.r); f.g.rotation.set(0, -a + (f.v > 0 ? 0 : Math.PI), (f.v > 0 ? -.35 : .35)); f.g.body.rotation.x = 1; }
  for (const f of folk) { f.t += dt; let x, y, z, dir; if (f.ring) { const a = Math.sin(f.t * f.v / f.q * .5) * 1.3 + Math.PI / 2, s = Math.cos(f.t * f.v / f.q * .5) > 0 ? 1 : -1; x = f.ring.x + Math.cos(a) * f.q; z = f.ring.z + Math.sin(a) * f.q; y = f.ring.y; dir = Math.atan2(-Math.sin(a) * s, Math.cos(a) * s); } else { const c = (f.t * f.v) % (2 * f.L), k = c < f.L ? c : 2 * f.L - c, q = f.seg.find(q => k <= q[0] + q[1]) || f.seg[f.seg.length - 1], e = Math.min(1, (k - q[0]) / (q[1] || 1)); x = lerp(q[2][0], q[3][0], e); y = lerp(q[2][1], q[3][1], e); z = lerp(q[2][2], q[3][2], e); const s = c < f.L ? 1 : -1; dir = Math.atan2((q[3][0] - q[2][0]) * s, (q[3][2] - q[2][2]) * s); }
    f.g.position.set(x, y, z); f.g.rotation.y += ang(dir - f.g.rotation.y) * (1 - Math.exp(-dt * 6)); f.g.anim(dt, f.v * 1.6); }
  gears.forEach(g => g.rotation.z = t * g.v); waterU.t.value = t; wind.value = t; lawn.u.ctr.value.set(P.x, P.z); lawn.u.me.value.set(P.x, P.y, P.z); sea.upd(t); drift.upd(t); smoke.upd(t); foam.upd(t); therm.upd(t); sky.position.copy(cam.position);
  const c = playing ? me.position : dummy.position.set(0, 92, 56), big = playing ? 62 : 165; if (sun.shadow.camera.right !== big) { Object.assign(sun.shadow.camera, { left: -big, right: big, top: big, bottom: -big }); sun.shadow.camera.updateProjectionMatrix(); }
  const tx = big * 2 / sun.shadow.mapSize.x; sR.crossVectors(UP, sunDir).normalize(); sU.crossVectors(sunDir, sR); const u = Math.round(sR.dot(c) / tx) * tx, v = Math.round(sU.dot(c) / tx) * tx, w = Math.round(sunDir.dot(c) / 4) * 4; sun.target.position.set(0, 0, 0).addScaledVector(sR, u).addScaledVector(sU, v).addScaledVector(sunDir, w); sun.position.copy(sun.target.position).addScaledVector(sunDir, 260);
}
function frame(n) { const raw = (n - last) / 1000, dt = Math.min(.05, raw); last = n; frames++; R.shadowMap.needsUpdate = (frames & 1) === 0 || frames < 4; update(dt); R.render(scene, cam);
  if (frames > 30 && raw < 1) { slow = lerp(slow, raw, .04); if (slow > .034 && ratio > .75 && frames % 60 === 0) { ratio = Math.max(.75, ratio * .8); R.setPixelRatio(ratio); size(); lawn.geometry.instanceCount = Math.max(9000, Math.floor(lawn.geometry.instanceCount * .7)); if (ratio < 1.2 && sun.shadow.mapSize.x > 1024) { sun.shadow.mapSize.set(1024, 1024); sun.shadow.map?.dispose(); sun.shadow.map = null; } } }
  if (!window.__stop) requestAnimationFrame(frame); }
requestAnimationFrame(frame);
window.wolkensteig = { walls, decks, groundAt, setPov, HS: () => colliders.filter(c => !c.tree), WAYS, LEDGES, colliders, P, mood, update, render() { R.shadowMap.needsUpdate = true; R.render(scene, cam); }, view(y, p, d) { camYaw = y; camPitch = p; camD = d; camCur = d; lookT = T; }, step(dt) { move(dt, input.read(dt)); }, cam, info: () => R.info.render };
