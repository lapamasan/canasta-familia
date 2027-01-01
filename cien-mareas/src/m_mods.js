// ===== CIEN MAREAS — módulos y mejoras especiales (ganchos) =====
function modShot(a, dmg, o) { return fireHarpoon(null, Object.assign({ a, dmg, kind: 'mod', col: '#9ff7ff' }, o || {})); }
function chainZap(from, dmg, n, range, first) {
  const hitS = new Set(); let cur = from; if (first) { hitS.add(first); cur = first; }
  for (let i = 0; i < n; i++) { const t = nearestEnemy(cur.x, cur.y, range, hitS); if (!t) break; hitS.add(t); W.fx.push({ k: 'bolt', x: cur.x, y: cur.y, x2: t.x, y2: t.y, t: 0, life: 0.25 }); dealDmg(t, dmg, { kind: 'mod' }); cur = t; }
  SFX.play('zap');
}
const common = e => !e.isBoss && !e.part && !e.elite;
const M0 = () => ({ cd: {}, kills: [], dashT: [], walk: 0, walk10: 0, walk20: 0, bob: 0, dirD: 0, dirA: 0, cometa: [], crits: 0, shotsP: 0, lastTgt: null, sameN: 0, killN: 0, commonK: 0, secN: 0, spent: 0, hits8: [], pulso: 0, lastHp: 0 });
const cdOk = (k, s) => { const M = W.m; if ((M.cd[k] || -99) + s <= W.t) { M.cd[k] = W.t; return true; } return false; };

const MODS = {
  roundStart() {
    W.m = M0(); W.m.lastHp = 0;
    if (RUN.lastBarrio !== W.r.b) { RUN.lastBarrio = W.r.b; RUN.salv = false; }
    if (has('Vagón blindado') && W.r.boss) P.bar = P.barCap;
    if (has('Piso superior')) W.m.piso = 0;
  },
  phaseStart() { if (has('Sin descanso') && W.r.n === 100) P.charges = ST.charges; if (has('Piso superior')) W.m.piso = W.t; },
  critAdd(e, info) {
    let c = 0; const M = W.m;
    if (has('Ojo de cristal') && P.lock === e && e.hp / e.maxHp > 0.75) c += 20;
    if (has('Visión profunda') && dist(e, P) < 6) c += 15;
    if (has('Memoria muscular') && M.memT > W.t) c += 25;
    if (has('Cámara oblicua') && info.fx !== undefined) { const a = Math.atan2(info.fy - e.y, info.fx - e.x); if (Math.abs(angDiff(e.face, a)) > 1.05) c += 25; }
    if (info.primary && has('Fusible de repuesto') && M.fusible > 0) { M.fusible--; c += 100; }
    if (info.primary && has('Pulso de precisión') && W.t - M.pulso >= 5 && W.t - P.lastHit >= 5) { c += 100; info.pulso = true; }
    return c;
  },
  dmgAdd(e, info) {
    let d = 0; const M = W.m;
    if (info.primary && has('Sal gruesa') && e.hp >= e.maxHp - 0.01) d += 0.45;
    if (has('Lastre') && P.hp < ST.maxHp / 2) d += (e.elite || e.isBoss) ? 0.3 : 0.15;
    if (info.kind === 'sec' && has('Barrido')) d += 0.15;
    if (info.kind === 'sec' && has('Alta presión') && dist(e, P) < 5) d += 0.45;
    if (info.kind === 'sec' && has('Piso superior') && W.t - (M.piso || -99) < 5) d += 0.3;
    if ((info.kind === 'shot' || info.kind === 'mod') && has('Cortacables') && (e.part || e.hp > e.maxHp / 2)) d += 0.35;
    if (info.primary && has('Aurora') && W.t < 8) d += 0.5;
    if (has('Cometa') && M.cometaT > W.t) d += 0.2;
    if (info.primary && has('Brecha')) d += (e.elite || e.isBoss) ? 0.35 : 0.15;
    if (info.primary && has('Lumbre') && (e.elite || e.isBoss)) d += Math.min(0.45, 0.15 * W.trails.length);
    if (info.kind === 'trail' && info.trail && info.trail.bonus) d += info.trail.bonus;
    return d;
  },
  dmgMul(e, info) {
    let m = 1; const M = W.m;
    if (has('Etiqueta roja') && P.lock === e && P.lockT >= 1) m *= 1.2;
    if (has('Sonar') && e.sonar > W.t) m *= 1.25;
    if ((info.kind === 'shot' || info.primary) && has('Vidrio tallado') && e.vidrio > W.t) m *= 1.35;
    if (has('Sismógrafo') && !e.sismo && ((e.type === 'topo' && e.st === 'up' && e.stT > 0.6) || (e.type === 'fantasma' && e.reveal > 2))) { e.sismo = true; m *= 2; }
    if (e.type === 'topo' && e.st === 'under') e.sismo = false;
    if (has('Munición de alba') && W.r.n === 100 && e.part) m *= 1.3;
    if (info.kind === 'sec' && M.doubleSec > 0) m *= 2;
    return m;
  },
  onShot(s, t) {
    const M = W.m, n = P.shotN;
    if (has('Anzuelo doble') && n % 4 === 0) fireHarpoon(t, { a: s.a + 0.22, dmg: ST.P * 0.65, primary: false });
    if (has('Rebaba')) s.rebaba = true;
    if (has('Aguja de vela') && n % 3 === 0) { s.bounce = 1; s.life += 0.5; }
    if (has('Punta de vidrio')) s.glass = true;
    if (has('Bumerán') && n % 4 === 0) s.ret = 0.8;
    if (has('Aurora') && W.t < 8) s.pierce += 2;
    if (M.pasarela > 0) { M.pasarela--; s.pierce += 1; }
    if (has('Arpón gemelo') && n % 3 === 0) { const t2 = nearestEnemy(P.x, P.y, ST.range, new Set([t])) || t; fireHarpoon(t2, { dmg: ST.P * 0.8, primary: true, col: '#fff2c8' }); }
    if (has('Bobina de guardia') && M.bobina >= 6) { M.bobina = 0; s.onHit = (e) => { if (common(e)) { e.stun = Math.max(e.stun, 0.8); txt(e.x, e.y - 0.7, 'ATURDIDO', '#9ff7ff'); } }; }
    if (has('Aterrizaje') && M.aterr > 0 && W.t < M.aterrT) { M.aterr--; const prev = s.onHit; s.extra += ST.P; s.onHit = (e, i) => { if (prev) prev(e, i); if (common(e)) e.stun = Math.max(e.stun, 1); }; }
    if (has('Resonancia') && n % 10 === 0) { const prev = s.onHit; s.onHit = (e, i) => { if (prev) prev(e, i); for (const o of W.en) if (!o.dead && o !== e && Math.hypot(o.x - e.x, o.y - e.y) < 3 + o.r) dealDmg(o, 2 * ST.P, { kind: 'aoe' }); dealDmg(e, 2 * ST.P, { kind: 'aoe' }); W.fx.push({ k: 'ringfx', x: e.x, y: e.y, r: 3, t: 0, life: 0.4, col: '#ffcf5a' }); }; }
    if (has('Ácido azul') && n % 5 === 0) { const prev = s.onHit; s.onHit = (e, i) => { if (prev) prev(e, i); const zs = W.haz.filter(h => h.acid); if (zs.length >= 2) W.haz.splice(W.haz.indexOf(zs[0]), 1); W.haz.push({ k: 'zone', x: e.x, y: e.y, r: 2, tele: 0, t: 0, act: 3, edps: ST.P, acid: true, col: '#4aa0ff', friendly: true }); }; }
    if (has('Tinta corrosiva') && cdOk('tinta', 8)) { const prev = s.onHit; s.onHit = (e, i) => { if (prev) prev(e, i); W.haz.push({ k: 'zone', x: e.x, y: e.y, r: 3, tele: 0, t: 0, act: 4, ink: true, col: '#6a4aa0', friendly: true }); }; }
    if (has('Llave maestra')) { if (M.lastTgtL === t) M.llave = (M.llave || 0) + 1; else { M.llave = 1; M.lastTgtL = t; } if (M.llave % 4 === 0) { s.ignoreFront = true; s.extra += 2 * ST.P; } }
  },
  onHit(e, info, amt) {
    const M = W.m;
    if (info.pulso) { M.pulso = W.t; e.hp -= ST.P; }
    if (info.primary) {
      if (M.lastTgt === e) M.sameN++; else { M.sameN = 1; M.lastTgt = e; }
      if (has('Caza mayor') && (e.elite || e.isBoss) && M.sameN % 6 === 0) dealDmg(e, 1.5 * ST.P, { kind: 'mod' });
      if (has('Ojo único') && M.sameN % 6 === 0) dealDmg(e, 3 * ST.P, { kind: 'mod' });
      M.shotsP++;
      if (has('Refracción') && M.shotsP % 5 === 0) chainZap(e, 1.2 * ST.P, 3, 4, e);
      if (has('Caldera') && !(M.caldT > W.t)) { M.cald = (M.cald || 0) + 1; if (M.cald >= 12) { M.cald = 0; M.caldT = W.t + 2; txt(P.x, P.y - 1, '¡CALDERA!', '#ff9a5a'); } }
      if (has('Arco sostenido')) { M.hits8.push(W.t); M.hits8 = M.hits8.filter(t => W.t - t < 3); if (M.hits8.length >= 8 && cdOk('arco', 4)) { M.hits8 = []; chainZap(e, 2 * ST.P, 4, 5, null); } }
      if (has('Remache') && e.hitN >= 4 && (e.remT || 0) <= W.t) { e.remT = W.t + 3; e.hitN = 0; W.fx.push({ k: 'ringfx', x: e.x, y: e.y, r: 1.2, t: 0, life: 0.3, col: '#ffcf5a' }); dealDmg(e, 1.8 * ST.P, { kind: 'mod' }); }
      if (has('Cadena del puerto')) { if (M.chain && M.chain.until > W.t && M.chain.list.includes(e)) { for (const o of M.chain.list) if (o !== e && !o.dead) dealDmg(o, amt * 0.35, { kind: 'mod' }); } else if (cdOk('cadena', 7)) { const l = [e]; let t1 = nearestEnemy(e.x, e.y, 6, new Set(l)); if (t1) l.push(t1); let t2 = nearestEnemy(e.x, e.y, 6, new Set(l)); if (t2) l.push(t2); M.chain = { list: l, until: W.t + 3 }; for (const o of l) if (o !== e) W.fx.push({ k: 'bolt', x: e.x, y: e.y, x2: o.x, y2: o.y, t: 0, life: 3, col: '#b0a090' }); } }
      if (e.arco && has('Arco trasero')) { e.arco = false; dealDmg(e, 3 * ST.P, { kind: 'mod' }); }
    }
    if (info.crit) {
      if (has('Cortahílos')) { e.noHeal = 4; e.hp -= 0.5 * ST.P; }
      M.crits++;
      if (has('Prisma') && info.primary) { const ex = new Set([e]); for (let i = 0; i < 2; i++) { const t = nearestEnemy(e.x, e.y, 5, ex); if (t) { ex.add(t); fireHarpoon(t, { x: e.x, y: e.y, dmg: 0.7 * ST.P, home: t, kind: 'mod', col: '#c8f0ff', spd: 18, life: 1 }); } } }
      if (has('Flash') && M.crits % 4 === 0) { W.fx.push({ k: 'ringfx', x: P.x, y: P.y, r: 5, t: 0, life: 0.5, col: '#ffffff' }); for (const o of W.en) if (Math.hypot(o.x - P.x, o.y - P.y) < 5) { o.blind = 1; o.reveal = Math.max(o.reveal, 3); } }
    }
    if (info.kind === 'sec' && has('Barrido')) { e.slowT = 2; e.slowV = Math.max(e.slowV, 0.35); }
    if (has('Ojo de buey') && ((e.temp <= 0 && e.hadTemp) || info.plate) && cdOk('buey', 3)) { e.hadTemp = false; for (let i = 0; i < 6; i++) modShot(i / 6 * 6.283, ST.P, { x: e.x, y: e.y, life: 0.5, spd: 14 }); }
    if (e.temp > 0) e.hadTemp = true;
  },
  onKill(e, info) {
    const M = W.m; M.killN++; if (common(e)) M.commonK++;
    if (has('Mecha salina') && M.killN % 8 === 0 && !(info && info.mecha)) { for (const o of W.en) if (!o.dead && Math.hypot(o.x - e.x, o.y - e.y) < 2.5 + o.r) dealDmg(o, 2 * ST.P, { kind: 'aoe', mecha: true }); W.fx.push({ k: 'boom', x: e.x, y: e.y, r: 2.5, t: 0, life: 0.4, col: '#ffe9a0' }); SFX.play('boom'); }
    if (has('Cobro rápido')) { M.kills.push(W.t); M.kills = M.kills.filter(t => W.t - t < 3); if (M.kills.length >= 5 && cdOk('cobro', 8)) { P.bar = Math.min(P.barCap, P.bar + 6); txt(P.x, P.y - 1, '+6 barrera', '#7fd8ff'); } }
    if (has('Cadena de carga')) { const now = W.t; M.cc = M.cc || { t: now, s: 0 }; if (now - M.cc.t > 1) M.cc = { t: now, s: 0 }; if (M.cc.s < 1) { P.chargeT += 0.25; M.cc.s += 0.25; } }
    if (has('Condensador') && M.killN % 8 === 0) M.cond = true;
    if (has('Filtro') && common(e) && M.commonK % 10 === 0) M.filtro = true;
    if (has('Astillas') && W.trails.some(t => segDist(e.x, e.y, t.ax, t.ay, t.bx, t.by) < t.w / 2 + e.r)) { M.ast = M.ast || []; M.ast = M.ast.filter(t => W.t - t < 1); for (let i = 0; i < 2 && M.ast.length < 6; i++) { const t = nearestEnemy(e.x, e.y, 8, new Set([e])); if (t) { M.ast.push(W.t); fireHarpoon(t, { x: e.x, y: e.y, dmg: 0.9 * ST.P, kind: 'mod', home: t, col: '#7ff5e0', spd: 18, life: 1 }); } } }
  },
  hurtMod(amt, src, from) {
    const M = W.m; let m = 1;
    if (has('Asiento de reserva') && P.charges >= ST.charges) m *= 0.82;
    if (has('Bandera de auxilio') && W.trails.some(t => segDist(P.x, P.y, t.ax, t.ay, t.bx, t.by) < t.w / 2 + P.r)) m *= 0.75;
    if (has('Placa de tejado') && from && from.x !== undefined && Math.hypot(from.x - P.x, from.y - P.y) > 7) m *= 0.7;
    if (has('Piso superior') && W.t - (M.piso || -99) < 5) m *= 0.7;
    if (!W.r.boss && has('Piso superior')) { const third = W.r.dur / 3; const inT = W.t % third; if (inT < 5) m *= 1; }
    if (has('Ojo de la calma') && M.calm && Math.hypot(P.x - M.calm.x, P.y - M.calm.y) < 2.5) m *= 0.65;
    if (from && from.x !== undefined && W.haz.some(h => h.ink && Math.hypot(from.x - h.x, from.y - h.y) < h.r)) m *= 0.75;
    if (has('Espuma densa') && src === 'stage' && M.dry && M.dry.until > W.t && segDist(P.x, P.y, M.dry.ax, M.dry.ay, M.dry.bx, M.dry.by) < 1.5) m *= 0.6;
    if (M.refugio && M.refugio.until > W.t && Math.hypot(P.x - M.refugio.x, P.y - M.refugio.y) < 3) return 0;
    if (has('Blindaje de proa') && from && from.x !== undefined && cdOk('proa', 0) && (M.proaT || -99) + 8 <= W.t) { const a = Math.atan2(from.y - P.y, from.x - P.x); if (Math.abs(angDiff(P.face, a)) < 1.2) { M.proaT = W.t; m *= 0.55; } }
    amt *= m;
    if (has('Caja estanca') && P.bar >= P.barCap - 0.01 && cdOk('caja', 10)) amt -= 8;
    return amt;
  },
  onHpLoss(amt) {
    const M = W.m;
    if (has('Corazón de hierro')) { M.iron = (M.iron || 0) + amt; while (M.iron >= 25) { M.iron -= 25; for (const o of W.en) if (!o.dead && Math.hypot(o.x - P.x, o.y - P.y) < 4 + o.r) dealDmg(o, 4 * ST.P, { kind: 'aoe' }); W.fx.push({ k: 'ringfx', x: P.x, y: P.y, r: 4, t: 0, life: 0.45, col: '#ff8a6a' }); } }
    if (has('Lámpara de emergencia') && cdOk('lampara', 12)) { for (const o of W.en) o.reveal = Math.max(o.reveal, 4); P.charges = Math.min(ST.charges, P.charges + 1); }
    if (has('Eclipse') && !M.eclipse && P.hp > 0 && P.hp < ST.maxHp * 0.35) { M.eclipse = true; P.inv = 3; txt(P.x, P.y - 1, 'ECLIPSE', '#c8d4ff', true); }
    if (has('Flotador') && !M.flot && P.hp > 0 && P.hp < ST.maxHp * 0.5) { M.flot = true; healP(15); for (const o of W.en) if (common(o) && Math.hypot(o.x - P.x, o.y - P.y) < 4) { const a = Math.atan2(o.y - P.y, o.x - P.x); o.kb = { x: Math.cos(a), y: Math.sin(a), t: 0.5 }; } }
    if (has('Último refugio') && !M.ref && P.hp > 0 && P.hp < ST.maxHp * 0.3) { M.ref = true; P.bar = P.barCap; M.refugio = { x: P.x, y: P.y, until: W.t + 3 }; W.fx.push({ k: 'safe', x: P.x, y: P.y, t: 0, life: 3 }); }
  },
  onBarBreak() {
    const M = W.m;
    if (has('Caparazón') && !M.capa) { M.capa = true; P.bar = Math.min(P.barCap, 25); for (const o of W.en) if (!o.isBoss && !o.part && Math.hypot(o.x - P.x, o.y - P.y) < 4) { const a = Math.atan2(o.y - P.y, o.x - P.x); o.kb = { x: Math.cos(a), y: Math.sin(a), t: 0.5 }; } W.fx.push({ k: 'ringfx', x: P.x, y: P.y, r: 4, t: 0, life: 0.4, col: '#7fd8ff' }); }
    if (has('Branquias') && cdOk('branq', 15)) M.branqT = W.t + 4;
    if (has('Fusible de repuesto') && cdOk('fusible', 15)) M.fusible = 5;
  },
  onBarFull() { if (has('Batería en serie') && cdOk('bserie', 8)) { const t = nearestEnemy(P.x, P.y, 12); if (t) { W.fx.push({ k: 'bolt', x: P.x, y: P.y, x2: t.x, y2: t.y, t: 0, life: 0.3 }); dealDmg(t, 3 * ST.P, { kind: 'mod' }); } } this.bolsa(); },
  onHeal() { this.bolsa(); },
  bolsa() { const M = W.m; if (has('Bolsa de reserva') && !M.bolsa) { M.bolsa = true; P.temp = 15; P.tempT = 10; txt(P.x, P.y - 1, '+15 escudo', '#ffe27a'); } },
  onDodge() { const M = W.m; if (has('Transbordo') && RUN.weapon && cdOk('transb', 4)) secFire(1); if (has('Memoria muscular')) M.memT = W.t + 4; },
  rateMul() { const M = W.m; let m = 1; if (M.caldT > W.t) m *= 2; if (has('Batería de viaje') && (P.still >= 1.5 || M.batT > W.t)) { m *= 1.3; if (P.still >= 1.5) M.batT = W.t + 1; } if (M.corchoT > W.t) m *= 1.15; if (has('Altamar') && !W.en.some(e => targetable(e) && dist(e, P) < 4)) m *= 1.25; return m; },
  rangeAdd() { return has('Altamar') && !W.en.some(e => targetable(e) && dist(e, P) < 4) ? 3 : 0; },
  spdAdd() { const M = W.m; let s = 0; if (M.talonT > W.t) s += 0.25; if (M.contraT > W.t) s += 0.2; return s; },
  dashReMul() { let m = 1; if (has('Batería en paralelo') && P.bar < ST.maxBar / 2) m *= 1.3; return m; },
  freeDash() { const M = W.m; return !!(M.freeDash || (has('Tercera marea') && (W.dashes + 1) % 3 === 0) || (M.timon && M.timon.until > W.t)); },
  onDashStart(d) {
    const M = W.m;
    if (d.free) { if (M.timon && M.timon.until > W.t) { const tx = M.timon.x - P.x, ty = M.timon.y - P.y, l = Math.hypot(tx, ty) || 1; d.dx = tx / l; d.dy = ty / l; d.spd = l / d.dur; M.timon = null; M.timonUsed = true; } else if (M.freeDash) M.freeDash = false; }
    if (!d.free) M.spent++;
    if (has('Talones de espuma')) M.talonT = W.t + 2;
    if (has('Pila auxiliar') && cdOk('pila', 12)) P.bar = Math.min(P.barCap, P.bar + 8);
    M.bobina = 0;
    if (has('Cambio de vía') && (P.vx * d.dx + P.vy * d.dy) < -1.5 && cdOk('via', 4)) for (let i = -1; i <= 1; i++) modShot(Math.atan2(-d.dy, -d.dx) + i * 0.25, 0.8 * ST.P);
    if (has('Aspas')) { const a = Math.atan2(d.dy, d.dx); for (const s of [-1, 1]) modShot(a + s * Math.PI / 2, 1.5 * ST.P, { pierce: 99, life: 5 / 16, spd: 16, col: '#c8f0ff' }); }
    if (has('Vapor') && P.charges === 0 && !d.free && cdOk('vapor', 12)) W.haz.push({ k: 'zone', x: P.x, y: P.y, r: 3, tele: 0, t: 0, act: 3, vapor: true, col: '#e8f4ff', friendly: true });
    M.dashT.push(W.t); M.dashT = M.dashT.filter(t => W.t - t < 3);
    if (has('Sobrepresión') && M.dashT.length >= 2 && cdOk('sobre', 10)) M.doubleSec = 2;
    if (has('Vendaval')) { const a = Math.atan2(d.dy, d.dx); for (let i = -1; i <= 1; i++) modShot(a + i * 0.12, 1.2 * ST.P, { pierce: 99, spd: 20 }); }
    d.toma = 0;
  },
  onDashEnd(d, tr) {
    const M = W.m;
    if (has('Tercera marea') && W.dashes % 3 === 0) { tr.w *= 2; tr.mul *= 1.5; }
    if (has('Tanque extra') && M.spent >= 3 && !d.free) { M.spent = 0; tr.w *= 2; tr.bonus = (tr.bonus || 0) + 2 / 1.5; }
    if (has('Aislante') && M.aisl) { M.aisl = false; tr.mul *= 1.5; }
    if (has('Espolón') && d.passed.size) tr.mul *= 1 + Math.min(0.6, 0.1 * d.passed.size);
    if (has('Doble estela')) { const dx = P.x - d.sx, dy = P.y - d.sy, l = Math.hypot(dx, dy) || 1, nx = -dy / l * 1.5, ny = dx / l * 1.5; makeTrail(d.sx + nx, d.sy + ny, P.x + nx, P.y + ny, 0.6 * tr.mul, tr.w); }
    if (has('Quilla')) for (const o of W.en) if (common(o) && Math.hypot(o.x - P.x, o.y - P.y) < 2 + o.r) { const a = Math.atan2(o.y - P.y, o.x - P.x); o.kb = { x: Math.cos(a) * 0.7, y: Math.sin(a) * 0.7, t: 0.45 }; }
    if (has('Aro de espuma')) { for (const o of W.en) if (!o.dead && Math.hypot(o.x - P.x, o.y - P.y) < 2.5 + o.r) dealDmg(o, 2 * ST.P, { kind: 'aoe' }); W.fx.push({ k: 'ringfx', x: P.x, y: P.y, r: 2.5, t: 0, life: 0.35, col: '#d8fff7' }); }
    if (has('Luz negra')) for (const o of W.en) if (!o.dead && segDist(o.x, o.y, tr.ax, tr.ay, tr.bx, tr.by) < tr.w / 2 + 2) { o.reveal = Math.max(o.reveal, 4); o.slowT = 3; o.slowV = Math.max(o.slowV, 0.2); }
    if (has('Sal cristalina')) tr.sal = true;
    if (M.filtro) { M.filtro = false; for (const o of W.en) if (common(o) && o.r < 0.5 && segDist(o.x, o.y, tr.ax, tr.ay, tr.bx, tr.by) < 3) { o.pullX = (tr.ax + tr.bx) / 2; o.pullY = (tr.ay + tr.by) / 2; o.pullT = 2; } }
    if (has('Aterrizaje')) { M.aterr = 2; M.aterrT = W.t + 2; }
    if (has('Rompeolas') && d.passed.size >= 3 && cdOk('rompe', 5)) { for (const o of W.en) if (!o.dead && Math.hypot(o.x - P.x, o.y - P.y) < 3 + o.r) { dealDmg(o, 3 * ST.P, { kind: 'aoe' }); if (common(o)) { const a = Math.atan2(o.y - P.y, o.x - P.x); o.kb = { x: Math.cos(a) * 0.7, y: Math.sin(a) * 0.7, t: 0.5 }; } } W.fx.push({ k: 'ringfx', x: P.x, y: P.y, r: 3, t: 0, life: 0.4, col: '#b0f0ff' }); }
    if (has('Paso circular') && W.dashes % 2 === 0 && cdOk('circ', 5)) for (let i = 0; i < 8; i++) modShot(i / 8 * 6.283, ST.P, { spd: 18 });
    if (has('Eco exacto')) { const a = { ax: tr.ax, ay: tr.ay, bx: tr.bx, by: tr.by, w: tr.w }; later(1, () => { makeTrail(a.ax, a.ay, a.bx, a.by, 0.7, a.w, { echo: true }); }); }
    if (has('Timón corto') && !M.timonUsed && cdOk('timon', 9)) M.timon = { x: d.sx, y: d.sy, until: W.t + 1.2 };
    M.timonUsed = false;
    if (has('Derivación') && !tr.deriv) for (const o of W.trails) { if (o === tr || o.deriv) continue; const p = segInter({ x: tr.ax, y: tr.ay }, { x: tr.bx, y: tr.by }, { x: o.ax, y: o.ay }, { x: o.bx, y: o.by }); if (p) { tr.deriv = o.deriv = true; explode(p.x, p.y, 3, 4 * ST.P, 'aoe', '#7ff5e0'); break; } }
    if (has('Mensajera')) M.walk15 = 0;
  },
  onTrailHit(e, tr) {
    if (has('Soplete')) e.burn = 3;
    if (tr.sal) { if (common(e)) e.stun = Math.max(e.stun, 1.2); else if (e.isBoss) dealDmg(e, ST.P, { kind: 'mod' }); }
  },
  onTrailEnd(tr) {
    if (has('Faro de cola') && !tr.echo) explode(tr.bx, tr.by, 2, 2.5 * ST.P, 'aoe', '#ffe27a');
    if (has('Espuma densa')) W.m.dry = { ax: tr.ax, ay: tr.ay, bx: tr.bx, by: tr.by, until: W.t + 3 };
  },
  onCrossTrail(tr) {
    const M = W.m;
    if (has('Línea de vida') && cdOk('vida', 6)) healP(4);
    if (has('Pasarela')) M.pasarela = 4;
  },
  onDashThrough(e, d) {
    if (has('Arco trasero') && !d.arcoUsed) { d.arcoUsed = true; e.arco = true; }
    if (has('Vidrio tallado')) e.vidrio = W.t + 3;
  },
  onDashBullet(b, d) {
    if (has('Toma de tierra') && d.toma < 3 && !b.dead) { d.toma++; b.dead = true; const t = nearestEnemy(b.x, b.y, 12); if (t) fireHarpoon(t, { x: b.x, y: b.y, dmg: 3 * ST.P, kind: 'mod', home: t, col: '#ffe27a', spd: 18 }); }
  },
  onLand(e) { if (has('Red de cubierta') && Math.hypot(e.x - P.x, e.y - P.y) < 5) { e.stun = 1.5; dealDmg(e, 1.5 * ST.P, { kind: 'mod' }); } },
  onSecondary(m) {
    const M = W.m; M.secN++;
    if (M.doubleSec > 0) M.doubleSec--;
    if (M.cond) M.cond = false;
    if (has('Muelle doble') && M.secN % 3 === 0 && !M.inMuelle) { M.inMuelle = true; later(0.25, () => { secFire(0.7); M.inMuelle = false; }); }
    if (has('Chasis de cobre')) { M.chasis = (M.chasis || []).filter(t => W.t - t < 5); if (M.chasis.length < 3) { M.chasis.push(W.t); P.bar = Math.min(P.barCap, P.bar + 2); } }
    if (has('Cable de retorno') && M.secN % 5 === 0) { P.charges = Math.min(ST.charges, P.charges + 1); P.bar = Math.min(P.barCap, P.bar + 5); }
  },
  secMul() { const M = W.m; let m = 1; if (M.doubleSec > 0) m *= 2; if (M.cond) m *= 2; return m; },
  bulletBlock(b) {
    const M = W.m;
    if (has('Párpado') && cdOk('parpado', 7)) { P.bar = Math.min(P.barCap, P.bar + 5); burst(b.x, b.y, '#c8d4ff', 6, 3, 0.3); return true; }
    if (has('Piel de espejo') && cdOk('espejo', 5)) { if (b.from && !b.from.dead) { fireHarpoon(b.from, { x: b.x, y: b.y, dmg: 3 * ST.P, kind: 'mod', home: b.from, col: '#ffffff' }); } return true; }
    for (const h of W.haz) if (h.vapor && Math.hypot(b.x - h.x, b.y - h.y) < h.r) return true;
    return false;
  },
  onPull(src) {
    const M = W.m;
    if (has('Contracorriente') && cdOk('contra', 8)) { P.bar = Math.min(P.barCap, P.bar + 12); M.contraT = W.t + 3; }
    if (has('Alicates') && cdOk('alicates', 10)) { if (src && !src.dead) dealDmg(src, 2 * ST.P, { kind: 'mod' }); txt(P.x, P.y - 1, 'ANULADO', '#ffe27a'); return true; }
    return false;
  },
  hazSafe(h) {
    const M = W.m;
    if (h.stage && has('Aislante') && cdOk('aislante', 12)) { M.aisl = true; txt(P.x, P.y - 1, 'AISLADO', '#8af7ff'); return true; }
    return false;
  },
  leftPuddle() { if (has('Suela de corcho')) W.m.corchoT = W.t + 3; },
  walked(d, mv) {
    const M = W.m;
    M.bobina = (M.bobina || 0) + d;
    if (has('Mensajera')) { M.walk15 = (M.walk15 || 0) + d; if (M.walk15 >= 15 && !M.freeDash && cdOk('mens', 10)) { M.freeDash = true; M.walk15 = 0; txt(P.x, P.y - 1, 'IMPULSO GRATIS', '#7ff5e0'); } }
    if (has('Billete de ida')) { const a = Math.atan2(mv.y, mv.x); if (Math.abs(angDiff(M.dirA, a)) < 0.35) M.dirD += d; else { M.dirA = a; M.dirD = 0; } if (M.dirD >= 8 && cdOk('billete', 5)) { M.dirD = 0; modShot(a, 3 * ST.P, { pierce: 99, spd: 22, col: '#ffcf5a', size: 1.4 }); } }
    if (has('Rastro de espuma')) { M.walk10 += d; if (M.walk10 >= 10) { M.walk10 = 0; if (W.pick.filter(p => p.k === 'bubble').length < 2) W.pick.push({ k: 'bubble', x: P.x, y: P.y, t: 8 }); } }
    if (has('Carrera de fondo')) { M.walk20 += d; if (M.walk20 >= 20) { M.walk20 = 0; if (P.hp < ST.maxHp * 0.7 && cdOk('fondo', 8)) healP(5); } }
    if (has('Cometa')) { M.cometa.push({ t: W.t, d }); M.cometa = M.cometa.filter(c => W.t - c.t < 2); if (M.cometa.reduce((a, c) => a + c.d, 0) >= 8 && cdOk('cometa', 6)) { M.cometa = []; M.cometaT = W.t + 3; txt(P.x, P.y - 1, '¡COMETA!', '#ffcf5a'); } }
  },
  regen(dt) {
    const M = W.m;
    if (M.branqT > W.t) P.bar = Math.min(P.barCap, P.bar + 3 * dt);
    if (has('Agua dulce') && P.bar >= P.barCap - 0.01) { M.agua = (M.agua || 0) + dt; if (M.agua >= 6) { M.agua = 0; if (P.hp < ST.maxHp) healP(2); } }
    if (has('Señal fija') && P.lock && !P.lock.dead && P.lockT >= 3) P.bar = Math.min(P.barCap, P.bar + 4 * dt);
    if (has('Chorro a presión') && P.lock && !P.lock.dead && P.lockT >= 2 && cdOk('chorro', 5)) { fireHarpoon(P.lock, { dmg: 4 * ST.P, kind: 'mod', col: '#4aa0ff', size: 1.6, spd: 26, home: P.lock }); }
    if (has('Silenciador') && W.t - P.lastHit >= 4 && nearestEnemy(P.x, P.y, ST.range) && cdOk('silen', 8)) for (let i = 0; i < 3; i++) later(i * 0.1, () => { const t = nearestEnemy(P.x, P.y, ST.range); if (t) fireHarpoon(t, { dmg: 0.8 * ST.P, primary: false, col: '#d8d8ff' }); });
    if (has('Sonar') && cdOk('sonar', 9)) { for (const o of W.en) if (Math.hypot(o.x - P.x, o.y - P.y) < 8) { o.reveal = Math.max(o.reveal, 4); o.sonar = W.t + 4; } W.fx.push({ k: 'ringfx', x: P.x, y: P.y, r: 8, t: 0, life: 0.7, col: '#7af0ff' }); }
    if (has('Visión profunda')) for (const o of W.en) if (o.hidden && Math.hypot(o.x - P.x, o.y - P.y) < 6) o.reveal = Math.max(o.reveal, 0.3);
    if (has('Cepillo de sal') && W.en.filter(o => targetable(o) && Math.hypot(o.x - P.x, o.y - P.y) < 3).length >= 4 && cdOk('cepillo', 6)) { for (const o of W.en) if (!o.dead && Math.hypot(o.x - P.x, o.y - P.y) < 3 + o.r) dealDmg(o, 2 * ST.P, { kind: 'aoe' }); W.fx.push({ k: 'ringfx', x: P.x, y: P.y, r: 3, t: 0, life: 0.35, col: '#ffffff' }); }
    if (has('Núcleo magnético') && P.lock && !P.lock.dead && cdOk('nucleo', 12)) for (const o of W.en) if (common(o) && o !== P.lock && Math.hypot(o.x - P.lock.x, o.y - P.lock.y) < 3) { o.pullX = P.lock.x; o.pullY = P.lock.y; o.pullT = 0.8; }
    if (has('Pararrayos') && cdOk('rayo', 10)) { const t = nearestEnemy(P.x, P.y, 12); if (t) { W.fx.push({ k: 'bolt', x: P.x, y: P.y - 3, x2: t.x, y2: t.y, t: 0, life: 0.3 }); dealDmg(t, 2.5 * ST.P, { kind: 'mod' }); chainZap(t, 1.25 * ST.P, 2, 5, t); } else M.cd.rayo = -99; }
    if (has('Escolta')) { const t = W.en.find(o => targetable(o) && Math.hypot(o.x - P.x, o.y - P.y) < 3); if (t && cdOk('escolta', 3)) { fireHarpoon(t, { x: P.x + 0.8, y: P.y - 0.8, dmg: 2 * ST.P, kind: 'mod', home: t, col: '#ffffff' }); if (common(t)) { const a = Math.atan2(t.y - P.y, t.x - P.x); t.kb = { x: Math.cos(a) * 0.6, y: Math.sin(a) * 0.6, t: 0.4 }; } } }
    if (has('Ciclón') && cdOk('ciclon', 15)) W.haz.push({ k: 'zone', x: P.x, y: P.y, r: 3, tele: 0, t: 0, act: 4, edps: ST.P, cyclone: true, col: '#9ff7ff', friendly: true, move: (h) => { for (const o of W.en) if (common(o) && Math.hypot(o.x - h.x, o.y - h.y) < h.r + 1) { o.pullX = h.x; o.pullY = h.y; o.pullT = 0.2; } } });
    if (has('Ojo de la calma')) { if (P.still >= 1 && !M.calm) { M.calm = { x: P.x, y: P.y }; W.fx.push({ k: 'calm', x: P.x, y: P.y, t: 0, life: 99, ref: M }); } else if (M.calm && Math.hypot(P.x - M.calm.x, P.y - M.calm.y) > 2.5) M.calm = null; }
    if (has('Faro de bolsillo') && cdOk('faro', 8)) { const t = P.lock && !P.lock.dead ? P.lock : nearestEnemy(P.x, P.y, 14); if (t) { const a = Math.atan2(t.y - P.y, t.x - P.x); M.cone = { a, until: W.t + 3 }; } }
    if (M.cone && M.cone.until > W.t) { M.coneTick = (M.coneTick || 0) + dt; for (const o of W.en) { const d = Math.hypot(o.x - P.x, o.y - P.y), a = Math.atan2(o.y - P.y, o.x - P.x); if (d < 7 && Math.abs(angDiff(M.cone.a, a)) < 0.35) { o.reveal = Math.max(o.reveal, 0.5); if (M.coneTick >= 1) dealDmg(o, ST.P, { kind: 'mod' }); } } if (M.coneTick >= 1) M.coneTick = 0; }
    if (has('Réplica') && cdOk('replica', 12)) { W.allies.push({ x: P.x - 1, y: P.y, t: 0, life: 4, fire: 0 }); }
    for (let i = W.allies.length - 1; i >= 0; i--) { const a = W.allies[i]; a.t += dt; a.fire += dt; if (a.fire >= 0.25) { a.fire = 0; const t = nearestEnemy(a.x, a.y, ST.range); if (t) fireHarpoon(t, { x: a.x, y: a.y, dmg: 0.6 * ST.P, primary: false, col: '#9ff7ff' }); } a.x = lerp(a.x, P.x - 1.2, dt * 3); a.y = lerp(a.y, P.y + 0.3, dt * 3); if (a.t >= a.life) W.allies.splice(i, 1); }
    // vapor destruye proyectiles normales
    for (const h of W.haz) if (h.vapor) for (const b of W.ebul) if (!b.blade && Math.hypot(b.x - h.x, b.y - h.y) < h.r) b.dead = true;
  },
};
