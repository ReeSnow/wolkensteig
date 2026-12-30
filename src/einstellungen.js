// Einstellungen im Hauptmenü: Farbfilter für das Spielbild und Tastenbelegung. Gespeichert wird im Browser.
import { AKTIONEN, taste, tastenname, belege, belegung, setzeBelegung, gesperrt, horche, geaendert } from './tasten.js';
const $ = s => document.querySelector(s), LAGER = 'sindaril-einstellungen-1';
// f = Bildfilter [Helligkeit, Kontrast, Sättigung, Sepia, Farbdrehung], t = Farbschleier [Verlauf, Mischart, Deckkraft]
export const FILTER = {
  ohne: { n: 'Original', f: [1, 1, 1, 0, 0] },
  gold: { n: 'Goldstunde', f: [1.03, 1.02, 1.12, .14, -6], t: ['linear-gradient(#ffb347,#ff8a5c)', 'soft-light', .42] },
  maerchen: { n: 'Märchenbuch', f: [1.07, .93, 1.22, .05, -3], t: ['linear-gradient(#ffd9ec,#fff1c4)', 'soft-light', .55] },
  pastell: { n: 'Zuckerwatte', f: [1.1, .86, .92, 0, -8], t: ['linear-gradient(#c9b8ff,#ffc4dc)', 'soft-light', .6] },
  kraft: { n: 'Farbenfroh', f: [1.02, 1.1, 1.45, 0, 0] },
  wald: { n: 'Moosgarten', f: [.98, 1.04, 1.08, .08, 10], t: ['linear-gradient(#dff0a8,#3f7f5a)', 'soft-light', .42] },
  meer: { n: 'Seebrise', f: [1.03, 1.02, 1.06, 0, 4], t: ['linear-gradient(#8fdcff,#4fa8c8)', 'soft-light', .42] },
  nebel: { n: 'Morgennebel', f: [1.08, .84, .72, .05, 0], t: ['linear-gradient(#dfe8f4,#f4e6dc)', 'normal', .16] },
  mond: { n: 'Mondschein', f: [.82, 1.08, .74, 0, 8], t: ['linear-gradient(#24357a,#5a4a9c)', 'soft-light', .7] },
  post: { n: 'Alte Postkarte', f: [1.04, .95, .72, .5, -6], t: ['radial-gradient(circle,#fff3d600 45%,#6a3a1a)', 'multiply', .4] },
  kupfer: { n: 'Kupferstich', f: [1.05, 1.18, .12, .55, 0] },
  grau: { n: 'Schwarzweiss', f: [1.03, 1.1, 0, 0, 0] },
};
export function createEinstellungen({ schnappschuss, note, neuBeginn }) {
  let st = { filter: 'ohne', staerke: 1, tasten: {} }; try { const s = JSON.parse(localStorage.getItem(LAGER) || '{}'); if (Object.hasOwn(FILTER, s.filter ?? '')) st.filter = s.filter; if (Number.isFinite(s.staerke)) st.staerke = Math.min(1, Math.max(.1, s.staerke)); setzeBelegung(s.tasten); } catch {}
  const sichere = () => { st.tasten = belegung(); try { localStorage.setItem(LAGER, JSON.stringify(st)); } catch {} };
  const misch = (F, k) => { const [h, c, s, se, d] = F.f.map((v, i) => { const o = i < 3 ? 1 : 0; return +(o + (v - o) * k).toFixed(3); }); return `brightness(${h}) contrast(${c}) saturate(${s}) sepia(${se}) hue-rotate(${d}deg)`; };
  const schleier = $('#schleier'), wende = () => { const F = FILTER[st.filter]; $('#c').style.filter = st.filter === 'ohne' ? '' : misch(F, st.staerke); schleier.hidden = !F.t; if (F.t) { schleier.style.background = F.t[0]; schleier.style.mixBlendMode = F.t[1]; schleier.style.opacity = F.t[2] * st.staerke; } };
  const el = (t, o = {}, ...k) => { const e = Object.assign(document.createElement(t), o); e.append(...k); return e; }, knopf = (t, f, c = 'chip') => el('button', { type: 'button', className: c, onclick: f }, t);
  const box = $('#einst'), leib = $('#eleib'); let tab = 'bild', bild = '', wartet = null, vorher = null;
  function zeig() {
    for (const b of box.querySelectorAll('[data-etab]')) b.setAttribute('aria-selected', b.dataset.etab === tab); const oben = leib.scrollTop;
    if (tab === 'bild') { const r = el('input', { type: 'range', min: .1, max: 1, step: .05, id: 'estark', disabled: st.filter === 'ohne' }); r.value = st.staerke; r.oninput = () => { st.staerke = +r.value; wende(); h.textContent = `Stärke ${Math.round(st.staerke * 100)} %`; }; r.onchange = sichere; const h = el('label', { htmlFor: 'estark' }, `Stärke ${Math.round(st.staerke * 100)} %`);
      leib.replaceChildren(el('div', { className: 'efilter' }, ...Object.entries(FILTER).map(([k, F]) => { const i = el('span', { className: 'ebild' }), b = knopf('', () => { st.filter = k; wende(); sichere(); zeig(); box.querySelector(`[data-filter=${k}]`)?.focus(); }, 'efi'); i.append(el('i')); i.firstChild.style.cssText = `background-image:url(${bild});filter:${misch(F, 1)}`; if (F.t) { const s = el('u'); s.style.cssText = `background:${F.t[0]};mix-blend-mode:${F.t[1]};opacity:${F.t[2]}`; i.append(s); } b.dataset.filter = k; b.append(i, F.n); b.setAttribute('aria-pressed', st.filter === k); return b; })), h, r); }
    else if (tab === 'stand') { let sicher = false; const b = knopf('Abenteuer neu beginnen', () => { if (!sicher) { sicher = true; b.textContent = 'Wirklich alles löschen?'; b.classList.add('del'); return; } neuBeginn(); leib.replaceChildren(el('p', { role: 'status' }, 'Dein Abenteuer beginnt von vorn. Die gestaltete Welt bleibt, wie sie ist.')); }); leib.replaceChildren(el('p', {}, 'Dein Abenteuer wird laufend gespeichert: Figur, Inventar, Aufträge und der Ort, an dem du bist.'), el('p', {}, 'Beim Neubeginn gehen diese Dinge verloren. Alles, was du im Kreativmodus gebaut hast, bleibt erhalten.'), b); }
    else leib.replaceChildren(el('p', { id: 'emeld', role: 'status' }, wartet ? 'Drücke jetzt die neue Taste. Escape bricht ab.' : 'Klicke auf eine Taste, um sie zu ändern.'), ...AKTIONEN.map(([g, L]) => el('section', {}, el('h3', {}, g), el('dl', {}, ...L.map(([a, t]) => { const b = knopf(wartet === a ? 'Taste drücken' : tastenname(taste(a)), () => frage(a), 'etaste' + (wartet === a ? ' wartet' : '')); b.dataset.aktion = a; b.setAttribute('aria-label', `${t}: ${tastenname(taste(a))}, ändern`); return el('div', {}, el('dt', {}, t), el('dd', {}, b)); })))), el('p', {}, 'Die Pfeiltasten, die Ziffern 1 bis 9 für die Schnellleiste und Escape bleiben immer gleich.'), knopf('Standardtasten wiederherstellen', () => { setzeBelegung({}); sichere(); zeig(); $('#emeld').textContent = 'Alle Tasten sind wieder auf Standard.'; }));
    leib.scrollTop = oben;
  }
  function frage(a) { wartet = a; zeig(); horche(c => { const fertig = t => { horche(null); wartet = null; zeig(); if (t) $('#emeld').textContent = t; box.querySelector(`[data-aktion=${a}]`)?.focus(); }; if (c === 'Escape') return fertig(); if (gesperrt(c)) { $('#emeld').textContent = `Die Taste ${tastenname(c)} ist fest vergeben. Drücke eine andere.`; return; } const b = belege(a, c), N = Object.fromEntries(AKTIONEN.flatMap(g => g[1])); sichere(); fertig(b ? `Getauscht: «${N[b]}» liegt jetzt auf ${tastenname(taste(b))}.` : 'Gespeichert.'); }); }
  const auf = () => { vorher = document.activeElement; bild = schnappschuss(); box.hidden = false; document.body.classList.add('einst'); zeig(); box.focus({ preventScroll: true }); }, zu = () => { horche(null); wartet = null; box.hidden = true; document.body.classList.remove('einst'); sichere(); vorher?.focus?.(); };
  for (const b of box.querySelectorAll('[data-etab]')) b.onclick = () => { horche(null); wartet = null; tab = b.dataset.etab; zeig(); }; $('#ezu').onclick = zu; $('#ebtn').onclick = auf; box.addEventListener('pointerdown', e => { if (wartet && !e.target.closest('.etaste')) { horche(null); wartet = null; zeig(); } });
  box.addEventListener('keydown', e => { e.stopPropagation(); if (e.code === 'Escape') { e.preventDefault(); zu(); } });
  const zeile = () => { const ab = document.body.classList.contains('abenteuer'), t = c => `<b>${tastenname(taste(c)).replace(/[<&]/g, m => m === '<' ? '&lt;' : '&amp;')}</b>`, w = ['KeyW', 'KeyA', 'KeyS', 'KeyD'].map(c => tastenname(taste(c))), geh = w.every(x => x.length === 1) ? `<b>${w.join('')}</b>` : ['KeyW', 'KeyA', 'KeyS', 'KeyD'].map(t).join(' '); $('#keys').innerHTML = `${geh} gehen, ${t('KeyW')} doppelt rennen, ${t('ShiftLeft')} langsam, ${t('Space')} springen, in der Luft nochmals: gleiten, <b>Maus ziehen</b> umsehen, ${t('KeyV')} Ansicht, ${ab ? `${t('KeyJ')} Tagebuch, ${t('KeyI')} Inventar, ${t('KeyM')} Karte, ${t('KeyT')} ansprechen und eintreten, ${t('KeyG')} Glocke läuten, ${t('KeyH')} Hauptmenü` : `${t('KeyE')} Werkzeuge, ${t('KeyI')} Inventar, ${t('KeyM')} Karte, ${t('KeyN')} Bewohner, ${t('KeyT')} ansprechen und eintreten, ${t('KeyF')} Freiflug, ${t('KeyH')} Hauptmenü`}`; };
  geaendert(zeile); zeile(); wende(); return { zeile, auf, zu, state: () => st, get offen() { return !box.hidden; } };
}
