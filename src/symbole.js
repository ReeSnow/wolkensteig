// Die Icons der Ladenschilder, gezeichnet auf einem 48er-Raster. Farben und Scheibe kommen aus stil.css (.med)
// Klassen: a Hauptfläche, b zweite Fläche, c Akzent, d dunkel gefüllt, h Haut, l nur Linie
const I = {
menue:'<path class="b" d="M10 22h28v20H10z"/><path class="a" d="M4 24 24 6l20 18-4 3-16-14L8 27z"/><path class="c" d="M19 42V33a5 5 0 0 1 10 0v9z"/><path class="b" d="M33 8h5v9l-5-4.500z"/><path class="l" d="M15 26v5M33 26v5"/>',
ansicht:'<path class="a" d="M2 25C9 14 16 10 24 10s15 4 22 15c-7 10-14 14-22 14S9 35 2 25z"/><circle class="b" cx="24" cy="25" r="10.500"/><circle class="d" cx="24" cy="25" r="5"/><circle class="a" cx="27.500" cy="21.500" r="2"/><path class="l" d="M8 12l3 4M17 6l1.500 5M31 6l-1.500 5M40 12l-3 4"/>',
werkzeuge:'<path class="b" d="M8.500 43.500 5 40 27 18l3.500 3.500z"/><path class="a" d="M22 10.500 29 4c5 0 10 2.500 13 7l-4 1.500 4 5-6 6-14-9.500z"/><path class="c" d="M12 15c-4-1-7-4-8-10 6 1 9 4 10 8l4 4-3 3z"/><path class="b" d="M15 19l3.500-3.500L44 40l-4 4z"/>',
karte:'<path class="a" d="M4 11l13-5v31L4 42z"/><path class="b" d="M17 6l14 5v31l-14-5z"/><path class="a" d="M31 11l13-5v31l-13 5z"/><path class="l" stroke-dasharray="3 3" d="M9 33c5-9 10 1 14-8s6-6 9-8"/><path class="c" d="M37 12c3 0 5 2 5 5 0 4-5 9-5 9s-5-5-5-9c0-3 2-5 5-5z"/>',
bewohner:'<path class="c" d="M10 45c0-8 6-12 14-12s14 4 14 12z"/><circle class="h" cx="24" cy="24" r="11"/><path class="a" d="M14 17c0-8 4-12 10-12s10 4 10 12z"/><path class="a" d="M5 18.500C9 15.500 39 15.500 43 18.500c0 3-38 3-38 0z"/><path class="d" d="M19.500 24a1.500 2 0 1 0 .1 0zM28.500 24a1.500 2 0 1 0 .1 0z"/><path class="l" d="M21.500 30c1.500 1 3.500 1 5 0"/>',
freiflug:'<path class="a" d="M10 42C10 24 20 8 42 4c1 8-1 14-5 19l-6 1 4 1c-3 5-7 8-12 10l-5-1 3 2c-3 1-6 2-9 2z"/><path class="l" d="M6 45C12 32 22 18 36 10"/><path class="b" d="M42 27l5 7h-3v10h-4V34h-3z"/><path class="b" d="M7 5l5 7H9v9H5v-9H2z"/>',
zeit:'<path class="c" d="M24 3l3 6 6-3-.5 7 7-.5-3 6 6 3-6 3 3 6-7-.5.5 7-6-3-3 6-3-6-6 3 .5-7-7 .5 3-6-6-3 6-3-3-6 7 .5-.5-7 6 3z"/><circle class="a" cx="24" cy="21.500" r="9"/><path class="b" d="M4 45c2-10 12-13 20-8 8-5 18-2 20 8z"/>',
auswahl:'<path class="a" d="M18 42c-3-5-8-9-11-14-1-3 3-4 5-2l4 4V9c0-4 6-4 6 0v12c1-3 6-3 6 1 1-3 6-2 6 1 1-2 5-2 5 2 0 7-1 11-4 17z"/><path class="b" d="M16 41h20v5H16z"/><path class="l" d="M22 21v6M28 22v6M34 24v5"/>',
besen:'<path class="b" d="M38 3l5 4-18 22-5-4z"/><path class="c" d="M17 23l11 9-3 5-12-10z"/><path class="a" d="M14 27l11 9c-3 6-9 10-19 9-3-1-3-3-1-4 5-4 6-8 9-14z"/><path class="l" d="M16 33c-1 4-3 7-6 9M21 36c-1 4-3 6-6 8"/>',
zurueck:'<path class="a" d="M4 19 18 6v8c14 0 24 6 26 26-6-9-13-12-26-12v9z"/>',
truhe:'<path class="a" d="M5 22C5 11 9 7 16 7h16c7 0 11 4 11 15z"/><path class="b" d="M5 22h38v20H5z"/><path class="c" d="M19 19h10v11H19z"/><path class="d" d="M24 23a2 2 0 0 1 1 3.700V29h-2v-2.300A2 2 0 0 1 24 23z"/><path class="l" d="M12 8.500V42M36 8.500V42"/>',
notiz:'<path class="a" d="M6 9h26v33H6z"/><path class="l" d="M11 17h12M11 23h10M11 29h7"/><path class="c" d="M44 4c-11 2-20 12-22 28l3 1c4-1 8-3 10-7l-3-1c4 0 7-3 8-6l-3-1c4-2 6-8 7-14z"/><path class="l" d="M20 39c2-12 9-23 20-31"/>',
portal:'<path class="b" d="M6 44V22a18 18 0 0 1 36 0v22h-7V23a11 11 0 0 0-22 0v21z"/><path class="a" d="M13 44V23a11 11 0 0 1 22 0v21z"/><path class="l" d="M24 40c-9-4-8-17 0-17 7 0 7 10 1 10-4 0-4-5-1-5"/><path class="c" d="M24 1l3 5-3 5-3-5z"/>',
glocke:'<path class="b" d="M20 6a4 4 0 0 1 8 0v4h-8z"/><path class="a" d="M24 8c8 0 12 6 12 14 0 7 2 11 6 14v3H6v-3c4-3 6-7 6-14 0-8 4-14 12-14z"/><path class="c" d="M6 35h36v4H6z"/><path class="b" d="M19 39h10a5 5 0 0 1-10 0z"/><path class="l" d="M17 20c0-4 2-7 5-8M2 14c0-4 2-7 4-9M46 14c0-4-2-7-4-9"/>',
pfeil:'<path class="c" d="M24 3 42 25H31v19H17V25H6z"/><path class="l" d="M24 11v27"/>',
treppe:'<path class="a" d="M4 43V34h10v-9h10v-9h10V7h10v36z"/><path class="l" d="M4 34h10M14 25h10M24 16h10M34 7h10"/>',
lift:'<path class="b" d="M9 18h30v26H9z"/><path class="a" d="M14 22h20v18H14z"/><path class="l" d="M24 2v16M9 18l15-8 15 8"/><path class="c" d="m24 24 6 7H18zM18 33h12l-6 6z"/>',
tuer:'<path class="b" d="M8 44V20C8 9 15 4 24 4s16 5 16 16v24z"/><path class="a" d="M14 44V21c0-8 4-11 10-11s10 3 10 11v23z"/><path class="l" d="M24 10v34M14 26h20"/><circle class="c" cx="30" cy="32" r="2.500"/>',
rede:'<path class="a" d="M4 8h32v20H18l-9 8v-8H4z"/><path class="l" d="M10 15h20M10 21h13"/><path class="c" d="M34 45c-9-5-10-12-5-13 3-.5 5 3 5 3s2-3.500 5-3c5 1 4 8-5 13z"/>',
kleid:'<path class="l" d="M24 12V8a3.500 3.500 0 1 1 3-3"/><path class="a" d="M17 12h14l-2 11 11 20H8l11-20z"/><path class="c" d="M18 22h12v4H18z"/><path class="l" d="M18 31l-3 12M24 31v12M30 31l3 12"/>',
schere:'<path class="a" d="M9 4 28 30l-4 4L7 9z"/><path class="b" d="M39 4 20 30l4 4L41 9z"/><circle class="c" cx="15" cy="38" r="7"/><circle class="c" cx="33" cy="38" r="7"/><circle class="d" cx="15" cy="38" r="3"/><circle class="d" cx="33" cy="38" r="3"/>',
torte:'<path class="b" d="M10 26h28l-4 18H14z"/><path class="a" d="M7 27c-2-5 2-9 6-9 0-6 6-9 11-9s11 3 11 9c4 0 8 4 6 9z"/><circle class="c" cx="24" cy="8" r="5"/><path class="l" d="M18 28l2 16M24 28v16M30 28l-2 16"/>',
rad:'<path class="a" d="M21 3h6l1 6 4 1.700 5-3.500 4 4.200-3.500 5L39.300 21l6 1v5l-6 1.200-1.700 4 3.400 5-4 4-5-3.400-4 1.700-1 5.500h-6l-1-5.500-4-1.700-5 3.400-4-4 3.400-5-1.700-4-6-1.200v-5l6-1 1.700-4.600-3.400-5 4-4.200 5 3.500L20 9z"/><circle class="b" cx="24" cy="24" r="10"/><circle class="c" cx="24" cy="24" r="4.500"/>',
};
export const med = n => `<span class="med" aria-hidden="true"><svg viewBox="0 0 48 48">${I[n]}</svg></span>`;
// setzt die Icons in alle Elemente mit data-ic
export function symbole(wo = document) { for (const e of wo.querySelectorAll('[data-ic]')) { e.insertAdjacentHTML('afterbegin', med(e.dataset.ic)); e.removeAttribute('data-ic'); } }
