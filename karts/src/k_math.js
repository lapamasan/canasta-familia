'use strict';
// ===== matematicas, matrices, ruido =====
const PI = Math.PI, TAU = Math.PI * 2;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const angWrap = a => { while (a > PI) a -= TAU; while (a < -PI) a += TAU; return a; };
const rand = (a, b) => b === undefined ? Math.random() * (a === undefined ? 1 : a) : a + Math.random() * (b - a);
const randi = (a, b) => Math.floor(a + Math.random() * (b - a + 1));
const pick = a => a[Math.floor(Math.random() * a.length)];
const damp = (cur, target, k, dt) => lerp(cur, target, 1 - Math.exp(-k * dt));
function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
function RNG(seed) { let s = (seed * 2654435761) >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }

// ruido de valor 2D suave (determinista)
function hash2(x, y) { let h = (x * 374761393 + y * 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177 | 0; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
function vnoise(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hash2(xi, yi), b = hash2(xi + 1, yi), c = hash2(xi, yi + 1), d = hash2(xi + 1, yi + 1);
  return lerp(lerp(a, b, u), lerp(c, d, u), v);
}
function fbm(x, y, oct) { let s = 0, a = 0.5, f = 1, n = 0; for (let i = 0; i < (oct || 4); i++) { s += a * vnoise(x * f, y * f); n += a; a *= 0.5; f *= 2.03; } return s / n; }

// ---------- mat4 (columnas) ----------
const M4 = {
  id() { const m = new Float32Array(16); m[0] = m[5] = m[10] = m[15] = 1; return m; },
  persp(o, fovy, asp, n, f) {
    const t = 1 / Math.tan(fovy / 2); o.fill(0);
    o[0] = t / asp; o[5] = t; o[10] = (f + n) / (n - f); o[11] = -1; o[14] = 2 * f * n / (n - f); return o;
  },
  lookAt(o, ex, ey, ez, tx, ty, tz, ux, uy, uz) {
    let zx = ex - tx, zy = ey - ty, zz = ez - tz; let l = Math.hypot(zx, zy, zz) || 1; zx /= l; zy /= l; zz /= l;
    let xx = uy * zz - uz * zy, xy = uz * zx - ux * zz, xz = ux * zy - uy * zx; l = Math.hypot(xx, xy, xz) || 1; xx /= l; xy /= l; xz /= l;
    const yx = zy * xz - zz * xy, yy = zz * xx - zx * xz, yz = zx * xy - zy * xx;
    o[0] = xx; o[1] = yx; o[2] = zx; o[3] = 0; o[4] = xy; o[5] = yy; o[6] = zy; o[7] = 0; o[8] = xz; o[9] = yz; o[10] = zz; o[11] = 0;
    o[12] = -(xx * ex + xy * ey + xz * ez); o[13] = -(yx * ex + yy * ey + yz * ez); o[14] = -(zx * ex + zy * ey + zz * ez); o[15] = 1; return o;
  },
  mul(o, a, b) {
    const r = M4._t;
    for (let c = 0; c < 4; c++) for (let rr = 0; rr < 4; rr++) {
      r[c * 4 + rr] = a[rr] * b[c * 4] + a[4 + rr] * b[c * 4 + 1] + a[8 + rr] * b[c * 4 + 2] + a[12 + rr] * b[c * 4 + 3];
    }
    o.set(r); return o;
  },
  _t: new Float32Array(16),
  // matriz desde base: L (izquierda = +x local), U (arriba), F (delante = +z local), posicion y escala
  basis(o, px, py, pz, lx, ly, lz, ux, uy, uz, fx, fy, fz, s) {
    s = s || 1;
    o[0] = lx * s; o[1] = ly * s; o[2] = lz * s; o[3] = 0;
    o[4] = ux * s; o[5] = uy * s; o[6] = uz * s; o[7] = 0;
    o[8] = fx * s; o[9] = fy * s; o[10] = fz * s; o[11] = 0;
    o[12] = px; o[13] = py; o[14] = pz; o[15] = 1; return o;
  },
  // yaw (hacia +x), pitch (morro abajo +), roll
  yprs(o, px, py, pz, yaw, pitch, roll, s) {
    const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch), cr = Math.cos(roll), sr = Math.sin(roll);
    // F = (sy*cp, -sp, cy*cp)
    const fx = sy * cp, fy = -sp, fz = cy * cp;
    // L0 = (cy,0,-sy) ; U0 = F x L0 ... construimos y aplicamos roll
    let lx = cy, ly = 0, lz = -sy;
    let ux = fy * lz - fz * ly, uy = fz * lx - fx * lz, uz = fx * ly - fy * lx;
    const Lx = lx * cr + ux * sr, Ly = ly * cr + uy * sr, Lz = lz * cr + uz * sr;
    const Ux = ux * cr - lx * sr, Uy = uy * cr - ly * sr, Uz = uz * cr - lz * sr;
    return M4.basis(o, px, py, pz, Lx, Ly, Lz, Ux, Uy, Uz, fx, fy, fz, s);
  },
  // transformaciones para construir geometria
  T(x, y, z) { const m = M4.id(); m[12] = x; m[13] = y; m[14] = z; return m; },
  RX(a) { const m = M4.id(), c = Math.cos(a), s = Math.sin(a); m[5] = c; m[6] = s; m[9] = -s; m[10] = c; return m; },
  RY(a) { const m = M4.id(), c = Math.cos(a), s = Math.sin(a); m[0] = c; m[2] = -s; m[8] = s; m[10] = c; return m; },
  RZ(a) { const m = M4.id(), c = Math.cos(a), s = Math.sin(a); m[0] = c; m[1] = s; m[4] = -s; m[5] = c; return m; },
  S(x, y, z) { const m = M4.id(); m[0] = x; m[5] = y === undefined ? x : y; m[10] = z === undefined ? x : z; return m; },
  // compone de izquierda a derecha: C(A,B,C) = A*B*C
  C(...ms) { let r = M4.id(); for (const m of ms) if (m) M4.mul(r, r, m); return r; }
};
// atajo: transform de pieza
function TR(x, y, z, rx, ry, rz, sx, sy, sz) {
  return M4.C(M4.T(x || 0, y || 0, z || 0), ry ? M4.RY(ry) : null, rx ? M4.RX(rx) : null, rz ? M4.RZ(rz) : null, sx !== undefined ? M4.S(sx, sy === undefined ? sx : sy, sz === undefined ? sx : sz) : null);
}
function hexRGB(h) { return [((h >> 16) & 255) / 255, ((h >> 8) & 255) / 255, (h & 255) / 255]; }
function shadeHex(h, k) { const c = hexRGB(h); return ((clamp(c[0] * k, 0, 1) * 255) << 16) | ((clamp(c[1] * k, 0, 1) * 255) << 8) | (clamp(c[2] * k, 0, 1) * 255); }
function mixHex(a, b, t) { const x = hexRGB(a), y = hexRGB(b); return ((lerp(x[0], y[0], t) * 255) << 16) | ((lerp(x[1], y[1], t) * 255) << 8) | (lerp(x[2], y[2], t) * 255); }
function cssHex(h) { return '#' + (h >>> 0).toString(16).padStart(6, '0'); }
