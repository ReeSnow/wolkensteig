// Rechnet Winkel- und Potenzfunktionen überall bitgenau gleich. Browser runden sie sonst verschieden,
// und die erzeugte Stadt (samt Notiz-Schlüsseln) wäre nicht auf jedem Gerät dieselbe. Muss zuerst geladen werden.
const PI = Math.PI, H1 = 1.57079632673412561417e+00, H2 = 6.07710050650619224932e-11, floor = Math.floor, sqrt = Math.sqrt, abs = Math.abs;
const ks = x => { const z = x * x; return x + x * z * (-1.66666666666666324348e-01 + z * (8.33333333332248946124e-03 + z * (-1.98412698298579493134e-04 + z * (2.75573137070700676789e-06 + z * (-2.50507602534068634195e-08 + z * 1.58969099521155010221e-10))))); };
const kc = x => { const z = x * x; return 1 - .5 * z + z * z * (4.16666666666666019037e-02 + z * (-1.38888888888741095749e-03 + z * (2.48015872894767294178e-05 + z * (-2.75573143513906633035e-07 + z * (2.08757232129817482790e-09 - z * 1.13596475577881948265e-11))))); };
const trig = (x, o) => { const k = floor(x * (2 / PI) + .5), r = (x - k * H1) - k * H2, q = (((k + o) % 4) + 4) % 4; return q === 0 ? ks(r) : q === 1 ? kc(r) : q === 2 ? -ks(r) : -kc(r); };
const sin = x => trig(+x, 0), cos = x => trig(+x, 1);
const A = [3.33333333333329318027e-01, -1.99999999998764832476e-01, 1.42857142725034663711e-01, -1.11111104054623557880e-01, 9.09088713343650656196e-02, -7.69187620504482999495e-02, 6.66107313738753120669e-02, -5.83357013379057348645e-02, 4.97687799461593236017e-02, -3.65315727442169155270e-02, 1.62858201153657823623e-02];
const at0 = x => { const z = x * x; let s = 0; for (let i = 10; i >= 0; i--) s = s * z + A[i]; return x - x * z * s; };
const atan = x => { const n = x < 0, a = n ? -x : x; let r; if (a !== a) return x; if (a < .4375) r = at0(a); else if (a < .6875) r = .46364760900080611621 + at0((2 * a - 1) / (2 + a)); else if (a < 1.1875) r = PI / 4 + at0((a - 1) / (a + 1)); else if (a < 2.4375) r = .98279372324732906799 + at0((a - 1.5) / (1 + 1.5 * a)); else r = PI / 2 + at0(-1 / a); return n ? -r : r; };
const atan2 = (y, x) => { y = +y; x = +x; if (x > 0) return atan(y / x); if (x < 0) return y >= 0 && !Object.is(y, -0) ? atan(y / x) + PI : atan(y / x) - PI; return y > 0 ? PI / 2 : y < 0 ? -PI / 2 : Object.is(x, -0) ? (Object.is(y, -0) ? -PI : PI) : y; };
const p2 = k => { let r = 1, b = k < 0 ? .5 : 2; for (k = abs(k); k; k = floor(k / 2)) { if (k % 2) r *= b; b *= b; } return r; };
const L1 = 6.93147180369123816490e-01, L2 = 1.90821492927058770002e-10;
const exp = x => { x = +x; if (x !== x) return x; if (x > 709.7) return Infinity; if (x < -700) return 0; const k = floor(x / (L1 + L2) + .5), r = (x - k * L1) - k * L2; let s = 1; for (let i = 14; i > 0; i--) s = 1 + r * s / i; return s * p2(k); };
const log = x => { x = +x; if (!(x > 0)) return x === 0 ? -Infinity : NaN; if (x === Infinity) return x; let k = 0; while (x > 1.4142135623730951) { x /= 2; k++; } while (x < .7071067811865476) { x *= 2; k--; } const f = (x - 1) / (x + 1), z = f * f; let s = 0; for (let i = 25; i > 0; i -= 2) s = s * z + 1 / i; return k * L1 + (2 * f * s + k * L2); };
const pow = (b, e) => { b = +b; e = +e; if (e === 0) return 1; if (e === floor(e) && abs(e) < 1024) { let r = 1, q = e < 0 ? 1 / b : b; for (let k = abs(e); k; k = floor(k / 2)) { if (k % 2) r *= q; q *= q; } return r; } return b === 0 ? (e > 0 ? 0 : Infinity) : exp(e * log(b)); };
const hypot = (...v) => { let s = 0; for (let i = 0; i < v.length; i++) s += v[i] * v[i]; return sqrt(s); };
const hyp = function (a, b, c) { return arguments.length === 2 ? sqrt(a * a + b * b) : arguments.length === 3 ? sqrt(a * a + b * b + c * c) : hypot(...arguments); };
const asin = x => atan2(x, sqrt((1 - x) * (1 + x))), acos = x => atan2(sqrt((1 - x) * (1 + x)), x);
export const own = { sin, cos, tan: x => sin(x) / cos(x), atan, atan2, asin, acos, exp, log, log2: x => { const r = log(x) / Math.LN2, q = Math.round(r); return abs(r - q) < 1e-12 ? q : r; }, pow, hypot: hyp };
export const native = Object.fromEntries(Object.keys(own).map(k => [k, Math[k]]));
Object.assign(Math, own);
