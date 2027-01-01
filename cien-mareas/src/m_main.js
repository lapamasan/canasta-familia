// ===== CIEN MAREAS — bucle principal y entrada =====
let lastTs = 0, rightG = null, HUD_DT = 0.016;
function update(dt) {
  const tl = W.trace[W.trace.length - 1]; if (!tl || W.t - tl.t >= 0.033) { W.trace.push({ t: W.t, x: P.x, y: P.y }); if (W.trace.length > 400) W.trace.splice(0, 100); }
  for (let i = W.later.length - 1; i >= 0; i--) { const l = W.later[i]; if (l.at <= W.t) { W.later.splice(i, 1); l.fn(); } }
  updRound(dt);
  if (STATE !== 'play') return;
  updSpawns(); updPlayer(dt); updEnemies(dt); updShots(dt); updEBul(dt); updHaz(dt); updTrails(dt); updMines(dt);
  if (INPUT.dashReq) { const d = INPUT.dashReq; INPUT.dashReq = null; tryDash(d.x, d.y); }
}
function frame(ts) {
  requestAnimationFrame(frame);
  let dt = Math.min(0.05, (ts - lastTs) / 1000 || 0.016); lastTs = ts; HUD_DT = dt;
  if (W && (STATE === 'play' || STATE === 'dead' || STATE === 'pause')) {
    if (STATE === 'play') { const steps = dt > 0.034 ? 2 : 1; for (let i = 0; i < steps; i++) update(dt / steps); }
    drawWorld(STATE === 'pause' ? 0 : dt);
    if (STATE === 'play' || STATE === 'pause') drawHUD();
  } else drawBackdrop(dt);
}
// fondo animado de los menús: mar nocturno, faro y su haz
function drawBackdrop(dt) {
  TIME += dt; ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  const g = ctx.createLinearGradient(0, 0, 0, VH); g.addColorStop(0, '#050d1c'); g.addColorStop(0.55, '#0b2233'); g.addColorStop(1, '#0d3346'); ctx.fillStyle = g; ctx.fillRect(0, 0, VW, VH);
  for (let i = 0; i < 70; i++) { const x = (i * 97.3) % VW, y = (i * 41.7) % (VH * 0.5); ctx.fillStyle = `rgba(255,255,255,${0.2 + 0.3 * Math.abs(Math.sin(TIME * 0.7 + i))})`; ctx.fillRect(x, y, 1.6, 1.6); }
  const hz = VH * 0.62;
  ctx.fillStyle = '#081a28'; ctx.fillRect(0, hz, VW, VH - hz);
  for (let k = 0; k < 14; k++) { const y = hz + k * k * 2.2 + 4; ctx.strokeStyle = `rgba(120,200,230,${0.06 + k * 0.01})`; ctx.lineWidth = 1 + k * 0.15; ctx.beginPath(); for (let x = 0; x <= VW; x += 12) ctx.lineTo(x, y + Math.sin(x * 0.02 + TIME * (1 + k * 0.1) + k) * (2 + k * 0.5)); ctx.stroke(); }
  // faro
  const fx = VW * 0.8, fy = hz;
  ctx.fillStyle = '#10202c'; ctx.beginPath(); ctx.moveTo(fx - 90, fy + 8); ctx.quadraticCurveTo(fx, fy - 20, fx + 110, fy + 8); ctx.fill();
  ctx.fillStyle = '#d8d0c0'; ctx.beginPath(); ctx.moveTo(fx - 18, fy); ctx.lineTo(fx - 11, fy - 150); ctx.lineTo(fx + 11, fy - 150); ctx.lineTo(fx + 18, fy); ctx.fill();
  ctx.fillStyle = '#c0403a'; for (let i = 0; i < 3; i++) { const y0 = fy - 30 - i * 42; ctx.beginPath(); ctx.moveTo(fx - 17 + i * 2.2, y0); ctx.lineTo(fx - 15 + i * 2.2, y0 - 18); ctx.lineTo(fx + 15 - i * 2.2, y0 - 18); ctx.lineTo(fx + 17 - i * 2.2, y0); ctx.fill(); }
  ctx.fillStyle = '#2a2a30'; ctx.fillRect(fx - 16, fy - 168, 32, 18); ctx.fillStyle = '#ffe27a'; ctx.fillRect(fx - 10, fy - 166, 20, 14);
  ctx.globalCompositeOperation = 'lighter';
  const a = TIME * 0.6; const bx = fx, by = fy - 159;
  for (const s of [1, -1]) { const aa = a + (s < 0 ? Math.PI : 0); const len = VW * 1.2; const gg = ctx.createRadialGradient(bx, by, 0, bx, by, len); gg.addColorStop(0, 'rgba(255,230,150,0.35)'); gg.addColorStop(1, 'rgba(255,230,150,0)'); ctx.fillStyle = gg; ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx + Math.cos(aa - 0.09) * len, by + Math.sin(aa - 0.09) * len * 0.35); ctx.lineTo(bx + Math.cos(aa + 0.09) * len, by + Math.sin(aa + 0.09) * len * 0.35); ctx.fill(); }
  const gl = ctx.createRadialGradient(bx, by, 0, bx, by, 60); gl.addColorStop(0, 'rgba(255,240,180,0.9)'); gl.addColorStop(1, 'rgba(255,240,180,0)'); ctx.fillStyle = gl; ctx.fillRect(bx - 60, by - 60, 120, 120);
  ctx.globalCompositeOperation = 'source-over';
  // siluetas de la marea
  for (let i = 0; i < 7; i++) { const x = (i * 173 + TIME * 8) % (VW + 80) - 40, y = hz + 20 + (i % 3) * 18; ctx.fillStyle = 'rgba(30,90,100,0.6)'; ctx.beginPath(); ctx.arc(x, y + Math.sin(TIME * 2 + i) * 3, 9 + (i % 3) * 3, Math.PI, 0); ctx.fill(); ctx.fillStyle = 'rgba(200,255,240,0.7)'; ctx.fillRect(x - 4, y - 4 + Math.sin(TIME * 2 + i) * 3, 2, 2); ctx.fillRect(x + 2, y - 4 + Math.sin(TIME * 2 + i) * 3, 2, 2); }
}

// ---------- entrada ----------
function toWorld(px, py) { return { x: (px - VW / 2) / PPM + CAM.x, y: (py - VH / 2) / PPM + CAM.y }; }
function tapAt(px, py) {
  const w = toWorld(px, py); let best = null, bd = 1.3;
  for (const e of W.en) { if (e.dead || !targetable(e)) continue; const d = Math.hypot(e.x - w.x, e.y - w.y) - e.r; if (d < bd) { bd = d; best = e; } }
  if (best) { P.lock = best; P.lockT = 0; SFX.play('tap'); W.fx.push({ k: 'ringfx', x: best.x, y: best.y, r: best.r * 2, t: 0, life: 0.3, col: '#ff5a5a' }); }
  else if (P.lock) { P.lock = null; P.lockT = 0; W.fx.push({ k: 'ringfx', x: w.x, y: w.y, r: 0.6, t: 0, life: 0.3, col: '#ffffff' }); }
}
function setupInput() {
  const el = cv;
  el.addEventListener('pointerdown', e => {
    SFX.init();
    if (!W || STATE !== 'play') return;
    e.preventDefault();
    const x = e.clientX, y = e.clientY;
    const pb = pauseBtn(); if (Math.hypot(x - pb.x, y - pb.y) < pb.r + 14) { UI.pause(); return; }
    const db = dashBtn(); if (Math.hypot(x - db.x, y - db.y) < db.r + 16) { const m = INPUT.move(); INPUT.dashReq = { x: m.x, y: m.y }; return; }
    if (e.pointerType === 'mouse') { tapAt(x, y); return; }
    if (x < VW * 0.5 && !INPUT.joy.active) { const j = INPUT.joy; j.active = true; j.id = e.pointerId; j.bx = x; j.by = y; j.x = x; j.y = y; return; }
    rightG = { id: e.pointerId, x, y, t: performance.now() };
  }, { passive: false });
  el.addEventListener('pointermove', e => {
    const j = INPUT.joy;
    if (j.active && e.pointerId === j.id) { j.x = e.clientX; j.y = e.clientY; const dx = j.x - j.bx, dy = j.y - j.by, l = Math.hypot(dx, dy); if (l > 70) { j.bx = j.x - dx / l * 70; j.by = j.y - dy / l * 70; } }
    if (rightG && e.pointerId === rightG.id) { const dx = e.clientX - rightG.x, dy = e.clientY - rightG.y; if (Math.hypot(dx, dy) > 38 && !rightG.used) { rightG.used = true; INPUT.dashReq = { x: dx, y: dy }; } }
  });
  const up = e => {
    const j = INPUT.joy; if (j.active && e.pointerId === j.id) { j.active = false; j.id = null; }
    if (rightG && e.pointerId === rightG.id) { if (!rightG.used && W && STATE === 'play') tapAt(rightG.x, rightG.y); rightG = null; }
  };
  el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
  window.addEventListener('keydown', e => {
    INPUT.keys[e.code] = true;
    if (STATE === 'play') { if (e.code === 'Space' || e.code === 'ShiftLeft' || e.code === 'KeyK') { e.preventDefault(); const m = INPUT.move(); INPUT.dashReq = { x: m.x, y: m.y }; } if (e.code === 'Escape' || e.code === 'KeyP') UI.pause(); }
    else if (STATE === 'pause' && (e.code === 'Escape' || e.code === 'KeyP')) { UI.hide(); STATE = 'play'; }
    else { const k = { Digit1: 0, Digit2: 1, Digit3: 2 }[e.code]; if (k !== undefined) { const b = document.querySelectorAll('.pick')[k]; if (b) b.click(); } if (e.code === 'Enter') { const b = document.querySelector('.big'); if (b) b.click(); } }
  });
  window.addEventListener('keyup', e => { INPUT.keys[e.code] = false; });
  window.addEventListener('blur', () => { INPUT.reset(); if (STATE === 'play') UI.pause(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { if (STATE === 'play') UI.pause(); if (SFX.ctx) SFX.ctx.suspend(); } else if (SFX.ctx) SFX.ctx.resume(); });
  document.addEventListener('gesturestart', e => e.preventDefault());
  document.addEventListener('touchend', () => SFX.init(), { passive: true });
  document.addEventListener('click', () => SFX.init());
  document.addEventListener('touchmove', e => { if (e.target === cv) e.preventDefault(); }, { passive: false });
}
function checkOrient() { const p = window.innerHeight > window.innerWidth * 1.05; $('rot').style.display = p ? 'flex' : 'none'; if (p && STATE === 'play') UI.pause(); }
window.addEventListener('load', () => {
  cv = $('cv'); ctx = cv.getContext('2d');
  readSafe(); resize(); setupInput(); checkOrient();
  window.addEventListener('resize', () => { readSafe(); resize(); checkOrient(); });
  window.addEventListener('orientationchange', () => setTimeout(() => { readSafe(); resize(); checkOrient(); }, 250));
  try { if (screen.orientation && screen.orientation.lock) screen.orientation.lock('landscape').catch(() => { }); } catch (e) { }
  UI.title();
  requestAnimationFrame(frame);
  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => { });
});
