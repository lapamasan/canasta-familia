// ===== constructor de geometria (low-poly con color por vertice) =====
function normalMat(m) {
  // inversa traspuesta del 3x3 superior
  const a = m[0], b = m[1], c = m[2], d = m[4], e = m[5], f = m[6], g = m[8], h = m[9], i = m[10];
  const A = e * i - f * h, B = -(d * i - f * g), C = d * h - e * g;
  const D = -(b * i - c * h), E = a * i - c * g, F = -(a * h - b * g);
  const G = b * f - c * e, H = -(a * f - c * d), I = a * e - b * d;
  const det = a * A + b * B + c * C || 1;
  return [A / det, B / det, C / det, D / det, E / det, F / det, G / det, H / det, I / det];
}
class MB {
  constructor() { this.p = []; this.n = []; this.c = []; this.i = []; this.vc = 0; this.lit = 255; this.jit = 0; this.rng = RNG(7); }
  col(h) {
    const j = this.jit ? 1 + (this.rng() - 0.5) * this.jit : 1;
    return [clamp(((h >> 16) & 255) * j, 0, 255) | 0, clamp(((h >> 8) & 255) * j, 0, 255) | 0, clamp((h & 255) * j, 0, 255) | 0, this.lit];
  }
  v(x, y, z, nx, ny, nz, c) {
    this.p.push(x, y, z); this.n.push(nx, ny, nz); this.c.push(c[0], c[1], c[2], c[3]); return this.vc++;
  }
  // punto transformado
  static tp(m, x, y, z) { return m ? [m[0] * x + m[4] * y + m[8] * z + m[12], m[1] * x + m[5] * y + m[9] * z + m[13], m[2] * x + m[6] * y + m[10] * z + m[14]] : [x, y, z]; }
  static tn(nm, x, y, z) { if (!nm) return [x, y, z]; const r = [nm[0] * x + nm[1] * y + nm[2] * z, nm[3] * x + nm[4] * y + nm[5] * z, nm[6] * x + nm[7] * y + nm[8] * z]; const l = Math.hypot(r[0], r[1], r[2]) || 1; return [r[0] / l, r[1] / l, r[2] / l]; }
  // triangulo con normal plana (puntos ya en mundo)
  triW(a, b, c, col) {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
    const cc = typeof col === 'number' ? this.col(col) : col;
    const i0 = this.v(a[0], a[1], a[2], nx, ny, nz, cc), i1 = this.v(b[0], b[1], b[2], nx, ny, nz, cc), i2 = this.v(c[0], c[1], c[2], nx, ny, nz, cc);
    this.i.push(i0, i1, i2);
  }
  quadW(a, b, c, d, col) {
    const ux = c[0] - a[0], uy = c[1] - a[1], uz = c[2] - a[2], vx = d[0] - b[0], vy = d[1] - b[1], vz = d[2] - b[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
    const cc = typeof col === 'number' ? this.col(col) : col;
    const i0 = this.v(a[0], a[1], a[2], nx, ny, nz, cc), i1 = this.v(b[0], b[1], b[2], nx, ny, nz, cc), i2 = this.v(c[0], c[1], c[2], nx, ny, nz, cc), i3 = this.v(d[0], d[1], d[2], nx, ny, nz, cc);
    this.i.push(i0, i1, i2, i0, i2, i3);
  }
  // caja centrada; cols: color o [arriba, lados, abajo]
  box(m, w, h, d, col, taper) {
    const x = w / 2, y = h / 2, z = d / 2; const t = taper || 0; // taper estrecha la parte de arriba
    const tx = x * (1 - t), tz = z * (1 - (taper && taper.z !== undefined ? taper.z : 0));
    const P = [[-x, -y, -z], [x, -y, -z], [x, -y, z], [-x, -y, z], [-tx, y, -tz], [tx, y, -tz], [tx, y, tz], [-tx, y, tz]].map(p => MB.tp(m, p[0], p[1], p[2]));
    const ct = Array.isArray(col) ? col[0] : col, cs = Array.isArray(col) ? col[1] : col, cb = Array.isArray(col) ? col[2] : shadeHex(col, 0.8);
    this.quadW(P[4], P[7], P[6], P[5], ct); // arriba
    this.quadW(P[0], P[1], P[2], P[3], cb); // abajo
    this.quadW(P[3], P[2], P[6], P[7], cs); // delante (+z)
    this.quadW(P[1], P[0], P[4], P[5], cs); // detras
    this.quadW(P[2], P[1], P[5], P[6], cs); // -x (derecha)
    this.quadW(P[0], P[3], P[7], P[4], cs); // +x (izquierda)
  }
  // esfera/elipsoide suave (o facetada si flat)
  sph(m, r, su, sv, col, flat, cut) {
    su = su || 12; sv = sv || 8; const nm = m ? normalMat(m) : null; const cc = this.col(col);
    const vmax = cut ? Math.ceil(sv * cut) : sv;
    if (flat) {
      for (let j = 0; j < vmax; j++) for (let i = 0; i < su; i++) {
        const p = (a, b) => { const th = a / su * TAU, ph = b / sv * PI; return MB.tp(m, r * Math.sin(ph) * Math.cos(th), r * Math.cos(ph), r * Math.sin(ph) * Math.sin(th)); };
        const a = p(i, j), b = p(i + 1, j), c = p(i + 1, j + 1), d = p(i, j + 1);
        if (j === 0) this.triW(a, c, d, col); else if (j === sv - 1) this.triW(a, b, d, col); else this.quadW(a, b, c, d, col);
      }
      return;
    }
    const base = this.vc;
    for (let j = 0; j <= vmax; j++) {
      const ph = j / sv * PI;
      for (let i = 0; i <= su; i++) {
        const th = i / su * TAU; const nx = Math.sin(ph) * Math.cos(th), ny = Math.cos(ph), nz = Math.sin(ph) * Math.sin(th);
        const p = MB.tp(m, r * nx, r * ny, r * nz), n = MB.tn(nm, nx, ny, nz);
        this.v(p[0], p[1], p[2], n[0], n[1], n[2], this.jit ? this.col(col) : cc);
      }
    }
    for (let j = 0; j < vmax; j++) for (let i = 0; i < su; i++) {
      const a = base + j * (su + 1) + i, b = a + 1, c = a + su + 2, d = a + su + 1;
      this.i.push(a, b, c, a, c, d);
    }
  }
  // cilindro a lo largo de y, de -h/2 a h/2; r0 abajo, r1 arriba
  cyl(m, r0, r1, h, seg, col, caps, smoothSide) {
    seg = seg || 10; const y0 = -h / 2, y1 = h / 2; const nm = m ? normalMat(m) : null;
    const capT = caps === undefined || caps === true || caps === 'top', capB = caps === undefined || caps === true || caps === 'bot';
    const ring = (r, y) => { const a = []; for (let i = 0; i < seg; i++) { const t = i / seg * TAU; a.push(MB.tp(m, Math.cos(t) * r, y, Math.sin(t) * r)); } return a; };
    const A = ring(r0, y0), B = ring(r1, y1);
    const cside = Array.isArray(col) ? col[0] : col, ccap = Array.isArray(col) ? col[1] : col;
    if (smoothSide) {
      const base = this.vc; const cc = this.col(cside); const slope = (r0 - r1) / h;
      for (let i = 0; i <= seg; i++) {
        const t = i / seg * TAU; const n = MB.tn(nm, Math.cos(t), slope, Math.sin(t)); const k = i % seg;
        this.v(A[k][0], A[k][1], A[k][2], n[0], n[1], n[2], cc); this.v(B[k][0], B[k][1], B[k][2], n[0], n[1], n[2], cc);
      }
      for (let i = 0; i < seg; i++) { const a = base + i * 2; this.i.push(a, a + 1, a + 3, a, a + 3, a + 2); }
    } else for (let i = 0; i < seg; i++) { const j = (i + 1) % seg; this.quadW(A[i], B[i], B[j], A[j], cside); }
    if (capT && r1 > 0.0001) { const c = MB.tp(m, 0, y1, 0); for (let i = 0; i < seg; i++) this.triW(c, B[(i + 1) % seg], B[i], ccap); }
    if (capB && r0 > 0.0001) { const c = MB.tp(m, 0, y0, 0); for (let i = 0; i < seg; i++) this.triW(c, A[i], A[(i + 1) % seg], ccap); }
  }
  // toro en el plano xz
  torus(m, R, r, su, sv, col) {
    su = su || 16; sv = sv || 6; const nm = m ? normalMat(m) : null; const base = this.vc; const cc = this.col(col);
    for (let i = 0; i <= su; i++) { const a = i / su * TAU; const ca = Math.cos(a), sa = Math.sin(a);
      for (let j = 0; j <= sv; j++) { const b = j / sv * TAU; const cb = Math.cos(b), sb = Math.sin(b);
        const p = MB.tp(m, (R + r * cb) * ca, r * sb, (R + r * cb) * sa), n = MB.tn(nm, cb * ca, sb, cb * sa); this.v(p[0], p[1], p[2], n[0], n[1], n[2], cc); } }
    for (let i = 0; i < su; i++) for (let j = 0; j < sv; j++) { const a = base + i * (sv + 1) + j, b = a + sv + 1; this.i.push(a, a + 1, b + 1, a, b + 1, b); }
  }
  // prisma extruido desde poligono 2D (en xy), profundidad en z
  extrude(m, pts, depth, col, colSide) {
    const z = depth / 2; const n = pts.length;
    const F = pts.map(p => MB.tp(m, p[0], p[1], z)), B = pts.map(p => MB.tp(m, p[0], p[1], -z));
    for (let i = 1; i < n - 1; i++) { this.triW(F[0], F[i], F[i + 1], col); this.triW(B[0], B[i + 1], B[i], col); }
    for (let i = 0; i < n; i++) { const j = (i + 1) % n; this.quadW(F[i], B[i], B[j], F[j], colSide || col); }
  }
  add(o) {
    const off = this.vc; for (const v of o.p) this.p.push(v); for (const v of o.n) this.n.push(v); for (const v of o.c) this.c.push(v);
    for (const v of o.i) this.i.push(v + off); this.vc += o.vc;
  }
  // añade otro MB transformado
  addT(o, m) {
    const off = this.vc; const nm = normalMat(m);
    for (let k = 0; k < o.vc; k++) {
      const p = MB.tp(m, o.p[k * 3], o.p[k * 3 + 1], o.p[k * 3 + 2]), n = MB.tn(nm, o.n[k * 3], o.n[k * 3 + 1], o.n[k * 3 + 2]);
      this.p.push(p[0], p[1], p[2]); this.n.push(n[0], n[1], n[2]); this.c.push(o.c[k * 4], o.c[k * 4 + 1], o.c[k * 4 + 2], o.c[k * 4 + 3]);
    }
    for (const v of o.i) this.i.push(v + off); this.vc += o.vc;
  }
}
