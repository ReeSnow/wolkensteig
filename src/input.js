// Tastatur, Maus und Touch liefern alle dasselbe Eingabe-Objekt.
// Umschalt oder C = langsam und runter, Leertaste = hoch, doppelt = schneller Flug, W doppelt = rennen, Strg bleibt frei, Rechtsklick = Escape, rechts ziehen = umsehen, Mausrad = drehen oder zoomen
export function createInput(canvas, ui) {
  const keys = new Set(), out = { x: 0, y: 0, lx: 0, ly: 0, zoom: 0, run: false, jump: false, used: 'keys' };
  let jumpQ = false, viewQ = false, rad = 0, renn = false, tipp = {}, drag = null, stick = null;
  const map = { KeyW: 'u', ArrowUp: 'u', KeyS: 'd', ArrowDown: 'd', KeyA: 'l', ArrowLeft: 'l', KeyD: 'r', ArrowRight: 'r', ShiftLeft: 'ab', ShiftRight: 'ab', KeyC: 'ab' };
  const doppelt = k => { const t = performance.now(), d = t - (tipp[k] ?? -1e9) < 320; tipp[k] = d ? -1e9 : t; return d; };
  addEventListener('keydown', e => { if (e.target.matches?.('input:not([type=range]),textarea,select') || e.ctrlKey || e.metaKey) return; if (e.target.closest?.('button') && (e.code === 'Space' || e.code === 'Enter')) return; if (e.code === 'AltLeft') e.preventDefault(); if (e.code === 'Space') { if (!e.repeat) { jumpQ = true; if (doppelt('auf')) ui.turbo?.(); } keys.add('auf'); out.used = 'keys'; e.preventDefault(); } if (!e.repeat) { if (e.code === 'KeyF') ui.frei?.(); if (e.code === 'KeyV') viewQ = true; if (map[e.code] === 'u' && doppelt('u')) renn = true; } if ((e.key === '+' || e.key === '-') && ui.zoom()) out.zoom += e.key === '+' ? -1 : 1; if (map[e.code]) { keys.add(map[e.code]); out.used = 'keys'; e.preventDefault(); } });
  const escape = () => { if (document.pointerLockElement) document.exitPointerLock(); document.body.dispatchEvent(new KeyboardEvent('keydown', { code: 'Escape', key: 'Escape', bubbles: true })); };
  document.addEventListener('contextmenu', e => { if (e.target === canvas || e.defaultPrevented || e.pointerType === 'touch' || e.target.matches?.('input,textarea')) return; e.preventDefault(); escape(); });
  addEventListener('keyup', e => { const k = e.code === 'Space' ? 'auf' : map[e.code]; keys.delete(k); if (k === 'u') renn = false; }); addEventListener('blur', () => { keys.clear(); renn = false; });
  let tap = null, brush = null; canvas.addEventListener('contextmenu', e => e.preventDefault()); canvas.addEventListener('mousedown', e => { if (e.button === 1) e.preventDefault(); }); canvas.addEventListener('pointerdown', e => {
    if (brush === null && !e.button && ui.brush?.(e, 0)) { brush = e.pointerId; try { canvas.setPointerCapture(e.pointerId); } catch {} if (e.pointerType === 'touch') { out.used = 'touch'; ui.touch(); } return; }
    tap = { x: e.clientX, y: e.clientY, t: performance.now(), id: e.pointerId };
    if (e.pointerType === 'touch') { out.used = 'touch'; ui.touch(); }
    if (e.pointerType === 'mouse' && !e.button && ui.pov() && !document.pointerLockElement) { try { canvas.requestPointerLock()?.catch?.(() => {}); } catch {} }
    try { canvas.setPointerCapture(e.pointerId); } catch {}
    if (e.pointerType === 'touch' && e.clientX < innerWidth * .45 && !stick) { stick = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0 }; ui.stick(stick); } else if (!drag) drag = { id: e.pointerId, x: e.clientX, y: e.clientY };
  });
  canvas.addEventListener('pointermove', e => {
    if (brush === e.pointerId) { ui.brush(e, 1); return; } if (e.pointerType === 'mouse' && !drag) ui.hover?.(e);
    if (stick?.id === e.pointerId) { const a = e.clientX - stick.x, b = e.clientY - stick.y, l = Math.max(1, Math.hypot(a, b) / 52); stick.dx = a / l / 52; stick.dy = b / l / 52; ui.stick(stick); }
    if (drag?.id === e.pointerId) { out.lx += (e.clientX - drag.x) * .005; out.ly += (e.clientY - drag.y) * .004; drag.x = e.clientX; drag.y = e.clientY; }
  });
  document.addEventListener('mousemove', e => { if (document.pointerLockElement === canvas) { out.lx += e.movementX * .0024; out.ly += e.movementY * .0022; drag = null; } });
  const up = e => { if (brush === e.pointerId) { brush = null; ui.brush(e, 2); return; } if (tap && e.button) { if (e.button === 2 && e.type === 'pointerup' && Math.hypot(e.clientX - tap.x, e.clientY - tap.y) < 7) escape(); tap = null; } if (tap && tap.id === e.pointerId && e.type === 'pointerup' && Math.hypot(e.clientX - tap.x, e.clientY - tap.y) < 7 && performance.now() - tap.t < 450) ui.click(e.clientX, e.clientY); if (tap?.id === e.pointerId) tap = null; if (stick?.id === e.pointerId) { stick = null; ui.stick(null); } if (drag?.id === e.pointerId) drag = null; };
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
  canvas.addEventListener('wheel', e => { e.preventDefault(); const d = (e.deltaY || e.deltaX) * (e.deltaMode ? 33 : 1), n = Math.sign(d); if (!d) return; if (ui.wheel?.(0, e.altKey)) { rad = Math.sign(rad) === n ? rad + d : d; if (Math.abs(rad) >= 50) { rad = 0; ui.wheel(n, e.altKey); } return; } if (!e.altKey) out.zoom += n; }, { passive: false });
  canvas.addEventListener('pointerleave', () => ui.hover?.(null));
  return { pressJump() { jumpQ = true; }, halte(k, an) { an ? keys.add(k) : keys.delete(k); }, read(dt) {
    let x = (keys.has('r') ? 1 : 0) - (keys.has('l') ? 1 : 0), y = (keys.has('u') ? 1 : 0) - (keys.has('d') ? 1 : 0), langsam = keys.has('ab'), run = renn && !langsam;
    if (stick) { x += stick.dx; y -= stick.dy; run ||= Math.hypot(stick.dx, stick.dy) > .92; }
    const l = Math.max(1, Math.hypot(x, y)), r = { x: x / l, y: y / l, lx: out.lx, ly: out.ly, zoom: out.zoom, run, jump: jumpQ, langsam, schnell: run || !!stick && Math.hypot(stick.dx, stick.dy) > .92, hoch: (keys.has('auf') ? 1 : 0) - (keys.has('ab') ? 1 : 0), view: viewQ, used: out.used, dragging: !!drag };
    out.lx = out.ly = out.zoom = 0; jumpQ = viewQ = false; return r;
  } };
}
