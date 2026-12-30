// Bewohner auf Reisen: Liftgäste fahren mit den Windliften, Schiffsgäste steigen auf Luftschiffe und Ballone und fliegen zwischen den Anlegestellen.
const ang = a => Math.atan2(Math.sin(a), Math.cos(a)), zz = (a, b) => a + Math.random() * (b - a), aus = L => L[Math.floor(Math.random() * L.length)];
export function createReisende({ folk, lifts, reise, ships, begehbar, groundAt, wandern, cam, P, figur, gibts }) {
  // Einen Schritt auf (x, z) zu; true, wenn angekommen
  function geh(f, x, z, dt, y) { const q = f.g.position, dx = x - q.x, dz = z - q.z, d = Math.hypot(dx, dz), v = f.v || 1.1; if (d > .08) { const dr = ang(Math.atan2(dx, dz) - f.g.rotation.y); f.g.rotation.y += dr * (1 - Math.exp(-dt * 7)); const s = Math.min(d, v * dt * Math.max(.2, Math.cos(Math.min(1.4, Math.abs(dr))))); q.x += dx / d * s; q.z += dz / d * s; } q.y = y ?? groundAt(q.x, q.z, q.y + .6); f.g.anim(dt, d > .08 ? v * 1.6 : 0); return d <= .14; }
  const steh = (f, dt, blick) => { if (blick !== undefined) f.g.rotation.y += ang(blick - f.g.rotation.y) * (1 - Math.exp(-dt * 4)); f.g.anim(dt, 0); }, sicht = (f, w) => { const q = f.g.position, c = cam.position; f.g.visible = Math.hypot(q.x - c.x, q.z - c.z) < w; };
  // ---- Lifte: Zugang unten und oben suchen
  const schacht = lifts.map(l => { const n = [Math.sin(l.ry), Math.cos(l.ry)], pt = (s, d) => [l.x + n[0] * s * d, l.z + n[1] * s * d], seite = (y, lang) => { let b = null; for (const s of [1, -1]) { let h = y, d = 2.7, gut = 0; for (; d < lang; d += .4) { const g = begehbar(...pt(s, d), h); if (g === null) break; h = g; gut = d; } if (gut > 3.4 && (!b || gut > b.gut + 1)) b = { s, gut, y: h }; } if (!b) return null; const [wx, wz] = pt(b.s, 2.75), e = b.gut > 7 ? b.gut - 1.5 : b.gut, [ex, ez] = pt(b.s, e); return { s: b.s, gut: b.gut, wx, wz, ex, ez, y: groundAt(ex, ez, y + .8), blick: Math.atan2(-n[0] * b.s, -n[1] * b.s) }; }; return { l, n, unten: seite(l.y0, 7), oben: seite(l.y1, 15) }; }).filter(s => s.unten && s.oben);
  const hoehe = (q, l, wo) => { const d = Math.hypot(q.x - l.x, q.z - l.z); return d < 3.4 && wo === 'oben' ? l.y1 : d < 1.9 ? l.d.y : undefined; };   // Spalt zwischen Steg und Kabine überbrücken
  function liftgast(f, dt) {
    const r = f.gast, S = schacht[r.i % schacht.length], q = f.g.position; if (!S) return; const l = S.l; r.s ||= 'neu'; r.quer ??= zz(-.75, .75); r.tief ??= zz(-.5, .5); const O = S[r.wo ||= r.i % 2 ? 'oben' : 'unten'], K = () => [l.x + S.n[1] * r.quer + S.n[0] * r.tief, l.z - S.n[0] * r.quer + S.n[1] * r.tief];
    sicht(f, 150); r.t = (r.t ?? 0) - dt;
    if (r.s === 'neu') { f.frei = { x: O.ex, y: O.y, z: O.ez, r: 4.5 }; f.neu = 1; r.s = 'runde'; r.t = zz(2, 18); wandern(f, dt); return; }
    if (r.s === 'runde') { wandern(f, dt); if (r.t < 0 && !f.ziel) { let y = q.y, ok = 1; const D = Math.hypot(O.ex - q.x, O.ez - q.z); for (let d = .4; d < D; d += .4) { y = begehbar(q.x + (O.ex - q.x) * d / D, q.z + (O.ez - q.z) * d / D, y); if (y === null) { ok = 0; break; } } if (ok || r.t < -14) { r.s = 'hin'; f.frei = null; } } return; }
    if (r.s === 'hin') { if (geh(f, O.ex, O.ez, dt)) r.s = 'vor'; return; }
    if (r.s === 'vor') { if (geh(f, O.wx + S.n[1] * r.quer, O.wz - S.n[0] * r.quer, dt, hoehe(q, l, r.wo))) r.s = 'warten'; return; }
    if (r.s === 'warten') { steh(f, dt, O.blick); if (l.wo === r.wo && l.rest > 3.2) r.s = 'ein'; return; }
    if (r.s === 'ein') { if (geh(f, ...K(), dt, hoehe(q, l, r.wo))) { r.s = 'fahrt'; r.von = r.wo; } else if (l.wo !== r.wo && Math.hypot(q.x - l.x, q.z - l.z) < 1.8) { r.s = 'fahrt'; r.von = r.wo; } else if (l.wo !== r.wo) r.s = 'vor'; return; }
    if (r.s === 'fahrt') { q.y = l.d.y; const zu = r.von === 'unten' ? 'oben' : 'unten'; steh(f, dt, S[zu].blick + Math.PI); if (l.wo === zu) { r.wo = zu; r.s = 'aus'; } return; }
    if (r.s === 'aus') { if (geh(f, O.wx + S.n[1] * r.quer * .6, O.wz - S.n[0] * r.quer * .6, dt, hoehe(q, l, r.wo))) r.s = 'weg'; return; }
    if (r.s === 'weg' && geh(f, O.ex, O.ez, dt, r.wo === 'oben' ? hoehe(q, l, r.wo) : undefined)) { f.frei = { x: O.ex, y: O.y, z: O.ez, r: 4.5 }; f.ziel = null; f.rast = .5; r.s = 'runde'; r.t = zz(10, 30); r.quer = zz(-.75, .75); }
  }
  // ---- Luftschiffe und Ballone: zwei Anlegestellen tauschen ihre Fahrzeuge
  const am = (d, u, w) => [d.x - d.f[0] * u + d.f[1] * w, d.z - d.f[1] * u - d.f[0] * w], orte = reise.docks.filter(d => [1, 3.5, 6, 8].every(u => Math.abs(groundAt(...am(d, u, 0), d.y + .6) - d.y) < .35)); let runden = [], pause = 4;
  const los = f => { const r = f.gast; r.s = 'steg'; r.zu = null; r.t = zz(0, 3); }, leute = d => folk.filter(f => f.gast?.art === 'schiff' && f.gast.d === d && f.gast.s === 'steg' && gibts(f));
  function neueRunde() {
    const belegt = d => !d.v || runden.some(r => r.A === d || r.B === d) || reise.flug && (reise.flug.A === d || reise.flug.B === d) || reise.aufDeck() === d, L = orte.filter(d => !belegt(d)), M = L.filter(d => leute(d).length); if (!M.length || L.length < 2) return;
    const nah = d => Math.hypot(d.x - P.x, d.y - P.y, d.z - P.z), A = Math.random() < .5 ? M.sort((a, b) => nah(a) - nah(b))[0] : aus(M), B = aus(L.filter(d => d !== A)), G = [...leute(A).slice(0, 3), ...leute(B).slice(0, 3)]; for (const f of G) { f.gast.s = 'an'; f.gast.k = 0; } runden.push({ A, B, G, t: 0 });
  }
  const zurueck = (f, d) => { const [x, z] = am(d, zz(2, 6), zz(-.6, .6)); f.gast.d = d; f.g.position.set(x, d.y + .1, z); los(f); };
  function raeume(...D) { runden = runden.filter(r => { if (!D.includes(r.A) && !D.includes(r.B)) return true; if (r.F) { for (const q of r.F) reise.beende(q); for (const f of r.G) if (f.gast) zurueck(f, f.gast.v === r.F[0].v ? r.B : r.A); } else for (const f of r.G) if (f.gast && f.gast.s !== 'steg') zurueck(f, f.gast.d); return false; }); }
  function fahrten(dt) {
    pause -= dt; if (pause < 0) { pause = zz(7, 16); if (runden.length < 2) neueRunde(); }
    for (const r of [...runden]) { r.t += dt; r.G = r.G.filter(f => f.gast && folk.includes(f)); if (!r.F) { const da = r.G.filter(f => f.gast.s === 'bord'), auf = reise.aufDeck(); if (r.t > 60 || !r.G.length) { raeume(r.A); continue; } if (r.A.v && r.B.v && auf !== r.A && auf !== r.B && r.t > 6 && (da.length === r.G.length || r.t > 34 && da.length)) { for (const f of r.G) if (!da.includes(f)) zurueck(f, f.gast.d); r.G = da; r.F = reise.tausche(r.A, r.B); for (const f of da) f.gast.s = 'flug'; } }
      else { let fertig = true; for (const q of r.F) if (!reise.fahrt(q, dt)) fertig = false; for (const f of r.G) { const q = r.F.find(q => q.v === f.gast.v); if (q?.da && f.gast.s === 'flug') { f.gast.d = q.B; f.gast.s = 'ab'; f.gast.k = 0; } } if (fertig) runden = runden.filter(x => x !== r); } }
  }
  function schiffsgast(f, dt) {
    const r = f.gast, q = f.g.position; r.s ||= 'neu'; if (!orte.length) return; if (r.s === 'neu') return zurueck(f, orte[r.i * 7 % orte.length]); const d = r.d, v = r.v, w = r.s; sicht(f, w === 'flug' ? 260 : 150);
    if (w === 'steg') { r.t -= dt; if (r.zu) { if (geh(f, ...r.zu, dt)) { r.zu = null; r.t = zz(2, 7); r.blick = zz(-1, 1) + d.ry; } } else { steh(f, dt, r.blick ?? d.ry); if (r.t < 0) r.zu = am(d, zz(1.8, 7.5), zz(-.8, .8)); } return; }
    if (w === 'an') { r.v = d.v; if (!d.v) return los(f); const [hw, z0, z1] = d.v.g.plan.deck; r.l ||= reise.enge(d.v, [hw * zz(-.5, .25), zz(z0 * .5, z1 * .5)]); const W = [am(d, .7, 0), reise.welt(d.v, hw * .62, 0), reise.welt(d.v, ...r.l)]; if (geh(f, ...W[r.k], dt, r.k ? d.y + .1 : undefined) && ++r.k > 2) { r.s = 'bord'; r.w = zz(-2.6, -.5); } return; }
    if (w === 'bord' || w === 'flug') { const [x, z] = reise.welt(v, ...r.l), y = v.g.position.y + v.g.plan.deck[3] * reise.kf(v), rot = v.g.rotation.y; q.set(x, y, z); r.rot ??= f.g.rotation.y - rot; r.rot += ang(r.w - r.rot) * (1 - Math.exp(-dt * 3)); f.g.rotation.y = rot + r.rot; f.g.anim(dt, 0, 0, w === 'flug' && Math.hypot(x - P.x, y - P.y, z - P.z) < 26); return; }
    if (w === 'ab') { r.rot = undefined; const [hw] = v.g.plan.deck; if (d.v !== v) { r.l = null; return zurueck(f, d); } const W = [reise.welt(v, hw * .62, 0), am(d, 1, 0), am(d, 4, 0)]; if (geh(f, ...W[r.k], dt, r.k < 2 ? d.y + .1 : undefined) && ++r.k > 2) { r.l = null; los(f); } }
  }
  // ---- Fahrgäste auf den Schiffen, die ständig um den Berg kreisen
  const deckgaeste = ships.flatMap((s, i) => { const p = s.g.plan; if (!p?.deck || i % 3 === 2) return []; const k = s.g.scale.x, [hw, z0, z1, dy] = p.deck; return [0, 1].map(j => { const l = reise.enge({ g: s.g, k }, [hw * (j ? .5 : -.45), (z0 + z1) / 2 + (z1 - z0) * (j ? .2 : -.12)]), g = figur(i * 2 + j); s.g.add(g); g.scale.setScalar(1 / k); g.position.set(l[0], dy, l[1]); g.rotation.y = j ? 1.2 : -1.4; return { g, s }; }); }); let zaehl = 0;
  function update(dt) { fahrten(dt); const e = deckgaeste[zaehl++ % deckgaeste.length]; if (e) { const c = e.s.g.position.distanceTo(cam.position); e.g.visible = c < 190; e.g.stufe(c < 60 ? 1 : 2); } for (const x of deckgaeste) if (x.g.visible) { const c = x.s.g.position.distanceTo(cam.position); if (c < 60) x.g.anim(dt, 0, 0, Math.hypot(x.s.g.position.x - P.x, x.s.g.position.y - P.y, x.s.g.position.z - P.z) < 34); } }
  return { schritt: (f, dt) => f.gast.art === 'lift' ? liftgast(f, dt) : schiffsgast(f, dt), fest: f => !['steg', 'runde', undefined].includes(f.gast.s), update, raeume, get runden() { return runden; }, orte, schacht };
}
