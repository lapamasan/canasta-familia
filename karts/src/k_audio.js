// ===== audio sintetizado: efectos, motor y musica por circuito =====
const AU = {
  ctx: null, out: null, sfx: null, mus: null, nb: null, last: {}, eng: null,
  init() {
    const unlock = c => { try { const b = c.createBuffer(1, 1, 22050), s = c.createBufferSource(); s.buffer = b; s.connect(c.destination); s.start(0); } catch (e) { } };
    if (this.ctx) { if (this.ctx.state !== 'running') { this.ctx.resume(); unlock(this.ctx); } return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) { }
    try { this.ctx = new AC(); } catch (e) { return; }
    const c = this.ctx; unlock(c); if (c.state !== 'running') c.resume();
    this.out = c.createDynamicsCompressor(); this.out.threshold.value = -12; this.out.ratio.value = 4; this.out.connect(c.destination);
    this.sfx = c.createGain(); this.sfx.connect(this.out);
    this.mus = c.createGain(); this.mus.connect(this.out);
    // eco para la melodia
    this.dly = c.createDelay(1); this.dly.delayTime.value = 0.28; this.fb = c.createGain(); this.fb.gain.value = 0.28; this.dlyOut = c.createGain(); this.dlyOut.gain.value = 0.35;
    this.dly.connect(this.fb); this.fb.connect(this.dly); this.dly.connect(this.dlyOut); this.dlyOut.connect(this.mus);
    const len = c.sampleRate * 2; const b = c.createBuffer(1, len, c.sampleRate); const d = b.getChannelData(0); for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1; this.nb = b;
    this.apply();
  },
  apply() { if (!this.ctx) return; this.sfx.gain.value = 0.6 * SAVE.set.sfx; this.mus.gain.value = 0.34 * SAVE.set.music; },
  tone(f, dur, type, vol, f2, delay, dest) {
    const c = this.ctx; if (!c) return; const t = c.currentTime + (delay || 0);
    const o = c.createOscillator(), g = c.createGain(); o.type = type || 'sine';
    o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(dest || this.sfx); o.start(t); o.stop(t + dur + 0.05);
  },
  noise(dur, vol, freq, type, delay, q, f2) {
    const c = this.ctx; if (!c) return; const t = c.currentTime + (delay || 0);
    const s = c.createBufferSource(); s.buffer = this.nb; const f = c.createBiquadFilter(); f.type = type || 'lowpass'; f.frequency.setValueAtTime(freq || 1000, t); if (f2) f.frequency.exponentialRampToValueAtTime(f2, t + dur); if (q) f.Q.value = q;
    const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(this.sfx); s.start(t, Math.random()); s.stop(t + dur + 0.05);
  },
  // vol segun distancia al jugador
  at(x, z) { const p = GAME.player; if (!p) return 1; const d = Math.hypot(p.x - x, p.z - z); return clamp(1 - d / 70, 0, 1); },
  play(n, k) {
    if (!this.ctx || SAVE.set.sfx <= 0) return; k = k === undefined ? 1 : k; if (k <= 0.02) return;
    const now = performance.now(); const gap = { tick: 60, coin: 40, bump: 120, land: 150, hit: 80, spark: 80 }[n] || 25;
    if (this.last[n] && now - this.last[n] < gap) return; this.last[n] = now;
    const T = (f, d, ty, v, f2, dl) => this.tone(f, d, ty, v * k, f2, dl), Nz = (d, v, f, ty, dl, q, f2) => this.noise(d, v * k, f, ty, dl, q, f2);
    switch (n) {
      case 'beep': T(523, 0.22, 'square', 0.12); T(523, 0.22, 'sine', 0.1); break;
      case 'go': T(1046, 0.5, 'square', 0.13); T(1568, 0.5, 'sine', 0.08); T(784, 0.5, 'triangle', 0.1); break;
      case 'box': [1318, 1568, 2093].forEach((f, i) => T(f, 0.12, 'triangle', 0.1, 0, i * 0.035)); Nz(0.2, 0.08, 6000, 'highpass'); break;
      case 'tick': T(1800, 0.03, 'square', 0.035); break;
      case 'got': T(880, 0.1, 'square', 0.07); T(1318, 0.18, 'triangle', 0.09, 0, 0.06); break;
      case 'coin': T(1568, 0.05, 'square', 0.05); T(2349, 0.16, 'square', 0.05, 0, 0.05); break;
      case 'boost': Nz(0.7, 0.32, 700, 'bandpass', 0, 1.2, 4500); T(220, 0.5, 'sawtooth', 0.06, 660); break;
      case 'mt1': T(880, 0.09, 'triangle', 0.08); break;
      case 'mt2': T(1175, 0.09, 'triangle', 0.08); break;
      case 'mt3': T(1568, 0.12, 'triangle', 0.09); T(2093, 0.12, 'sine', 0.05, 0, 0.05); break;
      case 'hop': T(300, 0.08, 'triangle', 0.08, 520); break;
      case 'land': Nz(0.15, 0.18, 400, 'lowpass'); T(90, 0.12, 'sine', 0.12, 60); break;
      case 'trick': [660, 880, 1320].forEach((f, i) => T(f, 0.1, 'square', 0.05, 0, i * 0.04)); break;
      case 'bump': Nz(0.18, 0.25, 500, 'lowpass', 0, 0, 120); T(110, 0.12, 'square', 0.06, 60); break;
      case 'hit': Nz(0.35, 0.35, 1200, 'lowpass', 0, 0, 200); T(300, 0.4, 'sawtooth', 0.08, 60); break;
      case 'spin': T(900, 0.6, 'triangle', 0.07, 200); Nz(0.5, 0.12, 2500, 'bandpass', 0, 3, 600); break;
      case 'boom': Nz(0.9, 0.55, 900, 'lowpass', 0, 0, 50); T(80, 0.7, 'sine', 0.4, 30); break;
      case 'throw': Nz(0.25, 0.18, 1500, 'bandpass', 0, 1.5, 4000); T(500, 0.15, 'triangle', 0.05, 900); break;
      case 'drop': T(300, 0.12, 'sine', 0.08, 160); break;
      case 'bounce': T(700, 0.06, 'square', 0.04, 500); break;
      case 'splat': Nz(0.4, 0.3, 700, 'lowpass', 0, 0, 200); T(200, 0.3, 'sine', 0.1, 80); break;
      case 'zap': Nz(0.5, 0.35, 3000, 'bandpass', 0, 4, 400); T(1200, 0.4, 'sawtooth', 0.08, 80); break;
      case 'horn': T(233, 0.6, 'sawtooth', 0.12); T(349, 0.6, 'sawtooth', 0.08); Nz(0.6, 0.2, 500, 'lowpass', 0, 0, 2000); break;
      case 'star': [523, 659, 784, 1046].forEach((f, i) => T(f, 0.15, 'square', 0.05, 0, i * 0.06)); break;
      case 'grow': T(150, 0.8, 'square', 0.08, 600); break;
      case 'shrink': T(900, 0.6, 'square', 0.06, 180); break;
      case 'buzz': T(170, 0.5, 'sawtooth', 0.08, 190); T(173, 0.5, 'sawtooth', 0.06, 188); break;
      case 'lap': [784, 988, 1175, 1568].forEach((f, i) => T(f, 0.14, 'square', 0.07, 0, i * 0.08)); break;
      case 'final': [523, 523, 784, 1046, 988, 1046].forEach((f, i) => T(f, 0.16, 'square', 0.08, 0, i * 0.1)); break;
      case 'win': [523, 659, 784, 1046, 784, 1046, 1318].forEach((f, i) => T(f, 0.24, 'square', 0.08, 0, i * 0.11)); [262, 330, 392].forEach(f => T(f, 1.2, 'triangle', 0.07, 0, 0.66)); break;
      case 'lose': [440, 415, 392, 370].forEach((f, i) => T(f, 0.3, 'triangle', 0.09, 0, i * 0.16)); break;
      case 'tap': T(900, 0.04, 'sine', 0.08); break;
      case 'ok': T(700, 0.06, 'triangle', 0.09); T(1050, 0.08, 'triangle', 0.09, 0, 0.05); break;
      case 'back': T(500, 0.07, 'triangle', 0.08, 350); break;
      case 'splash': Nz(0.6, 0.3, 2500, 'lowpass', 0, 0, 300); break;
      case 'wrong': T(200, 0.2, 'square', 0.06); T(160, 0.25, 'square', 0.06, 0, 0.18); break;
      case 'slip': Nz(0.5, 0.12, 900, 'bandpass', 0, 2, 2500); T(400, 0.4, 'sine', 0.04, 800); break;
    }
  },
  // motor continuo del jugador
  engineStart() {
    const c = this.ctx; if (!c || this.eng) return;
    const e = {}; e.g = c.createGain(); e.g.gain.value = 0; e.f = c.createBiquadFilter(); e.f.type = 'lowpass'; e.f.frequency.value = 900; e.f.Q.value = 2;
    e.o1 = c.createOscillator(); e.o1.type = 'sawtooth'; e.o2 = c.createOscillator(); e.o2.type = 'square';
    e.o1.connect(e.f); e.o2.connect(e.f); e.f.connect(e.g); e.g.connect(this.sfx);
    e.ns = c.createBufferSource(); e.ns.buffer = this.nb; e.ns.loop = true; e.nf = c.createBiquadFilter(); e.nf.type = 'bandpass'; e.nf.frequency.value = 2200; e.nf.Q.value = 3;
    e.ng = c.createGain(); e.ng.gain.value = 0; e.ns.connect(e.nf); e.nf.connect(e.ng); e.ng.connect(this.sfx);
    e.rs = c.createBufferSource(); e.rs.buffer = this.nb; e.rs.loop = true; e.rf = c.createBiquadFilter(); e.rf.type = 'lowpass'; e.rf.frequency.value = 260; e.rg = c.createGain(); e.rg.gain.value = 0; e.rs.connect(e.rf); e.rf.connect(e.rg); e.rg.connect(this.sfx);
    e.o1.start(); e.o2.start(); e.ns.start(); e.rs.start(); this.eng = e;
  },
  engineSet(speed, vmax, boost, drift, off, air, on) {
    const e = this.eng; if (!e) return; const c = this.ctx, t = c.currentTime;
    const r = clamp(speed / vmax, 0, 1.4); const f = 48 + r * 120 + (boost ? 30 : 0) + (air ? 20 : 0);
    e.o1.frequency.setTargetAtTime(f, t, 0.05); e.o2.frequency.setTargetAtTime(f * 0.502, t, 0.05);
    e.f.frequency.setTargetAtTime(500 + r * 1800 + (boost ? 900 : 0), t, 0.08);
    e.g.gain.setTargetAtTime(on ? 0.045 + r * 0.03 : 0, t, 0.1);
    e.ng.gain.setTargetAtTime(on && drift ? 0.05 : 0, t, 0.05); e.nf.frequency.setTargetAtTime(1800 + r * 900, t, 0.1);
    e.rg.gain.setTargetAtTime(on && off && !air ? 0.12 * r : 0, t, 0.08);
  },
  engineStop() { const e = this.eng; if (!e) return; try { e.o1.stop(); e.o2.stop(); e.ns.stop(); e.rs.stop(); } catch (x) { } e.g.disconnect(); e.ng.disconnect(); e.rg.disconnect(); this.eng = null; }
};

// ---------- musica procedural ----------
const SCALES = { major: [0, 2, 4, 5, 7, 9, 11], mixo: [0, 2, 4, 5, 7, 9, 10], dorian: [0, 2, 3, 5, 7, 9, 10], minor: [0, 2, 3, 5, 7, 8, 10], phryg: [0, 1, 3, 5, 7, 8, 10] };
const PROGS = [[0, 4, 5, 3], [0, 5, 3, 4], [5, 3, 0, 4], [0, 3, 4, 4], [3, 4, 2, 5], [0, 6, 5, 4], [0, 2, 3, 4], [5, 4, 3, 4]];
const MUS = {
  on: false, timer: null, step: 0, next: 0, tempo: 1, song: null, muted: false,
  midi(n) { return 440 * Math.pow(2, (n - 69) / 12); },
  compose(p) {
    const r = RNG(p.seed * 31 + 7); const sc = SCALES[p.mode] || SCALES.major;
    const deg = (d, oct) => { const o = Math.floor(d / 7); const k = ((d % 7) + 7) % 7; return p.root + sc[k] + 12 * (o + (oct || 0)); };
    const progA = PROGS[Math.floor(r() * PROGS.length)], progB = PROGS[Math.floor(r() * PROGS.length)];
    // motivo ritmico (16 semicorcheas por compas, 2 compases)
    const rhythms = [[1, 0, 0, 1, 0, 0, 1, 0, 1, 0, 1, 0, 1, 0, 0, 0], [1, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 1, 1, 0, 0], [1, 0, 0, 0, 1, 0, 1, 0, 1, 0, 0, 1, 0, 0, 1, 0], [1, 1, 0, 1, 0, 0, 1, 0, 1, 0, 0, 0, 1, 0, 1, 0]];
    const rhA = rhythms[Math.floor(r() * 4)], rhB = rhythms[Math.floor(r() * 4)];
    const mel = (prog, rh) => {
      const out = []; let cur = 7 + Math.floor(r() * 3);
      for (let bar = 0; bar < 4; bar++) {
        const ch = prog[bar]; const tones = [ch, ch + 2, ch + 4, ch + 7];
        const pat = bar % 2 ? rh.map((v, i) => i > 11 ? (r() < 0.5 ? v : 0) : v) : rh;
        for (let s = 0; s < 16; s++) {
          if (!pat[s]) { out.push(null); continue; }
          if (s % 4 === 0) { let best = tones[0] + 7, bd = 99; for (const t of tones) for (const o of [0, 7]) { const v = t + o; if (Math.abs(v - cur) < bd) { bd = Math.abs(v - cur); best = v; } } cur = best; }
          else cur += pick2([-1, 1, -2, 2, 0, 1, -1], r);
          cur = clamp(cur, 4, 14); let len = 1; while (s + len < 16 && !pat[s + len] && len < 4) len++;
          out.push({ d: cur, len });
        }
      }
      return out;
    };
    const melA = mel(progA, rhA), melA2 = mel(progA, rhA), melB = mel(progB, rhB);
    const bassPat = pick2([[1, 0, 1, 1, 0, 1, 1, 0], [1, 1, 0, 1, 1, 0, 1, 1], [1, 0, 1, 0, 1, 0, 1, 1], [1, 0, 0, 1, 1, 0, 1, 0]], r);
    const bassOct = pick2([[0, 0, 1, 0, 0, 1, 0, 0], [0, 1, 0, 0, 1, 0, 0, 1], [0, 0, 0, 0, 1, 0, 1, 0]], r);
    const drums = p.bpm >= 136 ? 'four' : pick2(['rock', 'four', 'shuffle'], r);
    const stab = r() < 0.5;
    this.song = { p, deg, sections: [[progA, melA], [progA, melA2], [progB, melB], [progA, melA]], bassPat, bassOct, drums, stab, lead: pick2(['square', 'square', 'triangle', 'sawtooth'], r) };
  },
  play(p) { if (!AU.ctx) return; this.stop(); this.compose(p); this.on = true; this.step = 0; this.tempo = 1; this.next = AU.ctx.currentTime + 0.1; this.timer = setInterval(() => this.tick(), 30); },
  stop() { this.on = false; if (this.timer) clearInterval(this.timer); this.timer = null; },
  tick() {
    const c = AU.ctx; if (!c || !this.on) return; const sg = this.song;
    const spb = 60 / (sg.p.bpm * this.tempo) / 4;
    while (this.next < c.currentTime + 0.12) { if (!this.muted && SAVE.set.music > 0) this.note16(this.step, this.next, spb); this.next += spb; this.step++; }
  },
  note16(s, t, spb) {
    const sg = this.song, m = AU.mus; const bar = Math.floor(s / 16), b16 = s % 16; const sec = sg.sections[Math.floor(bar / 4) % 4]; const bi = bar % 4;
    const prog = sec[0], ch = prog[bi]; const D = sg.deg;
    // bateria
    const kick = sg.drums === 'four' ? b16 % 4 === 0 : (b16 === 0 || b16 === 8 || (b16 === 10 && bi % 2));
    if (kick) this.kick(t);
    if (b16 === 4 || b16 === 12) this.snare(t, 0.13);
    if (bi === 3 && Math.floor(bar / 4) % 4 === 3 && b16 >= 12) this.snare(t, 0.08);
    if (b16 % 2 === 0) this.hat(t, b16 % 4 === 2 ? 0.05 : 0.025); else if (sg.drums !== 'rock') this.hat(t, 0.015);
    // bajo (corcheas)
    if (b16 % 2 === 0) { const e = b16 / 2; if (sg.bassPat[e]) this.tn(this.midi(D(ch, -2) + (sg.bassOct[e] ? 12 : 0)), spb * 1.7, 'triangle', 0.17, t, m); }
    // acordes
    if (sg.stab) { if (b16 % 4 === 2) for (const k of [0, 2, 4]) this.tn(this.midi(D(ch + k, -1)), spb * 1.4, 'square', 0.018, t, m); }
    else if (b16 === 0) for (const k of [0, 2, 4]) this.tn(this.midi(D(ch + k, -1)), spb * 15, 'triangle', 0.03, t, m, true);
    // arpegio en la ultima vuelta
    if (this.tempo > 1.05 && b16 % 2 === 1) { const k = [0, 2, 4, 7][(s >> 1) % 4]; this.tn(this.midi(D(ch + k, 0)), spb * 0.9, 'sawtooth', 0.016, t, m); }
    // melodia
    const n = sec[1][bi * 16 + b16]; if (n) { const f = this.midi(D(n.d, 0)); this.tn(f, spb * n.len * 0.95, sg.lead, sg.lead === 'sawtooth' ? 0.03 : 0.045, t, m, false, true); }
  },
  tn(f, dur, type, vol, t, dest, pad, echo) {
    const c = AU.ctx; const o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.value = f;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + (pad ? 0.08 : 0.008)); g.gain.setValueAtTime(vol, t + dur * 0.6); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(dest); if (echo) g.connect(AU.dly); o.start(t); o.stop(t + dur + 0.05);
  },
  kick(t) { const c = AU.ctx; const o = c.createOscillator(), g = c.createGain(); o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.12); g.gain.setValueAtTime(0.42, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.18); o.connect(g); g.connect(AU.mus); o.start(t); o.stop(t + 0.2); },
  snare(t, v) { const c = AU.ctx; const s = c.createBufferSource(); s.buffer = AU.nb; const f = c.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 1400; const g = c.createGain(); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.14); s.connect(f); f.connect(g); g.connect(AU.mus); s.start(t, Math.random()); s.stop(t + 0.15); const o = c.createOscillator(), g2 = c.createGain(); o.frequency.value = 190; g2.gain.setValueAtTime(v * 0.6, t); g2.gain.exponentialRampToValueAtTime(0.001, t + 0.08); o.connect(g2); g2.connect(AU.mus); o.start(t); o.stop(t + 0.1); },
  hat(t, v) { const c = AU.ctx; const s = c.createBufferSource(); s.buffer = AU.nb; const f = c.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 8000; const g = c.createGain(); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.04); s.connect(f); f.connect(g); g.connect(AU.mus); s.start(t, Math.random()); s.stop(t + 0.05); }
};
