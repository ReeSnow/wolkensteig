// Geldbörse oben rechts: zeigt die Münzen, im Kreativmodus unendlich viele
export const BOERSEN = ['Samtbeutel', 'Rosentäschchen', 'Kätzchen', 'Erdbeere', 'Lederbeutel mit Zahnrad', 'Fliegenpilz'];
const LAGER = 'sindaril-boerse';
export function createBoerse({ geld, note }) {
  const b = document.querySelector('#boerse'), bild = b.querySelector('img'), z = b.querySelector('b'); let n = 0, zeigt = null, ziel = null, t = 0, ton = null; try { n = Math.min(BOERSEN.length - 1, Math.max(0, +localStorage.getItem(LAGER) || 0)); } catch {}
  const male = () => { bild.src = `bilder/boerse-${n + 1}.webp`; b.dataset.b = n + 1; }, schrift = () => { z.textContent = zeigt === Infinity ? '∞' : Math.round(zeigt).toLocaleString('de-CH'); b.setAttribute('aria-label', `Geldbörse: ${zeigt === Infinity ? 'unendlich viele' : Math.round(zeigt)} Münzen`); };
  const klimper = () => { b.classList.remove('klimper'); void b.offsetWidth; b.classList.add('klimper'); try { ton ||= new (window.AudioContext || window.webkitAudioContext)(); const s = ton.currentTime + .02; for (const [d, f] of [[0, 3136], [.07, 3951], [.16, 3520]]) { const o = ton.createOscillator(), g = ton.createGain(); o.frequency.value = f; g.gain.setValueAtTime(0, s + d); g.gain.linearRampToValueAtTime(.03, s + d + .004); g.gain.exponentialRampToValueAtTime(.0001, s + d + .28); o.connect(g).connect(ton.destination); o.start(s + d); o.stop(s + d + .3); } } catch {} };
  // Solange noch keine Börse ausgewählt ist, blättert ein Klick durch die Vorschläge
  b.onclick = () => { n = (n + 1) % BOERSEN.length; try { localStorage.setItem(LAGER, n); } catch {} male(); klimper(); note(`Geldbörse ${n + 1} von ${BOERSEN.length}: ${BOERSEN[n]}. Nochmals klicken zeigt die nächste.`); b.blur(); };
  male(); return { klimper, update(dt) { const g = geld(); if (g !== ziel) { ziel = g; if (zeigt === null || g === Infinity || zeigt === Infinity) { zeigt = g; schrift(); } else t = 0; } if (zeigt !== ziel) { t += dt; const d = ziel - zeigt, s = Math.max(1, Math.abs(d) * dt * 6); zeigt = Math.abs(d) <= s ? ziel : zeigt + Math.sign(d) * s; schrift(); } } };
}
