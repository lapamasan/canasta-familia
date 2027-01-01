// ===== arranque, guardado, flujo de partida y bucle principal =====
const SAVE_KEY = 'islaturbo_v1';
let SAVE = null;
function defaultSave() {
  return { v: 1, set: { autoGas: true, assist: true, steer: 'drag', tiltInv: false, shake: true, music: 0.7, sfx: 0.85, sens: 1, quality: 'alta', vibr: true }, unl: {}, cups: {}, tt: {}, sel: { ch: 0, bd: 0, wh: 0, cls: 1 } };
}
function loadGame() {
  let s = null; try { s = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null'); } catch (e) { }
  const d = defaultSave(); if (!s || typeof s !== 'object') return d;
  s.set = Object.assign(d.set, s.set || {}); s.unl = s.unl || {}; s.cups = s.cups || {}; s.tt = s.tt || {}; s.sel = Object.assign(d.sel, s.sel || {});
  return s;
}
function saveGame() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(SAVE)); } catch (e) { } }
function saveSel() { const s = UI.sel; SAVE.sel = { ch: s.ch, bd: s.bd, wh: s.wh, cls: s.cls }; saveGame(); }

// ---------- calidad y resolucion dinamica ----------
const QBASE = { alta: 1, media: 0.8, baja: 0.62 };
const DYN = { k: 1, acc: 0, n: 0, t: 0 };
function applyQuality() { R.scale = (QBASE[SAVE.set.quality] || 1) * DYN.k; R.resize(true); }
function dynRes(dt) {
  if (document.hidden) { DYN.acc = DYN.n = DYN.t = 0; DYN.sq = 0; return; }
  DYN.acc += dt; DYN.sq = (DYN.sq || 0) + dt * dt; DYN.n++; DYN.t += dt;
  if (DYN.t < 2) return;
  const avg = DYN.acc / DYN.n, sd = Math.sqrt(Math.max(0, DYN.sq / DYN.n - avg * avg)); DYN.acc = 0; DYN.n = 0; DYN.t = 0; DYN.sq = 0;
  // un limite fijo de 30 fps (modo ahorro del iPhone) no es culpa de la grafica: no bajar resolucion
  if (avg > 0.03 && avg < 0.037 && sd < 0.003) return;
  let k = DYN.k;
  if (avg > 0.024) k = Math.max(0.7, k - 0.1); else if (avg > 0.019) k = Math.max(0.7, k - 0.05); else if (avg < 0.0135) k = Math.min(1, k + 0.05);
  if (Math.abs(k - DYN.k) > 0.001) { DYN.k = k; applyQuality(); }
}

// ---------- retratos de los pilotos (render 3D a imagen) ----------
const PORTRAITS = {};
function makePortraits() {
  const S = 160; const cv = R.cv; const oW = R.W, oH = R.H;
  if (cv.width < S || cv.height < S) { cv.width = Math.max(cv.width, S); cv.height = Math.max(cv.height, S); }
  R.W = S; R.H = S;
  const e = R.env; const old = JSON.stringify(e);
  e.sun = normalize3([0.5, 0.8, 0.6]); e.sunC = [0.95, 0.92, 0.85]; e.sky = [0.55, 0.6, 0.7]; e.gnd = [0.35, 0.3, 0.3]; e.fogD = 0;
  const m = M4.id();
  for (const ch of CHARS) {
    const mesh = buildCharSolo(ch);
    const bg = hexRGB(ch.kart).map(v => v * 0.55 + 0.25);
    R.setCamera(0.42, 0.98, 1.55, 0, 0.78, 0, 0.62, 0.1, 20);
    R.begin(bg); R.gl.viewport(0, 0, S, S);
    M4.yprs(m, 0, 0, 0, 0.18, 0, 0, 1); R.draw(mesh, m, { spec: 0.5, fog: false });
    const c = R.snapshot(S, S); const x = c.getContext('2d');
    const g = x.createRadialGradient(S / 2, S * 0.45, S * 0.2, S / 2, S / 2, S * 0.75); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(0,0,0,0.35)'); x.fillStyle = g; x.fillRect(0, 0, S, S);
    PORTRAITS[ch.id] = c.toDataURL('image/png');
    R.free(mesh);
  }
  Object.assign(e, JSON.parse(old)); R.W = oW; R.H = oH; R.resize(true);
}

// ---------- escena 3D de los menus ----------
const MENU3D = {
  mode: 'title', ch: null, bd: null, wh: null, rot: 0, switchT: 0,
  set(c, b, w) { this.ch = c; this.bd = b; this.wh = w; }
};
function startDemo(trackIdx) {
  const G = GAME; G.demo = true; G.mode = 'vs'; G.cls = CLASSES[1]; G.itemsMode = 'normal'; G.laps = 99; G.mirror = false;
  setupRace(trackIdx === undefined ? randi(0, 3) : trackIdx, false);
  G.player = G.karts[randi(0, 5)]; G.state = 'race'; G.stateT = 0; G.time = 0;
  for (const k of G.karts) { k.ai.skill = rand(0.75, 1); }
  // que salgan ya en marcha
  for (const k of G.karts) { k.speed = k.vmax * 0.6; k.lap = 1; k.lapStart = 0; }
}

// ---------- preparar carrera ----------
function freeTrack() {
  const T = GAME.T; if (!T) return;
  for (const m of T.meshes) R.free(m); R.free(T.water); R.free(T.sky); R.free(T.planets); if (GAME.podiumMesh) { R.free(GAME.podiumMesh); GAME.podiumMesh = null; }
  GAME.T = null; GAME.hazModels = GAME.hazModels; // modelos de peligros se reutilizan
}
function setupRace(trackIdx, withPlayer) {
  const G = GAME; freeTrack();
  G.trackIdx = trackIdx; const def = TRACKS[trackIdx];
  G.T = buildTrack(def, !!G.mirror);
  G.projs = []; G.parts = []; G.rings = []; G.finishOrder = []; G.shake = 0; G.time = 0; G.stateT = 0; G.resultsShown = false; G.newRecord = false; G.ghost = null; G.paused = false;
  ITEMS_SYS.cool = { avispon: 0, rayo: 0 };
  const karts = [];
  const sel = UI.sel;
  let pch = CHARS[sel.ch];
  if (withPlayer) { const p = makeKart(pch, BODIES[sel.bd], WHEELS[sel.wh], true); karts.push(p); G.player = p; }
  if (G.mode !== 'tt' || !withPlayer) {
    const others = CHARS.filter(c => !withPlayer || c.id !== pch.id);
    const rivals = shuffle(others.slice()).slice(0, 2).map(c => c.id);
    for (const c of others) {
      const bodyPool = BODIES.filter(b => c.cls === 'H' ? b.type !== 'moto' || b.id === 'trueno' : true);
      const k = makeKart(c, pick(bodyPool), pick(WHEELS), false);
      k.ai.skill = rivals.includes(c.id) ? rand(0.93, 1.0) : rand(0.62, 0.9);
      karts.push(k);
    }
  }
  G.karts = karts;
  // orden de salida
  let order;
  if (G.mode === 'gp' && withPlayer && G.gp && G.gp.race > 0) order = karts.slice().sort((a, b) => (G.gp.pts[b.ch.id] || 0) - (G.gp.pts[a.ch.id] || 0));
  else if (withPlayer && G.mode !== 'tt') { order = shuffle(karts.filter(k => !k.isPlayer)); order.splice(G.mode === 'gp' ? 11 : 7, 0, G.player); }
  else order = karts.slice();
  order.forEach((k, i) => { placeOnGrid(k, i); k.place = i + 1; });
  setupHazards();
  G.IM = G.IM || buildItemModels();
  G.cam.yaw = G.karts[0].yaw; G.cam.ly = undefined;
}
function loadRace(trackIdx) {
  const G = GAME; G.demo = false; G.state = 'loading';
  UI.hide(); $('hud').style.display = 'none';
  const L = $('loading'); const def = TRACKS[trackIdx];
  L.innerHTML = `<div class="lt">${def.name}</div><div class="ls">${CUPS[def.cup].icon} ${G.mode === 'gp' ? CUPS[G.cup].name + ' · Carrera ' + (G.gp.race + 1) + ' de 4' : G.mode === 'tt' ? 'Contrarreloj' : 'Carrera libre'} · ${G.cls.name} ${G.cls.cc}</div><div class="spin"></div>`;
  L.classList.add('on');
  AU.engineStop();
  setTimeout(() => {
    setupRace(trackIdx, true);
    const P = G.player;
    if (G.mode === 'tt') {
      P.item = 'guindilla3'; P.itemN = 3;
      const rec = SAVE.tt[G.T.def.id];
      if (rec && rec.ghost && rec.ghost.d && rec.ghost.d.length > 8) {
        const gc = CHARS.find(c => c.id === rec.ghost.ch) || CHARS[0], gb = BODIES.find(b => b.id === rec.ghost.bd) || BODIES[0], gw = WHEELS.find(w => w.id === rec.ghost.wh) || WHEELS[0];
        const gk = makeKart(gc, gb, gw, false); gk.ai = null; G.ghost = { d: rec.ghost.d, k: gk };
      }
      G.ghostRec = { t: 0, d: [Math.round(P.x * 10), Math.round(P.y * 10), Math.round(P.z * 10), Math.round(P.yaw * 1000)] };
    }
    G.state = 'intro'; G.stateT = 0;
    MUS.play(G.T.th.music); AU.engineStart();
    UI.raceHud(); L.classList.remove('on');
    UI.banner(G.T.def.name, 2.6, '#ffffff');
  }, 60);
}
function startGP(cup) { const G = GAME; G.mode = 'gp'; G.cls = CLASSES[UI.sel.cls]; G.mirror = !!G.cls.mirror; G.cup = cup; G.gp = { race: 0, pts: {} }; G.itemsMode = 'normal'; G.laps = 3; loadRace(CUPS[cup].tracks[0]); }
function startVS(t) { const G = GAME; G.mode = 'vs'; G.cls = CLASSES[UI.sel.cls]; G.mirror = !!G.cls.mirror; G.itemsMode = UI.sel.items; G.laps = 3; loadRace(t); }
function startTT(t) { const G = GAME; G.mode = 'tt'; G.cls = CLASSES[2]; G.mirror = false; G.itemsMode = 'none'; G.laps = 3; loadRace(t); }
function restartRace() { const G = GAME; MUS.tempo = 1; if (G.mode === 'gp' && G.gp && G.resultsShown) { /* no repetir puntos */ } loadRace(G.trackIdx); }
function nextGPRace() { const G = GAME; G.gp.race++; loadRace(CUPS[G.cup].tracks[G.gp.race]); }
function quitToMenu(silent) {
  const G = GAME; AU.engineStop(); MUS.tempo = 1; G.paused = false;
  $('hud').style.display = 'none';
  startDemo();
  MUS.play({ bpm: 120, root: 64, mode: 'major', seed: 5 });
  if (!silent) UI.main();
}
function saveTT() {
  const G = GAME, P = G.player, id = G.T.def.id; const rec = SAVE.tt[id];
  if (!rec || P.finishT < rec.best) {
    G.newRecord = true;
    SAVE.tt[id] = { best: P.finishT, laps: P.lapTimes.slice(), ghost: { d: G.ghostRec.d, ch: P.ch.id, bd: P.bd.id, wh: P.wh.id } };
    saveGame();
  }
}
function gpFinal() {
  const G = GAME; const cls = G.cls, cup = CUPS[G.cup];
  const stand = G.karts.map(k => ({ ch: k.ch, k, pts: G.gp.pts[k.ch.id] || 0, isPlayer: k.isPlayer })).sort((a, b) => b.pts - a.pts || (a.isPlayer ? -1 : 1));
  const rank = stand.findIndex(s => s.isPlayer) + 1;
  const before = JSON.stringify(SAVE.unl);
  const had = Object.assign({}, SAVE.unl);
  if (rank <= 3) { const key = cls.id + cup.id; SAVE.cups[key] = Math.min(SAVE.cups[key] || 9, rank); }
  if (rank === 1) {
    SAVE.unl[cup.id] = true;
    if (cls.id === 'dificil' || cls.id === 'espejo') SAVE.unl.dificil = true;
    const won = c => SAVE.cups[c + 'concha'] === 1 && SAVE.cups[c + 'cometa'] === 1;
    if (won('dificil') || won('espejo')) SAVE.unl.oro = true;
  }
  const unlocks = [];
  for (const key in SAVE.unl) if (SAVE.unl[key] && !had[key]) {
    for (const c of CHARS) if (c.lock === key) unlocks.push(c.name);
    for (const b of BODIES) if (b.lock === key) unlocks.push(b.name);
    for (const w of WHEELS) if (w.lock === key) unlocks.push('ruedas ' + w.name.toLowerCase());
    for (const c of CLASSES) if (c.lock === key) unlocks.push('modo ' + c.name);
  }
  saveGame();
  // podio 3D
  const T = G.T; const i = 30 % T.N; const top = stand.slice(0, 3).map(s => s.k);
  const pm = new MB(); const H = [1.3, 0.85, 0.5], D = [0, 3.5, -3.5], C = [0xf2b000, 0xa9b4c4, 0xc0622a];
  const yaw = Math.atan2(T.TX[i], T.TZ[i]);
  G.podium = { i, yaw, items: [] };
  top.forEach((k, r) => {
    const d = D[r]; const x = T.X[i] + T.TZ[i] * d, z = T.Z[i] - T.TX[i] * d, y = T.surfY(i, 0, d);
    pm.box(TR(x, y + H[r] / 2, z, 0, yaw, 0), 3.2, H[r], 3.2, [shadeHex(C[r], 1.1), shadeHex(C[r], 0.72), shadeHex(C[r], 0.5)]);
    Object.assign(k, { x, z, y: y + H[r], yaw: yaw + PI, visYaw: yaw + PI, speed: 0, drift: null, spinT: 0, tumbleT: 0, invT: 0, starT: 0, megaT: 0, shrinkT: 0, bulletT: 0, rescueT: 0, boostT: 0, grounded: true, scale: 1, spinVis: 0, flip: 0, holding: false, orbitN: 0, item: null, ti: i });
    G.podium.items.push({ k, base: y + H[r], r });
  });
  G.podiumMesh = R.mesh(pm);
  G.karts = top; G.projs = []; G.state = 'podium'; G.stateT = 0;
  MUS.play({ bpm: 112, root: 65, mode: 'major', seed: 77 }); AU.play(rank <= 3 ? 'win' : 'lose');
  UI.gpFinal(stand, unlocks);
}

// ---------- ajustes del UI para la demo de fondo ----------
(function () {
  const _play = AU.play.bind(AU); const uiS = { tap: 1, ok: 1, back: 1, wrong: 1, coin: 1, win: 1, lose: 1 };
  AU.play = (n, k) => { if (GAME.demo && !uiS[n]) return; _play(n, k); };
  GAME.banner = function (t, d, c) { if (!this.demo) UI.banner(t, d, c); };
  for (const f of ['flash', 'ink', 'vibrate']) { const o = UI[f].bind(UI); UI[f] = (...a) => { if (!GAME.demo) o(...a); }; }
})();

// ---------- bucle ----------
let lastT = 0, fpsT = 0;
const FIX = 1 / 60;
function frame(ts) {
  requestAnimationFrame(frame);
  const now = ts / 1000; let dt = lastT ? now - lastT : FIX; lastT = now; if (dt > 0.1) dt = 0.1; if (dt <= 0) return;
  const G = GAME;
  if (!G.T) return;
  dynRes(dt);
  const running = !G.paused && G.state !== 'loading';
  if (running && G.state !== 'podium') {
    G.acc += dt; let n = 0;
    while (G.acc >= FIX && n < 5) { raceStep(FIX); G.acc -= FIX; n++; }
    if (n === 5) G.acc = 0;
    for (const k of G.karts) kartFX(k, dt);
    // humo del volcan
    if (G.T.volcanoTop && Math.random() < 0.5) { const v = G.T.volcanoTop; addPart(v[0] + rand(-15, 15), v[1], v[2] + rand(-15, 15), rand(-2, 2), rand(6, 12), rand(-2, 2), rand(5, 8), rand(25, 45), pick([0x3a2a2a, 0x5a4440, 0x2a1e1e]), 0.5, false, -0.5); }
  }
  if (!G.paused) partsStep(dt);
  if (G.state === 'podium') podiumStep(dt); else if (G.demo) demoCam(dt); else updateCamera(dt);
  renderWorld(now);
  if (!G.demo && G.state !== 'loading' && G.state !== 'podium') {
    const P = G.player; if (P) { const on = !G.paused && (G.state === 'race' || G.state === 'count' || G.state === 'finish' || G.state === 'intro'); AU.engineSet(Math.abs(P.speed), P.vmax, P.boostT > 0 || P.bulletT > 0, !!(P.drift && P.grounded), Math.abs(P.d) > G.T.HW + 1.1, !P.grounded, on); }
    if ($('hud').style.display !== 'none') UI.hud(dt);
  }
  if (G.demo && MENU3D.mode === 'kart' && MENU3D.ch) drawTurntable(now);
}
function demoCam(dt) {
  const G = GAME; MENU3D.switchT += dt;
  if (MENU3D.switchT > 14) { MENU3D.switchT = 0; const alive = G.karts.filter(k => k.rescueT <= 0); G.player = pick(alive); G.cam.ly = undefined; }
  updateCamera(dt);
  if (MENU3D.mode === 'title') { const c = G.cam; const P = G.player; const a = G.time * 0.15; c.x = P.x + Math.sin(a) * 14; c.z = P.z + Math.cos(a) * 14; c.y = P.y + 6; c.tx = P.x; c.ty = P.y + 1; c.tz = P.z; if (G.T.hf) c.y = Math.max(c.y, G.T.hT(c.x, c.z) + 2); }
}
function podiumStep(dt) {
  const G = GAME, P = G.podium, c = G.cam, T = G.T; G.stateT += dt; G.time += dt;
  for (const it of P.items) { const k = it.k; const jump = it.r === 0 ? Math.abs(Math.sin(G.stateT * 3.2)) * 0.6 : it.r === 1 ? Math.abs(Math.sin(G.stateT * 2.6 + 1)) * 0.3 : 0; k.y = it.base + jump; k.grounded = true; k.wheelRot += dt * 2; k.visYaw = P.yaw + PI + Math.sin(G.stateT * 1.3 + it.r) * 0.25; if (it.r === 0 && Math.random() < 0.3) addPart(k.x + rand(-2, 2), k.y + 3, k.z + rand(-2, 2), rand(-2, 2), rand(1, 4), rand(-2, 2), 1.5, 0.4, pick([0xffd23a, 0xff5a8a, 0x5ae8ff, 0x7aff9a, 0xffffff]), 1, true, 3); }
  const i = P.i; const cx = T.X[i], cz = T.Z[i], cy = T.Y[i];
  const a = P.yaw + PI + Math.sin(G.stateT * 0.3) * 0.5; const r = 11;
  c.x = cx + Math.sin(a) * r; c.z = cz + Math.cos(a) * r; c.y = cy + 3.4;
  const fx = -Math.sin(a), fz = -Math.cos(a); c.tx = cx - fz * 3.6; c.ty = cy + 1.5; c.tz = cz + fx * 3.6; c.fov = 0.9;
}
const _tm = M4.id(), _tw = M4.id(), _tw2 = M4.id();
function drawTurntable(now) {
  const gl = R.gl, m = kartModel(MENU3D.ch, MENU3D.bd, MENU3D.wh);
  gl.clear(gl.DEPTH_BUFFER_BIT);
  const W = R.W, H = R.H; const vw = Math.round(W * 0.5), vx = W - vw;
  const oW = R.W; R.W = vw; R.setCamera(0, 2.5, 7.4, 0, -0.15, 0, 0.6, 0.3, 60); R.W = oW;
  gl.viewport(vx, 0, vw, H);
  const e = R.env, fog = e.fogD; e.fogD = 0; R._prog = null;
  MENU3D.rot += 0.012;
  M4.yprs(_tm, 0, 0, 0, MENU3D.rot, 0, 0, 1);
  // peana
  const IM = GAME.IM; M4.basis(_tw, 0, 0.01, 0, 2.6, 0, 0, 0, 1, 0, 0, 0, 2.6, 1); R.draw(IM.shadow, _tw, { alpha: 0.45 });
  R.draw(m.mesh, _tm, { spec: 0.55 });
  for (const w of m.wheels) { M4.yprs(_tw2, w.x, w.y, w.z, 0, -now * 2, 0, w.s || 1); M4.mul(_tw, _tm, _tw2); R.draw(m.wheel, _tw, {}); }
  e.fogD = fog; gl.viewport(0, 0, W, H);
}

// ---------- inicio ----------
function boot() {
  SAVE = loadGame();
  const s = SAVE.sel; Object.assign(UI.sel, { ch: clamp(s.ch, 0, CHARS.length - 1), bd: clamp(s.bd, 0, BODIES.length - 1), wh: clamp(s.wh, 0, WHEELS.length - 1), cls: clamp(s.cls, 0, CLASSES.length - 1) });
  const lk = x => x && x.lock && !SAVE.unl[x.lock];
  if (lk(CHARS[UI.sel.ch])) UI.sel.ch = 0; if (lk(BODIES[UI.sel.bd])) UI.sel.bd = 0; if (lk(WHEELS[UI.sel.wh])) UI.sel.wh = 0; if (lk(CLASSES[UI.sel.cls])) UI.sel.cls = 1;
  const cv = $('cv');
  if (!R.init(cv)) { $('loading').innerHTML = '<div class="lt">Tu navegador no puede mostrar 3D</div>'; $('loading').classList.add('on'); return; }
  applyQuality();
  addEventListener('resize', () => R.resize()); addEventListener('orientationchange', () => setTimeout(() => R.resize(), 300));
  INPUT.init();
  const bp = $('bPause'); const doP = e => { e.preventDefault(); AU.play('tap'); UI.pause(); }; bp.addEventListener('touchstart', doP, { passive: false }); bp.addEventListener('click', doP);
  makePortraits();
  GAME.IM = buildItemModels();
  startDemo(0);
  MENU3D.set(CHARS[UI.sel.ch], BODIES[UI.sel.bd], WHEELS[UI.sel.wh]);
  UI.title();
  $('loading').classList.remove('on');
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { if (GAME.state === 'race' || GAME.state === 'count') UI.pause(); if (AU.ctx) AU.ctx.suspend(); }
    else if (AU.ctx) AU.ctx.resume();
  });
  // el primer toque desbloquea el audio en iPhone
  const un = () => { AU.init(); }; addEventListener('touchend', un, { passive: true }); addEventListener('mousedown', un);
  document.addEventListener('gesturestart', e => e.preventDefault());
  document.addEventListener('touchmove', e => { if (!e.target.closest || !e.target.closest('.scroll')) e.preventDefault(); }, { passive: false });
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => { });
  requestAnimationFrame(frame);
}
window.addEventListener('load', boot);
