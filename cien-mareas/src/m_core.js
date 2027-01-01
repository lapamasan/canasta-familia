// ===== utilidades, guardado, audio, entrada =====
const rand = (a, b) => b === undefined ? Math.random() * (a === undefined ? 1 : a) : a + Math.random() * (b - a);
const randi = (a, b) => Math.floor(a + Math.random() * (b - a + 1));
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const pick = a => a[Math.floor(Math.random() * a.length)];
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const angDiff = (a, b) => { let d = b - a; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return d; };
function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
function segDist(px, py, ax, ay, bx, by) { const dx = bx - ax, dy = by - ay; const l2 = dx * dx + dy * dy || 1e-6; let t = ((px - ax) * dx + (py - ay) * dy) / l2; t = clamp(t, 0, 1); return Math.hypot(px - (ax + dx * t), py - (ay + dy * t)); }
function segInter(a, b, c, d) { const r = { x: b.x - a.x, y: b.y - a.y }, s = { x: d.x - c.x, y: d.y - c.y }; const den = r.x * s.y - r.y * s.x; if (Math.abs(den) < 1e-6) return null; const t = ((c.x - a.x) * s.y - (c.y - a.y) * s.x) / den, u = ((c.x - a.x) * r.y - (c.y - a.y) * r.x) / den; if (t < 0 || t > 1 || u < 0 || u > 1) return null; return { x: a.x + r.x * t, y: a.y + r.y * t }; }
const fmt = n => Math.floor(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');

// ---------- guardado ----------
const SAVE_KEY = 'cienmareas_v1', SET_KEY = 'cienmareas_set', META_KEY = 'cienmareas_meta';
let SET = { music: true, sfx: true, vol: 0.8, vibr: true, shake: true, fx: 'alto' };
try { const s = JSON.parse(localStorage.getItem(SET_KEY)); if (s) Object.assign(SET, s); } catch (e) { }
let META = { best: 0, wins: 0, legacies: [], endless: 0, kills: 0, runs: 0 };
try { const s = JSON.parse(localStorage.getItem(META_KEY)); if (s) Object.assign(META, s); } catch (e) { }
function saveSet() { try { localStorage.setItem(SET_KEY, JSON.stringify(SET)); } catch (e) { } }
function saveMeta() { try { localStorage.setItem(META_KEY, JSON.stringify(META)); } catch (e) { } }
function loadSave() { try { return JSON.parse(localStorage.getItem(SAVE_KEY)); } catch (e) { return null; } }
function writeSave(o) { try { localStorage.setItem(SAVE_KEY, JSON.stringify(o)); } catch (e) { } }
function clearSave() { try { localStorage.removeItem(SAVE_KEY); } catch (e) { } }
function vibrate(p) { if (SET.vibr && navigator.vibrate) try { navigator.vibrate(p); } catch (e) { } }

// ---------- audio ----------
const SFX = {
  ctx: null, out: null, sfx: null, mus: null, nb: null, last: {},
  init() {
    const unlock = c => { try { const sb = c.createBuffer(1, 1, 22050), s = c.createBufferSource(); s.buffer = sb; s.connect(c.destination); s.start(0); } catch (e) { } };
    if (this.ctx) { if (this.ctx.state !== 'running') { this.ctx.resume(); unlock(this.ctx); } return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) { }
    try { this.ctx = new AC(); } catch (e) { return; }
    const c = this.ctx; unlock(c); if (c.state !== 'running') c.resume();
    this.out = c.createDynamicsCompressor(); this.out.threshold.value = -14; this.out.connect(c.destination);
    this.sfx = c.createGain(); this.sfx.connect(this.out);
    this.mus = c.createGain(); this.mus.connect(this.out);
    const len = c.sampleRate; const b = c.createBuffer(1, len, c.sampleRate); const d = b.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1; this.nb = b;
    this.apply(); MUSIC.start();
  },
  apply() { if (!this.ctx) return; this.sfx.gain.value = SET.sfx ? 0.55 * SET.vol : 0; this.mus.gain.value = SET.music ? 0.32 * SET.vol : 0; },
  tone(f, dur, type, vol, f2, delay, dest) {
    const c = this.ctx; if (!c) return; const t = c.currentTime + (delay || 0);
    const o = c.createOscillator(), g = c.createGain(); o.type = type || 'sine';
    o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(dest || this.sfx); o.start(t); o.stop(t + dur + 0.03);
  },
  noise(dur, vol, freq, type, delay, q, f2) {
    const c = this.ctx; if (!c) return; const t = c.currentTime + (delay || 0);
    const s = c.createBufferSource(); s.buffer = this.nb; const f = c.createBiquadFilter(); f.type = type || 'lowpass'; f.frequency.setValueAtTime(freq || 1000, t); if (f2) f.frequency.exponentialRampToValueAtTime(f2, t + dur); if (q) f.Q.value = q;
    const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(this.sfx); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.03);
  },
  play(n, p) {
    if (!this.ctx || !SET.sfx) return;
    const now = performance.now(); const gap = { shot: 55, hit: 35, kill: 45, tele: 120, ebul: 90, step: 200, coin: 50, crit: 60 }[n] || 30;
    if (this.last[n] && now - this.last[n] < gap) return; this.last[n] = now;
    switch (n) {
      case 'shot': this.tone(rand(880, 980), 0.07, 'triangle', 0.07, 420); this.noise(0.05, 0.08, 5000, 'highpass'); break;
      case 'hit': this.noise(0.06, 0.13, rand(1500, 2500), 'bandpass', 0, 2); break;
      case 'crit': this.tone(1500, 0.08, 'square', 0.06, 2400); this.noise(0.08, 0.15, 3000, 'bandpass', 0, 3); break;
      case 'plate': this.tone(2200, 0.05, 'square', 0.05, 1800); this.tone(3100, 0.06, 'sine', 0.05); break;
      case 'kill': this.noise(0.22, 0.22, 900, 'lowpass', 0, 0, 180); this.tone(rand(200, 260), 0.14, 'sine', 0.12, 90); break;
      case 'dash': this.noise(0.28, 0.25, 800, 'bandpass', 0, 1.5, 4000); this.tone(300, 0.2, 'sine', 0.08, 900); break;
      case 'trail': this.tone(660, 0.12, 'sine', 0.05, 990); break;
      case 'hurt': this.tone(160, 0.2, 'sawtooth', 0.14, 70); this.noise(0.18, 0.25, 700, 'lowpass'); break;
      case 'bar': this.tone(1200, 0.08, 'sine', 0.08, 700); this.noise(0.06, 0.1, 6000, 'highpass'); break;
      case 'barbreak': this.noise(0.35, 0.3, 4000, 'highpass', 0, 0, 800); this.tone(900, 0.3, 'triangle', 0.1, 200); break;
      case 'tele': this.tone(520, 0.12, 'sine', 0.05, 700); break;
      case 'ebul': this.tone(rand(300, 380), 0.09, 'square', 0.035, 200); break;
      case 'boom': this.noise(0.6, 0.45, 600, 'lowpass', 0, 0, 60); this.tone(90, 0.5, 'sine', 0.3, 35); break;
      case 'slam': this.noise(0.45, 0.45, 400, 'lowpass', 0, 0, 50); this.tone(70, 0.4, 'sine', 0.35, 30); break;
      case 'ring': this.tone(440, 0.9, 'sine', 0.12, 430); this.tone(660, 0.8, 'sine', 0.06); this.tone(1320, 0.5, 'sine', 0.03); break;
      case 'whistle': this.tone(1800, 0.25, 'sine', 0.06, 2600); break;
      case 'spawn': this.noise(0.5, 0.12, 300, 'lowpass', 0, 0, 1200); break;
      case 'coin': this.tone(1568, 0.06, 'square', 0.05); this.tone(2093, 0.14, 'square', 0.05, 0, 0.05); break;
      case 'pick': [784, 988, 1319].forEach((f, i) => this.tone(f, 0.12, 'triangle', 0.12, 0, i * 0.05)); break;
      case 'win': [523, 659, 784, 1047, 1319].forEach((f, i) => this.tone(f, 0.3, 'triangle', 0.16, 0, i * 0.09)); break;
      case 'lose': [392, 330, 262, 196].forEach((f, i) => this.tone(f, 0.4, 'triangle', 0.15, 0, i * 0.16)); break;
      case 'tap': this.tone(760, 0.04, 'sine', 0.08); break;
      case 'open': this.tone(600, 0.06, 'sine', 0.1); this.tone(900, 0.08, 'sine', 0.1, 0, 0.05); break;
      case 'nope': this.tone(220, 0.1, 'square', 0.06); this.tone(170, 0.14, 'square', 0.06, 0, 0.09); break;
      case 'buy': [784, 1047, 1319].forEach((f, i) => this.tone(f, 0.15, 'triangle', 0.14, 0, i * 0.06)); break;
      case 'obj': [659, 880, 1175].forEach((f, i) => this.tone(f, 0.2, 'sine', 0.13, 0, i * 0.08)); break;
      case 'zap': this.noise(0.15, 0.2, 3000, 'bandpass', 0, 4, 800); this.tone(120, 0.12, 'sawtooth', 0.06); break;
      case 'heal': [880, 1175, 1568].forEach((f, i) => this.tone(f, 0.18, 'sine', 0.09, 0, i * 0.06)); break;
      case 'boss': this.tone(55, 1.6, 'sawtooth', 0.12, 50); this.tone(82, 1.6, 'sine', 0.2); this.noise(1.5, 0.15, 300, 'lowpass'); break;
      case 'lens': [392, 523, 659, 784, 1047, 1319, 1568].forEach((f, i) => this.tone(f, 0.5, 'sine', 0.12, 0, i * 0.11)); break;
    }
  }
};

// Música procedural: pulso marino en menor, más intensa con jefes
const MUSIC = {
  on: false, step: 0, next: 0, timer: null, mode: 'calm', mel: [], seed: 3,
  start() { if (!SFX.ctx || this.on) return; this.on = true; this.next = SFX.ctx.currentTime + 0.2; this.compose(); this.timer = setInterval(() => this.tick(), 40); },
  compose() {
    let s = this.seed++ * 7919; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
    this.mel = []; let d = 4;
    for (let i = 0; i < 32; i++) { if (r() < 0.4) { this.mel.push(-1); continue; } d = clamp(d + Math.floor(r() * 5) - 2, 0, 9); this.mel.push(d); }
  },
  tick() {
    const c = SFX.ctx; if (!c) return;
    const bpm = this.mode === 'boss' ? 132 : this.mode === 'fight' ? 116 : 84; const spb = 60 / bpm / 2;
    while (this.next < c.currentTime + 0.15) { this.play(this.step, this.next, spb); this.next += spb; this.step++; if (this.step % 128 === 0) this.compose(); }
  },
  play(s, t, spb) {
    if (!SET.music) return;
    const m = SFX.mus; const sc = [220, 246.9, 261.6, 293.7, 329.6, 349.2, 392, 440, 493.9, 523.3];
    const prog = [[110, 164.8, 220, 261.6], [87.3, 130.8, 174.6, 220], [98, 146.8, 196, 246.9], [82.4, 123.5, 164.8, 207.7]];
    const i = s % 32, bar = Math.floor(s / 8) % 4, ch = prog[bar];
    const f = this.mode !== 'calm';
    if (i % 8 === 0) { for (const k of ch) this.note(k, spb * 7.8, 'sine', 0.035, t, m); }
    if (f) {
      if (i % 2 === 0) this.note(ch[0] / 2, spb * 0.9, 'triangle', 0.13, t, m, true);
      if (i % 4 === 2) this.hat(t, 0.04);
      if (i % 8 === 0 || (this.mode === 'boss' && i % 8 === 5)) this.kick(t);
      if (i % 8 === 4) this.snare(t);
    } else if (i % 4 === 0) this.note(ch[0] / 2, spb * 3.5, 'triangle', 0.09, t, m);
    const d = this.mel[i];
    if (d >= 0 && (f || i % 2 === 0)) this.note(sc[d] * (this.mode === 'boss' ? 1 : 1), spb * 1.8, f ? 'square' : 'triangle', f ? 0.022 : 0.06, t, m, true);
  },
  kick(t) { const c = SFX.ctx; const o = c.createOscillator(), g = c.createGain(); o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(40, t + 0.15); g.gain.setValueAtTime(0.35, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.2); o.connect(g); g.connect(SFX.mus); o.start(t); o.stop(t + 0.22); },
  snare(t) { const c = SFX.ctx; const s = c.createBufferSource(); s.buffer = SFX.nb; const f = c.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 1500; const g = c.createGain(); g.gain.setValueAtTime(0.12, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.15); s.connect(f); f.connect(g); g.connect(SFX.mus); s.start(t, Math.random() * 0.5); s.stop(t + 0.16); },
  hat(t, v) { const c = SFX.ctx; const s = c.createBufferSource(); s.buffer = SFX.nb; const f = c.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 7000; const g = c.createGain(); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.05); s.connect(f); f.connect(g); g.connect(SFX.mus); s.start(t, Math.random() * 0.5); s.stop(t + 0.06); },
  note(f, dur, type, vol, t, dest, pluck) {
    const c = SFX.ctx; const o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.value = f;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + (pluck ? 0.01 : 0.08)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(dest); o.start(t); o.stop(t + dur + 0.05);
  }
};

// ---------- entrada ----------
const INPUT = {
  keys: {}, joy: { active: false, id: null, bx: 0, by: 0, x: 0, y: 0 }, aimTouch: null, dashReq: null, tapReq: null, mouse: null,
  reset() { this.keys = {}; this.joy.active = false; this.joy.id = null; this.aimTouch = null; this.dashReq = null; this.tapReq = null; },
  move() {
    let x = 0, y = 0; const k = this.keys;
    if (k.ArrowLeft || k.KeyA) x -= 1; if (k.ArrowRight || k.KeyD) x += 1; if (k.ArrowUp || k.KeyW) y -= 1; if (k.ArrowDown || k.KeyS) y += 1;
    if (x || y) { const l = Math.hypot(x, y); return { x: x / l, y: y / l }; }
    const j = this.joy;
    if (j.active) { const dx = j.x - j.bx, dy = j.y - j.by, l = Math.hypot(dx, dy); if (l < 5) return { x: 0, y: 0 }; const m = Math.min(1, (l - 5) / 40); return { x: dx / l * m, y: dy / l * m }; }
    if (navigator.getGamepads) { for (const g of navigator.getGamepads()) { if (!g) continue; const ax = g.axes[0] || 0, ay = g.axes[1] || 0; const l = Math.hypot(ax, ay); if (l > 0.2) return { x: ax / l * Math.min(1, l), y: ay / l * Math.min(1, l) }; if (g.buttons[0] && g.buttons[0].pressed && !this._gpA) { this.dashReq = { x: 0, y: 0 }; } this._gpA = g.buttons[0] && g.buttons[0].pressed; } }
    return { x: 0, y: 0 };
  }
};
