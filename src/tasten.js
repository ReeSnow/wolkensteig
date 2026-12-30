// Tastenbelegung: Jede Aktion hat eine Standardtaste, auf die der Rest des Spiels hört.
// Belegt jemand eine andere Taste, wird sie hier vor allen anderen Lauschern in die Standardtaste übersetzt.
export const AKTIONEN = [
  ['Bewegen', [['KeyW', 'Vorwärts'], ['KeyS', 'Rückwärts'], ['KeyA', 'Nach links'], ['KeyD', 'Nach rechts'], ['Space', 'Springen, Gleiten, Hoch'], ['ShiftLeft', 'Langsam, Runter'], ['KeyF', 'Freiflug'], ['KeyV', 'Ansicht wechseln']]],
  ['Menüs und Werkzeuge', [['KeyE', 'Werkzeuge'], ['KeyI', 'Inventar'], ['KeyQ', 'Nach links drehen'], ['KeyR', 'Nach rechts drehen'], ['KeyM', 'Karte'], ['KeyG', 'Glocke läuten'], ['KeyT', 'Ansprechen, Eintreten'], ['KeyJ', 'Tagebuch (Abenteuer)'], ['KeyN', 'Bewohner'], ['KeyH', 'Hauptmenü']]],
];
const ALLE = AKTIONEN.flatMap(g => g[1].map(a => a[0])), NAMEN = { Space: 'Leertaste', ShiftLeft: 'Umschalt', ShiftRight: 'Umschalt rechts', AltLeft: 'Alt', AltRight: 'Alt Gr', CapsLock: 'Feststelltaste', Tab: 'Tabulator', Backspace: 'Rücktaste', ArrowUp: 'Pfeil hoch', ArrowDown: 'Pfeil runter', ArrowLeft: 'Pfeil links', ArrowRight: 'Pfeil rechts', Backquote: '§', Minus: "'", Equal: '^', BracketLeft: 'Ü', BracketRight: '¨', Semicolon: 'Ö', Quote: 'Ä', Backslash: '$', IntlBackslash: '<', Comma: 'Komma', Period: 'Punkt', Slash: '-', Insert: 'Einfügen', Home: 'Pos 1', End: 'Ende', PageUp: 'Bild hoch', PageDown: 'Bild runter' };
let W = {}, layout = null, horch = null; const melder = [];
try { navigator.keyboard?.getLayoutMap?.().then(m => { layout = m; melden(); }, () => {}); } catch {}
const melden = () => melder.forEach(f => f());
export const taste = a => W[a] || a, geaendert = f => melder.push(f), belegung = () => ({ ...W });
export const tastenname = c => NAMEN[c] || layout?.get(c)?.toUpperCase() || c.replace(/^(Key|Digit)/, '').replace(/^Numpad(.*)/, 'Ziffernblock $1').replace(/^Mouse/, 'Maus ');
export function setzeBelegung(o) { W = {}; const da = new Set(); for (const a of ALLE) { const c = o?.[a]; if (typeof c === 'string' && /^[A-Za-z0-9]{2,20}$/.test(c) && !gesperrt(c) && c !== a) W[a] = c; } for (const a of ALLE) if (W[a]) da.add(W[a]); for (const a of ALLE) { if (W[a]) continue; if (da.has(a)) W[a] = ['KeyJ', 'KeyK', 'KeyL', 'KeyO', 'KeyP', 'KeyU', 'KeyX', 'KeyY', 'KeyZ', 'KeyC'].find(c => !da.has(c) && !ALLE.includes(c)) || a; da.add(taste(a)); } melden(); }
// Escape, Eingabe, Löschen, Funktionstasten und die Ziffern der Schnellleiste bleiben fest
export const gesperrt = c => !c || /^(Escape|Enter|NumpadEnter|Delete|F\d+|Control|Meta|OS|Digit[1-9]|Numpad[1-9])/.test(c);
// Neue Taste für eine Aktion; war sie schon vergeben, tauschen die beiden ihre Tasten
export function belege(a, c) { const alt = taste(a), b = ALLE.find(x => x !== a && taste(x) === c); const s = (x, v) => { if (v === x) delete W[x]; else W[x] = v; }; s(a, c); if (b) s(b, alt); melden(); return b || null; }
export function horche(f) { horch = f; }
const tippt = e => e.target.matches?.('textarea,select,input:not([type=range]):not([type=color])');
for (const art of ['keydown', 'keyup']) addEventListener(art, e => {
  if (!e.isTrusted && !e.pruef) return;
  if (horch) { e.preventDefault(); e.stopImmediatePropagation(); if (art === 'keydown' && !e.repeat) { const f = horch; f(e.code); } return; }
  if (tippt(e) || e.ctrlKey || e.metaKey) return; const a = ALLE.find(x => taste(x) === e.code); if (a === e.code || !a && !(e.code in W)) return;   // unverändert oder gar nicht belegt
  e.stopImmediatePropagation(); if (!a) return e.preventDefault();
  const n = new KeyboardEvent(art, { code: a, key: a === 'Space' ? ' ' : a.replace('Key', '').toLowerCase(), repeat: e.repeat, shiftKey: e.shiftKey, altKey: e.altKey, bubbles: true, cancelable: true }); if (!e.target.dispatchEvent(n)) e.preventDefault();
}, true);
