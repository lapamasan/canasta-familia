// ===== CIEN MAREAS — jefes y minijefes =====
const LDMG = e => 10 * W.sc.dmg, HDMG = e => 18 * W.sc.dmg, ADMG = e => 14 * W.sc.dmg;
const aimAt = e => Math.atan2(P.y - e.y, P.x - e.x);
const hz = h => { h.t = 0; if (h.tele === undefined) h.tele = 1; if (!h.src) h.src = 'boss'; W.haz.push(h); return h; };
function bmsg(s) { W.fx.push({ k: 'msg', s, t: 0, life: 1.6 }); }
function later(dt, fn) { W.later.push({ at: W.t + dt, fn }); }

function spawnBoss(r) {
  const B = BOSSES[r.n];
  const hp = r.bhp * (1 + 0.35 * RUN.endless);
  const e = { isBoss: true, type: 'boss', name: r.name, d: { col: B.col }, B, x: ARENA_W / 2, y: 4.3, vx: 0, vy: 0, r: B.r, hp, maxHp: hp, dmg: LDMG(), face: Math.PI / 2, phase: 0,
    atkT: 2.4, atkI: 0, busy: 0, weakT: 0, flash: 0, age: 0, enter: 0, stun: 0, slowT: 0, slowV: 0, reveal: 0, ccd: 0, hitT: 0, hitN: 0, noHeal: 0, burn: 0, temp: 0, elite: true,
    id: Math.random(), mark: 0, front: B.front || 0, gapA: Math.PI / 2, crossA: 0, parts: [], cut: [], mode: null };
  W.boss = e; W.en.push(e); W.later = W.later || [];
  if (r.waves[0]) queueWave(r.waves[0].who, 3);
  if (B.parts0) makeParts(e, B.parts0);
  if (B.shape === 'train') { e.y = 2; e.x = 2; e.orbitI = 0; e.stopT = 8; }
  if (B.shape === 'wall') { W.wall = 3.6; e.y = 1.8; e.invulBase = true; }
  if (B.shape === 'mirror') { e.x = P.x; e.y = P.y - 3; e.r = 0.45; }
  if (B.shape === 'heart') { e.invul = true; e.y = ARENA_H / 2; }
  if (B.shape === 'eye' || B.shape === 'sun' || B.shape === 'dynamo' || B.shape === 'bell') e.y = ARENA_H * 0.42;
  W.trace = [];
  W.bossIntro = { t: 0, name: r.name, kind: r.type === 'JEFE' ? 'JEFE' : 'MINIJEFE', d: r.waves[0] ? r.waves[0].d : '' };
}

function makeParts(e, spec) {
  const B = e.B;
  for (let i = 0; i < spec.n; i++) {
    let x, y;
    if (spec.fx === 'gate') { x = ARENA_W * (0.25 + 0.25 * i); y = 3.3; }
    else if (spec.fx === 'anchor') { const pts = [[5, ARENA_H / 2], [ARENA_W - 5, ARENA_H / 2], [ARENA_W / 2, ARENA_H - 3]]; x = pts[i][0]; y = pts[i][1]; }
    else if (spec.fx === 'heal') { x = e.x + (i ? 6 : -6); y = e.y + 2.5; }
    else { const a = Math.PI / 2 + (i - (spec.n - 1) / 2) * (Math.PI * 2 / Math.max(3, spec.n)); x = clamp(e.x + Math.cos(a) * 3, 1.5, ARENA_W - 1.5); y = clamp(e.y + Math.sin(a) * 3, 1.5, ARENA_H - 1.5); }
    const hp = spec.hp * ST.P;
    const p = { part: true, fx: spec.fx, owner: e, type: 'part', d: { col: '#ffe9b0' }, x, y, vx: 0, vy: 0, r: spec.fx === 'gate' ? 1.1 : 0.6, hp, maxHp: hp, face: 0, flash: 0, reveal: 0, ccd: 0, hitT: 0, hitN: 0, noHeal: 0, burn: 0, temp: 0, age: 0, enter: 0, stun: 0, slowT: 0, slowV: 0, st: 'part', idx: i, id: Math.random(), mark: 0, elite: true };
    if (spec.fx === 'anchor') p.label = ['ANILLO', 'GANCHO', 'RAYO'][i];
    if (spec.fx === 'heal') p.healT = 5;
    if (spec.fx !== 'gate' && spec.fx !== 'anchor' && spec.fx !== 'heal' && e.B.shape !== 'wall') { p.orbA = Math.atan2(y - e.y, x - e.x); p.upd = (q, dt) => { q.orbA += dt * 0.5; const rr = q.owner.r + 1.4; q.x = q.owner.x + Math.cos(q.orbA) * rr; q.y = q.owner.y + Math.sin(q.orbA) * rr; }; }
    if (spec.fx === 'heal') p.upd = (q, dt) => { q.healT -= dt; if (q.healT <= 0) { q.healT = 5; const o = q.owner; if (!o.dead) { o.hp = Math.min(o.maxHp, o.hp + o.maxHp * 0.02); W.fx.push({ k: 'beam', x: q.x, y: q.y, x2: o.x, y2: o.y, t: 0, life: 0.5, col: '#7dff9a' }); txt(o.x, o.y - o.r, '+2 %', '#7dff9a'); } } };
    e.parts.push(p); W.en.push(p);
  }
}
function partBroken(p) {
  const e = p.owner; burst(p.x, p.y, '#ffe9b0', 20, 6, 0.6, 0.1); SFX.play('boom'); shake(0.15);
  const alive = e.parts.filter(q => !q.dead && q.fx === p.fx).length;
  if (p.fx === 'stun' && alive === 0) { e.stun = 4; e.weakT = 4; bmsg('¡ATURDIDO!'); }
  if (p.fx === 'heal') { explodeAt(p.x, p.y, 2.5, ADMG(), true); }
  if (p.fx === 'block' && alive === 0) { bmsg('¡EXPUESTO!'); e.weakT = 3; }
  if (p.fx === 'anchor') { bmsg('ANCLA ROTA: ' + p.label); if (alive === 0) { e.invul = false; bmsg('¡EL CORAZÓN SE ABRE!'); } }
  if (p.fx === 'gate') { bmsg('¡COMPUERTA ROTA!'); }
  if (p.fx === 'decoy') { burst(p.x, p.y, '#ff6b6b', 10, 4, 0.5); }
  if (p.fx === 'glove') { W.haz = W.haz.filter(h => !h.glove); bmsg('¡DESCARGA CORTADA!'); }
}
function explodeAt(x, y, r, dmg, hurtPlayer) { if (hurtPlayer && Math.hypot(P.x - x, P.y - y) < r) hurtP(dmg, 'boss'); explode(x, y, r, 2 * ST.P, 'boom', '#ff9a5a'); }

function bossDmgMul(e, info) {
  let m = 1;
  if (e.hiddenB) return 0;
  for (const p of e.parts) if (!p.dead) { if (p.fx === 'shield25') m *= 0.75; if (p.fx === 'block') m *= 0.25; }
  if (e.B.shape === 'wall' && !e.out) { const broken = e.parts.filter(p => p.fx === 'gate' && p.dead).length; const open = e.parts.some(p => p.fx === 'gate' && !p.dead && p.open > 0); m *= Math.min(1, 0.12 + 0.3 * broken + (open ? 0.5 : 0)); }
  if (e.stun > 0) m *= 1.5;
  if (has('Munición de alba') && W.r.n === 100) m *= 1.3;
  return m;
}

function bossDefeated(e) {
  e.dead = true; W.bossKilled = true;
  for (const p of e.parts) p.dead = true;
  for (const o of W.en) if (!o.dead) { o.dead = true; burst(o.x, o.y, '#9fe8ff', 6, 3, 0.4); }
  W.haz = []; W.ebul = []; W.later = [];
  for (let i = 0; i < 5; i++) later(i * 0.18, () => { W.fx.push({ k: 'boom', x: e.x + rand(-1, 1), y: e.y + rand(-1, 1), r: 2 + i * 0.6, t: 0, life: 0.6, col: i % 2 ? '#ffcf5a' : '#5ef0d0' }); SFX.play('boom'); shake(0.3); });
  burst(e.x, e.y, '#ffcf5a', 50, 9, 1.2, 0.14); burst(e.x, e.y, e.d.col, 40, 7, 1, 0.12);
  W.wall = 0;
  if (W.r.type === 'JEFE') { W.fx.push({ k: 'msg', s: 'LENTE ' + (W.r.b + 1) + ' RECUPERADA', t: 0, life: 2.4, big: true }); SFX.play('lens'); }
  else W.fx.push({ k: 'msg', s: '¡' + W.r.name.toUpperCase() + ' DERRIBADO!', t: 0, life: 2.2 });
  W.done = false; endRound();
}

function traceAt(delay) { const tt = W.t - delay; const tr = W.trace; for (let i = tr.length - 1; i >= 0; i--) if (tr[i].t <= tt) return tr[i]; return tr[0] || { x: P.x, y: P.y }; }

function updBoss(e, dt) {
  e.age += dt;
  if (e.weakT > 0) e.weakT -= dt;
  // fases por vida
  const f = e.hp / e.maxHp, r = W.r;
  if (e.phase === 0 && f <= 0.65 && !e.invul) { e.phase = 1; phaseStart(e, 1); }
  if (e.phase === 1 && f <= 0.30) { e.phase = 2; phaseStart(e, 2); }
  if (e.stun > 0) { e.stun -= dt; return; }
  const B = e.B;
  // cables: el impulso los corta
  if (P.dash) for (const h of W.haz) if (h.cable && !h.cutDone && h.t >= h.tele && segDist(P.x, P.y, h.ax, h.ay, h.bx, h.by) < 0.8) { h.cutDone = true; h.act = 0; dealDmg(e, 3 * ST.P, { kind: 'aoe' }); e.cut.push(W.t); bmsg('¡CABLE CORTADO!'); burst(P.x, P.y, '#f0e05a', 14, 6, 0.5); if (e.cut.filter(t => W.t - t < 5).length >= 2) { e.weakT = 4; bmsg('¡BOBINAS APAGADAS!'); } }
  // movimiento por forma
  if (B.shape === 'train') updTrain(e, dt);
  else if (B.shape === 'mirror') { const p = traceAt(2); e.x = lerp(e.x, p.x, Math.min(1, dt * 10)); e.y = lerp(e.y, p.y, Math.min(1, dt * 10)); e.face = aimAt(e); }
  else if (e.mode === 'mimic') { const p = traceAt(3); e.x = lerp(e.x, p.x, Math.min(1, dt * 6)); e.y = lerp(e.y, p.y, Math.min(1, dt * 6)); e.dropT = (e.dropT || 0) - dt; if (e.dropT <= 0) { e.dropT = 0.25; W.haz.push({ k: 'zone', x: e.x, y: e.y, r: 0.55, tele: 0.2, t: 0, act: 8, dps: LDMG(), src: 'boss', col: '#ff5a5a', mimic: true }); } e.sweepT = (e.sweepT || 9) - dt; if (e.sweepT <= 0) { e.sweepT = 9; W.haz = W.haz.filter(h => !h.mimic); W.fx.push({ k: 'sweep', t: 0, life: 1.2 }); bmsg('EL FARO BORRA LA LÍNEA'); } }
  else if (e.zig > 0) { e.zig -= dt; e.x += e.zvx * dt; e.y += e.zvy * dt; if (e.x < 2 || e.x > ARENA_W - 2) e.zvx *= -1; if (e.y < 2 || e.y > ARENA_H - 2) e.zvy *= -1; e.inkT = (e.inkT || 0) - dt; if (e.inkT <= 0) { e.inkT = 0.35; W.haz.push({ k: 'zone', x: e.x, y: e.y, r: 1.1, tele: 0.3, t: 0, act: 5, slow: 0.35, dps: LDMG() * 0.6, src: 'boss', col: '#2a1a4a' }); } }
  else if (e.dive) { const d = e.dive; d.t += dt; if (d.t > d.delay) { const k = clamp((d.t - d.delay) / 0.5, 0, 1); e.x = lerp(d.sx, d.ex, k); e.y = lerp(d.sy, d.ey, k); if (k >= 1) { e.dive = null; e.weakT = d.weak || 0; } } }
  else if (e.suckT > 0) { e.suckT -= dt; const a = Math.atan2(e.y - P.y, e.x - P.x); if (!has('Contrapeso')) { P.x += Math.cos(a) * 2.4 * dt; P.y += Math.sin(a) * 2.4 * dt; } for (const o of W.en) if (!o.isBoss && !o.part) { const b = Math.atan2(e.y - o.y, e.x - o.x); o.x += Math.cos(b) * 2 * dt; o.y += Math.sin(b) * 2 * dt; } if (e.suckT <= 0) { for (let i = 0; i < 18; i++) { const aa = i / 18 * 6.283; W.ebul.push({ x: e.x, y: e.y, vx: Math.cos(aa) * 7, vy: Math.sin(aa) * 7, r: 0.22, dmg: LDMG(), life: 4, src: 'boss', col: '#c8e8ff' }); } SFX.play('boom'); } }
  else if (B.spd > 0 && e.busy <= 0 && !e.stuck) {
    const dx = P.x - e.x, dy = P.y - e.y, d = Math.hypot(dx, dy) || 1; const pref = B.shape === 'brute' ? 3.2 : 5;
    const k = d > pref ? 1 : d < pref - 1.5 ? -0.5 : 0; const s = B.spd * (e.slowT > 0 ? 0.65 : 1);
    e.x += (dx / d * k + (-dy / d) * 0.45) * s * dt; e.y += (dy / d * k + (dx / d) * 0.45) * s * dt; e.face = Math.atan2(dy, dx);
  } else if (B.spd > 0) e.face += clamp(angDiff(e.face, aimAt(e)), -2 * dt, 2 * dt);
  if (e.slowT > 0) e.slowT -= dt;
  if (B.shape !== 'train' && B.shape !== 'mirror' && e.mode !== 'mimic') { e.x = clamp(e.x, e.r, ARENA_W - e.r); e.y = clamp(e.y, e.r, ARENA_H - e.r); for (const o of W.obs) { const ox = e.x - o.x, oy = e.y - o.y, od = Math.hypot(ox, oy), mn = o.r + e.r; if (od < mn && od > 0.01) { e.x = o.x + ox / od * mn; e.y = o.y + oy / od * mn; } } }
  // contacto
  if (!e.hiddenB && !e.noTarget && B.shape !== 'wall' && e.ccd <= 0 && Math.hypot(P.x - e.x, P.y - e.y) < e.r + P.r) { e.ccd = 1; hurtP(B.shape === 'train' || e.dive ? HDMG() : LDMG(), 'boss', e); }
  e.ccd = Math.max(0, e.ccd - dt);
  // ataques
  if (e.busy > 0) { e.busy -= dt; return; }
  e.atkT -= dt;
  if (e.atkT > 0) return;
  const list = B.ph[e.phase];
  const name = list[e.atkI % list.length]; e.atkI++;
  const fn = ATK[name];
  const busy = fn ? fn(e) || 0.5 : 0.5;
  e.busy = busy;
  e.atkT = Math.max(0.5, 1.6 - r.b * 0.08) * (e.phase === 2 ? 0.8 : 1);
}
function phaseStart(e, ph) {
  const r = W.r; const wv = r.waves[ph];
  if (wv) { queueWave(wv.who, 3); W.bossIntro = { t: 0, name: (ph === 1 ? '65 %' : '30 %') + ' · ' + r.name, kind: 'FASE ' + (ph + 1), d: wv.d }; }
  const B = e.B;
  if (ph === 1 && B.parts65) makeParts(e, B.parts65);
  if (ph === 2 && B.parts30) makeParts(e, B.parts30);
  e.atkI = 0; e.atkT = 1.2; e.busy = 0; e.dive = null; e.zig = 0; e.hiddenB = false; e.noTarget = false;
  SFX.play('boss'); shake(0.25);
  if (B.shape === 'heart' && ph === 1) { e.mode = 'mimic'; }
  if (B.shape === 'heart' && ph === 2) { e.mode = null; W.haz = W.haz.filter(h => !h.mimic); e.x = ARENA_W / 2; e.y = ARENA_H / 2; }
  MODS.phaseStart();
}
function updTrain(e, dt) {
  const path = [{ x: 2, y: 2 }, { x: ARENA_W - 2, y: 2 }, { x: ARENA_W - 2, y: ARENA_H - 2 }, { x: 2, y: ARENA_H - 2 }];
  if (e.dive) return;
  if (e.stopT > 0) { e.stopT -= dt; if (e.stopT <= 0) { e.halt = 4 + (e.extraStop || 0); e.extraStop = 0; e.weakT = e.halt; bmsg('¡CALDERA EXPUESTA!'); W.fx.push({ k: 'steam', x: e.x, y: e.y, t: 0, life: e.halt }); } }
  if (e.halt > 0) { e.halt -= dt; if (e.halt <= 0) e.stopT = 8; return; }
  const tgt = path[(e.orbitI + 1) % 4]; const dx = tgt.x - e.x, dy = tgt.y - e.y, d = Math.hypot(dx, dy);
  const sp = e.B.spd * (e.phase === 2 ? 1.2 : 1) * (e.slowT > 0 ? 0.7 : 1);
  if (d < sp * dt) { e.x = tgt.x; e.y = tgt.y; e.orbitI = (e.orbitI + 1) % 4; if (e.phase === 2 && Math.random() < 0.5) spawnWagon(e); }
  else { e.x += dx / d * sp * dt; e.y += dy / d * sp * dt; e.face = Math.atan2(dy, dx); }
}
function spawnWagon(e) {
  // enganche de 5 P: romperlo alarga la próxima parada 2 s
  const p = { part: true, fx: 'hitch', owner: e, type: 'part', d: { col: '#9a8a7a' }, x: e.x, y: e.y, vx: 0, vy: 0, r: 0.5, hp: 5 * ST.P, maxHp: 5 * ST.P, face: 0, flash: 0, reveal: 0, ccd: 0, hitT: 0, hitN: 0, noHeal: 0, burn: 0, temp: 0, age: 0, enter: 0, stun: 0, slowT: 0, slowV: 0, st: 'part', id: Math.random(), mark: 0 };
  p.upd = (q, dt) => { q.age += dt; if (q.age > 9) { q.dead = true; } };
  const orig = partBroken; e.parts.push(p); W.en.push(p); p.onBreak = () => { e.extraStop = (e.extraStop || 0) + 2; bmsg('+2 s DE PARADA'); };
}

// ---------- catálogo de ataques ----------
const ATK = {
  cone(e) { const a = aimAt(e); e.face = a; hz({ k: 'cone', x: e.x, y: e.y, a, spread: 1.3, range: 4.8, tele: 1.4, dmg: HDMG(), col: '#ff7a4a', owner: e, onFire: h => { if (!h.hitP) { e.weakT = 2; bmsg('¡FALLÓ! VULNERABLE'); if (W.r.rc.k === 'nohitboss') W.retoCount++; } } }); return 1.7; },
  cone2(e) { const a = aimAt(e); hz({ k: 'cone', x: e.x, y: e.y, a, spread: 1.3, range: 4.8, tele: 1.2, dmg: HDMG(), col: '#ff7a4a', owner: e }); hz({ k: 'cone', x: e.x, y: e.y, a: a + Math.PI / 2, spread: 1.3, range: 4.8, tele: 2.1, dmg: HDMG(), col: '#ff7a4a', owner: e, onFire: () => { e.weakT = 3; e.stuck = true; later(3, () => e.stuck = false); bmsg('ANCLA CLAVADA'); } }); return 2.4; },
  chain(e) { const mx = clamp(P.x + rand(-1.5, 1.5), 1, ARENA_W - 1), my = clamp(P.y + rand(-1.5, 1.5), 1, ARENA_H - 1); hz({ k: 'band', ax: e.x, ay: e.y, bx: mx, by: my, w: 0.9, tele: 1.0, act: 6, slow: 0.3, dmg: LDMG(), once: true, col: '#b0a090' }); return 1.2; },
  ring(e, full) { e.ringN = (e.ringN || 0) + 1; e.gapA += 1.3 + rand(-0.3, 0.3); SFX.play('ring'); hz({ k: 'ring', x: e.x, y: e.y, r0: e.r, spd: 6.5, band: 0.7, maxR: 30, gaps: full ? null : [e.gapA], gapW: 0.95, tele: 0.7, dmg: ADMG(), col: e.B.col }); if (e.B.weak3 && e.ringN % 3 === 0) later(1.3, () => { e.weakT = 3; bmsg('¡GRIETA EXPUESTA!'); }); return e.B.shape === 'bell' ? 4.2 : 1.2; },
  ringfull(e) { return ATK.ring(e, true); },
  echo(e) {
    if (!e.bells) { e.bells = []; for (let i = 0; i < 2; i++) { const b = { part: true, fx: 'bell', owner: e, type: 'part', d: { col: '#d9b45a' }, x: i ? ARENA_W - 5 : 5, y: ARENA_H * 0.65, vx: 0, vy: 0, r: 0.6, hp: 1e9, maxHp: 1e9, face: 0, flash: 0, reveal: 0, ccd: 0, hitT: 0, hitN: 0, noHeal: 0, burn: 0, temp: 0, age: 0, enter: 0, stun: 0, slowT: 0, slowV: 0, st: 'part', id: Math.random(), mark: 0, sil: false, bell: true }; b.onDmg = (q) => { if (!q.sil) { q.sil = true; txt(q.x, q.y - 0.8, 'SILENCIADA', '#ffcf5a'); SFX.play('plate'); } return false; }; e.bells.push(b); W.en.push(b); } }
    later(1.5, () => { let sil = 0; for (const b of e.bells) { if (b.sil) { b.sil = false; sil++; continue; } hz({ k: 'ring', x: b.x, y: b.y, r0: 0.6, spd: 6, band: 0.6, maxR: 26, gaps: [Math.atan2(P.y - b.y, P.x - b.x) + Math.PI], gapW: 0.9, tele: 0.1, dmg: LDMG(), col: '#d9b45a' }); SFX.play('ring'); } if (sil === 2) W.retoCount = 99; });
    return 0.3;
  },
  mark(e) { let best = null, bd = 99; for (const o of W.en) if (!o.dead && !o.isBoss && !o.part) { const d = Math.hypot(o.x - e.x, o.y - e.y); if (d < bd) { bd = d; best = o; } } if (best) { best.hasted = 4; W.fx.push({ k: 'beam', x: e.x, y: e.y, x2: best.x, y2: best.y, t: 0, life: 0.6, col: '#ffcf5a' }); txt(best.x, best.y - 0.8, '¡VENDIDO!', '#ffcf5a'); } return 0.6; },
  fan(e) { const a = aimAt(e); for (let i = -2; i <= 2; i++) { const aa = a + i * 0.2; W.ebul.push({ x: e.x + Math.cos(aa) * e.r, y: e.y + Math.sin(aa) * e.r, vx: Math.cos(aa) * 7.5, vy: Math.sin(aa) * 7.5, r: 0.2, dmg: LDMG(), life: 4, src: 'boss', col: e.B.col }); } SFX.play('ebul'); return 0.8; },
  lanes(e) { const xs = shuffle([ARENA_W * 0.2, ARENA_W * 0.5, ARENA_W * 0.8]); xs.forEach((x, i) => hz({ k: 'band', ax: x, ay: 0, bx: x, by: ARENA_H, w: 4, tele: 2 + i * 1.2, act: 0.35, dmg: ADMG(), once: true, col: '#ffcf5a', num: i + 1 })); return 2.5; },
  lanes3(e) { const y0 = clamp(P.y, 3, ARENA_H - 3), dir = Math.random() < 0.5 ? -1 : 1; for (let i = 0; i < 3; i++) hz({ k: 'band', ax: 0, ay: y0 + (i - 1) * 2.4 * dir, bx: ARENA_W, by: y0 + (i - 1) * 2.4 * dir, w: 2.2, tele: 1.5 + i * 0.8, act: 0.35, dmg: ADMG(), once: true, col: '#ff9a5a', num: i + 1 }); return 3; },
  brine(e, rot) { const a = aimAt(e); for (let i = -1; i <= 1; i++) { const aa = a + i * 0.45; const h = hz({ k: 'band', ax: e.x, ay: e.y, bx: e.x + Math.cos(aa) * 26, by: e.y + Math.sin(aa) * 26, w: 1.6, tele: 1.5, act: 3, dmg: LDMG(), rate: 0.6, col: '#7af0c8', hitPart: 4 * ST.P, aa, snd: 'zap' }); if (rot) h.move = (hh, dt) => { hh.aa += dt * 0.35; hh.ax = e.x; hh.ay = e.y; hh.bx = e.x + Math.cos(hh.aa) * 26; hh.by = e.y + Math.sin(hh.aa) * 26; }; } return 2.6; },
  brinerot(e) { return ATK.brine(e, true); },
  rect(e, two) {
    const cx = clamp(P.x, 4, ARENA_W - 4), cy = clamp(P.y, 3, ARENA_H - 3), w = 5, h = 3.5;
    const pts = [[cx - w / 2, cy - h / 2], [cx + w / 2, cy - h / 2], [cx + w / 2, cy + h / 2], [cx - w / 2, cy + h / 2]];
    for (let i = 0; i < 4; i++) { const a = pts[i], b = pts[(i + 1) % 4]; hz({ k: 'band', ax: a[0], ay: a[1], bx: b[0], by: b[1], w: 1.1, tele: 1.0 + i * 0.25, act: 0.3, dmg: HDMG(), once: true, col: '#c8c8ff', snd: i ? false : 'slam' }); }
    later(1.0, () => { e.dive = { t: 0, delay: 0, sx: pts[0][0], sy: pts[0][1], ex: pts[3][0], ey: pts[3][1], weak: 1.5 }; e.x = pts[0][0]; e.y = pts[0][1]; });
    if (two) later(2.3, () => { ATK.rect(e); later(1.8, () => W.pick.push({ k: 'ticket', x: e.x, y: e.y, t: 0, fn: () => { e.stun = 4; e.weakT = 4; bmsg('¡BILLETE! REVISOR DETENIDO'); } })); });
    return two ? 4.4 : 2.2;
  },
  rect2(e) { return ATK.rect(e, true); },
  orbit(e) { return 0.5; },
  rails(e) {
    const diags = shuffle([[[1, 1], [ARENA_W - 1, ARENA_H - 1]], [[ARENA_W - 1, 1], [1, ARENA_H - 1]]]);
    diags.forEach((dg, i) => { hz({ k: 'band', ax: dg[0][0], ay: dg[0][1], bx: dg[1][0], by: dg[1][1], w: 2.4, tele: 1.6 + i * 1.6, act: 0.5, dmg: HDMG(), once: true, hitE: true, col: '#ff9a5a', num: i + 1, onFire: () => { e.dive = { t: 0, delay: 0, sx: dg[0][0], sy: dg[0][1], ex: dg[1][0], ey: dg[1][1], weak: i === 1 ? 3 : 0 }; e.x = dg[0][0]; e.y = dg[0][1]; } }); });
    return 4;
  },
  cross(e, rot) { if (rot) e.crossA += Math.PI / 4; for (let i = 0; i < 2; i++) { const a = e.crossA + i * Math.PI / 2; hz({ k: 'band', ax: e.x - Math.cos(a) * 30, ay: e.y - Math.sin(a) * 30, bx: e.x + Math.cos(a) * 30, by: e.y + Math.sin(a) * 30, w: 1.3, tele: 2, act: 4, slow: 0.5, dmg: LDMG(), rate: 1, col: '#ffffff' }); } later(5, () => { e.weakT = 3; bmsg('MOCHILA ABIERTA'); }); return 2.6; },
  crossrot(e) { return ATK.cross(e, true); },
  burst(e) { const n = 14 + W.r.b, o = rand(6.28); for (let i = 0; i < n; i++) { const a = o + i / n * 6.283; W.ebul.push({ x: e.x, y: e.y, vx: Math.cos(a) * 6, vy: Math.sin(a) * 6, r: 0.2, dmg: LDMG(), life: 5, src: 'boss', col: e.B.col }); } SFX.play('ebul'); return 1; },
  beam(e) { e.bdir = -(e.bdir || 1); hz({ k: 'beam', x: e.x, y: e.y, a: aimAt(e) + 1.2 * e.bdir, rot: -0.5 * e.bdir, len: 34, w: 0.9, tele: 1.3, act: 6, dmg: ADMG(), col: '#ffe27a' }); SFX.play('zap'); return 6.4; },
  pulse(e) { hz({ k: 'ring', x: e.x, y: e.y, r0: e.r, spd: 8, band: 0.7, maxR: 30, gaps: null, gapW: 0, tele: 0.6, dmg: ADMG(), col: '#ffe27a' }); SFX.play('ring'); later(1, () => { e.weakT = 2; }); return 1.2; },
  hook(e, two) {
    hz({ k: 'circle', x: P.x, y: P.y, r: 2.2, tele: 2.2, follow: 0.6, dmg: HDMG(), col: '#d08a3a', hitE: true, onFire: h => { hz({ k: 'cone', x: h.x, y: h.y, a: aimAt(h), spread: Math.PI, range: two ? 4.5 : 5.5, tele: 0.8, dmg: ADMG(), col: '#d08a3a', onFire: () => { if (two) hz({ k: 'cone', x: h.x, y: h.y, a: aimAt(h) + Math.PI, spread: Math.PI, range: 9, tele: 0.9, dmg: ADMG(), col: '#d08a3a' }); later(0.4, () => { e.weakT = 3; bmsg('TORNO EXPUESTO'); }); } }); } });
    return two ? 4.8 : 3.8;
  },
  hook2(e) { return ATK.hook(e, true); },
  slam(e) { for (let i = 0; i < 3; i++) hz({ k: 'circle', x: clamp(P.x + (i ? rand(-3, 3) : 0), 1, ARENA_W - 1), y: clamp(P.y + (i ? rand(-3, 3) : 0), 1, ARENA_H - 1), r: 1.6, tele: 1.2 + i * 0.25, dmg: ADMG(), col: e.B.col, hitE: true }); return 1.8; },
  tilt(e) { const dir = Math.random() < 0.5 ? 1 : -1; W.wind = { x: 3.2 * dir, y: 0.8 }; W.windT = 1.8; bmsg('¡EL BARCO SE INCLINA!'); later(1.9, () => { e.weakT = 4; bmsg('4 s DE TIRO LIBRE'); }); return 3; },
  flame(e) { const a = aimAt(e); hz({ k: 'band', ax: e.x, ay: e.y, bx: e.x + Math.cos(a) * 24, by: e.y + Math.sin(a) * 24, w: 1.7, tele: 2, act: 3, dmg: ADMG(), rate: 0.5, col: '#ff6a2a', snd: 'boom', onFire: () => later(3, () => { e.weakT = 2; }) }); return 5.2; },
  zigzag(e) { e.zig = 4; const a = rand(6.28); e.zvx = Math.cos(a) * 4; e.zvy = Math.sin(a) * 4 + 2; return 4.2; },
  shadows(e) {
    e.hiddenB = true; e.noTarget = true; const spots = []; for (let i = 0; i < 3; i++) spots.push({ x: rand(4, ARENA_W - 4), y: rand(3, ARENA_H - 3) }); const real = randi(0, 2);
    e.shadowSpots = spots; e.shadowReal = real; e.shadowT = 7;
    const reveal = (weak) => { if (!e.hiddenB) return; e.hiddenB = false; e.noTarget = false; e.x = spots[real].x; e.y = spots[real].y; e.weakT = weak; e.shadowSpots = null; burst(e.x, e.y, '#8a6ad0', 20, 6, 0.6); };
    e.shadowCheck = (tr) => { if (!e.shadowSpots) return; spots.forEach((s, i) => { if (!s.gone && segDist(s.x, s.y, tr.ax, tr.ay, tr.bx, tr.by) < 1.6) { if (i === real) { reveal(3); dealDmg(e, 3 * ST.P, { kind: 'aoe' }); bmsg('¡ENCONTRADA!'); } else { s.gone = true; txt(s.x, s.y, 'FALSA', '#aaa'); } } }); };
    later(7, () => reveal(1));
    return 7.3;
  },
  drops(e) { e.noTarget = true; e.hiddenB = true; for (let i = 0; i < 3; i++) later(i * 1.6, () => hz({ k: 'circle', x: P.x, y: P.y, r: 1.8, tele: 1.4, follow: 0.5, dmg: HDMG(), col: '#5a3a8a', onFire: h => { e.x = h.x; e.y = h.y; if (i === 2) { e.noTarget = false; e.hiddenB = false; e.weakT = 5; bmsg('¡ESPALDA DESCUBIERTA!'); } } })); return 5.6; },
  eyebeam(e) { const a = aimAt(e); hz({ k: 'band', ax: e.x, ay: e.y, bx: e.x + Math.cos(a) * 34, by: e.y + Math.sin(a) * 34, w: 1.0, tele: 1.0, act: 0.35, dmg: HDMG(), once: true, col: '#ff5a8a', snd: 'zap' }); return 1.6; },
  dark(e) { W.darkT = 6; e.hidden = true; e.reveal = 0; later(6, () => { e.hidden = false; }); bmsg('SE APAGAN LOS FOCOS'); return 1; },
  blades(e, ret) { const a = aimAt(e); const n = e.bladeN || 3; for (let i = 0; i < n; i++) { const aa = a + (i - (n - 1) / 2) * 0.3; W.ebul.push({ x: e.x, y: e.y, vx: Math.cos(aa) * 8, vy: Math.sin(aa) * 8, r: 0.34, dmg: LDMG(), life: ret ? 3.2 : 4, src: 'boss', col: '#c8f0ff', blade: true, ret: ret ? 1.3 : 0, noObs: false }); } SFX.play('whistle'); return 1.4; },
  blades2(e) { return ATK.blades(e, true); },
  dive(e) { const a = aimAt(e); const ex = clamp(P.x + Math.cos(a) * 3, 1, ARENA_W - 1), ey = clamp(P.y + Math.sin(a) * 3, 1, ARENA_H - 1); hz({ k: 'band', ax: e.x, ay: e.y, bx: ex, by: ey, w: 1.4, tele: 1.0, act: 0.5, dmg: HDMG(), once: true, col: '#5ac0e0', snd: 'whistle' }); e.dive = { t: 0, delay: 1.0, sx: e.x, sy: e.y, ex, ey, weak: losBlocked(e.x, e.y, ex, ey) ? 4 : 0 }; return 2; },
  fan5(e) { const broken = e.parts.filter(p => p.fx === 'blade' && p.dead).length; e.bladeN = 5 - broken; return ATK.blades(e, false); },
  tornado(e) { for (let i = 0; i < 2; i++) hz({ k: 'tornado', x: i ? ARENA_W - 2 : 2, y: 2, vx: (i ? -1 : 1) * 3, vy: 1.8, r: 1.3, tele: 0.5, act: 7, dmg: LDMG(), col: '#c8e8ff' }); bmsg('¡TORNADOS!'); return 2; },
  suck(e) { e.suckT = 3; bmsg('¡ATRAE LOS RESTOS!'); return 4; },
  cables(e, n) { n = n || 2; for (let i = 0; i < n; i++) { const a0 = i / n * 6.283 + rand(0.5); const h = hz({ k: 'band', ax: e.x, ay: e.y, bx: e.x + Math.cos(a0) * 9, by: e.y + Math.sin(a0) * 9, w: 0.55, tele: 0.8, act: 6, dmg: LDMG(), rate: 0.8, col: '#f0e05a', cable: true, aa: a0, snd: 'zap' }); h.move = (hh, dt) => { hh.aa += dt * 0.5; hh.ax = e.x; hh.ay = e.y; hh.bx = e.x + Math.cos(hh.aa) * 9; hh.by = e.y + Math.sin(hh.aa) * 9; }; } return 6.5; },
  cables3(e) { return ATK.cables(e, 3); },
  gloves(e) {
    const g = []; for (let i = 0; i < 2; i++) { const p = { part: true, fx: 'glove', owner: e, type: 'part', d: { col: '#f0e05a' }, x: i ? ARENA_W - 3 : 3, y: rand(4, ARENA_H - 4), vx: 0, vy: 0, r: 0.6, hp: 6 * ST.P, maxHp: 6 * ST.P, face: 0, flash: 0, reveal: 0, ccd: 0, hitT: 0, hitN: 0, noHeal: 0, burn: 0, temp: 0, age: 0, enter: 0, stun: 0, slowT: 0, slowV: 0, st: 'part', id: Math.random(), mark: 0 }; g.push(p); e.parts.push(p); W.en.push(p); }
    hz({ k: 'band', ax: g[0].x, ay: g[0].y, bx: g[1].x, by: g[1].y, w: 0.8, tele: 1.2, act: 12, dmg: ADMG(), rate: 0.7, col: '#f0e05a', glove: true, snd: 'zap' });
    return 3;
  },
  arms(e) { for (let i = 0; i < 2; i++) hz({ k: 'beam', x: e.x, y: e.y, a: rand(6.28), rot: (i ? 1 : -1) * 0.7, len: 13, w: 0.8, tele: 1, act: 7, dmg: ADMG(), col: '#8af7ff' }); SFX.play('zap'); return 7.5; },
  rings3(e) { for (let i = 0; i < 3; i++) { const g = rand(6.28); hz({ k: 'ring', x: e.x, y: e.y, r0: 18, spd: -5, band: 0.7, maxR: 30, gaps: [g], gapW: 1.0, tele: 1.2 + i * 1.5, dmg: ADMG(), col: '#8af7ff' }); } SFX.play('ring'); return 6; },
  chains(e) { const a = aimAt(e), nx = -Math.sin(a), ny = Math.cos(a); for (const s of [-1.6, 1.6]) hz({ k: 'band', ax: e.x + nx * s, ay: e.y + ny * s, bx: e.x + nx * s + Math.cos(a) * 20, by: e.y + ny * s + Math.sin(a) * 20, w: 0.7, tele: 1.2, act: 2.2, dmg: LDMG(), rate: 0.8, col: '#b0a090' }); later(3.4, () => hz({ k: 'band', ax: e.x, ay: e.y, bx: e.x + Math.cos(a) * 20, by: e.y + Math.sin(a) * 20, w: 3.6, tele: 0.8, act: 0.3, dmg: HDMG(), once: true, col: '#ff7a4a' })); return 4.6; },
  spin(e) { hz({ k: 'beam', x: e.x, y: e.y, a: aimAt(e), rot: 1.6, len: 6, w: 0.9, tele: 0.8, act: 5, dmg: ADMG(), col: '#b0a090' }); later(6, () => { e.weakT = 2; }); return 5.8; },
  gates(e) { const gs = e.parts.filter(p => p.fx === 'gate' && !p.dead); if (gs.length) { const g = gs[(e.gateI = ((e.gateI || 0) + 1)) % gs.length]; g.open = 4; bmsg('COMPUERTA ABIERTA'); } for (const p of e.parts) if (p.fx === 'gate' && !p.upd) p.upd = (q, dt) => { if (q.open > 0) q.open -= dt; }; return 3; },
  waves(e) { for (const p of e.parts) if (p.fx === 'gate' && (p.dead || p.open > 0)) hz({ k: 'band', ax: p.x, ay: p.y, bx: p.x, by: ARENA_H, w: 2.6, tele: 2, act: 0.5, dmg: HDMG(), once: true, col: '#7ab8ff' }); return 2.5; },
  heart(e) { if (!e.out) { e.out = true; W.wall = 0; e.y = 6; for (const p of e.parts) if (p.fx === 'gate') p.dead = true; bmsg('¡EL CORAZÓN SALE DE LA PARED!'); } for (let i = 0; i < 2; i++) later(i * 1.3, () => { hz({ k: 'ring', x: e.x, y: e.y, r0: e.r, spd: 6.5, band: 0.8, maxR: 30, gaps: [rand(6.28)], gapW: 1.1, tele: 0.3, dmg: ADMG(), col: '#8a9aaa' }); SFX.play('ring'); }); later(2.8, () => { e.weakT = 3; bmsg('INMÓVIL'); }); return 6; },
  copy(e) { const a = aimAt(e); W.ebul.push({ x: e.x, y: e.y, vx: Math.cos(a) * 15, vy: Math.sin(a) * 15, r: 0.16, dmg: LDMG(), life: 1.4, src: 'boss', col: '#ff5a5a', harp: true }); SFX.play('shot'); return 0.55; },
  copydash(e) { e.copyDash = true; return 0.5; },
  decoys(e) {
    if (e.decoysDone) return 0.5; e.decoysDone = true;
    for (let i = 0; i < 2; i++) { const p = { part: true, fx: 'decoy', owner: e, type: 'part', d: { col: '#ffcf5a' }, x: e.x, y: e.y, vx: 0, vy: 0, r: 0.45, hp: 1 * ST.P, maxHp: 1 * ST.P, face: 0, flash: 0, reveal: 0, ccd: 0, hitT: 0, hitN: 0, noHeal: 0, burn: 0, temp: 0, age: 0, enter: 0, stun: 0, slowT: 0, slowV: 0, st: 'part', id: Math.random(), mark: 0, decoy: true, delay: i ? 1.2 : 2.8 }; p.upd = (q, dt) => { const t = traceAt(q.delay); q.x = lerp(q.x, t.x + (i ? 1 : -1), dt * 6); q.y = lerp(q.y, t.y, dt * 6); }; e.parts.push(p); W.en.push(p); }
    return 0.5;
  },
  anchors(e) {
    const alive = e.parts.filter(p => p.fx === 'anchor' && !p.dead).map(p => p.idx);
    if (!alive.length) { e.invul = false; return 0.5; }
    const k = alive[(e.anchI = (e.anchI || 0) + 1) % alive.length];
    if (k === 0) return ATK.ring(e);
    if (k === 1) { const a = aimAt(e); W.ebul.push({ x: e.x, y: e.y, vx: Math.cos(a) * 14, vy: Math.sin(a) * 14, r: 0.25, dmg: LDMG(), life: 1.2, src: 'boss', col: '#a0b8ff', hook: e }); SFX.play('whistle'); return 1.2; }
    return ATK.eyebeam(e);
  },
  mimic(e) { return 0.8; },
  sweep2(e) { const a = aimAt(e); hz({ k: 'beam', x: e.x, y: e.y, a: a - 1.6, rot: 1.25, len: 34, w: 1.0, tele: 1.0, act: 2.6, dmg: ADMG(), col: '#5ef0d0' }); later(3.0, () => hz({ k: 'beam', x: e.x, y: e.y, a: a + 1.6, rot: -1.25, len: 34, w: 1.0, tele: 1.0, act: 2.6, dmg: ADMG(), col: '#5ef0d0' })); later(6.8, () => { e.weakT = 5; bmsg('¡5 s DE DAÑO DOBLE!'); }); return 7.5; },
};
