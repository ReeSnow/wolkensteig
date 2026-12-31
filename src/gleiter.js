// Aussehen des Luftgleiters: Form, Muster, zwei Stofffarben und Metall. Wählbar in der Gleiter-Werkstatt.
import * as THREE from 'three';
const mix = (a, b, t) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), t).getHexString(), dunkel = c => mix(c, '#4a1e22', .26);
// J: Ansatz am Rücken, E: Gelenk, K: Spitzen der Rippen, ein: wie tief das Tuch dazwischen eingezogen ist (negativ: es wölbt sich nach aussen)
export const FORMEN = {
  schwinge: { n: 'Schwinge', J: [.1, .95, -.25], E: [1.12, 1.24, -.34], K: [[2.95, .98, -.6], [2.5, .34, -.5], [1.8, -.06, -.42], [1.02, -.2, -.34], [.3, -.1, -.26]], ein: .13 },
  falter: { n: 'Schmetterling', J: [.1, .9, -.25], E: [.8, 1.02, -.32], K: [[2.35, 1.62, -.6], [2.62, .98, -.56], [2.2, .42, -.48], [1.95, -.28, -.42], [1.2, -.62, -.36], [.34, -.3, -.27]], ein: -.17 },
  drache: { n: 'Drachenflügel', J: [.1, .95, -.25], E: [1.2, 1.5, -.36], K: [[3.05, 1.3, -.62], [2.8, .16, -.52], [1.95, -.36, -.44], [1.1, -.5, -.36], [.32, -.22, -.27]], ein: .32 },
  vogel: { n: 'Vogelschwinge', J: [.1, .95, -.25], E: [1.0, 1.26, -.33], K: [[2.9, 1.28, -.6], [2.86, .86, -.58], [2.6, .46, -.53], [2.24, .14, -.48], [1.82, -.1, -.43], [1.38, -.24, -.38], [.92, -.28, -.33], [.36, -.14, -.27]], ein: -.2 },
};
export const MUSTER = { streifen: 'Gestreift', einfarbig: 'Einfarbig', saum: 'Mit Saum', verlauf: 'Farbverlauf' };
export const METALLE = { messing: ['Messing', '#d9a441', '#b0693f'], silber: ['Silber', '#cbd3da', '#8f9ba8'], kupfer: ['Kupfer', '#c8794a', '#8a4a32'], eisen: ['Dunkles Eisen', '#5a5460', '#38333c'] };
export const STANDARD = { form: 'schwinge', muster: 'streifen', a: '#cf6350', b: '#f4e6c8', m: 'messing' };
const HEX = /^#[0-9a-f]{6}$/i, aus = (L, k, s) => Object.hasOwn(L, String(k)) ? k : s;
export const pruefeGleiter = g => ({ form: aus(FORMEN, g?.form, 'schwinge'), muster: aus(MUSTER, g?.muster, 'streifen'), a: HEX.test(g?.a) ? g.a : STANDARD.a, b: HEX.test(g?.b) ? g.b : STANDARD.b, m: aus(METALLE, g?.m, 'messing') });
// Farbe und Randfarbe des Tuchs im Feld i von n
export function tuchfarbe(g, i, n) { const { a, b, muster } = g; if (muster === 'einfarbig') return [a, dunkel(a)]; if (muster === 'saum') return [a, b]; if (muster === 'verlauf') { const c = mix(a, b, i / Math.max(1, n - 1)); return [c, dunkel(c)]; } return i % 2 ? [b, mix(b, '#a8783c', .35)] : [a, dunkel(a)]; }
// Gestell in der Werkstatt, auf dem der eigene Gleiter hängt
export const gestell = { halter: null, zeig: null };
