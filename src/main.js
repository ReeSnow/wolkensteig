import * as THREE from 'three';
import { buildTerrain, height, zAt, gorgeX, gorgeBottom, lerp, ss, rnd, noise } from './terrain.js';
import { buildWorld, buildWater, S, G, colliders, decks, chimneys, spinners, places, glassParts } from './build.js';
import { gearGeo, C } from './kit.js';
import { person, wings, wingMat, airship, flat } from './actors.js';
import { createInput } from './input.js';
const $ = s => document.querySelector(s), reduce = matchMedia('(prefers-reduced-motion:reduce)').matches, coarse = matchMedia('(pointer:coarse)').matches;
const canvas = $('#c');
let R; try { R = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); } catch (e) { $('#wait').textContent = 'Dein Browser kann hier keine 3D-Grafik (WebGL) anzeigen. Bitte schalte die Hardwarebeschleunigung ein oder öffne die Seite in einem anderen Browser.'; throw e; }
let ratio = Math.min(devicePixelRatio, coarse ? 1.5 : 2); R.setPixelRatio(ratio); R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(55, 1, .3, 1600); scene.fog = new THREE.Fog('#fff', 120, 700);
const sun = new THREE.DirectionalLight('#fff', 3), hemi = new THREE.HemisphereLight('#fff', '#fff', 2); scene.add(sun, sun.target, hemi);
sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -62, right: 62, top: 62, bottom: -62, near: 10, far: 420 }); sun.shadow.normalBias = .35; sun.shadow.bias = -.0004;

// ---- Himmel ----
const skyU = { top: { value: new THREE.Color() }, mid: { value: new THREE.Color() }, low: { value: new THREE.Color() }, sunD: { value: new THREE.Vector3() }, sunC: { value: new THREE.Color() } };
const sky = new THREE.Mesh(new THREE.SphereGeometry(1300, 24, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: skyU,
  vertexShader: 'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: 'varying vec3 d;uniform vec3 top,mid,low,sunD,sunC;void main(){vec3 n=normalize(d);float h=n.y;vec3 c=mix(low,mid,smoothstep(-.02,.16,h));c=mix(c,top,smoothstep(.12,.62,h));float s=max(dot(n,sunD),0.);c=mix(c,sunC,smoothstep(.9975,.9982,s)+pow(s,60.)*.35);gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}' })); sky.renderOrder = -2; scene.add(sky);

// ---- Welt ----
buildWorld();
const ground = new THREE.Mesh(buildTerrain(), flat()); ground.receiveShadow = ground.castShadow = true; scene.add(ground);
const town = S.mesh(flat()); town.castShadow = town.receiveShadow = true; scene.add(town);
const glowMat = flat({ emissive: '#ffb84d', emissiveIntensity: 0 }), glow = G.mesh(glowMat); scene.add(glow);
{ // Palmenhaus-Glas
  const m = new THREE.MeshLambertMaterial({ color: '#bff0f2', transparent: true, opacity: .32, side: THREE.DoubleSide, depthWrite: false, flatShading: true });
  for (const p of glassParts) { const g = new THREE.Group(); g.matrixAutoUpdate = false; g.matrix.copy(p.m); const v = new THREE.Mesh(new THREE.CylinderGeometry(4, 4, 16, 12, 1, false, 0, Math.PI), m); v.rotation.set(0, 0, Math.PI / 2); v.position.y = 3.8; const b = new THREE.Mesh(new THREE.BoxGeometry(16, 3.2, 8), m); b.position.y = 2.2; g.add(v, b); scene.add(g); } }
const gears = spinners.map(s => { const m = new THREE.Mesh(gearGeo(s.r, .25), new THREE.MeshLambertMaterial({ color: s.v > 0 ? C.brass : C.copper, flatShading: true })); m.position.set(s.x, s.y, s.z); m.rotation.y = s.ry; m.castShadow = true; m.v = s.v; scene.add(m); return m; });
const waterU = { t: { value: 0 }, k: { value: new THREE.Color('#fff') } };
scene.add(new THREE.Mesh(buildWater(), new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: waterU, vertexShader: 'attribute vec3 w;varying vec3 v;void main(){v=w;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: 'varying vec3 v;uniform float t;uniform vec3 k;float h(vec2 p){return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5);}void main(){float f=v.z;vec2 q=vec2(floor(v.x*mix(9.,22.,f)),0.);float y=v.y*mix(.35,.16,f)-t*mix(.6,2.1,f)+h(q)*7.;float s=step(mix(.86,.5,f),fract(y+h(q+floor(y))*.3));vec3 c=mix(vec3(.13,.6,.74),vec3(.33,.78,.9),f);c=mix(c,vec3(.93,1.,1.),s*mix(.55,.85,f));c*=k;gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}' })));
const dummy = new THREE.Object3D(), ico = new THREE.IcosahedronGeometry(1, 1);
function puffs(n, mat, set) { const m = new THREE.InstancedMesh(ico, mat, n); m.frustumCulled = false; m.upd = t => { for (let i = 0; i < n; i++) { set(i, t, dummy); dummy.updateMatrix(); m.setMatrixAt(i, dummy.matrix); } m.instanceMatrix.needsUpdate = true; }; m.upd(0); scene.add(m); return m; }
const cloudMat = new THREE.MeshLambertMaterial({ color: '#ffffff', flatShading: true, emissive: '#ffffff', emissiveIntensity: .22 });
const seaD = Array.from({ length: 620 }, () => { const a = rnd() * 6.283, r = 95 + Math.pow(rnd(), .8) * 560; return [Math.cos(a) * r, Math.sin(a) * r - 20, 11 + rnd() * 20 + r * .035, rnd() * 6]; });
const sea = puffs(620, cloudMat, (i, t, o) => { const d = seaD[i]; o.position.set(d[0], -7 + Math.sin(t * .25 + d[3]) * 1.6 - d[2] * .1, d[1]); o.scale.set(d[2], d[2] * .42, d[2]); o.rotation.set(0, d[3], 0); });
const floor = new THREE.Mesh(new THREE.CircleGeometry(1250, 40), new THREE.MeshBasicMaterial({ color: '#fff' })); floor.rotation.x = -Math.PI / 2; floor.position.y = -13; scene.add(floor);
const skyC = Array.from({ length: 16 }, (_, i) => ({ a: i / 16 * 6.283 + rnd(), r: 240 + rnd() * 260, y: 120 + rnd() * 90, s: 9 + rnd() * 9, p: Array.from({ length: 5 }, (_, k) => [(k - 2) * 1.15 + rnd() * .4, rnd() * .5, rnd() - .5, .8 + rnd() * .7 - Math.abs(k - 2) * .22]) }));
const drift = puffs(80, cloudMat, (i, t, o) => { const c = skyC[i / 5 | 0], p = c.p[i % 5], a = c.a + t * .0025, cx = Math.cos(a) * c.r, cz = Math.sin(a) * c.r; o.position.set(cx - Math.sin(a) * p[0] * c.s, c.y + p[1] * c.s, cz + Math.cos(a) * p[0] * c.s + p[2] * 4); o.scale.set(p[3] * c.s, p[3] * c.s * .62, p[3] * c.s); o.rotation.set(0, i, 0); });
const smoke = puffs(chimneys.length * 5, cloudMat, (i, t, o) => { const c = chimneys[i / 5 | 0], k = ((t * .16 + i * .2 + (i / 5 | 0) * .37) % 1); o.position.set(c[0] + k * k * 3.5, c[1] + k * 7, c[2] + Math.sin(i + k * 4) * .3); o.scale.setScalar((.35 + k * 1.1) * Math.min(1, (1 - k) * 3)); });
const falls = [[-75.5, 50], [-24, 34], [21, 20], [74, -4]];
const foam = puffs(60, cloudMat, (i, t, o) => { const [z, y] = falls[i % 4], a = i * 2.4, k = (t * .5 + i * .17) % 1; o.position.set(gorgeX(z) + Math.cos(a) * 4.2 * (i % 5) / 4, y + Math.sin(k * 3.14) * 1.2 - 1, z + Math.sin(a) * 1.5 + 1.2); o.scale.setScalar(.6 + Math.sin(k * 3.14) * .9); });
const THERM = [[0, 70], [-52, zAt(52, 66)], [62, zAt(62, 66)], [0, 24]];
const thermMat = new THREE.MeshBasicMaterial({ color: '#fffbe0', transparent: true, opacity: .7 });
const therm = puffs(THERM.length * 26, thermMat, (i, t, o) => { const c = THERM[i / 26 | 0], k = (t * .13 + i * .0385) % 1, a = k * 9 + i * 2.4; o.position.set(c[0] + Math.cos(a) * 4.5, 14 + k * 72, c[1] + Math.sin(a) * 4.5); o.scale.setScalar(.2 * Math.sin(k * 3.14) + .02); });
// Ferne Berge mit kleinen Nachbarstädtchen
{ const { Batch } = await import('./kit.js'); const b = new Batch();
  for (let i = 0; i < 34; i++) { const a = i / 34 * 6.283 + rnd() * .12, r = 300 + (i % 3) * 95 + rnd() * 50, h = 110 + rnd() * 120 + (i % 3) * 30, w = 60 + rnd() * 45, x = Math.cos(a) * r, z = Math.sin(a) * r - 20; if (Math.sin(a) > .1 && i % 3 === 0) continue; const n = 6 + i % 3, ry = rnd() * 3;
    b.add(new THREE.CylinderGeometry(w * .34, w, h * .68, n), ['#a9b9e0', '#b7acd9', '#9fc4d6'][i % 3], x, h * .34 - 16, z, 0, ry); b.add(new THREE.ConeGeometry(w * .345, h * .34, n), '#ffffff', x, h * .85 - 16, z, 0, ry);
    if (i % 4 === 1) for (let k = 0; k < 7; k++) { const q = a + Math.PI + (k - 3) * .16, yy = h * .22 + (k % 3) * 9, rr = w * (1 - .66 * (yy + 16) / (h * .68)); b.push(x + Math.cos(q) * rr, yy, z + Math.sin(q) * rr); const s = 7 + k % 3 * 3; b.box(5, s + 6, 5, 0, -6, 0, C.walls[k % 6]); b.add(new THREE.ConeGeometry(4.4, 6, 6), C.roofs[k % 4], 0, s + 3, 0); b.pop(); } }
  scene.add(b.mesh(flat())); }

// ---- Luftschiffe, Gleiter, Leute ----
const ships = [[C.coral, '#fff3da', 1.4, 62, 92, .03, 3.75, 45], [C.teal, '#ffe08f', 1.1, 80, 98, -.04, 5.6, 45], ['#8d6db0', '#ffd2df', 1.9, 185, 112, .02, 4.2, 150], ['#ffcf4a', '#fff', 1, 110, 60, -.03, 3.4, 150]].map(([a, b, s, r, y, v, p, cz]) => { const g = airship(a, b, s); scene.add(g); return { g, r, y, v, p, cz }; });
const moored = airship(C.coral, '#fff3da', 1.35); scene.add(moored); const mz = zAt(38, 57) + 33;
const fliers = [0, 1, 2, 3].map(i => { const g = person({ coat: C.roofs[i], scarf: '#ffcf4a', hat: 'bowler' }); const w = wings(); w.position.y = 1.3; g.add(w); g.anim(0, 0, 2); scene.add(g); return { g, r: 26 + i * 13, y: 74 + i * 9, v: (i % 2 ? -1 : 1) * (.3 - i * .03), p: i * 1.7 }; });
const folk = [[14, 30, 7.5], [36, 54, 6.4], [-50, -20, 7.5], [-38, -22, 5], [14, 50, -40.5], [-46, -14, -39.5], [16, 52, 49], [-60, -20, 49.6], [30, 36, 52]].map(([a, b, ze], i) => { const g = person({ coat: ['#ff9db0', '#4b6fa8', '#ffd05a', '#8d6db0', '#49b7a8', '#ee7259'][i % 6], dress: i % 2 === 0, hat: i % 2 ? 'top' : 'sun', hair: ['#6b4230', '#e2a94c', '#3d3350', '#b9583c'][i % 4], scarf: ['#fff3da', '#ffd05a', '#ee7259'][i % 3], skin: ['#ffd3b0', '#c98d62', '#8f5c3f', '#f2bd94'][i % 4] }); scene.add(g); return { g, a, b, ze, v: 1.1 + (i % 3) * .25, t: rnd() * 20 }; });
folk.push(...[[21, -5, -1.25], [21, -5, 1.25], [42, -5, 1.25]].map(([x, ze, dx], i) => { const g = person({ coat: ['#ff9db0', '#4b6fa8', '#8d6db0'][i], hat: ['sun', 'top', 'sun'][i], dress: i !== 1 }); const wx = x + dx, z = zAt(x, ze); g.position.set(wx, height(wx, z) + .12, z); g.rotation.y = dx > 0 ? -Math.PI / 2 : Math.PI / 2; g.anim(0, 0); scene.add(g); return { g, sit: 1 }; }));

// ---- Spielfigur ----
const me = person(), wing = wings(); wing.position.set(0, 1.35, -.1); wing.scale.setScalar(.001); me.body.add(wing); scene.add(me);
const P = { x: 34, y: 0, z: zAt(34, 55), vx: 0, vy: 0, vz: 0, dir: Math.PI, sp: 0, ground: true, glide: false, bank: 0 }; P.y = height(P.x, P.z);
let safe = { ...P }, camYaw = .12, camPitch = .2, camD = 9.5, lookT = -9, playing = false;
function groundAt(x, z, y) {
  let g = height(x, z);
  for (const d of decks) { const inn = d.r ? Math.hypot(x - d.x, z - d.z) < d.r : Math.abs(x - d.x) < d.hw && Math.abs(z - d.z) < d.hd; if (inn && y > d.y - 1.1) g = Math.max(g, d.y); }
  for (const c of colliders) { const q = loc(c, x, z); if (Math.abs(q[0]) < c.hw && Math.abs(q[1]) < c.hd && y > c.top - .8) g = Math.max(g, c.top); }
  return g;
}
function loc(c, x, z) { const dx = x - c.x, dz = z - c.z, s = Math.sin(c.ry), k = Math.cos(c.ry); return [dx * k - dz * s, dx * s + dz * k]; }
function pushOut(p, r) { for (const c of colliders) { if (p.y > c.top - .8 || Math.abs(p.x - c.x) > 14 || Math.abs(p.z - c.z) > 14) continue; const [u, v] = loc(c, p.x, p.z), a = c.hw + r - Math.abs(u), b = c.hd + r - Math.abs(v); if (a <= 0 || b <= 0) continue; const s = Math.sin(c.ry), k = Math.cos(c.ry); let du = 0, dv = 0; if (a < b) du = a * Math.sign(u || 1); else dv = b * Math.sign(v || 1); p.x += du * k + dv * s; p.z += -du * s + dv * k; } }
const ang = a => Math.atan2(Math.sin(a), Math.cos(a));
function rescue(msg) { Object.assign(P, { x: safe.x, y: safe.y + 5, z: safe.z, vx: 0, vy: 0, vz: 0, glide: false, ground: false, sp: 0 }); note(msg); }
function move(dt, I) {
  const mag = Math.hypot(I.x, I.y);
  if (I.jump) { if (P.ground) { P.vy = 8.6; P.ground = false; } else { P.glide = !P.glide; if (P.glide) { P.sp = Math.max(P.sp, 9); P.vy = Math.max(P.vy, 1.5); hint('glide'); } } }
  let up = 0; for (const [x, z] of THERM) if (Math.hypot(P.x - x, P.z - z) < 9 && P.y < 84) up = 12;
  if (P.glide) {
    P.bank = lerp(P.bank, I.x, 1 - Math.exp(-dt * 4)); P.dir -= P.bank * dt * 1.55;
    P.sp = lerp(P.sp, I.run ? 21 : 13 + I.y * 4, 1 - Math.exp(-dt * 1.4));
    P.vy = lerp(P.vy, (I.run ? -5 : -2.1 - I.y * 2.4) + up, 1 - Math.exp(-dt * 2));
    P.vx = Math.sin(P.dir) * P.sp; P.vz = Math.cos(P.dir) * P.sp;
  } else {
    P.bank = lerp(P.bank, 0, .2); const want = mag * (I.run ? 11 : 6.2); P.sp = lerp(P.sp, want, 1 - Math.exp(-dt * 10));
    if (mag > .05) { const t = Math.atan2(-Math.sin(camYaw) * I.y + Math.cos(camYaw) * I.x, -Math.cos(camYaw) * I.y - Math.sin(camYaw) * I.x); P.dir += ang(t - P.dir) * (1 - Math.exp(-dt * 11)); }
    P.vx = Math.sin(P.dir) * P.sp; P.vz = Math.cos(P.dir) * P.sp; if (!P.ground) P.vy -= 21 * dt;
  }
  const ox = P.x, oz = P.z, oy = P.y; P.x += P.vx * dt; P.z += P.vz * dt; pushOut(P, .42);
  let g = groundAt(P.x, P.z, oy); const step = Math.hypot(P.x - ox, P.z - oz);
  const steep = (gy) => gy - oy > step * 1.25 + .22;
  if (steep(g)) { const gx = groundAt(P.x, oz, oy), gz = groundAt(ox, P.z, oy); if (!steep(gx)) { P.z = oz; g = gx; } else if (!steep(gz)) { P.x = ox; g = gz; } else { P.x = ox; P.z = oz; g = groundAt(ox, oz, oy); if (P.glide) { P.glide = false; P.sp = 0; } } }
  if (P.ground) { if (P.y - g > .75) P.ground = false; else { P.y = lerp(P.y, g, 1 - Math.exp(-dt * 22)); P.vy = 0; } }
  if (!P.ground) { P.y += P.vy * dt; if (P.y <= g) { P.y = g; P.ground = true; P.glide = false; P.vy = 0; } }
  if (P.ground && P.y > 28 && Math.abs(P.x - gorgeX(P.z)) > 9) safe = { x: P.x, y: P.y, z: P.z };
  if (P.y < -5) rescue('Die Wolken haben dich sanft zurückgetragen.');
  else if (P.z > -76 && Math.abs(P.x - gorgeX(P.z)) < 5.6 && P.y < gorgeBottom(P.z) + 1.4) rescue('Platsch! Das Wasser ist eisig. Zurück ans Ufer.');
}
const camP = new THREE.Vector3(), camT = new THREE.Vector3();
function blocked(x, y, z) { if (y < height(x, z) + .5) return true; for (const c of colliders) if (c.hw > .5 && y < c.top - 1 && y > c.top - 40) { const q = loc(c, x, z); if (Math.abs(q[0]) < c.hw + .2 && Math.abs(q[1]) < c.hd + .2) return true; } return false; }
let camCur = 9;
function camera(dt, I, t) {
  if (I.lx || I.ly) { camYaw -= I.lx; camPitch = Math.min(1.25, Math.max(-.35, camPitch + I.ly)); lookT = t; }
  camD = Math.min(24, Math.max(4.5, camD + I.zoom * 1.1));
  if (t - lookT > 1.4 && P.sp > 1 && !I.dragging) { const k = P.glide ? 2 : .75 * Math.abs(Math.sin(ang(P.dir + Math.PI - camYaw))); camYaw += ang(P.dir + Math.PI - camYaw) * (1 - Math.exp(-dt * k)); camPitch = lerp(camPitch, P.glide ? .3 : .22, 1 - Math.exp(-dt * .8)); }
  const D = camD + (P.glide ? 4 : 0), ty = P.y + 2, dx = Math.sin(camYaw) * Math.cos(camPitch), dy = Math.sin(camPitch), dz = Math.cos(camYaw) * Math.cos(camPitch);
  let d = D; for (let k = 1.2; k <= D; k += .4) if (blocked(P.x + dx * k, ty + dy * k, P.z + dz * k)) { d = Math.max(1.6, k - .5); break; }
  camCur = lerp(camCur, d, 1 - Math.exp(-dt * (d < camCur ? 18 : 3)));
  camP.set(P.x + dx * camCur, ty + dy * camCur, P.z + dz * camCur); camT.set(P.x, ty, P.z); cam.position.copy(camP); cam.lookAt(camT); me.visible = camCur > 1.9;
}

// ---- Stimmungen ----
const MOOD = { tag: { top: '#3fa9ee', mid: '#a6e2f8', low: '#fdf6e6', fog: '#d6effa', sun: '#fff1d2', si: 2.9, sky: '#dff3ff', gr: '#ffe6d2', hi: 1.75, d: [.55, .8, .62], glow: 0, cl: .25, w: '#ffffff' },
  gold: { top: '#6fa6e8', mid: '#ffd3b8', low: '#fff0c4', fog: '#ffe2cf', sun: '#ffc887', si: 3.1, sky: '#ffe9e2', gr: '#f3c6d6', hi: 1.55, d: [-.82, .42, .5], glow: .35, cl: .2, w: '#fff0e0' },
  abend: { top: '#3d4a9c', mid: '#a78fd6', low: '#ffbfa6', fog: '#b7a3da', sun: '#ffb3a0', si: 1.1, sky: '#b9b6f5', gr: '#a98fc4', hi: 1.8, d: [-.8, .3, -.3], glow: 1.1, cl: .1, w: '#a5a0dc' } };
let from = null, to = null, mt = 1; const parse = m => Object.fromEntries(Object.entries(m).map(([k, v]) => [k, typeof v === 'string' ? new THREE.Color(v) : Array.isArray(v) ? new THREE.Vector3(...v).normalize() : v])); const sunDir = new THREE.Vector3(); let now = null;
function applyMood(k) { now = {}; for (const q in to) now[q] = typeof to[q] === 'number' ? lerp(from[q], to[q], k) : from[q].clone().lerp(to[q], k); skyU.top.value.copy(now.top); skyU.mid.value.copy(now.mid); skyU.low.value.copy(now.low); skyU.sunC.value.copy(now.sun).lerp(new THREE.Color('#fff'), .5); sunDir.copy(now.d).normalize(); skyU.sunD.value.copy(sunDir); scene.fog.color.copy(now.fog); floor.material.color.copy(now.low).lerp(now.fog, .5); sun.color.copy(now.sun); sun.intensity = now.si; hemi.color.copy(now.sky); hemi.groundColor.copy(now.gr); hemi.intensity = now.hi; glowMat.emissiveIntensity = now.glow; cloudMat.emissiveIntensity = now.cl; waterU.k.value.copy(now.w); wingMat.color.copy(now.w).multiplyScalar(.95); }
function mood(n, instant) { to = parse(MOOD[n]); from = now || to; mt = instant ? 1 : 0; if (instant) applyMood(1); for (const b of document.querySelectorAll('[data-mood]')) b.setAttribute('aria-pressed', b.dataset.mood === n); }
for (const b of document.querySelectorAll('[data-mood]')) b.onclick = () => { mood(b.dataset.mood); b.blur(); };
mood('tag', true);

// ---- Oberfläche ----
let nT = 0; function note(t) { $('#note').textContent = t; $('#note').classList.add('on'); clearTimeout(nT); nT = setTimeout(() => $('#note').classList.remove('on'), 4200); }
const found = new Set(); let sT = 0;
function discover() { for (const p of places) if (!found.has(p.name) && Math.hypot(P.x - p.x, P.z - p.z) < p.r && Math.abs(P.y - height(p.x, p.z)) < 14 + (p.name.includes('Pier') ? 60 : 0) && !P.glide) { found.add(p.name); $('#sign b').textContent = p.name; $('#sign').classList.add('on'); $('#count').textContent = `${found.size} von ${places.length} Orten entdeckt`; clearTimeout(sT); sT = setTimeout(() => $('#sign').classList.remove('on'), 4200); break; } }
let hinted = false; function hint(k) { if (k === 'glide' && !hinted) { hinted = true; note(input.last === 'touch' ? 'Links und rechts lenken, nach vorn sinkst du schneller. In den Lichtwirbeln trägt dich die Luft nach oben.' : 'A und D lenken, W beschleunigt nach unten, S bremst. In den Lichtwirbeln trägt dich die Luft nach oben.'); } }
const input = createInput(canvas, { touch() { document.body.classList.add('touch'); input.last = 'touch'; }, stick(s) { const e = $('#stick'); e.hidden = !s; if (s) { e.style.left = s.x + 'px'; e.style.top = s.y + 'px'; e.firstElementChild.style.transform = `translate(${s.dx * 40}px,${s.dy * 40}px)`; } } });
if (coarse) { document.body.classList.add('touch'); input.last = 'touch'; }
$('#jump').addEventListener('pointerdown', e => { e.preventDefault(); input.pressJump(); });
$('#jump').addEventListener('click', e => { if (e.detail === 0) input.pressJump(); });
function start() { if (playing) return; playing = true; document.body.classList.add('play'); $('#go').blur(); canvas.focus(); setTimeout(discover, 1200); }
$('#go').onclick = start; $('#go').disabled = false; $('#go').textContent = 'Losgehen'; $('#wait').hidden = true;

function size() { const w = innerWidth, h = innerHeight; R.setSize(w, h, false); cam.aspect = w / h; cam.fov = w < h ? 68 : 55; cam.updateProjectionMatrix(); } addEventListener('resize', size); size();
let T = 0, last = performance.now(), slow = 0, frames = 0;
function update(dt) {
  T += dt; const t = reduce ? T * .4 : T;
  if (mt < 1) { mt = Math.min(1, mt + dt / 1.6); applyMood(ss(0, 1, mt)); }
  const I = input.read(dt);
  if (playing) { move(dt, I); camera(dt, I, T); if ((frames & 7) === 0 && T > 1) discover(); }
  else { if (I.jump) start(); const a = .32 + (reduce ? 0 : Math.sin(T * .09) * .3), por = innerWidth < innerHeight; const q = por ? 165 : 128; cam.position.set(Math.sin(a) * q, por ? 92 : 74, 12 + Math.cos(a) * q); cam.lookAt(por ? 0 : -14, por ? 46 : 50, -14); }
  me.position.set(P.x, P.y, P.z); me.rotation.set(0, P.dir, 0); me.body.rotation.x = lerp(me.body.rotation.x, P.glide ? .95 : 0, 1 - Math.exp(-dt * 7)); me.anim(dt, P.ground ? P.sp : 0, P.glide ? 2 : P.ground ? 0 : 1); if (P.glide) me.body.rotation.z = P.bank * .55;
  const ws = lerp(wing.scale.x, P.glide ? 1 : .001, 1 - Math.exp(-dt * 9)); wing.scale.setScalar(ws); wing.visible = ws > .02; wing.rotation.x = -.35;
  for (const s of ships) { const a = s.p + t * s.v; s.g.position.set(Math.cos(a) * s.r, s.y + Math.sin(t * .5 + s.p) * 1.5, Math.sin(a) * s.r * .75 + s.cz); s.g.rotation.set(0, -a + (s.v > 0 ? 0 : Math.PI), Math.sin(t * .4 + s.p) * .03); s.g.props.forEach(p => p.rotation.z = t * 9); }
  moored.position.set(47, 40.4 + Math.sin(t * .7) * .35, mz + 8); moored.rotation.set(0, Math.PI / 2, Math.sin(t * .5) * .02); moored.props.forEach(p => p.rotation.z = t * .8);
  for (const f of fliers) { const a = f.p + t * f.v; f.g.position.set(Math.cos(a) * f.r, f.y + Math.sin(t * .6 + f.p) * 3, 38 + Math.sin(a) * f.r); f.g.rotation.set(0, -a + (f.v > 0 ? 0 : Math.PI), (f.v > 0 ? -.35 : .35)); f.g.body.rotation.x = 1; }
  for (const f of folk) { if (f.sit) continue; f.t += dt; const L = Math.abs(f.b - f.a), c = (f.t * f.v) % (2 * L), k = c < L ? c : 2 * L - c, s = Math.sign(f.b - f.a), x = f.a + s * k, z = zAt(x, f.ze); f.g.position.set(x, groundAt(x, z, 100 > height(x, z) ? height(x, z) + .5 : 0), z); const want = (c < L ? s : -s) > 0 ? Math.PI / 2 : -Math.PI / 2; f.g.rotation.y += ang(want - f.g.rotation.y) * (1 - Math.exp(-dt * 6)); f.g.anim(dt, f.v * 1.6); }
  gears.forEach(g => g.rotation.z = t * g.v); waterU.t.value = t; sea.upd(t); drift.upd(t); smoke.upd(t); foam.upd(t); therm.upd(t); sky.position.copy(cam.position);
  const c = playing ? me.position : dummy.position.set(0, 50, 0), big = playing ? 62 : 120; if (sun.shadow.camera.right !== big) { Object.assign(sun.shadow.camera, { left: -big, right: big, top: big, bottom: -big }); sun.shadow.camera.updateProjectionMatrix(); }
  const sx = Math.round(c.x / 2) * 2, sy = Math.round(c.y / 2) * 2, sz = Math.round(c.z / 2) * 2; sun.target.position.set(sx, sy, sz); sun.position.set(sx, sy, sz).addScaledVector(sunDir, 190);
}
function frame(n) { const raw = (n - last) / 1000, dt = Math.min(.05, raw); last = n; frames++; update(dt); R.render(scene, cam);
  if (frames > 30 && raw < 1) { slow = lerp(slow, raw, .04); if (slow > .034 && ratio > .75 && frames % 60 === 0) { ratio = Math.max(.75, ratio * .8); R.setPixelRatio(ratio); size(); if (ratio < 1.2 && sun.shadow.mapSize.x > 1024) { sun.shadow.mapSize.set(1024, 1024); sun.shadow.map?.dispose(); sun.shadow.map = null; } } }
  if (!window.__stop) requestAnimationFrame(frame); }
requestAnimationFrame(frame);
window.wolkensteig = { P, places, mood, update, render: () => R.render(scene, cam), view(y, p, d) { camYaw = y; camPitch = p; camD = d; camCur = d; lookT = T; }, cam, info: () => R.info.render, found };
