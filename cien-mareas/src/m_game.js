// ===== CIEN MAREAS — partida, jugadora, enemigos, rondas =====
let RUN = null;      // partida en curso (se guarda)
let W = null;        // estado de la ronda
let P = null;        // Vera
let ST = null;       // estadísticas calculadas
let STATE = 'menu';  // menu | play | pause | between | dead | win

const has = n => RUN && (RUN.mods.includes(n) || RUN.specials.includes(n) || RUN.perk === n);

function newRun(legacy) {
  RUN = { round: 1, piezas: 0, hp: 100, picks: [], mods: [], stored: [], weapon: null, specials: [], perk: null, baliza: 0, placa: 0,
    salv: false, lenses: 0, legacy: legacy || null, kills: 0, retos: 0, history: [], endless: 0, last: null, freeRe: 0, revUsed: false };
  if (legacy === 'La ingeniera') RUN.weapon = 'Gaviota';
  calcStats(); RUN.hp = ST.maxHp; META.runs++; saveMeta();
}

function calcStats() {
  const s = { maxHp: 100, maxBar: 20, spd: 0, rate: 0, P: 12 + 3 * RUN.lenses + (RUN.endless ? 3 * RUN.endless : 0), crit: 5, dmg: 0, trailDmg: 0, trailDur: 3, dashRe: 4, charges: 2, armor: 0,
    barRegen: 5, barDelay: 5, vsHigh: 0, vsLow: 0, vsBoss: 0, dashDist: 4, trailW: 1, iframe: 0.22, range: 11, secCd: 1 };
  const map = { dmg: 'dmg', rate: 'rate', trailDmg: 'trailDmg', crit: 'crit', vsHigh: 'vsHigh', vsLow: 'vsLow', vsBoss: 'vsBoss', maxHp: 'maxHp', speed: 'spd', maxBar: 'maxBar', dashRe: 'dashRe', armor: 'armor', barRegen: 'barRegen', trailDur: 'trailDur' };
  for (const p of RUN.picks) { const f = FIXED[p]; if (f) s[map[f.k]] += f.v; }
  if (has('Pase libre')) s.charges += 1;
  if (has('Línea rápida')) { s.dashDist += 1.5; s.trailW += 0.5; }
  if (has('Vagón blindado')) s.maxBar += 25;
  if (has('Filo largo')) { s.trailDur += 1.5; s.trailDmg += 0.3; }
  if (has('Corazón de hierro')) s.maxHp += 35;
  if (has('Velas')) s.spd += 0.12;
  if (has('Batería en serie')) s.maxBar += 20;
  if (has('Casco doble')) { s.maxHp += 12; s.maxBar += 12; }
  if (has('Paso fantasma')) { s.iframe += 0.18; s.trailDmg += 0.2; }
  if (has('Generador de reserva')) { s.barDelay -= 2; s.barRegen += 3; }
  if (has('Montaje en serie')) s.secCd = 0.75;
  if (RUN.legacy === 'La guardiana') { s.maxBar += 25; s.rate -= 0.10; }
  if (RUN.legacy === 'La ingeniera') s.maxHp -= 20;
  if (RUN.legacy === 'La navegante') { s.charges += 1; s.maxBar = 0; }
  s.crit = Math.min(80, s.crit); s.spd = Math.min(0.6, s.spd); s.armor = Math.min(0.65, s.armor); s.dashRe = Math.max(1.2, s.dashRe);
  ST = s;
}

function scaleOf(r) { const rb = (r.n - 1) % 10; const e = RUN.endless; return { hp: (1 + 0.2 * r.b) * (1 + 0.025 * rb) * (1 + 0.35 * e), dmg: (1 + 0.08 * r.b) * (1 + 0.15 * e) }; }
function maxAlive(b) { return b < 3 ? 22 : b < 7 ? 30 : 38; }

// ---------- inicio de ronda ----------
function startRound() {
  const r = ROUNDS[(RUN.round - 1) % 100];
  calcStats();
  W = { r, t: 0, sc: scaleOf(r), en: [], shots: [], ebul: [], trails: [], haz: [], fx: [], parts: [], texts: [], pick: [], obs: [], mines: [], allies: [],
    spawnQ: [], waveI: 0, boss: null, done: false, endT: 0, doneT: 0, obj: null, kills: 0, shake: 0, flash: 0, hpLoss: 0, tookDmg: {}, dashes: 0,
    retoFail: false, retoCount: 0, puddleT: 0, darkT: 0, windT: 0, wind: null, hazT: 5, trickle: 6, phaseT: 0, phaseN: 0, lightT: 0, banner: null, msg: [], later: [], trace: [], wall: 0, paraT: 0 };
  P = { x: ARENA_W / 2, y: ARENA_H * 0.62, r: 0.42, face: -Math.PI / 2, hp: Math.min(RUN.hp, ST.maxHp), bar: ST.maxBar + (RUN.placa ? 15 : 0), barCap: ST.maxBar + (RUN.placa ? 15 : 0),
    dash: null, charges: ST.charges, chargeT: 0, inv: 0, imm: 0, lastHit: -99, fireT: 0, lock: null, lockT: 0, slowT: 0, slowV: 0, vx: 0, vy: 0, walk: 0, shotN: 0,
    hurtFlash: 0, moving: false, pushT: 0, pushX: 0, pushY: 0, carry: null, secT: 0, secN: 0, temp: 0, tempT: 0, still: 0, boost: {} };
  RUN.placa = 0;
  buildArena(r);
  MODS.roundStart();
  if (r.boss) { spawnBoss(r); MUSIC.mode = 'boss'; SFX.play('boss'); } else MUSIC.mode = 'fight';
  if (r.obj) setupObjective(r);
  W.banner = { t: 0, title: (r.n < 10 ? '0' : '') + r.n + ' · ' + r.name, sub: typeLabel(r) + ' — ' + r.goal };
  STATE = 'play';
  saveCur();
}
function typeLabel(r) { return { LIMPIEZA: 'Limpieza', RESISTENCIA: 'Resistencia', OBJETIVO: 'Objetivo', MINIJEFE: 'Minijefe', JEFE: 'Jefe' }[r.type]; }

function buildArena(r) {
  // columnas/cajas según barrio (deterministas por ronda)
  let s = r.n * 9301 + 49297; const rr = () => { s = (s * 9301 + 49297) % 233280; return s / 233280; };
  const n = r.boss ? (BOSSES[r.n].pillars || 2) : 3 + Math.floor(rr() * 3);
  const spots = [];
  if (r.boss) { const pts = [[0.25, 0.3], [0.75, 0.3], [0.22, 0.75], [0.78, 0.75]]; for (let i = 0; i < n; i++) spots.push({ x: pts[i][0] * ARENA_W, y: pts[i][1] * ARENA_H, r: 0.75, kind: 'pillar' }); }
  else for (let i = 0; i < n * 3 && spots.length < n; i++) {
    const o = { x: 3 + rr() * (ARENA_W - 6), y: 3 + rr() * (ARENA_H - 6), r: 0.55 + rr() * 0.35, kind: rr() < 0.5 ? 'crate' : 'barrel' };
    if (Math.hypot(o.x - ARENA_W / 2, o.y - ARENA_H * 0.62) < 3.5) continue;
    if (spots.some(p => Math.hypot(p.x - o.x, p.y - o.y) < 3.5)) continue;
    spots.push(o);
  }
  W.obs = spots;
  W.seed = r.n;
}

// ---------- entradas y oleadas ----------
const ENTR = () => [
  { x: ARENA_W * 0.2, y: -0.4 }, { x: ARENA_W * 0.5, y: -0.4 }, { x: ARENA_W * 0.8, y: -0.4 },
  { x: ARENA_W * 0.2, y: ARENA_H + 0.4 }, { x: ARENA_W * 0.5, y: ARENA_H + 0.4 }, { x: ARENA_W * 0.8, y: ARENA_H + 0.4 },
  { x: -0.4, y: ARENA_H * 0.3 }, { x: -0.4, y: ARENA_H * 0.7 }, { x: ARENA_W + 0.4, y: ARENA_H * 0.3 }, { x: ARENA_W + 0.4, y: ARENA_H * 0.7 }];
function queueWave(list, spreadT) {
  const ents = ENTR().filter(e => Math.hypot(e.x - P.x, e.y - P.y) > 6); shuffle(ents);
  let k = 0, ei = 0;
  const total = list.reduce((a, b) => a + b[1], 0);
  const perEnt = Math.max(3, Math.ceil(total / 3));
  for (const [type, cnt] of list) for (let i = 0; i < cnt; i++) {
    const e = ents[Math.floor(k / perEnt) % ents.length];
    W.spawnQ.push({ type, x: e.x, y: e.y, at: W.t + 1.2 + (k % perEnt) * ((spreadT || 4) / perEnt), ent: e }); k++;
  }
  // aviso parpadeante en cada entrada usada
  const used = new Set(W.spawnQ.map(q => q.ent));
  for (const e of used) W.fx.push({ k: 'entry', x: e.x, y: e.y, t: 0, life: 1.4 + (spreadT || 4) });
  SFX.play('spawn');
}
function updSpawns() {
  const cap = maxAlive(W.r.b);
  for (let i = W.spawnQ.length - 1; i >= 0; i--) {
    const q = W.spawnQ[i]; if (q.at > W.t) continue;
    if (W.en.filter(e => !e.part && !e.isBoss).length >= cap) { q.at = W.t + 0.5; continue; }
    W.spawnQ.splice(i, 1);
    spawnEnemy(q.type, q.x + rand(-0.6, 0.6), q.y + rand(-0.6, 0.6));
  }
}
function spawnEnemy(type, x, y, o) {
  const d = ETYPES[type]; const sc = W.sc;
  const e = { type, d, x, y, vx: 0, vy: 0, r: d.r, hp: d.hp * sc.hp, maxHp: d.hp * sc.hp, dmg: d.dmg * sc.dmg, spd: d.spd * rand(0.92, 1.08), face: Math.atan2(P.y - y, P.x - x),
    st: 'move', stT: rand(0.5, 1.5), slowT: 0, slowV: 0, stun: 0, reveal: 0, flash: 0, ccd: 0, temp: 0, elite: !!d.elite, id: Math.random(), bob: rand(6.28), age: 0, enter: 0.5, hitN: 0, hitT: 0, noHeal: 0, burn: 0, lastSrc: null, mark: 0 };
  if (type === 'fantasma') e.hidden = true;
  if (type === 'topo') { e.st = 'under'; e.stT = 1.5; }
  if (type === 'reflector') { e.st = 'shield'; e.stT = 2; }
  if (o) Object.assign(e, o);
  W.en.push(e); return e;
}

// ---------- utilidades de combate ----------
function targetable(e) { return !e.dead && !(e.hidden && e.reveal <= 0) && e.st !== 'under' && e.st !== 'air' && !e.noTarget && e.enter <= 0.2; }
function nearestEnemy(x, y, range, excl) {
  let best = null, bd = range; for (const e of W.en) { if (!targetable(e) || (excl && excl.has(e))) continue; if (e.part && e.hp > 1e8 && e.sil) continue; let d = Math.hypot(e.x - x, e.y - y) - e.r; if (d >= range) continue; if (e.invul) d += 8; if (d < bd) { bd = d; best = e; } } return best;
}
function losBlocked(ax, ay, bx, by) { for (const o of W.obs) if (segDist(o.x, o.y, ax, ay, bx, by) < o.r * 0.9) return true; return false; }
function txt(x, y, s, col, big) { if (W.texts.length > 60) W.texts.shift(); W.texts.push({ x, y, s, col: col || '#fff', t: 0, big: !!big, vx: rand(-0.6, 0.6) }); }
function burst(x, y, col, n, spd, life, size) { if (SET.fx === 'bajo') n = Math.ceil(n / 3); for (let i = 0; i < n; i++) { if (W.parts.length > 420) W.parts.shift(); const a = rand(6.283), v = rand(0.3, 1) * (spd || 4); W.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 0, life: (life || 0.5) * rand(0.6, 1.2), col, s: (size || 0.09) * rand(0.6, 1.3) }); } }
function shake(v) { if (SET.shake) W.shake = Math.min(0.5, Math.max(W.shake, v)); }

// daño a enemigos
function dealDmg(e, base, info) {
  if (e.dead) return 0;
  if (e.onDmg && e.onDmg(e, info) === false) { e.flash = 0.1; return 0; }
  if (e.invul) { if (info.kind === 'shot') { txt(e.x, e.y - e.r, '0', '#8aa'); } return 0; }
  let amt = base;
  const fromA = info.fx !== undefined ? Math.atan2(info.fy - e.y, info.fx - e.x) : null;
  let crit = false;
  if (info.kind === 'shot' || info.kind === 'sec') {
    let cc = ST.crit + MODS.critAdd(e, info);
    if (info.forceCrit) cc = 100;
    if (Math.random() * 100 < Math.min(95, cc)) { crit = true; amt *= 2; }
  }
  info.crit = crit;
  amt *= 1 + ST.dmg + MODS.dmgAdd(e, info);
  const hpFrac = e.hp / e.maxHp;
  if (info.kind === 'shot' || info.kind === 'sec') { amt *= 1 + (hpFrac > 0.5 ? ST.vsHigh : ST.vsLow); }
  if (e.elite || e.isBoss) amt *= 1 + ST.vsBoss;
  if (info.kind === 'trail') amt *= 1 + ST.trailDmg;
  // placas frontales (blindado / jefe con escudo frontal)
  if ((e.type === 'blindado' || e.front) && fromA !== null && info.kind !== 'trail' && info.kind !== 'aoe' && !info.ignoreFront) {
    if (Math.abs(angDiff(e.face, fromA)) < 1.05) { let red = e.type === 'blindado' ? 0.7 : e.front; if (has('Punta de cincel')) red *= 0.5; amt *= 1 - red; info.plate = true; if (Math.random() < 0.5) burst(e.x + Math.cos(e.face) * e.r, e.y + Math.sin(e.face) * e.r, '#ffe9a0', 3, 5, 0.25, 0.06); SFX.play('plate'); }
    else if (e.type === 'blindado') info.back = true;
  }
  // reflector: refleja los tiros de frente
  if (e.type === 'reflector' && e.st === 'shield' && fromA !== null && info.kind === 'shot' && Math.abs(angDiff(e.face, fromA)) < 1.2) {
    const a = Math.atan2(P.y - e.y, P.x - e.x); W.ebul.push({ x: e.x, y: e.y, vx: Math.cos(a) * 9, vy: Math.sin(a) * 9, r: 0.18, dmg: e.dmg * 0.8, life: 3, src: 'reflector', col: '#fff', refl: true });
    burst(e.x, e.y, '#fff', 4, 5, 0.3); return 0;
  }
  if (e.type === 'reflector' && e.st === 'open') amt *= 1.5;
  if (e.weakT > 0) amt *= 2;
  if (e.mazoStun > 0) amt *= 2;
  if (e.isBoss) amt *= bossDmgMul(e, info);
  amt *= MODS.dmgMul(e, info);
  if (amt <= 0) return 0;
  if (e.temp > 0) { const a = Math.min(e.temp, amt); e.temp -= a; amt -= a; }
  e.hp -= amt; e.flash = 0.1; e.lastSrc = info;
  if (info.kind === 'shot' || info.kind === 'sec') { e.hitN = (e.hitT > 0 ? e.hitN : 0) + 1; e.hitT = 2; }
  if (amt >= 1 || crit) txt(e.x + rand(-0.2, 0.2), e.y - e.r - 0.2, Math.round(amt), crit ? '#ffcf5a' : info.kind === 'trail' ? '#7ff5e0' : '#fff', crit);
  SFX.play(crit ? 'crit' : 'hit');
  MODS.onHit(e, info, amt);
  if (e.hp <= 0) killEnemy(e, info);
  return amt;
}
function killEnemy(e, info) {
  if (e.dead) return; e.dead = true;
  if (e.part) { partBroken(e); if (e.onBreak) e.onBreak(); return; }
  if (e.isBoss) { bossDefeated(e); return; }
  W.kills++; RUN.kills++; META.kills++;
  burst(e.x, e.y, e.d ? e.d.col : '#fff', 14, 5, 0.6, 0.11); burst(e.x, e.y, '#d8fff7', 6, 3, 0.4, 0.07);
  W.fx.push({ k: 'splat', x: e.x, y: e.y, t: 0, life: 0.5, r: e.r * 1.6, col: e.d ? e.d.col : '#fff' });
  SFX.play('kill');
  if (e.type === 'hinchado') W.haz.push({ k: 'circle', x: e.x, y: e.y, r: 2.5, tele: 1.2, t: 0, dmg: e.dmg, hitE: true, src: 'hinchado', boom: true, col: '#8ad14f' });
  if (e.type === 'medusa') W.haz.push({ k: 'zone', x: e.x, y: e.y, r: 1.4, tele: 0, t: 0, act: 4, slow: 0.35, puddle: true, col: '#9ad8ff' });
  if (e.host) { e.host.temp = Math.max(0, e.host.temp - 6 * W.sc.hp); }
  if (Math.random() < 0.05 + (e.elite ? 0.15 : 0)) W.pick.push({ k: 'heal', x: e.x, y: e.y, t: 0 });
  // retos
  const rc = W.r.rc;
  if (rc.k === 'backkills' && e.type === 'blindado' && info && info.back) W.retoCount++;
  if (rc.k === 'boomkills' && info && info.kind === 'boom') W.retoCount++;
  if (rc.k === 'trailtype' && e.type === rc.t && info && info.kind === 'trail') W.retoCount++;
  if (rc.k === 'killtype' && e.type === rc.t) W.retoCount++;
  if (rc.k === 'mazostun' && e.type === 'mazo' && e.mazoStun > 0) W.retoCount++;
  if (info && info.trail) { info.trail.kills = (info.trail.kills || 0) + 1; if (rc.k === 'trailkills' && info.trail.kills >= rc.v) W.retoCount = Math.max(W.retoCount, rc.v); }
  MODS.onKill(e, info);
}

// daño a Vera
function hurtP(amt, src, from) {
  if (STATE !== 'play' || W.done) return;
  if (P.dash || P.inv > 0) { if (P.dash && !P.dash.dodged) { P.dash.dodged = true; MODS.onDodge(); } return; }
  if (P.imm > 0) return;
  amt = MODS.hurtMod(amt, src, from);
  amt *= 1 - ST.armor;
  if (amt <= 0) return;
  W.tookDmg[src || 'x'] = true;
  P.lastHit = W.t; P.imm = 0.65; P.hurtFlash = 0.25; shake(0.18); vibrate(25);
  if (P.temp > 0) { const a = Math.min(P.temp, amt); P.temp -= a; amt -= a; }
  if (P.bar > 0) { const a = Math.min(P.bar, amt); P.bar -= a; amt -= a; SFX.play('bar'); if (P.bar <= 0) { SFX.play('barbreak'); burst(P.x, P.y, '#7fd8ff', 16, 6, 0.5); MODS.onBarBreak(); } }
  if (amt > 0) {
    P.hp -= amt; W.hpLoss += amt; SFX.play('hurt'); txt(P.x, P.y - 0.8, '-' + Math.round(amt), '#ff6b6b', true);
    burst(P.x, P.y, '#ff8080', 8, 4, 0.4); MODS.onHpLoss(amt);
    if (P.hp <= 0) playerDown();
  }
}
function playerDown() {
  if (has('Última oportunidad') && W.r.n === 100 && !RUN.ultUsed) { RUN.ultUsed = true; W.revived = true; P.hp = 60; P.inv = 3; txt(P.x, P.y - 1, '¡ÚLTIMA OPORTUNIDAD!', '#ffcf5a', true); SFX.play('heal'); return; }
  if (has('Salvavidas') && !RUN.salv) { RUN.salv = true; W.revived = true; P.hp = ST.maxHp * 0.35; P.inv = 2; txt(P.x, P.y - 1, '¡SALVAVIDAS!', '#5ef0d0', true); SFX.play('heal'); return; }
  P.hp = 0; STATE = 'dead'; SFX.play('lose'); MUSIC.mode = 'calm';
  burst(P.x, P.y, '#ffcf5a', 30, 7, 1);
  setTimeout(() => UI.death(), 900);
}

// ---------- disparo de Vera ----------
function fireHarpoon(target, opts) {
  const o = opts || {};
  const sx = o.x !== undefined ? o.x : P.x, sy = o.y !== undefined ? o.y : P.y;
  let a = o.a;
  if (a === undefined) { const tx = target.x + target.vx * 0.12, ty = target.y + target.vy * 0.12; a = Math.atan2(ty - sy, tx - sx); }
  const spd = o.spd || 24;
  const s = { x: sx + Math.cos(a) * 0.4, y: sy + Math.sin(a) * 0.4, ox: sx, oy: sy, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd, a, dmg: o.dmg !== undefined ? o.dmg : ST.P, life: o.life || (ST.range + (o.range || 0)) / spd + 0.05,
    pierce: o.pierce || 0, hit: new Set(), primary: !!o.primary, kind: o.kind || 'shot', col: o.col || '#ffe9b0', bounce: o.bounce || 0, home: o.home || null, ret: o.ret || 0, sx, sy, forceCrit: o.forceCrit, extra: o.extra || 0, tag: o.tag, rebaba: o.rebaba, glass: o.glass, prism: o.prism, size: o.size || 1, ignoreFront: o.ignoreFront };
  W.shots.push(s); return s;
}
function updPlayerFire(dt) {
  let rate = 4 * (1 + ST.rate) * MODS.rateMul();
  P.fireT += dt;
  const interval = 1 / rate;
  if (P.fireT < interval) return;
  // objetivo
  let t = P.lock && targetable(P.lock) && dist(P, P.lock) < ST.range + MODS.rangeAdd() + 2 ? P.lock : null;
  if (P.lock && !t && (P.lock.dead)) { P.lock = null; }
  if (!t) t = nearestEnemy(P.x, P.y, ST.range + MODS.rangeAdd());
  if (!t) { P.fireT = interval; return; }
  P.fireT -= interval; if (P.fireT > interval) P.fireT = 0;
  P.face = Math.atan2(t.y - P.y, t.x - P.x);
  P.shotN++;
  const s = fireHarpoon(t, { primary: true });
  s.target = t;
  MODS.onShot(s, t);
  SFX.play('shot');
  W.fx.push({ k: 'muzzle', x: P.x + Math.cos(P.face) * 0.55, y: P.y + Math.sin(P.face) * 0.55, a: P.face, t: 0, life: 0.08 });
}
function updShots(dt) {
  for (let i = W.shots.length - 1; i >= 0; i--) {
    const s = W.shots[i];
    if (s.home && !s.home.dead) { const a = Math.atan2(s.home.y - s.y, s.home.x - s.x); const sp = Math.hypot(s.vx, s.vy); const cur = Math.atan2(s.vy, s.vx); const na = cur + clamp(angDiff(cur, a), -8 * dt, 8 * dt); s.vx = Math.cos(na) * sp; s.vy = Math.sin(na) * sp; s.a = na; }
    const ox = s.ox !== undefined ? s.ox : s.x, oy = s.oy !== undefined ? s.oy : s.y; s.ox = undefined; s.oy = undefined;
    s.x += s.vx * dt; s.y += s.vy * dt; s.life -= dt;
    let rm = s.life <= 0;
    // paredes
    if (s.x < 0 || s.x > ARENA_W || s.y < 0 || s.y > ARENA_H) {
      if (s.bounce > 0) { s.bounce--; if (s.x < 0 || s.x > ARENA_W) s.vx *= -1; else s.vy *= -1; s.x = clamp(s.x, 0, ARENA_W); s.y = clamp(s.y, 0, ARENA_H); const t = nearestEnemy(s.x, s.y, 6, s.hit); if (t) { const a = Math.atan2(t.y - s.y, t.x - s.x); const sp = Math.hypot(s.vx, s.vy); s.vx = Math.cos(a) * sp; s.vy = Math.sin(a) * sp; } s.a = Math.atan2(s.vy, s.vx); s.dmg *= 0.8; s.life = 0.6; }
      else rm = true;
    }
    for (const o of W.obs) if (Math.hypot(s.x - o.x, s.y - o.y) < o.r) { rm = true; burst(s.x, s.y, '#c8a070', 3, 3, 0.25, 0.05); break; }
    if (!rm) for (const e of W.en) {
      if (e.dead || s.hit.has(e) || !targetable(e) && !(e.hidden && e.type === 'fantasma' && false)) continue;
      if (segDist(e.x, e.y, ox, oy, s.x, s.y) < e.r + 0.12 * s.size) {
        s.hit.add(e);
        const info = { kind: s.kind, fx: s.x - s.vx * 0.05, fy: s.y - s.vy * 0.05, primary: s.primary, shot: s, forceCrit: s.forceCrit, ignoreFront: s.ignoreFront };
        dealDmg(e, s.dmg + s.extra, info);
        burst(s.x, s.y, s.col, 4, 4, 0.2, 0.06);
        if (s.onHit) s.onHit(e, info);
        if (s.rebaba) { s.rebaba = false; s.dmg *= 0.6; const t = nearestEnemy(e.x, e.y, 6, s.hit); if (t) { const a = Math.atan2(t.y - s.y, t.x - s.x); const sp = Math.hypot(s.vx, s.vy); s.vx = Math.cos(a) * sp; s.vy = Math.sin(a) * sp; s.a = a; s.life = 0.6; continue; } }
        if (info.crit && s.glass) { s.glass = false; s.dmg *= 0.7; continue; }
        if (s.pierce > 0) { s.pierce--; continue; }
        rm = true; break;
      }
    }
    if (rm && s.ret > 0 && !s.returning) { s.returning = true; rm = false; s.vx *= -1; s.vy *= -1; s.a += Math.PI; s.life = Math.hypot(s.x - s.sx, s.y - s.sy) / Math.hypot(s.vx, s.vy); s.dmg *= s.ret; s.hit = new Set(); }
    if (rm) W.shots.splice(i, 1);
  }
}

// ---------- impulso y estela ----------
function tryDash(dx, dy) {
  if (STATE !== 'play' || P.dash) return;
  let free = MODS.freeDash();
  if (P.charges < 1 && !free) { SFX.play('nope'); return; }
  let l = Math.hypot(dx, dy);
  if (l < 0.1) { const m = INPUT.move(); if (Math.hypot(m.x, m.y) > 0.1) { dx = m.x; dy = m.y; } else { dx = Math.cos(P.face); dy = Math.sin(P.face); } l = Math.hypot(dx, dy); }
  dx /= l; dy /= l;
  if (!free) P.charges--;
  W.dashes++;
  const dd = ST.dashDist;
  P.dash = { t: 0, dur: 0.22, sx: P.x, sy: P.y, dx, dy, spd: dd / 0.22, passed: new Set(), dodged: false, free };
  P.inv = Math.max(P.inv, ST.iframe);
  SFX.play('dash'); vibrate(12);
  MODS.onDashStart(P.dash);
}
function endDash() {
  const d = P.dash; P.dash = null;
  const tr = makeTrail(d.sx, d.sy, P.x, P.y, 1, ST.trailW);
  // fantasmas atravesados quedan revelados
  let rev = 0;
  for (const e of W.en) if (e.type === 'fantasma' && segDist(e.x, e.y, d.sx, d.sy, P.x, P.y) < 1.2) { if (e.reveal <= 0) rev++; e.reveal = 4; }
  if (W.r.rc.k === 'reveal' && rev >= W.r.rc.v) W.retoCount = W.r.rc.v;
  if (W.boss && !W.boss.dead) {
    if (W.boss.shadowCheck) W.boss.shadowCheck(tr);
    if (W.boss.copyDash) { const ax = d.sx, ay = d.sy, bx = P.x, by = P.y; later(2, () => W.haz.push({ k: 'band', ax, ay, bx, by, w: 0.9, tele: 0.15, t: 0, act: 2, dmg: LDMG(), rate: 0.7, col: '#ff5a5a', src: 'boss', snd: false })); }
  }
  MODS.onDashEnd(d, tr);
  SFX.play('trail');
}
function makeTrail(ax, ay, bx, by, mul, w, o) {
  const tr = Object.assign({ ax, ay, bx, by, w: w || 1, t: 0, life: ST.trailDur, mul: mul || 1, hit: new Set(), kills: 0, id: Math.random(), crossed: false }, o || {});
  if (Math.hypot(bx - ax, by - ay) < 0.2) { tr.bx = ax + 0.2; }
  W.trails.push(tr); return tr;
}
function updTrails(dt) {
  for (let i = W.trails.length - 1; i >= 0; i--) {
    const tr = W.trails[i]; tr.t += dt;
    if (tr.t >= tr.life) { MODS.onTrailEnd(tr); W.trails.splice(i, 1); continue; }
    for (const e of W.en) {
      if (e.dead || tr.hit.has(e) || e.st === 'under' || e.st === 'air') continue;
      if (segDist(e.x, e.y, tr.ax, tr.ay, tr.bx, tr.by) < tr.w / 2 + e.r) {
        tr.hit.add(e);
        if (e.hidden) e.reveal = Math.max(e.reveal, 4);
        e.slowT = 1.5; e.slowV = Math.max(e.slowV, 0.35);
        dealDmg(e, 1.5 * ST.P * tr.mul, { kind: 'trail', trail: tr });
        MODS.onTrailHit(e, tr);
      }
    }
    // cruzar a pie una estela propia
    if (!P.dash && segDist(P.x, P.y, tr.ax, tr.ay, tr.bx, tr.by) < tr.w / 2 + P.r && tr.t > 0.3 && !tr.crossed) { tr.crossed = true; MODS.onCrossTrail(tr); }
  }
}

// ---------- actualización de Vera ----------
function updPlayer(dt) {
  P.inv = Math.max(0, P.inv - dt); P.imm = Math.max(0, P.imm - dt); P.hurtFlash = Math.max(0, P.hurtFlash - dt);
  if (P.tempT > 0) { P.tempT -= dt; if (P.tempT <= 0) P.temp = 0; }
  // recarga de cargas
  if (P.charges < ST.charges) { P.chargeT += dt * MODS.dashReMul(); const need = ST.dashRe * (has('Sin descanso') && W.r.n === 100 ? 0.6 : 1); if (P.chargeT >= need) { P.chargeT = 0; P.charges++; } } else P.chargeT = 0;
  // barrera
  if (W.t - P.lastHit >= ST.barDelay && P.bar < P.barCap) { P.bar = Math.min(P.barCap, P.bar + ST.barRegen * dt); if (P.bar >= P.barCap) MODS.onBarFull(); }
  if (P.barCap > ST.maxBar && P.bar <= ST.maxBar) P.barCap = ST.maxBar;
  MODS.regen(dt);
  // movimiento
  const m = INPUT.move();
  let spd = 5 * (1 + ST.spd + MODS.spdAdd());
  let slow = 0;
  if (P.slowT > 0) { P.slowT -= dt; slow = P.slowV; }
  let inPuddle = false;
  for (const h of W.haz) if (h.k === 'zone' && h.t >= h.tele && Math.hypot(P.x - h.x, P.y - h.y) < h.r) { if (h.slow) { inPuddle = inPuddle || h.puddle; if (!(h.puddle && has('Suela de corcho'))) slow = Math.max(slow, h.slow * (has('Pasos firmes') ? 0.5 : 1)); } }
  if (inPuddle) W.puddleT += dt;
  if (P.wasPuddle && !inPuddle) MODS.leftPuddle();
  P.wasPuddle = inPuddle;
  if (P.carry) spd *= 0.9;
  spd *= 1 - slow;
  if (P.dash) {
    const d = P.dash;
    if (has('Velas')) { const mm = INPUT.move(); if (Math.hypot(mm.x, mm.y) > 0.3) { const a = Math.atan2(d.dy, d.dx), b = Math.atan2(mm.y, mm.x); const na = a + clamp(angDiff(a, b), -10 * dt, 10 * dt); d.dx = Math.cos(na); d.dy = Math.sin(na); } }
    P.x += d.dx * d.spd * dt; P.y += d.dy * d.spd * dt; d.t += dt;
    for (const e of W.en) if (!e.dead && !d.passed.has(e) && Math.hypot(e.x - P.x, e.y - P.y) < e.r + P.r) { d.passed.add(e); MODS.onDashThrough(e, d); }
    // proyectiles cruzados
    for (const b of W.ebul) if (!b.dead && Math.hypot(b.x - P.x, b.y - P.y) < b.r + P.r + 0.2) MODS.onDashBullet(b, d);
    if (Math.random() < 0.9) W.parts.push({ x: P.x + rand(-0.15, 0.15), y: P.y + rand(-0.15, 0.15), vx: 0, vy: 0, t: 0, life: 0.35, col: '#7ff5e0', s: 0.12 });
    if (d.t >= d.dur) endDash();
    P.vx = d.dx * d.spd; P.vy = d.dy * d.spd;
  } else {
    let vx = m.x * spd, vy = m.y * spd;
    if (P.pushT > 0) { P.pushT -= dt; vx += P.pushX; vy += P.pushY; }
    if (W.wind && W.windT > 0 && !has('Contrapeso')) { const k = has('Pasos firmes') ? 0.5 : 1; vx += W.wind.x * k; vy += W.wind.y * k; }
    P.vx = lerp(P.vx, vx, Math.min(1, dt * 14)); P.vy = lerp(P.vy, vy, Math.min(1, dt * 14));
    P.x += P.vx * dt; P.y += P.vy * dt;
    const sp = Math.hypot(m.x, m.y);
    P.moving = sp > 0.15;
    if (P.moving) { P.walk += dt * spd * 2.2; if (!P.lock && !nearestEnemy(P.x, P.y, ST.range)) P.face = Math.atan2(m.y, m.x); MODS.walked(Math.hypot(P.vx, P.vy) * dt, m); P.still = 0; }
    else P.still += dt;
  }
  // colisiones
  P.x = clamp(P.x, P.r, ARENA_W - P.r); P.y = clamp(P.y, P.r, ARENA_H - P.r);
  for (const o of W.obs) { const dx = P.x - o.x, dy = P.y - o.y, d = Math.hypot(dx, dy), mn = o.r + P.r; if (d < mn && d > 0.001) { P.x = o.x + dx / d * mn; P.y = o.y + dy / d * mn; } }
  if (W.wall) { if (P.y < W.wall + P.r) P.y = W.wall + P.r; }
  // recoger
  for (let i = W.pick.length - 1; i >= 0; i--) { const k = W.pick[i]; k.t += dt; if (Math.hypot(k.x - P.x, k.y - P.y) < 0.9) { W.pick.splice(i, 1); if (k.fn) { k.fn(); SFX.play('pick'); } else if (k.k === 'heal') { healP(8); } else if (k.k === 'bubble') { P.bar = Math.min(P.barCap, P.bar + 6); SFX.play('bar'); } } else if (k.t > 14) W.pick.splice(i, 1); }
  // fijación
  if (P.lock) { if (P.lock.dead) { P.lock = null; P.lockT = 0; } else P.lockT += dt; }
  if (!P.dash) updPlayerFire(dt);
  updSecondary(dt);
}
function healP(n) {
  const before = P.hp; P.hp = Math.min(ST.maxHp, P.hp + n); const over = n - (P.hp - before);
  if (over > 0 && has('Casco doble')) P.bar = Math.min(P.barCap, P.bar + over);
  txt(P.x, P.y - 0.8, '+' + Math.round(n), '#7dff9a'); SFX.play('heal');
  MODS.onHeal();
}

// ---------- arma secundaria ----------
function updSecondary(dt) {
  if (!RUN.weapon || P.dash) return;
  P.secT += dt;
  const cd = { 'Gaviota': 1.5, 'Abanico': 3, 'Boyas mina': 4 }[RUN.weapon] * ST.secCd;
  if (P.secT < cd) return;
  if (RUN.weapon === 'Abanico' && !nearestEnemy(P.x, P.y, 5)) return;
  if (RUN.weapon === 'Gaviota' && !nearestEnemy(P.x, P.y, 14)) return;
  P.secT = 0; secFire(1);
}
function secFire(mul, free) {
  const m = mul * MODS.secMul();
  P.secN++;
  if (RUN.weapon === 'Gaviota') {
    let best = null; for (const e of W.en) if (targetable(e) && dist(e, P) < 14 && (!best || e.hp > best.hp)) best = e;
    if (best) { const dx = P.x + Math.cos(W.t * 2) * 1.1, dy = P.y - 0.9 + Math.sin(W.t * 2) * 0.4; const s = fireHarpoon(best, { x: dx, y: dy, dmg: 1.6 * ST.P * m, kind: 'sec', col: '#ffffff', home: best, spd: 16, life: 2 }); s.sec = true; }
  } else if (RUN.weapon === 'Abanico') {
    const t = nearestEnemy(P.x, P.y, 5.5); const a0 = t ? Math.atan2(t.y - P.y, t.x - P.x) : P.face;
    for (let i = 0; i < 5; i++) { const s = fireHarpoon(null, { a: a0 + (i - 2) * 0.16, dmg: 0.7 * ST.P * m, kind: 'sec', col: '#ffcf5a', spd: 20, life: 5.2 / 20, size: 0.7 }); s.sec = true; }
    SFX.play('shot'); W.fx.push({ k: 'muzzle', x: P.x + Math.cos(a0) * 0.6, y: P.y + Math.sin(a0) * 0.6, a: a0, t: 0, life: 0.12, big: true });
  } else if (RUN.weapon === 'Boyas mina') {
    const maxM = has('Montaje en serie') ? 5 : 3;
    if (W.mines.length >= maxM) W.mines.shift();
    W.mines.push({ x: P.x, y: P.y, t: 0, dmg: 4 * ST.P * m, arm: 0.6 });
  }
  MODS.onSecondary(m);
}
function updMines(dt) {
  for (let i = W.mines.length - 1; i >= 0; i--) {
    const mi = W.mines[i]; mi.t += dt; if (mi.t < mi.arm) continue;
    if (W.en.some(e => targetable(e) && Math.hypot(e.x - mi.x, e.y - mi.y) < e.r + 0.8)) {
      W.mines.splice(i, 1); explode(mi.x, mi.y, 2.5, mi.dmg, 'sec', '#ffcf5a');
    }
  }
}
function explode(x, y, r, dmg, kind, col) {
  for (const e of W.en) if (!e.dead && e.st !== 'under' && Math.hypot(e.x - x, e.y - y) < r + e.r) dealDmg(e, dmg, { kind: kind || 'aoe', fx: x, fy: y });
  W.fx.push({ k: 'boom', x, y, r, t: 0, life: 0.45, col: col || '#ffcf5a' }); burst(x, y, col || '#ffcf5a', 18, 7, 0.5, 0.1); SFX.play('boom'); shake(0.12);
}

// ---------- enemigos ----------
function updEnemies(dt) {
  const slowAll = W.paraT > 0;
  for (let i = W.en.length - 1; i >= 0; i--) {
    const e = W.en[i];
    if (e.dead) { W.en.splice(i, 1); if (P.lock === e) P.lock = null; continue; }
    e.age += dt; e.flash = Math.max(0, e.flash - dt); e.reveal = Math.max(0, e.reveal - dt); if (e.hidden && e.reveal <= 0 && (e.x - P.x) ** 2 + (e.y - P.y) ** 2 < 3.2) e.reveal = 0.5; e.ccd = Math.max(0, e.ccd - dt); e.hitT = Math.max(0, e.hitT - dt); e.noHeal = Math.max(0, e.noHeal - dt);
    if (e.weakT > 0) e.weakT -= dt; if (e.mark > 0) e.mark -= dt; if (e.vuln > 0) e.vuln -= dt;
    if (e.enter > 0) { e.enter -= dt; e.x = lerp(e.x, clamp(e.x, 0.8, ARENA_W - 0.8), dt * 5); e.y = lerp(e.y, clamp(e.y, 0.8, ARENA_H - 0.8), dt * 5); continue; }
    if (e.burn > 0) { e.burn -= dt; e.burnTick = (e.burnTick || 0) + dt; if (e.burnTick >= 1) { e.burnTick = 0; dealDmg(e, 0.7 * ST.P, { kind: 'dot' }); if (e.dead) continue; } }
    if (e.part || e.isBoss) { if (e.isBoss) updBoss(e, dt); else if (e.upd) e.upd(e, dt); continue; }
    if (e.stun > 0 || slowAll) { e.stun -= dt; continue; }
    let spd = e.spd * (e.slowT > 0 ? 1 - e.slowV : 1) * (e.hasted > 0 ? 2 : 1); if (e.slowT > 0) e.slowT -= dt; if (e.hasted > 0) e.hasted -= dt;
    const dx = P.x - e.x, dy = P.y - e.y, d = Math.hypot(dx, dy) || 0.01, aP = Math.atan2(dy, dx);
    let mx = 0, my = 0; // dirección de movimiento deseada
    e.stT -= dt;
    switch (e.type) {
      case 'arrastrado': case 'fantasma': case 'medusa': case 'hinchado': mx = dx / d; my = dy / d; e.face = aP; break;
      case 'corredor':
        if (e.st === 'move') { mx = dx / d; my = dy / d; e.face = aP; if (d < 7 && e.stT <= 0) { e.st = 'aim'; e.stT = 0.8; e.aimA = aP; SFX.play('whistle'); } }
        else if (e.st === 'aim') { if (e.stT > 0.3) e.aimA = Math.atan2(P.y - e.y, P.x - e.x); e.face = e.aimA; if (e.stT <= 0) { e.st = 'charge'; e.stT = 5 / 12; e.hitThis = false; } }
        else if (e.st === 'charge') { e.x += Math.cos(e.aimA) * 12 * dt; e.y += Math.sin(e.aimA) * 12 * dt; if (e.stT <= 0) { e.st = 'rest'; e.stT = 1; } }
        else if (e.st === 'rest') { if (e.stT <= 0) { e.st = 'move'; e.stT = rand(1, 2); } }
        break;
      case 'pua': case 'vigia': {
        const pref = e.type === 'pua' ? 6.5 : 10;
        if (e.st === 'move') {
          mx = (d > pref ? 1 : d < pref - 2 ? -1 : 0) * dx / d + (-dy / d) * 0.4 * Math.sin(e.age * 0.7 + e.bob); my = (d > pref ? 1 : d < pref - 2 ? -1 : 0) * dy / d + (dx / d) * 0.4 * Math.sin(e.age * 0.7 + e.bob); e.face = aP;
          if (e.stT <= 0 && d < pref + 5 && !losBlocked(e.x, e.y, P.x, P.y)) { e.st = 'aim'; e.stT = e.type === 'pua' ? 1 : 2.7; e.aimA = aP; }
        } else if (e.st === 'aim') {
          const lockT = e.type === 'vigia' ? 0.7 : 0.25;
          if (e.stT > lockT) e.aimA = Math.atan2(P.y - e.y, P.x - e.x); e.face = e.aimA;
          if (e.stT <= 0) {
            e.st = 'move'; e.stT = e.type === 'pua' ? 2 + rand(0, 0.5) : 4;
            if (e.blind > 0) { e.blind = 0; } else {
              const sp = e.type === 'pua' ? 8 : 26; W.ebul.push({ x: e.x + Math.cos(e.aimA) * e.r, y: e.y + Math.sin(e.aimA) * e.r, vx: Math.cos(e.aimA) * sp, vy: Math.sin(e.aimA) * sp, r: e.type === 'pua' ? 0.17 : 0.14, dmg: e.dmg, life: 4, src: e.type, col: e.d.col, from: e, long: e.type === 'vigia' });
              SFX.play('ebul');
            }
          }
        }
        break;
      }
      case 'blindado': { const ta = aP; e.face += clamp(angDiff(e.face, ta), -1.0 * dt, 1.0 * dt); mx = Math.cos(e.face); my = Math.sin(e.face); break; }
      case 'nodriza': {
        const pref = 5; mx = (d > pref ? 1 : -0.6) * dx / d; my = (d > pref ? 1 : -0.6) * dy / d; e.face = aP;
        if (e.stT <= 0) {
          e.stT = 3; let best = null; for (const o of W.en) if (o !== e && !o.dead && !o.isBoss && !o.part && o.hp < o.maxHp && o.noHeal <= 0 && Math.hypot(o.x - e.x, o.y - e.y) < 6 && (!best || o.hp / o.maxHp < best.hp / best.maxHp)) best = o;
          if (best) { best.hp = Math.min(best.maxHp, best.hp + best.maxHp * 0.12); W.fx.push({ k: 'beam', x: e.x, y: e.y, x2: best.x, y2: best.y, t: 0, life: 0.4, col: '#f08fb4' }); e.pulses = (e.pulses || 0) + 1; }
        }
        break;
      }
      case 'topo':
        if (e.st === 'under') { mx = dx / d; my = dy / d; spd = 2.6; if (e.stT <= 0) { e.st = 'rise'; e.stT = 1.2; } }
        else if (e.st === 'rise') { if (e.stT <= 0) { e.st = 'up'; e.stT = 2.6; if (Math.hypot(P.x - e.x, P.y - e.y) < 1.3) hurtP(e.dmg, 'topo', e); burst(e.x, e.y, '#b98a5e', 12, 4, 0.5); SFX.play('slam'); } }
        else if (e.st === 'up') { e.face = aP; mx = dx / d * 0.3; my = dy / d * 0.3; if (e.stT <= 0) { e.st = 'under'; e.stT = 3; burst(e.x, e.y, '#b98a5e', 8, 3, 0.4); } }
        break;
      case 'remolcador':
        if (e.st === 'move') { const pref = 7.5; mx = (d > pref ? 1 : -0.5) * dx / d; my = (d > pref ? 1 : -0.5) * dy / d; e.face = aP; if (e.stT <= 0 && d < 9.5) { e.st = 'aim'; e.stT = 1.4; e.aimA = aP; } }
        else if (e.st === 'aim') { if (e.stT > 0.35) e.aimA = Math.atan2(P.y - e.y, P.x - e.x); e.face = e.aimA; if (e.stT <= 0) { e.st = 'move'; e.stT = 3.5; W.ebul.push({ x: e.x, y: e.y, vx: Math.cos(e.aimA) * 16, vy: Math.sin(e.aimA) * 16, r: 0.2, dmg: e.dmg, life: 0.65, src: 'remolcador', col: '#a0b8ff', hook: e, from: e }); SFX.play('whistle'); } }
        break;
      case 'lapa':
        if (e.host && !e.host.dead) { e.x = e.host.x + Math.cos(e.age * 2) * e.host.r * 0.8; e.y = e.host.y + Math.sin(e.age * 2) * e.host.r * 0.8; continue; }
        else {
          e.host = null; let best = null, bd = 9; for (const o of W.en) if (o !== e && !o.dead && o.type !== 'lapa' && !o.part && !o.isBoss && (o.lapas || 0) < 3) { const dd = Math.hypot(o.x - e.x, o.y - e.y); if (dd < bd) { bd = dd; best = o; } }
          if (best) { const ddx = best.x - e.x, ddy = best.y - e.y, dl = Math.hypot(ddx, ddy); mx = ddx / dl; my = ddy / dl; if (dl < best.r + 0.3) { e.host = best; best.lapas = (best.lapas || 0) + 1; best.temp += 6 * W.sc.hp; } }
          else { mx = dx / d; my = dy / d; }
          e.face = Math.atan2(my, mx);
        }
        break;
      case 'mazo':
        if (e.mazoStun > 0) { e.mazoStun -= dt; break; }
        if (e.st === 'move') { mx = dx / d; my = dy / d; e.face = aP; if (d < 2.6 && e.stT <= 0) { e.st = 'wind'; e.stT = 1.6; e.slamX = e.x + dx / d * 1.2; e.slamY = e.y + dy / d * 1.2; W.haz.push({ k: 'circle', x: e.slamX, y: e.slamY, r: 2.5, tele: 1.6, t: 0, dmg: e.dmg, src: 'mazo', owner: e, hitE: false, col: '#ff7a4a', onFire: h => { if (!h.hitP) { e.mazoStun = 2; txt(e.x, e.y - 1, '¡FALLO!', '#ffcf5a'); } } }); } }
        else if (e.st === 'wind') { if (e.stT <= 0) { e.st = 'move'; e.stT = 1.5; } }
        break;
      case 'saltador':
        if (e.st === 'move') { mx = dx / d; my = dy / d; e.face = aP; if (e.stT <= 0 && d < 9) { e.st = 'aim'; e.stT = 1.6; e.jx = P.x; e.jy = P.y; e.jh = { k: 'circle', x: P.x, y: P.y, r: 1.5, tele: 1.6 + 0.45, t: 0, dmg: e.dmg, src: 'saltador', follow: 1.0, col: '#5fd68a', owner: e }; W.haz.push(e.jh); } }
        else if (e.st === 'aim') { if (e.stT <= 0) { e.st = 'air'; e.stT = 0.45; e.jsx = e.x; e.jsy = e.y; } }
        else if (e.st === 'air') { const k = 1 - e.stT / 0.45; e.x = lerp(e.jsx, e.jh.x, k); e.y = lerp(e.jsy, e.jh.y, k); if (e.stT <= 0) { e.st = 'move'; e.stT = 3; MODS.onLand(e); if (W.r.rc.k === 'landtrail' && W.trails.some(t => segDist(e.x, e.y, t.ax, t.ay, t.bx, t.by) < t.w)) W.retoCount++; } }
        break;
      case 'reflector':
        mx = dx / d * 0.7; my = dy / d * 0.7; e.face += clamp(angDiff(e.face, aP), -1.6 * dt, 1.6 * dt);
        if (e.stT <= 0) { if (e.st === 'shield') { e.st = 'open'; e.stT = 3; } else { e.st = 'shield'; e.stT = 2; } }
        break;
    }
    // separación
    for (const o of W.en) { if (o === e || o.dead || o.part || o.type === 'lapa' && o.host) continue; const ox = e.x - o.x, oy = e.y - o.y, od = Math.hypot(ox, oy), mn = e.r + o.r; if (od < mn && od > 0.001) { const push = (mn - od) * 0.5; e.x += ox / od * push; e.y += oy / od * push; } }
    if (e.st !== 'under' && e.st !== 'air') for (const o of W.obs) { const ox = e.x - o.x, oy = e.y - o.y, od = Math.hypot(ox, oy), mn = o.r + e.r; if (od < mn && od > 0.001) { e.x = o.x + ox / od * mn; e.y = o.y + oy / od * mn; mx += -oy / od * 0.6; my += ox / od * 0.6; } }
    if (W.wind && W.windT > 0) { e.x += W.wind.x * 0.6 * dt; e.y += W.wind.y * 0.6 * dt; }
    if (e.pullT > 0) { e.pullT -= dt; e.x += (e.pullX - e.x) * dt * 2.5; e.y += (e.pullY - e.y) * dt * 2.5; }
    if (e.kb) { e.x += e.kb.x * dt * 6; e.y += e.kb.y * dt * 6; e.kb.t -= dt; if (e.kb.t <= 0) e.kb = null; }
    const ml = Math.hypot(mx, my); if (ml > 0.01) { e.vx = mx / ml * spd; e.vy = my / ml * spd; } else { e.vx *= 0.8; e.vy *= 0.8; }
    if (e.st !== 'charge') { e.x += e.vx * dt; e.y += e.vy * dt; }
    e.x = clamp(e.x, e.r, ARENA_W - e.r); e.y = clamp(e.y, e.r + (W.wall || 0), ARENA_H - e.r);
    // contacto
    if (e.st !== 'under' && e.st !== 'air' && e.st !== 'rise' && e.ccd <= 0 && Math.hypot(P.x - e.x, P.y - e.y) < e.r + P.r) {
      e.ccd = 1; let dmg = e.dmg; if (e.type === 'corredor' && e.st !== 'charge') dmg *= 0.5; hurtP(dmg * (has('Contrapeso') ? 0.88 : 1), e.type, e);
      if (e.type === 'corredor' && e.st === 'charge') { e.st = 'rest'; e.stT = 1; }
    }
  }
}

// ---------- proyectiles enemigos ----------
function updEBul(dt) {
  for (let i = W.ebul.length - 1; i >= 0; i--) {
    const b = W.ebul[i];
    if (b.dead) { W.ebul.splice(i, 1); continue; }
    if (b.ret && b.t0 === undefined) b.t0 = 0;
    if (b.ret) { b.t0 += dt; if (b.t0 > b.ret && !b.back) { b.back = true; b.vx *= -1; b.vy *= -1; } }
    b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt;
    let rm = b.life <= 0 || b.x < -1 || b.y < -1 || b.x > ARENA_W + 1 || b.y > ARENA_H + 1;
    if (!rm && !b.noObs) for (const o of W.obs) if (Math.hypot(b.x - o.x, b.y - o.y) < o.r + b.r * 0.5) { rm = true; burst(b.x, b.y, b.col, 4, 3, 0.25); if (b.from && b.from.type === 'pua') { b.from.stT = Math.max(b.from.stT, 3); } break; }
    if (!rm && Math.hypot(b.x - P.x, b.y - P.y) < b.r + P.r * 0.8) {
      if (P.dash || P.inv > 0) { if (P.dash && !P.dash.dodged) { P.dash.dodged = true; MODS.onDodge(); } }
      else if (MODS.bulletBlock(b)) { rm = true; }
      else {
        hurtP(b.dmg, b.src, b.from); rm = !b.pierceP;
        if (b.hook && !b.hook.dead && P.imm > 0.5) { const h = b.hook; const a = Math.atan2(h.y - P.y, h.x - P.x); if (!MODS.onPull(h)) { P.pushT = 0.3; P.pushX = Math.cos(a) * 10; P.pushY = Math.sin(a) * 10; } }
      }
    }
    if (rm) W.ebul.splice(i, 1);
  }
}

// ---------- peligros (avisos + daño) ----------
function updHaz(dt) {
  for (let i = W.haz.length - 1; i >= 0; i--) {
    const h = W.haz[i]; h.t += dt;
    if (h.follow !== undefined && h.t < h.tele - h.follow) { h.x = lerp(h.x, P.x, Math.min(1, dt * 4)); h.y = lerp(h.y, P.y, Math.min(1, dt * 4)); }
    if (h.t < h.tele) { if (h.owner && h.owner.dead && h.k !== 'circle') { W.haz.splice(i, 1); } continue; }
    const at = h.t - h.tele;
    let done = false;
    switch (h.k) {
      case 'circle':
        if (!h.fired) {
          h.fired = true; const inside = Math.hypot(P.x - h.x, P.y - h.y) < h.r + P.r * 0.3;
          if (inside && !hazSafe(h)) { hurtP(h.dmg, h.src, h); h.hitP = true; } else if (inside) h.hitP = true;
          if (h.hitE) for (const e of W.en) if (!e.dead && !e.isBoss && !e.part && Math.hypot(e.x - h.x, e.y - h.y) < h.r + e.r) dealDmg(e, h.boom ? 2.5 * ST.P : h.dmg * 2, { kind: 'boom', fx: h.x, fy: h.y });
          if (h.hitPart) for (const e of W.en) if (e.part && !e.dead && Math.hypot(e.x - h.x, e.y - h.y) < h.r + e.r) dealDmg(e, h.hitPart, { kind: 'aoe' });
          W.fx.push({ k: 'boom', x: h.x, y: h.y, r: h.r, t: 0, life: 0.4, col: h.col || '#ff7a4a' }); burst(h.x, h.y, h.col || '#ff7a4a', 12, 6, 0.45); SFX.play(h.boom ? 'boom' : 'slam'); shake(h.boom ? 0.14 : 0.1);
          if (h.onFire) h.onFire(h);
        }
        done = at > 0.05; break;
      case 'cone':
        if (!h.fired) {
          h.fired = true; const d = Math.hypot(P.x - h.x, P.y - h.y), a = Math.atan2(P.y - h.y, P.x - h.x);
          if (d < h.range + P.r && Math.abs(angDiff(h.a, a)) < h.spread / 2) { hurtP(h.dmg, h.src, h); h.hitP = true; }
          W.fx.push({ k: 'conefx', x: h.x, y: h.y, a: h.a, spread: h.spread, range: h.range, t: 0, life: 0.35, col: h.col || '#ff7a4a' }); SFX.play('slam'); shake(0.14);
          if (h.onFire) h.onFire(h);
        }
        done = at > 0.05; break;
      case 'band': {
        if (h.move) h.move(h, dt);
        const d = segDist(P.x, P.y, h.ax, h.ay, h.bx, h.by);
        if (!h.fired) { h.fired = true; if (h.onFire) h.onFire(h); if (h.snd !== false) SFX.play(h.snd || 'slam'); }
        if (d < h.w / 2 + P.r * 0.5 && !hazSafe(h)) {
          if (h.slow) { P.slowT = 0.3; P.slowV = Math.max(P.slowV, h.slow); }
          h.tick = (h.tick || 0) - dt; if (h.dmg && h.tick <= 0) { h.tick = h.rate || 0.6; if (!h.once || !h.hitP) { hurtP(h.dmg, h.src, h); h.hitP = true; } }
        }
        if (h.hitE) for (const e of W.en) if (!e.dead && !e.isBoss && !e.part && segDist(e.x, e.y, h.ax, h.ay, h.bx, h.by) < h.w / 2 + e.r) { if (!h.eh) h.eh = new Set(); if (!h.eh.has(e)) { h.eh.add(e); dealDmg(e, h.dmg * 3, { kind: 'boom' }); } }
        if (h.hitPart) for (const e of W.en) if (e.part && !e.dead && segDist(e.x, e.y, h.ax, h.ay, h.bx, h.by) < h.w / 2 + e.r) { if (!h.ph) h.ph = new Set(); if (!h.ph.has(e)) { h.ph.add(e); dealDmg(e, h.hitPart, { kind: 'aoe' }); } }
        done = at > (h.act || 0.25); break;
      }
      case 'ring': {
        const r = (h.r0 || 0) + h.spd * at; h.r = r;
        if (!h.hitP) {
          const d = Math.hypot(P.x - h.x, P.y - h.y);
          if (Math.abs(d - r) < h.band / 2 + P.r * 0.4) {
            const a = Math.atan2(P.y - h.y, P.x - h.x);
            const inGap = h.gaps && h.gaps.some(g => Math.abs(angDiff(g, a)) < h.gapW / 2);
            if (!inGap && !losBlocked(h.x, h.y, P.x, P.y) && !hazSafe(h)) { hurtP(h.dmg, h.src, h); h.hitP = true; }
          }
        }
        done = h.spd > 0 ? r > h.maxR : r < 0.3; break;
      }
      case 'beam': {
        const a = h.a + (h.rot || 0) * at; h.cur = a;
        let len = h.len; const ex = h.x + Math.cos(a) * len, ey = h.y + Math.sin(a) * len;
        // sombra de columnas
        const d = segDist(P.x, P.y, h.x, h.y, ex, ey);
        if (d < h.w / 2 + P.r * 0.5 && !losBlocked(h.x, h.y, P.x, P.y) && !hazSafe(h)) { h.tick = (h.tick || 0) - dt; if (h.tick <= 0) { h.tick = 0.7; hurtP(h.dmg, h.src, h); } }
        if (h.hitPart) for (const e of W.en) if (e.part && !e.dead && segDist(e.x, e.y, h.x, h.y, ex, ey) < h.w / 2 + e.r) { e.beamT = (e.beamT || 0) + dt; }
        done = at > h.act; break;
      }
      case 'zone': {
        if (h.dps && Math.hypot(P.x - h.x, P.y - h.y) < h.r && !hazSafe(h)) { h.tick = (h.tick || 0) - dt; if (h.tick <= 0) { h.tick = 0.6; hurtP(h.dps, h.src, h); } }
        if (h.edps) for (const e of W.en) if (!e.dead && Math.hypot(e.x - h.x, e.y - h.y) < h.r + e.r) { e.zt = (e.zt || 0) + dt; if (e.zt > 1) { e.zt = 0; dealDmg(e, h.edps, { kind: 'dot' }); } }
        if (h.eslow) for (const e of W.en) if (!e.dead && Math.hypot(e.x - h.x, e.y - h.y) < h.r + e.r) { e.slowT = 0.3; e.slowV = Math.max(e.slowV || 0, h.eslow); }
        if (h.move) h.move(h, dt);
        done = at > h.act; break;
      }
      case 'tornado': {
        h.x += h.vx * dt; h.y += h.vy * dt; if (h.x < 1 || h.x > ARENA_W - 1) h.vx *= -1; if (h.y < 1 || h.y > ARENA_H - 1) h.vy *= -1;
        const d = Math.hypot(P.x - h.x, P.y - h.y); if (d < h.r + P.r) { h.tick = (h.tick || 0) - dt; if (h.tick <= 0) { h.tick = 0.8; hurtP(h.dmg, h.src, h); if (!has('Contrapeso')) { P.pushT = 0.25; const a = Math.atan2(P.y - h.y, P.x - h.x); P.pushX = Math.cos(a) * 8; P.pushY = Math.sin(a) * 8; } } }
        done = at > h.act; break;
      }
    }
    if (done) { if (h.onEnd) h.onEnd(h); W.haz.splice(i, 1); }
  }
}
function hazSafe(h) { return MODS.hazSafe(h); }

// peligros del escenario (por barrio)
function updStageHaz(dt) {
  const r = W.r; if (r.boss) return;
  const on = r.type === 'RESISTENCIA' || r.b >= 2;
  if (!on) return;
  W.hazT -= dt; if (W.darkT > 0) W.darkT -= dt; if (W.windT > 0) W.windT -= dt;
  if (W.hazT > 0) return;
  W.hazT = r.type === 'RESISTENCIA' ? rand(4, 6) : rand(8, 11);
  const kind = BARRIOS[r.b].haz, dmg = 14 * W.sc.dmg * 0.8;
  if (kind === 'circles') { const n = 2 + Math.floor(r.b / 3); for (let i = 0; i < n; i++) { const x = i === 0 ? P.x : rand(2, ARENA_W - 2), y = i === 0 ? P.y : rand(2, ARENA_H - 2); W.haz.push({ k: 'circle', x, y, r: 1.4, tele: 1.3, t: 0, dmg, hitE: true, src: 'stage', stage: true, col: BARRIOS[r.b].acc }); } }
  else if (kind === 'lanes') { const vert = Math.random() < 0.5; const p = vert ? clamp(P.x + rand(-2, 2), 1, ARENA_W - 1) : clamp(P.y + rand(-2, 2), 1, ARENA_H - 1); W.haz.push(vert ? { k: 'band', ax: p, ay: 0, bx: p, by: ARENA_H, w: 2, tele: 1.5, t: 0, act: 0.3, dmg, once: true, hitE: true, src: 'stage', stage: true, col: BARRIOS[r.b].acc } : { k: 'band', ax: 0, ay: p, bx: ARENA_W, by: p, w: 2, tele: 1.5, t: 0, act: 0.3, dmg, once: true, hitE: true, src: 'stage', stage: true, col: BARRIOS[r.b].acc }); }
  else if (kind === 'trains') { const y = clamp(P.y + rand(-1.5, 1.5), 1.5, ARENA_H - 1.5); const dir = Math.random() < 0.5 ? 1 : -1; W.haz.push({ k: 'band', ax: 0, ay: y, bx: ARENA_W, by: y, w: 2.2, tele: 2, t: 0, act: 0.8, dmg: dmg * 1.3, once: true, hitE: true, src: 'stage', stage: true, train: dir, col: '#ffb347' }); }
  else if (kind === 'dark') { W.darkT = 4.5; W.fx.push({ k: 'msg', s: 'APAGÓN', t: 0, life: 1.5 }); }
  else if (kind === 'wind') { const a = rand(6.28); W.wind = { x: Math.cos(a) * 2.6, y: Math.sin(a) * 2.6 }; W.windT = 3; W.fx.push({ k: 'msg', s: 'RACHA DE VIENTO', t: 0, life: 1.5 }); }
}

// ---------- objetivos ----------
function setupObjective(r) {
  const [k, n, a, b] = r.obj; const o = { k, n, prog: 0, done: false, items: [], label: a || '', t: 0, dur: r.dur };
  const C = { x: ARENA_W / 2, y: ARENA_H / 2 };
  // los objetivos se van desbloqueando a lo largo de la ronda para que haya pelea antes
  o.unlock = (i, m) => Math.max(0, r.dur * 0.55 * (i + 1) / Math.max(1, m) - 2);
  if (k === 'carry') { o.post = { x: C.x, y: r.n === 17 ? ARENA_H - 2.5 : C.y }; o.label = a; o.item = null; o.next = o.unlock(0, n); }
  else if (k === 'zone') { o.need = n; o.moving = !!a; o.z = { x: C.x + 6, y: C.y, r: 2.2 }; if (o.moving) { o.z.x = 4; o.z.y = 4; } }
  else if (k === 'stations') { o.need = n; o.hold = a || 3; o.label = b || 'puesto'; const pts = []; for (let i = 0; i < n; i++) { const ang = i / n * 6.283 + 0.5; pts.push({ x: C.x + Math.cos(ang) * 10, y: C.y + Math.sin(ang) * 5.5, p: 0, on: false, at: o.unlock(i, n) * (n === 1 ? 1 : 0.8) }); } o.items = pts; }
  else if (k === 'sequence') { o.len = n; o.reps = a || 1; o.rep = 0; newSequence(o); o.wait = Math.min(12, r.dur * 0.2); }
  else if (k === 'collect') { o.need = n; o.ret = !!b; o.label = a; for (let i = 0; i < n; i++) o.items.push({ x: rand(2.5, ARENA_W - 2.5), y: rand(2.5, ARENA_H - 2.5), got: false, at: r.dur * 0.5 * i / n }); }
  else if (k === 'escort') { o.label = n; o.path = [{ x: 2.5, y: ARENA_H - 3 }, { x: ARENA_W * 0.35, y: ARENA_H * 0.35 }, { x: ARENA_W * 0.65, y: ARENA_H * 0.7 }, { x: ARENA_W - 2.5, y: 3 }]; o.seg = 0; o.pos = { x: o.path[0].x, y: o.path[0].y }; o.prog = 0; o.total = 0; for (let i = 1; i < o.path.length; i++) o.total += Math.hypot(o.path[i].x - o.path[i - 1].x, o.path[i].y - o.path[i - 1].y); }
  W.obj = o;
  // nada de obstáculos encima de los objetivos
  const pts = [];
  if (o.post) pts.push(o.post);
  if (k === 'stations' || k === 'collect') pts.push(...o.items);
  if (k === 'sequence') pts.push(...o.tiles);
  if (k === 'zone') pts.push(o.z);
  if (k === 'collect' && o.ret) pts.push({ x: C.x, y: C.y });
  W.obs = W.obs.filter(ob => !pts.some(p => Math.hypot(ob.x - p.x, ob.y - p.y) < ob.r + 2.4) && !(k === 'escort' && o.path.some((p, i) => i > 0 && segDist(ob.x, ob.y, o.path[i - 1].x, o.path[i - 1].y, p.x, p.y) < ob.r + 1.8)) && !(k === 'zone' && o.moving));
}
function spawnCarry(o) { let x, y, k = 0; do { x = rand(2.5, ARENA_W - 2.5); y = rand(2.5, ARENA_H - 2.5); k++; } while ((Math.hypot(x - o.post.x, y - o.post.y) < 7 || W.obs.some(ob => Math.hypot(ob.x - x, ob.y - y) < ob.r + 1.2)) && k < 60); o.item = { x, y }; }
function newSequence(o) { o.tiles = []; const cols = 3, rows = 2; for (let i = 0; i < 6; i++) o.tiles.push({ x: ARENA_W / 2 + ((i % cols) - 1) * 4.2, y: ARENA_H / 2 + (Math.floor(i / cols) - 0.5) * 4.2, lit: 0 }); o.seq = shuffle([0, 1, 2, 3, 4, 5]).slice(0, o.len); o.step = 0; o.show = 2.5; }
function objPulse(x, y) { W.paraT = 2; W.fx.push({ k: 'boom', x, y, r: 6, t: 0, life: 0.6, col: '#5ef0d0' }); SFX.play('obj'); for (const e of W.en) if (!e.isBoss && !e.part) e.stun = Math.max(e.stun, 2); }
function updObjective(dt) {
  const o = W.obj; if (!o || o.done) return; o.t += dt;
  if (W.paraT > 0) W.paraT -= dt;
  const near = (p, r) => Math.hypot(P.x - p.x, P.y - p.y) < r;
  if (o.k === 'carry') {
    if (!P.carry && !o.item && o.prog < o.n && o.t >= o.next) { spawnCarry(o); W.fx.push({ k: 'msg', s: '¡' + cap(o.label) + ' a la vista!', t: 0, life: 1.6 }); W.fx.push({ k: 'boom', x: o.item.x, y: o.item.y, r: 2.5, t: 0, life: 0.6, col: '#ffcf5a' }); SFX.play('ring'); }
    if (!P.carry && o.item && near(o.item, 0.9)) { P.carry = o.item; o.item = null; SFX.play('pick'); }
    if (P.carry && near(o.post, 1.5)) { P.carry = null; o.prog++; objPulse(o.post.x, o.post.y); if (o.prog >= o.n) complete(); else o.next = Math.max(o.t + 2, o.unlock(o.prog, o.n)); }
  } else if (o.k === 'zone') {
    if (o.moving) { o.ang = (o.ang || 0) + dt * 0.18; o.z.x = ARENA_W / 2 + Math.cos(o.ang) * (ARENA_W / 2 - 4); o.z.y = ARENA_H / 2 + Math.sin(o.ang) * (ARENA_H / 2 - 3.5); }
    o.inside = near(o.z, o.z.r); if (o.inside) { o.prog += dt; if (Math.floor(o.prog / (o.need / 3)) > Math.floor((o.prog - dt) / (o.need / 3))) objPulse(o.z.x, o.z.y); }
    if (o.prog >= o.need) complete();
  } else if (o.k === 'stations') {
    let on = 0; for (const s of o.items) { if (s.on) { on++; continue; } if (o.t < s.at) continue; if (!s.open) { s.open = true; W.fx.push({ k: 'boom', x: s.x, y: s.y, r: 2.5, t: 0, life: 0.6, col: '#ffcf5a' }); SFX.play('ring'); } if (near(s, 1.6)) { s.p += dt; if (s.p >= o.hold) { s.on = true; SFX.play('obj'); burst(s.x, s.y, '#5ef0d0', 16, 5, 0.6); } } else s.p = Math.max(0, s.p - dt * 0.35); }
    o.prog = on; if (on >= o.need) complete();
  } else if (o.k === 'sequence') {
    if (o.wait > 0) { o.wait -= dt; if (o.wait <= 0) { SFX.play('ring'); W.fx.push({ k: 'msg', s: '¡Memoriza la secuencia!', t: 0, life: 1.6 }); } return; }
    if (o.show > 0) { o.show -= dt; return; }
    for (let i = 0; i < o.tiles.length; i++) { const tl = o.tiles[i]; tl.lit = Math.max(0, tl.lit - dt); if (near(tl, 1.3)) tl.inT = (tl.inT || 0) + dt; else tl.inT = 0; const correct = i === o.seq[o.step]; if (near(tl, 1.3) && !tl.in && (correct || tl.inT > 0.45)) { tl.in = true; if (correct) { tl.lit = 1; o.step++; SFX.play('tap'); if (o.step >= o.seq.length) { o.rep++; objPulse(tl.x, tl.y); if (o.rep >= o.reps) complete(); else newSequence(o); } } else if (!o.seq.slice(0, o.step).includes(i)) { o.step = 0; o.show = 2; o.err = (o.err || 0) + 1; SFX.play('nope'); W.fx.push({ k: 'boom', x: tl.x, y: tl.y, r: 1.5, t: 0, life: 0.4, col: '#ff6b6b' }); } } else if (!near(tl, 1.4)) tl.in = false; }
    o.prog = o.rep;
  } else if (o.k === 'collect') {
    let got = 0; for (const it of o.items) { if (!it.got && o.t >= it.at && near(it, 0.9)) { it.got = true; SFX.play('pick'); burst(it.x, it.y, '#ffcf5a', 10, 4, 0.5); } if (it.got) got++; }
    o.prog = got; if (got >= o.need) { if (o.ret) { o.retC = { x: ARENA_W / 2, y: ARENA_H / 2 }; if (near(o.retC, 1.6)) complete(); } else complete(); }
  } else if (o.k === 'escort') {
    const blocked = W.en.some(e => !e.dead && targetable(e) && Math.hypot(e.x - o.pos.x, e.y - o.pos.y) < 1.6);
    o.blocked = blocked; o.near = near(o.pos, 4.5);
    if (o.near && !blocked) {
      let mv = 1.25 * dt; while (mv > 0 && o.seg < o.path.length - 1) { const a = o.pos, b = o.path[o.seg + 1]; const d = Math.hypot(b.x - a.x, b.y - a.y); if (d <= mv) { o.pos = { x: b.x, y: b.y }; o.seg++; mv -= d; } else { o.pos = { x: a.x + (b.x - a.x) / d * mv, y: a.y + (b.y - a.y) / d * mv }; mv = 0; } o.prog += 1.25 * dt; }
    }
    if (o.seg >= o.path.length - 1) complete();
  }
  function complete() { o.done = true; SFX.play('win'); W.fx.push({ k: 'msg', s: '¡OBJETIVO CUMPLIDO!', t: 0, life: 2 }); }
}

// ---------- flujo de ronda ----------
function updRound(dt) {
  const r = W.r;
  if (W.banner) { W.banner.t += dt; if (W.banner.t > 3.2) W.banner = null; }
  if (W.done) { W.doneT += dt; if (W.doneT > 1.6 && STATE === 'play') finishRound(); return; }
  W.t += dt;
  // oleadas por tiempo
  if (!r.boss) {
    while (W.waveI < r.waves.length) {
      const wv = r.waves[W.waveI];
      const alive = W.en.some(e => !e.dead && !e.part) || W.spawnQ.length;
      if (W.t >= wv.t || (r.type === 'LIMPIEZA' && !alive && W.waveI > 0 && W.t > 2)) {
        if (W.t < wv.t) W.waveOff = (W.waveOff || 0) + (wv.t - W.t);
        queueWave(wv.who); W.waveI++; if (W.waveI > 1) W.fx.push({ k: 'msg', s: 'OLEADA ' + W.waveI + ' / ' + r.waves.length, t: 0, life: 1.4 });
      } else break;
    }
  }
  const alive = W.en.filter(e => !e.dead && !e.part && !e.isBoss).length + W.spawnQ.length;
  if (r.type === 'LIMPIEZA') { if (W.waveI >= r.waves.length && alive === 0) endRound(); }
  else if (r.type === 'RESISTENCIA') {
    if (W.t >= r.dur) endRound();
    else if (alive < 4 && W.t > 3 && W.t < r.dur - 4) { W.trickle -= dt; if (W.trickle <= 0) { W.trickle = 4; const pool = r.waves.flatMap(w => w.who.map(x => x[0])); queueWave([[pick(pool), 2], [pick(pool), 1]], 2); } }
  } else if (r.type === 'OBJETIVO') {
    if (W.obj && W.obj.done) endRound();
    else if (W.t > r.dur && alive < 6) { W.trickle -= dt; if (W.trickle <= 0) { W.trickle = 6; const pool = r.waves.flatMap(w => w.who.map(x => x[0])); queueWave([[pick(pool), 3]], 2); } }
  }
  updObjective(dt); updStageHaz(dt);
}
function endRound() {
  if (W.done) return; W.done = true; W.doneT = 0; W.endT = W.t;
  // los enemigos restantes se retiran al mar
  for (const e of W.en) if (!e.isBoss && !e.dead) { e.dead = true; burst(e.x, e.y, '#9fe8ff', 8, 3, 0.5); }
  W.spawnQ = []; W.haz = W.haz.filter(h => h.k === 'zone' && !h.dps); W.ebul = [];
  MUSIC.mode = 'calm';
  W.retoOk = checkReto();
  SFX.play('win');
}
function checkReto() {
  const rc = W.r.rc, t = W.endT;
  switch (rc.k) {
    case 'time': return t <= rc.v + (W.waveOff || 0) * 0;
    case 'trailkills': case 'backkills': case 'boomkills': case 'trailtype': case 'killtype': case 'reveal': case 'landtrail': case 'mazostun': return W.retoCount >= rc.v;
    case 'nohp': return W.hpLoss <= 0;
    case 'nodmgfrom': return !W.tookDmg[rc.v];
    case 'puddle': return W.puddleT < rc.v;
    case 'hp50': return P.hp >= ST.maxHp / 2;
    case 'hploss': return W.hpLoss <= rc.v;
    case 'dashes': return W.dashes <= rc.v;
    case 'norevive': return !W.revived;
    case 'nohitboss': return W.hpLoss <= ST.maxHp / 2;
  }
  return false;
}
function finishRound() {
  const r = W.r;
  RUN.hp = Math.max(1, P.hp);
  let gain = r.piezas; if (W.retoOk) { gain += 15; RUN.retos++; }
  RUN.piezas += gain;
  W.gain = gain;
  STATE = 'between';
  UI.afterRound();
}
function snapshot(kind) { return { v: 1, kind, run: JSON.parse(JSON.stringify(RUN)), when: Date.now() }; }
