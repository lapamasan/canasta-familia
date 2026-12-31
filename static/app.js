'use strict';
(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const app = $('#app');
  const SYM = { S: '♠', H: '♥', D: '♦', C: '♣' };
  const PLURAL = { A: 'ases', 3: 'treses', 4: 'cuatros', 5: 'cincos', 6: 'seises', 7: 'sietes', 8: 'ochos',
    9: 'nueves', 10: 'dieces', J: 'jotas', Q: 'reinas', K: 'reyes', W: 'monos' };
  const ORDER = ['4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A', '2', 'JK', '3'];
  const SUITS = ['S', 'H', 'D', 'C'];
  const isWild = c => c.r === 'JK' || c.r === '2';
  const isRed = c => c.s === 'H' || c.s === 'D';
  const pts = c => c.r === 'JK' ? 50 : (c.r === '2' || c.r === 'A') ? 20
    : ['8', '9', '10', 'J', 'Q', 'K'].includes(c.r) ? 10 : 5;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g,
    ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const fmt = n => Number(n).toLocaleString('es-ES');
  const sign = n => (n > 0 ? '+' : '') + fmt(n);

  const S = {
    room: null, token: null, v: 0, st: null, sel: new Set(), staged: [], busy: false,
    pollId: 0, myTurn: false, hideModal: false, showLast: false, modalKey: '', seenChat: null, panelOpen: false, newN: 4,
    sort: 'asc',
  };
  try { S.sort = localStorage.getItem('canasta.orden') || 'asc'; } catch (e) { /* nada */ }

  // ------------------------------------------------------------ sesión
  const KEY = 'canasta.sesion';
  function saveSess() {
    const d = JSON.stringify({ room: S.room, token: S.token });
    try { sessionStorage.setItem(KEY, d); localStorage.setItem(KEY, d); } catch (e) { /* modo privado */ }
  }
  function loadSess() {
    try { return JSON.parse(sessionStorage.getItem(KEY) || localStorage.getItem(KEY) || 'null'); } catch (e) { return null; }
  }
  function clearSess() {
    try { sessionStorage.removeItem(KEY); localStorage.removeItem(KEY); } catch (e) { /* nada */ }
  }

  // ------------------------------------------------------------ avisos
  let toastT;
  function toast(msg, bad = true, ms) {
    const t = $('#toast');
    t.textContent = msg;
    t.className = 'show' + (bad ? ' bad' : '');
    clearTimeout(toastT);
    toastT = setTimeout(() => { t.className = ''; }, ms || (bad ? 4500 : 2500));
  }
  const connEl = document.createElement('div');
  connEl.className = 'conn hidden';
  connEl.textContent = 'Sin conexión… reconectando';
  document.body.appendChild(connEl);
  const setConn = ok => connEl.classList.toggle('hidden', ok);

  // ------------------------------------------------------------ red
  async function post(url, body) {
    const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    return r.json();
  }

  async function act(type, extra = {}) {
    if (S.busy) return null;
    S.busy = true;
    try {
      const res = await post('/api/action', Object.assign({ room: S.room, token: S.token, type }, extra));
      if (res.gone) { leave(res.error); return null; }
      if (res.state) apply(res.v, res.state);
      if (!res.ok) toast(res.error);
      return res;
    } catch (e) {
      toast('No hay conexión con el servidor. Prueba otra vez.');
      return null;
    } finally {
      S.busy = false;
    }
  }

  function apply(v, st) {
    if (S.st && v < S.v) return;
    S.v = v;
    S.st = st;
    if (S.seenChat === null) S.seenChat = chatCount();
    reconcile();
    render();
    maybeReveal();
  }

  function startPoll() { pollLoop(++S.pollId); }

  async function pollLoop(id) {
    let fails = 0;
    while (id === S.pollId && S.room) {
      try {
        const ctrl = new AbortController();
        const timer = setTimeout(() => ctrl.abort(), 40000);
        const url = `/api/state?room=${encodeURIComponent(S.room)}&token=${encodeURIComponent(S.token)}&v=${S.v}`;
        const r = await fetch(url, { cache: 'no-store', signal: ctrl.signal });
        clearTimeout(timer);
        const j = await r.json();
        if (id !== S.pollId) return;
        if (!j.ok) {
          if (j.gone) { leave(j.error); return; }
          throw new Error(j.error);
        }
        fails = 0;
        setConn(true);
        apply(j.v, j.state);
      } catch (e) {
        if (id !== S.pollId) return;
        fails++;
        if (fails > 1) setConn(false);
        await sleep(Math.min(1000 * fails, 5000));
      }
    }
  }

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && S.room) startPoll();
  });

  function leave(msg) {
    clearSess();
    S.room = null; S.token = null; S.st = null; S.v = 0; S.seenChat = null;
    S.sel.clear(); S.staged = [];
    S.pollId++;
    setConn(true);
    hideReveal();
    closePanel();
    history.replaceState(null, '', '/');
    document.title = 'Canasta en familia';
    renderHome(msg);
  }

  // ------------------------------------------------------------ estado local
  function reconcile() {
    const g = S.st && S.st.game;
    $('#btn-end').classList.toggle('hidden', !(S.st && S.st.status === 'game' && S.st.me === S.st.host));
    if (!g) {
      S.sel.clear(); S.staged = []; S.myTurn = false;
      document.title = 'Canasta en familia';
      return;
    }
    const ids = new Set(g.hand.map(c => c.id));
    const myTurn = g.turn === g.me && !g.hand_over;
    if (!myTurn) S.staged = [];
    S.staged = S.staged.filter(gr => gr.cards.every(id => ids.has(id)));
    const staged = new Set(S.staged.flatMap(gr => gr.cards));
    for (const id of [...S.sel]) if (!ids.has(id) || staged.has(id)) S.sel.delete(id);
    if (myTurn && !S.myTurn) {
      try { if (navigator.vibrate) navigator.vibrate([90, 60, 90]); } catch (e) { /* nada */ }
    }
    S.myTurn = myTurn;
    document.title = myTurn ? '¡Te toca! · Canasta' : 'Canasta en familia';
    const mk = g.hand_over ? `${g.hand_no}-${g.game_over}` : '';
    if (mk !== S.modalKey) { S.modalKey = mk; S.hideModal = false; S.showLast = false; }
  }

  function render() {
    if (!S.st) return;
    if (S.st.status === 'lobby') renderLobby(); else renderGame();
    renderLog();
  }

  // ------------------------------------------------------------ textos
  function sideLabel(g, s) {
    const ps = g.sides[s].players;
    if (ps.length === 1) return ps[0] === g.me ? 'Tú' : g.names[ps[0]];
    if (s === g.my_side) return 'Nosotros';
    if (g.sides.length === 2) return 'Ellos';
    return ps.map(p => g.names[p]).join(' y ');
  }
  const plural = g => g.sides[g.my_side].players.length > 1;
  const playersText = n => n >= 4 ? `${n / 2} parejas · ${n / 2} barajas` : `${n} jugadores sueltos · 2 barajas`;

  function cardHtml(c, cls = '', style = '') {
    const st = style ? ` style="${style}"` : '';
    if (c.r === 'JK') {
      return `<div class="card joker wild ${cls}" data-id="${c.id}"${st}><span class="cr">J<small>K</small></span><span class="cm">★</span></div>`;
    }
    const face = ['J', 'Q', 'K'].includes(c.r) ? `<span class="face">${c.r}</span>` : '';
    return `<div class="card ${isRed(c) ? 'red' : 'black'} ${c.r === '2' ? 'wild' : ''} ${cls}" data-id="${c.id}"${st}>` +
      `<span class="cr">${c.r}<small>${SYM[c.s]}</small></span>${face}<span class="cm">${SYM[c.s]}</span></div>`;
  }

  const initial = name => (String(name || '?').trim()[0] || '?').toUpperCase();
  const cardLabel = c => c.r === 'JK' ? 'joker' : c.r + SYM[c.s];

  // Antes de robar: si lo elegido (o preparado) lleva cartas del número de arriba del pozo,
  // esa carta del pozo también cuenta para la salida.
  function pileBonus(g) {
    const top = g.pile.top;
    if (!top || g.pile.blocked || g.hand_over || g.turn !== g.me || g.phase !== 'draw') return null;
    const byId = new Map(g.hand.map(c => [c.id, c]));
    const ids = [...S.sel, ...S.staged.flatMap(gr => gr.cards)];
    return ids.some(id => { const c = byId.get(id); return c && !isWild(c) && c.r === top.r; }) ? top : null;
  }
  function takePoints(g) {
    const byId = new Map(g.hand.map(c => [c.id, c]));
    const ids = [...S.sel, ...S.staged.flatMap(gr => gr.cards)];
    return ids.reduce((a, id) => a + (byId.has(id) ? pts(byId.get(id)) : 0), 0) + pts(g.pile.top);
  }
  const cardName = c => c.r === 'JK' ? 'un joker' : `el ${c.r}${SYM[c.s]}`;
  const joinY = xs => xs.length > 1 ? `${xs.slice(0, -1).join(', ')} y ${xs[xs.length - 1]}` : (xs[0] || '');

  // Reparte las cartas elegidas en combinaciones, una por cada número (así se puede bajar todo de
  // una vez). Los comodines completan primero las que no llegan a 3 cartas y los que sobran van con
  // la carta del pozo o con la combinación más larga.
  function autoGroups(g, cards, top) {
    const onTable = new Set(g.sides[g.my_side].melds.map(m => m.r));
    const maxw = g.opt.maxwild || 3;
    const map = new Map();
    let wilds = [];
    const put = c => { if (!map.has(c.r)) map.set(c.r, { r: c.r, nat: [], wild: [] }); map.get(c.r).nat.push(c); };
    if (top) put(top);
    for (const c of cards) if (isWild(c)) wilds.push(c); else put(c);
    const out = [];
    // 7 o más monos juntos son una oculta de monos; monos solos van a la vuestra, si la hay
    if (wilds.length >= 7 || (wilds.length && !map.size)) {
      out.push({ r: 'W', cards: wilds.map(c => c.id), w: wilds.length });
      wilds = [];
    }
    const gs = [...map.values()];
    if (!gs.length) return out;
    const ok = gr => gr.r !== '3' && gr.wild.length < maxw && (gr.nat.length >= 2 || onTable.has(gr.r));
    for (const gr of gs) {
      while (wilds.length && ok(gr) && !onTable.has(gr.r) && gr.nat.length + gr.wild.length < 3) gr.wild.push(wilds.shift());
    }
    const isTop = gr => (top && gr.r === top.r ? 1 : 0);
    const order = [...gs].sort((a, b) => isTop(b) - isTop(a) ||
      (b.nat.length + b.wild.length) - (a.nat.length + a.wild.length));
    for (const gr of order) while (wilds.length && ok(gr)) gr.wild.push(wilds.shift());
    if (wilds.length) order[0].wild.push(...wilds.splice(0));   // el servidor dirá qué falla
    return out.concat(gs.map(gr => ({ r: gr.r, cards: [...gr.nat, ...gr.wild].map(c => c.id), w: gr.wild.length })));
  }
  // Oculta: canasta nueva bajada entera de golpe desde la mano (sin la carta del pozo),
  // de cartas iguales sin monos o de 7 monos.
  const isOculta = (g, gr, top) => gr.cards.length >= 7 && (!top || gr.r !== top.r) &&
    !g.sides[g.my_side].melds.some(m => m.r === gr.r) && (gr.r === 'W' || !gr.w);
  function describeGroups(g, gs, top) {
    const onTable = new Set(g.sides[g.my_side].melds.map(m => m.r));
    return joinY(gs.map(gr => isOculta(g, gr, top)
      ? `una <b>oculta de ${PLURAL[gr.r] || gr.r}</b> (${gr.r === 'W' ? '2.000' : '1.000'})`
      : `${gr.cards.length} ${onTable.has(gr.r) ? 'a los ' : ''}${PLURAL[gr.r] || gr.r}`));
  }

  // Carta que se puede añadir a lo que tu pareja ya tiene en la mesa (se pinta en verde).
  function fitsTable(g, c) {
    const rs = g.sides[g.my_side].melds.map(m => m.r);
    return isWild(c) ? rs.includes('W') : c.r !== '3' && rs.includes(c.r);
  }
  // Con estas cartas se pueden hacer combinaciones (hay cartas normales, o son monos que bastan).
  const groupable = (g, cs) => cs.some(c => !isWild(c)) || cs.length >= 7 ||
    (cs.length > 0 && g.sides[g.my_side].melds.some(m => m.r === 'W'));
  // Mazo vacío: se puede barajar el pozo (menos la de arriba) como mazo nuevo.
  const canRefill = g => g.pile.count > 1 && (g.refills_left === undefined || g.refills_left > 0);

  // Orden de la mano: de menor a mayor, de mayor a menor, o parejas a un lado y sueltas a otro.
  const sortKey = c => ORDER.indexOf(c.r) * 10 + (c.s ? SUITS.indexOf(c.s) : 9);
  function orderHand(cards) {
    const asc = [...cards].sort((a, b) => sortKey(a) - sortKey(b) || a.id - b.id);
    if (S.sort === 'desc') {
      const d = asc.reverse();
      return { cards: d.filter(c => c.r !== '3').concat(d.filter(c => c.r === '3')), breaks: new Set() };
    }
    if (S.sort !== 'pairs') return { cards: asc, breaks: new Set() };
    const count = {};
    asc.forEach(c => { if (!isWild(c)) count[c.r] = (count[c.r] || 0) + 1; });
    const blocks = [asc.filter(c => !isWild(c) && count[c.r] >= 2), asc.filter(c => !isWild(c) && count[c.r] < 2),
      asc.filter(isWild)].filter(b => b.length);
    return { cards: blocks.flat(), breaks: new Set(blocks.slice(1).map(b => b[0].id)) };
  }

  const GAP = 16;   // hueco entre parejas, sueltas y monos
  function handLayout(n, gaps = 0) {
    const full = Math.min(document.documentElement.clientWidth, 900) - 22;
    const cw = full >= 640 ? 80 : full >= 360 ? 62 : 56;
    const W = full - gaps * GAP;
    const minStep = 23;
    const maxPer = Math.max(1, Math.floor((W - cw) / minStep) + 1);
    const nrows = Math.max(1, Math.ceil(n / maxPer));
    const per = Math.max(1, Math.ceil(n / nrows));
    const step = per > 1 ? Math.min(cw * 0.78, (W - cw) / (per - 1)) : cw;
    return { cw, step, per };
  }
  let resizeT;
  window.addEventListener('resize', () => {
    clearTimeout(resizeT);
    resizeT = setTimeout(() => { if (S.st && S.st.status === 'game') renderGame(); }, 150);
  });

  // ------------------------------------------------------------ portada
  function renderHome(msg) {
    S.st = null;
    app.style.paddingBottom = '';
    const code = (new URLSearchParams(location.search).get('sala') || '').toUpperCase().slice(0, 4);
    let name = '';
    try { name = localStorage.getItem('canasta.nombre') || ''; } catch (e) { /* nada */ }
    app.innerHTML = `<div class="home">
      <h1>🃏 Canasta<small>en familia</small></h1>
      ${msg ? `<div class="msg">${esc(msg)}</div>` : ''}
      <label>Tu nombre<input id="name" maxlength="16" value="${esc(name)}" placeholder="Por ejemplo: Abuela" autocomplete="nickname"></label>
      <div class="box">
        <h2>Entrar en una sala</h2>
        <input id="code" class="code-in" maxlength="4" value="${esc(code)}" placeholder="CÓDIGO" autocapitalize="characters" autocomplete="off" spellcheck="false">
        <button class="btn primary" data-act="join">Entrar</button>
      </div>
      <div class="box">
        <h2>Crear una sala nueva</h2>
        <div class="seg" id="newn">${[2, 3, 4, 6, 8].map(n =>
          `<button data-act="pickn" data-n="${n}" class="${n === S.newN ? 'on' : ''}">${n}</button>`).join('')}</div>
        <div id="newtxt" style="font-size:13px;opacity:.8;margin-top:6px">${playersText(S.newN)}</div>
        <button class="btn" data-act="create">Crear sala</button>
      </div>
      <p style="font-size:13px;opacity:.75;text-align:center">Si se te cierra la página, vuelve a entrar con el mismo código y el mismo nombre.</p>
    </div>`;
  }

  async function enterWith(url, body) {
    if (S.busy) return;
    S.busy = true;
    const slow = setTimeout(() => toast('Despertando al servidor… la primera vez puede tardar hasta un minuto.', false, 9000), 2500);
    try {
      const res = await post(url, body);
      if (!res.ok) { toast(res.error); return; }
      S.room = res.room; S.token = res.token; S.v = 0; S.seenChat = null;
      saveSess();
      history.replaceState(null, '', '/?sala=' + res.room);
      apply(res.v, res.state);
      startPoll();
    } catch (e) {
      toast('No se puede conectar con el servidor.');
    } finally {
      clearTimeout(slow);
      S.busy = false;
    }
  }

  function readName() {
    const name = $('#name').value.trim();
    if (!name) { toast('Escribe tu nombre.'); $('#name').focus(); return null; }
    try { localStorage.setItem('canasta.nombre', name); } catch (e) { /* nada */ }
    return name;
  }
  function create() {
    const name = readName();
    if (name) enterWith('/api/create', { name, players: S.newN });
  }
  function join() {
    const name = readName();
    if (!name) return;
    const code = $('#code').value.trim().toUpperCase();
    if (code.length !== 4) { toast('Escribe el código de 4 letras de la sala.'); $('#code').focus(); return; }
    enterWith('/api/join', { name, room: code });
  }

  // ------------------------------------------------------------ sala de espera
  function renderLobby() {
    const st = S.st, host = st.me === st.host, n = st.n, o = st.opt;
    app.style.paddingBottom = '';
    const seat = i => {
      const s = st.seats[i];
      if (!s) return `<button class="seat empty" data-act="seat" data-seat="${i}">Sitio libre · sentarme aquí</button>`;
      return `<div class="seat ${i === st.me ? 'me' : ''}"><span class="dot ${s.online ? 'on' : ''}"></span>${esc(s.name)}` +
        `${i === st.host ? ' 👑' : ''}${i === st.me ? ' <span style="font-weight:400">(tú)</span>' : ''}` +
        `${host && i !== st.me ? `<button class="x" data-act="kick" data-seat="${i}" aria-label="Sacar de la sala">✕</button>` : ''}</div>`;
    };
    let teams;
    if (n >= 4) {
      const h = n / 2;
      teams = Array.from({ length: h }, (_, k) => `<div class="team"><h3>Pareja ${k + 1}</h3>${seat(k)}${seat(k + h)}</div>`).join('');
    } else {
      teams = `<div class="team"><h3>Jugadores</h3>${st.seats.map((_, i) => seat(i)).join('')}</div>`;
    }
    const seg = (k, vals, labels, cur) => `<div class="seg">${vals.map((v, i) =>
      `<button data-act="opt" data-k="${k}" data-v="${v}" class="${cur === v ? 'on' : ''}" ${host ? '' : 'disabled'}>${labels ? labels[i] : v}</button>`).join('')}</div>`;
    const opt = (title, html) => `<div class="opt"><div>${title}</div>${html}</div>`;
    const full = st.seats.every(Boolean);
    const hostSeat = st.seats[st.host];
    app.innerHTML = `<div class="lobby">
      <div class="roomcode"><div class="lbl">Código de la sala</div><div class="code">${esc(st.code)}</div></div>
      <button class="btn ghost share" data-act="share">📤 Enviar el enlace a la familia</button>
      <div class="teams">${teams}</div>
      <div class="opts">
        ${opt('Jugadores', seg('players', [2, 3, 4, 6, 8], null, n))}
        ${opt('Para cerrar', seg('close', [1, 2], ['1 canasta', '2 canastas'], o.close))}
        ${opt('Llevarse el pozo', seg('frozen', [true, false], ['Siempre con pareja', 'Clásica'], o.frozen))}
        ${opt('Pareja sin canasta al acabar', seg('nocan', [true, false], ['Todo le resta', 'Solo resta la mano'], o.nocan))}
        ${opt('Cartas para cada uno', seg('hand', [11, 13, 15], null, o.hand))}
        ${opt('Robar del mazo', seg('draw', [1, 2], ['1 carta', '2 cartas'], o.draw))}
        ${opt('Partida a', seg('target', [2000, 3000, 5000], ['2.000', '3.000', '5.000'], o.target))}
        ${host ? '' : '<div style="font-size:12px;opacity:.75">Las opciones las elige el anfitrión 👑</div>'}
      </div>
      ${host
        ? `<button class="btn primary" data-act="start" ${full ? '' : 'disabled'}>${full ? 'Empezar la partida' : 'Esperando a que se sienten todos…'}</button>`
        : `<div class="wait">Esperando a que ${esc(hostSeat ? hostSeat.name : 'el anfitrión')} empiece la partida…</div>`}
      <button class="btn ghost small" data-act="menu" style="width:100%">💬 Mensajes y reglas${unreadChat() ? ` (${unreadChat()})` : ''}</button>
    </div>`;
  }

  // ------------------------------------------------------------ partida
  function meldHtml(m, mine) {
    const attrs = mine ? `data-act="addto" data-r="${m.r}"` : '';
    const tag = mine ? 'button' : 'div';
    if (m.canasta) {
      const nat = m.cards.filter(c => !isWild(c));
      const topc = (m.natural ? nat.find(isRed) : nat.find(c => !isRed(c))) || nat[0] || m.cards[0];
      const lbl = m.oculta ? (m.r === 'W' ? 'Oculta de monos' : 'Oculta') : m.r === 'W' ? 'Monos' : m.natural ? 'Limpia' : 'Sucia';
      return `<${tag} class="meld canasta ${m.natural ? 'nat' : 'mix'} ${m.oculta ? 'oc' : ''}" ${attrs}>${cardHtml(topc)}` +
        `<span class="cb">${lbl} · ${m.cards.length}</span></${tag}>`;
    }
    return `<${tag} class="meld" ${attrs}>${m.cards.map(c => cardHtml(c)).join('')}<span class="n">${m.cards.length}</span></${tag}>`;
  }

  function statusHtml(g, myTurn) {
    if (g.hand_over) return '<b>Mano terminada</b>';
    const sd = g.sides[g.my_side];
    if (myTurn) {
      if (g.phase === 'draw') {
        return '<b>¡Te toca!</b> Roba del mazo o llévate el pozo.' +
          (sd.melded ? '' : `<div class="sub">Para bajar ${plural(g) ? 'necesitáis' : 'necesitas'} ${sd.min} puntos.</div>`);
      }
      return '<b>¡Te toca!</b> Baja si quieres y descarta una carta.';
    }
    return `Turno de <b>${esc(g.names[g.turn])}</b>`;
  }

  function ticker() {
    const ev = S.st.log.filter(e => e.k === 'g').slice(-2);
    return ev.map(e => esc(e.t)).join('<br>');
  }

  // Botones (en la barra fija de abajo, siempre de una fila) y texto de ayuda (debajo de la mano,
  // para que nunca tape las cartas).
  function actionsHtml(g, myTurn) {
    const out = (hint, b) => ({
      tip: hint ? `<div class="tip ${myTurn ? 'mine' : ''}">${hint}</div>` : '',
      bar: b.length ? `<div class="bar"><div class="in">${b.join('')}</div></div>` : '',
    });
    if (g.hand_over) {
      return out('', S.hideModal ? ['<button class="btn primary" data-act="showmodal">Ver los puntos</button>'] : []);
    }
    if (!myTurn) return out('Espera tu turno. Mientras, puedes ir eligiendo cartas.', []);
    const n = S.sel.size, ns = S.staged.length, b = [];
    const sd = g.sides[g.my_side];
    let hint = '';
    if (g.phase === 'draw') {
      const top = g.pile.top, bonus = pileBonus(g);
      const takeFirst = bonus && (n || ns);
      const drawLbl = g.stock ? 'Robar del mazo' : canRefill(g) ? 'Barajar el pozo y robar' : 'Mazo vacío: acabar';
      const drawBtn = `<button class="btn ${takeFirst ? '' : 'primary'}" data-act="draw">${drawLbl}</button>`;
      const takeBtn = `<button class="btn ${takeFirst ? 'primary' : ''}" data-act="take">${n ? `Llevarme el pozo (${n})` : 'Llevarme el pozo'}</button>`;
      if (takeFirst) b.push(takeBtn, drawBtn); else b.push(drawBtn, takeBtn);
      if (!n && !ns) {
        hint = g.opt.frozen ? 'Roba del mazo, o elige en tu mano la pareja de la carta de arriba para llevarte el pozo.'
          : 'Roba del mazo, o elige las cartas de tu mano que van con la de arriba para llevarte el pozo.';
      } else if (bonus) {
        const gs = autoGroups(g, selCards(), top);
        const what = describeGroups(g, gs, top);
        if (!sd.melded && gs.some(gr => isOculta(g, gr, top))) {
          hint = `Con el <b>${cardLabel(top)}</b> del pozo bajarás ${what}. Con una oculta no hace falta llegar a los puntos: pulsa «Llevarme el pozo».`;
        } else if (!sd.melded) {
          const sum = takePoints(g);
          hint = `Con el <b>${cardLabel(top)}</b> del pozo bajarás ${what}: <b>${sum} de ${sd.min}</b> puntos.` +
            (sum >= sd.min ? ' Pulsa «Llevarme el pozo».' : ' Te faltan puntos: elige más cartas.');
        } else {
          hint = `Pulsa «Llevarme el pozo» para bajar ${what} (con el <b>${cardLabel(top)}</b> del pozo).`;
        }
      } else if (top && !g.pile.blocked && !isWild(top)) {
        hint = g.opt.frozen || !sd.melded
          ? `Para llevarte el pozo tienes que elegir una pareja de ${PLURAL[top.r] || top.r}.`
          : `Para llevarte el pozo elige las cartas que van con el ${cardLabel(top)}.`;
      }
      if (!g.stock) {
        hint = (canRefill(g) ? 'Se ha acabado el mazo: al robar se baraja el pozo (menos la carta de arriba). '
          : 'Se ha acabado el mazo y ya no se puede barajar el pozo: si robas, se acaba la mano. ') + hint;
      }
    } else {
      // cartas que te quedarían en la mano: para cerrar siempre hay que dejar una en el pozo
      const left = g.hand.length - S.staged.reduce((a, gr) => a + gr.cards.length, 0) - n;
      const one = n === 1 ? selCards()[0] : null;
      const oneFits = one && !ns && left > 0 && fitsTable(g, one);
      if (ns || n >= 2) b.push(`<button class="btn primary" data-act="meld">${ns && n >= 2 ? 'Bajar todo' : n >= 2 ? `Bajar (${n})` : 'Bajar'}</button>`);
      if (oneFits) b.push('<button class="btn primary" data-act="meldone">Bajar a la mesa</button>');
      if (n >= 2) b.push(`<button class="btn" data-act="stage">Combinar (${n})</button>`);
      if (n === 1) b.push(`<button class="btn warn" data-act="discard">${ns ? 'Bajar y descartar' : 'Descartar'}</button>`);
      if (ns) b.push('<button class="btn ghost" data-act="unstageall">Deshacer</button>');
      const got = g.last_from === 'stock' && g.last_drawn.length
        ? `<b>Has robado ${joinY(g.last_drawn.map(id => g.hand.find(c => c.id === id)).filter(Boolean).map(cardName))}.</b> ` : '';
      if (!n && !ns) {
        const green = g.hand.some(c => fitsTable(g, c));
        hint = got + 'Elige cartas para bajarlas o una sola para descartarla.' +
          (green ? ' Las cartas en <b>verde</b> van con lo que tenéis en la mesa.' : ' Para añadir a la mesa, elige cartas y toca vuestra combinación.');
      } else if (n >= 2) {
        const sel = selCards();
        const gs = groupable(g, sel) ? autoGroups(g, sel, null) : [];
        const what = gs.length ? describeGroups(g, gs, null) : '';
        const oc = gs.some(gr => isOculta(g, gr, null));
        const byId = new Map(g.hand.map(c => [c.id, c]));
        const sum = [...S.sel, ...S.staged.flatMap(gr => gr.cards)].reduce((a, id) => a + pts(byId.get(id)), 0);
        hint = (what ? `Bajarás ${what}${ns ? ' y lo preparado' : ''}` : 'Toca una combinación vuestra para añadir los monos') +
          (what && !sd.melded ? (oc ? '. Con una oculta no hace falta llegar a los puntos.' : `: <b>${sum} de ${sd.min}</b> puntos.`) : '.') +
          (what && !oc ? ' También puedes tocar una combinación vuestra para añadirlas.' : '');
      } else if (oneFits) {
        hint = `Pulsa «Bajar a la mesa» para ponerla con vuestros ${PLURAL[isWild(one) ? 'W' : one.r]}, o «Descartar» para tirarla.`;
      } else if (n === 1) {
        hint = ns ? 'Pulsa «Bajar y descartar» para bajar lo preparado y tirar esta carta.'
          : 'Pulsa «Descartar» para tirar esta carta, o toca una combinación vuestra para añadirla.';
      } else {
        hint = 'Pulsa «Bajar», o elige la carta que quieres descartar.';
      }
      if (left === 0 && n !== 1 && (n || ns)) {
        hint = 'Para cerrar tienes que dejar una carta en el pozo: quita una de las elegidas y descártala.';
      }
    }
    return out(hint, b);
  }

  function scoreTable(g, R) {
    const head = g.sides.map((_, s) => `<th>${esc(sideLabel(g, s))}</th>`).join('');
    const row = (label, f, cls = '') => `<tr class="${cls}"><td>${label}</td>${R.sides.map(r => `<td>${f(r)}</td>`).join('')}</tr>`;
    let hist = '';
    if (g.history.length > 1) {
      hist = `<details><summary>Todas las manos</summary><table><tr><th></th>${head}</tr>${g.history.map((h, i) =>
        `<tr><td>Mano ${i + 1}</td>${h.map(v => `<td>${sign(v)}</td>`).join('')}</tr>`).join('')}</table></details>`;
    }
    return `<table>
        <tr><th></th>${head}</tr>
        ${row('Canastas limpias', r => r.nat ? `${r.nat} × 500` : '–')}
        ${row('Canastas sucias', r => r.mix ? `${r.mix} × 300` : '–')}
        ${R.sides.some(r => r.oc) ? row('Ocultas', r => r.oc ? `${r.oc} × 1.000` : '–') : ''}
        ${R.sides.some(r => r.mon) ? row('Ocultas de monos', r => r.mon ? `${r.mon} × 2.000` : '–') : ''}
        ${row('Treses rojos', r => r.red3 ? sign(r.red_pts) : '–')}
        ${row('Cierre', r => r.out_pts ? sign(r.out_pts) : '–')}
        ${row('Cartas en la mesa', r => sign(r.meld_pts))}
        ${row('Cartas en la mano', r => sign(r.hand_pts))}
        ${row('Total de la mano', r => sign(r.total), 'total')}
        ${row('Total', r => fmt(r.score), 'grand')}
      </table>${hist}`;
  }

  const whoText = (g, R) => R.went_out !== null
    ? `${esc(g.names[R.went_out])} ha cerrado${R.concealed ? ' de golpe' : ''}.`
    : 'Se ha acabado el mazo.';

  function modalHtml(g) {
    if (S.showLast && !g.hand_over && g.prev) {
      return `<div class="modal" data-act="hidelast"><div class="sheet">
        <h2>Puntos de la mano ${g.prev.hand_no}</h2><p>${whoText(g, g.prev.result)}</p>
        ${scoreTable(g, g.prev.result)}
        <div class="btns"><button class="btn" data-act="hidelast">Cerrar</button></div></div></div>`;
    }
    if (!g.hand_over || !g.result || S.hideModal) return '';
    const R = g.result;
    const who = whoText(g, R);
    let win = '';
    if (g.game_over) {
      const mine = g.winners.includes(g.my_side);
      win = `<div class="win">${mine ? (plural(g) ? '¡Habéis ganado! 🎉' : '¡Has ganado! 🎉')
        : `Gana ${esc(g.winners.map(s => sideLabel(g, s)).join(' y '))} 🎉`}</div>`;
    }
    const host = S.st.me === S.st.host;
    const btns = g.game_over
      ? `<button class="btn primary" data-act="newgame">Otra partida</button>${host ? '<button class="btn" data-act="lobby">Volver a la sala</button>' : ''}`
      : '<button class="btn primary" data-act="next">Siguiente mano</button>';
    return `<div class="modal"><div class="sheet">
      <h2>${g.game_over ? '🏆 ¡Fin de la partida!' : `Fin de la mano ${g.hand_no}`}</h2>
      <p>${who}</p>
      ${win}
      ${scoreTable(g, R)}
      <div class="btns">${btns}<button class="btn ghost" data-act="hidemodal">Ver la mesa</button></div>
    </div></div>`;
  }

  function renderGame() {
    const st = S.st, g = st.game;
    if (!g) { app.innerHTML = '<div class="loading">Esperando…</div>'; return; }
    const me = g.me, ms = g.my_side, myTurn = g.turn === me && !g.hand_over;
    const mySide = g.sides[ms];
    const top = g.pile.top;
    const unread = unreadChat();

    const scores = g.sides.map((sd, s) =>
      `<div class="score ${s === ms ? 'mine' : ''}"><b>${esc(sideLabel(g, s))}</b><span>${fmt(sd.score)}</span></div>`).join('');
    const header = `<div class="top"><div class="scores" data-act="showlast" title="Ver los puntos de la última mano">${scores}</div>
      <div class="handno">Mano ${g.hand_no}<br>a ${fmt(g.opt.target)}</div>
      <button class="icon" data-act="menu" aria-label="Mensajes y reglas">☰${unread ? `<span class="badge">${unread}</span>` : ''}</button></div>`;

    // colores: tu pareja dorado, las demás azul / rosa / violeta
    const sideOf = {}, sideColor = {};
    g.sides.forEach((sd, s) => sd.players.forEach(p => { sideOf[p] = s; }));
    let ci = 1;
    g.sides.forEach((_, s) => { sideColor[s] = s === ms ? 0 : ci++; });

    // los demás se sientan alrededor de la mesa: izquierda (siguiente en jugar), arriba y derecha
    const others = [];
    for (let k = 1; k < g.n; k++) others.push((me + k) % g.n);
    const LAY = { 1: [0, 1, 0], 2: [1, 0, 1], 3: [1, 1, 1], 5: [1, 3, 1], 7: [2, 3, 2] }[others.length] || [0, others.length, 0];
    const left = others.slice(0, LAY[0]).reverse();
    const topRow = others.slice(LAY[0], LAY[0] + LAY[1]);
    const right = others.slice(LAY[0] + LAY[1]);
    const seatHtml = (p, pos) => {
      const seat = st.seats[p], n = g.counts[p], s = sideOf[p];
      const k = Math.min(n, pos === 'top' ? 12 : 9);
      return `<div class="pseat ${pos} ${g.turn === p && !g.hand_over ? 'turn' : ''}">
        <div class="av c${sideColor[s]}">${esc(initial(g.names[p]))}<span class="online ${seat && seat.online ? 'yes' : ''}"></span>` +
        `${g.dealer === p ? '<span class="dealer" title="Reparte">R</span>' : ''}</div>
        <div class="pn">${esc(g.names[p])}</div>
        <div class="fan ${pos === 'top' ? 'h' : 'v'}">${'<i></i>'.repeat(k)}</div>
        <div class="pc">${n} carta${n === 1 ? '' : 's'}${s === ms ? '<br><span class="mate">tu compañero</span>' : ''}</div></div>`;
    };

    const adding = myTurn && g.phase === 'play' && S.sel.size > 0 && mySide.melds.length > 0;
    const zone = s => {
      const sd = g.sides[s], mine = s === ms;
      const r3 = sd.red3.length ? `<span class="r3">${sd.red3.map(c => '3' + SYM[c.s]).join(' ')}</span>` : '';
      const can = sd.canastas ? `<span class="pill">${sd.canastas} canasta${sd.canastas > 1 ? 's' : ''}</span>` : '';
      const need = sd.melded ? '' : `<span class="need">salida ${sd.min}</span>`;
      const empty = mine ? `Aquí irán ${plural(g) ? 'vuestras' : 'tus'} combinaciones` : 'Todavía no ha bajado';
      const melds = sd.melds.map(m => meldHtml(m, mine)).join('') || `<em>${empty}</em>`;
      return `<div class="zone c${sideColor[s]} ${mine ? 'mine' : ''} ${mine && adding ? 'adding' : ''}">
        <div class="zh"><b>${esc(sideLabel(g, s))}</b>${can}${r3}${need}</div><div class="mrow">${melds}</div></div>`;
    };
    const otherZones = g.sides.map((_, s) => s).filter(s => s !== ms).map(zone).join('');

    const canDraw = myTurn && g.phase === 'draw';
    let flag = '';
    if (top && top.r === '3' && !isRed(top)) flag = '🚫';
    else if (g.pile.wild) flag = '❄';
    const deck = `<div class="deck">
      <button class="pbtn stock ${canDraw ? 'can' : ''}" data-act="draw" ${canDraw ? '' : 'disabled'} aria-label="Robar del mazo">
        <div class="card back"></div><span class="cnt">Mazo · ${g.stock}</span></button>
      <button class="pbtn pozo ${canDraw ? 'can' : ''} ${g.pile.count > 1 ? 'many' : ''}" data-act="take" ${canDraw ? '' : 'disabled'} aria-label="Llevarse el pozo">
        ${top ? cardHtml(top) : '<div class="card empty"></div>'}${flag ? `<span class="flag">${flag}</span>` : ''}
        <span class="cnt">Pozo · ${g.pile.count}</span></button></div>`;
    const bubble = `<div class="bubble ${myTurn ? 'mine' : ''}">${statusHtml(g, myTurn)}<div class="ticker">${ticker()}</div></div>`;
    const felt = `<div class="felt">
      ${topRow.length ? `<div class="toprow">${topRow.map(p => seatHtml(p, 'top')).join('')}</div>` : ''}
      <div class="mid">
        ${left.length ? `<div class="col">${left.map(p => seatHtml(p, 'side')).join('')}</div>` : ''}
        <div class="center">${otherZones}${deck}${bubble}${zone(ms)}</div>
        ${right.length ? `<div class="col">${right.map(p => seatHtml(p, 'side')).join('')}</div>` : ''}
      </div></div>`;

    const byId = new Map(g.hand.map(c => [c.id, c]));
    let stagedHtml = '';
    if (S.staged.length) {
      const total = S.staged.reduce((a, gr) => a + gr.cards.reduce((b, id) => b + pts(byId.get(id)), 0), 0);
      const bonus = pileBonus(g);
      const need = mySide.melded ? ''
        : bonus ? ` · ${takePoints(g)} de ${mySide.min} puntos con el ${cardLabel(bonus)} del pozo`
          : ` · ${total} de ${mySide.min} puntos`;
      stagedHtml = `<div class="staged"><div class="sh">Preparado para bajar${need}</div>${S.staged.map((gr, i) => {
        const cs = gr.cards.map(id => byId.get(id));
        const r = gr.to || (cs.find(c => !isWild(c)) || {}).r || 'W';
        const add = mySide.melds.some(m => m.r === r);
        return `<div class="sg" data-act="addstaged" data-i="${i}"><span class="lbl">${add ? 'a los ' : ''}${PLURAL[r] || ''}</span>` +
          `<span class="cards">${cs.map(c => cardHtml(c)).join('')}</span>` +
          `<button class="x" data-act="unstage" data-i="${i}" aria-label="Quitar">✕</button></div>`;
      }).join('')}</div>`;
    }

    // la mano en abanico: el solape se ajusta para que quepa en una fila (o dos si hay muchas)
    const stagedIds = new Set(S.staged.flatMap(gr => gr.cards));
    const drawn = new Set(g.last_drawn);
    const O = orderHand(g.hand.filter(c => !stagedIds.has(c.id)));
    const handCards = O.cards;
    const L = handLayout(handCards.length, O.breaks.size);
    const rows = [];
    for (let i = 0; i < handCards.length; i += L.per) rows.push(handCards.slice(i, i + L.per));
    const handHtml = rows.map(row => `<div class="hrow">${row.map((c, i) =>
      cardHtml(c, `${S.sel.has(c.id) ? 'sel' : ''} ${drawn.has(c.id) ? 'drawn' : ''} ${fitsTable(g, c) ? 'fits' : ''}`,
        i ? `margin-left:${(L.step - L.cw + (O.breaks.has(c.id) ? GAP : 0)).toFixed(1)}px` : '')).join('')}</div>`).join('');
    const selInfo = S.sel.size
      ? `<span>${S.sel.size} elegida${S.sel.size > 1 ? 's' : ''} <button class="btn ghost small" data-act="clearsel">Quitar</button></span>` : '';
    const sortBtn = (v, t) => `<button data-act="sort" data-v="${v}" class="${S.sort === v ? 'on' : ''}">${t}</button>`;
    const sortRow = g.hand.length > 1 ? `<div class="sortrow" title="Ordenar la mano">${sortBtn('asc', 'Menor a mayor')}` +
      `${sortBtn('desc', 'Mayor a menor')}${sortBtn('pairs', 'Parejas aparte')}</div>` : '';
    const handBox = `<div class="handbox ${myTurn ? 'turn' : ''}"><div class="sh">
        <span class="me"><span class="av c0 small">${esc(initial(g.names[me]))}</span>Tú · ${g.hand.length} carta${g.hand.length === 1 ? '' : 's'}</span>${selInfo}</div>
      <div class="hand" style="--cw:${L.cw}px">${handHtml || '<em>Sin cartas</em>'}</div>${sortRow}</div>`;

    const A = actionsHtml(g, myTurn);
    app.innerHTML = header + felt + stagedHtml + handBox + A.tip + A.bar + modalHtml(g);
    fitBar();
  }

  // Deja sitio debajo para la barra de botones, mida lo que mida.
  function fitBar() {
    const bar = app.querySelector('.bar');
    app.style.paddingBottom = `${bar ? bar.offsetHeight + 16 : 90}px`;
  }

  // Al robar, se enseña en grande la carta (o las cartas) que te ha tocado.
  const revealEl = document.createElement('div');
  revealEl.className = 'reveal hidden';
  document.body.appendChild(revealEl);
  let revealT, revealKey = '';
  const hideReveal = () => { clearTimeout(revealT); revealEl.classList.add('hidden'); };
  revealEl.addEventListener('click', hideReveal);
  function maybeReveal() {
    const g = S.st && S.st.game;
    if (!g || g.hand_over || g.turn !== g.me || g.phase !== 'play' || !g.last_drawn.length) return;
    const key = `${S.st.code}:${g.hand_no}:${g.last_from}:${g.last_drawn.join(',')}`;
    if (key === revealKey) return;
    revealKey = key;
    const byId = new Map(g.hand.map(c => [c.id, c]));
    const cs = g.last_drawn.map(id => byId.get(id)).filter(Boolean);
    if (!cs.length) return;
    const pile = g.last_from === 'pile';
    const title = pile ? `Del pozo te llevas ${cs.length} carta${cs.length > 1 ? 's' : ''}`
      : `Has robado ${joinY(cs.map(cardName))}`;
    revealEl.innerHTML = `<div class="rv ${pile ? 'pile' : ''}"><div class="rt">${title}</div>` +
      `<div class="rc">${cs.map(c => cardHtml(c)).join('')}</div><div class="rs">Toca para cerrar</div></div>`;
    revealEl.classList.remove('hidden');
    clearTimeout(revealT);
    revealT = setTimeout(hideReveal, pile ? 3500 : 2500);
  }

  // ------------------------------------------------------------ jugadas
  const myPhase = phase => {
    const g = S.st && S.st.game;
    return g && g.turn === g.me && !g.hand_over && g.phase === phase;
  };
  const stagedGroups = () => S.staged.map(gr => gr.to ? { cards: gr.cards, to: gr.to } : { cards: gr.cards });
  const selCards = () => {
    const byId = new Map(S.st.game.hand.map(c => [c.id, c]));
    return [...S.sel].map(id => byId.get(id)).filter(Boolean);
  };

  function toggle(id) {
    if (S.sel.has(id)) S.sel.delete(id); else S.sel.add(id);
    renderGame();
  }

  async function doDraw() {
    if (!myPhase('draw')) return;
    const g = S.st.game, bonus = pileBonus(g);
    if (bonus && (S.sel.size || S.staged.length) && !confirm(`Has elegido cartas que van con el ${cardLabel(bonus)} del pozo. ` +
      'Si robas del mazo ya no podrás llevarte el pozo en este turno. ¿Robar del mazo de todas formas?')) return;
    if (!g.stock && !canRefill(g) && !confirm('El mazo está vacío y ya no se puede barajar el pozo: si robas, se acaba la mano. ¿Seguro?')) return;
    await act('draw');
  }

  async function doTake() {
    if (!myPhase('draw')) return;
    const g = S.st.game, top = g.pile.top;
    if (!top) { toast('El pozo está vacío.'); return; }
    if (g.pile.blocked) {
      toast(isWild(top) ? 'Con un comodín encima no se puede coger el pozo.' : 'Hay un 3 negro encima: el pozo está bloqueado.');
      return;
    }
    const sel = selCards();
    const groups = stagedGroups();
    if (sel.length) groups.push(...autoGroups(g, sel, top).map(gr => ({ cards: gr.cards })));
    else groups.push({ cards: [top.id], to: top.r });
    const r = await act('take', { groups });
    if (r && r.ok) { S.staged = []; S.sel.clear(); renderGame(); }
  }

  function doStage() {
    const cs = selCards();
    if (!cs.length) return;
    const gs = groupsFromSel(cs);
    if (!gs) return;
    gs.forEach(gr => S.staged.push({ cards: gr.cards, to: null }));
    S.sel.clear();
    renderGame();
  }

  // Las cartas elegidas, repartidas en combinaciones (una por número); null si no se puede.
  function groupsFromSel(cs) {
    if (!groupable(S.st.game, cs)) {
      toast('Los monos solos solo se bajan de golpe, 7 o más (oculta de monos). Si no, elige también cartas normales o toca una combinación vuestra.');
      return null;
    }
    const gs = autoGroups(S.st.game, cs, null);
    if (gs.some(gr => gr.r === '3' && gr.w)) { toast('Los treses negros no se pueden combinar con comodines.'); return null; }
    return gs;
  }

  function addTo(r) {
    const g = S.st.game;
    if (g.turn !== g.me || g.hand_over) return;
    if (g.phase !== 'play') { toast('Primero roba del mazo o llévate el pozo.'); return; }
    const cs = selCards();
    if (!cs.length) { toast(`Elige primero las cartas que quieres añadir a los ${PLURAL[r] || ''}.`, false); return; }
    if (cs.some(c => !isWild(c) && c.r !== r)) { toast(`Esas cartas no van con los ${PLURAL[r] || ''}.`); return; }
    S.staged.push({ cards: cs.map(c => c.id), to: r });
    S.sel.clear();
    renderGame();
  }

  function addStaged(i) {
    const gr = S.staged[i];
    const cs = selCards();
    if (!gr || !cs.length) return;
    const byId = new Map(S.st.game.hand.map(c => [c.id, c]));
    const r = gr.to || (gr.cards.map(id => byId.get(id)).find(c => !isWild(c)) || {}).r;
    if (cs.some(c => !isWild(c) && c.r !== r)) { toast(`Esas cartas no van con los ${PLURAL[r] || ''}.`); return; }
    gr.cards.push(...cs.map(c => c.id));
    S.sel.clear();
    renderGame();
  }

  async function doMeld(single = false) {
    if (!myPhase('play')) return;
    const groups = stagedGroups();
    const withSel = S.sel.size >= 2 || (single && S.sel.size === 1);
    if (withSel) {
      const gs = groupsFromSel(selCards());
      if (!gs) return;
      groups.push(...gs.map(gr => ({ cards: gr.cards })));
    }
    if (!groups.length) return;
    const r = await act('meld', { groups });
    if (r && r.ok) { S.staged = []; if (withSel) S.sel.clear(); renderGame(); }
  }

  async function doDiscard() {
    if (!myPhase('play') || S.sel.size !== 1) return;
    const c = selCards()[0];
    if (c && isWild(c) && !confirm('¿Seguro que quieres tirar un comodín?')) return;
    const r = await act('meld', { groups: stagedGroups(), discard: c.id });
    if (r && r.ok) { S.staged = []; S.sel.clear(); renderGame(); }
  }

  async function share() {
    const url = `${location.origin}/?sala=${S.st.code}`;
    const text = `¡Vente a jugar a la canasta! Sala ${S.st.code}`;
    if (navigator.share) {
      try { await navigator.share({ title: 'Canasta en familia', text, url }); return; } catch (e) { if (e && e.name === 'AbortError') return; }
    }
    try { await navigator.clipboard.writeText(`${text}: ${url}`); toast('Enlace copiado. Pégalo en el grupo de la familia.', false, 3500); }
    catch (e) { prompt('Copia este enlace:', url); }
  }

  // ------------------------------------------------------------ eventos
  app.addEventListener('click', ev => {
    const cardEl = ev.target.closest('.hand .card');
    if (cardEl) { toggle(Number(cardEl.dataset.id)); return; }
    const el = ev.target.closest('[data-act]');
    if (!el || el.disabled) return;
    const a = el.dataset.act, g = S.st && S.st.game;
    switch (a) {
      case 'create': return create();
      case 'join': return join();
      case 'pickn':
        S.newN = Number(el.dataset.n);
        app.querySelectorAll('#newn button').forEach(b => b.classList.toggle('on', Number(b.dataset.n) === S.newN));
        $('#newtxt').textContent = playersText(S.newN);
        return;
      case 'seat': return act('seat', { seat: Number(el.dataset.seat) });
      case 'kick': {
        const s = S.st.seats[Number(el.dataset.seat)];
        if (s && confirm(`¿Sacar a ${s.name} de la sala?`)) act('kick', { seat: Number(el.dataset.seat) });
        return;
      }
      case 'opt': {
        const raw = el.dataset.v;
        const v = raw === 'true' ? true : raw === 'false' ? false : Number(raw);
        return act('options', { [el.dataset.k]: v });
      }
      case 'start': return act('start');
      case 'share': return share();
      case 'menu': return openPanel();
      case 'draw': return doDraw();
      case 'take': return doTake();
      case 'stage': return doStage();
      case 'meld': return doMeld();
      case 'meldone': return doMeld(true);
      case 'sort':
        S.sort = el.dataset.v;
        try { localStorage.setItem('canasta.orden', S.sort); } catch (e) { /* nada */ }
        return renderGame();
      case 'discard': return doDiscard();
      case 'addto': return addTo(el.dataset.r);
      case 'addstaged': return addStaged(Number(el.dataset.i));
      case 'unstage': S.staged.splice(Number(el.dataset.i), 1); return renderGame();
      case 'unstageall': S.staged = []; return renderGame();
      case 'clearsel': S.sel.clear(); return renderGame();
      case 'next': return act('next', { hand: g.hand_no });
      case 'newgame': return act('newgame');
      case 'lobby': if (confirm('¿Terminar la partida y volver a la sala?')) act('lobby'); return;
      case 'showlast':
        if (g && g.hand_over) { S.hideModal = false; return renderGame(); }
        if (!g || !g.prev) { toast('Todavía no ha terminado ninguna mano.', false); return undefined; }
        S.showLast = true; return renderGame();
      case 'hidelast':
        if (ev.target.closest('.sheet') && !ev.target.closest('button')) return undefined;
        S.showLast = false; return renderGame();
      case 'hidemodal': S.hideModal = true; return renderGame();
      case 'showmodal': S.hideModal = false; return renderGame();
      default: return undefined;
    }
  });
  app.addEventListener('keydown', ev => {
    if (ev.key !== 'Enter') return;
    if (ev.target.id === 'code') join();
    else if (ev.target.id === 'name') { if ($('#code').value.trim()) join(); else $('#code').focus(); }
  });

  // ------------------------------------------------------------ panel lateral
  function chatCount() { return S.st ? S.st.log.filter(e => e.k === 'c').length : 0; }
  function unreadChat() { return S.panelOpen || S.seenChat === null ? 0 : Math.max(0, chatCount() - S.seenChat); }

  function openPanel() {
    $('#panel').classList.remove('hidden');
    S.panelOpen = true;
    renderRules();
    renderLog();
    const el = $('#log');
    el.scrollTop = el.scrollHeight;
  }
  function closePanel() {
    $('#panel').classList.add('hidden');
    if (S.panelOpen) {
      S.panelOpen = false;
      S.seenChat = chatCount();
      if (S.st) render();
    }
  }
  function renderLog() {
    if (!S.panelOpen || !S.st) return;
    const el = $('#log');
    const atBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 60;
    el.innerHTML = S.st.log.map(e => e.k === 'c'
      ? `<div class="c"><b>${esc(e.w)}:</b> ${esc(e.t)}</div>` : `<div>${esc(e.t)}</div>`).join('');
    if (atBottom) el.scrollTop = el.scrollHeight;
    S.seenChat = chatCount();
  }
  function renderRules() {
    const o = (S.st && S.st.opt) || { close: 1, target: 5000, frozen: true, nocan: true, hand: 13, draw: 1 };
    $('#rules').innerHTML = `
      <h3>Las cartas</h3><ul>
        <li>Una baraja (52 cartas y 2 jokers) por cada pareja. Con 2 o 3 jugadores sueltos, 2 barajas.</li>
        <li>Se reparten ${o.hand} cartas a cada uno. El pozo empieza con 6 cartas tapadas y una descubierta encima.</li>
        <li>Comodines (monos): los jokers y los doses.</li>
        <li>Valor: joker 50 · as y 2: 20 · del 8 al rey: 10 · del 4 al 7: 5 · 3 negro: 5.</li></ul>
      <h3>En tu turno</h3><ul>
        <li>Roba ${o.draw === 2 ? '2 cartas' : '1 carta'} del mazo o llévate el pozo, baja si quieres y descarta una carta.</li>
        <li>Combinación: 3 o más cartas del mismo número, con al menos 2 normales y como mucho 3 comodines.</li>
        <li>Con 7 cartas es canasta: limpia (sin comodines) 500 y sucia 300. A una limpia no se le pueden poner comodines.</li>
        <li>Cómo se hace: toca las cartas (pueden ser de varios números a la vez) y pulsa «Bajar». Para añadir a lo que ya tenéis en la mesa, elige las cartas y toca esa combinación. Las cartas de tu mano que van con lo vuestro salen en verde.</li>
        <li>Debajo de tu mano puedes ordenarla de menor a mayor, de mayor a menor o con las parejas aparte.</li></ul>
      <h3>Bajar por primera vez</h3><ul>
        <li>En cada mano, la primera bajada de la pareja necesita 15 puntos si vais en negativo, 50 hasta 1.495, 90 desde 1.500 y 120 desde 3.000.</li>
        <li>Cuando uno de la pareja ya ha bajado, el compañero no necesita esos puntos.</li>
        <li>Con una oculta se puede bajar sin llegar a esos puntos.</li></ul>
      <h3>Ocultas</h3><ul>
        <li>Oculta: 7 cartas iguales sin monos que bajas de golpe desde tu mano. Vale 1.000 en vez de 500.</li>
        <li>Oculta de monos: 7 monos (jokers y doses) bajados de golpe. Vale 2.000. Los monos solos solo se bajan así; después se le pueden añadir más.</li>
        <li>Si la canasta se va completando poco a poco, o lleva la carta del pozo, no es oculta.</li></ul>
      <h3>El pozo</h3><ul>
        ${o.frozen
          ? '<li>Para llevártelo necesitas siempre una pareja en la mano (sin comodines) de la carta de arriba: elígela y pulsa «Llevarme el pozo».</li>'
          : '<li>Para llevártelo baja la carta de arriba con cartas de tu mano o añádela a una combinación vuestra. Si hay un comodín dentro (❄) o aún no habéis bajado, hace falta una pareja sin comodines.</li>'}
        <li>Si aún no habéis bajado, la carta de arriba, tu pareja y lo que bajes a la vez tienen que sumar los puntos de salida.</li>
        <li>Un 3 negro encima bloquea el pozo para el siguiente (🚫).</li></ul>
      <h3>Treses</h3><ul>
        <li>Los treses rojos se ponen solos en la mesa y valen 100 cada uno (los 4, 800).${o.nocan ? ' Si al acabar no tenéis canasta, restan.' : ' Si no habéis bajado nada, restan.'}</li>
        <li>Los treses negros solo se bajan para cerrar (3 o más, sin comodines).</li></ul>
      <h3>Cerrar y puntos</h3><ul>
        <li>Para cerrar hace falta ${o.close} canasta${o.close > 1 ? 's' : ''} y hay que dejar siempre la última carta en el pozo (no se cierra bajando todas). Cerrar vale 100 (200 si cierras de golpe, sin haber bajado antes).</li>
        <li>Al acabar la mano, las canastas y las cartas de la mesa suman y las de la mano restan.</li>
        ${o.nocan ? '<li>Si una pareja no tiene ninguna canasta, todo le resta: lo de la mesa y lo de la mano.</li>' : ''}
        <li>Si se acaba el mazo, se deja la carta de arriba del pozo y el resto se baraja como mazo nuevo. Como mucho 3 veces por mano: la cuarta, se acaba la mano.</li>
        <li>Gana quien llegue antes a ${fmt(o.target)} puntos.</li></ul>`;
  }

  $('#panel-close').addEventListener('click', closePanel);
  document.querySelectorAll('.tabs button').forEach(b => b.addEventListener('click', () => {
    document.querySelectorAll('.tabs button').forEach(x => x.classList.toggle('on', x === b));
    $('#tab-log').classList.toggle('hidden', b.dataset.tab !== 'log');
    $('#tab-rules').classList.toggle('hidden', b.dataset.tab !== 'rules');
    if (b.dataset.tab === 'rules') renderRules();
  }));
  $('#chat').addEventListener('submit', async ev => {
    ev.preventDefault();
    const input = $('#chat-in');
    const text = input.value.trim();
    if (!text || !S.room) return;
    input.value = '';
    try {
      const res = await post('/api/action', { room: S.room, token: S.token, type: 'chat', text });
      if (res.state) apply(res.v, res.state);
    } catch (e) { toast('No se ha podido enviar el mensaje.'); input.value = text; }
  });
  $('#btn-exit').addEventListener('click', async () => {
    if (!S.st) { closePanel(); return; }
    const inGame = S.st.status === 'game';
    if (!confirm(inGame ? '¿Salir de la sala? Podrás volver a entrar con el mismo código y el mismo nombre.' : '¿Salir de la sala?')) return;
    if (!inGame) await act('leave');
    leave();
  });
  $('#btn-end').addEventListener('click', () => {
    if (confirm('¿Terminar la partida para todos y volver a la sala?')) { act('lobby'); closePanel(); }
  });

  // ------------------------------------------------------------ inicio
  const sess = loadSess();
  const urlCode = (new URLSearchParams(location.search).get('sala') || '').toUpperCase();
  if (sess && sess.room && sess.token && (!urlCode || urlCode === sess.room)) {
    S.room = sess.room; S.token = sess.token;
    app.innerHTML = '<div class="loading">Conectando con la sala…<br><small>Si el servidor estaba dormido puede tardar hasta un minuto.</small></div>';
    startPoll();
  } else {
    renderHome();
  }
})();
