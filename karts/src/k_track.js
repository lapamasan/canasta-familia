// ===== construccion del circuito =====
const STEP = 1; // metros entre muestras
function catmull(p0, p1, p2, p3, t) {
  const t2 = t * t, t3 = t2 * t; const o = [];
  for (let k = 0; k < 3; k++) { const a = p0[k], b = p1[k], c = p2[k], d = p3[k]; o.push(0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3)); }
  return o;
}
function buildTrack(def, mirror) {
  const th = THEMES[def.theme]; THEME_LAMP = !!th.lamps;
  const sc = def.scale || 1;
  const pts = def.pts.map(p => [p[0] * sc * (mirror ? -1 : 1), p[1] * sc, p[2]]);
  // muestreo denso y reparametrizacion por longitud
  const dense = []; const n = pts.length;
  for (let i = 0; i < n; i++) { const p0 = pts[(i - 1 + n) % n], p1 = pts[i], p2 = pts[(i + 1) % n], p3 = pts[(i + 2) % n]; for (let k = 0; k < 60; k++) dense.push(catmull(p0, p1, p2, p3, k / 60)); }
  const cum = [0]; for (let i = 1; i <= dense.length; i++) { const a = dense[i - 1], b = dense[i % dense.length]; cum.push(cum[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1])); }
  const Ltot = cum[dense.length]; const N = Math.round(Ltot / STEP);
  const T = { def, th, N, L: N * STEP, mirror };
  const X = T.X = new Float32Array(N), Z = T.Z = new Float32Array(N), Y = T.Y = new Float32Array(N);
  let j = 0;
  for (let i = 0; i < N; i++) { const s = i * Ltot / N; while (cum[j + 1] < s) j++; const f = (s - cum[j]) / (cum[j + 1] - cum[j] || 1); const a = dense[j], b = dense[(j + 1) % dense.length]; X[i] = lerp(a[0], b[0], f); Z[i] = lerp(a[1], b[1], f); Y[i] = lerp(a[2], b[2], f); }
  const TX = T.TX = new Float32Array(N), TZ = T.TZ = new Float32Array(N), K = T.K = new Float32Array(N), BK = T.BK = new Float32Array(N);
  for (let i = 0; i < N; i++) { const a = (i - 1 + N) % N, b = (i + 1) % N; const dx = X[b] - X[a], dz = Z[b] - Z[a], l = Math.hypot(dx, dz) || 1; TX[i] = dx / l; TZ[i] = dz / l; }
  const ang = i => Math.atan2(TX[(i + N) % N], TZ[(i + N) % N]);
  const Kraw = new Float32Array(N); for (let i = 0; i < N; i++) Kraw[i] = angWrap(ang(i + 2) - ang(i - 2)) / (4 * STEP);
  for (let i = 0; i < N; i++) { let s = 0; for (let k = -8; k <= 8; k++) s += Kraw[(i + k + N) % N]; K[i] = s / 17; }
  for (let i = 0; i < N; i++) { let s = 0; for (let k = -12; k <= 12; k++) s += K[(i + k + N) % N]; BK[i] = Math.tan(-clamp(s / 25 * 2.2, -0.13, 0.13)); }
  // banderas por muestra
  const HW = T.HW = def.w / 2; const idx = t => Math.round(t * N) % N;
  const inR = (r, i) => { const a = idx(r[0]), b = idx(r[1]); return a <= b ? (i >= a && i <= b) : (i >= a || i <= b); };
  const SHL = T.SHL = new Float32Array(N), SHR = T.SHR = new Float32Array(N), WL = T.WL = new Uint8Array(N), WR = T.WR = new Uint8Array(N), CARVE = T.CARVE = new Uint8Array(N), SURF = T.SURF = new Uint8Array(N);
  for (let i = 0; i < N; i++) {
    SHL[i] = SHR[i] = 7; WL[i] = WR[i] = 1;
    for (const r of def.open || []) if (inR(r, i)) { if (r[2] !== 'R') { WL[i] = 0; SHL[i] = 1.2; } if (r[2] !== 'L') { WR[i] = 0; SHR[i] = 1.2; } CARVE[i] = 1; }
    for (const r of def.bridge || []) if (inR(r, i)) { SHL[i] = SHR[i] = 1.0; CARVE[i] = 2; SURF[i] = 2; }
    for (const r of def.ice || []) if (inR(r, i)) SURF[i] = 1;
  }
  // rampas
  T.ramps = (def.ramps || []).map(r => { const i1 = idx(r[0]); return { i0: (i1 - 9 + N) % N, i1, d0: r[1], d1: r[2], h: 1.7 }; });
  T.boosts = (def.boosts || []).map(b => ({ i: idx(b[0]), d: b[1] * (mirror ? -1 : 1) }));
  T.rampH = (i, f, d) => {
    for (const r of T.ramps) { let k = i - r.i0; if (k < 0) k += N; if (k < 9 && d >= r.d0 - 0.2 && d <= r.d1 + 0.2) return r.h * (k + f) / 9; }
    return 0;
  };
  T.surfY = (i, f, d) => { const i2 = (i + 1) % N; return lerp(Y[i], Y[i2], f) + d * lerp(BK[i], BK[i2], f) + T.rampH(i, f, d); };
  T.LX = i => TZ[i]; T.LZ = i => -TX[i];
  // proyeccion de un punto sobre el eje
  T.project = (px, pz, hint, o) => {
    o = o || {}; let best = -1, bd = 1e18;
    if (hint === undefined || hint < 0) { for (let i = 0; i < N; i += 4) { const dx = px - X[i], dz = pz - Z[i], d2 = dx * dx + dz * dz; if (d2 < bd) { bd = d2; best = i; } } hint = best; bd = 1e18; }
    for (let k = -10; k <= 14; k++) { const i = (hint + k + N) % N; const dx = px - X[i], dz = pz - Z[i], d2 = dx * dx + dz * dz; if (d2 < bd) { bd = d2; best = i; } }
    if (bd > 900 && hint >= 0) return T.project(px, pz, -1, o);
    let i0 = best; const al = (px - X[i0]) * TX[i0] + (pz - Z[i0]) * TZ[i0]; if (al < 0) i0 = (i0 - 1 + N) % N;
    const f = clamp((px - X[i0]) * TX[i0] + (pz - Z[i0]) * TZ[i0], 0, STEP) / STEP;
    const i2 = (i0 + 1) % N; const cx = lerp(X[i0], X[i2], f), cz = lerp(Z[i0], Z[i2], f);
    const lx = lerp(TZ[i0], TZ[i2], f), lz = -lerp(TX[i0], TX[i2], f);
    o.i = i0; o.f = f; o.s = i0 + f; o.d = (px - cx) * lx + (pz - cz) * lz; o.tx = lerp(TX[i0], TX[i2], f); o.tz = lerp(TZ[i0], TZ[i2], f);
    return o;
  };
  // linea de carrera (banda elastica)
  const LD = T.lineD = new Float32Array(N); const lim = HW - 2.4;
  for (let it = 0; it < 240; it++) {
    for (let i = 0; i < N; i++) {
      const a = (i - 7 + N) % N, b = (i + 7) % N;
      const ax = X[a] + TZ[a] * LD[a], az = Z[a] - TX[a] * LD[a], bx = X[b] + TZ[b] * LD[b], bz = Z[b] - TX[b] * LD[b];
      const mx = (ax + bx) / 2, mz = (az + bz) / 2; const dd = (mx - X[i]) * TZ[i] - (mz - Z[i]) * TX[i];
      LD[i] = clamp(lerp(LD[i], dd, 0.6), -lim, lim);
    }
  }
  for (const r of T.ramps) for (let k = -14; k < 14; k++) { const i = (r.i0 + k + N) % N; LD[i] = lerp(LD[i], (r.d0 + r.d1) / 2, 0.85); }
  // velocidad segura por curvatura de la linea
  T.vSafe = new Float32Array(N);
  for (let i = 0; i < N; i++) { let km = 0; for (let k = 0; k < 24; k += 3) km = Math.max(km, Math.abs(K[(i + k) % N])); T.vSafe[i] = Math.sqrt(34 / Math.max(km, 0.0005)); }
  // objetos en pista
  T.itemRows = (def.items || []).map(t => { const i = idx(t); const arr = []; const cnt = def.w >= 16 ? 5 : 4; for (let k = 0; k < cnt; k++) { const d = lerp(-HW + 2.5, HW - 2.5, k / (cnt - 1)); arr.push({ i, d, x: X[i] + TZ[i] * d, z: Z[i] - TX[i] * d, y: T.surfY(i, 0, d) + 1.1, t: 0 }); } return arr; }).flat();
  T.coins = []; for (const c of def.coins || []) { const i0 = idx(c[0]); for (let k = 0; k < c[2]; k++) { const i = (i0 + k * 4) % N, d = c[1] * (mirror ? -1 : 1); T.coins.push({ i, d, x: X[i] + TZ[i] * d, z: Z[i] - TX[i] * d, y: T.surfY(i, 0, d) + 0.8, t: 0 }); } }
  // parrilla de salida: 12 posiciones detras de la linea
  T.grid = []; for (let k = 0; k < 12; k++) { const row = Math.floor(k / 2), side = k % 2 ? -1 : 1; const i = (N - 8 - row * 6 - (side < 0 ? 3 : 0)) % N; const d = side * HW * 0.42; T.grid.push({ i, d }); }
  buildTrackMeshes(T);
  return T;
}

// ---------- mallas ----------
function buildTrackMeshes(T) {
  const { N, X, Y, Z, TX, TZ, BK, HW, SHL, SHR, WL, WR, th, def } = T;
  const rng = RNG(def.id.length * 977 + 13);
  const chunks = new Map(); const CH = 90;
  const chunk = (x, z) => { const k = Math.floor(x / CH) + ',' + Math.floor(z / CH); let c = chunks.get(k); if (!c) { c = new MB(); chunks.set(k, c); } return c; };
  const P = (i, d, dy) => { i = (i + N) % N; return [X[i] + TZ[i] * d, T.surfY(i, 0, d) + (dy || 0), Z[i] - TX[i] * d]; };
  const isVoid = th.ground === 'vacio';
  // --- carretera ---
  const roadC = th.road; const lineC = th.wall === 'neon' ? 0x2af0ff : 0xf4f4f4;
  for (let i = 0; i < N; i++) {
    const i2 = (i + 1) % N; const mb = chunk(X[i], Z[i]);
    const br = T.SURF[i] === 2, ice = T.SURF[i] === 1;
    const sl = SHL[i], sr = SHR[i];
    const curvy = Math.abs(T.K[i]) > 0.012;
    const cA = curvy ? th.curb[(Math.floor(i / 2)) % 2] : 0xe8e8ee, cB = curvy ? th.curb[(Math.floor(i / 2)) % 2] : 0xe8e8ee;
    const nz = 1 + (hash2(i, 3) - 0.5) * 0.08;
    const rc = br ? ((i % 2) ? 0xa87a4a : 0x946a3e) : ice ? mixHex(0xcfe8ff, 0xa8d4f8, hash2(i, 5)) : shadeHex(roadC, nz);
    const offC = shadeHex(th.off, 1 + (hash2(i, 9) - 0.5) * 0.1);
    // franjas: [d0, d1, color, alto]
    const bands = [];
    if (!br) { bands.push([HW + sl, HW + 1.1, offC, -0.02]); bands.push([HW + 1.1, HW, cA, 0.05]); }
    else bands.push([HW + sl, HW, 0x7a5432, 0]);
    bands.push([HW, HW - 0.45, br ? 0x7a5432 : lineC, 0.01]);
    bands.push([HW - 0.45, -HW + 0.45, rc, 0]);
    bands.push([-HW + 0.45, -HW, br ? 0x7a5432 : lineC, 0.01]);
    if (!br) { bands.push([-HW, -HW - 1.1, cB, 0.05]); bands.push([-HW - 1.1, -HW - sr, offC, -0.02]); }
    else bands.push([-HW, -HW - sr, 0x7a5432, 0]);
    for (const b of bands) {
      if (th.wall === 'neon' && (b[2] === lineC)) mb.lit = 0;
      const a0 = P(i, b[0], b[3]), a1 = P(i, b[1], b[3]), b1 = P(i2, b[1], b[3]), b0 = P(i2, b[0], b[3]);
      mb.quadW(a0, a1, b1, b0, b[2]); mb.lit = 255;
    }
    // linea central discontinua
    if (!br && !isVoid && (i % 8) < 4) { const a0 = P(i, 0.18, 0.02), a1 = P(i, -0.18, 0.02), b1 = P(i2, -0.18, 0.02), b0 = P(i2, 0.18, 0.02); mb.quadW(a0, a1, b1, b0, 0xf0f0f0); }
    // espesor de la calzada en puentes/vacio
    if (T.CARVE[i] || isVoid) {
      const dl = HW + sl, dr = -HW - sr; const depth = isVoid ? 2.2 : 1.2;
      const uc = isVoid ? 0x2a2050 : (br ? 0x6a4a2a : 0x3a2a28);
      const a = P(i, dl), b = P(i2, dl), c = P(i, dr), d = P(i2, dr);
      const ad = [a[0], a[1] - depth, a[2]], bd = [b[0], b[1] - depth, b[2]], cd = [c[0], c[1] - depth, c[2]], dd = [d[0], d[1] - depth, d[2]];
      mb.quadW(a, b, bd, ad, uc); mb.quadW(c, cd, dd, d, uc); mb.quadW(ad, bd, dd, cd, shadeHex(uc, 0.6));
      if (isVoid) { mb.lit = 0; mb.quadW([a[0], a[1] - 0.3, a[2]], [b[0], b[1] - 0.3, b[2]], [b[0], b[1] - 0.6, b[2]], [a[0], a[1] - 0.6, a[2]], th.curb[0]); mb.quadW([c[0], c[1] - 0.3, c[2]], [c[0], c[1] - 0.6, c[2]], [d[0], d[1] - 0.6, d[2]], [d[0], d[1] - 0.3, d[2]], th.curb[1]); mb.lit = 255; }
      // pilares cada 40 m
      if (i % 40 === 0 && !isVoid) { const m = P(i, 0); mb.cyl(TR(m[0], m[1] - 14, m[2]), 2.2, 3.5, 26, 8, br ? 0x6a4a2a : 0x3a2a28, false); }
    }
  }
  // --- muros / barreras ---
  const wallH = { valla: 0.95, seto: 1.3, roca: 1.7, casas: 0.9, nieve: 1.1, troncos: 1.0, neon: 0.7 }[th.wall] || 1;
  for (const side of [1, -1]) {
    for (let i = 0; i < N; i += 2) {
      const i2 = (i + 2) % N; const on = side > 0 ? WL[i] && WL[i2] : WR[i] && WR[i2]; if (!on) continue;
      const sh = side > 0 ? SHL[i] : SHR[i], sh2 = side > 0 ? SHL[i2] : SHR[i2];
      const d1 = side * (HW + sh), d2 = side * (HW + sh2), t = 0.5 * side;
      const mb = chunk(X[i], Z[i]);
      let h1 = wallH, h2 = wallH;
      if (th.wall === 'roca') { h1 = wallH * (0.8 + hash2(i, 1) * 0.6); h2 = wallH * (0.8 + hash2(i2, 1) * 0.6); }
      const col = th.wall === 'valla' ? th.wallC[Math.floor(i / 4) % 2] : shadeHex(th.wallC[0], 1 + (hash2(i, 7) - 0.5) * 0.15);
      const a0 = P(i, d1, -0.2), b0 = P(i2, d2, -0.2), a1 = P(i, d1, h1), b1 = P(i2, d2, h2);
      const a2 = P(i, d1 + t, h1), b2 = P(i2, d2 + t, h2), a3 = P(i, d1 + t, -0.2), b3 = P(i2, d2 + t, -0.2);
      if (th.wall === 'neon') mb.lit = 0;
      if (side < 0) { mb.quadW(a0, a1, b1, b0, col); mb.quadW(a1, a2, b2, b1, shadeHex(col, 1.1)); mb.quadW(a2, a3, b3, b2, shadeHex(col, 0.8)); }
      else { mb.quadW(a0, b0, b1, a1, col); mb.quadW(a1, b1, b2, a2, shadeHex(col, 1.1)); mb.quadW(a2, b2, b3, a3, shadeHex(col, 0.8)); }
      mb.lit = 255;
      if (th.wall === 'troncos' && i % 6 === 0) { const p = P(i, d1 + t * 0.5, 0); mb.cyl(TR(p[0], p[1] + 0.6, p[2]), 0.22, 0.22, 1.4, 6, th.wallC[1]); }
      if (th.wall === 'valla' && i % 12 === 0) { const p = P(i, d1 + t * 0.5, 0); mb.box(TR(p[0], p[1] + 0.55, p[2]), 0.3, 1.3, 0.3, 0xdcdcdc); }
      if (th.wall === 'seto' && i % 4 === 0) { const p = P(i, d1 + t * 0.5, wallH); mb.sph(TR(p[0], p[1], p[2]), 0.65, 6, 4, shadeHex(th.wallC[0], 0.9 + hash2(i, 2) * 0.3), true); }
    }
  }
  // --- rampas ---
  for (const r of T.ramps) {
    for (let k = 0; k < 9; k++) {
      const i = (r.i0 + k) % N, i2 = (i + 1) % N; const mb = chunk(X[i], Z[i]);
      const h0 = r.h * k / 9, h1 = r.h * (k + 1) / 9;
      const stripe = (k % 2) ? 0xffd23a : 0x2a2a34;
      const yy = (ii, d, h) => { const p = P(ii, d); p[1] += h; return p; };
      mb.quadW(yy(i, r.d1, h0 + 0.02), yy(i, r.d0, h0 + 0.02), yy(i2, r.d0, h1 + 0.02), yy(i2, r.d1, h1 + 0.02), stripe);
      mb.quadW(yy(i, r.d1, 0), yy(i, r.d1, h0), yy(i2, r.d1, h1), yy(i2, r.d1, 0), 0x8a8a94);
      mb.quadW(yy(i, r.d0, 0), yy(i2, r.d0, 0), yy(i2, r.d0, h1), yy(i, r.d0, h0), 0x8a8a94);
      if (k === 8) mb.quadW(yy(i2, r.d1, 0), yy(i2, r.d1, h1), yy(i2, r.d0, h1), yy(i2, r.d0, 0), 0x6a6a74);
    }
    // flechas en la rampa
    const mid = (r.i0 + 3) % N; const mb = chunk(X[mid], Z[mid]); mb.lit = 0;
    for (let a = 0; a < 2; a++) { const ii = (r.i0 + 2 + a * 4) % N, h = r.h * (2 + a * 4) / 9 + 0.05; const c = P(ii + 2, 0, h + 0.2), l = P(ii, 1.6, h), rr = P(ii, -1.6, h); mb.triW(c, l, rr, 0xff7a1a); }
    mb.lit = 255;
  }
  // --- turbos en el suelo ---
  for (const b of T.boosts) {
    const mb = chunk(X[b.i], Z[b.i]); mb.lit = 0;
    for (let k = 0; k < 6; k++) { const i = (b.i + k) % N, i2 = (i + 1) % N; mb.quadW(P(i, b.d + 1.8, 0.03), P(i, b.d - 1.8, 0.03), P(i2, b.d - 1.8, 0.03), P(i2, b.d + 1.8, 0.03), 0x1a1a2a); }
    for (let a = 0; a < 3; a++) { const i = (b.i + a * 2) % N; const tip = P(i + 2, b.d, 0.05), l = P(i, b.d + 1.6, 0.05), r = P(i, b.d - 1.6, 0.05), l2 = P(i + 1, b.d + 1.6, 0.05), r2 = P(i + 1, b.d - 1.6, 0.05), tip2 = P(i + 3, b.d, 0.05);
      mb.quadW(l, tip, tip2, l2, 0xffb01a); mb.quadW(tip, r, r2, tip2, 0xff7a1a); }
    mb.lit = 255;
  }
  // --- linea de meta y arco ---
  {
    const mb = chunk(X[0], Z[0]);
    for (let k = 0; k < 2; k++) for (let c = 0; c < 16; c++) { const d0 = lerp(HW, -HW, c / 16), d1 = lerp(HW, -HW, (c + 1) / 16); const i = k, i2 = k + 1; mb.quadW(P(i, d0, 0.03), P(i, d1, 0.03), P(i2, d1, 0.03), P(i2, d0, 0.03), (c + k) % 2 ? 0x1a1a1a : 0xffffff); }
    const pl = P(0, HW + 2.2), pr = P(0, -HW - 2.2); const top = Math.max(pl[1], pr[1]) + 7.5;
    const pc = th.wall === 'neon' ? 0x2a2a4a : 0xe8e8ee;
    mb.box(TR(pl[0], (pl[1] + top) / 2, pl[2]), 1.1, top - pl[1], 1.1, [pc, pc, pc]); mb.box(TR(pr[0], (pr[1] + top) / 2, pr[2]), 1.1, top - pr[1], 1.1, [pc, pc, pc]);
    const a = Math.atan2(TX[0], TZ[0]);
    const cx = (pl[0] + pr[0]) / 2, cz = (pl[2] + pr[2]) / 2, span = Math.hypot(pl[0] - pr[0], pl[2] - pr[2]);
    mb.box(TR(cx, top, cz, 0, a, 0), span + 1.2, 2.2, 0.8, [0x2a2a34, 0x2a2a34, 0x2a2a34]);
    for (let c = 0; c < 20; c++) for (let rr = 0; rr < 3; rr++) { const m = M4.C(M4.T(cx, top, cz), M4.RY(a), M4.T(lerp(-span / 2, span / 2, (c + 0.5) / 20), (rr - 1) * 0.6, 0.42)); mb.box(m, span / 20, 0.6, 0.04, (c + rr) % 2 ? 0x1a1a1a : 0xffffff); }
    T.lightPos = []; for (let k = 0; k < 3; k++) { const m = M4.C(M4.T(cx, top + 2.0, cz), M4.RY(a)); const p = MB.tp(m, (k - 1) * 1.6, 0, 0.3); T.lightPos.push(p); }
    mb.box(TR(cx, top + 2.0, cz, 0, a, 0), 5.4, 1.6, 0.5, [0x1a1a22, 0x1a1a22, 0x1a1a22]);
    // gradas junto a la recta
    if (!isVoid) { const gi = 20; const g = P(gi, -HW - SHR[gi] - 8); PROPS.gradas(chunk(g[0], g[2]), g[0], g[1] - 0.2, g[2], rng, 1, Math.atan2(TX[gi], TZ[gi]) - PI / 2); }
  }
  // --- terreno ---
  T.hf = null;
  if (!isVoid) buildTerrain(T, chunk, rng);
  // --- decorado ---
  placeProps(T, chunk, rng);
  // --- agua / lava ---
  T.meshes = [];
  for (const [k, mb] of chunks) { const m = R.mesh(mb); if (m) T.meshes.push(m); }
  if (th.water) {
    const mb = new MB(); mb.lit = th.water.lava ? 0 : 190; const w = th.water; const S = 60, E = 1400;
    for (let gx = -E; gx < E; gx += S) for (let gz = -E; gz < E; gz += S) { const c = mixHex(w.c, shadeHex(w.c, w.lava ? 1.3 : 1.12), hash2(gx, gz)); mb.quadW([gx, w.y, gz], [gx, w.y, gz + S], [gx + S, w.y, gz + S], [gx + S, w.y, gz], c); }
    T.water = R.mesh(mb); T.waterY = th.water.y; T.lava = !!th.water.lava;
  }
  buildSky(T);
}

function buildTerrain(T, chunk, rng) {
  const { N, X, Y, Z, HW, SHL, SHR, th } = T;
  let minx = 1e9, maxx = -1e9, minz = 1e9, maxz = -1e9;
  for (let i = 0; i < N; i++) { minx = Math.min(minx, X[i]); maxx = Math.max(maxx, X[i]); minz = Math.min(minz, Z[i]); maxz = Math.max(maxz, Z[i]); }
  const M = 170, C = 5; minx -= M; minz -= M; maxx += M; maxz += M;
  const nx = Math.ceil((maxx - minx) / C) + 1, nz = Math.ceil((maxz - minz) / C) + 1;
  const H = new Float32Array(nx * nz), D = new Float32Array(nx * nz), NI = new Int32Array(nx * nz);
  const wy = th.water ? th.water.y : -99;
  const natural = (x, z) => {
    const g = th.ground; const n1 = fbm(x / 160 + 11, z / 160 - 7, 4), n2 = fbm(x / 60, z / 60, 3);
    switch (g) {
      case 'playa': return -4.5 + n1 * 5 + n2 * 1.2;
      case 'colinas': return th.water ? -3 + n1 * 16 + n2 * 2 : 2 + n1 * 18 + n2 * 2;
      case 'meseta': return 1 + n1 * 8 + n2 * 1.5;
      case 'plano': return -3.2 + n1 * 5.5;
      case 'montes': return 4 + n1 * 34 + n2 * 3;
      case 'volcan': return 2 + n1 * 14 + n2 * 2;
    }
    return 0;
  };
  for (let gz = 0; gz < nz; gz++) for (let gx = 0; gx < nx; gx++) {
    const x = minx + gx * C, z = minz + gz * C;
    let best = 0, bd = 1e18; for (let i = 0; i < N; i += 6) { const dx = x - X[i], dz = z - Z[i], d2 = dx * dx + dz * dz; if (d2 < bd) { bd = d2; best = i; } }
    for (let k = -6; k <= 6; k++) { const i = (best + k + N) % N; const dx = x - X[i], dz = z - Z[i], d2 = dx * dx + dz * dz; if (d2 < bd) { bd = d2; best = (i + N) % N; } }
    const i = best; const d = (x - X[i]) * T.TZ[i] - (z - Z[i]) * T.TX[i]; const ad = Math.abs(d);
    const sh = d > 0 ? SHL[i] : SHR[i]; const e = ad - (HW + sh);
    let h; const nat = natural(x, z);
    const edge = T.surfY(i, 0, clamp(d, -HW - sh, HW + sh)) - 0.3;
    if (T.CARVE[i]) { const low = th.water ? wy - 3 : edge - 14; h = e < 0 ? low : lerp(low, nat, smooth((e - 8) / 50)); if (T.th.ground === 'volcan') h = Math.min(h, lerp(low, nat, smooth((e - 20) / 60))); }
    else if (e < 0) h = edge - 0.02;
    else { const t = smooth(e / 45); h = lerp(edge, nat, t); if (th.ground === 'playa' || th.ground === 'plano') h = lerp(edge, Math.min(nat, edge), smooth(e / 22)) * (1 - t) + nat * t; }
    // bordes del mundo: montañas
    const bx = Math.min(gx, nx - 1 - gx) * C, bz = Math.min(gz, nz - 1 - gz) * C; const be = Math.min(bx, bz);
    if (be < 70 && th.ground !== 'playa' && th.ground !== 'plano') h += (1 - be / 70) * (1 - be / 70) * 45 * (0.6 + vnoise(x / 40, z / 40));
    H[gz * nx + gx] = h; D[gz * nx + gx] = e; NI[gz * nx + gx] = i;
  }
  T.hf = { minx, minz, nx, nz, C, H, D };
  T.hT = (x, z) => { const fx = clamp((x - minx) / C, 0, nx - 1.001), fz = clamp((z - minz) / C, 0, nz - 1.001); const ix = Math.floor(fx), iz = Math.floor(fz), u = fx - ix, v = fz - iz; const a = H[iz * nx + ix], b = H[iz * nx + ix + 1], c = H[(iz + 1) * nx + ix], d = H[(iz + 1) * nx + ix + 1]; return lerp(lerp(a, b, u), lerp(c, d, u), v); };
  T.dT = (x, z) => { const fx = clamp((x - minx) / C, 0, nx - 1.001), fz = clamp((z - minz) / C, 0, nz - 1.001); return D[Math.round(fz) * nx + Math.round(fx)]; };
  // malla por teselas
  const col = (x, z, h, e) => {
    const n = fbm(x / 25, z / 25, 2);
    let c = mixHex(th.grass[0], th.grass[1], n);
    if (th.sand && h < wy + 1.3) c = mixHex(th.sand, c, smooth((h - wy - 0.4) / 0.9));
    if (th.ground === 'playa' && e < 22 && e > -1) c = mixHex(th.off, c, smooth(e / 22));
    if (th.ground === 'montes' && h > 20) c = mixHex(c, 0xffffff, 0.5);
    if ((th.ground === 'colinas' || th.ground === 'meseta') && h > 22) c = mixHex(c, th.ground === 'meseta' ? 0xb8683a : 0x8a9aa0, smooth((h - 22) / 12));
    if (th.ground === 'volcan') c = mixHex(c, 0x1a1214, smooth((h - 8) / 10));
    return shadeHex(c, 0.94 + hash2(Math.round(x), Math.round(z)) * 0.12);
  };
  const TS = 16;
  for (let tz = 0; tz < nz - 1; tz += TS) for (let tx = 0; tx < nx - 1; tx += TS) {
    const mb = new MB(); const x1 = Math.min(tx + TS, nx - 1), z1 = Math.min(tz + TS, nz - 1);
    const base = mb.vc; const w = x1 - tx + 1;
    for (let gz = tz; gz <= z1; gz++) for (let gx = tx; gx <= x1; gx++) {
      const k = gz * nx + gx; const x = minx + gx * C, z = minz + gz * C, h = H[k];
      const hl = H[gz * nx + Math.max(gx - 1, 0)], hr = H[gz * nx + Math.min(gx + 1, nx - 1)], hd = H[Math.max(gz - 1, 0) * nx + gx], hu = H[Math.min(gz + 1, nz - 1) * nx + gx];
      let nxv = hl - hr, nyv = 2 * C, nzv = hd - hu; const l = Math.hypot(nxv, nyv, nzv); nxv /= l; nyv /= l; nzv /= l;
      mb.v(x, h, z, nxv, nyv, nzv, mb.col(col(x, z, h, D[k])));
    }
    for (let gz = 0; gz < z1 - tz; gz++) for (let gx = 0; gx < x1 - tx; gx++) { const a = base + gz * w + gx, b = a + 1, c = a + w + 1, d = a + w; mb.i.push(a, d, c, a, c, b); }
    const cm = chunk(minx + (tx + TS / 2) * C, minz + (tz + TS / 2) * C); cm.add(mb);
  }
}

function placeProps(T, chunk, rng) {
  const { N, X, Z, HW, SHL, SHR, th } = T;
  const list = th.props; const tot = list.reduce((a, b) => a + b[1], 0);
  const choose = () => { let r = rng() * tot; for (const p of list) { r -= p[1]; if (r <= 0) return p[0]; } return list[0][0]; };
  const wy = th.water ? th.water.y : -99;
  const ok = (x, z, margin) => { if (!T.hf) return true; const e = T.dT(x, z); return e > margin; };
  const gy = (x, z) => T.hf ? T.hT(x, z) : 0;
  if (th.ground !== 'vacio') {
    for (let i = 0; i < N; i += 4) for (const side of [1, -1]) {
      if (rng() < 0.35) continue;
      const sh = side > 0 ? SHL[i] : SHR[i]; if (T.CARVE[i] && th.ground === 'volcan') continue;
      const dist = HW + sh + 2.5 + Math.pow(rng(), 1.6) * 60; const d = side * dist;
      const x = T.X[i] + T.TZ[i] * d + (rng() - 0.5) * 4, z = T.Z[i] - T.TX[i] * d + (rng() - 0.5) * 4;
      if (!ok(x, z, 2)) continue;
      const y = gy(x, z); let p = choose();
      if (th.water && y < wy + 0.3) { if (th.def === 'puerto' || th.ground === 'plano' || th.ground === 'playa') { if (rng() < 0.08) PROPS.barca(chunk(x, z), x, wy - 0.3, z, rng, 1); } continue; }
      if (th.wall === 'casas' && dist < HW + sh + 14 && rng() < 0.85) { const ang = Math.atan2(T.TX[i], T.TZ[i]) + (side > 0 ? -PI / 2 : PI / 2); const off = 5; PROPS.casa(chunk(x, z), x + T.TZ[i] * side * off, y, z - T.TX[i] * side * off, rng, 1, ang); continue; }
      const s = 0.8 + rng() * 0.6;
      if (p === 'molino' || p === 'mesa' || p === 'cabaña') { if (dist < HW + sh + 25) p = list[0][0]; }
      if (PROPS[p]) PROPS[p](chunk(x, z), x, y, z, rng, s);
    }
    // farolas junto a la pista
    if (th.lamps) for (let i = 0; i < N; i += 22) for (const side of [1, -1]) { const sh = side > 0 ? SHL[i] : SHR[i]; const d = side * (HW + sh + 1.2); const x = T.X[i] + T.TZ[i] * d, z = T.Z[i] - T.TX[i] * d; PROPS.farola(chunk(x, z), x, T.surfY(i, 0, d), z, rng, 1); }
  } else {
    for (let k = 0; k < 160; k++) { const i = Math.floor(rng() * N); const side = rng() < 0.5 ? 1 : -1; const d = side * (HW + 15 + rng() * 140); const x = T.X[i] + T.TZ[i] * d, z = T.Z[i] - T.TX[i] * d; const p = rng() < 0.85 ? 'asteroide' : 'anillo'; PROPS[p](chunk(x, z), x, T.Y[i] - 30 + rng() * 40, z, rng, 1); }
  }
  // monumentos
  let cx = 0, cz = 0; for (let i = 0; i < N; i++) { cx += T.X[i]; cz += T.Z[i]; } cx /= N; cz /= N;
  const far = (ang, r) => [cx + Math.cos(ang) * r, cz + Math.sin(ang) * r];
  if (th.ground === 'playa') { for (let a = 0; a < 3; a++) { let best = null; for (let k = 0; k < 40; k++) { const p = far(rng() * TAU, 120 + rng() * 120); const y = gy(p[0], p[1]); if (y > wy + 0.5 && ok(p[0], p[1], 14)) { best = [p[0], y, p[1]]; break; } } if (best) { PROPS.faro(chunk(best[0], best[2]), best[0], best[1], best[2], rng, 1); break; } } }
  if (th.ground === 'meseta') for (let k = 0; k < 14; k++) { const p = far(rng() * TAU, 200 + rng() * 160); if (ok(p[0], p[1], 40)) PROPS.mesa(chunk(p[0], p[1]), p[0], gy(p[0], p[1]) - 2, p[1], rng, 1); }
  if (th.ground === 'colinas' && !th.water) for (let k = 0; k < 6; k++) { const p = far(rng() * TAU, 100 + rng() * 150); if (ok(p[0], p[1], 20)) PROPS.molino(chunk(p[0], p[1]), p[0], gy(p[0], p[1]), p[1], rng, 1); }
  if (th.ground === 'colinas' && th.water) { const p = far(rng() * TAU, 190); PROPS.piramide(chunk(p[0], p[1]), p[0], gy(p[0], p[1]) - 1, p[1], rng, 1); }
  if (th.ground === 'montes') for (let k = 0; k < 8; k++) { const p = far(rng() * TAU, 80 + rng() * 120); if (ok(p[0], p[1], 14)) PROPS.cabaña(chunk(p[0], p[1]), p[0], gy(p[0], p[1]), p[1], rng, 1); }
  if (th.ground === 'plano') for (let k = 0; k < 2; k++) { const p = far(rng() * TAU, 150 + rng() * 60); if (ok(p[0], p[1], 14)) { PROPS.faro(chunk(p[0], p[1]), p[0], Math.max(gy(p[0], p[1]), wy), p[1], rng, 1); break; } }
  if (th.ground === 'volcan') { const p = far(0.8, 420); T.volcanoTop = [p[0], 90 + gy(p[0], p[1]), p[1]]; PROPS.volcano(chunk(p[0], p[1]), p[0], gy(p[0], p[1]) - 5, p[1], rng, 1); }
  if (th.ground === 'vacio') { const a = new MB(); PROPS.planeta(a, cx + 600, 180, cz - 300, rng, 140, 0xb86aff); PROPS.planeta(a, cx - 700, 90, cz + 500, rng, 70, 0x3ad8c8); T.planets = R.mesh(a); }
  T.center = [cx, cz];
}

function buildSky(T) {
  const th = T.th; const mb = new MB(); mb.lit = 0;
  const su = 24, sv = 12, R0 = 900;
  const base = mb.vc;
  for (let j = 0; j <= sv; j++) { const ph = j / sv * PI; const y = Math.cos(ph);
    const c = y > 0 ? mixHex(th.skyHor, th.skyTop, Math.pow(y, 0.6)) : mixHex(th.skyHor, th.fog, Math.min(1, -y * 4));
    const cc = mb.col(c);
    for (let i = 0; i <= su; i++) { const a = i / su * TAU; mb.v(Math.sin(ph) * Math.cos(a) * R0, y * R0 * 0.6, Math.sin(ph) * Math.sin(a) * R0, 0, -1, 0, cc); } }
  for (let j = 0; j < sv; j++) for (let i = 0; i < su; i++) { const a = base + j * (su + 1) + i, b = a + 1, c = a + su + 2, d = a + su + 1; mb.i.push(a, c, b, a, d, c); }
  // sol
  const s = th.sun; const l = Math.hypot(s[0], s[1], s[2]); const sd = [s[0] / l, s[1] / l, s[2] / l];
  if (!th.stars) { mb.sph(TR(sd[0] * 700, sd[1] * 420, sd[2] * 700), 38, 14, 10, mixHex(th.sunC, 0xffffff, 0.6)); }
  // nubes
  const rng = RNG(5);
  if (!th.stars && th.ground !== 'volcan') for (let k = 0; k < 16; k++) { const a = rng() * TAU, r = 500 + rng() * 250, y = 120 + rng() * 160; const x = Math.cos(a) * r, z = Math.sin(a) * r; for (let q = 0; q < 5; q++) mb.sph(TR(x + (rng() - 0.5) * 60, y + (rng() - 0.5) * 12, z + (rng() - 0.5) * 60, 0, 0, 0, 30 + rng() * 25, 10 + rng() * 8, 30 + rng() * 25), 1, 8, 5, mixHex(0xffffff, th.skyHor, 0.15 + rng() * 0.2)); }
  // montañas lejanas
  if (th.ground !== 'vacio') { const mc = mixHex(th.grass[1], th.fog, 0.55); for (let k = 0; k < 36; k++) { const a = k / 36 * TAU + rng() * 0.1, r = 760; const h = 80 + rng() * 140; mb.cyl(TR(Math.cos(a) * r, h / 2 - 30, Math.sin(a) * r), 90 + rng() * 60, 0, h, 6, mixHex(mc, th.fog, rng() * 0.3), false); } }
  T.sky = R.mesh(mb);
  if (th.stars || th.ground === 'volcan') { T.stars = []; const n = th.stars ? 700 : 120; for (let k = 0; k < n; k++) { const a = rng() * TAU, y = th.stars ? rng() * 2 - 1 : 0.2 + rng() * 0.8; const r = Math.sqrt(1 - y * y); const c = th.stars ? pick2([[1, 1, 1], [0.7, 0.85, 1], [1, 0.8, 0.9], [1, 0.95, 0.7]], rng) : [1, 0.5, 0.3]; T.stars.push({ x: Math.cos(a) * r * 850, y: y * 500, z: Math.sin(a) * r * 850, cs: th.stars ? 2 + rng() * 5 : 3 + rng() * 4, cr: c[0], cg: c[1], cb: c[2], ca: 0.6 + rng() * 0.4 }); } }
}
