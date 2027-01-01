// ===== carrera: karts, fisica arcade, IA, vueltas, camara y dibujo =====
const GAME = {
  state: 'menu', mode: 'gp', cls: null, cup: 0, race: 0, trackIdx: 0, mirror: false, itemsMode: 'normal', laps: 3,
  T: null, karts: [], player: null, projs: [], rings: [], parts: [], time: 0, stateT: 0, shake: 0, finishOrder: [], gp: null,
  cam: { x: 0, y: 5, z: -10, yaw: 0, fov: 1.15, tx: 0, ty: 0, tz: 0, back: false },
  models: {}, IM: null, acc: 0,
  banner(t, d, c) { UI.banner(t, d, c); }
};
const MODEL_CACHE = {};
function kartModel(ch, bd, wh) { const key = ch.id + '|' + bd.id + '|' + wh.id; if (!MODEL_CACHE[key]) MODEL_CACHE[key] = buildKart(ch, bd, wh); return MODEL_CACHE[key]; }

function makeKart(ch, bd, wh, isPlayer) {
  const st = combStats(ch, bd, wh); const cls = GAME.cls;
  const k = {
    ch, bd, wh, st, isPlayer, model: kartModel(ch, bd, wh), moto: bd.type === 'moto',
    vmax: cls.vmax * (0.95 + st.spd * 0.01), acc: 8.5 + st.acc * 0.9, turn: 1.5 + st.han * 0.075, mass: 1 + st.wgt * 0.16, offF: 0.42 + st.tra * 0.035, mtF: 0.86 + st.mt * 0.045,
    x: 0, y: 0, z: 0, yaw: 0, speed: 0, vy: 0, grounded: true, airT: 0, kvx: 0, kvz: 0,
    ti: 0, f: 0, d: 0, lap: 0, prog: 0, cp: 0, prevS: 0, place: 12, finished: false, finishT: 0, lapTimes: [], lapStart: 0,
    drift: null, driftArm: false, boostT: 0, boostP: 0, coins: 0, item: null, itemN: 0, roll: 0, rollItem: null, holding: false, oroT: 0, orbitN: 0,
    spinT: 0, tumbleT: 0, squishT: 0, invT: 0, shrinkT: 0, starT: 0, megaT: 0, bulletT: 0, inkT: 0, rescueT: 0, slipT: 0, trick: false, trickT: 0, launchT: 0,
    wrongT: 0, pitch: 0, rollV: 0, visYaw: 0, wheelRot: 0, steerVis: 0, spinVis: 0, flip: 0, scale: 1, boostPadLock: -99,
    ctrl: { steer: 0, gas: 0, brake: 0, drift: false, item: false, back: false }, prevDrift: false, prevItem: false,
    ai: isPlayer ? null : { startAt: Math.random() < 0.55 ? rand(1.0, 1.9) : rand(2.4, 3.2), lane: rand(-2.5, 2.5), laneT: rand(1, 4), skill: rand(0.7, 1.0), mul: 1, itemT: rand(1, 3), stuckT: 0, revT: 0, noise: 0, holdT: 0 },
    startBoost: 0, gasPressT: -1, burnT: 0, name: ch.name
  };
  return k;
}
function placeOnGrid(k, slot) {
  const T = GAME.T; const g = T.grid[slot]; const i = g.i;
  k.x = T.X[i] + T.TZ[i] * g.d; k.z = T.Z[i] - T.TX[i] * g.d; k.y = T.surfY(i, 0, g.d); k.yaw = Math.atan2(T.TX[i], T.TZ[i]); k.visYaw = k.yaw;
  k.ti = i; k.prevS = i; k.lap = 0; k.speed = 0;
}
function boost(k, t, p) { k.boostT = Math.max(k.boostT, t); k.boostP = Math.max(k.boostT > t + 0.01 ? k.boostP : 0, p); k.speed = Math.max(k.speed, k.vmax * (1 + p * 0.6)); if (k.isPlayer) { GAME.shake = Math.max(GAME.shake, 0.15); } }
function hitKart(k, kind, by, force) {
  if (k.rescueT > 0 || k.finished && !k.isPlayer && false) return;
  if (!force && (k.invT > 0 || k.starT > 0 || k.bulletT > 0)) return;
  if (k.megaT > 0 && kind !== 'tumble') return;
  if (k.megaT > 0) { k.megaT = 0; }
  k.drift = null; k.driftArm = false; k.holding = false;
  const lost = Math.min(k.coins, kind === 'tumble' ? 3 : 2); k.coins -= lost;
  for (let i = 0; i < lost; i++) addPart(k.x, k.y + 1, k.z, rand(-4, 4), rand(4, 8), rand(-4, 4), 0.8, 0.6, 0xffc21a, 1, false, 18);
  if (kind === 'spin') { k.spinT = 1.0; k.speed *= 0.4; k.invT = 1.3; if (k.isPlayer || AU.at(k.x, k.z) > 0.3) AU.play('spin', AU.at(k.x, k.z)); }
  else if (kind === 'squish') { k.squishT = 1.5; k.speed *= 0.3; k.invT = 2.0; AU.play('bump', AU.at(k.x, k.z)); }
  else { k.tumbleT = 1.35; k.vy = 7.5; k.grounded = false; k.speed *= 0.2; k.invT = 2.1; AU.play('hit', AU.at(k.x, k.z)); for (let i = 0; i < 10; i++) addPart(k.x, k.y + 1.2, k.z, rand(-3, 3), rand(2, 6), rand(-3, 3), 0.6, 0.5, 0xffe05a, 1, true, 8); }
  if (k.isPlayer) { GAME.shake = Math.max(GAME.shake, kind === 'tumble' ? 0.7 : 0.35); UI.vibrate(kind === 'tumble' ? [40, 30, 60] : 35); }
  if (by && by.isPlayer && by !== k) { UI.hitMark(k); }
}

// ---------- entrada del jugador ----------
function playerControl(k) {
  const I = INPUT.read(); const c = k.ctrl;
  c.steer = I.steer; c.gas = SAVE.set.autoGas ? (I.brake ? 0 : 1) : I.gas; c.brake = I.brake; c.drift = I.drift; c.item = I.item; c.back = I.back; k.throwFwd = I.fwd;
  GAME.cam.back = I.look;
  if (SAVE.set.assist && GAME.state === 'race') {
    const T = GAME.T; const lim = T.HW - 1.2;
    const open = (k.d > 0 ? !T.WL[k.ti] : !T.WR[k.ti]);
    if (Math.abs(k.d) > lim) { const over = Math.abs(k.d) - lim; c.steer = clamp(c.steer + Math.sign(k.d) * over * (open ? 1.2 : 0.35), -1, 1); }
    // alinea con la pista si va muy torcido
    const ty = Math.atan2(T.TX[k.ti], T.TZ[k.ti]); const e = angWrap(ty - k.yaw);
    if (Math.abs(e) > 0.9 && Math.abs(e) < 2.6 && !k.drift) c.steer = clamp(c.steer - Math.sign(e) * 0.5, -1, 1);
  }
}

// ---------- IA ----------
function aiControl(k, dt) {
  const T = GAME.T, ai = k.ai, c = k.ctrl, N = T.N;
  ai.laneT -= dt; if (ai.laneT <= 0) { ai.laneT = rand(2, 5); ai.lane = clamp(ai.lane + rand(-2, 2), -3, 3); }
  const look = 6 + Math.abs(k.speed) * 0.45; const i = (k.ti + Math.round(look)) % N;
  let off = T.lineD[i] * (0.55 + ai.skill * 0.45) + ai.lane * (1 - ai.skill * 0.5);
  // esquivar trampas y karts
  for (const p of GAME.projs) { if (!p.trap && p.type !== 'bola') continue; const dp = ((T.project(p.x, p.z, p.ti).i - k.ti) % N + N) % N; if (dp > 2 && dp < 22) { const pd = (p.x - T.X[p.ti]) * T.TZ[p.ti] - (p.z - T.Z[p.ti]) * T.TX[p.ti]; if (Math.abs(pd - off) < 2.2 && Math.random() < ai.skill) off = pd + (pd > off ? -2.6 : 2.6); } }
  for (const o of GAME.karts) { if (o === k) continue; const dp = ((o.ti - k.ti) % N + N) % N; if (dp > 1 && dp < 9 && Math.abs(o.d - off) < 1.8 && o.speed < k.speed) off += (o.d > k.d ? -2.4 : 2.4); }
  if (k.inkT > 0) off += Math.sin(GAME.time * 3 + k.ch.id.length) * 3;
  off = clamp(off, -T.HW + 1.4, T.HW - 1.4);
  const tx = T.X[i] + T.TZ[i] * off, tz = T.Z[i] - T.TX[i] * off;
  const want = Math.atan2(tx - k.x, tz - k.z); const err = angWrap(want - k.yaw);
  // curvatura por delante
  let kc = 0; for (let j = 4; j < 30; j += 3) kc += T.K[(k.ti + j) % N]; kc /= 9;
  c.gas = 1; c.brake = 0; c.item = false; c.back = false;
  if (k.drift) {
    const need = err * (-k.drift.dir); c.steer = k.drift.dir * clamp(need * 3 + 0.15, -1, 1);
    const endCurve = Math.abs(kc) < 0.008 || Math.sign(kc) !== -k.drift.dir;
    c.drift = !(endCurve && k.drift.t > 0.6) && !(k.drift.t > 3.0 && Math.abs(kc) < 0.02);
    if (Math.abs(err) > 0.7) c.drift = false;
    const inS = -k.drift.dir; if (k.d * inS > T.HW - 2.6 && !(inS > 0 ? T.WL[k.ti] : T.WR[k.ti])) c.drift = false;
  } else {
    c.steer = clamp(-err * 2.4, -1, 1);
    c.drift = false;
    if (Math.abs(kc) > 0.022 && k.speed > 13 && k.grounded && ai.skill > 0.55 && Math.random() < 0.08 * ai.skill) { c.drift = true; c.steer = kc > 0 ? -1 : 1; }
  }
  if (k.speed > T.vSafe[i] * (0.9 + ai.skill * 0.3) + 4 && !k.drift) c.gas = 0;
  // atascado
  if (Math.abs(k.speed) < 2 && GAME.state === 'race' && k.spinT <= 0 && k.tumbleT <= 0) { ai.stuckT += dt; if (ai.stuckT > 1.5) { ai.revT = 1.0; ai.stuckT = 0; } } else ai.stuckT = 0;
  if (ai.revT > 0) { ai.revT -= dt; c.gas = 0; c.brake = 1; c.steer = -c.steer; }
  // truco en rampas
  if (!k.grounded && k.launchT > 0 && k.launchT < 0.25 && Math.random() < 0.5 + ai.skill * 0.4) c.drift = true;
  aiItems(k, dt);
}
function aiItems(k, dt) {
  const ai = k.ai, c = k.ctrl, G = GAME, T = G.T, N = T.N;
  if (!k.item || k.roll > 0) return;
  ai.holdT += dt; if (ai.holdT > (ai.holdMax || (ai.holdMax = rand(5, 10)))) { ITEMS_SYS.use(k, k.item === 'medusa' || k.item === 'falso' || k.item === 'medusa3'); ai.holdT = 0; ai.holdMax = 0; return; }
  ai.itemT -= dt; if (ai.itemT > 0) { if (k.holding) { c.item = true; } return; }
  ai.itemT = rand(0.25, 1.2);
  const ahead = (range, cone) => G.karts.find(o => { if (o === k) return false; const dx = o.x - k.x, dz = o.z - k.z; const d = Math.hypot(dx, dz); if (d > range) return false; const a = Math.abs(angWrap(Math.atan2(dx, dz) - k.yaw)); return a < cone; });
  const behindClose = G.karts.some(o => { if (o === k) return false; const dp = ((k.ti - o.ti) % N + N) % N; return dp > 1 && dp < 14; });
  const id = k.item; let use = false, back = false;
  switch (id) {
    case 'guindilla': case 'guindilla3': case 'oro': { let kc = 0; for (let j = 0; j < 40; j += 4) kc += Math.abs(T.K[(k.ti + j) % N]); use = kc / 10 < 0.012 || Math.random() < 0.15; break; }
    case 'bola': case 'bola3': if (ahead(38, 0.16)) use = true; else if (behindClose && Math.random() < 0.3) { use = true; back = true; } else if (id === 'bola' && !k.holding) k.holding = Math.random() < 0.6; break;
    case 'misil': case 'misil3': if (k.place > 1 && G.karts.some(o => o.place === k.place - 1 && ((o.ti - k.ti) % N + N) % N < 90)) use = true; else if (id === 'misil') k.holding = true; break;
    case 'medusa': case 'medusa3': case 'falso': k.holding = true; if (behindClose || Math.random() < 0.12) use = true; break;
    case 'bomba': if (ahead(30, 0.3)) use = true; else if (behindClose && Math.random() < 0.3) { use = true; back = true; } break;
    case 'caracola': if (G.projs.some(p => p.type === 'avispon' && p.target === k && Math.hypot(p.x - k.x, p.z - k.z) < 30) || G.karts.some(o => o !== k && Math.hypot(o.x - k.x, o.z - k.z) < 8)) use = true; else use = Math.random() < 0.05; break;
    default: use = Math.random() < 0.6;
  }
  if (use) { ITEMS_SYS.use(k, back); k.holding = false; ai.holdT = 0; ai.holdMax = 0; }
}

// ---------- paso de fisica ----------
const PRJ = {};
function groundAt(k, o) {
  const T = GAME.T; const sh = o.d > 0 ? T.SHL[o.i] : T.SHR[o.i];
  const edge = T.HW + sh; const ad = Math.abs(o.d);
  if (ad <= edge + 0.3) return T.surfY(o.i, o.f, clamp(o.d, -edge, edge));
  const wall = o.d > 0 ? T.WL[o.i] : T.WR[o.i];
  if (wall) return T.surfY(o.i, o.f, clamp(o.d, -edge, edge));
  if (T.hf && !T.CARVE[o.i]) return T.hT(k.x, k.z);
  return -999;
}
function kartStep(k, dt) {
  const G = GAME, T = G.T, c = k.ctrl, N = T.N;
  // temporizadores
  for (const key of ['spinT', 'tumbleT', 'squishT', 'invT', 'shrinkT', 'starT', 'megaT', 'bulletT', 'inkT', 'boostT']) if (k[key] > 0) k[key] = Math.max(0, k[key] - dt);
  if (k.boostT <= 0) k.boostP = 0;
  ITEMS_SYS.update(k, dt);
  k.orbitN = (k.item === 'bola3' || k.item === 'misil3') ? k.itemN : 0;
  if (k.item === 'medusa3') k.holding = true;
  // rescate
  if (k.rescueT > 0) {
    k.rescueT -= dt;
    if (k.rescueT <= 1.3 && !k.rescued) { k.rescued = true; const i = (k.resI + N) % N; k.x = T.X[i] + T.TZ[i] * T.lineD[i] * 0.5; k.z = T.Z[i] - T.TX[i] * T.lineD[i] * 0.5; k.yaw = Math.atan2(T.TX[i], T.TZ[i]); k.visYaw = k.yaw; k.ti = i; k.speed = 0; k.vy = 0; k.kvx = k.kvz = 0; k.grounded = true; k.y = T.surfY(i, 0, T.lineD[i] * 0.5); }
    if (k.rescueT <= 0) { k.invT = 1.5; k.rescued = false; }
    return;
  }
  const racing = G.state === 'race' || G.state === 'finish';
  const disabled = !racing || k.spinT > 0 || k.tumbleT > 0 || k.squishT > 0;
  const auto = k.bulletT > 0;
  // turbo del arranque / quemado
  if (k.burnT > 0) { k.burnT -= dt; if (Math.random() < 0.5) addPart(k.x, k.y + 0.4, k.z, rand(-1, 1), rand(1, 3), rand(-1, 1), 0.8, 1.2, 0x8a8a90, 0.6, false, -2); }
  // --- velocidad objetivo ---
  T.project(k.x, k.z, k.ti, PRJ); const o = PRJ;
  const sh = o.d > 0 ? T.SHL[o.i] : T.SHR[o.i];
  const onRoad = Math.abs(o.d) <= T.HW + 1.1;
  const surf = T.SURF[o.i];
  const immune = k.boostT > 0 || k.starT > 0 || k.megaT > 0 || k.bulletT > 0;
  const off = !onRoad && !immune && k.grounded;
  let vmax = k.vmax * (1 + Math.min(k.coins, 10) * 0.012) * (k.ai ? k.ai.mul : 1);
  if (k.shrinkT > 0) vmax *= 0.72; if (k.megaT > 0) vmax *= 1.08; if (k.starT > 0) vmax *= 1.15;
  if (off) vmax *= k.offF;
  if (k.boostT > 0) vmax *= 1 + k.boostP;
  if (auto) vmax = k.vmax * 1.6;
  if (k.burnT > 0) vmax = 0;
  let gas = disabled ? 0 : c.gas, brake = disabled ? 0 : c.brake;
  if (auto) { gas = 1; brake = 0; }
  if (gas > 0 && k.speed < vmax) k.speed += k.acc * (k.boostT > 0 ? 4 : 1) * (1 - Math.pow(clamp(k.speed / vmax, 0, 1), 2) * 0.8) * dt * (surf === 1 ? 0.75 : 1);
  else if (brake > 0) { if (k.speed > 0.5) k.speed -= 26 * dt; else k.speed = Math.max(k.speed - 9 * dt, -7); }
  else k.speed -= Math.sign(k.speed) * Math.min(Math.abs(k.speed), (disabled ? 12 : 5) * dt);
  if (k.speed > vmax) k.speed = Math.max(vmax, k.speed - (off ? 34 : 12) * dt);
  // --- giro y derrape ---
  let steer = disabled ? 0 : clamp(c.steer, -1, 1);
  if (k.inkT > 0 && k.isPlayer === false) steer += Math.sin(G.time * 7) * 0.2;
  const sf = clamp(Math.abs(k.speed) / 6, 0, 1) * (1 - 0.2 * clamp(k.speed / k.vmax, 0, 1.3));
  const iceF = surf === 1 ? 0.6 : 1;
  const dPress = c.drift && !k.prevDrift; k.prevDrift = c.drift;
  if (!disabled && !auto) {
    if (dPress && k.grounded && k.speed > 4) { k.vy = 3.4; k.grounded = false; k.hop = true; if (k.isPlayer) AU.play('hop'); k.driftArm = true; }
    if (dPress && !k.grounded && k.launchT > 0 && k.launchT < 0.35 && !k.trick && !k.hop) { k.trick = true; k.trickT = 0.45; if (k.isPlayer) AU.play('trick'); }
    if (!c.drift) k.driftArm = false;
    if (k.driftArm && !k.drift && k.grounded && Math.abs(steer) > 0.3 && k.speed > 9 && onRoad) k.drift = { dir: Math.sign(steer), t: 0, stage: 0 };
    if (k.driftArm && !k.drift && k.hop && Math.abs(steer) > 0.3 && k.speed > 9) k.drift = { dir: Math.sign(steer), t: 0, stage: 0 };
  }
  let yawRate;
  if (k.drift && !disabled) {
    const inward = steer * k.drift.dir;
    const kk = k.moto ? lerp(0.62, 1.45, (inward + 1) / 2) : lerp(0.45, 1.3, (inward + 1) / 2);
    yawRate = -k.drift.dir * k.turn * kk * 0.95 * iceF;
    if (k.grounded) { k.drift.t += dt * (0.85 + 0.55 * clamp(inward, 0, 1)) * k.mtF * (off ? 0.4 : 1); }
    const st = k.drift.t > 2.7 ? 3 : k.drift.t > 1.7 ? 2 : k.drift.t > 0.85 ? 1 : 0;
    if (st > k.drift.stage) { k.drift.stage = st; if (k.isPlayer) AU.play('mt' + st); }
    if (!c.drift || k.speed < 6 || disabled) {
      if (k.drift.stage > 0) { boost(k, [0.55, 1.0, 1.55][k.drift.stage - 1] * k.mtF, 0.32); if (k.isPlayer) AU.play('boost', 0.6); }
      k.drift = null;
    }
  } else { yawRate = -steer * k.turn * sf * iceF; if (k.drift) k.drift = null; }
  if (k.speed < -0.5) yawRate = steer * k.turn * 0.55;
  if (!k.grounded) yawRate *= k.hop ? 0.8 : 0.3;
  if (auto) { const i = (o.i + 14) % N; const want = Math.atan2(T.X[i] + T.TZ[i] * T.lineD[i] - k.x, T.Z[i] - T.TX[i] * T.lineD[i] - k.z); yawRate = clamp(angWrap(want - k.yaw) * 4, -3, 3); }
  if (k.spinT > 0) yawRate = 0;
  k.yaw = angWrap(k.yaw + yawRate * dt);
  // --- mover ---
  const fx = Math.sin(k.yaw), fz = Math.cos(k.yaw);
  let mx = fx * k.speed + k.kvx, mz = fz * k.speed + k.kvz;
  if (k.drift) { const lx = Math.cos(k.yaw), lz = -Math.sin(k.yaw); const slide = k.drift.dir * k.speed * 0.12; mx += lx * slide; mz += lz * slide; }
  k.x += mx * dt; k.z += mz * dt;
  const kd = Math.exp(-5 * dt); k.kvx *= kd; k.kvz *= kd;
  // --- proyeccion y muros ---
  T.project(k.x, k.z, k.ti, o); k.ti = o.i; k.f = o.f; k.d = o.d;
  const wall = o.d > 0 ? T.WL[o.i] : T.WR[o.i]; const sh2 = o.d > 0 ? T.SHL[o.i] : T.SHR[o.i];
  const rad = k.megaT > 0 ? 1.6 : 0.8; const lim = T.HW + sh2 - rad;
  if (wall && Math.abs(o.d) > lim) {
    const s = Math.sign(o.d), lx = o.tz, lz = -o.tx, over = Math.abs(o.d) - lim;
    k.x -= lx * s * over; k.z -= lz * s * over; k.d = o.d - s * over;
    const into = (fx * lx + fz * lz) * s;
    if (into > 0.08 && k.speed > 3) {
      const nx = -lx * s, nz = -lz * s; const dn = fx * nx + fz * nz; const rx = fx - 2 * dn * nx, rz = fz - 2 * dn * nz;
      const bx = lerp(fx, rx, 0.55), bz = lerp(fz, rz, 0.55); k.yaw = Math.atan2(bx, bz);
      k.speed *= 1 - clamp(into, 0, 1) * 0.55; k.kvx += nx * 3 * into; k.kvz += nz * 3 * into;
      if (k.drift && into > 0.3) k.drift = null;
      if (k.isPlayer) { AU.play('bump', clamp(into * 1.5, 0.3, 1)); G.shake = Math.max(G.shake, 0.2 * into); }
      for (let q = 0; q < 6; q++) addPart(k.x + lx * s * 0.8, k.y + 0.4, k.z + lz * s * 0.8, rand(-2, 2), rand(1, 3), rand(-2, 2), 0.3, 0.3, 0xfff0a0, 1, true, 4);
    }
  }
  // --- vertical ---
  const gy = groundAt(k, o);
  if (k.grounded) {
    const dy = gy - k.y;
    if (dy < -0.5) { k.grounded = false; if (k.vy > 2.5) { k.launchT = 0.0001; } }
    else { k.vy = clamp(dy / dt, -15, 18); k.y = gy; }
  }
  if (!k.grounded) {
    k.vy -= (k.hop ? 30 : 26) * dt; k.y += k.vy * dt; k.airT += dt; if (k.launchT > 0) k.launchT += dt;
    if (k.y <= gy && k.vy <= 0) {
      k.y = gy; k.grounded = true;
      if (k.trick) { boost(k, 0.8, 0.35); if (k.isPlayer) AU.play('boost', 0.6); }
      if (k.airT > 0.45 && k.isPlayer) AU.play('land'); if (k.airT > 0.45) for (let q = 0; q < 8; q++) addPart(k.x, k.y + 0.2, k.z, rand(-3, 3), rand(0.5, 2), rand(-3, 3), 0.5, 0.9, T.th.off, 0.6, false, -1);
      k.vy = 0; k.airT = 0; k.trick = false; k.hop = false; k.launchT = 0;
    }
  }
  if (k.trickT > 0) k.trickT -= dt;
  // caida al vacio o agua
  const wy = T.waterY === undefined ? -999 : T.waterY;
  if (gy < -900 || k.y < T.Y[o.i] - 14 || (k.y < wy - 0.6)) {
    if (k.y < wy - 0.6) { AU.play('splash', AU.at(k.x, k.z)); for (let q = 0; q < 20; q++) addPart(k.x, wy, k.z, rand(-3, 3), rand(3, 8), rand(-3, 3), 0.8, 0.8, T.lava ? 0xff8a2a : 0xdff8ff, 0.9, T.lava, 14); }
    if (gy < -900 && k.y > T.Y[o.i] - 14) { /* sigue cayendo */ }
    else startRescue(k);
  }
  // --- superficie: turbos, monedas, objetos ---
  if (k.grounded && racing) {
    for (const b of T.boosts) { const di = ((o.i - b.i) % N + N) % N; if (di < 6 && Math.abs(o.d - b.d) < 1.9 && G.time - k.boostPadLock > 0.5) { k.boostPadLock = G.time; boost(k, 1.2, 0.42); if (k.isPlayer) AU.play('boost'); } }
  }
  if (racing) {
    for (const cn of T.coins) { if (cn.t > 0) continue; const dx = cn.x - k.x, dz = cn.z - k.z; if (dx * dx + dz * dz < 2.3 && Math.abs(cn.y - k.y - 0.8) < 2) { cn.t = 8; k.coins = Math.min(10, k.coins + 1); if (k.isPlayer) { AU.play('coin'); for (let q = 0; q < 6; q++) addPart(cn.x, cn.y, cn.z, rand(-2, 2), rand(1, 3), rand(-2, 2), 0.4, 0.4, 0xffe05a, 1, true); } } }
    for (const b of T.itemRows) { if (b.t > 0) continue; const dx = b.x - k.x, dz = b.z - k.z; const r = k.megaT > 0 ? 3.5 : 1.9; if (dx * dx + dz * dz < r * r && Math.abs(b.y - k.y - 0.8) < 2.2) { b.t = 2.2; ITEMS_SYS.give(k); if (k.isPlayer) AU.play('box'); for (let q = 0; q < 14; q++) addPart(b.x, b.y, b.z, rand(-4, 4), rand(-1, 4), rand(-4, 4), 0.5, 0.6, pick([0x5ae8ff, 0xff7ae8, 0xffe85a, 0x7aff9a]), 1, true); } }
  }
  // --- uso de objeto ---
  if (!disabled && racing) {
    const press = c.item && !k.prevItem, rel = !c.item && k.prevItem;
    if (k.isPlayer) {
      if (press) { k.itemDownT = 0; }
      if (c.item) { k.itemDownT = (k.itemDownT || 0) + dt; if (k.itemDownT > 0.22 && (k.item === 'medusa' || k.item === 'falso' || k.item === 'bola' || k.item === 'misil')) k.holding = true; }
      if (rel && k.item) ITEMS_SYS.use(k, c.back);
    } else if (press && k.item) { }
    k.prevItem = c.item;
  }
  // --- rebufo ---
  if (racing && k.speed > 15 && k.grounded && !k.drift) {
    let behind = false;
    for (const q of G.karts) { if (q === k) continue; const dx = q.x - k.x, dz = q.z - k.z; const along = dx * fx + dz * fz; if (along > 2 && along < 15) { const lat = Math.abs(dx * fz - dz * fx); if (lat < 1.5) { behind = true; break; } } }
    if (behind) { k.slipT += dt; if (k.slipT > 1.5) { boost(k, 1.0, 0.28); k.slipT = 0; if (k.isPlayer) { AU.play('boost', 0.5); G.banner('¡Rebufo!', 0.8, '#9ae8ff'); } } } else k.slipT = Math.max(0, k.slipT - dt * 2);
  } else k.slipT = Math.max(0, k.slipT - dt * 2);
  // --- vueltas ---
  const s = o.i + o.f;
  if (racing && !k.finished) {
    if (s > N * 0.3 && s < N * 0.45) k.cp |= 1; if (s > N * 0.62 && s < N * 0.8) k.cp |= 2;
    if (k.prevS > N * 0.8 && s < N * 0.2) {
      if (k.lap === 0 || k.cp === 3) { if (k.lap > 0) k.lapTimes.push(G.time - k.lapStart); k.lapStart = G.time; k.lap++; k.cp = 0; onLap(k); }
    } else if (k.prevS < N * 0.2 && s > N * 0.8 && k.lap > 0) { k.lap--; k.cp = 3; }
  }
  k.prevS = s;
  k.prog = k.lap * N + s;
  // sentido contrario
  const ty = Math.atan2(o.tx, o.tz); if (Math.abs(angWrap(ty - k.yaw)) > 2.0 && k.speed > 3 && racing) k.wrongT += dt; else k.wrongT = 0;
  // visual
  const targetVis = k.yaw + (k.drift ? k.drift.dir * -0.42 : 0);
  k.visYaw = k.visYaw + angWrap(targetVis - k.visYaw) * (1 - Math.exp(-12 * dt));
  k.steerVis = damp(k.steerVis, steer * 0.45, 14, dt);
  k.wheelRot += k.speed * dt / k.model.wr;
  if (k.spinT > 0) k.spinVis += dt * 14; else k.spinVis = 0;
  if (k.tumbleT > 0) k.flip = (1 - k.tumbleT / 1.35) * TAU; else k.flip = 0;
  const sTarget = k.megaT > 0 ? 2.0 : k.shrinkT > 0 ? 0.55 : 1; k.scale = damp(k.scale, sTarget, 6, dt);
}
function startRescue(k) {
  if (k.rescueT > 0) return; k.rescueT = 2.4; k.rescued = false; k.drift = null; k.resI = (k.ti - 6 + GAME.T.N) % GAME.T.N; k.boostT = 0; k.starT = 0;
  if (k.isPlayer) UI.vibrate(40);
}
function onLap(k) {
  const G = GAME;
  if (k.lap > G.laps) { k.finished = true; k.finishT = G.time; G.finishOrder.push(k); k.place = G.finishOrder.length; if (k.isPlayer) { if (!k.ai) k.ai = { startAt: 0, lane: 0, laneT: 3, skill: 0.9, mul: 0.95, itemT: 2, stuckT: 0, revT: 0, holdT: 0 }; k.drift = null; onPlayerFinish(); } return; }
  if (k.isPlayer && k.lap > 1) {
    const lt = k.lapTimes[k.lapTimes.length - 1];
    if (k.lap === G.laps) { AU.play('final'); G.banner('¡ÚLTIMA VUELTA!', 2.2, '#ff5a5a'); MUS.tempo = 1.12; }
    else { AU.play('lap'); G.banner('Vuelta ' + k.lap + ' · ' + fmtTime(lt), 1.6, '#ffffff'); }
  }
}
function fmtTime(t) { if (!(t >= 0)) return '--:--.--'; const m = Math.floor(t / 60), s = t - m * 60; return m + ':' + (s < 10 ? '0' : '') + s.toFixed(2); }

// ---------- colisiones entre karts ----------
function kartCollisions() {
  const K = GAME.karts;
  for (let a = 0; a < K.length; a++) for (let b = a + 1; b < K.length; b++) {
    const A = K[a], B = K[b]; if (A.rescueT > 0 || B.rescueT > 0) continue;
    const ra = A.megaT > 0 ? 1.8 : A.shrinkT > 0 ? 0.55 : 0.95, rb = B.megaT > 0 ? 1.8 : B.shrinkT > 0 ? 0.55 : 0.95;
    const dx = B.x - A.x, dz = B.z - A.z, d2 = dx * dx + dz * dz, rr = ra + rb; if (d2 > rr * rr || Math.abs(A.y - B.y) > 1.6) continue;
    const d = Math.sqrt(d2) || 0.01, nx = dx / d, nz = dz / d, over = rr - d;
    const aP = A.starT > 0 || A.bulletT > 0 || A.megaT > 0, bP = B.starT > 0 || B.bulletT > 0 || B.megaT > 0;
    if (aP && !bP) { hitKart(B, A.megaT > 0 || B.shrinkT > 0 ? 'squish' : 'tumble', A); }
    else if (bP && !aP) { hitKart(A, B.megaT > 0 || A.shrinkT > 0 ? 'squish' : 'tumble', B); }
    else if (A.shrinkT > 0 && !(B.shrinkT > 0)) hitKart(A, 'squish', B);
    else if (B.shrinkT > 0 && !(A.shrinkT > 0)) hitKart(B, 'squish', A);
    const ma = A.mass * (A.megaT > 0 ? 4 : 1), mb = B.mass * (B.megaT > 0 ? 4 : 1); const ta = mb / (ma + mb), tb = ma / (ma + mb);
    A.x -= nx * over * ta; A.z -= nz * over * ta; B.x += nx * over * tb; B.z += nz * over * tb;
    const rel = (Math.sin(B.yaw) * B.speed - Math.sin(A.yaw) * A.speed) * nx + (Math.cos(B.yaw) * B.speed - Math.cos(A.yaw) * A.speed) * nz;
    const imp = Math.max(2, -rel) * 0.9;
    A.kvx -= nx * imp * ta * 1.6; A.kvz -= nz * imp * ta * 1.6; B.kvx += nx * imp * tb * 1.6; B.kvz += nz * imp * tb * 1.6;
    if ((A.isPlayer || B.isPlayer) && imp > 2.5) { AU.play('bump', 0.7); GAME.shake = Math.max(GAME.shake, 0.15); }
  }
}

// ---------- actualizacion global ----------
function raceStep(dt) {
  const G = GAME, T = G.T; if (!T) return;
  G.stateT += dt;
  if (G.state === 'intro') { if (G.stateT > 3.2) { G.state = 'count'; G.stateT = 0; } }
  else if (G.state === 'count') {
    const ct = G.stateT; const prevN = Math.floor(ct - dt), nn = Math.floor(ct);
    if (nn !== prevN && nn >= 0 && nn < 3) { AU.play('beep'); UI.count(3 - nn); }
    // salida con turbo: mide cuando empieza a acelerar el jugador
    for (const k of G.karts) { const gas = k.isPlayer ? INPUT.read().gasStart : (k.ai.startAt !== undefined ? ct >= k.ai.startAt : false); if (gas && k.gasPressT < 0) k.gasPressT = ct; if (!gas && k.isPlayer) k.gasPressT = -1; }
    if (ct >= 3) {
      G.state = 'race'; G.stateT = 0; G.time = 0; AU.play('go'); UI.count(0);
      for (const k of G.karts) { k.lapStart = 0; const tp = k.gasPressT; if (tp >= 0) { if (tp < 0.95) { k.burnT = 1.0; if (k.isPlayer) G.banner('¡Te has pasado!', 1, '#ff8a5a'); } else if (tp < 2.05) { boost(k, 1.2, 0.45); if (k.isPlayer) G.banner('¡Salida turbo!', 1.2, '#5ae8ff'); } else if (tp < 2.8) boost(k, 0.5, 0.3); } }
    }
  }
  if (G.state === 'race' || G.state === 'finish') G.time += dt;
  // control
  for (const k of G.karts) { if (k.isPlayer && !k.finished) playerControl(k); else if (k.ai) aiControl(k, dt); }
  for (const k of G.karts) kartStep(k, dt);
  kartCollisions();
  ITEMS_SYS.step(dt);
  hazardsStep(dt);
  // posiciones
  const unfinished = G.karts.filter(k => !k.finished).sort((a, b) => b.prog - a.prog);
  unfinished.forEach((k, i) => k.place = G.finishOrder.length + i + 1);
  // goma de la IA
  const P = G.player;
  for (const k of G.karts) { if (!k.ai) continue; const dp = k.prog - P.prog; let band = 1; if (G.mode !== 'tt') { if (dp > 0) band = 1 - clamp(dp / 500, 0, 0.09); else band = 1 + clamp(-dp / 260, 0, 0.12); } k.ai.mul = G.cls.ai * (0.95 + k.ai.skill * 0.07) * band * (k.finished ? 0.9 : 1); }
  // objetos de pista reaparecen
  for (const b of T.itemRows) if (b.t > 0) b.t -= dt; for (const cn of T.coins) if (cn.t > 0) cn.t -= dt;
  for (const r of G.rings) r.t += dt; G.rings = G.rings.filter(r => r.t < 0.6);
  if (G.state === 'finish') { if (G.stateT > 5 && !G.resultsShown) { G.resultsShown = true; finishRemaining(); UI.results(); } }
  // fantasma en contrarreloj
  if (G.mode === 'tt' && G.state === 'race' && !P.finished) { G.ghostRec.t += dt; if (G.ghostRec.t >= 0.1) { G.ghostRec.t = 0; G.ghostRec.d.push(Math.round(P.x * 10), Math.round(P.y * 10), Math.round(P.z * 10), Math.round(P.visYaw * 1000)); } }
}
function onPlayerFinish() {
  const G = GAME, P = G.player; G.state = 'finish'; G.stateT = 0; G.resultsShown = false; MUS.tempo = 1;
  if (G.mode === 'tt') saveTT();
  const pl = P.place; AU.play(pl <= 3 || G.mode === 'tt' ? 'win' : 'lose'); UI.finish(pl);
}
function finishRemaining() {
  const G = GAME; const rest = G.karts.filter(k => !k.finished).sort((a, b) => b.prog - a.prog);
  let last = G.finishOrder.length ? G.finishOrder[G.finishOrder.length - 1].finishT : G.time;
  for (const k of rest) { const remain = (G.laps + 1) * G.T.N - k.prog; k.finished = true; k.finishT = Math.max(G.time + remain / Math.max(12, k.vmax * 0.85), last + rand(0.15, 1.1)); last = k.finishT; G.finishOrder.push(k); k.place = G.finishOrder.length; }
}

// ---------- peligros por circuito (NPC que cruzan) ----------
function setupHazards() {
  const G = GAME, T = G.T, h = T.def.hazard; G.hazards = []; if (!h) return;
  for (const t of h.t) { const i = Math.round(t * T.N) % T.N; for (let k = 0; k < 2; k++) G.hazards.push({ type: h.type, i: (i + k * 14) % T.N, ph: k * 1.7 + rand(2), x: 0, y: 0, z: 0, d: 0 }); }
}
function hazardsStep(dt) {
  const G = GAME, T = G.T; if (!G.hazards) return;
  for (const hz of G.hazards) {
    hz.ph += dt;
    const w = T.HW + 2; let d, up = 0;
    switch (hz.type) {
      case 'lava': case 'meteoro': { const cyc = (hz.ph % 3.2) / 3.2; d = Math.sin(hz.i) * T.HW * 0.5; up = cyc < 0.5 ? Math.sin(cyc * 2 * PI) * 9 : 0; hz.active = up > 0.3; break; }
      default: d = Math.sin(hz.ph * 0.55) * w; hz.active = true;
    }
    hz.d = d; const i = hz.i; hz.x = T.X[i] + T.TZ[i] * d; hz.z = T.Z[i] - T.TX[i] * d; hz.y = T.surfY(i, 0, clamp(d, -T.HW, T.HW)) + up; hz.up = up;
    if (!hz.active) continue;
    for (const k of G.karts) { const r = k.megaT > 0 ? 2.8 : 1.8; if (Math.hypot(k.x - hz.x, k.z - hz.z) < r && Math.abs(k.y - hz.y) < 2.2) { if (k.megaT > 0) continue; hitKart(k, hz.type === 'cangrejo' || hz.type === 'oveja' ? 'spin' : 'tumble', null); } }
  }
}

// ---------- particulas ----------
function addPart(x, y, z, vx, vy, vz, life, size, col, a, add, grav) {
  const P = GAME.parts; if (P.length > 1800) return;
  const c = typeof col === 'number' ? hexRGB(col) : col;
  P.push({ x, y, z, vx, vy, vz, life, max: life, s0: size, cs: size, cr: c[0], cg: c[1], cb: c[2], a0: a, ca: a, add: !!add, g: grav || 0 });
}
function partsStep(dt) {
  const P = GAME.parts; let n = 0;
  for (let i = 0; i < P.length; i++) { const p = P[i]; p.life -= dt; if (p.life <= 0) continue; p.vy -= p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; const k = p.life / p.max; p.ca = p.a0 * Math.min(1, k * 2); p.cs = p.s0 * (p.add ? k * 0.7 + 0.3 : 1.6 - k * 0.6); P[n++] = p; }
  P.length = n;
}
// emisores por kart (cada frame)
function kartFX(k, dt) {
  const G = GAME, T = G.T; if (k.rescueT > 0) return;
  const m = k.model; const fx = Math.sin(k.visYaw), fz = Math.cos(k.visYaw), lx = fz, lz = -fx; const sc = k.scale;
  const wp = (x, y, z) => [k.x + (lx * x + fx * z) * sc, k.y + y * sc, k.z + (lz * x + fz * z) * sc];
  const near = k.isPlayer || Math.hypot(k.x - G.cam.x, k.z - G.cam.z) < 60;
  if (!near) return;
  if (k.drift && k.grounded) {
    const st = k.drift.stage; const col = [0xd8d8e0, 0x3aa8ff, 0xffa020, 0xd860ff][st];
    for (const w of m.wheels) { if (w.front) continue; const p = wp(w.x, 0.1, w.z - 0.2); if (st > 0) for (let q = 0; q < 2; q++) addPart(p[0], p[1], p[2], rand(-2, 2) - fx * 3, rand(1, 4), rand(-2, 2) - fz * 3, 0.25, st === 3 ? 0.5 : 0.38, col, 1, true, 12); else if (Math.random() < 0.4) addPart(p[0], p[1], p[2], rand(-1, 1), rand(0.5, 1.5), rand(-1, 1), 0.5, 0.7, 0xe0e0e8, 0.35, false, -1); }
  }
  if (k.boostT > 0 || k.bulletT > 0) for (const e of m.exh) { const p = wp(e[0], e[1], e[2]); addPart(p[0], p[1], p[2], -fx * 6 + rand(-1, 1), rand(-0.5, 1), -fz * 6 + rand(-1, 1), 0.18, 0.55, k.boostP > 0.4 ? 0xff9a2a : 0x5ad8ff, 1, true); addPart(p[0], p[1], p[2], -fx * 4, rand(0, 1), -fz * 4, 0.12, 0.35, 0xffffff, 1, true); }
  const onRoad = Math.abs(k.d) <= T.HW + 1.1;
  if (!onRoad && k.grounded && Math.abs(k.speed) > 6 && Math.random() < 0.6) { const p = wp(rand(-0.6, 0.6), 0.1, -0.9); addPart(p[0], p[1], p[2], rand(-1.5, 1.5), rand(1, 3), rand(-1.5, 1.5), 0.6, 0.9, T.th.off, 0.55, false, 2); }
  if (k.starT > 0) { const p = wp(rand(-1, 1), rand(0.3, 1.8), rand(-1.2, 1.2)); const h = (G.time * 3 + Math.random()) % 1; addPart(p[0], p[1], p[2], rand(-1, 1), rand(0, 2), rand(-1, 1), 0.5, 0.4, hsl(h), 1, true); }
  if (k.slipT > 0.3 && k.isPlayer) for (let q = 0; q < 2; q++) { const p = wp(rand(-1.5, 1.5), rand(0.3, 1.6), 3); addPart(p[0], p[1], p[2], -fx * 20, 0, -fz * 20, 0.2, 0.18, 0xffffff, 0.6, true); }
  if (k.trickT > 0 && Math.random() < 0.6) { const p = wp(rand(-1, 1), 1, 0); addPart(p[0], p[1], p[2], rand(-3, 3), rand(1, 3), rand(-3, 3), 0.4, 0.4, 0xfff08a, 1, true); }
  if (k.burnT > 0) { }
}
function hsl(h) { const f = n => { const k = (n + h * 12) % 12; return 0.5 - 0.5 * Math.max(-1, Math.min(k - 3, 9 - k, 1)); }; return [f(0), f(8), f(4)]; }

// ---------- camara ----------
function updateCamera(dt) {
  const G = GAME, c = G.cam, T = G.T, P = G.player; if (!T || !P) return;
  let ex, ey, ez, tx, ty, tz, fov = 1.12;
  if (G.state === 'intro') {
    const t = G.stateT / 3.2; const g = T.grid[0]; const i = g.i; const cx = T.X[i], cz = T.Z[i], cy = T.Y[i];
    const a = Math.atan2(T.TX[i], T.TZ[i]) + PI * 0.75 - t * 1.6; const r = 34 - t * 16;
    ex = cx + Math.sin(a) * r; ez = cz + Math.cos(a) * r; ey = cy + 14 - t * 9; tx = cx; ty = cy + 1; tz = cz; fov = 0.95;
  } else if (G.state === 'finish' || G.state === 'podium') {
    const a = P.visYaw + 0.4 + G.stateT * 0.35; const r = 6.5;
    ex = P.x + Math.sin(a) * r; ez = P.z + Math.cos(a) * r; ey = P.y + 2.2; tx = P.x; ty = P.y + 1.0; tz = P.z; fov = 0.95;
  } else {
    const spdR = clamp(P.speed / P.vmax, 0, 1.5);
    const k = P.rescueT > 0 ? 2 : 7; c.yaw = c.yaw + angWrap(P.yaw + (P.drift ? P.drift.dir * -0.12 : 0) - c.yaw) * (1 - Math.exp(-k * dt));
    const back = c.back ? PI : 0; const yy = c.yaw + back;
    const sc = P.scale; const dist = (5.0 + spdR * 0.5 + (P.boostT > 0 ? 0.7 : 0)) * (0.7 + sc * 0.3), h = (2.1 + spdR * 0.15) * (0.7 + sc * 0.3);
    ex = P.x - Math.sin(yy) * dist; ez = P.z - Math.cos(yy) * dist;
    const py = P.rescueT > 0 ? P.y + 3 : P.y;
    c.ly = c.ly === undefined ? py : damp(c.ly, py, P.grounded ? 10 : 4, dt);
    ey = c.ly + h; tx = P.x + Math.sin(yy) * 3; tz = P.z + Math.cos(yy) * 3; ty = c.ly + 1.0;
    // no meterse bajo el terreno
    if (T.hf) { const gh = T.hT(ex, ez); if (ey < gh + 1) ey = gh + 1; }
    fov = 1.08 + spdR * 0.12 + (P.boostT > 0 ? 0.08 : 0);
  }
  c.fov = damp(c.fov, fov, 5, dt);
  let sx = 0, sy = 0; if (G.shake > 0 && SAVE.set.shake !== false) { sx = (Math.random() - 0.5) * G.shake * 0.6; sy = (Math.random() - 0.5) * G.shake * 0.6; G.shake = Math.max(0, G.shake - dt * 2); }
  c.x = ex + sx; c.y = ey + sy; c.z = ez; c.tx = tx; c.ty = ty; c.tz = tz;
}

// ---------- dibujo ----------
const _m = M4.id(), _m2 = M4.id(), _m3 = M4.id();
function renderWorld(time) {
  const G = GAME, T = G.T, c = G.cam; if (!T) return;
  const th = T.th; const e = R.env;
  e.sun = normalize3(th.sun); e.sunC = hexRGB(th.sunC).map(v => v * 0.95); e.sky = hexRGB(th.amb).map(v => v * 0.55); e.gnd = hexRGB(th.gnd).map(v => v * 0.45); e.fog = hexRGB(th.fog); e.fogD = th.fogD; e.fogH = T.Y[0];
  R.setCamera(c.x, c.y, c.z, c.tx, c.ty, c.tz, c.fov, 0.3, 1400);
  R.begin();
  // cielo
  M4.basis(_m, c.x, c.y * 0.3, c.z, 1, 0, 0, 0, 1, 0, 0, 0, 1, 1); R.gl.depthMask(false); R.draw(T.sky, _m, { fog: false }); R.gl.depthMask(true);
  if (T.stars) { for (const s of T.stars) { s._x = s.x; } const arr = T.starsW || (T.starsW = T.stars.map(s => Object.assign({}, s))); for (let i = 0; i < arr.length; i++) { const s = T.stars[i], w = arr[i]; w.x = s.x + c.x; w.y = s.y + c.y; w.z = s.z + c.z; w.ca = s.ca * (0.7 + 0.3 * Math.sin(time * 2 + i)); } R.points(arr, arr.length, true); }
  if (T.planets) R.draw(T.planets, null, { fog: false });
  // pista
  for (const m of T.meshes) if (R.visible(m.c[0], m.c[1], m.c[2], m.r)) R.draw(m, null);
  if (G.podiumMesh && G.state === 'podium') R.draw(G.podiumMesh, null, { spec: 0.2 });
  if (T.water) { const lt = T.lava ? [1 + Math.sin(time * 2) * 0.08, 1, 1, 1] : [1, 1, 1, 1]; R.draw(T.water, null, { tint: lt, alpha: T.lava ? 1 : 0.9 }); }
  const IM = G.IM;
  // cajas de objetos y tuercas
  const inst = G.instBuf || (G.instBuf = new Float32Array(4 * 256)); let n = 0;
  for (const b of T.itemRows) { const sc = b.t > 0 ? Math.max(0, 1 - b.t * 3) : 1; if (b.t > 0 && b.t > 0.35) continue; const k = b.t > 0 ? (0.35 - b.t) / 0.35 : 1; inst[n * 4] = b.x; inst[n * 4 + 1] = b.y + Math.sin(time * 2 + b.d) * 0.15; inst[n * 4 + 2] = b.z; inst[n * 4 + 3] = b.t > 0 ? k : 1; n++; }
  M4.yprs(_m, 0, 0, 0, time * 1.6, 0.3, 0.2, 1);
  R.drawInst(IM.box, inst, n, _m, { alpha: 0.82 }); R.drawInst(IM.boxCore, inst, n, _m, {});
  n = 0; for (const cn of T.coins) { if (cn.t > 0) continue; inst[n * 4] = cn.x; inst[n * 4 + 1] = cn.y + Math.sin(time * 3 + cn.i) * 0.1; inst[n * 4 + 2] = cn.z; inst[n * 4 + 3] = 1; n++; }
  M4.yprs(_m, 0, 0, 0, time * 3, 0, 0, 1); R.drawInst(IM.coin, inst, n, _m, { spec: 0.8 });
  // luces de salida
  if (T.lightPos && (G.state === 'count' || G.state === 'intro' || (G.state === 'race' && G.time < 2))) {
    const lit = G.state === 'count' ? Math.floor(G.stateT) + 1 : G.state === 'race' ? 4 : 0;
    T.lightPos.forEach((p, i) => { M4.basis(_m, p[0], p[1], p[2], 1, 0, 0, 0, 1, 0, 0, 0, 1, 0.55); const on = lit === 4 ? [0.3, 1, 0.4, 1] : i < lit ? [1, 0.25, 0.2, 1] : [0.25, 0.2, 0.2, 1]; R.draw(IM.light, _m, { tint: on }); });
  }
  // peligros
  if (G.hazards) for (const hz of G.hazards) drawHazard(hz, time);
  // karts
  for (const k of G.karts) drawKart(k, time);
  if (G.ghost) drawGhost(time);
  // proyectiles
  for (const p of G.projs) {
    let mesh = IM[p.type], s = 1, yaw = p.yaw, y = p.y, spin = 0;
    if (p.type === 'medusa' || p.type === 'falso') { s = 1.0; spin = p.type === 'falso' ? time * 1.6 : Math.sin(time * 3) * 0.2; y = p.y + (p.type === 'falso' ? 1.0 : 0) + Math.sin(time * 4 + p.x) * 0.05; }
    if (p.type === 'bola') spin = p.t * 10;
    if (p.type === 'bomba') s = 1.1;
    M4.yprs(_m, p.x, y, p.z, yaw + spin, p.type === 'bola' ? p.t * 8 : 0, 0, s); R.draw(mesh, _m, { spec: 0.6, alpha: p.type === 'falso' ? 0.85 : 1 });
    if (p.type !== 'avispon') drawShadow(p.x, p.type === 'falso' || p.air ? groundYAt(p.x, p.z, p.ti) : p.y, p.z, 0.7);
  }
  // ondas de caracola
  for (const r of G.rings) { const k = r.t / 0.6; M4.basis(_m, r.x, r.y, r.z, 1, 0, 0, 0, 1, 0, 0, 0, 1, 1 + k * 11); R.draw(IM.ring, _m, { alpha: 1 - k, add: true, noCull: true }); }
  // particulas
  const A = [], B = []; for (const p of G.parts) (p.add ? B : A).push(p);
  R.points(A, A.length, false); R.points(B, B.length, true);
}
function normalize3(v) { const l = Math.hypot(v[0], v[1], v[2]); return [v[0] / l, v[1] / l, v[2] / l]; }
function groundYAt(x, z, hint) { const T = GAME.T; const o = T.project(x, z, hint); return T.surfY(o.i, o.f, clamp(o.d, -T.HW - 6, T.HW + 6)); }
function drawShadow(x, y, z, r) { M4.basis(_m3, x, y + 0.04, z, r, 0, 0, 0, 1, 0, 0, 0, r, 1); R.draw(GAME.IM.shadow, _m3, { alpha: 0.32, offset: 2 }); }
function drawKart(k, time, ghostA) {
  const G = GAME, T = G.T, IM = G.IM, m = k.model;
  if (k.rescueT > 0) {
    if (k.rescueT > 1.9) return;
    const t = clamp((k.rescueT - 0.1) / 1.2, 0, 1); const lift = t * 10;
    const dy = k.y + 0.1 + lift;
    M4.yprs(_m, k.x, dy + 1.7, k.z, time, 0, 0, 1); R.draw(IM.dron, _m, {});
    M4.yprs(_m, k.x, dy, k.z, k.visYaw, 0, 0, 1); R.draw(m.mesh, _m, { spec: 0.5 });
    return;
  }
  if (k.invT > 0 && k.starT <= 0 && Math.floor(time * 20) % 2 === 0 && k.tumbleT <= 0 && k.spinT <= 0) return;
  // inclinacion segun el suelo
  const fx = Math.sin(k.visYaw), fz = Math.cos(k.visYaw), lx = fz, lz = -fx;
  if (k.grounded && (k.isPlayer || Math.hypot(k.x - G.cam.x, k.z - G.cam.z) < 80)) {
    const o = T.project(k.x, k.z, k.ti); const h = (ax, az) => { const q = T.project(k.x + ax, k.z + az, o.i); return T.surfY(q.i, q.f, clamp(q.d, -T.HW - 7, T.HW + 7)); };
    const hF = h(fx, fz), hB = h(-fx, -fz), hL = h(lx * 0.8, lz * 0.8), hR = h(-lx * 0.8, -lz * 0.8);
    k.pitch = damp(k.pitch, Math.atan2(hB - hF, 2), 12, 1 / 60); k.rollV = damp(k.rollV, Math.atan2(hL - hR, 1.6), 12, 1 / 60);
  } else if (!k.grounded) { k.pitch = damp(k.pitch, -clamp(k.vy * 0.03, -0.3, 0.3), 4, 1 / 60); }
  const bob = k.grounded ? Math.sin(time * 30 + k.ch.id.length) * 0.015 * clamp(k.speed / 10, 0, 1) : 0;
  let yaw = k.visYaw + k.spinVis, pitch = k.pitch, roll = k.rollV - k.steerVis * 0.12 * clamp(k.speed / 15, 0, 1);
  if (k.moto) roll -= (k.drift ? k.drift.dir * 0.35 : k.steerVis * 0.35) * clamp(k.speed / 15, 0, 1);
  if (k.tumbleT > 0) pitch += k.flip;
  if (k.trickT > 0) roll += (1 - k.trickT / 0.45) * TAU * (k.moto ? 0 : 1), pitch -= k.moto ? (1 - k.trickT / 0.45) * 0.6 : 0;
  const sc = k.scale; const sy = k.squishT > 0 ? 0.35 : 1;
  M4.yprs(_m, k.x, k.y + bob, k.z, yaw, pitch, roll, sc);
  if (sy !== 1) { _m[4] *= sy; _m[5] *= sy; _m[6] *= sy; }
  let tint = null;
  if (k.starT > 0) { const c = hsl((time * 2) % 1); tint = [0.6 + c[0], 0.6 + c[1], 0.6 + c[2], 1]; }
  else if (k.inkT > 0) tint = [0.55, 0.5, 0.65, 1];
  if (k.bulletT > 0) { R.draw(IM.torpedo, _m, { spec: 0.8 }); }
  else {
    const camD = Math.hypot(k.x - G.cam.x, k.y + 0.8 - G.cam.y, k.z - G.cam.z); if (!ghostA && !k.isPlayer && camD < 3.6) ghostA = clamp((camD - 1.2) / 2.4, 0.15, 1) * 0.9;
    const op = ghostA ? { alpha: ghostA, tint: k.isPlayer || camD < 3.6 ? tint || undefined : [0.7, 0.85, 1.2, 1], spec: 0.5 } : { spec: 0.55, tint };
    R.draw(m.mesh, _m, op);
    for (const w of m.wheels) {
      const ws = w.s || 1;
      M4.yprs(_m2, w.x, w.y, w.z, w.front ? k.steerVis : 0, -k.wheelRot, 0, ws);
      M4.mul(_m3, _m, _m2); R.draw(m.wheel, _m3, ghostA ? op : { tint });
    }
  }
  // objetos que lleva
  if (!ghostA) {
    if (k.holding && k.item) { const it = k.item.replace('3', ''); const mesh = IM[it === 'guindilla' ? 'medusa' : it] || IM.medusa; M4.yprs(_m2, k.x - fx * 1.9 * sc, k.y + 0.2, k.z - fz * 1.9 * sc, k.visYaw, 0, 0, 0.8); R.draw(mesh, _m2, {}); }
    if (k.orbitN > 0) { const it = k.item === 'bola3' ? IM.bola : IM.misil; for (let q = 0; q < k.orbitN; q++) { const a = time * 4 + q * TAU / 3; M4.yprs(_m2, k.x + Math.cos(a) * 1.8 * sc, k.y + 0.6, k.z + Math.sin(a) * 1.8 * sc, a, 0, 0, 0.7); R.draw(it, _m2, {}); } }
    drawShadow(k.x, k.grounded ? k.y : groundYAt(k.x, k.z, k.ti), k.z, 1.35 * sc);
  }
}
function drawGhost(time) {
  const G = GAME, gh = G.ghost; const d = gh.d; const t = G.time / 0.1; const i = Math.floor(t); if (i * 4 + 7 >= d.length) return;
  const f = t - i; const g = (j, o) => lerp(d[j * 4 + o], d[(j + 1) * 4 + o], f);
  const k = gh.k; k.x = g(i, 0) / 10; k.y = g(i, 1) / 10; k.z = g(i, 2) / 10; k.visYaw = d[i * 4 + 3] / 1000 + angWrap(d[(i + 1) * 4 + 3] / 1000 - d[i * 4 + 3] / 1000) * f; k.grounded = true; k.wheelRot = G.time * 30;
  drawKart(k, time, 0.45);
}
function drawHazard(hz, time) {
  const G = GAME, IM = G.IM; const H = G.hazModels || (G.hazModels = buildHazardModels());
  const m = H[hz.type]; if (!m) return;
  const T = G.T; const i = hz.i; const yaw = Math.atan2(T.TX[i], T.TZ[i]) + (hz.type === 'rodadora' || hz.type === 'bola_nieve' || hz.type === 'tronco' ? 0 : PI / 2 * Math.sign(Math.cos(hz.ph * 0.55)));
  let pitch = 0; if (hz.type === 'rodadora' || hz.type === 'bola_nieve') pitch = hz.ph * 3;
  if (hz.type === 'lava' || hz.type === 'meteoro') { if (hz.up <= 0.1) return; M4.yprs(_m, hz.x, hz.y + 0.6, hz.z, time * 3, time * 2, 0, 1); R.draw(m, _m, {}); if (Math.random() < 0.7) addPart(hz.x, hz.y, hz.z, rand(-1, 1), rand(-2, 0), rand(-1, 1), 0.5, 0.8, hz.type === 'lava' ? 0xff7a1a : 0xb86aff, 1, true); drawShadow(hz.x, hz.y - hz.up, hz.z, 1.5); return; }
  M4.yprs(_m, hz.x, hz.y, hz.z, yaw + (hz.type === 'tronco' ? PI / 2 : 0), pitch, 0, 1); R.draw(m, _m, { spec: 0.3 });
  drawShadow(hz.x, hz.y, hz.z, 1.6);
}
function buildHazardModels() {
  const H = {}; let mb;
  mb = new MB(); mb.sph(TR(0, 0.7, 0, 0, 0, 0, 1.3, 0.75, 1), 0.9, 12, 8, 0xff5a3c); for (const s of [1, -1]) { limb(mb, [0.5 * s, 0.9, 0.5], [0.6 * s, 1.5, 0.6], 0.06, 0xff5a3c); eye(mb, 0.6 * s, 1.6, 0.6, 0.18); mb.sph(TR(1.3 * s, 0.9, 0.6, 0, 0, 0, 1, 0.7, 1.3), 0.4, 8, 6, 0xff4a2a); for (let q = 0; q < 3; q++) limb(mb, [0.9 * s, 0.5, -0.4 + q * 0.35], [1.6 * s, 0, -0.5 + q * 0.4], 0.07, 0xe8412a); } H.cangrejo = R.mesh(mb);
  mb = new MB(); for (let q = 0; q < 9; q++) mb.sph(TR((q % 3 - 1) * 0.45, 1.0 + Math.floor(q / 3) * 0.2, (Math.floor(q / 3) - 1) * 0.5), 0.55, 8, 6, 0xffffff); mb.sph(TR(0, 1.2, 0.95), 0.38, 8, 6, 0x3a3a44); eye(mb, 0.15, 1.3, 1.25, 0.08); eye(mb, -0.15, 1.3, 1.25, 0.08); for (const [x, z] of [[0.4, 0.5], [-0.4, 0.5], [0.4, -0.5], [-0.4, -0.5]]) limb(mb, [x, 0.6, z], [x, 0, z], 0.09, 0x3a3a44); H.oveja = R.mesh(mb);
  mb = new MB(); for (let q = 0; q < 14; q++) { const a = q / 14 * TAU; limb(mb, [Math.cos(a) * 0.3, 1.1 + Math.sin(a) * 0.3, 0], [Math.cos(a) * 1.1, 1.1 + Math.sin(a) * 1.1, Math.sin(q) * 0.4], 0.07, 0xb89a5a); limb(mb, [0, 1.1, Math.cos(a) * 0.3], [Math.sin(q * 2) * 0.5, 1.1 + Math.sin(a) * 1.0, Math.cos(a) * 1.1], 0.06, 0xa88a4a); } H.rodadora = R.mesh(mb);
  mb = new MB(); mb.box(TR(0, 1.0, 0), 1.8, 1.2, 2.6, [0x2a8cff, 0x2a8cff, 0x1a5aa8]); mb.box(TR(0, 2.1, 0), 1.9, 0.1, 2.7, [0xffffff, 0xff5a5a, 0xff5a5a]); for (const [x, z] of [[0.8, 0.9], [-0.8, 0.9], [0.8, -0.9], [-0.8, -0.9]]) mb.cyl(TR(x, 0.35, z, 0, 0, PI / 2), 0.35, 0.35, 0.2, 10, 0x2a2a2a); mb.lit = 0; mb.box(TR(0, 1.3, 1.31), 1.2, 0.5, 0.02, 0xfff0c0); mb.lit = 255; H.carrito = R.mesh(mb);
  mb = new MB(); mb.sph(TR(0, 1.3, 0), 1.3, 12, 9, 0xffffff); mb.sph(TR(0.5, 1.9, 0.6), 0.4, 6, 4, 0xe8f0fa, true); H.bola_nieve = R.mesh(mb);
  mb = new MB(); mb.cyl(TR(0, 0.6, 0, 0, 0, PI / 2), 0.6, 0.6, 5, 10, [0x8a5a34, 0xd8b88a], true, true); H.tronco = R.mesh(mb);
  mb = new MB(); mb.lit = 0; mb.sph(null, 1.0, 8, 6, 0xff6a1a, true); mb.sph(null, 0.7, 6, 4, 0xffd23a, true); H.lava = R.mesh(mb);
  mb = new MB(); mb.sph(null, 1.1, 7, 5, 0x5a4a6a, true); mb.lit = 0; mb.sph(TR(0, 0, -0.6), 0.9, 6, 4, 0xd86aff, true); H.meteoro = R.mesh(mb);
  return H;
}
