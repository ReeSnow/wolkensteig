// Wegweiser und Ortsschilder: Aufbau aus den gespeicherten Angaben und gemalte Schrift
import * as THREE from 'three';
import { begin, drawPart, POSTEN, ORTSCHILD } from './parts.js';
const FONT = '700 72px Overlock, sans-serif', EM = .29, PX = EM / 72; let mess = null, stand = 0;
const breite = t => { mess ||= document.createElement('canvas').getContext('2d'); mess.font = FONT; return mess.measureText(t).width * PX; };
export const bereit = f => { document.fonts?.load(FONT, 'Aä').then(() => { stand++; f(); }).catch(() => {}); };
export const MAXARM = 6;
// ziel(schlüssel) liefert { name, x, z }. Bretter mit Ziel drehen sich von selbst dorthin
export function plan(e, ziel) {
  if (e.k === 'ort') { const t = e.t || 'Ohne Namen', b = breite(t), k = Math.min(1, 3 / b); return { stand, t, k, breit: Math.max(1.2, b * k + .42), y: ORTSCHILD[e.s].y }; }
  const L = e.arme.slice(0, MAXARM), n = L.length, H = Math.max(2.25, 1.3 + n * .45); return { stand, H, arme: L.map((m, i) => { const q = m.z && ziel?.(m.z), t = m.t || q?.name || '…', b = breite(t), k = Math.min(1, 2.7 / b), w = q ? Math.atan2(-(q.z - e.z), q.x - e.x) - (e.r || 0) : -(m.w || 0) / 57.2958; return { t, k, b: b * k, l: Math.max(.62, b * k + .34), y: H - .27 - i * .45, w: Math.round(Math.atan2(Math.sin(w), Math.cos(w)) * 100) / 100 }; }) };
}
function text(t, k, grund) {                                          // Fläche mit aufgemalter Schrift, Vorderseite
  const c = document.createElement('canvas'), x = c.getContext('2d'), w = breite(t) * k + .06, h = EM * 1.3 * k; c.width = Math.ceil(w / PX / k); c.height = Math.ceil(72 * 1.3); const q = new THREE.Color(grund), dunkel = q.r * .3 + q.g * .59 + q.b * .11 > .42; x.font = FONT; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round'; x.lineWidth = 9; x.strokeStyle = dunkel ? '#fff6e2cc' : '#3a2430cc'; x.strokeText(t, c.width / 2, 48); x.fillStyle = dunkel ? '#55304a' : '#fff3d6'; x.fillText(t, c.width / 2, 48);
  const T = new THREE.CanvasTexture(c); T.colorSpace = THREE.SRGBColorSpace; T.anisotropy = 8; return [new THREE.PlaneGeometry(w, h), new THREE.MeshLambertMaterial({ map: T, transparent: true, depthWrite: false, emissive: '#ffffff', emissiveMap: T, emissiveIntensity: .16 })];
}
export function schild(e, P, surf, glow, lm) {
  const g = new THREE.Group(), B = begin(), d = (e.k === 'ort' ? ORTSCHILD : POSTEN)[e.s], c = e.b || d.b; drawPart(e.k, e.s, 1, 1, e.a, e.b, null, P); for (const [q, m] of [[B.S, surf], [B.G, glow]]) if (q.st[0].p.n) { const z = q.mesh(m); z.castShadow = m === surf; z.matrixAutoUpdate = true; g.add(z); } if (B.L.p.length) { const L = new THREE.Mesh(B.L.geo(), lm); L.receiveShadow = true; g.add(L); }
  const seiten = (t, k, x, y, w, z) => { const [G, M] = text(t, k, c); for (const s of [0, Math.PI]) { const m = new THREE.Mesh(G, M), a = w + s, r = z; m.position.set(Math.cos(w) * x + Math.sin(a) * r, y, -Math.sin(w) * x + Math.cos(a) * r); m.rotation.y = a; m.renderOrder = 1; m.schrift = 1; g.add(m); } };
  if (e.k === 'ort') seiten(P.t, P.k, 0, P.y, 0, .045); else for (const m of P.arme) seiten(m.t, m.k, .19 + m.b / 2, m.y, m.w, .058); return g;
}
