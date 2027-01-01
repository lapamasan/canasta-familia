// ===== CIEN MAREAS — interfaz (HUD en canvas + menús DOM) =====
let SAFE = { l: 0, r: 0, t: 0, b: 0 };
const $ = id => document.getElementById(id);
function readSafe() { const d = $('safe'); if (!d) return; const cs = getComputedStyle(d); SAFE = { l: parseFloat(cs.paddingLeft) || 0, r: parseFloat(cs.paddingRight) || 0, t: parseFloat(cs.paddingTop) || 0, b: parseFloat(cs.paddingBottom) || 0 }; }
function saveCur() { const s = loadSave() || {}; s.cur = JSON.parse(JSON.stringify(RUN)); writeSave(s); }
function saveChk() { const s = loadSave() || {}; s.chk = JSON.parse(JSON.stringify(RUN)); s.cur = s.chk; writeSave(s); }
const pad2 = n => (n < 10 ? '0' : '') + n;
const mmss = t => Math.floor(t / 60) + ':' + pad2(Math.floor(t % 60));
function esc(s) { return String(s).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c])); }

// ---------- botones táctiles en canvas ----------
function dashBtn() { const r = Math.min(46, VH * 0.12); return { x: VW - SAFE.r - r - 26, y: VH - SAFE.b - r - 22, r }; }
function pauseBtn() { return { x: VW - SAFE.r - 30, y: SAFE.t + 28, r: 20 }; }

function drawHUD() {
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  const L = SAFE.l + 14, T = SAFE.t + 10;
  ctx.textBaseline = 'middle';
  // vida y barrera
  const bw = Math.min(230, VW * 0.26), bh = 14;
  panel(L - 6, T - 4, bw + 78, 50, 10);
  const hpF = clamp(P.hp / ST.maxHp, 0, 1), barF = ST.maxBar > 0 ? clamp(P.bar / Math.max(1, P.barCap), 0, 1) : 0;
  ctx.fillStyle = 'rgba(0,0,0,0.5)'; rr(L + 30, T + 4, bw, bh, 7); ctx.fill();
  const hg = ctx.createLinearGradient(0, T + 4, 0, T + 4 + bh); hg.addColorStop(0, '#ff8a8a'); hg.addColorStop(1, '#d03a4a'); ctx.fillStyle = hg; rr(L + 30, T + 4, bw * hpF, bh, 7); ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,0.5)'; rr(L + 30, T + 23, bw, 10, 5); ctx.fill();
  const bg2 = ctx.createLinearGradient(0, T + 23, 0, T + 33); bg2.addColorStop(0, '#aef0ff'); bg2.addColorStop(1, '#3a9ad8'); ctx.fillStyle = bg2; rr(L + 30, T + 23, bw * barF, 10, 5); ctx.fill();
  if (P.temp > 0) { ctx.fillStyle = '#ffe27a'; rr(L + 30, T + 23, bw * clamp(P.temp / 30, 0, 1), 4, 2); ctx.fill(); }
  ctx.font = '800 12px Poppins, ui-rounded, system-ui, sans-serif'; ctx.textAlign = 'left'; ctx.fillStyle = '#fff';
  ctx.fillText('♥', L + 10, T + 11); ctx.fillStyle = '#aef0ff'; ctx.fillText('◆', L + 10, T + 28);
  ctx.fillStyle = '#fff'; ctx.font = '800 11px Poppins, ui-rounded, system-ui, sans-serif'; ctx.fillText(Math.ceil(Math.max(0, P.hp)) + '/' + ST.maxHp, L + 36 + bw, T + 11); ctx.fillText(Math.ceil(P.bar) + '', L + 36 + bw, T + 28);
  // arma secundaria
  let y2 = T + 56;
  if (RUN.weapon) { panel(L - 6, y2 - 4, 124, 26, 8); const cd = { 'Gaviota': 1.5, 'Abanico': 3, 'Boyas mina': 4 }[RUN.weapon] * ST.secCd; ctx.fillStyle = 'rgba(255,255,255,0.15)'; rr(L + 2, y2 + 2, 108, 14, 7); ctx.fill(); ctx.fillStyle = '#ffcf5a'; rr(L + 2, y2 + 2, 108 * clamp(P.secT / cd, 0, 1), 14, 7); ctx.fill(); ctx.fillStyle = '#0b2233'; ctx.font = '800 10px Poppins, ui-rounded, system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.fillText(RUN.weapon.toUpperCase(), L + 56, y2 + 9); y2 += 30; }
  // módulos activos (puntos)
  if (RUN.mods.length) { ctx.font = '700 10px Poppins, ui-rounded, system-ui, sans-serif'; ctx.textAlign = 'left'; ctx.fillStyle = 'rgba(200,255,245,0.75)'; ctx.fillText(RUN.mods.map(m => '▸ ' + m).join('   '), L, y2 + 4); }
  // ronda, tiempo, objetivo
  const r = W.r, cx = VW / 2;
  const title = pad2(r.n) + ' · ' + r.name.toUpperCase();
  ctx.textAlign = 'center'; ctx.font = '800 13px Poppins, ui-rounded, system-ui, sans-serif';
  const tw = Math.max(ctx.measureText(title).width + 40, 220);
  panel(cx - tw / 2, T - 4, tw, W.boss ? 60 : 46, 10);
  ctx.fillStyle = '#5ef0d0'; ctx.fillText(title, cx, T + 8);
  ctx.font = '700 11px Poppins, ui-rounded, system-ui, sans-serif'; ctx.fillStyle = '#fff';
  let sub = '';
  if (r.type === 'RESISTENCIA') sub = 'Aguanta ' + mmss(Math.max(0, r.dur - W.t));
  else if (r.type === 'LIMPIEZA') { const left = W.en.filter(e => !e.dead && !e.part && !e.isBoss).length + W.spawnQ.length; sub = 'Oleada ' + Math.max(1, W.waveI) + '/' + r.waves.length + ' · quedan ' + left + ' · ' + mmss(W.t); }
  else if (r.type === 'OBJETIVO' && W.obj) sub = objText(W.obj) + ' · ' + mmss(W.t);
  else if (W.boss) sub = typeLabel(r) + ' · ' + mmss(W.t);
  ctx.fillText(sub, cx, T + 26);
  if (W.boss && !W.boss.dead) { const B = W.boss, w = tw - 24; ctx.fillStyle = 'rgba(0,0,0,0.6)'; rr(cx - w / 2, T + 38, w, 10, 5); ctx.fill(); const g = ctx.createLinearGradient(cx - w / 2, 0, cx + w / 2, 0); g.addColorStop(0, '#ff5a7a'); g.addColorStop(1, '#ffcf5a'); ctx.fillStyle = B.invul ? '#6a8a8a' : g; rr(cx - w / 2, T + 38, w * clamp(B.hp / B.maxHp, 0, 1), 10, 5); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,0.7)'; ctx.fillRect(cx - w / 2 + w * 0.65, T + 38, 2, 10); ctx.fillRect(cx - w / 2 + w * 0.3, T + 38, 2, 10); if (B.weakT > 0) { ctx.fillStyle = '#5ef0d0'; ctx.font = '800 10px Poppins, ui-rounded, system-ui, sans-serif'; ctx.fillText('¡VULNERABLE!', cx, T + 56); } }
  // reto
  ctx.font = '700 10px Poppins, ui-rounded, system-ui, sans-serif'; ctx.fillStyle = 'rgba(255,207,90,0.85)'; ctx.fillText('RETO +15: ' + shortReto(r.rc.txt), cx, T + (W.boss ? 66 : 52) + 4);
  // piezas y pausa
  const pb = pauseBtn();
  panel(pb.x - 110, T - 4, 80, 30, 10); ctx.textAlign = 'right'; ctx.font = '800 13px Poppins, ui-rounded, system-ui, sans-serif'; ctx.fillStyle = '#ffcf5a'; ctx.fillText('⚙ ' + fmt(RUN.piezas), pb.x - 38, T + 11);
  ctx.fillStyle = 'rgba(10,30,45,0.7)'; ctx.beginPath(); ctx.arc(pb.x, pb.y, pb.r, 0, TAU); ctx.fill(); ctx.strokeStyle = 'rgba(94,240,208,0.5)'; ctx.lineWidth = 1.5; ctx.stroke(); ctx.fillStyle = '#fff'; ctx.fillRect(pb.x - 6, pb.y - 7, 4, 14); ctx.fillRect(pb.x + 2, pb.y - 7, 4, 14);
  // botón de impulso
  const db = dashBtn(); const ready = P.charges >= 1 || MODS.freeDash();
  ctx.fillStyle = ready ? 'rgba(94,240,208,0.22)' : 'rgba(40,60,70,0.4)'; ctx.beginPath(); ctx.arc(db.x, db.y, db.r, 0, TAU); ctx.fill();
  ctx.strokeStyle = ready ? '#5ef0d0' : 'rgba(150,170,180,0.5)'; ctx.lineWidth = 3; ctx.stroke();
  if (P.charges < ST.charges) { ctx.strokeStyle = '#d8fff7'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(db.x, db.y, db.r + 5, -Math.PI / 2, -Math.PI / 2 + TAU * P.chargeT / ST.dashRe); ctx.stroke(); }
  ctx.fillStyle = ready ? '#d8fff7' : '#8aa'; ctx.font = '800 12px Poppins, ui-rounded, system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.fillText('IMPULSO', db.x, db.y - 2);
  for (let i = 0; i < ST.charges; i++) { const px = db.x + (i - (ST.charges - 1) / 2) * 14; ctx.fillStyle = i < P.charges ? '#5ef0d0' : 'rgba(255,255,255,0.2)'; ctx.beginPath(); ctx.arc(px, db.y + 14, 4.5, 0, TAU); ctx.fill(); }
  // joystick
  const j = INPUT.joy;
  if (j.active) { ctx.fillStyle = 'rgba(255,255,255,0.08)'; ctx.beginPath(); ctx.arc(j.bx, j.by, 52, 0, TAU); ctx.fill(); ctx.strokeStyle = 'rgba(255,255,255,0.25)'; ctx.lineWidth = 2; ctx.stroke(); const dx = j.x - j.bx, dy = j.y - j.by, l = Math.hypot(dx, dy), m = Math.min(l, 46); ctx.fillStyle = 'rgba(94,240,208,0.55)'; ctx.beginPath(); ctx.arc(j.bx + (l ? dx / l * m : 0), j.by + (l ? dy / l * m : 0), 24, 0, TAU); ctx.fill(); }
  else if (W.t < 6 && touchUI) { ctx.fillStyle = 'rgba(255,255,255,0.07)'; ctx.beginPath(); ctx.arc(L + 90, VH - SAFE.b - 90, 52, 0, TAU); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,0.5)'; ctx.font = '700 11px Poppins, ui-rounded, system-ui, sans-serif'; ctx.fillText('Mueve con el pulgar', L + 90, VH - SAFE.b - 90); }
  // mensajes
  const msgs = W.fx.filter(f => f.k === 'msg');
  msgs.slice(-2).forEach((m, i) => { const k = m.t / m.life; ctx.globalAlpha = k < 0.1 ? k * 10 : k > 0.8 ? (1 - k) * 5 : 1; ctx.font = `900 ${m.big ? 30 : 22}px Poppins, ui-rounded, system-ui, sans-serif`; ctx.textAlign = 'center'; ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(5,12,24,0.85)'; const yy = VH * 0.32 + i * 34; ctx.strokeText(m.s, cx, yy); ctx.fillStyle = m.big ? '#ffcf5a' : '#fff'; ctx.fillText(m.s, cx, yy); ctx.globalAlpha = 1; });
  // cartel inicial de ronda
  if (W.banner) { const b = W.banner, k = b.t / 3.2; const a = k < 0.1 ? k * 10 : k > 0.75 ? (1 - k) * 4 : 1; ctx.globalAlpha = a; const by = VH * 0.27; panel(cx - Math.min(VW * 0.4, 330), by - 34, Math.min(VW * 0.8, 660), 72, 14); ctx.textAlign = 'center'; ctx.font = '900 22px Poppins, ui-rounded, system-ui, sans-serif'; ctx.fillStyle = '#ffcf5a'; ctx.fillText(b.title, cx, by - 10); ctx.font = '600 12px Poppins, ui-rounded, system-ui, sans-serif'; ctx.fillStyle = '#e8fffb'; wrapText(b.sub, cx, by + 14, Math.min(VW * 0.75, 620), 15); ctx.globalAlpha = 1; }
  if (W.bossIntro) { const b = W.bossIntro; if (!W.banner) b.t += STATE === 'play' ? HUD_DT : 0; const k = b.t / 5; if (k >= 1) W.bossIntro = null; else if (!W.banner) { const a = k < 0.08 ? k * 12 : k > 0.8 ? (1 - k) * 5 : 1; ctx.globalAlpha = a; const w = Math.min(VW * 0.62, 560); panel(cx - w / 2, VH - SAFE.b - 96, w, 74, 12); ctx.textAlign = 'center'; ctx.font = '900 12px Poppins, ui-rounded, system-ui, sans-serif'; ctx.fillStyle = '#ff8a8a'; ctx.fillText(b.kind + ' — ' + b.name.toUpperCase(), cx, VH - SAFE.b - 78); ctx.font = '600 12px Poppins, ui-rounded, system-ui, sans-serif'; ctx.fillStyle = '#fff'; wrapText(b.d, cx, VH - SAFE.b - 56, w - 30, 16); ctx.globalAlpha = 1; } }
  // fin de ronda
  if (W.done) { const a = Math.min(1, W.doneT * 2); ctx.globalAlpha = a; ctx.font = '900 34px Poppins, ui-rounded, system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.lineWidth = 6; ctx.strokeStyle = 'rgba(5,12,24,0.9)'; const s = W.bossKilled ? '¡VICTORIA!' : '¡RONDA SUPERADA!'; ctx.strokeText(s, cx, VH * 0.45); ctx.fillStyle = '#5ef0d0'; ctx.fillText(s, cx, VH * 0.45); ctx.font = '800 15px Poppins, ui-rounded, system-ui, sans-serif'; ctx.fillStyle = W.retoOk ? '#ffcf5a' : 'rgba(255,255,255,0.6)'; ctx.fillText(W.retoOk ? '★ Reto conseguido  +15 piezas' : 'Reto no conseguido', cx, VH * 0.45 + 34); ctx.globalAlpha = 1; }
}
let touchUI = ('ontouchstart' in window) || navigator.maxTouchPoints > 0;
function shortReto(s) { return s.length > 70 ? s.slice(0, 68) + '…' : s; }
function objText(o) {
  switch (o.k) {
    case 'carry': return cap(o.label) + ' ' + o.prog + '/' + o.n + (P.carry ? ' · ¡al poste!' : !o.item && o.prog < o.n ? ' · llega en ' + Math.ceil(Math.max(0, o.next - o.t)) + ' s' : ' · recógela');
    case 'zone': return 'Carga ' + Math.floor(o.prog) + '/' + o.need + ' s' + (o.inside ? ' ▲' : ' · entra en el círculo');
    case 'stations': { const nx = o.items.find(s => !s.on && o.t < s.at); const op = o.items.some(s => !s.on && o.t >= s.at); return cap(o.label) + ' ' + o.prog + '/' + o.need + (!op && nx ? ' · se activa en ' + Math.ceil(nx.at - o.t) + ' s' : ''); }
    case 'sequence': return o.wait > 0 ? 'Secuencia en ' + Math.ceil(o.wait) + ' s' : o.show > 0 ? 'Memoriza la secuencia…' : 'Secuencia ' + (o.rep + 1) + '/' + o.reps + ' · paso ' + (o.step + 1) + '/' + o.len;
    case 'collect': return cap(o.label) + ' ' + o.prog + '/' + o.need + (o.retC ? ' · vuelve al centro' : '');
    case 'escort': return cap(o.label) + ' ' + Math.round(100 * o.prog / o.total) + ' %' + (o.blocked ? ' · ¡bloqueado!' : !o.near ? ' · acércate' : '');
  }
  return '';
}
const cap = s => s ? s[0].toUpperCase() + s.slice(1) : s;
function rr(x, y, w, h, r) { ctx.beginPath(); if (w <= 0) { ctx.rect(x, y, 0, h); return; } r = Math.min(r, w / 2, h / 2); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
function panel(x, y, w, h, r) { ctx.fillStyle = 'rgba(6,22,34,0.62)'; rr(x, y, w, h, r); ctx.fill(); ctx.strokeStyle = 'rgba(94,240,208,0.18)'; ctx.lineWidth = 1; ctx.stroke(); }
function wrapText(s, x, y, maxW, lh) { const words = String(s).split(' '); let line = '', yy = y; for (const w of words) { const t = line ? line + ' ' + w : w; if (ctx.measureText(t).width > maxW && line) { ctx.fillText(line, x, yy); line = w; yy += lh; } else line = t; } if (line) ctx.fillText(line, x, yy); }

// ---------- menús ----------
const UI = {
  show(html, cls) { const o = $('ov'); o.className = 'ov ' + (cls || ''); o.innerHTML = html; o.style.display = 'flex'; o.scrollTop = 0; },
  hide() { $('ov').style.display = 'none'; $('ov').innerHTML = ''; },
  title() {
    STATE = 'menu'; MUSIC.mode = 'calm'; W = null;
    const s = loadSave(); const cur = s && s.cur;
    let html = `<div class="title"><div class="logo"><div class="sup">PUERTO BRUMA</div><h1>CIEN <span>MAREAS</span></h1><div class="tag">Vera, la última mecánica del puerto, debe cruzar 10 barrios, recuperar sus lentes y encender el faro antes del alba.</div></div><div class="menu">`;
    if (cur) html += `<button class="big" id="bCont">▶ Continuar · Ronda ${cur.round}${cur.endless ? ' (marea infinita)' : ''}</button>`;
    html += `<button class="${cur ? '' : 'big'}" id="bNew">${cur ? 'Nueva partida' : '▶ Empezar'}</button>`;
    if (META.legacies.length) html += `<button id="bLeg">Inicio alternativo (legados)</button>`;
    html += `<div class="row"><button id="bHow">Cómo jugar</button><button id="bSet">Ajustes</button></div>`;
    html += `<div class="meta">Récord: ronda ${META.best || 0} · Victorias: ${META.wins} · Bajas totales: ${fmt(META.kills)}</div></div></div>`;
    UI.show(html, 'dim');
    if (cur) $('bCont').onclick = () => { SFX.init(); RUN = cur; calcStats(); UI.brief(); };
    $('bNew').onclick = () => { SFX.init(); if (cur && !confirm('¿Empezar una partida nueva? Se perderá la actual.')) return; clearSave(); newRun(); saveChk(); UI.intro(); };
    if (META.legacies.length) $('bLeg').onclick = () => UI.legacyStart();
    $('bHow').onclick = () => UI.how(); $('bSet').onclick = () => UI.settings(() => UI.title());
  },
  intro() {
    UI.show(`<div class="card wide"><h2>Puerto Bruma, medianoche</h2><p>La marea ha traído figuras del fondo. El faro está apagado: sus diez lentes se reparten por los barrios.</p><p>Eres <b>Vera</b>, la última mecánica del puerto. Tu arpón dispara solo. Tú decides dónde estar y cuándo <b>impulsarte</b>.</p><ul><li><b>Pulgar izquierdo:</b> moverte.</li><li><b>Botón IMPULSO</b> o desliza a la derecha: esquivas 4 m, eres invulnerable y dejas una <b>estela de luz</b> que daña y frena.</li><li><b>Toca a un enemigo</b> para fijarlo; toca el suelo para volver al apuntado automático.</li></ul><button class="big" id="bGo">Empezar la primera marea</button></div>`);
    $('bGo').onclick = () => UI.brief();
  },
  how() {
    UI.show(`<div class="card wide"><h2>Cómo jugar</h2><ul>
    <li><b>Mover:</b> pulgar izquierdo (o WASD / flechas).</li>
    <li><b>Arpón:</b> dispara solo al enemigo vulnerable más cercano a 11 m. Toca a un enemigo para fijarlo.</li>
    <li><b>Impulso:</b> botón, deslizar o Espacio. 2 cargas, una cada 4 s. 0,22 s invulnerable.</li>
    <li><b>Estela de luz:</b> dura 3 s, inflige 1,5 P y frena un 35 %. Ignora placas y revela fantasmas.</li>
    <li><b>Barrera:</b> absorbe el daño antes que la vida y se regenera tras 5 s sin golpes.</li>
    <li><b>Tras cada ronda</b> eliges 1 mejora de 3 (A ataque, B supervivencia, C módulo). Máx. 4 módulos activos.</li>
    <li><b>Cada 5 rondas, taller:</b> recuperas 30 de vida, cambias una elección gratis y se guarda la partida. Si caes, vuelves al último taller.</li>
    <li><b>Piezas:</b> compra botiquines, placas de barrera, cambios y balizas de rescate.</li>
    <li>Los <b>avisos</b> (zonas rojas, líneas, anillos) indican siempre el ataque antes de que ocurra.</li></ul>
    <button id="bBack">Volver</button></div>`);
    $('bBack').onclick = () => STATE === 'pause' ? UI.pause() : UI.title();
  },
  settings(back) {
    const row = (k, lbl) => `<label class="tg"><input type="checkbox" id="s_${k}" ${SET[k] ? 'checked' : ''}> ${lbl}</label>`;
    UI.show(`<div class="card"><h2>Ajustes</h2>${row('music', 'Música')}${row('sfx', 'Efectos de sonido')}${row('shake', 'Temblor de pantalla')}${row('vibr', 'Vibración')}<label class="tg">Volumen <input type="range" id="s_vol" min="0" max="1" step="0.05" value="${SET.vol}"></label><label class="tg"><input type="checkbox" id="s_fx" ${SET.fx === 'bajo' ? 'checked' : ''}> Modo ahorro (menos partículas)</label><p class="small">Si no oyes nada en el iPhone, quita el modo silencio.</p><button id="bOk">Listo</button></div>`);
    for (const k of ['music', 'sfx', 'shake', 'vibr']) $('s_' + k).onchange = e => { SET[k] = e.target.checked; SFX.apply(); saveSet(); };
    $('s_vol').oninput = e => { SET.vol = +e.target.value; SFX.apply(); saveSet(); };
    $('s_fx').onchange = e => { SET.fx = e.target.checked ? 'bajo' : 'alto'; saveSet(); };
    $('bOk').onclick = back;
  },
  legacyStart() {
    const L = META.legacies; const info = { 'La guardiana': '+25 barrera, −10 % cadencia', 'La ingeniera': 'Empiezas con la Gaviota, −20 vida máxima', 'La navegante': 'Tercera carga de impulso, sin barrera' };
    UI.show(`<div class="card"><h2>Inicio alternativo</h2>${L.map((l, i) => `<button class="opt" data-i="${i}"><b>${l}</b><span>${info[l] || ''}</span></button>`).join('')}<button id="bBack">Volver</button></div>`);
    document.querySelectorAll('.opt').forEach(b => b.onclick = () => { clearSave(); newRun(L[+b.dataset.i]); saveChk(); UI.brief(); });
    $('bBack').onclick = () => UI.title();
  },
  brief() {
    STATE = 'between'; MUSIC.mode = 'calm';
    const r = ROUNDS[(RUN.round - 1) % 100]; const B = BARRIOS[r.b];
    const dots = Array.from({ length: 10 }, (_, i) => { const n = r.b * 10 + i + 1; const cls = n < r.n ? 'done' : n === r.n ? 'cur' : ''; const kind = ROUNDS[n - 1].type === 'JEFE' ? 'J' : ROUNDS[n - 1].type === 'MINIJEFE' ? 'M' : ''; return `<i class="${cls} ${kind ? 'boss' : ''}">${kind || n}</i>`; }).join('');
    const waves = r.waves.map(w => `<div class="wave"><b>${esc(w.tag.replace(' S', ' s').replace('65 % DE VIDA', '65 %').replace('30 % DE VIDA', '30 %'))}</b><span class="who">${esc(w.txt)}</span><span class="wd">${esc(w.d)}</span></div>`).join('');
    const typeCls = r.boss ? 'boss' : r.type.toLowerCase();
    UI.show(`<div class="brief"><div class="bar"><div class="barrio">BARRIO ${r.b + 1} · ${B.n.toUpperCase()}${RUN.endless ? ' · MAREA INFINITA ' + RUN.endless : ''}</div><div class="dots">${dots}</div></div>
    <div class="bcols"><div class="bl"><div class="rn">RONDA ${pad2(r.n)}</div><h2>${esc(r.name)}</h2><div class="badges"><span class="badge ${typeCls}">${typeLabel(r).toUpperCase()}</span><span class="badge">${r.boss ? fmt(Math.round(r.bhp * (1 + 0.35 * RUN.endless))) + ' PV' : mmss(r.dur)}</span><span class="badge gold">+${r.piezas} piezas</span></div>
    <p class="goal">${esc(r.goal)}</p><div class="tac"><b>TÁCTICA</b> ${esc(r.tac)}</div><div class="reto"><b>RETO +15</b> ${esc(r.rc.txt)}</div></div>
    <div class="br">${waves}</div></div>
    <div class="row"><button class="big" id="bStart">¡A la marea!</button><button id="bMenu">Menú</button></div></div>`, 'dim');
    $('bStart').onclick = () => { SFX.init(); UI.hide(); startRound(); W.camSnap = true; INPUT.reset(); };
    $('bMenu').onclick = () => UI.title();
  },
  pause() {
    if (STATE === 'play') STATE = 'pause';
    const list = [...RUN.picks.reduce((m, p) => m.set(p, (m.get(p) || 0) + 1), new Map())].map(([k, v]) => k + (v > 1 ? ' ×' + v : '')).join(', ') || '—';
    UI.show(`<div class="card wide"><h2>Pausa</h2><p class="small"><b>Ronda ${RUN.round}</b> · ${esc(W.r.name)} · P = ${ST.P} · Crítico ${ST.crit} %</p><p class="small"><b>Mejoras:</b> ${esc(list)}</p><p class="small"><b>Módulos activos:</b> ${esc(RUN.mods.join(', ') || '—')}${RUN.stored.length ? ' · <b>guardados:</b> ' + esc(RUN.stored.join(', ')) : ''}</p><p class="small"><b>Especiales:</b> ${esc([RUN.weapon, ...RUN.specials, RUN.perk].filter(Boolean).join(', ') || '—')}</p><div class="row"><button class="big" id="bRes">Continuar</button><button id="bHow">Cómo jugar</button><button id="bSet">Ajustes</button></div><button id="bQuit" class="warn">Salir al menú (repetirás esta ronda)</button></div>`);
    $('bRes').onclick = () => { UI.hide(); STATE = 'play'; INPUT.reset(); };
    $('bHow').onclick = () => UI.how(); $('bSet').onclick = () => UI.settings(() => UI.pause());
    $('bQuit').onclick = () => UI.title();
  },
  death() {
    const s = loadSave(); const chk = s && s.chk;
    META.best = Math.max(META.best, RUN.round); saveMeta();
    let html = `<div class="card"><h2 class="red">Te arrastró la marea</h2><p>Ronda ${RUN.round} · ${esc(W.r.name)}</p>`;
    if (RUN.baliza) html += `<button class="big" id="bBal">Usar baliza de rescate · repetir la ronda</button>`;
    html += `<button class="${RUN.baliza ? '' : 'big'}" id="bChk">Volver al último taller${chk ? ' (ronda ' + chk.round + ')' : ''}</button><button id="bMenu">Menú</button></div>`;
    UI.show(html, 'dim');
    if (RUN.baliza) $('bBal').onclick = () => { const cur = s.cur; RUN = cur; RUN.baliza = 0; saveCur(); UI.brief(); };
    $('bChk').onclick = () => { RUN = chk ? JSON.parse(JSON.stringify(chk)) : (newRun(), RUN); calcStats(); saveCur(); UI.brief(); };
    $('bMenu').onclick = () => UI.title();
  },
  afterRound() {
    const r = W.r;
    if (W.bossKilled && r.type === 'JEFE') RUN.lenses = Math.min(10, RUN.lenses + (RUN.endless ? 0 : 1));
    META.best = Math.max(META.best, RUN.round); saveMeta();
    UI.reward(r, () => {
      if (r.type === 'JEFE') { calcStats(); RUN.hp = ST.maxHp; }
      const next = () => {
        if (r.n === 100 && !RUN.endless) return UI.victory();
        RUN.round++; if (RUN.round > 100) { RUN.round = 91; RUN.endless++; }
        saveCur(); UI.brief();
      };
      const shop = () => UI.shop(next);
      if (r.n % 5 === 0) UI.taller(r, shop); else shop();
    });
  },
  reward(r, done, isRedo) {
    const kind = r.kind;
    const opts = ['A', 'B', 'C'].map(k => r.opts[k]);
    let head = '', tags = ['A · ATAQUE', 'B · SUPERVIVENCIA', 'C · MÓDULO'];
    if (kind === 'weapon') { head = 'Elige un arma secundaria'; tags = ['ARMA', 'ARMA', 'ARMA']; }
    else if (kind === 'special') { head = 'Elige una mejora especial'; tags = ['ESPECIAL', 'ESPECIAL', 'ESPECIAL']; }
    else if (kind === 'perk') { head = 'Elige una ventaja para el final'; tags = ['RONDA 100', 'RONDA 100', 'RONDA 100']; }
    else if (kind === 'legacy') { head = 'Elige un legado para otra partida'; tags = ['LEGADO', 'LEGADO', 'LEGADO']; }
    else head = 'Elige una mejora';
    const sum = isRedo ? '' : `<div class="sum">+${W.gain} piezas${W.retoOk ? ' <b>★ reto</b>' : ''} · total ${fmt(RUN.piezas)}</div>`;
    const cards = opts.map((o, i) => { const fx = kind === 'normal' && i < 2 ? FIXED[o.name] : null; const owned = kind === 'normal' && i === 2 && (RUN.mods.includes(o.name) || RUN.stored.includes(o.name)); return `<button class="pick p${i}" data-i="${i}"><span class="tagp">${tags[i]}</span><b>${esc(o.name)}</b><span>${esc(o.d || (fx && fx.d) || '')}</span>${owned ? '<em>Ya lo tienes</em>' : ''}</button>`; }).join('');
    UI.show(`<div class="rew"><div class="rh"><div class="rn">RONDA ${pad2(r.n)} · ${esc(r.name)}</div><h2>${head}</h2>${sum}</div><div class="picks">${cards}</div></div>`, 'dim');
    SFX.play('open');
    document.querySelectorAll('.pick').forEach(b => b.onclick = () => {
      const i = +b.dataset.i, o = opts[i];
      if (kind === 'normal' && i === 2 && (RUN.mods.includes(o.name) || RUN.stored.includes(o.name))) { SFX.play('nope'); return; }
      SFX.play('pick');
      applyPick(r, i, o);
      if (kind === 'normal' && i === 2 && RUN.mods.length > 4) return UI.modSwap(done);
      done();
    });
  },
  modSwap(done) {
    UI.show(`<div class="card wide"><h2>Máximo 4 módulos activos</h2><p class="small">Elige cuál pasa al almacén (podrás cambiarlos en el taller).</p>${RUN.mods.map((m, i) => `<button class="opt" data-i="${i}"><b>${esc(m)}</b><span>${esc(modDesc(m))}</span></button>`).join('')}</div>`, 'dim');
    document.querySelectorAll('.opt').forEach(b => b.onclick = () => { const i = +b.dataset.i; RUN.stored.push(RUN.mods.splice(i, 1)[0]); calcStats(); done(); });
  },
  taller(r, next) {
    const heal = r.type === 'JEFE' ? 'Vida completa por vencer al jefe' : '+30 de vida';
    calcStats(); if (r.type !== 'JEFE') RUN.hp = Math.min(ST.maxHp, RUN.hp + 30);
    RUN.freeRe = 1; saveChk();
    const render = () => {
      const canRe = RUN.freeRe > 0 && RUN.last;
      UI.show(`<div class="card wide"><h2>⚒ Taller</h2><p>${heal} · partida guardada. Vida ${Math.round(RUN.hp)}/${ST.maxHp}.</p>
      ${canRe ? `<button id="bRe">Cambiar gratis la última elección (${esc(RUN.last.name)})</button>` : ''}
      <h3>Módulos activos (${RUN.mods.length}/4)</h3><div class="mods">${RUN.mods.map((m, i) => `<button class="mod on" data-a="${i}"><b>${esc(m)}</b><span>${esc(modDesc(m))}</span><em>Guardar</em></button>`).join('') || '<p class="small">Ninguno</p>'}</div>
      ${RUN.stored.length ? `<h3>Almacén</h3><div class="mods">${RUN.stored.map((m, i) => `<button class="mod" data-s="${i}"><b>${esc(m)}</b><span>${esc(modDesc(m))}</span><em>${RUN.mods.length < 4 ? 'Activar' : 'Lleno'}</em></button>`).join('')}</div>` : ''}
      <button class="big" id="bNext">Seguir</button></div>`, 'dim');
      if (canRe) $('bRe').onclick = () => { RUN.freeRe = 0; redoLast(render); };
      document.querySelectorAll('[data-a]').forEach(b => b.onclick = () => { RUN.stored.push(RUN.mods.splice(+b.dataset.a, 1)[0]); calcStats(); render(); });
      document.querySelectorAll('[data-s]').forEach(b => b.onclick = () => { if (RUN.mods.length >= 4) { SFX.play('nope'); return; } RUN.mods.push(RUN.stored.splice(+b.dataset.s, 1)[0]); calcStats(); render(); });
      $('bNext').onclick = () => { saveChk(); next(); };
    };
    render();
  },
  shop(next) {
    const items = [
      { k: 'bot', n: 'Botiquín', d: 'Recuperas 25 de vida.', c: 40, ok: () => RUN.hp < ST.maxHp, fn: () => { RUN.hp = Math.min(ST.maxHp, RUN.hp + 25); } },
      { k: 'pla', n: 'Placa de viaje', d: '+15 de barrera durante la próxima ronda.', c: 25, ok: () => !RUN.placa, fn: () => { RUN.placa = 1; } },
      { k: 'cam', n: 'Cambio adicional', d: 'Vuelves a elegir la última mejora.', c: 90, ok: () => !!RUN.last, fn: null },
      { k: 'bal', n: 'Baliza de rescate', d: 'Si caes, repites la ronda. Máximo 1.', c: 150, ok: () => !RUN.baliza, fn: () => { RUN.baliza = 1; } },
    ];
    calcStats();
    const render = () => {
      UI.show(`<div class="card wide"><h2>Tienda del muelle</h2><p>Piezas: <b class="gold">⚙ ${fmt(RUN.piezas)}</b> · Vida ${Math.round(RUN.hp)}/${ST.maxHp}</p><div class="shop">${items.map((it, i) => { const can = RUN.piezas >= it.c && it.ok(); return `<button class="sh ${can ? '' : 'off'}" data-i="${i}"><b>${it.n}</b><span>${it.d}</span><em>⚙ ${it.c}</em></button>`; }).join('')}</div><button class="big" id="bNext">Siguiente ronda ▶</button></div>`, 'dim');
      document.querySelectorAll('.sh').forEach(b => b.onclick = () => { const it = items[+b.dataset.i]; if (RUN.piezas < it.c || !it.ok()) { SFX.play('nope'); return; } RUN.piezas -= it.c; SFX.play('buy'); if (it.k === 'cam') return redoLast(render); it.fn(); render(); });
      $('bNext').onclick = next;
    };
    render();
  },
  victory() {
    META.wins++; META.best = 100; saveMeta();
    UI.show(`<div class="card wide"><h2 class="gold">¡El faro vuelve a brillar!</h2><p>Vera coloca la décima lente. La luz barre Puerto Bruma y la marea hueca se retira al fondo.</p><p>Bajas: ${fmt(RUN.kills)} · Retos: ${RUN.retos}/100</p><button class="big" id="bEnd">Marea infinita</button><button id="bMenu">Menú</button></div>`, 'dim');
    SFX.play('lens');
    $('bEnd').onclick = () => { RUN.endless = 1; RUN.round = 91; saveCur(); UI.brief(); };
    $('bMenu').onclick = () => { clearSave(); UI.title(); };
  },
};
function modDesc(name) { for (const r of ROUNDS) for (const k of ['A', 'B', 'C']) if (r.opts[k].name === name) return r.opts[k].d; return ''; }
function applyPick(r, i, o) {
  const kind = r.kind;
  if (kind === 'normal') { if (i < 2) { RUN.picks.push(o.name); if (o.name === 'Vitalidad') RUN.hp += 8; } else RUN.mods.push(o.name); }
  else if (kind === 'weapon') RUN.weapon = o.name;
  else if (kind === 'special') RUN.specials.push(o.name);
  else if (kind === 'perk') RUN.perk = o.name;
  else if (kind === 'legacy') { if (!META.legacies.includes(o.name)) META.legacies.push(o.name); saveMeta(); }
  RUN.last = { n: r.n, i, name: o.name };
  calcStats();
}
function redoLast(back) {
  const L = RUN.last; if (!L) return back();
  const r = ROUNDS[L.n - 1];
  // deshacer
  if (r.kind === 'normal') { if (L.i < 2) { const k = RUN.picks.lastIndexOf(L.name); if (k >= 0) RUN.picks.splice(k, 1); if (L.name === 'Vitalidad') RUN.hp -= 8; } else { let k = RUN.mods.indexOf(L.name); if (k >= 0) RUN.mods.splice(k, 1); else { k = RUN.stored.indexOf(L.name); if (k >= 0) RUN.stored.splice(k, 1); } } }
  else if (r.kind === 'weapon') RUN.weapon = null;
  else if (r.kind === 'special') { const k = RUN.specials.lastIndexOf(L.name); if (k >= 0) RUN.specials.splice(k, 1); }
  else if (r.kind === 'perk') RUN.perk = null;
  RUN.last = null; calcStats();
  UI.reward(r, back, true);
}
