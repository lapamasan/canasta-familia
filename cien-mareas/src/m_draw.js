// ===== CIEN MAREAS — dibujo =====
let cv, ctx, VW = 0, VH = 0, DPR = 1, PPM = 32, CAM = { x: 15, y: 9 }, FLOOR = null, FLOOR_KEY = '', SPR = {}, SPR_PPM = 0, TIME = 0;
const TAU = Math.PI * 2;

function resize() {
  DPR = Math.min(2, window.devicePixelRatio || 1);
  VW = window.innerWidth; VH = window.innerHeight;
  cv.width = Math.round(VW * DPR); cv.height = Math.round(VH * DPR);
  cv.style.width = VW + 'px'; cv.style.height = VH + 'px';
  PPM = Math.max(22, Math.min(VW / 23, VH / 11.5));
  FLOOR_KEY = ''; SPR = {}; SPR_PPM = 0;
}
const SX = x => (x - CAM.x) * PPM + VW / 2, SY = y => (y - CAM.y) * PPM + VH / 2;

// ---------- utilidades de pintura ----------
function mkCanvas(w, h) { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c; }
function rgba(hex, a) { const n = parseInt(hex.slice(1), 16); return 'rgba(' + (n >> 16 & 255) + ',' + (n >> 8 & 255) + ',' + (n & 255) + ',' + a + ')'; }
function shade(hex, k) { const n = parseInt(hex.slice(1), 16); let r = n >> 16 & 255, g = n >> 8 & 255, b = n & 255; if (k > 0) { r += (255 - r) * k; g += (255 - g) * k; b += (255 - b) * k; } else { r *= 1 + k; g *= 1 + k; b *= 1 + k; } return 'rgb(' + (r | 0) + ',' + (g | 0) + ',' + (b | 0) + ')'; }
function ball(c, x, y, r, col, lightA) {
  const g = c.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r);
  g.addColorStop(0, shade(col, 0.45)); g.addColorStop(0.55, col); g.addColorStop(1, shade(col, -0.45));
  c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
}
function glow(x, y, r, col, a) { const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, rgba(col, a)); g.addColorStop(1, rgba(col, 0)); ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2); }

// ---------- suelo del barrio (se pre-renderiza) ----------
function buildFloor() {
  const r = W.r, B = BARRIOS[r.b]; const S = PPM * DPR;
  const c = mkCanvas(ARENA_W * S, ARENA_H * S), g = c.getContext('2d');
  let seed = r.b * 7777 + 13; const rr = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  g.fillStyle = B.floor; g.fillRect(0, 0, c.width, c.height);
  const w = c.width, h = c.height;
  const deco = B.deco;
  if (deco === 'planks') {
    const ph = 0.55 * S; for (let y = 0, i = 0; y < h; y += ph, i++) { const off = (i % 3) * 1.7 * S; for (let x = -off; x < w; x += 3.4 * S) { const k = rr() * 0.12 - 0.06; g.fillStyle = shade(B.wood, k - 0.1); g.fillRect(x + 1, y + 1, 3.4 * S - 2, ph - 2); g.fillStyle = 'rgba(255,220,170,0.06)'; g.fillRect(x + 1, y + 1, 3.4 * S - 2, ph * 0.25); for (let q = 0; q < 3; q++) { g.strokeStyle = 'rgba(40,20,10,0.18)'; g.lineWidth = 1; g.beginPath(); const yy = y + ph * (0.3 + rr() * 0.5); g.moveTo(x + 4, yy); g.bezierCurveTo(x + S, yy + rr() * 3, x + 2 * S, yy - rr() * 3, x + 3.3 * S, yy); g.stroke(); } g.fillStyle = 'rgba(20,12,6,0.6)'; g.beginPath(); g.arc(x + 0.2 * S, y + ph / 2, S * 0.035, 0, TAU); g.arc(x + 3.2 * S, y + ph / 2, S * 0.035, 0, TAU); g.fill(); } g.fillStyle = 'rgba(8,20,30,0.75)'; g.fillRect(0, y + ph - 2, w, 2.5); }
  } else if (deco === 'tiles') {
    const t = 1.5 * S; for (let y = 0; y < h; y += t) for (let x = 0; x < w; x += t) { const k = ((x / t + y / t) % 2 ? 0.05 : -0.05) + rr() * 0.06; g.fillStyle = shade(B.floor2, k); g.fillRect(x + 1.5, y + 1.5, t - 3, t - 3); g.fillStyle = 'rgba(255,255,255,0.05)'; g.fillRect(x + 1.5, y + 1.5, t - 3, t * 0.2); }
    for (let i = 0; i < 14; i++) { const x = rr() * w, y = rr() * h, rx = (0.8 + rr() * 1.5) * S; const gg = g.createRadialGradient(x, y, 0, x, y, rx); gg.addColorStop(0, 'rgba(120,200,220,0.22)'); gg.addColorStop(1, 'rgba(120,200,220,0)'); g.fillStyle = gg; g.beginPath(); g.ellipse(x, y, rx, rx * 0.6, rr() * 3, 0, TAU); g.fill(); }
  } else if (deco === 'rails') {
    g.fillStyle = B.floor2; for (let y = 0; y < h; y += 2 * S) { g.fillRect(0, y, w, S * 0.08); }
    for (const yy of [0.3, 0.7]) { const y = yy * h; g.fillStyle = '#2a2a33'; g.fillRect(0, y - S * 0.9, w, S * 1.8); for (let x = 0; x < w; x += 0.7 * S) { g.fillStyle = '#4a3b2e'; g.fillRect(x, y - S * 0.85, S * 0.35, S * 1.7); } g.fillStyle = '#9aa3ad'; g.fillRect(0, y - S * 0.55, w, S * 0.12); g.fillRect(0, y + S * 0.43, w, S * 0.12); g.fillStyle = 'rgba(255,255,255,0.25)'; g.fillRect(0, y - S * 0.55, w, S * 0.03); g.fillRect(0, y + S * 0.43, w, S * 0.03); }
    g.fillStyle = '#e8c04a'; for (let x = 0; x < w; x += 1.2 * S) { g.fillRect(x, h * 0.5 - S * 0.06, S * 0.7, S * 0.12); }
  } else if (deco === 'salt') {
    for (let i = 0; i < 220; i++) { const x = rr() * w, y = rr() * h, s = (0.4 + rr() * 1.4) * S; g.fillStyle = rr() < 0.5 ? 'rgba(255,255,255,0.10)' : 'rgba(200,220,235,0.08)'; g.beginPath(); for (let k = 0; k < 6; k++) { const a = k / 6 * TAU + rr() * 0.4; g.lineTo(x + Math.cos(a) * s, y + Math.sin(a) * s * 0.8); } g.fill(); g.strokeStyle = 'rgba(255,255,255,0.12)'; g.stroke(); }
    for (let i = 0; i < 6; i++) { const x = rr() * w, y = rr() * h; const gg = g.createRadialGradient(x, y, 0, x, y, 3 * S); gg.addColorStop(0, 'rgba(90,150,190,0.3)'); gg.addColorStop(1, 'rgba(90,150,190,0)'); g.fillStyle = gg; g.fillRect(x - 3 * S, y - 3 * S, 6 * S, 6 * S); }
  } else if (deco === 'plates') {
    const t = 2.5 * S; for (let y = 0; y < h; y += t) for (let x = 0; x < w; x += t) { g.fillStyle = shade(B.floor2, rr() * 0.1 - 0.05); g.fillRect(x + 2, y + 2, t - 4, t - 4); g.fillStyle = 'rgba(255,200,150,0.05)'; g.fillRect(x + 2, y + 2, t - 4, 3); for (const [a, b] of [[0.1, 0.1], [0.9, 0.1], [0.1, 0.9], [0.9, 0.9]]) { g.fillStyle = 'rgba(0,0,0,0.5)'; g.beginPath(); g.arc(x + t * a, y + t * b, S * 0.06, 0, TAU); g.fill(); g.fillStyle = 'rgba(255,220,180,0.25)'; g.beginPath(); g.arc(x + t * a - 1, y + t * b - 1, S * 0.03, 0, TAU); g.fill(); } }
    for (let i = 0; i < 12; i++) { g.fillStyle = 'rgba(140,70,30,0.18)'; g.beginPath(); g.ellipse(rr() * w, rr() * h, rr() * 2 * S, rr() * S, rr() * 3, 0, TAU); g.fill(); }
  } else if (deco === 'glass') {
    const t = 3 * S; g.strokeStyle = 'rgba(160,240,255,0.18)'; g.lineWidth = 2; for (let x = 0; x < w; x += t) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); } for (let y = 0; y < h; y += t) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
    for (let i = 0; i < 40; i++) { g.strokeStyle = 'rgba(120,220,255,0.07)'; g.lineWidth = 1 + rr() * 2; g.beginPath(); const x = rr() * w, y = rr() * h; g.arc(x, y, rr() * 2 * S, 0, TAU); g.stroke(); }
  } else if (deco === 'roof') {
    const tw = 0.9 * S, th = 0.6 * S; for (let y = 0, i = 0; y < h; y += th, i++) for (let x = (i % 2) * tw / 2 - tw; x < w; x += tw) { g.fillStyle = shade('#9a4a3a', rr() * 0.12 - 0.08); g.beginPath(); g.ellipse(x + tw / 2, y + th, tw / 2, th * 0.9, 0, Math.PI, TAU); g.fill(); g.strokeStyle = 'rgba(30,10,10,0.35)'; g.stroke(); }
    g.fillStyle = 'rgba(40,20,30,0.35)'; g.fillRect(0, 0, w, h);
  } else if (deco === 'grid') {
    const t = 1 * S; for (let y = 0; y < h; y += t) for (let x = 0; x < w; x += t) { g.fillStyle = shade(B.floor2, rr() * 0.08 - 0.04); g.fillRect(x + 1, y + 1, t - 2, t - 2); }
    g.strokeStyle = 'rgba(138,247,255,0.16)'; g.lineWidth = 2; for (let i = 0; i < 10; i++) { g.beginPath(); let x = rr() * w, y = rr() * h; g.moveTo(x, y); for (let k = 0; k < 6; k++) { if (rr() < 0.5) x += (rr() - 0.5) * 8 * S; else y += (rr() - 0.5) * 8 * S; g.lineTo(x, y); } g.stroke(); }
  } else if (deco === 'blocks') {
    for (let i = 0; i < 70; i++) { const x = rr() * w, y = rr() * h, s = (1 + rr() * 1.6) * S; g.fillStyle = shade(B.floor2, rr() * 0.14 - 0.07); g.save(); g.translate(x, y); g.rotate(rr() * 3); g.fillRect(-s / 2, -s / 2, s, s); g.fillStyle = 'rgba(255,255,255,0.05)'; g.fillRect(-s / 2, -s / 2, s, s * 0.2); g.restore(); }
  } else if (deco === 'spiral') {
    const cx = w / 2, cy = h / 2; for (let rad = 1; rad < 20; rad++) { g.strokeStyle = rad % 2 ? 'rgba(255,226,122,0.06)' : 'rgba(0,0,0,0.12)'; g.lineWidth = S * 0.5; g.beginPath(); g.arc(cx, cy, rad * S, 0, TAU); g.stroke(); }
    for (let k = 0; k < 24; k++) { g.strokeStyle = 'rgba(0,0,0,0.15)'; g.lineWidth = 2; g.beginPath(); g.moveTo(cx, cy); for (let s = 0; s < 40; s++) { const a = k / 24 * TAU + s * 0.05, rd = s * 0.5 * S; g.lineTo(cx + Math.cos(a) * rd, cy + Math.sin(a) * rd); } g.stroke(); }
  }
  // ruido y desgaste
  for (let i = 0; i < 900; i++) { g.fillStyle = rr() < 0.5 ? 'rgba(0,0,0,0.07)' : 'rgba(255,255,255,0.035)'; const s = rr() * 3 + 1; g.fillRect(rr() * w, rr() * h, s, s); }
  // borde elevado
  const bw = S * 0.35; g.strokeStyle = 'rgba(0,0,0,0.5)'; g.lineWidth = bw * 2; g.strokeRect(0, 0, w, h);
  g.strokeStyle = rgba(B.acc, 0.25); g.lineWidth = 2; g.strokeRect(bw, bw, w - 2 * bw, h - 2 * bw);
  // viñeta interior
  const vg = g.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.3, w / 2, h / 2, Math.max(w, h) * 0.7); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.35)'); g.fillStyle = vg; g.fillRect(0, 0, w, h);
  FLOOR = c; FLOOR_KEY = r.n + '_' + PPM;
}

// ---------- sprites de enemigos (cuerpo, pre-renderizado) ----------
function enemySprite(type) {
  const key = type; if (SPR[key]) return SPR[key];
  const d = ETYPES[type], S = PPM * DPR, R = d.r * S, pad = R * 0.9, size = (R + pad) * 2;
  const c = mkCanvas(size, size), g = c.getContext('2d'); const cx = size / 2, cy = size / 2;
  g.lineJoin = 'round'; g.lineCap = 'round';
  const outline = (w) => { g.strokeStyle = 'rgba(5,10,20,0.85)'; g.lineWidth = w || Math.max(2, R * 0.12); g.stroke(); };
  switch (type) {
    case 'arrastrado':
      for (let i = 0; i < 4; i++) { const a = Math.PI + (i - 1.5) * 0.45; g.strokeStyle = d.col2; g.lineWidth = R * 0.32; g.beginPath(); g.moveTo(cx, cy); g.quadraticCurveTo(cx + Math.cos(a) * R * 1.3, cy + Math.sin(a) * R * 1.0 + R * 0.3, cx + Math.cos(a) * R * 1.75, cy + Math.sin(a) * R * 1.5); g.stroke(); }
      g.beginPath(); g.ellipse(cx, cy, R, R * 0.92, 0, 0, TAU); outline(R * 0.22); ball(g, cx, cy, R, d.col); break;
    case 'corredor':
      g.beginPath(); g.moveTo(cx + R * 1.35, cy); g.quadraticCurveTo(cx, cy - R * 1.05, cx - R * 1.1, cy - R * 0.2); g.lineTo(cx - R * 1.1, cy + R * 0.2); g.quadraticCurveTo(cx, cy + R * 1.05, cx + R * 1.35, cy); outline(R * 0.24);
      { const gg = g.createLinearGradient(cx - R, cy - R, cx + R, cy + R); gg.addColorStop(0, shade(d.col, 0.35)); gg.addColorStop(1, shade(d.col, -0.35)); g.fillStyle = gg; g.fill(); }
      g.strokeStyle = d.col2; g.lineWidth = R * 0.12; for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(cx - R * 0.6 + i * R * 0.5, cy - R * 0.55); g.lineTo(cx - R * 0.4 + i * R * 0.5, cy + R * 0.55); g.stroke(); } break;
    case 'pua':
      g.fillStyle = d.col2; for (let i = 0; i < 14; i++) { const a = i / 14 * TAU; g.beginPath(); g.moveTo(cx + Math.cos(a - 0.18) * R * 0.8, cy + Math.sin(a - 0.18) * R * 0.8); g.lineTo(cx + Math.cos(a) * R * 1.55, cy + Math.sin(a) * R * 1.55); g.lineTo(cx + Math.cos(a + 0.18) * R * 0.8, cy + Math.sin(a + 0.18) * R * 0.8); g.fill(); g.strokeStyle = 'rgba(5,10,20,0.7)'; g.lineWidth = 1.5; g.stroke(); }
      g.beginPath(); g.arc(cx, cy, R * 0.9, 0, TAU); outline(); ball(g, cx, cy, R * 0.9, d.col); break;
    case 'blindado':
      g.beginPath(); g.arc(cx, cy, R * 0.9, 0, TAU); outline(R * 0.18); ball(g, cx, cy, R * 0.9, d.col2);
      g.beginPath(); g.arc(cx, cy, R * 1.15, -1.05, 1.05); g.arc(cx, cy, R * 0.72, 1.05, -1.05, true); g.closePath(); outline(R * 0.2);
      { const gg = g.createLinearGradient(cx, cy - R, cx + R, cy + R); gg.addColorStop(0, '#e6eef4'); gg.addColorStop(0.5, '#8fa3b3'); gg.addColorStop(1, '#4a5a68'); g.fillStyle = gg; g.fill(); }
      g.fillStyle = 'rgba(255,255,255,0.6)'; for (const a of [-0.6, 0, 0.6]) { g.beginPath(); g.arc(cx + Math.cos(a) * R * 0.95, cy + Math.sin(a) * R * 0.95, R * 0.07, 0, TAU); g.fill(); } break;
    case 'hinchado':
      g.beginPath(); g.arc(cx, cy, R, 0, TAU); outline(R * 0.16); ball(g, cx, cy, R, d.col);
      g.fillStyle = rgba('#3c6a1c', 0.55); for (let i = 0; i < 9; i++) { const a = i * 2.4, rd = R * (0.3 + (i % 3) * 0.22); g.beginPath(); g.arc(cx + Math.cos(a) * rd, cy + Math.sin(a) * rd, R * 0.11, 0, TAU); g.fill(); }
      g.fillStyle = '#e8f5c8'; for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; g.beginPath(); g.moveTo(cx + Math.cos(a) * R * 0.95, cy + Math.sin(a) * R * 0.95); g.lineTo(cx + Math.cos(a) * R * 1.22, cy + Math.sin(a) * R * 1.22); g.lineTo(cx + Math.cos(a + 0.12) * R * 0.95, cy + Math.sin(a + 0.12) * R * 0.95); g.fill(); } break;
    case 'nodriza':
      g.beginPath(); g.arc(cx, cy, R, 0, TAU); outline(R * 0.16); ball(g, cx, cy, R, d.col);
      g.fillStyle = '#fff'; g.fillRect(cx - R * 0.12, cy - R * 0.5, R * 0.24, R); g.fillRect(cx - R * 0.5, cy - R * 0.12, R, R * 0.24);
      g.strokeStyle = rgba('#ffffff', 0.5); g.lineWidth = R * 0.08; g.beginPath(); g.arc(cx, cy, R * 1.25, 0, TAU); g.stroke(); break;
    case 'topo':
      g.beginPath(); g.ellipse(cx, cy, R * 1.05, R * 0.95, 0, 0, TAU); outline(R * 0.18); ball(g, cx, cy, R, d.col);
      g.fillStyle = '#f0c0a0'; g.beginPath(); g.ellipse(cx + R * 0.75, cy, R * 0.3, R * 0.22, 0, 0, TAU); g.fill();
      g.fillStyle = '#e8e0d0'; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(cx + R * 0.55, cy + s * R * 0.75, R * 0.28, R * 0.16, s * 0.5, 0, TAU); g.fill(); } break;
    case 'remolcador':
      g.strokeStyle = d.col2; g.lineWidth = R * 0.16; for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(cx - R * 0.2 + i * R * 0.25, cy + s * R * 0.6); g.lineTo(cx - R * 0.5 + i * R * 0.3, cy + s * R * 1.3); g.stroke(); }
      g.beginPath(); g.ellipse(cx, cy, R * 0.95, R * 0.8, 0, 0, TAU); outline(R * 0.18); ball(g, cx, cy, R * 0.9, d.col);
      g.strokeStyle = '#d8e0ff'; g.lineWidth = R * 0.18; g.beginPath(); g.arc(cx + R * 1.1, cy, R * 0.35, -2.2, 2.2); g.stroke(); break;
    case 'medusa':
      g.strokeStyle = rgba(d.col, 0.6); g.lineWidth = R * 0.1; for (let i = 0; i < 7; i++) { const a = Math.PI + (i - 3) * 0.28; g.beginPath(); g.moveTo(cx + Math.cos(a) * R * 0.6, cy + Math.sin(a) * R * 0.6); g.quadraticCurveTo(cx + Math.cos(a) * R * 1.2, cy + Math.sin(a) * R * 1.2 + (i % 2 ? 4 : -4), cx + Math.cos(a) * R * 1.75, cy + Math.sin(a) * R * 1.7); g.stroke(); }
      { const gg = g.createRadialGradient(cx, cy, R * 0.1, cx, cy, R); gg.addColorStop(0, 'rgba(255,255,255,0.9)'); gg.addColorStop(0.5, rgba(d.col, 0.75)); gg.addColorStop(1, rgba(d.col2, 0.55)); g.fillStyle = gg; g.beginPath(); g.arc(cx, cy, R, 0, TAU); g.fill(); g.strokeStyle = rgba('#e0f6ff', 0.8); g.lineWidth = R * 0.08; g.stroke(); } break;
    case 'lapa':
      g.beginPath(); g.arc(cx, cy, R, 0, TAU); outline(R * 0.2); ball(g, cx, cy, R, d.col);
      g.strokeStyle = rgba(d.col2, 0.7); g.lineWidth = R * 0.12; for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; g.beginPath(); g.moveTo(cx + Math.cos(a) * R * 0.25, cy + Math.sin(a) * R * 0.25); g.lineTo(cx + Math.cos(a) * R * 0.9, cy + Math.sin(a) * R * 0.9); g.stroke(); } break;
    case 'mazo':
      g.beginPath(); g.arc(cx, cy, R * 0.92, 0, TAU); outline(R * 0.16); ball(g, cx, cy, R * 0.92, d.col);
      for (const s of [-1, 1]) { g.beginPath(); g.arc(cx + R * 0.35, cy + s * R * 0.85, R * 0.32, 0, TAU); outline(); ball(g, cx + R * 0.35, cy + s * R * 0.85, R * 0.32, shade(d.col, -0.2)); }
      g.fillStyle = '#5a4a40'; g.fillRect(cx + R * 0.3, cy - R * 0.07, R * 0.9, R * 0.14); g.beginPath(); g.rect(cx + R * 1.05, cy - R * 0.45, R * 0.42, R * 0.9); outline(); g.fillStyle = '#8a8a96'; g.fill(); break;
    case 'saltador':
      g.strokeStyle = d.col2; g.lineWidth = R * 0.25; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(cx - R * 0.2, cy + s * R * 0.4); g.lineTo(cx - R * 0.9, cy + s * R * 1.1); g.lineTo(cx - R * 0.2, cy + s * R * 1.3); g.stroke(); g.beginPath(); g.moveTo(cx + R * 0.4, cy + s * R * 0.5); g.lineTo(cx + R * 0.9, cy + s * R * 0.9); g.stroke(); }
      g.beginPath(); g.ellipse(cx, cy, R * 1.0, R * 0.85, 0, 0, TAU); outline(R * 0.18); ball(g, cx, cy, R * 0.92, d.col); break;
    case 'fantasma':
      { const gg = g.createRadialGradient(cx, cy, 0, cx, cy, R * 1.3); gg.addColorStop(0, 'rgba(230,236,255,0.95)'); gg.addColorStop(0.6, 'rgba(180,190,255,0.6)'); gg.addColorStop(1, 'rgba(120,130,220,0)'); g.fillStyle = gg; g.beginPath(); g.moveTo(cx + R, cy); g.arc(cx, cy, R, 0, Math.PI, true); for (let i = 0; i <= 5; i++) g.lineTo(cx - R + i * R * 0.4 - R * 0.2, cy - R * 0.2 + (i % 2 ? R * 0.9 : R * 0.6)); g.fill(); g.beginPath(); g.arc(cx, cy, R * 1.0, 0, TAU); g.fill(); } break;
    case 'vigia':
      g.beginPath(); g.arc(cx, cy, R * 0.95, 0, TAU); outline(R * 0.18); ball(g, cx, cy, R * 0.95, '#5a2a30');
      g.beginPath(); g.arc(cx + R * 0.15, cy, R * 0.55, 0, TAU); g.fillStyle = '#fff2f2'; g.fill(); g.fillStyle = '#ff3a3a'; g.beginPath(); g.arc(cx + R * 0.35, cy, R * 0.28, 0, TAU); g.fill(); g.fillStyle = '#200'; g.beginPath(); g.arc(cx + R * 0.42, cy, R * 0.12, 0, TAU); g.fill();
      g.fillStyle = '#3a3a40'; g.fillRect(cx + R * 0.7, cy - R * 0.12, R * 0.65, R * 0.24); break;
    case 'reflector':
      g.beginPath(); g.arc(cx, cy, R * 0.95, 0, TAU); outline(R * 0.16); ball(g, cx, cy, R * 0.95, d.col2);
      g.beginPath(); g.arc(cx + R * 0.35, cy, R * 0.85, -1.2, 1.2); g.lineTo(cx + R * 0.35, cy); g.closePath();
      { const gg = g.createLinearGradient(cx, cy - R, cx + R, cy + R); gg.addColorStop(0, '#ffffff'); gg.addColorStop(0.4, '#cfe8f6'); gg.addColorStop(0.7, '#ffffff'); gg.addColorStop(1, '#8ab0c8'); g.fillStyle = gg; g.fill(); outline(R * 0.12); } break;
  }
  const o = { c, s: size / S, half: size / 2 / S };
  SPR[key] = o; return o;
}

// ---------- Vera ----------
function drawVera() {
  const x = SX(P.x), y = SY(P.y), R = P.r * PPM * 1.15;
  ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.beginPath(); ctx.ellipse(x + R * 0.15, y + R * 0.55, R * 1.05, R * 0.6, 0, 0, TAU); ctx.fill();
  // fantasmas del impulso
  if (P.dash) { for (let i = 1; i <= 4; i++) { const k = i / 5; const gx = SX(lerp(P.x, P.dash.sx, k * 0.9)), gy = SY(lerp(P.y, P.dash.sy, k * 0.9)); ctx.globalAlpha = 0.35 * (1 - k); ctx.fillStyle = '#7ff5e0'; ctx.beginPath(); ctx.arc(gx, gy, R, 0, TAU); ctx.fill(); } ctx.globalAlpha = 1; }
  const blink = (P.imm > 0 && Math.floor(TIME * 20) % 2 === 0) || P.inv > 0.3 && !P.dash;
  ctx.save(); ctx.translate(x, y);
  const bob = P.moving ? Math.sin(P.walk) * 0.06 : 0;
  ctx.scale(1 + bob, 1 - bob);
  if (blink) ctx.globalAlpha = 0.55;
  ctx.rotate(P.face);
  // arpón
  ctx.fillStyle = '#3a3f4a'; ctx.strokeStyle = '#11151c'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.rect(R * 0.2, R * 0.25, R * 1.35, R * 0.34); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#c8ccd4'; ctx.fillRect(R * 1.35, R * 0.3, R * 0.35, R * 0.24);
  ctx.fillStyle = '#ffcf5a'; ctx.beginPath(); ctx.arc(R * 0.55, R * 0.42, R * 0.12, 0, TAU); ctx.fill();
  // mochila de herramientas
  ctx.fillStyle = '#7a4a2a'; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(-R * 1.05, -R * 0.55, R * 0.55, R * 1.1, R * 0.15) : ctx.rect(-R * 1.05, -R * 0.55, R * 0.55, R * 1.1); ctx.fill(); ctx.stroke();
  // chubasquero
  ctx.beginPath(); ctx.arc(0, 0, R, 0, TAU); ctx.lineWidth = Math.max(2, R * 0.16); ctx.strokeStyle = '#1a1408'; ctx.stroke();
  const gg = ctx.createRadialGradient(-R * 0.3, -R * 0.35, R * 0.1, 0, 0, R); gg.addColorStop(0, '#fff3b0'); gg.addColorStop(0.5, '#ffcf3a'); gg.addColorStop(1, '#c88a10'); ctx.fillStyle = gg; ctx.fill();
  // capucha y cara
  ctx.fillStyle = '#e8a820'; ctx.beginPath(); ctx.arc(R * 0.05, 0, R * 0.62, 0, TAU); ctx.fill();
  ctx.fillStyle = '#f2c8a0'; ctx.beginPath(); ctx.arc(R * 0.3, 0, R * 0.36, 0, TAU); ctx.fill();
  ctx.fillStyle = '#2a1a10'; ctx.beginPath(); ctx.arc(R * 0.47, -R * 0.13, R * 0.06, 0, TAU); ctx.arc(R * 0.47, R * 0.13, R * 0.06, 0, TAU); ctx.fill();
  ctx.strokeStyle = '#8a5a10'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(R * 0.05, 0, R * 0.62, 0.9, -0.9, true); ctx.stroke();
  // brazo
  ctx.fillStyle = '#ffcf3a'; ctx.strokeStyle = '#1a1408'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.ellipse(R * 0.45, R * 0.55, R * 0.28, R * 0.2, 0.3, 0, TAU); ctx.fill(); ctx.stroke();
  ctx.restore();
  if (P.carry) { const cx2 = x, cy2 = y - R * 1.6; glow(cx2, cy2, R * 1.2, '#5ef0d0', 0.5); ctx.font = `${Math.round(R * 1.2)}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(objIcon(W.obj), cx2, cy2); }
  if (P.temp > 0) { ctx.strokeStyle = 'rgba(255,226,122,0.7)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, y, R * 1.45, 0, TAU); ctx.stroke(); }
  if (P.bar > 0 && P.hurtFlash > 0) { ctx.strokeStyle = rgba('#7fd8ff', P.hurtFlash * 3); ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x, y, R * 1.3, 0, TAU); ctx.stroke(); }
}
function objIcon(o) { if (!o) return '📦'; return { 'batería': '🔋', nevera: '🧊', saco: '🧂', lente: '🔆', caja: '📦' }[o.label] || '📦'; }

// ---------- enemigos ----------
function drawEnemy(e) {
  if (e.isBoss) return drawBoss(e);
  if (e.part) return drawPart(e);
  const x = SX(e.x), y = SY(e.y), R = e.r * PPM;
  if (x < -R * 3 || y < -R * 3 || x > VW + R * 3 || y > VH + R * 3) return;
  let alpha = 1;
  if (e.enter > 0) alpha = 1 - e.enter / 0.5;
  if (e.type === 'fantasma' && e.hidden && e.reveal <= 0) alpha = 0.2 + 0.08 * Math.sin(TIME * 6 + e.bob);
  if (e.type === 'topo' && (e.st === 'under' || e.st === 'rise')) {
    ctx.fillStyle = 'rgba(60,40,20,0.55)'; ctx.beginPath(); ctx.ellipse(x, y, R * 1.1, R * 0.7, 0, 0, TAU); ctx.fill();
    for (let i = 0; i < 5; i++) { const a = i * 1.3 + TIME * 3; ctx.fillStyle = '#6a4a2a'; ctx.beginPath(); ctx.arc(x + Math.cos(a) * R * 0.7, y + Math.sin(a) * R * 0.45, R * 0.2, 0, TAU); ctx.fill(); }
    if (e.st === 'rise') { const k = 1 - e.stT / 1.2; ctx.strokeStyle = `rgba(255,120,60,${0.5 + 0.5 * Math.sin(TIME * 20)})`; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x, y, 1.3 * PPM, 0, TAU); ctx.stroke(); ctx.fillStyle = 'rgba(255,120,60,0.18)'; ctx.beginPath(); ctx.arc(x, y, 1.3 * PPM * k, 0, TAU); ctx.fill(); }
    return;
  }
  const air = e.st === 'air' ? Math.sin((1 - e.stT / 0.45) * Math.PI) : 0;
  ctx.globalAlpha = alpha * 0.9; ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.beginPath(); ctx.ellipse(x + R * 0.15, y + R * 0.5, R * (1 - air * 0.4), R * 0.55 * (1 - air * 0.4), 0, 0, TAU); ctx.fill();
  ctx.globalAlpha = alpha;
  const sp = enemySprite(e.type); const sz = sp.s * PPM;
  let sc = 1 + Math.sin(TIME * 5 + e.bob) * 0.03 + air * 0.35;
  if (e.type === 'hinchado') sc *= 1 + 0.05 * Math.sin(TIME * 8 + e.bob);
  if (e.type === 'mazo' && e.st === 'wind') sc *= 1 + (1 - e.stT / 1.6) * 0.12;
  if (e.type === 'corredor' && e.st === 'aim') sc *= 0.9;
  ctx.save(); ctx.translate(x, y - air * R * 1.5); ctx.rotate(e.type === 'fantasma' || e.type === 'medusa' || e.type === 'nodriza' || e.type === 'lapa' ? Math.sin(TIME * 2 + e.bob) * 0.15 : e.face); ctx.scale(sc, sc);
  ctx.drawImage(sp.c, -sz / 2, -sz / 2, sz, sz);
  // ojos
  if (e.type !== 'vigia' && e.type !== 'fantasma' && e.type !== 'lapa') {
    const er = R * 0.2, ex = R * 0.45, ey = R * 0.3;
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(ex, -ey, er, 0, TAU); ctx.arc(ex, ey, er, 0, TAU); ctx.fill();
    ctx.fillStyle = e.stun > 0 ? '#888' : '#0a0a14'; ctx.beginPath(); ctx.arc(ex + er * 0.35, -ey, er * 0.55, 0, TAU); ctx.arc(ex + er * 0.35, ey, er * 0.55, 0, TAU); ctx.fill();
    if (e.st === 'aim' || e.st === 'charge' || e.st === 'wind') { ctx.strokeStyle = '#1a0a0a'; ctx.lineWidth = Math.max(1.5, R * 0.1); ctx.beginPath(); ctx.moveTo(ex - er, -ey - er * 1.4); ctx.lineTo(ex + er, -ey - er * 0.6); ctx.moveTo(ex - er, ey + er * 1.4); ctx.lineTo(ex + er, ey + er * 0.6); ctx.stroke(); }
  } else if (e.type === 'fantasma') { ctx.fillStyle = '#2a2a60'; ctx.beginPath(); ctx.ellipse(R * 0.3, -R * 0.28, R * 0.12, R * 0.2, 0, 0, TAU); ctx.ellipse(R * 0.3, R * 0.28, R * 0.12, R * 0.2, 0, 0, TAU); ctx.fill(); }
  if (e.flash > 0) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = e.flash * 6; ctx.drawImage(sp.c, -sz / 2, -sz / 2, sz, sz); ctx.globalCompositeOperation = 'source-over'; }
  ctx.restore(); ctx.globalAlpha = 1;
  // estados
  if (e.type === 'reflector' && e.st === 'shield') { ctx.strokeStyle = `rgba(255,255,255,${0.5 + 0.3 * Math.sin(TIME * 12)})`; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x, y, R * 1.35, e.face - 1.2, e.face + 1.2); ctx.stroke(); }
  if (e.type === 'reflector' && e.st === 'open') { ctx.fillStyle = 'rgba(255,200,90,0.9)'; ctx.font = `bold ${Math.round(R * 0.7)}px sans-serif`; ctx.textAlign = 'center'; ctx.fillText('+50 %', x, y - R * 1.5); }
  if (e.mazoStun > 0) { for (let i = 0; i < 3; i++) { const a = TIME * 4 + i * 2.1; ctx.fillStyle = '#ffe27a'; ctx.beginPath(); ctx.arc(x + Math.cos(a) * R * 0.9, y - R * 1.1 + Math.sin(a) * R * 0.3, R * 0.14, 0, TAU); ctx.fill(); } }
  if (e.stun > 0) { ctx.strokeStyle = '#9ff7ff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, y - R * 1.2, R * 0.4, TIME * 6, TIME * 6 + 4); ctx.stroke(); }
  if (e.slowT > 0) { ctx.strokeStyle = 'rgba(127,245,224,0.55)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, y, R * 1.15, 0, TAU); ctx.stroke(); }
  if (e.burn > 0) { glow(x, y - R * 0.5, R * 1.2, '#ff8a3a', 0.35); }
  if (e.temp > 0) { ctx.strokeStyle = 'rgba(217,210,122,0.9)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x, y, R * 1.25, 0, TAU); ctx.stroke(); }
  if (e.hasted > 0) { ctx.fillStyle = '#ffcf5a'; ctx.font = `bold ${Math.round(R * 0.8)}px sans-serif`; ctx.textAlign = 'center'; ctx.fillText('$', x, y - R * 1.3); }
  // barra de vida si está herido
  if (e.hp < e.maxHp && (e.elite || e.hp < e.maxHp * 0.99)) { const bw = R * 2, bh = Math.max(3, R * 0.16); ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(x - bw / 2, y - R * 1.45, bw, bh); ctx.fillStyle = e.elite ? '#ffcf5a' : '#ff6b6b'; ctx.fillRect(x - bw / 2, y - R * 1.45, bw * Math.max(0, e.hp / e.maxHp), bh); }
  if (P.lock === e) { const rr = R * 1.55 + Math.sin(TIME * 8) * 2; ctx.strokeStyle = '#ff5a5a'; ctx.lineWidth = 2.5; for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + TIME * 1.5; ctx.beginPath(); ctx.arc(x, y, rr, a - 0.4, a + 0.4); ctx.stroke(); } }
}
function drawAimLines() {
  for (const e of W.en) {
    if (e.dead || e.st !== 'aim') continue;
    const x = SX(e.x), y = SY(e.y);
    if (e.type === 'pua' || e.type === 'vigia' || e.type === 'remolcador') {
      const lock = e.type === 'vigia' ? e.stT <= 0.7 : e.type === 'remolcador' ? e.stT <= 0.35 : e.stT < 0.25;
      const len = (e.type === 'remolcador' ? 10 : 30) * PPM;
      ctx.strokeStyle = lock ? 'rgba(255,60,60,0.9)' : rgba(e.d.col, 0.45); ctx.lineWidth = lock ? 3 : 1.5; ctx.setLineDash(lock ? [] : [6, 6]);
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(e.aimA) * len, y + Math.sin(e.aimA) * len); ctx.stroke(); ctx.setLineDash([]);
    } else if (e.type === 'corredor') {
      const len = 5 * PPM; const k = 1 - e.stT / 0.8; ctx.fillStyle = `rgba(255,170,60,${0.15 + 0.25 * k})`; ctx.save(); ctx.translate(x, y); ctx.rotate(e.aimA); ctx.fillRect(0, -e.r * PPM, len, e.r * 2 * PPM);
      ctx.fillStyle = `rgba(255,200,90,${0.5 + 0.4 * k})`; for (let i = 1; i <= 3; i++) { const ax = len * i / 3.5; ctx.beginPath(); ctx.moveTo(ax, -e.r * PPM * 0.7); ctx.lineTo(ax + e.r * PPM * 0.8, 0); ctx.lineTo(ax, e.r * PPM * 0.7); ctx.fill(); } ctx.restore();
    }
  }
}

// ---------- piezas de jefe ----------
function drawPart(e) {
  const x = SX(e.x), y = SY(e.y), R = e.r * PPM;
  ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.beginPath(); ctx.ellipse(x + R * 0.1, y + R * 0.45, R, R * 0.55, 0, 0, TAU); ctx.fill();
  const col = { stun: '#d8c090', heal: '#7af0c8', shield25: '#ffffff', block: '#aab4c0', blade: '#8ad0f0', gate: '#6a7a8a', anchor: '#5ef0d0', bell: '#d9b45a', decoy: '#ff8a8a', glove: '#f0e05a', hitch: '#9a8a7a' }[e.fx] || '#ccc';
  ctx.save(); ctx.translate(x, y);
  if (e.fx === 'gate') { ctx.fillStyle = shade(col, e.open > 0 ? 0.3 : -0.2); ctx.fillRect(-R * 1.2, -R * 0.6, R * 2.4, R * 1.2); ctx.strokeStyle = '#111'; ctx.lineWidth = 2; ctx.strokeRect(-R * 1.2, -R * 0.6, R * 2.4, R * 1.2); if (e.open > 0) { ctx.fillStyle = 'rgba(122,184,255,0.5)'; ctx.fillRect(-R, -R * 0.45, R * 2, R * 0.9); } for (let i = -2; i <= 2; i++) { ctx.fillStyle = '#333'; ctx.fillRect(i * R * 0.45 - 2, -R * 0.6, 4, R * 1.2); } }
  else if (e.fx === 'anchor') { glow(0, 0, R * 2.4, col, 0.35); ctx.strokeStyle = '#0a1a1a'; ctx.lineWidth = R * 0.35; ctx.beginPath(); ctx.moveTo(0, -R); ctx.lineTo(0, R * 0.8); ctx.moveTo(-R * 0.8, R * 0.3); ctx.quadraticCurveTo(0, R * 1.3, R * 0.8, R * 0.3); ctx.stroke(); ctx.strokeStyle = col; ctx.lineWidth = R * 0.22; ctx.stroke(); ctx.beginPath(); ctx.arc(0, -R * 1.05, R * 0.3, 0, TAU); ctx.stroke(); }
  else if (e.fx === 'bell') { ball(ctx, 0, 0, R, col); ctx.strokeStyle = '#3a2a10'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, R, 0, TAU); ctx.stroke(); if (e.sil) { ctx.strokeStyle = '#ff5a5a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-R, -R); ctx.lineTo(R, R); ctx.stroke(); } }
  else if (e.fx === 'decoy') { ctx.globalAlpha = 0.55; ctx.strokeStyle = '#ff5a5a'; ctx.lineWidth = 2; ctx.setLineDash([4, 4]); ctx.beginPath(); ctx.arc(0, 0, R, 0, TAU); ctx.stroke(); ctx.setLineDash([]); ctx.fillStyle = 'rgba(255,90,90,0.25)'; ctx.fill(); ctx.globalAlpha = 1; }
  else { ctx.rotate(TIME * 0.8); ctx.beginPath(); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; ctx.lineTo(Math.cos(a) * R, Math.sin(a) * R); } ctx.closePath(); ctx.strokeStyle = '#111'; ctx.lineWidth = 2.5; ctx.stroke(); const gg = ctx.createRadialGradient(-R * 0.3, -R * 0.3, 0, 0, 0, R); gg.addColorStop(0, '#fff'); gg.addColorStop(0.5, col); gg.addColorStop(1, shade(col, -0.5)); ctx.fillStyle = gg; ctx.fill(); }
  if (e.flash > 0) { ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = `rgba(255,255,255,${e.flash * 5})`; ctx.beginPath(); ctx.arc(0, 0, R, 0, TAU); ctx.fill(); ctx.globalCompositeOperation = 'source-over'; }
  ctx.restore();
  if (e.hp < 1e8) { const bw = R * 2.2, bh = 4; ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(x - bw / 2, y - R * 1.6, bw, bh); ctx.fillStyle = '#ffe27a'; ctx.fillRect(x - bw / 2, y - R * 1.6, bw * Math.max(0, e.hp / e.maxHp), bh); }
  if (e.label) { ctx.font = `bold ${Math.round(PPM * 0.34)}px Poppins, ui-rounded, system-ui, sans-serif`; ctx.textAlign = 'center'; ctx.fillStyle = '#d8fff7'; ctx.fillText(e.label, x, y + R * 2); }
  if (P.lock === e) { ctx.strokeStyle = '#ff5a5a'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(x, y, R * 1.6, 0, TAU); ctx.stroke(); }
}

// ---------- jefes ----------
function drawBoss(e) {
  if (e.hiddenB) {
    if (e.shadowSpots) for (const s of e.shadowSpots) { if (s.gone) continue; const x = SX(s.x), y = SY(s.y); ctx.fillStyle = 'rgba(20,10,40,0.6)'; ctx.beginPath(); ctx.ellipse(x, y, 1.6 * PPM, 1.1 * PPM, 0, 0, TAU); ctx.fill(); if (s === e.shadowSpots[e.shadowReal]) for (let i = 0; i < 3; i++) { const bb = (TIME * 0.8 + i / 3) % 1; ctx.strokeStyle = `rgba(190,170,255,${1 - bb})`; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(x + Math.sin(i * 7 + TIME) * PPM * 0.6, y - bb * PPM * 0.8, PPM * 0.12, 0, TAU); ctx.stroke(); } }
    return;
  }
  const x = SX(e.x), y = SY(e.y), R = e.r * PPM, B = e.B, col = B.col;
  const hid = e.hidden && e.reveal <= 0;
  if (hid) ctx.globalAlpha = 0.18;
  ctx.fillStyle = 'rgba(0,0,0,0.4)'; ctx.beginPath(); ctx.ellipse(x + R * 0.15, y + R * 0.55, R * 1.1, R * 0.62, 0, 0, TAU); ctx.fill();
  if (e.weakT > 0) glow(x, y, R * 2.6, '#5ef0d0', 0.45 + 0.2 * Math.sin(TIME * 10));
  glow(x, y, R * 2, col, 0.25);
  ctx.save(); ctx.translate(x, y);
  const pulse = 1 + Math.sin(TIME * 3) * 0.03;
  ctx.scale(pulse, pulse);
  const O = () => { ctx.strokeStyle = 'rgba(5,8,16,0.9)'; ctx.lineWidth = Math.max(3, R * 0.1); ctx.stroke(); };
  switch (B.shape) {
    case 'bell': {
      ctx.beginPath(); ctx.moveTo(-R, R * 0.7); ctx.quadraticCurveTo(-R * 0.9, -R * 1.1, 0, -R * 1.1); ctx.quadraticCurveTo(R * 0.9, -R * 1.1, R, R * 0.7); ctx.lineTo(R * 1.15, R * 0.95); ctx.lineTo(-R * 1.15, R * 0.95); ctx.closePath(); O();
      const gg = ctx.createLinearGradient(-R, 0, R, 0); gg.addColorStop(0, shade(col, -0.4)); gg.addColorStop(0.35, shade(col, 0.4)); gg.addColorStop(1, shade(col, -0.5)); ctx.fillStyle = gg; ctx.fill();
      ctx.fillStyle = '#3a2a10'; ctx.beginPath(); ctx.arc(Math.cos(e.gapA) * R * 0.5, R * 0.9, R * 0.22, 0, TAU); ctx.fill();
      if (e.weakT > 0) { ctx.strokeStyle = '#7af0ff'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-R * 0.2, -R * 0.8); ctx.lineTo(0, -R * 0.2); ctx.lineTo(-R * 0.15, R * 0.3); ctx.stroke(); }
      break;
    }
    case 'brute': case 'queen': case 'king': {
      ctx.rotate(e.face);
      const body = B.shape === 'queen' ? shade(col, 0.1) : col;
      for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(R * 0.3, s * R * 0.9, R * 0.38, 0, TAU); O(); ball(ctx, R * 0.3, s * R * 0.9, R * 0.38, shade(col, -0.25)); }
      ctx.beginPath(); ctx.arc(0, 0, R, 0, TAU); O(); ball(ctx, 0, 0, R, body);
      if (B.shape === 'queen') { ctx.fillStyle = '#ffe27a'; ctx.beginPath(); for (let i = 0; i < 5; i++) { const a = -0.9 + i * 0.45; ctx.lineTo(Math.cos(a) * R * 0.2 - R * 0.35, Math.sin(a) * R * 0.75); ctx.lineTo(Math.cos(a + 0.22) * R * 0.6 - R * 0.35, Math.sin(a + 0.22) * R * 0.95); } ctx.fill(); }
      if (B.shape === 'king') { ctx.strokeStyle = '#e8f8ff'; ctx.lineWidth = R * 0.12; for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(0, 0, R * (1.2 + i * 0.18), TIME * 2 + i, TIME * 2 + i + 1.5); ctx.stroke(); } }
      if (W.r.n === 5 || W.r.n === 85) { ctx.strokeStyle = '#2a2a30'; ctx.lineWidth = R * 0.16; ctx.beginPath(); ctx.moveTo(R * 0.5, R * 0.9); ctx.lineTo(R * 1.6, R * 0.9); ctx.stroke(); ctx.beginPath(); ctx.arc(R * 1.75, R * 0.9, R * 0.3, -1.6, 1.6); ctx.stroke(); }
      if (W.r.n === 15) { ctx.fillStyle = '#6a4a2a'; ctx.fillRect(R * 0.6, R * 0.75, R * 1.2, R * 0.2); ctx.fillStyle = '#8a8a96'; ctx.fillRect(R * 1.5, R * 0.45, R * 0.45, R * 0.8); }
      if (W.r.n === 25) { ctx.fillStyle = '#c8c8ff'; ctx.fillRect(R * 0.5, -R * 0.2, R * 0.3, R * 0.4); ctx.strokeStyle = '#8a8aff'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(0, 0, R * 1.2, -1, 1); ctx.stroke(); }
      if (W.r.n === 75) { ctx.strokeStyle = '#fff6a0'; ctx.lineWidth = 2; for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(rand(-R, R), rand(-R, R)); ctx.lineTo(rand(-R, R), rand(-R, R)); ctx.stroke(); } }
      const er = R * 0.17; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(R * 0.5, -R * 0.3, er, 0, TAU); ctx.arc(R * 0.5, R * 0.3, er, 0, TAU); ctx.fill(); ctx.fillStyle = '#ff3a3a'; ctx.beginPath(); ctx.arc(R * 0.56, -R * 0.3, er * 0.55, 0, TAU); ctx.arc(R * 0.56, R * 0.3, er * 0.55, 0, TAU); ctx.fill();
      break;
    }
    case 'train': {
      ctx.rotate(e.face); ctx.beginPath(); ctx.rect(-R * 1.3, -R * 0.75, R * 2.6, R * 1.5); O(); const gg = ctx.createLinearGradient(0, -R, 0, R); gg.addColorStop(0, '#5a5a6a'); gg.addColorStop(0.5, '#2d2d3a'); gg.addColorStop(1, '#15151c'); ctx.fillStyle = gg; ctx.fill();
      ctx.fillStyle = e.weakT > 0 ? '#ff8a3a' : '#7a3a20'; ctx.beginPath(); ctx.arc(-R * 0.3, 0, R * 0.45, 0, TAU); ctx.fill(); ctx.fillStyle = '#ffe27a'; ctx.beginPath(); ctx.arc(R * 1.2, -R * 0.45, R * 0.16, 0, TAU); ctx.arc(R * 1.2, R * 0.45, R * 0.16, 0, TAU); ctx.fill();
      ctx.fillStyle = '#8a1a1a'; ctx.beginPath(); ctx.moveTo(R * 1.3, -R * 0.75); ctx.lineTo(R * 1.75, 0); ctx.lineTo(R * 1.3, R * 0.75); ctx.fill();
      break;
    }
    case 'sun': {
      for (let i = 0; i < 12; i++) { const a = i / 12 * TAU + TIME * 0.4; ctx.fillStyle = rgba('#ffe27a', 0.7); ctx.beginPath(); ctx.moveTo(Math.cos(a - 0.12) * R, Math.sin(a - 0.12) * R); ctx.lineTo(Math.cos(a) * R * 1.55, Math.sin(a) * R * 1.55); ctx.lineTo(Math.cos(a + 0.12) * R, Math.sin(a + 0.12) * R); ctx.fill(); }
      ctx.beginPath(); ctx.arc(0, 0, R, 0, TAU); O(); ball(ctx, 0, 0, R, '#ffd24a'); ctx.fillStyle = '#fff8d0'; ctx.beginPath(); ctx.arc(0, 0, R * 0.45, 0, TAU); ctx.fill(); break;
    }
    case 'crane': {
      ctx.fillStyle = '#4a3a2a'; ctx.fillRect(-R * 1.5, -R * 0.3, R * 3, R * 0.6); ctx.strokeStyle = '#111'; ctx.lineWidth = 2; ctx.strokeRect(-R * 1.5, -R * 0.3, R * 3, R * 0.6);
      ctx.strokeStyle = '#d08a3a'; ctx.lineWidth = R * 0.12; for (let i = -3; i < 3; i++) { ctx.beginPath(); ctx.moveTo(i * R * 0.5, -R * 0.3); ctx.lineTo(i * R * 0.5 + R * 0.5, R * 0.3); ctx.stroke(); }
      ctx.beginPath(); ctx.arc(0, 0, R * 0.7, 0, TAU); O(); ball(ctx, 0, 0, R * 0.7, col); ctx.fillStyle = e.weakT > 0 ? '#5ef0d0' : '#2a2a2a'; ctx.beginPath(); ctx.arc(0, 0, R * 0.3, 0, TAU); ctx.fill(); break;
    }
    case 'levi': {
      ctx.rotate(Math.PI / 2); ctx.beginPath(); ctx.ellipse(0, 0, R * 1.2, R * 0.85, 0, 0, TAU); O(); ball(ctx, 0, 0, R, col);
      ctx.fillStyle = '#2a3440'; for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.arc(i * R * 0.4, -R * 0.3, R * 0.1, 0, TAU); ctx.fill(); }
      ctx.fillStyle = e.weakT > 0 ? '#ff8a3a' : '#3a1a10'; ctx.beginPath(); ctx.arc(R * 0.2, R * 0.2, R * 0.35, 0, TAU); ctx.fill(); break;
    }
    case 'manta': {
      ctx.rotate(Math.atan2(e.zvy || 1, e.zvx || 0)); ctx.beginPath(); ctx.moveTo(R * 1.1, 0); ctx.quadraticCurveTo(0, -R * 1.9, -R * 0.8, -R * 1.5); ctx.quadraticCurveTo(-R * 0.4, 0, -R * 0.8, R * 1.5); ctx.quadraticCurveTo(0, R * 1.9, R * 1.1, 0); O();
      const gg = ctx.createRadialGradient(0, 0, 0, 0, 0, R * 1.6); gg.addColorStop(0, '#6a4a9a'); gg.addColorStop(1, '#1a1030'); ctx.fillStyle = gg; ctx.fill(); ctx.strokeStyle = '#1a1030'; ctx.lineWidth = R * 0.1; ctx.beginPath(); ctx.moveTo(-R * 0.7, 0); ctx.lineTo(-R * 2.2, Math.sin(TIME * 4) * R * 0.4); ctx.stroke();
      ctx.fillStyle = '#e0d0ff'; ctx.beginPath(); ctx.arc(R * 0.6, -R * 0.3, R * 0.1, 0, TAU); ctx.arc(R * 0.6, R * 0.3, R * 0.1, 0, TAU); ctx.fill(); break;
    }
    case 'eye': {
      ctx.beginPath(); ctx.arc(0, 0, R, 0, TAU); O(); ball(ctx, 0, 0, R, '#f0e8e8');
      const a = Math.atan2(P.y - e.y, P.x - e.x); ctx.fillStyle = col; ctx.beginPath(); ctx.arc(Math.cos(a) * R * 0.35, Math.sin(a) * R * 0.35, R * 0.5, 0, TAU); ctx.fill(); ctx.fillStyle = '#100'; ctx.beginPath(); ctx.arc(Math.cos(a) * R * 0.45, Math.sin(a) * R * 0.45, R * 0.22 * (1 + 0.2 * Math.sin(TIME * 4)), 0, TAU); ctx.fill();
      ctx.strokeStyle = '#4a1a2a'; ctx.lineWidth = R * 0.18; for (let i = 0; i < 3; i++) { const b = TIME * 0.7 + i * TAU / 3; ctx.beginPath(); ctx.arc(0, 0, R * 1.2, b, b + 1.5); ctx.stroke(); } break;
    }
    case 'dynamo': {
      ctx.rotate(TIME * 1.5); for (let i = 0; i < 6; i++) { ctx.fillStyle = i % 2 ? '#2a4050' : '#3a5a70'; ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, R * 1.2, i / 6 * TAU, (i + 1) / 6 * TAU); ctx.fill(); }
      ctx.beginPath(); ctx.arc(0, 0, R * 0.6, 0, TAU); O(); ball(ctx, 0, 0, R * 0.6, col); break;
    }
    case 'wall': {
      ctx.restore(); ctx.save();
      const wy = SY(W.wall || 3.6); if (W.wall) { const gg = ctx.createLinearGradient(0, SY(0), 0, wy); gg.addColorStop(0, '#2a3440'); gg.addColorStop(1, '#4a5a6a'); ctx.fillStyle = gg; ctx.fillRect(SX(0), SY(0), ARENA_W * PPM, wy - SY(0)); ctx.fillStyle = '#1a2028'; for (let i = 0; i < 30; i++) ctx.fillRect(SX(i), wy - 6, PPM * 0.9, 6); }
      ctx.translate(x, y); ctx.beginPath(); ctx.arc(0, 0, R * 0.8, 0, TAU); O(); ball(ctx, 0, 0, R * 0.8, '#c05a5a'); ctx.fillStyle = 'rgba(255,200,200,0.4)'; ctx.beginPath(); ctx.arc(0, 0, R * 0.4 * (1 + 0.2 * Math.sin(TIME * 5)), 0, TAU); ctx.fill(); break;
    }
    case 'mirror': {
      ctx.rotate(e.face); ctx.globalAlpha *= 0.85; ctx.beginPath(); ctx.arc(0, 0, R, 0, TAU); O(); ball(ctx, 0, 0, R, '#d04040'); ctx.fillStyle = '#ff9a9a'; ctx.beginPath(); ctx.arc(R * 0.3, 0, R * 0.4, 0, TAU); ctx.fill(); ctx.fillStyle = '#3a0a0a'; ctx.fillRect(R * 0.2, R * 0.25, R * 1.3, R * 0.3); break;
    }
    case 'heart': {
      const k = 1 + 0.08 * Math.sin(TIME * 6); ctx.scale(k, k); glow(0, 0, R * 2, '#5ef0d0', 0.4);
      for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + TIME * 0.5; ctx.strokeStyle = rgba('#1a6a6a', 0.9); ctx.lineWidth = R * 0.2; ctx.beginPath(); ctx.moveTo(Math.cos(a) * R * 0.6, Math.sin(a) * R * 0.6); ctx.quadraticCurveTo(Math.cos(a + 0.4) * R * 1.4, Math.sin(a + 0.4) * R * 1.4, Math.cos(a + 0.1) * R * 1.9, Math.sin(a + 0.1) * R * 1.9); ctx.stroke(); }
      ctx.beginPath(); ctx.arc(0, 0, R, 0, TAU); O(); const gg = ctx.createRadialGradient(0, 0, R * 0.2, 0, 0, R); gg.addColorStop(0, e.invul ? '#0a2a2a' : '#d8fff7'); gg.addColorStop(0.6, '#2ab0a0'); gg.addColorStop(1, '#0a3a3a'); ctx.fillStyle = gg; ctx.fill();
      if (e.invul) { ctx.strokeStyle = 'rgba(94,240,208,0.6)'; ctx.lineWidth = 3; ctx.setLineDash([6, 6]); ctx.beginPath(); ctx.arc(0, 0, R * 1.25, TIME, TIME + TAU); ctx.stroke(); ctx.setLineDash([]); }
      break;
    }
  }
  if (e.flash > 0) { ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = `rgba(255,255,255,${e.flash * 4})`; ctx.beginPath(); ctx.arc(0, 0, R, 0, TAU); ctx.fill(); ctx.globalCompositeOperation = 'source-over'; }
  ctx.restore(); ctx.globalAlpha = 1;
  if (e.stun > 0) { ctx.fillStyle = '#ffe27a'; for (let i = 0; i < 4; i++) { const a = TIME * 4 + i * 1.57; ctx.beginPath(); ctx.arc(x + Math.cos(a) * R, y - R * 1.2 + Math.sin(a) * R * 0.3, R * 0.1, 0, TAU); ctx.fill(); } }
  if (e.front && !e.weakT) { ctx.strokeStyle = 'rgba(200,200,255,0.7)'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(x, y, R * 1.3, e.face - 1, e.face + 1); ctx.stroke(); }
  if (P.lock === e) { const rr = R * 1.5; ctx.strokeStyle = '#ff5a5a'; ctx.lineWidth = 2.5; for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + TIME * 1.5; ctx.beginPath(); ctx.arc(x, y, rr, a - 0.3, a + 0.3); ctx.stroke(); } }
}

// ---------- peligros ----------
function drawHaz() {
  for (const h of W.haz) {
    const tele = h.t < h.tele, k = tele ? h.t / h.tele : 1;
    const col = h.col || '#ff7a4a';
    const blink = 0.55 + 0.45 * Math.sin(TIME * (tele && k > 0.7 ? 28 : 12));
    switch (h.k) {
      case 'circle': {
        const x = SX(h.x), y = SY(h.y), r = h.r * PPM;
        if (tele) { ctx.fillStyle = rgba(col, 0.12); ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); ctx.fillStyle = rgba(col, 0.3); ctx.beginPath(); ctx.arc(x, y, r * k, 0, TAU); ctx.fill(); ctx.strokeStyle = rgba(col, blink); ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.stroke(); }
        break;
      }
      case 'cone': {
        const x = SX(h.x), y = SY(h.y);
        if (tele) { ctx.fillStyle = rgba(col, 0.12); ctx.beginPath(); ctx.moveTo(x, y); ctx.arc(x, y, h.range * PPM, h.a - h.spread / 2, h.a + h.spread / 2); ctx.closePath(); ctx.fill(); ctx.fillStyle = rgba(col, 0.28); ctx.beginPath(); ctx.moveTo(x, y); ctx.arc(x, y, h.range * PPM * k, h.a - h.spread / 2, h.a + h.spread / 2); ctx.closePath(); ctx.fill(); ctx.strokeStyle = rgba(col, blink); ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x, y); ctx.arc(x, y, h.range * PPM, h.a - h.spread / 2, h.a + h.spread / 2); ctx.closePath(); ctx.stroke(); }
        break;
      }
      case 'band': {
        const ax = SX(h.ax), ay = SY(h.ay), bx = SX(h.bx), by = SY(h.by), w = h.w * PPM;
        const a = Math.atan2(by - ay, bx - ax), L = Math.hypot(bx - ax, by - ay);
        ctx.save(); ctx.translate(ax, ay); ctx.rotate(a);
        if (tele) { ctx.fillStyle = rgba(col, 0.1); ctx.fillRect(0, -w / 2, L, w); ctx.fillStyle = rgba(col, 0.22); ctx.fillRect(0, -w / 2 * k, L, w * k); ctx.strokeStyle = rgba(col, blink * 0.9); ctx.lineWidth = 2; ctx.setLineDash([10, 8]); ctx.strokeRect(0, -w / 2, L, w); ctx.setLineDash([]); }
        else { ctx.globalCompositeOperation = 'lighter'; const gg = ctx.createLinearGradient(0, -w / 2, 0, w / 2); gg.addColorStop(0, rgba(col, 0)); gg.addColorStop(0.5, rgba(col, h.slow && !h.dmg ? 0.35 : 0.75)); gg.addColorStop(1, rgba(col, 0)); ctx.fillStyle = gg; ctx.fillRect(0, -w / 2, L, w); if (h.train) { const tx = ((h.t - h.tele) / (h.act || 0.8)) * L; const xx = h.train > 0 ? tx : L - tx; ctx.globalCompositeOperation = 'source-over'; ctx.fillStyle = '#2d2d3a'; ctx.fillRect(xx - 3 * PPM, -w / 2 * 0.8, 6 * PPM, w * 0.8); ctx.fillStyle = '#ffe27a'; ctx.fillRect(xx + (h.train > 0 ? 3 : -3.2) * PPM, -w * 0.3, PPM * 0.2, w * 0.6); } ctx.globalCompositeOperation = 'source-over'; if (h.cable) { ctx.strokeStyle = '#fff8a0'; ctx.lineWidth = 2; ctx.beginPath(); for (let i = 0; i <= 12; i++) ctx.lineTo(L * i / 12, (Math.random() - 0.5) * w * 0.6); ctx.stroke(); } }
        ctx.restore();
        if (h.num && tele) { ctx.font = `900 ${Math.round(PPM * 1.2)}px Poppins, ui-rounded, system-ui, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = rgba('#ffffff', 0.85); ctx.fillText(h.num, (ax + bx) / 2 + (h.ax === h.bx ? 0 : 0), clamp((ay + by) / 2, 40, VH - 40)); }
        break;
      }
      case 'ring': {
        const x = SX(h.x), y = SY(h.y);
        if (tele) { ctx.strokeStyle = rgba(col, blink); ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x, y, (h.r0 || 1) * PPM + 4, 0, TAU); ctx.stroke(); if (h.gaps) for (const g of h.gaps) { ctx.strokeStyle = 'rgba(127,245,224,0.9)'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(x, y, (h.spd < 0 ? h.r0 : (h.r0 || 1) + 1.2) * PPM, g - h.gapW / 2, g + h.gapW / 2); ctx.stroke(); } break; }
        const r = Math.max(0.1, h.r) * PPM; ctx.globalCompositeOperation = 'lighter'; ctx.lineWidth = h.band * PPM; ctx.strokeStyle = rgba(col, 0.7);
        if (h.gaps) { const g = h.gaps[0]; ctx.beginPath(); ctx.arc(x, y, r, g + h.gapW / 2, g - h.gapW / 2 + TAU); ctx.stroke(); } else { ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.stroke(); }
        ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(255,255,255,0.8)'; if (h.gaps) { const g = h.gaps[0]; ctx.beginPath(); ctx.arc(x, y, r, g + h.gapW / 2, g - h.gapW / 2 + TAU); ctx.stroke(); } else { ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.stroke(); }
        ctx.globalCompositeOperation = 'source-over'; break;
      }
      case 'beam': {
        const a = tele ? h.a : h.cur; const x = SX(h.x), y = SY(h.y), L = h.len * PPM;
        if (tele) { ctx.strokeStyle = rgba(col, blink * 0.7); ctx.lineWidth = 2; ctx.setLineDash([8, 8]); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * L, y + Math.sin(a) * L); ctx.stroke(); ctx.setLineDash([]); if (h.rot) { ctx.strokeStyle = rgba(col, 0.5); ctx.beginPath(); ctx.arc(x, y, PPM * 2.5, a, a + h.rot * 1.2, h.rot < 0); ctx.stroke(); } }
        else { ctx.save(); ctx.translate(x, y); ctx.rotate(a); ctx.globalCompositeOperation = 'lighter'; const w = h.w * PPM; const gg = ctx.createLinearGradient(0, -w, 0, w); gg.addColorStop(0, rgba(col, 0)); gg.addColorStop(0.5, rgba(col, 0.9)); gg.addColorStop(1, rgba(col, 0)); ctx.fillStyle = gg; ctx.fillRect(0, -w, L, w * 2); ctx.fillStyle = 'rgba(255,255,255,0.8)'; ctx.fillRect(0, -w * 0.12, L, w * 0.24); ctx.restore(); ctx.globalCompositeOperation = 'source-over'; }
        break;
      }
      case 'zone': {
        const x = SX(h.x), y = SY(h.y), r = h.r * PPM; const fade = Math.min(1, (h.act - (h.t - h.tele)) / 0.6);
        if (h.mimic) { ctx.fillStyle = `rgba(255,60,60,${0.45 * fade})`; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); break; }
        const gg = ctx.createRadialGradient(x, y, 0, x, y, r); gg.addColorStop(0, rgba(col, 0.42 * fade)); gg.addColorStop(0.8, rgba(col, 0.28 * fade)); gg.addColorStop(1, rgba(col, 0)); ctx.fillStyle = gg; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
        if (h.puddle || h.slow) { ctx.strokeStyle = rgba('#ffffff', 0.15 * fade); ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(x + Math.sin(TIME + h.x) * r * 0.2, y, r * (0.4 + 0.2 * Math.sin(TIME * 2 + h.y)), 0, TAU); ctx.stroke(); }
        if (h.cyclone) { ctx.strokeStyle = rgba(col, 0.6); ctx.lineWidth = 2; for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(x, y, r * (0.3 + i * 0.25), TIME * 5 + i, TIME * 5 + i + 2); ctx.stroke(); } }
        break;
      }
      case 'tornado': {
        const x = SX(h.x), y = SY(h.y), r = h.r * PPM; for (let i = 0; i < 5; i++) { ctx.strokeStyle = rgba('#e8f4ff', 0.6 - i * 0.1); ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x, y, r * (0.3 + i * 0.18), TIME * 8 + i, TIME * 8 + i + 3.5); ctx.stroke(); } break;
      }
    }
  }
}

// ---------- mundo ----------
function drawWater() {
  const B = BARRIOS[W.r.b];
  ctx.fillStyle = B.water; ctx.fillRect(0, 0, VW, VH);
  // olas animadas
  ctx.strokeStyle = 'rgba(160,220,255,0.07)'; ctx.lineWidth = 2;
  const step = PPM * 1.3; const ox = ((-CAM.x * PPM) % step + step) % step, oy = ((-CAM.y * PPM) % step + step) % step;
  for (let y = oy - step; y < VH + step; y += step) { ctx.beginPath(); for (let x = -20; x < VW + 20; x += 14) ctx.lineTo(x, y + Math.sin(x * 0.03 + TIME * 1.4 + y * 0.1) * 5); ctx.stroke(); }
  for (let i = 0; i < 30; i++) { const x = ((i * 137.5 + TIME * 14) % (VW + 100)) - 50, y = (i * 71.3 + Math.sin(i + TIME) * 8) % VH; ctx.fillStyle = 'rgba(200,240,255,0.08)'; ctx.fillRect(x, y, 10, 2); }
}
function drawObs() {
  for (const o of W.obs) {
    const x = SX(o.x), y = SY(o.y), R = o.r * PPM;
    ctx.fillStyle = 'rgba(0,0,0,0.4)'; ctx.beginPath(); ctx.ellipse(x + R * 0.35, y + R * 0.4, R * 1.05, R * 0.85, 0, 0, TAU); ctx.fill();
    if (o.kind === 'crate') {
      const s = R * 1.7; ctx.fillStyle = '#6a4a2a'; ctx.fillRect(x - s / 2, y - s / 2, s, s); ctx.fillStyle = '#8a6a3a'; ctx.fillRect(x - s / 2 + 3, y - s / 2 + 3, s - 6, s - 6);
      ctx.strokeStyle = '#4a2a14'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x - s / 2 + 3, y - s / 2 + 3); ctx.lineTo(x + s / 2 - 3, y + s / 2 - 3); ctx.moveTo(x + s / 2 - 3, y - s / 2 + 3); ctx.lineTo(x - s / 2 + 3, y + s / 2 - 3); ctx.stroke();
      ctx.strokeStyle = '#1a1008'; ctx.lineWidth = 2; ctx.strokeRect(x - s / 2, y - s / 2, s, s); ctx.fillStyle = 'rgba(255,230,180,0.12)'; ctx.fillRect(x - s / 2, y - s / 2, s, s * 0.18);
    } else if (o.kind === 'barrel') {
      ball(ctx, x, y, R, '#3a6a8a'); ctx.strokeStyle = '#1a2a38'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x, y, R * 0.7, 0, TAU); ctx.stroke(); ctx.beginPath(); ctx.arc(x, y, R, 0, TAU); ctx.stroke(); ctx.fillStyle = '#ffcf5a'; ctx.beginPath(); ctx.arc(x, y, R * 0.18, 0, TAU); ctx.fill();
    } else {
      ball(ctx, x, y, R, '#6a7488'); ctx.strokeStyle = '#1a2030'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x, y, R, 0, TAU); ctx.stroke(); ctx.strokeStyle = 'rgba(255,255,255,0.18)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, y, R * 0.65, 0, TAU); ctx.stroke(); glow(x, y - R * 0.2, R * 0.9, BARRIOS[W.r.b].acc, 0.15);
    }
  }
}
function drawObjective() {
  const o = W.obj; if (!o) return;
  const pulse = 0.5 + 0.5 * Math.sin(TIME * 4);
  const ring = (x, y, r, col, fill) => { ctx.strokeStyle = rgba(col, 0.6 + 0.4 * pulse); ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(SX(x), SY(y), r * PPM, 0, TAU); ctx.stroke(); if (fill) { ctx.fillStyle = rgba(col, fill); ctx.fill(); } };
  const icon = (x, y, s, sz) => { ctx.font = `${Math.round(PPM * (sz || 0.8))}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(s, SX(x), SY(y)); };
  if (o.k === 'carry') { glow(SX(o.post.x), SY(o.post.y), PPM * 2.5, '#5ef0d0', 0.3); ring(o.post.x, o.post.y, 1.5, '#5ef0d0', 0.1); ctx.fillStyle = '#2a3440'; ctx.beginPath(); ctx.arc(SX(o.post.x), SY(o.post.y), PPM * 0.45, 0, TAU); ctx.fill(); ctx.strokeStyle = '#5ef0d0'; ctx.lineWidth = 3; ctx.stroke(); if (o.item) { glow(SX(o.item.x), SY(o.item.y), PPM * 1.4, '#ffcf5a', 0.5); icon(o.item.x, o.item.y + Math.sin(TIME * 3) * 0.1, objIcon(o)); } }
  else if (o.k === 'zone') { const z = o.z; glow(SX(z.x), SY(z.y), z.r * PPM * 1.3, '#ffcf5a', o.inside ? 0.5 : 0.25); ring(z.x, z.y, z.r, '#ffcf5a', 0.08); ctx.strokeStyle = '#ffcf5a'; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(SX(z.x), SY(z.y), z.r * PPM + 6, -Math.PI / 2, -Math.PI / 2 + TAU * o.prog / o.need); ctx.stroke(); }
  else if (o.k === 'stations') for (const s of o.items) { if (o.t < s.at) { ctx.fillStyle = 'rgba(40,50,60,0.7)'; ctx.fillRect(SX(s.x) - PPM * 0.35, SY(s.y) - PPM * 0.35, PPM * 0.7, PPM * 0.7); ctx.strokeStyle = 'rgba(255,255,255,0.18)'; ctx.lineWidth = 2; ctx.setLineDash([5, 6]); ctx.beginPath(); ctx.arc(SX(s.x), SY(s.y), 1.6 * PPM, 0, TAU); ctx.stroke(); ctx.setLineDash([]); ctx.fillStyle = 'rgba(255,255,255,0.6)'; ctx.font = `800 ${Math.round(PPM * 0.45)}px Poppins, ui-rounded, system-ui, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(Math.ceil(s.at - o.t) + ' s', SX(s.x), SY(s.y) + PPM * 0.9); continue; } glow(SX(s.x), SY(s.y), PPM * 1.6, s.on ? '#5ef0d0' : '#ffcf5a', s.on ? 0.45 : 0.2); ring(s.x, s.y, 1.6, s.on ? '#5ef0d0' : '#ffcf5a'); ctx.fillStyle = s.on ? '#5ef0d0' : '#3a3a4a'; ctx.fillRect(SX(s.x) - PPM * 0.35, SY(s.y) - PPM * 0.35, PPM * 0.7, PPM * 0.7); if (!s.on && s.p > 0) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(SX(s.x), SY(s.y), PPM * 1.6 + 5, -Math.PI / 2, -Math.PI / 2 + TAU * s.p / o.hold); ctx.stroke(); } }
  else if (o.k === 'sequence') o.tiles.forEach((tl, i) => { const idx = o.seq.indexOf(i); const showing = !(o.wait > 0) && o.show > 0 && idx >= 0; const done = idx >= 0 && idx < o.step; ctx.fillStyle = done ? 'rgba(94,240,208,0.5)' : showing ? `rgba(255,207,90,${0.3 + 0.3 * pulse})` : 'rgba(255,255,255,0.08)'; ctx.fillRect(SX(tl.x) - PPM * 1.1, SY(tl.y) - PPM * 1.1, PPM * 2.2, PPM * 2.2); ctx.strokeStyle = 'rgba(255,255,255,0.4)'; ctx.lineWidth = 2; ctx.strokeRect(SX(tl.x) - PPM * 1.1, SY(tl.y) - PPM * 1.1, PPM * 2.2, PPM * 2.2); if (showing || done) { ctx.fillStyle = '#fff'; ctx.font = `900 ${Math.round(PPM * 1.1)}px Poppins, ui-rounded, system-ui, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(idx + 1, SX(tl.x), SY(tl.y)); } });
  else if (o.k === 'collect') { for (const it of o.items) if (!it.got && o.t >= it.at) { glow(SX(it.x), SY(it.y), PPM * 1.2, '#ffcf5a', 0.45); icon(it.x, it.y + Math.sin(TIME * 3 + it.x) * 0.1, { maleta: '🧳', bandera: '🚩', 'energía': '⚡' }[o.label] || '⭐'); } if (o.retC) { ring(o.retC.x, o.retC.y, 1.6, '#5ef0d0', 0.15); icon(o.retC.x, o.retC.y, '⛳'); } }
  else if (o.k === 'escort') { ctx.strokeStyle = 'rgba(255,255,255,0.15)'; ctx.lineWidth = PPM * 0.5; ctx.setLineDash([12, 12]); ctx.beginPath(); ctx.moveTo(SX(o.pos.x), SY(o.pos.y)); for (let i = o.seg + 1; i < o.path.length; i++) ctx.lineTo(SX(o.path[i].x), SY(o.path[i].y)); ctx.stroke(); ctx.setLineDash([]); const end = o.path[o.path.length - 1]; ring(end.x, end.y, 1.5, '#5ef0d0', 0.15); glow(SX(o.pos.x), SY(o.pos.y), PPM * 2, o.blocked ? '#ff6b6b' : '#ffcf5a', 0.35); ring(o.pos.x, o.pos.y, 4.5, o.near ? '#ffcf5a' : '#888888'); icon(o.pos.x, o.pos.y, { bote: '🚣', vagoneta: '🛒', ascensor: '🛗', farero: '🧓' }[o.label] || '🚣', 1.2); }
}
function drawTrails() {
  ctx.globalCompositeOperation = 'lighter';
  for (const tr of W.trails) {
    const k = 1 - tr.t / tr.life; const ax = SX(tr.ax), ay = SY(tr.ay), bx = SX(tr.bx), by = SY(tr.by);
    const w = tr.w * PPM; const flick = 0.85 + 0.15 * Math.sin(TIME * 20 + tr.id * 10);
    ctx.lineCap = 'round';
    ctx.strokeStyle = `rgba(94,240,208,${0.22 * k * flick})`; ctx.lineWidth = w * 1.6; ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke();
    ctx.strokeStyle = `rgba(127,245,224,${0.5 * k * flick})`; ctx.lineWidth = w * 0.8; ctx.stroke();
    ctx.strokeStyle = `rgba(230,255,250,${0.8 * k})`; ctx.lineWidth = Math.max(2, w * 0.2); ctx.stroke();
  }
  ctx.globalCompositeOperation = 'source-over'; ctx.lineCap = 'butt';
  if (P.dash) { ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = 'rgba(127,245,224,0.5)'; ctx.lineCap = 'round'; ctx.lineWidth = ST.trailW * PPM * 0.8; ctx.beginPath(); ctx.moveTo(SX(P.dash.sx), SY(P.dash.sy)); ctx.lineTo(SX(P.x), SY(P.y)); ctx.stroke(); ctx.lineCap = 'butt'; ctx.globalCompositeOperation = 'source-over'; }
}
function drawShots() {
  ctx.lineCap = 'round';
  for (const s of W.shots) {
    const x = SX(s.x), y = SY(s.y), L = PPM * 0.55 * s.size;
    const tx = x - Math.cos(s.a) * L, ty = y - Math.sin(s.a) * L;
    ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = rgba(s.col, 0.35); ctx.lineWidth = 7 * s.size; ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(x, y); ctx.stroke();
    ctx.globalCompositeOperation = 'source-over'; ctx.strokeStyle = s.kind === 'shot' ? '#cdd3dc' : s.col; ctx.lineWidth = 2.4 * s.size; ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(x, y); ctx.stroke();
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.moveTo(x + Math.cos(s.a) * 5 * s.size, y + Math.sin(s.a) * 5 * s.size); ctx.lineTo(x + Math.cos(s.a + 2.5) * 4 * s.size, y + Math.sin(s.a + 2.5) * 4 * s.size); ctx.lineTo(x + Math.cos(s.a - 2.5) * 4 * s.size, y + Math.sin(s.a - 2.5) * 4 * s.size); ctx.fill();
  }
  ctx.lineCap = 'butt';
  for (const b of W.ebul) {
    const x = SX(b.x), y = SY(b.y), r = b.r * PPM;
    if (b.hook) { const h = b.hook; ctx.strokeStyle = 'rgba(160,184,255,0.8)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(SX(h.x), SY(h.y)); ctx.lineTo(x, y); ctx.stroke(); }
    if (b.harp) { ctx.strokeStyle = '#ff5a5a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - b.vx * 0.03 * PPM, y - b.vy * 0.03 * PPM); ctx.stroke(); continue; }
    if (b.blade) { ctx.save(); ctx.translate(x, y); ctx.rotate(TIME * 14); ctx.fillStyle = '#e8f8ff'; ctx.strokeStyle = '#2a4050'; ctx.lineWidth = 2; ctx.beginPath(); for (let i = 0; i < 3; i++) { const a = i / 3 * TAU; ctx.lineTo(Math.cos(a) * r * 1.4, Math.sin(a) * r * 1.4); ctx.lineTo(Math.cos(a + 1) * r * 0.4, Math.sin(a + 1) * r * 0.4); } ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore(); continue; }
    ctx.globalCompositeOperation = 'lighter'; glow(x, y, r * 2.6, b.col || '#ff7a4a', 0.55); ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x, y, r * 0.75, 0, TAU); ctx.fill(); ctx.strokeStyle = b.col || '#ff7a4a'; ctx.lineWidth = 2.5; ctx.stroke();
    if (b.long) { ctx.strokeStyle = 'rgba(255,90,90,0.6)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - b.vx * 0.04 * PPM, y - b.vy * 0.04 * PPM); ctx.stroke(); }
  }
  // minas
  for (const m of W.mines) { const x = SX(m.x), y = SY(m.y); ball(ctx, x, y, PPM * 0.3, '#d04a3a'); ctx.fillStyle = m.t > m.arm && Math.sin(TIME * 10) > 0 ? '#ffe27a' : '#5a1a10'; ctx.beginPath(); ctx.arc(x, y, PPM * 0.1, 0, TAU); ctx.fill(); ctx.strokeStyle = 'rgba(255,207,90,0.2)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(x, y, 2.5 * PPM, 0, TAU); ctx.stroke(); }
  // aliados (Réplica) y dron Gaviota
  for (const a of W.allies) { ctx.globalAlpha = 0.6; ball(ctx, SX(a.x), SY(a.y), P.r * PPM, '#7ff5e0'); ctx.globalAlpha = 1; }
  if (RUN.weapon === 'Gaviota') { const dx = SX(P.x + Math.cos(W.t * 2) * 1.1), dy = SY(P.y - 0.9 + Math.sin(W.t * 2) * 0.4); ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.beginPath(); ctx.ellipse(dx, dy + PPM * 0.6, PPM * 0.25, PPM * 0.1, 0, 0, TAU); ctx.fill(); ctx.fillStyle = '#f4f8ff'; ctx.strokeStyle = '#2a3440'; ctx.lineWidth = 2; ctx.beginPath(); const fl = Math.sin(TIME * 18) * PPM * 0.12; ctx.moveTo(dx - PPM * 0.4, dy - fl); ctx.quadraticCurveTo(dx, dy + PPM * 0.15, dx + PPM * 0.4, dy - fl); ctx.quadraticCurveTo(dx, dy - PPM * 0.05, dx - PPM * 0.4, dy - fl); ctx.fill(); ctx.stroke(); }
  // recogibles
  for (const k of W.pick) { const x = SX(k.x), y = SY(k.y) + Math.sin(TIME * 4 + k.x) * 3; if (k.k === 'heal') { glow(x, y, PPM * 0.8, '#7dff9a', 0.5); ctx.fillStyle = '#7dff9a'; ctx.fillRect(x - 3, y - 8, 6, 16); ctx.fillRect(x - 8, y - 3, 16, 6); } else if (k.k === 'bubble') { ctx.strokeStyle = '#7fd8ff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, y, PPM * 0.35, 0, TAU); ctx.stroke(); glow(x, y, PPM * 0.6, '#7fd8ff', 0.3); } else if (k.k === 'ticket') { glow(x, y, PPM, '#ffcf5a', 0.6); ctx.font = `${Math.round(PPM * 0.9)}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('🎫', x, y); } }
}
function drawFx(dt) {
  for (let i = W.fx.length - 1; i >= 0; i--) {
    const f = W.fx[i]; f.t += dt; if (f.t >= f.life) { W.fx.splice(i, 1); continue; }
    const k = f.t / f.life;
    switch (f.k) {
      case 'entry': { const x = SX(clamp(f.x, 0.5, ARENA_W - 0.5)), y = SY(clamp(f.y, 0.5, ARENA_H - 0.5)); const bl = 0.5 + 0.5 * Math.sin(TIME * 14); ctx.strokeStyle = `rgba(255,90,90,${0.8 * bl * (1 - k * 0.5)})`; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(x, y, PPM * 1.3, 0, TAU); ctx.stroke(); glow(x, y, PPM * 2, '#ff5a5a', 0.3 * bl); break; }
      case 'splat': { ctx.fillStyle = rgba(f.col, 0.35 * (1 - k)); ctx.beginPath(); ctx.arc(SX(f.x), SY(f.y), f.r * PPM * (0.6 + k * 0.6), 0, TAU); ctx.fill(); break; }
      case 'boom': case 'ringfx': { ctx.globalCompositeOperation = 'lighter'; const r = f.r * PPM * (0.3 + 0.7 * Math.sqrt(k)); if (f.k === 'boom') glow(SX(f.x), SY(f.y), r * 1.2, f.col, 0.55 * (1 - k)); ctx.strokeStyle = rgba(f.col, 0.9 * (1 - k)); ctx.lineWidth = 4 * (1 - k) + 1; ctx.beginPath(); ctx.arc(SX(f.x), SY(f.y), r, 0, TAU); ctx.stroke(); ctx.globalCompositeOperation = 'source-over'; break; }
      case 'conefx': { ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = rgba(f.col, 0.5 * (1 - k)); ctx.beginPath(); ctx.moveTo(SX(f.x), SY(f.y)); ctx.arc(SX(f.x), SY(f.y), f.range * PPM, f.a - f.spread / 2, f.a + f.spread / 2); ctx.closePath(); ctx.fill(); ctx.globalCompositeOperation = 'source-over'; break; }
      case 'muzzle': { ctx.globalCompositeOperation = 'lighter'; glow(SX(f.x), SY(f.y), PPM * (f.big ? 0.9 : 0.5), '#ffe9b0', 0.8 * (1 - k)); ctx.globalCompositeOperation = 'source-over'; break; }
      case 'beam': case 'bolt': { ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = rgba(f.col || '#c8f0ff', 0.9 * (1 - k)); ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(SX(f.x), SY(f.y)); if (f.k === 'bolt') { for (let j = 1; j < 6; j++) { const t = j / 6; ctx.lineTo(SX(lerp(f.x, f.x2, t)) + rand(-6, 6), SY(lerp(f.y, f.y2, t)) + rand(-6, 6)); } } ctx.lineTo(SX(f.x2), SY(f.y2)); ctx.stroke(); ctx.globalCompositeOperation = 'source-over'; break; }
      case 'steam': { for (let j = 0; j < 3; j++) { const bb = (TIME * 0.7 + j / 3) % 1; ctx.fillStyle = `rgba(230,240,255,${0.35 * (1 - bb)})`; ctx.beginPath(); ctx.arc(SX(W.boss ? W.boss.x : f.x) + Math.sin(j * 3 + TIME) * 10, SY(W.boss ? W.boss.y : f.y) - bb * PPM * 2.5, PPM * (0.4 + bb * 0.8), 0, TAU); ctx.fill(); } break; }
      case 'safe': { ctx.strokeStyle = 'rgba(127,245,224,0.8)'; ctx.lineWidth = 3; ctx.setLineDash([8, 6]); ctx.beginPath(); ctx.arc(SX(f.x), SY(f.y), 3 * PPM, 0, TAU); ctx.stroke(); ctx.setLineDash([]); ctx.fillStyle = 'rgba(127,245,224,0.08)'; ctx.fill(); break; }
      case 'calm': { const M = f.ref; if (!M.calm) { f.life = 0; break; } ctx.strokeStyle = 'rgba(200,220,255,0.5)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(SX(M.calm.x), SY(M.calm.y), 2.5 * PPM, 0, TAU); ctx.stroke(); ctx.fillStyle = 'rgba(200,220,255,0.06)'; ctx.fill(); break; }
      case 'sweep': { const x = lerp(-0.2, 1.2, k) * VW; const gg = ctx.createLinearGradient(x - 120, 0, x + 120, 0); gg.addColorStop(0, 'rgba(255,240,180,0)'); gg.addColorStop(0.5, 'rgba(255,240,180,0.35)'); gg.addColorStop(1, 'rgba(255,240,180,0)'); ctx.fillStyle = gg; ctx.fillRect(x - 120, 0, 240, VH); break; }
    }
  }
  // partículas
  ctx.globalCompositeOperation = 'lighter';
  for (let i = W.parts.length - 1; i >= 0; i--) { const p = W.parts[i]; p.t += dt; if (p.t >= p.life) { W.parts.splice(i, 1); continue; } p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 0.92; p.vy *= 0.92; const k = 1 - p.t / p.life; ctx.fillStyle = rgba(p.col, 0.85 * k); ctx.beginPath(); ctx.arc(SX(p.x), SY(p.y), Math.max(1, p.s * PPM * (0.5 + k * 0.5)), 0, TAU); ctx.fill(); }
  ctx.globalCompositeOperation = 'source-over';
}
function drawTexts(dt) {
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  for (let i = W.texts.length - 1; i >= 0; i--) { const t = W.texts[i]; t.t += dt; if (t.t > 0.8) { W.texts.splice(i, 1); continue; } const k = t.t / 0.8; const sz = (t.big ? 0.62 : 0.44) * PPM * (k < 0.15 ? 1 + (0.15 - k) * 3 : 1); ctx.font = `800 ${Math.round(sz)}px Poppins, ui-rounded, system-ui, sans-serif`; ctx.globalAlpha = 1 - k * k; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(5,10,20,0.9)'; const x = SX(t.x + t.vx * k), y = SY(t.y) - k * PPM * 0.9; ctx.strokeText(t.s, x, y); ctx.fillStyle = t.col; ctx.fillText(t.s, x, y); }
  ctx.globalAlpha = 1;
}
function drawLight() {
  // oscuridad nocturna con luz alrededor de Vera y barrido del faro
  const dark = W.darkT > 0 ? 0.82 : W.r.b === 9 ? 0.42 : 0.3;
  const x = SX(P.x), y = SY(P.y);
  const r0 = (W.darkT > 0 ? 2 : 6) * PPM, r1 = (W.darkT > 0 ? 5.5 : 16) * PPM;
  const g = ctx.createRadialGradient(x, y, r0, x, y, r1); g.addColorStop(0, 'rgba(2,6,18,0)'); g.addColorStop(1, `rgba(2,6,18,${dark})`);
  ctx.fillStyle = g; ctx.fillRect(0, 0, VW, VH);
  // haz del faro (lejano)
  const lx = SX(ARENA_W + 6), ly = SY(-6), a = TIME * 0.25;
  ctx.globalCompositeOperation = 'lighter';
  ctx.save(); ctx.translate(lx, ly); ctx.rotate(Math.PI * 0.75 + Math.sin(a) * 0.6);
  const bg = ctx.createLinearGradient(0, 0, 60 * PPM, 0); bg.addColorStop(0, 'rgba(255,230,160,0.09)'); bg.addColorStop(1, 'rgba(255,230,160,0)'); ctx.fillStyle = bg;
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(60 * PPM, -6 * PPM); ctx.lineTo(60 * PPM, 6 * PPM); ctx.closePath(); ctx.fill(); ctx.restore();
  ctx.globalCompositeOperation = 'source-over';
  // luz cálida alrededor de Vera (farol)
  ctx.globalCompositeOperation = 'lighter'; glow(x, y, PPM * 3.2, '#ffcf5a', 0.08); ctx.globalCompositeOperation = 'source-over';
}

// flechas en el borde hacia lo importante que queda fuera de la pantalla
function drawPointers() {
  const pts = [];
  const o = W.obj;
  if (o && !o.done) {
    if (o.k === 'carry') { const t = P.carry ? o.post : o.item; if (t) pts.push([t, '#ffcf5a']); }
    else if (o.k === 'zone') pts.push([o.z, '#ffcf5a']);
    else if (o.k === 'stations') for (const s of o.items) { if (!s.on && o.t >= s.at) pts.push([s, '#ffcf5a']); }
    else if (o.k === 'collect') { for (const it of o.items) if (!it.got && o.t >= it.at) pts.push([it, '#ffcf5a']); if (o.retC) pts.push([o.retC, '#5ef0d0']); }
    else if (o.k === 'escort') pts.push([o.pos, '#ffcf5a']);
    else if (o.k === 'sequence' && !(o.wait > 0) && o.show <= 0 && o.tiles[o.seq[o.step]]) pts.push([o.tiles[o.seq[o.step]], '#5ef0d0']);
  }
  const live = W.en.filter(e => !e.dead && !e.isBoss && (!e.part || e.hp < 1e8));
  if (W.boss && !W.boss.dead && !W.boss.hiddenB) pts.push([W.boss, '#ff6b6b']);
  for (const e of live) if (e.part) pts.push([e, '#ffe27a']);
  if (W.r.type === 'LIMPIEZA' && live.length <= 4 && W.waveI >= W.r.waves.length) for (const e of live) if (!e.part) pts.push([e, '#ff8a8a']);
  const m = 26;
  for (const [t, col] of pts) {
    const x = SX(t.x), y = SY(t.y);
    if (x > m && x < VW - m && y > m + 40 && y < VH - m) continue;
    const cx = VW / 2, cy = VH / 2, a = Math.atan2(y - cy, x - cx);
    const kx = (VW / 2 - m) / Math.abs(Math.cos(a) || 1e-6), ky = (VH / 2 - m) / Math.abs(Math.sin(a) || 1e-6), k = Math.min(kx, ky);
    const px = cx + Math.cos(a) * k, py = cy + Math.sin(a) * k;
    const pulse = 1 + 0.12 * Math.sin(TIME * 6);
    ctx.save(); ctx.translate(px, py); ctx.rotate(a); ctx.scale(pulse, pulse);
    ctx.fillStyle = rgba(col, 0.9); ctx.strokeStyle = 'rgba(5,10,20,0.8)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(12, 0); ctx.lineTo(-8, -9); ctx.lineTo(-3, 0); ctx.lineTo(-8, 9); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.restore();
  }
}
function drawWorld(dt) {
  TIME += dt;
  // cámara
  const lookX = P.x + P.vx * 0.15, lookY = P.y + P.vy * 0.15;
  const halfW = VW / 2 / PPM, halfH = VH / 2 / PPM;
  // márgenes para que Vera nunca quede bajo el marcador o el botón de impulso
  const topM = (SAFE.t + 84) / PPM, botM = (SAFE.b + 70) / PPM, lefM = (SAFE.l + 40) / PPM, rigM = (SAFE.r + 100) / PPM;
  let tx = clamp(lookX, halfW - lefM, ARENA_W - halfW + rigM), ty = clamp(lookY, halfH - topM, ARENA_H - halfH + botM);
  if (halfW * 2 > ARENA_W + lefM + rigM) tx = (ARENA_W - lefM + rigM) / 2; if (halfH * 2 > ARENA_H + topM + botM) ty = (ARENA_H - topM + botM) / 2;
  CAM.x = lerp(CAM.x, tx, Math.min(1, dt * 6)); CAM.y = lerp(CAM.y, ty, Math.min(1, dt * 6));
  if (W.camSnap) { CAM.x = tx; CAM.y = ty; W.camSnap = false; }
  let shx = 0, shy = 0; if (W.shake > 0) { shx = rand(-1, 1) * W.shake * PPM * 0.5; shy = rand(-1, 1) * W.shake * PPM * 0.5; W.shake = Math.max(0, W.shake - dt * 1.6); }
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  drawWater();
  ctx.save(); ctx.translate(shx, shy);
  if (FLOOR_KEY !== W.r.n + '_' + PPM) buildFloor();
  ctx.drawImage(FLOOR, SX(0), SY(0), ARENA_W * PPM, ARENA_H * PPM);
  // caústicas en el acuario
  if (W.r.b === 5) { ctx.globalCompositeOperation = 'lighter'; for (let i = 0; i < 14; i++) { const cx = SX((i * 5.3 + TIME * 0.6) % ARENA_W), cy = SY((i * 3.7) % ARENA_H + Math.sin(TIME + i) * 0.6); glow(cx, cy, PPM * 2.2, '#7af0ff', 0.08); } ctx.globalCompositeOperation = 'source-over'; }
  drawObjective();
  drawHaz();
  drawTrails();
  // orden por profundidad
  const list = W.en.filter(e => !e.dead);
  list.sort((a, b) => a.y - b.y);
  drawObs();
  drawAimLines();
  let vDrawn = false;
  for (const e of list) { if (!vDrawn && e.y > P.y) { if (STATE !== 'dead') drawVera(); vDrawn = true; } drawEnemy(e); }
  if (!vDrawn && STATE !== 'dead') drawVera();
  drawShots();
  drawFx(dt);
  // viento
  if (W.windT > 0 && W.wind) { ctx.strokeStyle = 'rgba(230,240,255,0.25)'; ctx.lineWidth = 2; for (let i = 0; i < 24; i++) { const x = (i * 97 + TIME * W.wind.x * 60) % VW, y = (i * 53 + TIME * W.wind.y * 60) % VH; const xx = (x + VW) % VW, yy = (y + VH) % VH; ctx.beginPath(); ctx.moveTo(xx, yy); ctx.lineTo(xx + W.wind.x * 14, yy + W.wind.y * 14); ctx.stroke(); } }
  ctx.restore();
  drawLight();
  ctx.save(); ctx.translate(shx, shy); drawTexts(dt); ctx.restore();
  if (STATE === 'play') drawPointers();
  if (P.hurtFlash > 0) { ctx.fillStyle = `rgba(255,40,40,${P.hurtFlash * 0.8})`; const g = ctx.createRadialGradient(VW / 2, VH / 2, VH * 0.3, VW / 2, VH / 2, VW * 0.7); g.addColorStop(0, 'rgba(255,40,40,0)'); g.addColorStop(1, `rgba(255,40,40,${P.hurtFlash * 1.6})`); ctx.fillStyle = g; ctx.fillRect(0, 0, VW, VH); }
  if (P.hp < ST.maxHp * 0.3 && STATE === 'play') { const a = 0.18 + 0.12 * Math.sin(TIME * 5); const g = ctx.createRadialGradient(VW / 2, VH / 2, VH * 0.35, VW / 2, VH / 2, VW * 0.7); g.addColorStop(0, 'rgba(200,0,0,0)'); g.addColorStop(1, `rgba(200,0,0,${a})`); ctx.fillStyle = g; ctx.fillRect(0, 0, VW, VH); }
}
