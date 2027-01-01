// ===== decorado: cada funcion añade un objeto al MB en (x,y,z) =====
const PROPS = {
  palmera(mb, x, y, z, r, s) {
    const h = (6 + r() * 4) * s, lean = (r() - 0.5) * 0.5, dir = r() * TAU; let px = x, py = y, pz = z;
    const segs = 6; let prev = [px, py, pz];
    for (let i = 1; i <= segs; i++) { const t = i / segs; const off = Math.sin(t * 1.4) * lean * h; const p = [x + Math.cos(dir) * off, y + t * h, z + Math.sin(dir) * off]; limb(mb, prev, p, 0.28 * s * (1 - t * 0.4), i % 2 ? 0xa07a4a : 0x8a643a, 0.24 * s * (1 - t * 0.4), 6); prev = p; }
    const top = prev;
    for (let i = 0; i < 7; i++) { const a = i / 7 * TAU + r(); const L = 2.8 * s;
      mb.sph(M4.C(M4.T(top[0] + Math.cos(a) * L * 0.5, top[1] - 0.35 * s, top[2] + Math.sin(a) * L * 0.5), M4.RY(-a), M4.RZ(-0.35), M4.S(L * 0.5, 0.1 * s, 0.55 * s)), 1, 7, 4, i % 2 ? 0x3aa83a : 0x2e9434, true); }
    for (let i = 0; i < 3; i++) mb.sph(TR(top[0] + Math.cos(i * 2.1) * 0.3 * s, top[1] - 0.45 * s, top[2] + Math.sin(i * 2.1) * 0.3 * s), 0.22 * s, 6, 4, 0x6a4a2a);
  },
  arbusto(mb, x, y, z, r, s, c) {
    const cc = c || [0x4aa83a, 0x3a9432, 0x5ab84a];
    for (let i = 0; i < 3; i++) mb.sph(TR(x + (r() - 0.5) * 1.6 * s, y + 0.5 * s, z + (r() - 0.5) * 1.6 * s, 0, r() * 3, 0, (0.9 + r() * 0.6) * s, (0.7 + r() * 0.3) * s, (0.9 + r() * 0.6) * s), 1, 8, 6, cc[i % cc.length], true);
  },
  arbusto_seco(mb, x, y, z, r, s) { PROPS.arbusto(mb, x, y, z, r, s * 0.7, [0xa88a4a, 0x8a6a3a, 0xb89a5a]); },
  roca(mb, x, y, z, r, s, c) { const k = (1 + r() * 2) * s; mb.sph(TR(x, y + 0.3 * k, z, r() * 0.5, r() * 3, r() * 0.5, k * (1 + r() * 0.5), k * (0.6 + r() * 0.4), k), 1, 7, 5, c || 0x9a9aa4, true); },
  roca_nieve(mb, x, y, z, r, s) { const k = (1.5 + r() * 2) * s; mb.sph(TR(x, y + 0.3 * k, z, 0, r() * 3, 0, k * 1.2, k * 0.8, k), 1, 7, 5, 0x7a808e, true); mb.sph(TR(x, y + 0.75 * k, z, 0, 0, 0, k * 1.0, k * 0.35, k * 0.85), 1, 7, 4, 0xffffff, true); },
  roca_volc(mb, x, y, z, r, s) { const k = (1.5 + r() * 2.5) * s; mb.sph(TR(x, y + 0.2 * k, z, r() * 0.5, r() * 3, r() * 0.5, k, k * (0.7 + r() * 0.6), k * 1.1), 1, 6, 5, 0x2a2024, true); if (r() < 0.6) { mb.lit = 0; mb.box(TR(x, y + 0.3 * k, z, 0, r() * 3, 0), k * 1.7, 0.08, 0.15, 0xff6a1a); mb.lit = 255; } },
  pincho(mb, x, y, z, r, s) { for (let i = 0; i < 3; i++) { const h = (3 + r() * 6) * s; mb.cyl(TR(x + (r() - 0.5) * 2 * s, y + h / 2, z + (r() - 0.5) * 2 * s, (r() - 0.5) * 0.3, 0, (r() - 0.5) * 0.3), 0.8 * s, 0, h, 5, 0x3a2a2a); } },
  sombrilla(mb, x, y, z, r, s) {
    limb(mb, [x, y, z], [x, y + 2.6 * s, z], 0.05 * s, 0xeeeeee);
    const cs = [[0xff4a4a, 0xffffff], [0x2a8cff, 0xffffff], [0xffc21a, 0xff5a8a]][Math.floor(r() * 3)];
    const n = 10, R0 = 1.6 * s, top = [x, y + 3.0 * s, z];
    for (let i = 0; i < n; i++) { const a = i / n * TAU, b = (i + 1) / n * TAU; mb.triW(top, [x + Math.cos(b) * R0, y + 2.4 * s, z + Math.sin(b) * R0], [x + Math.cos(a) * R0, y + 2.4 * s, z + Math.sin(a) * R0], cs[i % 2]); }
    mb.box(TR(x + 1.2 * s, y + 0.15 * s, z, 0, r() * 3, 0), 0.8 * s, 0.1 * s, 1.8 * s, [0xffffff, 0x2a8cff, 0x2a8cff]);
  },
  flores(mb, x, y, z, r, s) { const cs = [0xff5a8a, 0xffd23a, 0xffffff, 0xb85aff, 0xff7a2a]; for (let i = 0; i < 7; i++) mb.sph(TR(x + (r() - 0.5) * 3 * s, y + 0.15 * s, z + (r() - 0.5) * 3 * s), 0.14 * s, 5, 4, pick2(cs, r)); },
  arbol(mb, x, y, z, r, s) {
    const h = (2.2 + r() * 1.5) * s; mb.cyl(TR(x, y + h / 2, z), 0.32 * s, 0.24 * s, h, 7, 0x8a5a34);
    const g = [0x4ab83a, 0x3aa83a, 0x5ac84a, 0x2f9a36];
    for (let i = 0; i < 4; i++) { const k = (1.4 + r() * 0.9) * s; mb.sph(TR(x + (r() - 0.5) * 1.8 * s, y + h + (0.6 + r() * 1.4) * s, z + (r() - 0.5) * 1.8 * s), k, 9, 7, g[i % 4]); }
  },
  arbol_selva(mb, x, y, z, r, s) {
    const h = (7 + r() * 5) * s; mb.cyl(TR(x, y + h / 2, z), 0.5 * s, 0.35 * s, h, 7, 0x6a4a2a);
    for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + r(); mb.sph(TR(x + Math.cos(a) * 1.8 * s, y + h + (r() * 0.8) * s, z + Math.sin(a) * 1.8 * s, 0, 0, 0, 2.6 * s, 0.9 * s, 2.6 * s), 1, 8, 5, i % 2 ? 0x2a8a34 : 0x1f7a2c, true); }
    for (let i = 0; i < 3; i++) limb(mb, [x + (r() - 0.5) * 3 * s, y + h, z + (r() - 0.5) * 3 * s], [x + (r() - 0.5) * 3 * s, y + h * 0.4, z + (r() - 0.5) * 3 * s], 0.05 * s, 0x3a7a2a);
  },
  helecho(mb, x, y, z, r, s) { for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + r(); mb.sph(M4.C(M4.T(x + Math.cos(a) * 0.9 * s, y + 0.5 * s, z + Math.sin(a) * 0.9 * s), M4.RY(-a), M4.RZ(0.6), M4.S(1.2 * s, 0.12 * s, 0.35 * s)), 1, 6, 4, i % 2 ? 0x3ab84a : 0x2a9a3a, true); } },
  girasol(mb, x, y, z, r, s) {
    const h = (1.8 + r() * 0.8) * s; limb(mb, [x, y, z], [x, y + h, z], 0.06 * s, 0x4a8a2a);
    mb.cyl(TR(x, y + h, z + 0.1 * s, PI / 2 - 0.3, 0, 0), 0.5 * s, 0.5 * s, 0.08 * s, 10, 0xffd21a); mb.cyl(TR(x, y + h + 0.03 * s, z + 0.15 * s, PI / 2 - 0.3, 0, 0), 0.25 * s, 0.25 * s, 0.1 * s, 8, 0x6a3a1a);
    mb.sph(TR(x + 0.2 * s, y + h * 0.5, z, 0, 0, 0.5, 0.35 * s, 0.08 * s, 0.2 * s), 1, 5, 3, 0x4a9a2a, true);
  },
  molino(mb, x, y, z, r, s) {
    s *= 2.2; mb.cyl(TR(x, y + 4 * s, z), 1.4 * s, 0.9 * s, 8 * s, 10, 0xf6efe4); mb.cyl(TR(x, y + 8.8 * s, z), 1.1 * s, 0, 1.8 * s, 10, 0xc8482a);
    mb.box(TR(x, y + 1 * s, z + 1.25 * s), 0.7 * s, 1.4 * s, 0.1 * s, 0x6a4a2a);
    const bx = x, by = y + 7.2 * s, bz = z + 1.2 * s;
    for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + 0.4; mb.box(M4.C(M4.T(bx, by, bz), M4.RZ(a), M4.T(0, 2.5 * s, 0)), 0.7 * s, 4.6 * s, 0.08 * s, [0xffffff, 0xe8dcc8, 0xe8dcc8]); }
    mb.sph(TR(bx, by, bz + 0.1 * s), 0.35 * s, 6, 4, 0x6a4a2a);
  },
  fardo(mb, x, y, z, r, s) { mb.cyl(TR(x, y + 0.6 * s, z, 0, r() * 3, PI / 2), 0.6 * s, 0.6 * s, 1.2 * s, 10, [0xe8c86a, 0xd8b85a]); },
  valla(mb, x, y, z, r, s) { const a = r() * 3; const c = Math.cos(a), sn = Math.sin(a); for (let i = -1; i <= 1; i++) limb(mb, [x + c * i * 1.2, y, z + sn * i * 1.2], [x + c * i * 1.2, y + 1.0, z + sn * i * 1.2], 0.07, 0xb8885a); limb(mb, [x - c * 1.3, y + 0.75, z - sn * 1.3], [x + c * 1.3, y + 0.75, z + sn * 1.3], 0.05, 0xc8986a); limb(mb, [x - c * 1.3, y + 0.4, z - sn * 1.3], [x + c * 1.3, y + 0.4, z + sn * 1.3], 0.05, 0xc8986a); },
  cactus(mb, x, y, z, r, s) {
    const h = (3 + r() * 3) * s, g = 0x4a9a4a; mb.cyl(TR(x, y + h / 2, z), 0.38 * s, 0.34 * s, h, 8, g, true, true); mb.sph(TR(x, y + h, z), 0.34 * s, 8, 5, g);
    for (const sd of [1, -1]) if (r() < 0.8) { const hy = h * (0.35 + r() * 0.3), ax = x + sd * 0.9 * s; limb(mb, [x, y + hy, z], [ax, y + hy, z], 0.24 * s, g); limb(mb, [ax, y + hy, z], [ax, y + hy + 1.3 * s, z], 0.24 * s, g); mb.sph(TR(ax, y + hy + 1.3 * s, z), 0.24 * s, 6, 4, g); }
  },
  mesa(mb, x, y, z, r, s) { const w = (18 + r() * 20) * s, h = (16 + r() * 22) * s; mb.jit = 0.1; mb.box(TR(x, y + h / 2, z, 0, r() * 3, 0), w, h, w * (0.6 + r() * 0.6), [0xd8884a, 0xc0703a, 0x8a4a2a], 0.18); mb.box(TR(x, y + h * 0.35, z, 0, r() * 3, 0), w * 1.15, h * 0.08, w * 0.9, [0xe8a05a, 0xa85a2a, 0xa85a2a]); mb.jit = 0; },
  farola(mb, x, y, z, r, s) { limb(mb, [x, y, z], [x, y + 4.2, z], 0.09, 0x2a2a36); mb.cyl(TR(x, y + 0.2, z), 0.22, 0.22, 0.4, 8, 0x2a2a36); mb.lit = 0; mb.sph(TR(x, y + 4.35, z), 0.32, 8, 6, 0xffe08a); mb.lit = 255; mb.cyl(TR(x, y + 4.75, z), 0.42, 0.1, 0.3, 8, 0x2a2a36); },
  barril(mb, x, y, z, r, s) { mb.cyl(TR(x, y + 0.55, z), 0.45, 0.45, 1.1, 10, [0x9a5a2a, 0xb87a4a]); mb.cyl(TR(x, y + 0.75, z), 0.47, 0.47, 0.08, 10, 0x3a3a3a); mb.cyl(TR(x, y + 0.3, z), 0.47, 0.47, 0.08, 10, 0x3a3a3a); },
  caja(mb, x, y, z, r, s) { const k = 0.8 + r() * 0.6; mb.box(TR(x, y + k / 2, z, 0, r() * 3, 0), k, k, k, [0xc89a5a, 0xb8884a, 0x8a6a3a]); },
  barca(mb, x, y, z, r, s) { const a = r() * TAU; const m = M4.C(M4.T(x, y, z), M4.RY(a)); const c = pick2([0xff5a4a, 0x2a8cff, 0xffd23a, 0xffffff], r); mb.box(M4.C(m, M4.T(0, 0.3, 0)), 2.0, 0.8, 5, [0x8a5a34, c, c], 0.2); limb(mb, MB.tp(m, 0, 0.6, 0.5), MB.tp(m, 0, 5, 0.5), 0.07, 0x6a4a2a); mb.triW(MB.tp(m, 0, 4.8, 0.55), MB.tp(m, 0, 1.2, 0.55), MB.tp(m, 0, 1.2, 2.6), 0xffffff); mb.triW(MB.tp(m, 0, 4.8, 0.55), MB.tp(m, 0, 1.2, 2.6), MB.tp(m, 0, 1.2, 0.55), 0xffffff); },
  pino(mb, x, y, z, r, s, snow) {
    s *= 1 + r() * 0.6; mb.cyl(TR(x, y + 0.8 * s, z), 0.3 * s, 0.25 * s, 1.6 * s, 6, 0x6a4a2a);
    for (let i = 0; i < 3; i++) { const h = y + (1.4 + i * 1.5) * s, R0 = (2.2 - i * 0.55) * s; mb.cyl(TR(x, h + 1.0 * s, z), R0, 0, 2.2 * s, 8, i % 2 ? 0x2a7a4a : 0x246a40); mb.cyl(TR(x, h + 1.65 * s, z), R0 * 0.42, 0, 0.9 * s, 8, 0xffffff); }
  },
  muñeco(mb, x, y, z, r, s) { mb.sph(TR(x, y + 0.8, z), 0.85, 10, 8, 0xffffff); mb.sph(TR(x, y + 2.0, z), 0.6, 10, 8, 0xffffff); mb.sph(TR(x, y + 2.85, z), 0.42, 10, 8, 0xffffff); mb.cyl(TR(x, y + 2.85, z + 0.5, PI / 2, 0, 0), 0.09, 0, 0.45, 6, 0xff7a1a); mb.cyl(TR(x, y + 3.35, z), 0.34, 0.34, 0.45, 10, 0x1a1a24); mb.cyl(TR(x, y + 3.15, z), 0.55, 0.55, 0.06, 10, 0x1a1a24); mb.sph(TR(x + 0.14, y + 2.98, z + 0.38), 0.06, 6, 4, 0x1a1a1a); mb.sph(TR(x - 0.14, y + 2.98, z + 0.38), 0.06, 6, 4, 0x1a1a1a); mb.torus(TR(x, y + 2.45, z), 0.48, 0.1, 12, 5, 0xe83a3a); },
  cabaña(mb, x, y, z, r, s) { const a = r() * TAU; const m = M4.C(M4.T(x, y, z), M4.RY(a)); mb.box(M4.C(m, M4.T(0, 1.6, 0)), 5, 3.2, 4, [0x8a5a34, 0x9a6a3a, 0x6a4424]); mb.extrude(M4.C(m, M4.T(0, 3.2, 0)), [[-3, 0], [3, 0], [0, 2.4]], 5.2, 0xffffff, 0xeef4ff); mb.lit = 0; mb.box(M4.C(m, M4.T(1.2, 1.7, 2.02)), 0.9, 0.9, 0.05, 0xffd88a); mb.lit = 255; mb.box(M4.C(m, M4.T(1.8, 4.2, -1)), 0.6, 1.6, 0.6, 0x7a4a3a); },
  asteroide(mb, x, y, z, r, s) { const k = (2 + r() * 6) * s; mb.sph(TR(x, y + 6 + r() * 30, z, r() * 3, r() * 3, r() * 3, k, k * 0.8, k * 1.1), 1, 7, 5, pick2([0x5a4a6a, 0x4a4a5a, 0x6a5a7a], r), true); },
  anillo(mb, x, y, z, r, s) { mb.lit = 0; mb.torus(TR(x, y + 10 + r() * 20, z, r() * 3, r() * 3, 0), 6 + r() * 6, 0.25, 30, 4, pick2([0x2af0ff, 0xff3af0, 0xffe05a], r)); mb.lit = 255; },
  casa(mb, x, y, z, r, s, ang) {
    const a = ang === undefined ? r() * TAU : ang; const m = M4.C(M4.T(x, y, z), M4.RY(a));
    const w = 7 + r() * 4, d = 6 + r() * 3, h = 5 + r() * 5;
    const wall = pick2([0xf6e6c6, 0xe8c8e8, 0xffd0b0, 0xd8ecd0, 0xfff0a8, 0xc8dcf0], r), roof = pick2([0xd8582a, 0xc8482a, 0xe87a3a], r), shut = pick2([0x2a7ab8, 0x3a9a5a, 0x8a3a3a], r);
    mb.box(M4.C(m, M4.T(0, h / 2, 0)), w, h, d, [wall, wall, shadeHex(wall, 0.7)]);
    mb.extrude(M4.C(m, M4.T(0, h, 0), M4.RY(PI / 2)), [[-d / 2 - 0.4, 0], [d / 2 + 0.4, 0], [0, 2.6]], w + 0.6, roof, shadeHex(wall, 0.95));
    const floors = Math.floor(h / 2.6);
    for (let f = 0; f < floors; f++) for (const wx of [-w / 4, w / 4]) { const wy = 1.6 + f * 2.5; mb.lit = THEME_LAMP ? 0 : 255; mb.box(M4.C(m, M4.T(wx, wy, d / 2 + 0.03)), 1.0, 1.2, 0.06, THEME_LAMP ? 0xffd27a : 0x5a7a9a); mb.lit = 255; mb.box(M4.C(m, M4.T(wx - 0.75, wy, d / 2 + 0.06)), 0.35, 1.3, 0.06, shut); mb.box(M4.C(m, M4.T(wx + 0.75, wy, d / 2 + 0.06)), 0.35, 1.3, 0.06, shut); }
    mb.box(M4.C(m, M4.T(1.5, h + 1.6, -d / 4)), 0.8, 1.8, 0.8, 0xa85a3a);
  },
  faro(mb, x, y, z, r, s) {
    const H = 22; for (let i = 0; i < 5; i++) mb.cyl(TR(x, y + i * H / 5 + H / 10, z), 3.2 - i * 0.35, 3.2 - (i + 1) * 0.35, H / 5, 14, i % 2 ? 0xe8402a : 0xffffff, false, true);
    mb.cyl(TR(x, y + H + 0.3, z), 2.2, 2.2, 0.6, 14, 0x2a2a36); mb.lit = 0; mb.cyl(TR(x, y + H + 1.6, z), 1.4, 1.4, 2.0, 12, 0xfff0a0); mb.lit = 255;
    mb.cyl(TR(x, y + H + 3.2, z), 1.9, 0.2, 1.4, 12, 0xe8402a); mb.cyl(TR(x, y + 0.8, z), 4.5, 4.5, 1.6, 14, 0x8a8a94);
  },
  gradas(mb, x, y, z, r, s, ang) {
    const m = M4.C(M4.T(x, y, z), M4.RY(ang)); const L = 40;
    for (let k = 0; k < 5; k++) mb.box(M4.C(m, M4.T(0, 0.6 + k * 0.9, -k * 1.2)), L, 1.2, 1.4, [0xd8dce4, 0x9aa0ac, 0x8a909c]);
    mb.box(M4.C(m, M4.T(0, 7.5, -3.5)), L + 1, 0.3, 7.5, [0xff4a4a, 0xff4a4a, 0xd83a3a]);
    for (const px of [-L / 2, 0, L / 2]) limb(mb, MB.tp(m, px, 0, -6), MB.tp(m, px, 7.5, -6), 0.15, 0x6a6a74);
    const cs = [0xff5a5a, 0x2a8cff, 0xffd23a, 0x3ac85a, 0xffffff, 0xff8ac8, 0x8a5aff];
    for (let k = 0; k < 5; k++) for (let i = 0; i < 26; i++) { if (r() < 0.2) continue; const px = -L / 2 + 1 + i * (L - 2) / 25 + (r() - 0.5) * 0.4; const p = MB.tp(m, px, 1.55 + k * 0.9, -k * 1.2 + 0.1); mb.box(TR(p[0], p[1], p[2], 0, ang, 0), 0.5, 0.7, 0.35, pick2(cs, r)); mb.sph(TR(p[0], p[1] + 0.55, p[2]), 0.2, 6, 4, pick2([0xf6c8a0, 0xc89070, 0x8a5a3a, 0xffe0c0], r)); }
  },
  piramide(mb, x, y, z, r, s) { for (let i = 0; i < 6; i++) mb.box(TR(x, y + i * 3 + 1.5, z), 34 - i * 5.5, 3, 34 - i * 5.5, [0x9aa07a, 0x8a906a, 0x7a805a]); mb.box(TR(x, y + 19.5, z), 5, 3, 5, [0x7a805a, 0x6a704a, 0x6a704a]); },
  volcano(mb, x, y, z, r, s) {
    mb.jit = 0.12; mb.cyl(TR(x, y + 45, z), 150, 30, 90, 14, 0x3a2420, false, false); mb.jit = 0;
    mb.lit = 0; mb.cyl(TR(x, y + 90.3, z), 29, 29, 0.6, 14, 0xff5a10); mb.lit = 255;
  },
  planeta(mb, x, y, z, r, s, c) { mb.lit = 160; mb.sph(TR(x, y, z), s, 24, 16, c || 0xb86aff); mb.lit = 0; mb.torus(TR(x, y, z, 0.4, 0, 0.2), s * 1.7, s * 0.12, 40, 4, 0xffd8a0); mb.lit = 255; },
  // craneo de vaca del desierto (hueso y cuernos)
  calavera(mb, x, y, z, r, s) { const a = r() * TAU; const m = M4.C(M4.T(x, y, z), M4.RY(a), M4.S(s)); mb.sph(M4.C(m, M4.T(0, 0.35, 0), M4.S(1, 0.7, 1.3)), 0.4, 8, 6, 0xf4ead8); mb.sph(M4.C(m, M4.T(0, 0.3, 0.45), M4.S(0.7, 0.55, 0.7)), 0.3, 8, 5, 0xe8dcc8); for (const k of [1, -1]) { limb(mb, MB.tp(m, k * 0.3, 0.5, -0.1), MB.tp(m, k * 0.75, 0.75, 0.05), 0.07, 0xf0e4d0, 0.03); mb.sph(M4.C(m, M4.T(k * 0.16, 0.42, 0.42)), 0.08, 5, 4, 0x3a2a24); } },
  // fumarola: roca con humo (el humo lo dibujan las particulas; aqui solo el agujero brillante)
  humo(mb, x, y, z, r, s) { const k = (1.5 + r()) * s; mb.cyl(TR(x, y + k * 0.4, z), k, k * 0.55, k * 0.8, 7, 0x2a1c1a); mb.lit = 0; mb.cyl(TR(x, y + k * 0.81, z), k * 0.45, k * 0.45, 0.05, 7, 0xff6a1a); mb.lit = 255; }
};
let THEME_LAMP = false;
function pick2(a, r) { return a[Math.floor(r() * a.length)]; }
