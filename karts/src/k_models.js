// ===== modelos: personajes, vehiculos, objetos, decorado =====
const MD = {};
// cilindro entre dos puntos
function limb(mb, a, b, r, col, r2, seg) {
  const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2]; const L = Math.hypot(dx, dy, dz) || 1e-6;
  const yx = dx / L, yy = dy / L, yz = dz / L;
  let ax = Math.abs(yy) < 0.9 ? 0 : 1, ay = Math.abs(yy) < 0.9 ? 1 : 0, az = 0;
  let xx = ay * yz - az * yy, xy = az * yx - ax * yz, xz = ax * yy - ay * yx; let l = Math.hypot(xx, xy, xz); xx /= l; xy /= l; xz /= l;
  const zx = xy * yz - xz * yy, zy = xz * yx - xx * yz, zz = xx * yy - xy * yx;
  const m = M4.id(); m[0] = xx; m[1] = xy; m[2] = xz; m[4] = yx * L; m[5] = yy * L; m[6] = yz * L; m[8] = zx; m[9] = zy; m[10] = zz;
  m[12] = (a[0] + b[0]) / 2; m[13] = (a[1] + b[1]) / 2; m[14] = (a[2] + b[2]) / 2;
  mb.cyl(m, r, r2 === undefined ? r : r2, 1, seg || 7, col, true, true);
}
function eye(mb, x, y, z, r, iris) {
  mb.sph(TR(x, y, z), r, 14, 10, 0xffffff);
  mb.sph(TR(x * 1.03, y - r * 0.04, z + r * 0.8, 0, 0, 0, 1, 1.08, 0.55), r * 0.62, 12, 8, iris || 0x1a1a24);
  const L = mb.lit; mb.lit = 0; mb.sph(TR(x * 1.03 + r * 0.17, y + r * 0.2, z + r * 1.1), r * 0.17, 6, 4, 0xffffff); mb.lit = L;
}
const SKIN = 0xf6c8a0;

// ---------- personajes (origen en la cadera, +z delante, +x izquierda) ----------
function buildChar(ch, hands) {
  const mb = new MB(); const c1 = ch.c1, c2 = ch.c2;
  const hl = hands[0], hr = hands[1];
  const sph = (x, y, z, r, c, sx, sy, sz, rx, ry, rz) => mb.sph(TR(x, y, z, rx, ry, rz, sx === undefined ? 1 : sx, sy === undefined ? (sx === undefined ? 1 : sx) : sy, sz === undefined ? (sx === undefined ? 1 : sx) : sz), r, 12, 9, c);
  // piernas
  const leg = ch.kind === 'nube' || ch.kind === 'robot' ? 0x6a7484 : shadeHex(c1, 0.8);
  let body = c1, belly = c2, head = c1, hr0 = 0.36, hy = 0.8, arm = c1, hand = c2;
  switch (ch.kind) {
    case 'pollito': body = c1; belly = 0xfff0a0; head = c1; hr0 = 0.42; hy = 0.74; arm = c1; hand = c1; break;
    case 'conejita': body = 0xff9cc8; belly = 0xffffff; head = c1; hr0 = 0.38; hand = c1; arm = 0xff9cc8; break;
    case 'cangrejo': body = c1; belly = c2; head = c1; hr0 = 0.4; hy = 0.66; arm = c1; hand = c1; break;
    case 'nube': body = c1; belly = c1; head = c1; hr0 = 0.42; hy = 0.74; arm = c1; hand = c1; break;
    case 'zorro': body = 0x3a7ad8; belly = c2; head = c1; hr0 = 0.37; arm = 0x3a7ad8; hand = 0x2a2a30; break;
    case 'pinguina': body = c1; belly = c2; head = c1; hr0 = 0.38; arm = c1; hand = c1; break;
    case 'chica': body = c1; belly = c1; head = SKIN; hr0 = 0.36; arm = c1; hand = SKIN; break;
    case 'tucan': body = c1; belly = 0xffffff; head = c1; hr0 = 0.37; arm = c1; hand = c1; break;
    case 'oso': body = 0x2f6a3a; belly = c2; head = c1; hr0 = 0.42; hy = 0.86; arm = c1; hand = c1; break;
    case 'morsa': body = 0x2a4a8a; belly = c2; head = c1; hr0 = 0.44; hy = 0.84; arm = c1; hand = c1; break;
    case 'rino': body = 0xd84a3a; belly = c2; head = c1; hr0 = 0.42; hy = 0.86; arm = c1; hand = c1; break;
    case 'robot': body = c1; belly = c2; head = c1; hr0 = 0.38; arm = 0x8a96a6; hand = c1; break;
  }
  const heavy = ch.cls === 'H', light = ch.cls === 'L';
  const tw = heavy ? 0.38 : light ? 0.27 : 0.31;
  // piernas hacia delante
  limb(mb, [0.13, 0.05, 0.02], [0.15, 0.02, 0.5], 0.075, leg); limb(mb, [-0.13, 0.05, 0.02], [-0.15, 0.02, 0.5], 0.075, leg);
  sph(0.15, 0.03, 0.56, 0.1, 0x3a3038, 1, 0.8, 1.3); sph(-0.15, 0.03, 0.56, 0.1, 0x3a3038, 1, 0.8, 1.3);
  // torso
  if (ch.kind === 'robot') { mb.box(TR(0, 0.3, 0), tw * 2, 0.5, 0.44, [shadeHex(body, 1.1), body, body]); mb.lit = 0; mb.box(TR(0, 0.34, 0.225), 0.3, 0.06, 0.02, c2); mb.box(TR(0, 0.22, 0.225), 0.2, 0.05, 0.02, c2); mb.lit = 255; }
  else if (ch.kind === 'nube') { sph(0, 0.28, 0, 0.3, body, 1.1, 0.95, 1); sph(0.2, 0.22, 0.05, 0.2, body); sph(-0.2, 0.22, 0.05, 0.2, body); }
  else {
    sph(0, 0.3, 0, tw, body, 1, 1.15, 0.9);
    sph(0, 0.28, tw * 0.55, tw * 0.72, belly, 1, 1.2, 0.5);
  }
  // brazos
  const shL = [tw * 0.85, 0.5, 0.02], shR = [-tw * 0.85, 0.5, 0.02];
  const elL = [(shL[0] + hl[0]) / 2 + 0.08, (shL[1] + hl[1]) / 2 - 0.08, (shL[2] + hl[2]) / 2], elR = [(shR[0] + hr[0]) / 2 - 0.08, (shR[1] + hr[1]) / 2 - 0.08, (shR[2] + hr[2]) / 2];
  const ar = heavy ? 0.085 : 0.065;
  limb(mb, shL, elL, ar, arm); limb(mb, elL, hl, ar * 0.9, arm); limb(mb, shR, elR, ar, arm); limb(mb, elR, hr, ar * 0.9, arm);
  sph(shL[0], shL[1], shL[2], ar * 1.2, arm); sph(shR[0], shR[1], shR[2], ar * 1.2, arm);
  if (ch.kind === 'cangrejo') {
    for (const h of [hl, hr]) { sph(h[0], h[1] + 0.04, h[2], 0.13, c1, 1, 0.8, 1.2); sph(h[0], h[1] + 0.14, h[2] + 0.06, 0.08, shadeHex(c1, 1.1), 1, 0.6, 1.5); }
  } else { sph(hl[0], hl[1], hl[2], ar * 1.45, hand); sph(hr[0], hr[1], hr[2], ar * 1.45, hand); }
  // cabeza
  const H = [0, hy, 0.05];
  const headAt = (dx, dy, dz) => [H[0] + dx, H[1] + dy, H[2] + dz];
  if (ch.kind === 'robot') {
    mb.box(TR(H[0], H[1], H[2]), 0.62, 0.52, 0.56, [shadeHex(c1, 1.15), c1, shadeHex(c1, 0.8)]);
    mb.box(TR(H[0], H[1] + 0.02, H[2] + 0.27), 0.5, 0.22, 0.04, 0x141820);
    mb.lit = 0; mb.box(TR(0.12, H[1] + 0.03, H[2] + 0.3), 0.12, 0.08, 0.02, c2); mb.box(TR(-0.12, H[1] + 0.03, H[2] + 0.3), 0.12, 0.08, 0.02, c2);
    mb.sph(TR(0, H[1] + 0.52, H[2]), 0.07, 8, 6, 0xff4a6a); mb.lit = 255;
    limb(mb, [0, H[1] + 0.26, H[2]], [0, H[1] + 0.48, H[2]], 0.02, 0x5a6470);
    mb.cyl(TR(0.33, H[1], H[2], 0, 0, PI / 2), 0.1, 0.1, 0.06, 10, 0x5a6470); mb.cyl(TR(-0.33, H[1], H[2], 0, 0, PI / 2), 0.1, 0.1, 0.06, 10, 0x5a6470);
    return mb;
  }
  if (ch.kind === 'nube') {
    sph(H[0], H[1], H[2], hr0, c1);
    for (const [x, y, z, r] of [[0.3, 0.1, -0.05, 0.24], [-0.3, 0.1, -0.05, 0.24], [0.15, 0.32, -0.08, 0.24], [-0.15, 0.3, -0.1, 0.22], [0, 0.38, -0.2, 0.2], [0.34, -0.12, -0.08, 0.2], [-0.34, -0.12, -0.08, 0.2]]) sph(H[0] + x, H[1] + y, H[2] + z, r, c1);
    eye(mb, 0.13, H[1] + 0.04, H[2] + 0.33, 0.085, 0x2a4a8a); eye(mb, -0.13, H[1] + 0.04, H[2] + 0.33, 0.085, 0x2a4a8a);
    sph(0.24, H[1] - 0.1, H[2] + 0.3, 0.07, 0x9ad4ff, 1, 0.6, 0.4); sph(-0.24, H[1] - 0.1, H[2] + 0.3, 0.07, 0x9ad4ff, 1, 0.6, 0.4);
    sph(0, H[1] - 0.12, H[2] + 0.38, 0.05, 0x3a5a8a, 1.4, 0.7, 0.5);
    mb.lit = 0; sph(0, H[1] + 0.62, H[2] - 0.1, 0.07, 0x7cc8ff, 0.8, 1.2, 0.8); mb.lit = 255;
    return mb;
  }
  sph(H[0], H[1], H[2], hr0, head);
  const ez = H[2] + hr0 * 0.86, ey = H[1] + 0.05, ex = hr0 * 0.36, er = hr0 * 0.24;
  switch (ch.kind) {
    case 'pollito':
      eye(mb, ex, ey + 0.03, ez - 0.04, er); eye(mb, -ex, ey + 0.03, ez - 0.04, er);
      mb.cyl(TR(0, H[1] - 0.06, H[2] + hr0 * 0.98, PI / 2, 0, 0, 1, 1, 0.7), 0.11, 0.0, 0.22, 8, 0xff8a1e);
      for (const a of [-0.3, 0, 0.3]) mb.cyl(TR(Math.sin(a) * 0.1, H[1] + hr0 + 0.06, H[2] - 0.02, 0, 0, a), 0.05, 0.0, 0.2, 6, 0xffb81c);
      // gorra
      mb.sph(TR(H[0], H[1] + 0.14, H[2] - 0.02, 0, 0, 0, 1.02, 0.7, 1.02), hr0, 12, 8, 0x2a6ae8, false, 0.5);
      mb.box(TR(0, H[1] + 0.16, H[2] + hr0 * 0.85, -0.15), 0.42, 0.04, 0.3, 0x2a6ae8);
      sph(0.3, H[1] - 0.12, H[2] + 0.26, 0.06, 0xff9a8a, 1, 0.6, 0.4); sph(-0.3, H[1] - 0.12, H[2] + 0.26, 0.06, 0xff9a8a, 1, 0.6, 0.4);
      break;
    case 'conejita':
      eye(mb, ex, ey, ez - 0.03, er, 0x3a2030); eye(mb, -ex, ey, ez - 0.03, er, 0x3a2030);
      sph(0, H[1] - 0.08, ez + 0.02, 0.055, 0xff6fae, 1.2, 0.8, 0.8);
      sph(0.09, H[1] - 0.17, ez - 0.03, 0.08, 0xffffff); sph(-0.09, H[1] - 0.17, ez - 0.03, 0.08, 0xffffff);
      for (const s of [1, -1]) { sph(0.14 * s, H[1] + 0.58, H[2] - 0.05, 0.11, c1, 0.9, 3.2, 0.7, 0, 0, -0.18 * s); sph(0.14 * s + 0.0 * s, H[1] + 0.6, H[2] - 0.01, 0.06, 0xff9cc8, 0.8, 3.6, 0.5, 0, 0, -0.18 * s); }
      sph(0.2, H[1] + 0.32, H[2] + 0.1, 0.08, 0xff4a8a, 1.6, 1, 0.8); sph(0.08, H[1] + 0.32, H[2] + 0.12, 0.05, 0xff4a8a);
      sph(0.28, H[1] - 0.12, H[2] + 0.24, 0.06, 0xffb0c8, 1, 0.6, 0.4); sph(-0.28, H[1] - 0.12, H[2] + 0.24, 0.06, 0xffb0c8, 1, 0.6, 0.4);
      break;
    case 'cangrejo':
      for (const s of [1, -1]) { limb(mb, [0.14 * s, H[1] + 0.2, H[2] + 0.2], [0.2 * s, H[1] + 0.48, H[2] + 0.22], 0.035, c1); eye(mb, 0.2 * s, H[1] + 0.55, H[2] + 0.2, 0.1); }
      sph(0, H[1] - 0.06, ez - 0.02, 0.12, 0x8a1a1a, 1.5, 0.6, 0.4);
      sph(0, H[1] - 0.03, ez, 0.08, 0xffffff, 1.6, 0.35, 0.4);
      for (const s of [1, -1]) for (const k of [0, 1, 2]) limb(mb, [0.3 * s, H[1] - 0.2, H[2] - 0.1 + k * 0.12], [0.5 * s, H[1] - 0.35, H[2] - 0.15 + k * 0.14], 0.03, c1);
      break;
    case 'zorro':
      eye(mb, ex, ey + 0.02, ez - 0.05, er * 0.9, 0x2a5a2a); eye(mb, -ex, ey + 0.02, ez - 0.05, er * 0.9, 0x2a5a2a);
      sph(0, H[1] - 0.1, H[2] + hr0 * 0.8, 0.17, c2, 1.1, 0.75, 1.3);
      sph(0, H[1] - 0.06, H[2] + hr0 * 0.8 + 0.2, 0.06, 0x1a1a1a);
      sph(0.2, H[1] - 0.08, H[2] + 0.18, 0.15, c2, 1, 0.8, 0.7); sph(-0.2, H[1] - 0.08, H[2] + 0.18, 0.15, c2, 1, 0.8, 0.7);
      for (const s of [1, -1]) { mb.cyl(TR(0.22 * s, H[1] + 0.36, H[2] - 0.02, 0, 0, -0.35 * s, 1, 1, 0.5), 0.13, 0.0, 0.34, 6, c1); mb.cyl(TR(0.22 * s, H[1] + 0.34, H[2] + 0.02, 0, 0, -0.35 * s, 1, 1, 0.3), 0.08, 0.0, 0.24, 6, 0x3a2420); }
      // gafas en la frente
      mb.torus(TR(0.13, H[1] + 0.24, H[2] + 0.29, PI / 2 - 0.5, 0, 0), 0.08, 0.025, 10, 5, 0x3a3a40); mb.torus(TR(-0.13, H[1] + 0.24, H[2] + 0.29, PI / 2 - 0.5, 0, 0), 0.08, 0.025, 10, 5, 0x3a3a40);
      mb.lit = 80; mb.sph(TR(0.13, H[1] + 0.24, H[2] + 0.29, -0.5, 0, 0, 1, 1, 0.3), 0.075, 8, 5, 0x5ae0ff); mb.sph(TR(-0.13, H[1] + 0.24, H[2] + 0.29, -0.5, 0, 0, 1, 1, 0.3), 0.075, 8, 5, 0x5ae0ff); mb.lit = 255;
      sph(0, 0.3, -0.42, 0.16, c1, 1, 1, 2.2, -0.6); sph(0, 0.46, -0.72, 0.1, c2, 1, 1, 1.4, -0.6);
      break;
    case 'pinguina':
      sph(0, H[1] - 0.02, H[2] + 0.12, hr0 * 0.8, c2, 1, 0.85, 0.8);
      eye(mb, ex, ey, ez - 0.02, er, 0x1a2a4a); eye(mb, -ex, ey, ez - 0.02, er, 0x1a2a4a);
      mb.cyl(TR(0, H[1] - 0.08, H[2] + hr0 + 0.04, PI / 2, 0, 0, 1.3, 1, 0.6), 0.08, 0.0, 0.2, 8, 0xff9a1a);
      mb.torus(TR(0, H[1] - 0.34, H[2] - 0.02, 0.15, 0, 0), 0.22, 0.07, 14, 6, ch.kart); mb.box(TR(0.12, H[1] - 0.5, H[2] + 0.18, 0.3, 0, 0.2), 0.12, 0.3, 0.05, ch.kart);
      sph(0.24, H[1] - 0.12, H[2] + 0.26, 0.06, 0xffa0b0, 1, 0.6, 0.4); sph(-0.24, H[1] - 0.12, H[2] + 0.26, 0.06, 0xffa0b0, 1, 0.6, 0.4);
      break;
    case 'chica':
      eye(mb, ex, ey, ez - 0.04, er * 0.85, 0x3a6a2a); eye(mb, -ex, ey, ez - 0.04, er * 0.85, 0x3a6a2a);
      sph(0, H[1] - 0.05, ez + 0.01, 0.04, 0xe8a880);
      sph(0, H[1] - 0.15, ez - 0.04, 0.05, 0xd8505a, 1.6, 0.5, 0.5);
      mb.sph(TR(H[0], H[1] + 0.05, H[2] - 0.03, -0.15, 0, 0, 1.08, 1.05, 1.08), hr0, 12, 9, c2, false, 0.45);
      sph(0, H[1] - 0.05, H[2] - 0.3, 0.2, c2, 1, 1.1, 0.8);
      sph(0, H[1] - 0.05, H[2] - 0.5, 0.13, c2, 0.9, 1.6, 0.9, 0.4);
      sph(0.22, H[1] + 0.22, H[2] + 0.2, 0.12, c2, 1, 0.5, 0.7, 0, 0, 0.4); sph(-0.18, H[1] + 0.25, H[2] + 0.24, 0.12, c2, 1, 0.5, 0.7, 0, 0, -0.5);
      sph(0.27, H[1] - 0.1, H[2] + 0.22, 0.06, 0xffa0a0, 1, 0.6, 0.4); sph(-0.27, H[1] - 0.1, H[2] + 0.22, 0.06, 0xffa0a0, 1, 0.6, 0.4);
      // capucha del chubasquero
      sph(0, H[1] - 0.2, H[2] - 0.32, 0.26, c1, 1.2, 0.9, 0.7);
      break;
    case 'tucan':
      sph(0, H[1] - 0.08, H[2] + 0.2, hr0 * 0.7, 0xffffff, 1, 0.9, 0.7);
      for (const s of [1, -1]) { sph(ex * s, ey + 0.02, ez - 0.06, er * 1.35, 0x2a8aff, 1, 1, 0.5); }
      eye(mb, ex, ey + 0.02, ez - 0.02, er * 0.9); eye(mb, -ex, ey + 0.02, ez - 0.02, er * 0.9);
      sph(0, H[1] - 0.05, H[2] + hr0 + 0.2, 0.18, c2, 0.75, 0.9, 1.9, 0.15);
      sph(0, H[1] - 0.08, H[2] + hr0 + 0.52, 0.08, 0xff3a3a, 1, 1.1, 1.2);
      for (const a of [-0.25, 0.1]) mb.cyl(TR(0, H[1] + hr0 + 0.05, H[2] - 0.1, a - 0.3, 0, 0), 0.06, 0.0, 0.26, 6, 0x1e1f2a);
      break;
    case 'oso':
      eye(mb, ex, ey + 0.04, ez - 0.05, er * 0.8); eye(mb, -ex, ey + 0.04, ez - 0.05, er * 0.8);
      sph(0, H[1] - 0.1, H[2] + hr0 * 0.82, 0.18, c2, 1.2, 0.85, 0.9);
      sph(0, H[1] - 0.04, H[2] + hr0 * 0.82 + 0.15, 0.07, 0x1a1414, 1.3, 0.9, 0.9);
      for (const s of [1, -1]) { sph(0.28 * s, H[1] + 0.3, H[2] - 0.05, 0.13, c1, 1, 1, 0.6); sph(0.28 * s, H[1] + 0.3, H[2] - 0.0, 0.08, c2, 1, 1, 0.4); }
      // gorro de lana
      mb.sph(TR(H[0], H[1] + 0.1, H[2] - 0.02, 0, 0, 0, 1.04, 0.9, 1.04), hr0, 12, 8, 0xffd23a, false, 0.42);
      sph(0, H[1] + hr0 + 0.08, H[2] - 0.02, 0.09, 0xffffff);
      break;
    case 'morsa':
      eye(mb, ex * 0.9, ey + 0.1, ez - 0.08, er * 0.7); eye(mb, -ex * 0.9, ey + 0.1, ez - 0.08, er * 0.7);
      sph(0.12, H[1] - 0.1, H[2] + hr0 * 0.8, 0.16, c2, 1, 0.85, 0.8); sph(-0.12, H[1] - 0.1, H[2] + hr0 * 0.8, 0.16, c2, 1, 0.85, 0.8);
      sph(0, H[1] + 0.0, H[2] + hr0 * 0.9, 0.08, 0x3a2420, 1.3, 0.8, 0.8);
      mb.cyl(TR(0.1, H[1] - 0.34, H[2] + hr0 * 0.8, PI, 0, 0), 0.045, 0.0, 0.32, 6, 0xfffbe8); mb.cyl(TR(-0.1, H[1] - 0.34, H[2] + hr0 * 0.8, PI, 0, 0), 0.045, 0.0, 0.32, 6, 0xfffbe8);
      // gorra de marinero
      mb.cyl(TR(0, H[1] + hr0 * 0.86, H[2] - 0.03), 0.3, 0.32, 0.12, 14, [0xffffff, 0xffffff]);
      mb.cyl(TR(0, H[1] + hr0 * 0.8, H[2] - 0.03), 0.31, 0.31, 0.04, 14, 0x2a4a8a);
      break;
    case 'rino':
      eye(mb, ex * 1.05, ey + 0.05, ez - 0.1, er * 0.75); eye(mb, -ex * 1.05, ey + 0.05, ez - 0.1, er * 0.75);
      sph(0, H[1] - 0.1, H[2] + hr0 * 0.75, 0.22, c1, 1.1, 0.85, 1.1);
      mb.cyl(TR(0, H[1] + 0.12, H[2] + hr0 * 0.95, 0.7, 0, 0), 0.1, 0.0, 0.34, 8, 0xf6ead0); mb.cyl(TR(0, H[1] + 0.2, H[2] + hr0 * 0.55, 0.4, 0, 0), 0.06, 0.0, 0.18, 7, 0xf6ead0);
      for (const s of [1, -1]) { mb.cyl(TR(0.26 * s, H[1] + 0.32, H[2] - 0.1, 0, 0, -0.4 * s, 1, 1, 0.6), 0.09, 0.0, 0.2, 6, c1); sph(0.09 * s, H[1] - 0.12, H[2] + hr0 + 0.12, 0.03, 0x3a3a44); }
      // casco con gafas
      mb.sph(TR(H[0], H[1] + 0.04, H[2] - 0.04, 0, 0, 0, 1.06, 1.0, 1.06), hr0, 12, 8, 0xd84a3a, false, 0.4);
      break;
  }
  return mb;
}

// ---------- ruedas ----------
function buildWheel(wh) {
  const mb = new MB(); const r = wh.r, w = wh.w;
  mb.cyl(TR(0, 0, 0, 0, 0, PI / 2), r, r, w, 14, [wh.tire, shadeHex(wh.tire, 1.2)], false, true);
  mb.torus(TR(w / 2 - 0.01, 0, 0, 0, 0, PI / 2), r * 0.82, r * 0.18, 14, 5, wh.tire); mb.torus(TR(-w / 2 + 0.01, 0, 0, 0, 0, PI / 2), r * 0.82, r * 0.18, 14, 5, wh.tire);
  mb.cyl(TR(w / 2 + 0.005, 0, 0, 0, 0, PI / 2), r * 0.55, r * 0.5, 0.04, 10, wh.rim); mb.cyl(TR(-w / 2 - 0.005, 0, 0, 0, 0, PI / 2), r * 0.5, r * 0.55, 0.04, 10, wh.rim);
  mb.cyl(TR(w / 2 + 0.03, 0, 0, 0, 0, PI / 2), r * 0.18, r * 0.18, 0.04, 8, 0x3a3a44); mb.cyl(TR(-w / 2 - 0.03, 0, 0, 0, 0, PI / 2), r * 0.18, r * 0.18, 0.04, 8, 0x3a3a44);
  if (wh.id === 'tacos') for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; mb.box(TR(0, Math.cos(a) * r, Math.sin(a) * r, a), w * 0.9, 0.06, 0.1, wh.tire); }
  // marca para ver el giro
  mb.box(TR(w / 2 + 0.03, r * 0.35, 0), 0.02, r * 0.3, 0.06, 0xffffff);
  return mb;
}

// ---------- vehiculos: devuelve {mb, wheels:[{x,y,z,front,r}], seat, hands, lean, exh:[[x,y,z]]} ----------
function buildVehicle(bd, wh, col, col2) {
  const mb = new MB(); const r = wh.r; const dark = 0x2a2c34, metal = 0xb8c0cc;
  const c = col, cD = shadeHex(col, 0.75), cL = shadeHex(col, 1.2);
  const out = { mb, wheels: [], exh: [], seat: [0, 0.4, -0.35], hands: [[0.2, 0.8, 0.22], [-0.2, 0.8, 0.22]], lean: 0 };
  const ay = r; // altura del eje
  if (bd.type === 'kart') {
    const L = bd.id === 'bolido' ? 2.5 : bd.id === 'pulga' ? 1.9 : 2.2, W = bd.id === 'tanque' ? 1.55 : 1.35;
    const fz = L * 0.38, rz = -L * 0.38, tw = W / 2 + 0.12;
    out.wheels = [{ x: tw, y: ay, z: fz, front: true }, { x: -tw, y: ay, z: fz, front: true }, { x: tw + 0.04, y: ay, z: rz }, { x: -tw - 0.04, y: ay, z: rz }];
    // chasis
    mb.box(TR(0, ay - 0.08, 0), W, 0.14, L, [dark, dark, dark]);
    mb.box(TR(0, ay + 0.1, 0.05), W * 0.92, 0.26, L * 0.8, [cL, c, cD], 0.12);
    // morro
    if (bd.id === 'bolido') { mb.box(TR(0, ay + 0.08, fz + 0.35, 0.12), W * 0.55, 0.2, 0.9, [cL, c, cD], 0.3); mb.box(TR(0, ay - 0.02, fz + 0.75), W * 1.15, 0.05, 0.28, [col2, col2, dark]); }
    else if (bd.id === 'tanque') { mb.box(TR(0, ay + 0.12, fz + 0.2), W, 0.34, 0.5, [cL, c, cD]); mb.box(TR(0, ay - 0.02, fz + 0.5), W * 1.1, 0.16, 0.12, [metal, metal, dark]); }
    else { mb.box(TR(0, ay + 0.1, fz + 0.25, 0.18), W * 0.7, 0.22, 0.6, [cL, c, cD], 0.18); mb.box(TR(0, ay - 0.04, fz + 0.52), W * 1.05, 0.12, 0.14, [col2, col2, dark]); }
    // pontones laterales
    for (const s of [1, -1]) mb.box(TR(s * (W / 2 + 0.02), ay + 0.04, 0.02), 0.2, 0.18, L * 0.42, [cL, c, cD]);
    // asiento
    mb.box(TR(0, ay + 0.28, -0.45), 0.6, 0.12, 0.55, [0x3a3a44, 0x2a2a32, 0x2a2a32]);
    mb.box(TR(0, ay + 0.62, -0.72, -0.2), 0.6, 0.6, 0.12, [0x3a3a44, 0x2a2a32, 0x2a2a32]);
    // volante
    limb(mb, [0, ay + 0.2, 0.55], [0, ay + 0.5, 0.3], 0.03, dark);
    mb.torus(TR(0, ay + 0.52, 0.28, -1.0 + PI / 2, 0, 0), 0.18, 0.035, 14, 5, dark);
    // motor y escapes
    mb.box(TR(0, ay + 0.3, rz - 0.15), 0.62, 0.34, 0.4, [metal, 0x8a929e, 0x6a7280]);
    for (const s of [1, -1]) { mb.cyl(TR(s * 0.18, ay + 0.3, rz - 0.42, PI / 2, 0, 0), 0.07, 0.09, 0.3, 8, [0x9aa2ae, 0x2a2a2a]); out.exh.push([s * 0.18, ay + 0.3, rz - 0.58]); }
    if (bd.id === 'bolido') { for (const s of [1, -1]) limb(mb, [s * 0.35, ay + 0.35, rz - 0.2], [s * 0.35, ay + 0.75, rz - 0.35], 0.03, dark); mb.box(TR(0, ay + 0.78, rz - 0.38), 1.3, 0.06, 0.4, [col2, col2, cD]); }
    if (bd.id === 'pulga') { mb.sph(TR(0, ay + 0.55, 0.45, 0, 0, 0, 1, 0.5, 0.6), 0.4, 10, 6, 0x9ad8ff, false, 0.5); }
    if (bd.id === 'tanque') { for (const s of [1, -1]) limb(mb, [s * 0.55, ay + 0.1, rz - 0.55], [s * 0.55, ay + 0.1, fz + 0.5], 0.05, metal); }
    // numero/emblema
    mb.cyl(TR(0, ay + 0.24, fz + 0.5, 0.2 + PI / 2, 0, 0), 0.14, 0.14, 0.02, 12, [0xffffff, 0xffffff]);
    out.seat = [0, ay + 0.28, -0.42]; out.hands = [[0.17, ay + 0.52, 0.2], [-0.17, ay + 0.52, 0.2]];
  } else if (bd.type === 'moto') {
    const L = bd.id === 'trueno' ? 2.3 : 2.0, fz = L * 0.42, rz = -L * 0.42;
    const rr = bd.id === 'trueno' ? r * 1.15 : r * 1.05;
    out.wheels = [{ x: 0, y: rr, z: fz, front: true, s: 1.05 }, { x: 0, y: rr, z: rz, s: bd.id === 'trueno' ? 1.35 : 1.05 }];
    mb.box(TR(0, rr + 0.05, 0), 0.22, 0.2, L * 0.7, [dark, dark, dark]);
    if (bd.id === 'scooter') {
      mb.box(TR(0, rr + 0.18, -0.15), 0.5, 0.36, 1.1, [cL, c, cD], 0.2);
      mb.box(TR(0, rr + 0.55, fz - 0.22, -0.25), 0.55, 0.9, 0.2, [cL, c, cD], 0.25);
      mb.box(TR(0, rr + 0.42, -0.3), 0.42, 0.1, 0.7, [0x3a3a44, 0x2a2a32, 0x2a2a32]);
      out.seat = [0, rr + 0.5, -0.3]; out.hands = [[0.32, rr + 1.0, fz - 0.15], [-0.32, rr + 1.0, fz - 0.15]]; out.lean = 0.1;
    } else if (bd.id === 'rayo') {
      mb.box(TR(0, rr + 0.35, 0.15, -0.1), 0.52, 0.5, 1.2, [cL, c, cD], 0.35);
      mb.box(TR(0, rr + 0.62, fz - 0.35, -0.5), 0.4, 0.08, 0.5, [0x9ad8ff, 0x9ad8ff, dark]);
      mb.box(TR(0, rr + 0.5, -0.45, 0.15), 0.4, 0.14, 0.6, [col2, col2, cD]);
      out.seat = [0, rr + 0.56, -0.38]; out.hands = [[0.26, rr + 0.72, fz - 0.3], [-0.26, rr + 0.72, fz - 0.3]]; out.lean = 0.55;
    } else {
      mb.box(TR(0, rr + 0.32, 0.05), 0.55, 0.36, 0.8, [cL, c, cD], 0.2);
      mb.box(TR(0, rr + 0.38, -0.5), 0.5, 0.12, 0.6, [0x3a2a24, 0x2a2024, 0x2a2024]);
      mb.box(TR(0, rr + 0.5, -0.85, -0.3), 0.4, 0.4, 0.08, [0x3a2a24, 0x2a2024, 0x2a2024]);
      out.seat = [0, rr + 0.46, -0.5]; out.hands = [[0.45, rr + 1.05, fz - 0.35], [-0.45, rr + 1.05, fz - 0.35]]; out.lean = -0.05;
    }
    // horquilla y manillar
    const hb = out.hands;
    limb(mb, [0.12, rr, fz], [0.1, hb[0][1] - 0.05, hb[0][2] - 0.1], 0.035, metal); limb(mb, [-0.12, rr, fz], [-0.1, hb[0][1] - 0.05, hb[0][2] - 0.1], 0.035, metal);
    limb(mb, [hb[0][0] + 0.05, hb[0][1], hb[0][2]], [hb[1][0] - 0.05, hb[1][1], hb[1][2]], 0.03, dark);
    mb.sph(TR(0, rr + 0.62, fz + 0.05), 0.1, 8, 6, 0xfff6c0);
    mb.box(TR(0, rr + 0.45, fz + 0.02), 0.34, 0.08, 0.5, [c, c, cD]);
    mb.box(TR(0, rr + 0.42, rz), 0.34, 0.08, 0.5, [c, c, cD]);
    for (const s of [1, -1]) { mb.cyl(TR(s * 0.2, rr + 0.12, rz + 0.05, PI / 2 - 0.2, 0, 0), 0.06, 0.08, 0.6, 8, [0x9aa2ae, 0x2a2a2a]); out.exh.push([s * 0.2, rr + 0.18, rz - 0.25]); }
  } else {
    // quad / buggy
    const L = 2.1, W = 1.35, fz = 0.78, rz = -0.75, tw = W / 2 + 0.18;
    out.wheels = [{ x: tw, y: r * 1.1, z: fz, front: true, s: 1.1 }, { x: -tw, y: r * 1.1, z: fz, front: true, s: 1.1 }, { x: tw, y: r * 1.1, z: rz, s: 1.15 }, { x: -tw, y: r * 1.1, z: rz, s: 1.15 }];
    const ay2 = r * 1.1;
    mb.box(TR(0, ay2 + 0.02, 0), 0.6, 0.2, L * 0.85, [dark, dark, dark]);
    mb.box(TR(0, ay2 + 0.28, 0.0), 0.8, 0.32, 1.2, [cL, c, cD], 0.2);
    for (const z of [fz, rz]) mb.box(TR(0, ay2 + 0.42, z), W + 0.55, 0.08, 0.62, [cL, c, cD], 0.1);
    mb.box(TR(0, ay2 + 0.5, -0.3), 0.5, 0.12, 0.7, [0x3a3a44, 0x2a2a32, 0x2a2a32]);
    out.seat = [0, ay2 + 0.52, -0.32]; out.hands = [[0.38, ay2 + 0.95, 0.42], [-0.38, ay2 + 0.95, 0.42]]; out.lean = 0.15;
    const hb = out.hands;
    limb(mb, [0, ay2 + 0.4, 0.55], [0, hb[0][1] - 0.02, hb[0][2] - 0.05], 0.04, metal);
    limb(mb, [hb[0][0], hb[0][1], hb[0][2]], [hb[1][0], hb[1][1], hb[1][2]], 0.03, dark);
    mb.sph(TR(0.25, ay2 + 0.5, fz + 0.32), 0.08, 8, 6, 0xfff6c0); mb.sph(TR(-0.25, ay2 + 0.5, fz + 0.32), 0.08, 8, 6, 0xfff6c0);
    if (bd.id === 'buggy') {
      const P = (x, y, z) => [x, ay2 + y, z];
      for (const s of [1, -1]) { limb(mb, P(s * 0.45, 0.4, -0.75), P(s * 0.4, 1.55, -0.55), 0.035, col2); limb(mb, P(s * 0.4, 1.55, -0.55), P(s * 0.38, 1.45, 0.3), 0.035, col2); limb(mb, P(s * 0.38, 1.45, 0.3), P(s * 0.45, 0.45, 0.62), 0.035, col2); }
      limb(mb, P(0.4, 1.55, -0.55), P(-0.4, 1.55, -0.55), 0.035, col2); limb(mb, P(0.38, 1.45, 0.3), P(-0.38, 1.45, 0.3), 0.035, col2);
    }
    for (const s of [1, -1]) { mb.cyl(TR(s * 0.22, ay2 + 0.25, rz - 0.45, PI / 2, 0, 0), 0.06, 0.08, 0.3, 8, [0x9aa2ae, 0x2a2a2a]); out.exh.push([s * 0.22, ay2 + 0.25, rz - 0.62]); }
  }
  return out;
}

// kart completo: cuerpo+personaje en una malla, rueda aparte
function buildKart(ch, bd, wh) {
  const v = buildVehicle(bd, wh, ch.kart, shadeHex(ch.kart, 0.6));
  const s = v.seat; const hands = v.hands.map(h => [h[0] - s[0], h[1] - s[1], h[2] - s[2]]);
  // con inclinacion: rotamos las manos al revés para que queden en el manillar
  const inv = M4.RX(-v.lean);
  const hl = MB.tp(inv, hands[0][0], hands[0][1], hands[0][2]), hr = MB.tp(inv, hands[1][0], hands[1][1], hands[1][2]);
  const cm = buildChar(ch, [hl, hr]);
  const sc = ch.cls === 'H' ? 1.05 : ch.cls === 'L' ? 0.92 : 1;
  v.mb.addT(cm, M4.C(M4.T(s[0], s[1], s[2]), M4.RX(v.lean), M4.S(sc)));
  // sombra de contacto (parte del modelo no: la dibuja el juego)
  return { mesh: R.mesh(v.mb), wheel: R.mesh(buildWheel(wh)), wheels: v.wheels, exh: v.exh, wr: wh.r, type: bd.type, headY: s[1] + 0.9 };
}

// retrato: solo el personaje de pie/sentado sin vehiculo
function buildCharSolo(ch) {
  const mb = buildChar(ch, [[0.32, 0.25, 0.3], [-0.32, 0.25, 0.3]]);
  return R.mesh(mb);
}

// ---------- objetos ----------
function buildItemModels() {
  const M = {};
  let mb = new MB(); mb.lit = 0;
  // orbe de premio: cristal facetado con nucleo brillante
  const cols = [0x5ae8ff, 0xff7ae8, 0xffe85a, 0x7aff9a];
  for (let j = 0; j < 4; j++) for (let i = 0; i < 6; i++) {
    const p = (a, b) => { const th = a / 6 * TAU, ph = b / 4 * PI; return [Math.sin(ph) * Math.cos(th) * 0.8, Math.cos(ph) * 0.8, Math.sin(ph) * Math.sin(th) * 0.8]; };
    const a = p(i, j), b = p(i + 1, j), c = p(i + 1, j + 1), d = p(i, j + 1); const col = cols[(i + j) % 4];
    if (j === 0) mb.triW(a, c, d, col); else if (j === 3) mb.triW(a, b, d, col); else mb.quadW(a, b, c, d, col);
  }
  M.box = R.mesh(mb); M.box.alpha = 1;
  mb = new MB(); mb.lit = 0; mb.sph(null, 0.32, 8, 6, 0xffffff); mb.lit = 255;
  for (let i = 0; i < 4; i++) { const a = i / 4 * TAU; mb.lit = 0; mb.box(TR(0, 0, 0, 0, a, 0), 0.08, 0.08, 0.9, 0xfff4a0); }
  M.boxCore = R.mesh(mb);
  // tuerca
  mb = new MB(); const hex = []; for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + PI / 6; hex.push([Math.cos(a) * 0.42, Math.sin(a) * 0.42]); }
  mb.extrude(null, hex, 0.18, 0xffc21a, 0xe89a10); mb.cyl(TR(0, 0, 0, PI / 2, 0, 0), 0.17, 0.17, 0.2, 10, [0x7a5a10, 0x5a4008], true);
  M.coin = R.mesh(mb);
  // medusa
  mb = new MB(); mb.sph(TR(0, 0.35, 0, 0, 0, 0, 1, 0.75, 1), 0.5, 12, 8, 0xff7ad8, false, 0.55);
  mb.cyl(TR(0, 0.34, 0), 0.5, 0.5, 0.06, 12, 0xff5ac0);
  for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; limb(mb, [Math.cos(a) * 0.32, 0.33, Math.sin(a) * 0.32], [Math.cos(a) * 0.4, 0.02, Math.sin(a) * 0.4], 0.04, 0xffa0e8); }
  eye(mb, 0.14, 0.52, 0.34, 0.09); eye(mb, -0.14, 0.52, 0.34, 0.09);
  M.medusa = R.mesh(mb);
  // bola de hielo
  mb = new MB(); mb.sph(null, 0.5, 8, 6, 0x9ae8ff, true);
  for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; mb.cyl(TR(Math.cos(a) * 0.45, (i % 2 ? 0.2 : -0.2), Math.sin(a) * 0.45, 0, -a, PI / 2), 0.1, 0.0, 0.3, 5, 0xe8fbff); }
  mb.lit = 120; mb.sph(TR(0, 0.55, 0), 0.08, 5, 4, 0xffffff);
  M.bola = R.mesh(mb);
  // misil
  mb = new MB(); mb.cyl(TR(0, 0, 0, PI / 2, 0, 0), 0.22, 0.22, 0.8, 10, 0xe8302a, true, true);
  mb.sph(TR(0, 0, 0.4, 0, 0, 0, 1, 1, 1.6), 0.22, 10, 6, 0xffffff);
  for (let i = 0; i < 4; i++) mb.box(TR(0, 0, -0.35, 0, 0, i * PI / 2 + PI / 4), 0.04, 0.6, 0.3, 0xffd23a);
  mb.lit = 0; mb.sph(TR(0, 0, 0.72), 0.07, 6, 4, 0xffff88); mb.lit = 255;
  eye(mb, 0.1, 0.12, 0.3, 0.07); eye(mb, -0.1, 0.12, 0.3, 0.07);
  M.misil = R.mesh(mb);
  // avispon
  mb = new MB();
  for (let i = 0; i < 5; i++) mb.sph(TR(0, 0, -0.35 + i * 0.16, 0, 0, 0, 1, 1, 0.55), 0.34 - Math.abs(i - 2) * 0.04, 12, 8, i % 2 ? 0x1a1a1a : 0xffc21a);
  mb.sph(TR(0, 0.05, 0.5), 0.26, 10, 8, 0x3a6ae8);
  eye(mb, 0.13, 0.12, 0.66, 0.08); eye(mb, -0.13, 0.12, 0.66, 0.08);
  mb.cyl(TR(0, -0.05, -0.62, -PI / 2, 0, 0), 0.08, 0.0, 0.3, 6, 0x1a1a1a);
  mb.lit = 90; mb.sph(TR(0.42, 0.32, 0, 0, 0, -0.4, 1.4, 0.15, 0.8), 0.34, 8, 5, 0xdff4ff); mb.sph(TR(-0.42, 0.32, 0, 0, 0, 0.4, 1.4, 0.15, 0.8), 0.34, 8, 5, 0xdff4ff); mb.lit = 255;
  M.avispon = R.mesh(mb);
  // petardo
  mb = new MB(); mb.cyl(null, 0.3, 0.3, 0.75, 12, [0xe83a2a, 0xffd23a]); mb.cyl(TR(0, 0.2, 0), 0.31, 0.31, 0.1, 12, 0xffffff); mb.cyl(TR(0, -0.2, 0), 0.31, 0.31, 0.1, 12, 0xffffff);
  limb(mb, [0, 0.37, 0], [0.1, 0.6, 0.05], 0.025, 0x3a2a1a); mb.lit = 0; mb.sph(TR(0.1, 0.62, 0.05), 0.08, 6, 4, 0xffe05a); mb.lit = 255;
  M.bomba = R.mesh(mb);
  // orbe trampa (parecido al premio, pero con puas)
  mb = new MB(); mb.lit = 0;
  for (let j = 0; j < 4; j++) for (let i = 0; i < 6; i++) {
    const p = (a, b) => { const th = a / 6 * TAU, ph = b / 4 * PI; return [Math.sin(ph) * Math.cos(th) * 0.8, Math.cos(ph) * 0.8, Math.sin(ph) * Math.sin(th) * 0.8]; };
    const a = p(i, j), b = p(i + 1, j), c = p(i + 1, j + 1), d = p(i, j + 1); const col = [0xff5a5a, 0xff7ae8, 0xffc85a, 0xd86aff][(i + j) % 4];
    if (j === 0) mb.triW(a, c, d, col); else if (j === 3) mb.triW(a, b, d, col); else mb.quadW(a, b, c, d, col);
  }
  M.falso = R.mesh(mb);
  // torpedo (envuelve al kart)
  mb = new MB(); mb.cyl(TR(0, 0.9, -0.2, PI / 2, 0, 0), 1.05, 1.05, 2.6, 16, 0x3a3f4a, false, true);
  mb.sph(TR(0, 0.9, 1.1, 0, 0, 0, 1, 1, 1.3), 1.05, 16, 10, 0x3a3f4a, false, 0.5);
  mb.cyl(TR(0, 0.9, -1.55, PI / 2, 0, 0), 0.7, 1.05, 0.2, 16, 0xe8302a, false);
  for (let i = 0; i < 4; i++) mb.box(TR(0, 0.9, -1.3, 0, 0, i * PI / 2 + PI / 4), 0.08, 3.0, 0.8, 0xe8302a);
  eye(mb, 0.45, 1.35, 1.75, 0.22); eye(mb, -0.45, 1.35, 1.75, 0.22);
  mb.box(TR(0, 0.55, 2.05, 0.3), 0.9, 0.08, 0.1, 0x1a1a1a);
  M.torpedo = R.mesh(mb);
  // caracola (onda)
  mb = new MB(); mb.lit = 0; mb.torus(null, 1, 0.08, 28, 4, 0xfff0c0); M.ring = R.mesh(mb);
  // sombra (disco)
  mb = new MB(); mb.lit = 0; { const n = 16; const c0 = mb.v(0, 0, 0, 0, 1, 0, [0, 0, 0, 0]); for (let i = 0; i <= n; i++) { const a = -i / n * TAU; mb.v(Math.cos(a), 0, Math.sin(a), 0, 1, 0, [0, 0, 0, 0]); } for (let i = 0; i < n; i++) mb.i.push(c0, c0 + 1 + i, c0 + 2 + i); }
  M.shadow = R.mesh(mb);
  // dron de rescate
  mb = new MB(); mb.box(TR(0, 0, 0), 0.9, 0.3, 0.9, [0xffffff, 0xe8e8f0, 0x9aa0aa]); mb.lit = 0; mb.sph(TR(0, -0.1, 0.46), 0.1, 6, 4, 0x3af0ff); mb.lit = 255;
  for (const [x, z] of [[0.6, 0.6], [-0.6, 0.6], [0.6, -0.6], [-0.6, -0.6]]) { limb(mb, [0, 0, 0], [x, 0.1, z], 0.04, 0x4a4f5a); mb.cyl(TR(x, 0.15, z), 0.38, 0.38, 0.02, 12, 0xc8d8e8); }
  limb(mb, [0, -0.15, 0], [0, -1.2, 0], 0.02, 0x3a3a3a); mb.torus(TR(0, -1.25, 0, PI / 2, 0, 0), 0.12, 0.03, 8, 4, 0x8a8a8a);
  M.dron = R.mesh(mb);
  // cohete de salida (semaforo luz)
  mb = new MB(); mb.lit = 0; mb.sph(null, 0.5, 10, 8, 0xffffff); M.light = R.mesh(mb);
  return M;
}
