// Zwei Flüsse: von den Becken unter den Wasserfällen durch die Unterstadt und eine Schlucht im Gebirge bis zu den Seen. Hier steht nur ihr Verlauf.
import { CLEFTS, LAKE, pol, wrap } from './layout.js';
const ss = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); }, lerp = (a, b, t) => a + (b - a) * t;
export const R0 = 138, R1 = 500, QUER = [166, 208];                  // Anfang, Ende, Ringstrassen, die der Fluss kreuzt
const K = Math.PI / 42;                                              // die Biegungen haben ihren Scheitel genau bei den Brücken: dort fliesst das Wasser quer zur Strasse
export const FLUESSE = CLEFTS.map((c, i) => ({ th: c.th + .03 * Math.sin(134 * .07), s: i ? -1 : 1, i }));
export const bieg = (f, rho) => f.th + f.s * Math.cos((rho - 166) * K) * (6 + 5 * ss(240, 300, rho)) * ss(136, 162, rho) / rho;
export const breit = rho => lerp(4, 5, ss(140, 200, rho)) + 1.4 * ss(240, 320, rho);   // halbe Breite
export const spiegel = rho => rho < 252 ? lerp(18.45, 17.7, (rho - R0) / (252 - R0)) : lerp(17.7, LAKE + .04, Math.min(1, ss(252, 452, rho) * .55 + (rho - 252) / 200 * .45));
export const mitte = (f, rho) => pol(bieg(f, rho), rho);
// Abstand vom Ufer: negativ im Wasser
export function ufer(x, z) { const rho = Math.hypot(x, z); if (rho < R0 - 2 || rho > 520) return null; const th = Math.atan2(x, z); for (const f of FLUESSE) { const a = wrap(th - bieg(f, rho)); if (Math.abs(a) < .6) return { f, rho, d: Math.abs(a) * rho - breit(rho), u: a * rho }; } return null; }
export const imFluss = (x, z, m = 0) => { const q = ufer(x, z); return !!q && q.d < m; };
