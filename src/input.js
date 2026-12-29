// Tastatur, Maus, Touch und Gamepad liefern alle dasselbe Eingabe-Objekt.
export function createInput(canvas, ui) {
  const keys = new Set(), out = { x: 0, y: 0, lx: 0, ly: 0, zoom: 0, run: false, jump: false, used: 'keys' };
  let jumpQ = false, padJ = false, viewQ = false, padV = false, drag = null, stick = null;
  const map = { KeyW: 'u', ArrowUp: 'u', KeyS: 'd', ArrowDown: 'd', KeyA: 'l', ArrowLeft: 'l', KeyD: 'r', ArrowRight: 'r', ShiftLeft: 'run', ShiftRight: 'run', KeyC: 'schnell' };
  addEventListener('keydown', e => { if (e.target.matches?.('input,textarea,select') || e.ctrlKey || e.metaKey) return; if (e.target.closest?.('button') && (e.code === 'Space' || e.code === 'Enter')) return; if (e.code === 'Space') { if (!e.repeat) jumpQ = true; keys.add('auf'); e.preventDefault(); } if (e.code === 'KeyF' && !e.repeat) ui.frei?.(); if (e.code === 'KeyV' && !e.repeat) viewQ = true; if (map[e.code]) { keys.add(map[e.code]); out.used = 'keys'; e.preventDefault(); } });
  addEventListener('keyup', e => keys.delete(e.code === 'Space' ? 'auf' : map[e.code])); addEventListener('blur', () => keys.clear());
  let tap = null, brush = null; canvas.addEventListener('contextmenu', e => e.preventDefault()); canvas.addEventListener('pointerdown', e => {
    if (brush === null && !e.button && ui.brush?.(e, 0)) { brush = e.pointerId; try { canvas.setPointerCapture(e.pointerId); } catch {} if (e.pointerType === 'touch') { out.used = 'touch'; ui.touch(); } return; }
    tap = { x: e.clientX, y: e.clientY, t: performance.now(), id: e.pointerId };
    if (e.pointerType === 'touch') { out.used = 'touch'; ui.touch(); }
    if (e.pointerType === 'mouse' && ui.pov() && !document.pointerLockElement) { try { canvas.requestPointerLock()?.catch?.(() => {}); } catch {} }
    try { canvas.setPointerCapture(e.pointerId); } catch {}
    if (e.pointerType === 'touch' && e.clientX < innerWidth * .45 && !stick) { stick = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0 }; ui.stick(stick); } else if (!drag) drag = { id: e.pointerId, x: e.clientX, y: e.clientY };
  });
  canvas.addEventListener('pointermove', e => {
    if (brush === e.pointerId) { ui.brush(e, 1); return; } if (e.pointerType === 'mouse' && !drag) ui.hover?.(e);
    if (stick?.id === e.pointerId) { const a = e.clientX - stick.x, b = e.clientY - stick.y, l = Math.max(1, Math.hypot(a, b) / 52); stick.dx = a / l / 52; stick.dy = b / l / 52; ui.stick(stick); }
    if (drag?.id === e.pointerId) { out.lx += (e.clientX - drag.x) * .005; out.ly += (e.clientY - drag.y) * .004; drag.x = e.clientX; drag.y = e.clientY; }
  });
  document.addEventListener('mousemove', e => { if (document.pointerLockElement === canvas) { out.lx += e.movementX * .0024; out.ly += e.movementY * .0022; drag = null; } });
  const up = e => { if (brush === e.pointerId) { brush = null; ui.brush(e, 2); return; } if (tap && e.button) tap = null; if (tap && tap.id === e.pointerId && e.type === 'pointerup' && Math.hypot(e.clientX - tap.x, e.clientY - tap.y) < 7 && performance.now() - tap.t < 450) ui.click(e.clientX, e.clientY); if (tap?.id === e.pointerId) tap = null; if (stick?.id === e.pointerId) { stick = null; ui.stick(null); } if (drag?.id === e.pointerId) drag = null; };
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
  canvas.addEventListener('wheel', e => { if (e.shiftKey && ui.wheel?.(Math.sign(e.deltaY || e.deltaX))) { e.preventDefault(); return; } out.zoom += Math.sign(e.deltaY); e.preventDefault(); }, { passive: false });
  const dz = v => Math.abs(v) < .16 ? 0 : v;
  canvas.addEventListener('pointerleave', () => ui.hover?.(null));
  return { pressJump() { jumpQ = true; }, halte(k, an) { an ? keys.add(k) : keys.delete(k); }, read(dt) {
    let x = (keys.has('r') ? 1 : 0) - (keys.has('l') ? 1 : 0), y = (keys.has('u') ? 1 : 0) - (keys.has('d') ? 1 : 0), run = keys.has('run');
    if (stick) { x += stick.dx; y -= stick.dy; run ||= Math.hypot(stick.dx, stick.dy) > .92; }
    let pad = null, padH = 0, padR = false; try { pad = [...navigator.getGamepads()].find(p => p && p.connected); } catch {}
    if (pad) { const [a = 0, b = 0, c = 0, d = 0] = pad.axes, B = i => !!pad.buttons[i]?.pressed; x += dz(a) + B(15) - B(14); y += -dz(b) + B(12) - B(13); out.lx += dz(c) * dt * 2.6; out.ly += dz(d) * dt * 1.8; padR = B(7) || B(10) || B(1); run ||= padR; padH = B(0) - B(6); if (B(0) && !padJ) jumpQ = true; padJ = B(0); if (B(3) && !padV) viewQ = true; padV = B(3); if (dz(a) || dz(b)) out.used = 'pad'; }
    const l = Math.max(1, Math.hypot(x, y)), r = { x: x / l, y: y / l, lx: out.lx, ly: out.ly, zoom: out.zoom, run, jump: jumpQ, schnell: keys.has('schnell') || padR || !!stick && Math.hypot(stick.dx, stick.dy) > .92, hoch: (keys.has('auf') ? 1 : 0) - (keys.has('ab') || keys.has('run') ? 1 : 0) + padH, view: viewQ, used: out.used, dragging: !!drag };
    out.lx = out.ly = out.zoom = 0; jumpQ = viewQ = false; return r;
  } };
}
