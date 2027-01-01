// ===== entrada (tactil, teclado, mando) =====
const INPUT = {
  keys: {}, steerT: null, steerX0: 0, steerX: 0, btn: { drift: false, item: false, brake: false, gas: false, look: false }, itemBack: false, itemY0: 0, rightTouch: false,
  tilt: 0, kbSteer: 0, last: null,
  init() {
    addEventListener('keydown', e => { this.keys[e.code] = true; if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault(); if ((e.code === 'Escape' || e.code === 'KeyP') && (GAME.state === 'race' || GAME.state === 'count')) UI.pause(); });
    addEventListener('keyup', e => { this.keys[e.code] = false; });
    addEventListener('blur', () => { this.keys = {}; });
    const zone = document.getElementById('steerZone');
    const onStart = e => { for (const t of e.changedTouches) { if (this.steerT === null) { this.steerT = t.identifier; this.steerX0 = t.clientX; this.steerX = t.clientX; UI.knob(t.clientX, t.clientY, true); } } e.preventDefault(); };
    const onMove = e => { for (const t of e.changedTouches) if (t.identifier === this.steerT) { this.steerX = t.clientX; UI.knobMove(t.clientX); } e.preventDefault(); };
    const onEnd = e => { for (const t of e.changedTouches) if (t.identifier === this.steerT) { this.steerT = null; UI.knob(0, 0, false); } e.preventDefault(); };
    zone.addEventListener('touchstart', onStart, { passive: false }); zone.addEventListener('touchmove', onMove, { passive: false }); zone.addEventListener('touchend', onEnd, { passive: false }); zone.addEventListener('touchcancel', onEnd, { passive: false });
    // raton para probar en ordenador
    zone.addEventListener('mousedown', e => { this.steerT = 'm'; this.steerX0 = e.clientX; this.steerX = e.clientX; UI.knob(e.clientX, e.clientY, true); });
    addEventListener('mousemove', e => { if (this.steerT === 'm') { this.steerX = e.clientX; UI.knobMove(e.clientX); } });
    addEventListener('mouseup', () => { if (this.steerT === 'm') { this.steerT = null; UI.knob(0, 0, false); } });
    const bind = (id, key, extra) => {
      const el = document.getElementById(id);
      const dn = e => { e.preventDefault(); this.btn[key] = true; el.classList.add('on'); if (extra) extra(e, 'down'); };
      const up = e => { e.preventDefault(); if (extra) extra(e, 'up'); this.btn[key] = false; el.classList.remove('on'); };
      el.addEventListener('touchstart', dn, { passive: false }); el.addEventListener('touchend', up, { passive: false }); el.addEventListener('touchcancel', up, { passive: false });
      el.addEventListener('mousedown', dn); el.addEventListener('mouseup', up); el.addEventListener('mouseleave', e => { if (this.btn[key]) up(e); });
      if (key === 'item') el.addEventListener('touchmove', e => { const t = e.changedTouches[0]; this.itemBack = t.clientY - this.itemY0 > 28; this.itemFwd = t.clientY - this.itemY0 < -28; e.preventDefault(); }, { passive: false });
    };
    bind('bDrift', 'drift'); bind('bBrake', 'brake'); bind('bGas', 'gas'); bind('bLook', 'look');
    bind('bItem', 'item', (e, w) => { if (w === 'down') { const t = e.changedTouches ? e.changedTouches[0] : e; this.itemY0 = t.clientY; this.itemBack = false; this.itemFwd = false; } });
    // toque en la mitad derecha = acelerar para la salida turbo
    const rz = document.getElementById('hud');
    rz.addEventListener('touchstart', e => { for (const t of e.touches) if (t.clientX > innerWidth * 0.5) this.rightTouch = true; }, { passive: true });
    rz.addEventListener('touchend', e => { this.rightTouch = [...e.touches].some(t => t.clientX > innerWidth * 0.5); }, { passive: true });
    addEventListener('devicemotion', e => { const g = e.accelerationIncludingGravity; if (!g) return; const ang = (screen.orientation && screen.orientation.angle !== undefined) ? screen.orientation.angle : (window.orientation || 0); const v = ang === 90 ? g.y : ang === -90 || ang === 270 ? -g.y : g.x; this.tilt = clamp(-v / 4.2, -1, 1) * (SAVE.set.tiltInv ? -1 : 1); });
  },
  read() {
    const k = this.keys; const o = this.last || (this.last = {});
    let ks = 0; if (k.ArrowLeft || k.KeyA) ks -= 1; if (k.ArrowRight || k.KeyD) ks += 1;
    this.kbSteer = damp(this.kbSteer, ks, ks ? 9 : 14, 1 / 60);
    let steer = this.kbSteer;
    if (this.steerT !== null) { const dx = this.steerX - this.steerX0; steer = clamp((Math.abs(dx) < 6 ? 0 : dx - Math.sign(dx) * 6) / (52 * (SAVE.set.sens || 1)), -1, 1); }
    else if (SAVE.set.steer === 'tilt' && !ks) steer = Math.abs(this.tilt) < 0.06 ? 0 : this.tilt;
    let gas = (k.ArrowUp || k.KeyW || this.btn.gas) ? 1 : 0, brake = (k.ArrowDown || k.KeyS || this.btn.brake) ? 1 : 0;
    let drift = !!(k.Space || k.ShiftLeft || k.ShiftRight || k.KeyK || this.btn.drift);
    let item = !!(k.KeyX || k.KeyE || k.KeyL || k.Enter || this.btn.item);
    let look = !!(k.KeyC || this.btn.look);
    if (navigator.getGamepads) for (const g of navigator.getGamepads()) { if (!g) continue; const ax = g.axes[0] || 0; if (Math.abs(ax) > 0.15) steer = ax; const B = i => g.buttons[i] && g.buttons[i].pressed; if (B(0)) gas = 1; if (B(1)) brake = 1; if (B(5) || B(7)) drift = true; if (B(4) || B(6)) item = true; if (B(3)) look = true; if (B(9) && !this._gp9 && GAME.state === 'race') UI.pause(); this._gp9 = B(9); }
    o.steer = steer; o.gas = gas; o.brake = brake; o.drift = drift; o.item = item; o.look = look;
    o.back = this.itemBack || ((k.ArrowDown || k.KeyS) && item); o.fwd = this.itemFwd || ((k.ArrowUp || k.KeyW) && item);
    o.gasStart = !!(gas || this.rightTouch || this.btn.drift);
    return o;
  }
};

// ===== interfaz =====
const $ = id => document.getElementById(id);
const UI = {
  screen: null, sel: { ch: 0, bd: 0, wh: 0, cls: 1, cup: 0, track: 0, items: 'normal' }, hudCache: {},
  show(html, cls) { const o = $('menu'); o.className = 'menu ' + (cls || ''); o.innerHTML = html; o.style.display = 'flex'; $('hud').style.display = 'none'; },
  hide() { $('menu').style.display = 'none'; },
  btns(map) { for (const id in map) { const el = $(id); if (el) el.onclick = e => { AU.init(); AU.play('tap'); map[id](e); }; } },
  vibrate(p) { if (SAVE.set.vibr && navigator.vibrate) try { navigator.vibrate(p); } catch (e) { } },
  title() {
    this.screen = 'title'; MENU3D.mode = 'title';
    this.show(`<div class="title"><div class="logo"><span class="l1">ISLA</span><span class="l2">TURBO</span></div><div class="sub">Carreras de karts · 8 circuitos · 12 pilotos</div><button class="big pulse" id="go">▶ Jugar</button></div>`, 'clear');
    this.btns({ go: () => { AU.init(); MUS.play({ bpm: 120, root: 64, mode: 'major', seed: 5 }); this.main(); } });
  },
  main() {
    this.screen = 'main'; MENU3D.mode = 'show';
    const trophies = CLASSES.map(c => CUPS.map(cp => SAVE.cups[c.id + cp.id])).flat().filter(Boolean).length;
    this.show(`<div class="side"><div class="logo small"><span class="l1">ISLA</span><span class="l2">TURBO</span></div>
      <button class="big" id="gp">🏆 Gran Premio</button><button class="big b2" id="vs">🏁 Carrera libre</button><button class="big b3" id="tt">⏱️ Contrarreloj</button>
      <div class="row"><button id="set">⚙️ Ajustes</button><button id="help">❔ Cómo jugar</button></div><div class="tiny">Trofeos: ${trophies} / 8</div></div>`, 'left');
    this.btns({ gp: () => { GAME.mode = 'gp'; this.classSel(); }, vs: () => { GAME.mode = 'vs'; this.classSel(); }, tt: () => { GAME.mode = 'tt'; this.sel.cls = 2; this.charSel(); }, set: () => this.settings(() => this.main()), help: () => this.help() });
  },
  help() {
    this.show(`<div class="card wide"><h2>Cómo jugar</h2><div class="cols2">
      <div><p><b>Girar:</b> arrastra el dedo en la mitad izquierda (o inclina el móvil, en Ajustes).</p><p><b>Acelerar:</b> el kart acelera solo. Frena con <b>⏪</b>.</p><p><b>Derrape:</b> mantén <b>DERRAPE</b> mientras giras. Las chispas cambian de <span style="color:#5ab4ff">azul</span> a <span style="color:#ffa020">naranja</span> y a <span style="color:#d860ff">morado</span>: suelta para un miniturbo.</p><p><b>Salida turbo:</b> toca la pantalla justo cuando sale el <b>2</b>.</p></div>
      <div><p><b>Objetos:</b> pasa por los orbes de colores. Toca <b>OBJETO</b> para usarlo; desliza hacia abajo para lanzarlo hacia atrás. Mantén pulsado para llevarlo detrás como escudo.</p><p>Si vas delante te tocarán objetos de defensa; si vas detrás, los más potentes.</p><p><b>Rampas:</b> pulsa DERRAPE al saltar para hacer un truco y ganar turbo.</p><p><b>Tuercas:</b> cada una te da un poco más de velocidad (máx. 10).</p></div></div>
      <button class="big" id="ok">Entendido</button></div>`);
    this.btns({ ok: () => this.main() });
  },
  classSel() {
    this.screen = 'class'; MENU3D.mode = 'show';
    const h = CLASSES.map((c, i) => { const lk = c.lock && !SAVE.unl[c.lock]; return `<button class="opt ${lk ? 'locked' : ''}" data-i="${i}"><b>${c.name}</b><span>${c.cc}</span>${lk ? '<em>🔒 Gana una copa en Difícil</em>' : ''}</button>`; }).join('');
    this.show(`<div class="card"><h2>${GAME.mode === 'gp' ? 'Gran Premio' : 'Carrera libre'} · Dificultad</h2><div class="grid4">${h}</div><button id="bk" class="ghost">← Volver</button></div>`);
    document.querySelectorAll('.opt').forEach(b => b.onclick = () => { AU.init(); if (b.classList.contains('locked')) { AU.play('wrong'); return; } AU.play('ok'); this.sel.cls = +b.dataset.i; this.charSel(); });
    this.btns({ bk: () => this.main() });
  },
  charSel() {
    this.screen = 'char'; MENU3D.mode = 'kart';
    const h = CHARS.map((c, i) => { const lk = c.lock && !SAVE.unl[c.lock]; return `<button class="ch ${i === this.sel.ch ? 'sel' : ''} ${lk ? 'locked' : ''}" data-i="${i}" style="--c:${cssHex(c.kart)}"><img src="${PORTRAITS[c.id] || ''}" alt=""><span>${lk ? '🔒' : c.name}</span></button>`; }).join('');
    this.show(`<div class="pick"><div class="pl"><h2>Elige piloto</h2><div class="chgrid">${h}</div><div class="row"><button id="bk" class="ghost">← Volver</button><button id="ok" class="big">Siguiente ▶</button></div></div><div class="pr"><div id="chInfo"></div></div></div>`, 'pickbg');
    const upd = () => { const c = CHARS[this.sel.ch]; MENU3D.set(c, BODIES[this.sel.bd], WHEELS[this.sel.wh]); $('chInfo').innerHTML = `<div class="nm">${c.name}</div><div class="tg">${c.tag} · <b class="cls${c.cls}">${CLS[c.cls].name}</b></div>${this.statBars(combStats(c, BODIES[this.sel.bd], WHEELS[this.sel.wh]))}`; };
    document.querySelectorAll('.ch').forEach(b => b.onclick = () => { AU.init(); if (b.classList.contains('locked')) { AU.play('wrong'); const c = CHARS[+b.dataset.i]; this.toast(`Desbloquea a ${c.name}: ${UNLOCK_TXT[c.lock]}`); return; } AU.play('tap'); this.sel.ch = +b.dataset.i; document.querySelectorAll('.ch').forEach(x => x.classList.toggle('sel', x === b)); upd(); });
    this.btns({ bk: () => GAME.mode === 'tt' ? this.main() : this.classSel(), ok: () => { AU.play('ok'); this.kartSel(); } });
    upd();
  },
  statBars(s) { return '<div class="stats">' + STAT_NAMES.map(([k, n]) => `<div class="st"><span>${n}</span><i><b style="width:${s[k] * 10}%"></b></i></div>`).join('') + '</div>'; },
  kartSel() {
    this.screen = 'kart'; MENU3D.mode = 'kart';
    const types = [['kart', 'Karts'], ['moto', 'Motos'], ['quad', 'Quads']];
    const body = BODIES.map((b, i) => { const lk = b.lock && !SAVE.unl[b.lock]; return `<button class="chip bd ${i === this.sel.bd ? 'sel' : ''} ${lk ? 'locked' : ''}" data-i="${i}">${lk ? '🔒 ' : ''}${b.name}<small>${types.find(t => t[0] === b.type)[1].slice(0, -1)}</small></button>`; }).join('');
    const wh = WHEELS.map((w, i) => { const lk = w.lock && !SAVE.unl[w.lock]; return `<button class="chip wh ${i === this.sel.wh ? 'sel' : ''} ${lk ? 'locked' : ''}" data-i="${i}">${lk ? '🔒 ' : ''}${w.name}</button>`; }).join('');
    this.show(`<div class="pick"><div class="pl"><h2>Vehículo</h2><div class="lbl">Carrocería</div><div class="chips">${body}</div><div class="lbl">Ruedas</div><div class="chips">${wh}</div><div class="row"><button id="bk" class="ghost">← Volver</button><button id="ok" class="big">¡Listo! ▶</button></div></div><div class="pr"><div id="chInfo"></div></div></div>`, 'pickbg');
    const upd = () => { const c = CHARS[this.sel.ch], b = BODIES[this.sel.bd], w = WHEELS[this.sel.wh]; MENU3D.set(c, b, w); $('chInfo').innerHTML = `<div class="nm">${b.name}</div><div class="tg">${c.name} · ruedas ${w.name.toLowerCase()}</div>${this.statBars(combStats(c, b, w))}`; };
    const hook = (cls, key) => document.querySelectorAll('.' + cls).forEach(b => b.onclick = () => { AU.init(); if (b.classList.contains('locked')) { AU.play('wrong'); const it = (key === 'bd' ? BODIES : WHEELS)[+b.dataset.i]; this.toast(`Se desbloquea: ${UNLOCK_TXT[it.lock]}`); return; } AU.play('tap'); this.sel[key] = +b.dataset.i; document.querySelectorAll('.' + cls).forEach(x => x.classList.toggle('sel', x === b)); upd(); });
    hook('bd', 'bd'); hook('wh', 'wh');
    this.btns({ bk: () => this.charSel(), ok: () => { saveSel(); if (GAME.mode === 'gp') this.cupSel(); else this.trackSel(); } });
    upd();
  },
  cupSel() {
    this.screen = 'cup'; MENU3D.mode = 'show'; const cls = CLASSES[this.sel.cls];
    const h = CUPS.map((c, i) => { const tr = SAVE.cups[cls.id + c.id]; return `<button class="cup" data-i="${i}"><div class="ci">${c.icon}</div><b>${c.name}</b><div class="tl">${c.tracks.map(t => TRACKS[t].name).join('<br>')}</div><div class="tro">${tr ? ['', '🥇', '🥈', '🥉'][tr] : '—'}</div></button>`; }).join('');
    this.show(`<div class="card"><h2>Elige copa · ${cls.name} ${cls.cc}</h2><div class="cups">${h}</div><button id="bk" class="ghost">← Volver</button></div>`);
    document.querySelectorAll('.cup').forEach(b => b.onclick = () => { AU.init(); AU.play('ok'); startGP(+b.dataset.i); });
    this.btns({ bk: () => this.kartSel() });
  },
  trackSel() {
    this.screen = 'track'; MENU3D.mode = 'show'; const tt = GAME.mode === 'tt';
    const h = TRACKS.map((t, i) => { const rec = SAVE.tt[t.id]; return `<button class="trk th-${t.theme}" data-i="${i}"><b>${t.name}</b><span>${CUPS[t.cup].icon} ${CUPS[t.cup].name}</span>${tt ? `<em>${rec ? '⏱ ' + fmtTime(rec.best) : 'Sin récord'}</em>` : ''}</button>`; }).join('');
    const itemsRow = tt ? '' : `<div class="row small"><span>Objetos:</span>${[['normal', 'Normales'], ['locos', 'Locos'], ['none', 'Sin objetos']].map(([k, n]) => `<button class="chip it ${this.sel.items === k ? 'sel' : ''}" data-k="${k}">${n}</button>`).join('')}</div>`;
    this.show(`<div class="card wide"><h2>${tt ? 'Contrarreloj' : 'Carrera libre'} · Elige circuito</h2><div class="trks">${h}</div>${itemsRow}<button id="bk" class="ghost">← Volver</button></div>`);
    document.querySelectorAll('.trk').forEach(b => b.onclick = () => { AU.init(); AU.play('ok'); this.sel.track = +b.dataset.i; tt ? startTT(this.sel.track) : startVS(this.sel.track); });
    document.querySelectorAll('.it').forEach(b => b.onclick = () => { AU.play('tap'); this.sel.items = b.dataset.k; document.querySelectorAll('.it').forEach(x => x.classList.toggle('sel', x === b)); });
    this.btns({ bk: () => this.kartSel() });
  },
  settings(back) {
    this.screen = 'settings'; if (GAME.demo) MENU3D.mode = 'show'; const s = SAVE.set;
    const sw = (id, on, txt) => `<button class="tog ${on ? 'on' : ''}" id="${id}"><i></i>${txt}</button>`;
    this.show(`<div class="card wide"><h2>Ajustes</h2><div class="cols2">
      <div>${sw('sGas', s.autoGas, 'Acelerar solo')}${sw('sAssist', s.assist, 'Ayuda al volante')}${sw('sTilt', s.steer === 'tilt', 'Girar inclinando el móvil')}${sw('sInv', s.tiltInv, 'Invertir inclinación')}${sw('sShake', s.shake, 'Temblor de cámara')}</div>
      <div><label>Música <input type="range" id="sMus" min="0" max="1" step="0.1" value="${s.music}"></label><label>Efectos <input type="range" id="sSfx" min="0" max="1" step="0.1" value="${s.sfx}"></label><label>Sensibilidad del giro <input type="range" id="sSens" min="0.6" max="1.6" step="0.1" value="${s.sens || 1}"></label>
      <div class="row small"><span>Gráficos:</span>${[['alta', 'Altos'], ['media', 'Medios'], ['baja', 'Bajos']].map(([k, n]) => `<button class="chip q ${s.quality === k ? 'sel' : ''}" data-k="${k}">${n}</button>`).join('')}</div></div></div>
      <button class="big" id="ok">Hecho</button></div>`);
    const tg = (id, fn) => { $(id).onclick = () => { AU.init(); AU.play('tap'); fn(); $(id).classList.toggle('on'); saveGame(); }; };
    tg('sGas', () => s.autoGas = !s.autoGas); tg('sAssist', () => s.assist = !s.assist); tg('sShake', () => s.shake = !s.shake); tg('sInv', () => s.tiltInv = !s.tiltInv);
    tg('sTilt', () => { s.steer = s.steer === 'tilt' ? 'drag' : 'tilt'; if (s.steer === 'tilt' && window.DeviceMotionEvent && DeviceMotionEvent.requestPermission) DeviceMotionEvent.requestPermission().catch(() => { }); });
    $('sMus').oninput = e => { s.music = +e.target.value; AU.apply(); saveGame(); }; $('sSfx').oninput = e => { s.sfx = +e.target.value; AU.apply(); AU.play('coin'); saveGame(); }; $('sSens').oninput = e => { s.sens = +e.target.value; saveGame(); };
    document.querySelectorAll('.q').forEach(b => b.onclick = () => { AU.play('tap'); s.quality = b.dataset.k; applyQuality(); document.querySelectorAll('.q').forEach(x => x.classList.toggle('sel', x === b)); saveGame(); });
    this.btns({ ok: back });
  },
  toast(t) { const el = $('toast'); el.textContent = t; el.classList.add('on'); clearTimeout(this._tt); this._tt = setTimeout(() => el.classList.remove('on'), 2200); },
  // ---------- HUD ----------
  raceHud() {
    this.hide(); $('hud').style.display = 'block'; this.hudCache = {};
    $('bGas').style.display = SAVE.set.autoGas ? 'none' : 'flex';
    $('steerZone').style.display = 'block';
    this.drawMapBase();
  },
  count(n) { const el = $('count'); el.textContent = n > 0 ? n : '¡YA!'; el.className = 'count on c' + n; clearTimeout(this._ct); this._ct = setTimeout(() => { el.className = 'count'; }, n > 0 ? 800 : 900); },
  banner(t, d, c) { const el = $('banner'); el.textContent = t; el.style.color = c || '#fff'; el.classList.remove('on'); void el.offsetWidth; el.classList.add('on'); clearTimeout(this._bt); this._bt = setTimeout(() => el.classList.remove('on'), (d || 1.5) * 1000); },
  flash() { const el = $('flash'); el.classList.remove('on'); void el.offsetWidth; el.classList.add('on'); },
  ink() { const el = $('ink'); el.innerHTML = ''; for (let i = 0; i < 7; i++) { const d = document.createElement('i'); d.style.left = rand(5, 85) + '%'; d.style.top = rand(5, 75) + '%'; d.style.width = d.style.height = rand(70, 170) + 'px'; el.appendChild(d); } el.classList.add('on'); clearTimeout(this._it); this._it = setTimeout(() => el.classList.remove('on'), 4000); },
  hitMark(k) { },
  knob(x, y, on) { const el = $('knob'); if (!on) { el.style.display = 'none'; return; } el.style.display = 'block'; el.style.left = x + 'px'; el.style.top = y + 'px'; this._kx = x; $('knobDot').style.transform = 'translateX(0px)'; },
  knobMove(x) { $('knobDot').style.transform = `translateX(${clamp(x - this._kx, -52, 52)}px)`; },
  drawMapBase() {
    const T = GAME.T; const c = document.createElement('canvas'); const S = 150 * 2; c.width = c.height = S; const x = c.getContext('2d');
    let minx = 1e9, maxx = -1e9, minz = 1e9, maxz = -1e9; for (let i = 0; i < T.N; i += 4) { minx = Math.min(minx, T.X[i]); maxx = Math.max(maxx, T.X[i]); minz = Math.min(minz, T.Z[i]); maxz = Math.max(maxz, T.Z[i]); }
    const sc = (S - 30) / Math.max(maxx - minx, maxz - minz); const ox = (S - (maxx - minx) * sc) / 2, oz = (S - (maxz - minz) * sc) / 2;
    this.map = { sc, ox, oz, minx, maxz, S };
    const P = i => [ox + (maxx - T.X[i]) * sc, oz + (maxz - T.Z[i]) * sc];
    x.lineJoin = 'round'; x.lineCap = 'round';
    for (const [w, col] of [[16, 'rgba(0,0,0,0.45)'], [10, '#f4f4f8'], [6, '#5a5f70']]) { x.beginPath(); for (let i = 0; i <= T.N; i += 3) { const p = P(i % T.N); i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1]); } x.closePath(); x.strokeStyle = col; x.lineWidth = w; x.stroke(); }
    const p0 = P(0); x.fillStyle = '#fff'; x.fillRect(p0[0] - 6, p0[1] - 6, 12, 12); x.fillStyle = '#111'; x.fillRect(p0[0] - 6, p0[1] - 6, 6, 6); x.fillRect(p0[0], p0[1], 6, 6);
    this.mapBase = c; this.mapP = P;
  },
  hud(dt) {
    const G = GAME, P = G.player, C = this.hudCache; if (!P) return;
    const set = (id, v, prop) => { if (C[id] !== v) { C[id] = v; const el = $(id); if (prop === 'html') el.innerHTML = v; else if (prop) el.style[prop] = v; else el.textContent = v; } };
    const pl = P.place; set('pos', pl + '', null); set('posS', 'º');
    if (C.posCls !== pl) { C.posCls = pl; $('posBox').className = 'posbox ' + (['', 'p1', 'p2', 'p3'][pl] || ''); }
    set('lap', `${Math.min(Math.max(P.lap, 1), G.laps)}/${G.laps}`);
    set('time', fmtTime(G.state === 'race' || G.state === 'finish' ? (P.finished ? P.finishT : G.time) : 0));
    set('coins', P.coins + '');
    // objeto
    let icon = '', n = '';
    if (P.roll > 0) { const ks = Object.keys(ITEMS); icon = ITEMS[ks[Math.floor(G.time * 14) % ks.length]].icon; if (Math.floor(G.time * 14) !== this._lastTick) { this._lastTick = Math.floor(G.time * 14); AU.play('tick'); } }
    else if (P.item) { icon = ITEMS[P.item].icon; n = P.itemN > 1 ? '×' + P.itemN : ''; if (P.item === 'oro') n = P.oroT > 0 ? Math.ceil(P.oroT) + 's' : ''; }
    set('itemIcon', icon); set('itemN', n);
    if (C.itemOn !== !!(P.item && P.roll <= 0)) { C.itemOn = !!(P.item && P.roll <= 0); $('bItem').classList.toggle('ready', C.itemOn); $('itemSlot').classList.toggle('ready', C.itemOn); }
    set('bItemIcon', P.item && P.roll <= 0 ? ITEMS[P.item].icon : '');
    // sentido contrario
    const wr = P.wrongT > 1.2 && G.state === 'race'; if (C.wr !== wr) { C.wr = wr; $('wrong').classList.toggle('on', wr); }
    // velocidad (rayas)
    const sp = (P.boostT > 0 || P.bulletT > 0) && G.state === 'race'; if (C.sp !== sp) { C.sp = sp; $('speedfx').classList.toggle('on', sp); }
    // minimapa
    const cv = $('map'); const x = cv.getContext('2d'); if (cv.width !== 300 || cv.height !== 300) { cv.width = 300; cv.height = 300; }
    x.clearRect(0, 0, 300, 300); x.drawImage(this.mapBase, 0, 0);
    const m = this.map; const mp = (k) => [m.ox + (m.maxz * 0 + 0) + 0, 0];
    const order = G.karts.slice().sort((a, b) => (a.isPlayer ? 1 : 0) - (b.isPlayer ? 1 : 0));
    for (const k of order) { const px = m.ox + (m.minx + (m.S - 2 * m.ox) / m.sc - k.x) * m.sc, pz = m.oz + (m.maxz - k.z) * m.sc; x.beginPath(); x.arc(px, pz, k.isPlayer ? 11 : 8, 0, TAU); x.fillStyle = cssHex(k.ch.kart); x.fill(); x.lineWidth = k.isPlayer ? 4 : 2.5; x.strokeStyle = k.isPlayer ? '#fff' : 'rgba(0,0,0,0.6)'; x.stroke(); }
    for (const p of G.projs) if (p.type === 'avispon') { const px = m.ox + (m.minx + (m.S - 2 * m.ox) / m.sc - p.x) * m.sc, pz = m.oz + (m.maxz - p.z) * m.sc; x.font = '28px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('🐝', px, pz); }
  },
  finish(pl) { $('steerZone').style.display = 'none'; INPUT.steerT = null; this.knob(0, 0, false); const el = $('count'); if (GAME.mode === 'tt') { el.textContent = fmtTime(GAME.player.finishT); el.className = 'count on fin top'; clearTimeout(this._ct); this._ct = setTimeout(() => el.className = 'count', 3500); this.banner(GAME.newRecord ? '¡Nuevo récord!' : '¡Meta!', 3, '#ffd23a'); return; } el.textContent = pl + 'º'; el.className = 'count on fin' + (pl <= 3 ? ' top' : ''); clearTimeout(this._ct); this._ct = setTimeout(() => el.className = 'count', 3500); this.banner(pl === 1 ? '¡Has ganado!' : pl <= 3 ? '¡Al podio!' : '¡Meta!', 3, pl <= 3 ? '#ffd23a' : '#fff'); },
  pause() {
    if (GAME.demo || (GAME.state !== 'race' && GAME.state !== 'count')) return; GAME.paused = true; MUS.muted = true; AU.engineSet(0, 1, 0, 0, 0, 0, false);
    this.show(`<div class="card"><h2>Pausa</h2><button class="big" id="cont">▶ Continuar</button><button id="rst">↻ Reiniciar carrera</button><button id="set">⚙️ Ajustes</button><button id="quit" class="ghost">Salir al menú</button></div>`, 'dim');
    $('hud').style.display = 'block';
    this.btns({ cont: () => this.resume(), rst: () => { GAME.paused = false; MUS.muted = false; restartRace(); }, set: () => this.settings(() => this.pause2()), quit: () => { GAME.paused = false; MUS.muted = false; quitToMenu(); } });
  },
  pause2() { GAME.state = GAME.state; this.pause(); },
  resume() { GAME.paused = false; MUS.muted = false; this.hide(); $('hud').style.display = 'block'; $('bGas').style.display = SAVE.set.autoGas ? 'none' : 'flex'; },
  results() {
    const G = GAME; const tt = G.mode === 'tt', gp = G.mode === 'gp';
    AU.engineStop();
    let rows = '';
    if (tt) {
      const P = G.player; const rec = SAVE.tt[G.T.def.id];
      rows = `<div class="ttres"><div>Tiempo total <b>${fmtTime(P.finishT)}</b></div>${P.lapTimes.map((t, i) => `<div>Vuelta ${i + 1} <b>${fmtTime(t)}</b></div>`).join('')}<div class="rec">${G.newRecord ? '🎉 ¡Nuevo récord!' : 'Récord: ' + fmtTime(rec && rec.best)}</div></div>`;
    } else {
      if (gp) { G.finishOrder.forEach((k, i) => { G.gp.pts[k.ch.id] = (G.gp.pts[k.ch.id] || 0) + POINTS[i]; }); }
      rows = '<div class="res">' + G.finishOrder.map((k, i) => `<div class="rr ${k.isPlayer ? 'me' : ''}"><span class="rp">${i + 1}</span><img src="${PORTRAITS[k.ch.id]}"><span class="rn">${k.ch.name}</span><span class="rt">${i === 0 ? fmtTime(k.finishT) : '+' + (k.finishT - G.finishOrder[0].finishT).toFixed(2)}</span>${gp ? `<span class="rpt">+${POINTS[i]}</span><span class="rtot">${G.gp.pts[k.ch.id]}</span>` : ''}</div>`).join('') + '</div>';
    }
    const last = gp && G.gp.race >= 3;
    const btn = gp ? (last ? `<button class="big" id="nx">🏆 Ver podio</button>` : `<button class="big" id="nx">Siguiente carrera ▶</button>`) : `<button class="big" id="rp">↻ Repetir</button><button id="ot">Otro circuito</button>`;
    this.show(`<div class="card wide results"><h2>${gp ? CUPS[G.cup].name + ' · Carrera ' + (G.gp.race + 1) + '/4' : G.T.def.name}</h2>${rows}<div class="row">${btn}<button id="mn" class="ghost">Menú</button></div></div>`, 'dim');
    $('hud').style.display = 'none';
    this.btns({ nx: () => last ? gpFinal() : nextGPRace(), rp: () => restartRace(), ot: () => { quitToMenu(true); this.trackSel(); }, mn: () => quitToMenu() });
  },
  gpFinal(stand, unlocks) {
    const G = GAME; const me = stand.findIndex(s => s.isPlayer) + 1;
    const rows = stand.slice(0, 12).map((s, i) => `<div class="rr ${s.isPlayer ? 'me' : ''}"><span class="rp">${i + 1}</span><img src="${PORTRAITS[s.ch.id]}"><span class="rn">${s.ch.name}</span><span class="rtot">${s.pts} pts</span></div>`).join('');
    const title = me === 1 ? '¡Campeón de la ' + CUPS[G.cup].name + '!' : me <= 3 ? '¡Podio en la ' + CUPS[G.cup].name + '!' : CUPS[G.cup].name + ' terminada';
    this.show(`<div class="podium"><div class="ptitle">${me <= 3 ? ['', '🥇', '🥈', '🥉'][me] : '🏁'} ${title}</div><div class="card wide results"><div class="res">${rows}</div>${unlocks.length ? `<div class="unl">🎁 ¡Desbloqueado! ${unlocks.join(' · ')}</div>` : ''}<div class="row"><button class="big" id="mn">Menú principal</button></div></div></div>`, 'podiumbg');
    this.btns({ mn: () => quitToMenu() });
  }
};
const UNLOCK_TXT = { concha: 'gana la Copa Concha', cometa: 'gana la Copa Cometa', dificil: 'gana una copa en Difícil', oro: 'gana las dos copas en Difícil' };
