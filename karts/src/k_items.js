// ===== objetos: reparto por posicion, uso y proyectiles =====
const ITEMS_SYS = {
  cool: { avispon: 0, rayo: 0 },
  roll(k) {
    const G = GAME; if (G.itemsMode === 'none' || G.mode === 'tt') return null;
    if (G.itemsMode === 'locos') return pick(ITEM_CRAZY.filter(i => this.allowed(i, k)));
    const n = G.karts.length; const p = n > 1 ? (k.place - 1) / (n - 1) : 0;
    const f = p * 4, a = Math.floor(f), b = Math.min(4, a + 1), t = f - a;
    let tot = 0; const w = [];
    for (const id in ITEM_TABLE) { if (!this.allowed(id, k)) continue; const col = ITEM_TABLE[id]; const v = lerp(col[a], col[b], t); if (v > 0) { w.push([id, v]); tot += v; } }
    let r = Math.random() * tot; for (const [id, v] of w) { r -= v; if (r <= 0) return id; } return 'medusa';
  },
  allowed(id, k) {
    const G = GAME;
    if ((id === 'avispon' || id === 'rayo') && (this.cool[id] > G.time || G.projs.some(p => p.type === 'avispon'))) return false;
    if (k.place === 1 && (id === 'torpedo' || id === 'supernova' || id === 'avispon' || id === 'rayo' || id === 'gigante')) return false;
    return true;
  },
  give(k) {
    if (k.item || k.roll > 0) return;
    k.rollItem = this.roll(k); if (!k.rollItem) return;
    k.roll = k.isPlayer ? 1.3 : 0.8 + Math.random() * 0.6;
    if (k.rollItem === 'avispon') this.cool.avispon = GAME.time + 18;
    if (k.rollItem === 'rayo') this.cool.rayo = GAME.time + 24;
  },
  update(k, dt) {
    if (k.roll > 0) { k.roll -= dt; if (k.roll <= 0) { k.item = k.rollItem; k.itemN = ITEMS[k.item].n || 1; k.rollItem = null; if (k.isPlayer) AU.play('got'); } }
    if (k.oroT > 0) { k.oroT -= dt; if (k.oroT <= 0 && k.item === 'oro') { k.item = null; } }
  },
  // uso; back = lanzar hacia atras
  use(k, back) {
    const id = k.item; if (!id || k.roll > 0) return false;
    const G = GAME; let consumed = true;
    const fx = Math.sin(k.yaw), fz = Math.cos(k.yaw);
    const spawn = (type, o) => { const p = Object.assign({ type, owner: k, t: 0, life: 10, x: k.x, y: k.y + 0.6, z: k.z, yaw: k.yaw, v: 0, ti: k.ti, bounces: 0, vy: 0 }, o); G.projs.push(p); return p; };
    switch (id) {
      case 'guindilla': case 'guindilla3': boost(k, 1.25, 0.45); AU.play('boost', AU.at(k.x, k.z)); break;
      case 'oro': if (!(k.oroT > 0)) k.oroT = 7.5; boost(k, 1.05, 0.45); AU.play('boost', AU.at(k.x, k.z)); consumed = false; break;
      case 'bola': case 'bola3': {
        const dir = back ? k.yaw + PI : k.yaw; const off = back ? -2 : 2.2;
        spawn('bola', { x: k.x + Math.sin(k.yaw) * off, z: k.z + Math.cos(k.yaw) * off, yaw: dir, v: back ? 30 : 52 + Math.max(0, k.speed) * 0.3, life: 9 }); AU.play('throw', AU.at(k.x, k.z)); break;
      }
      case 'misil': case 'misil3': {
        if (back) { spawn('bola', { x: k.x - fx * 2, z: k.z - fz * 2, yaw: k.yaw + PI, v: 30, life: 8 }); }
        else { const tg = G.karts.find(o => o.place === k.place - 1 && !o.finished) || null; spawn('misil', { x: k.x + fx * 2.2, z: k.z + fz * 2.2, v: 56, target: tg, life: 12 }); }
        AU.play('throw', AU.at(k.x, k.z)); break;
      }
      case 'avispon': { const lead = G.karts.find(o => o.place === 1); spawn('avispon', { y: k.y + 5, target: lead, s: k.ti, life: 30 }); AU.play('buzz'); G.banner('¡Avispón en camino!', 1.6, '#ffd23a'); break; }
      case 'medusa': case 'medusa3': case 'falso': {
        const type = id === 'falso' ? 'falso' : 'medusa';
        if (!back && k.isPlayer && k.throwFwd) { spawn(type, { x: k.x + fx * 2, z: k.z + fz * 2, vy: 7, v: 26, yaw: k.yaw, air: true, life: 60 }); }
        else spawn(type, { x: k.x - fx * 2.2, z: k.z - fz * 2.2, y: k.y + 0.1, life: 60, trap: true });
        AU.play('drop', AU.at(k.x, k.z)); break;
      }
      case 'bomba': { if (back) spawn('bomba', { x: k.x - fx * 2.2, z: k.z - fz * 2.2, life: 8, fuse: 1.6, trap: true }); else spawn('bomba', { x: k.x + fx * 2, z: k.z + fz * 2, vy: 9, v: 24 + Math.max(0, k.speed) * 0.5, air: true, life: 8, fuse: 99 }); AU.play('throw', AU.at(k.x, k.z)); break; }
      case 'tinta': for (const o of G.karts) if (o !== k && o.place < k.place) { o.inkT = 4.5; } AU.play('splat'); if (G.player.inkT > 0 && G.player !== k) UI.ink(); break;
      case 'rayo':
        for (const o of G.karts) if (o !== k && !o.starT && !o.bulletT) { o.shrinkT = 3 + 5 * (1 - (o.place - 1) / Math.max(1, G.karts.length - 1)); o.item = null; o.roll = 0; o.itemN = 0; hitKart(o, 'spin', k, true); }
        AU.play('zap'); UI.flash(); break;
      case 'supernova': k.starT = 7.5; k.shrinkT = 0; AU.play('star'); break;
      case 'torpedo': k.bulletT = 7; k.shrinkT = 0; k.drift = null; AU.play('boost'); break;
      case 'gigante': k.megaT = 8; k.shrinkT = 0; AU.play('grow', AU.at(k.x, k.z)); break;
      case 'caracola': {
        AU.play('horn', AU.at(k.x, k.z)); G.rings.push({ x: k.x, y: k.y + 0.8, z: k.z, t: 0 });
        for (const o of G.karts) if (o !== k && Math.hypot(o.x - k.x, o.z - k.z) < 11) hitKart(o, 'tumble', k);
        for (const p of G.projs) if (Math.hypot(p.x - k.x, p.z - k.z) < (p.type === 'avispon' ? 16 : 11)) { p.dead = true; puff(p.x, p.y, p.z, 0xffffff, 14); }
        break;
      }
      case 'tuercas': k.coins = Math.min(10, k.coins + 2); if (k.isPlayer) AU.play('coin'); break;
    }
    if (consumed) { k.itemN--; if (k.itemN <= 0) { k.item = null; k.itemN = 0; } }
    k.holding = false;
    return true;
  },
  // mover proyectiles y trampas
  step(dt) {
    const G = GAME, T = G.T; const o = {};
    for (const p of G.projs) {
      if (p.dead) continue; p.t += dt; p.life -= dt; if (p.life <= 0) { p.dead = true; if (p.type === 'bomba') explode(p); continue; }
      if (p.air) {
        p.x += Math.sin(p.yaw) * p.v * dt; p.z += Math.cos(p.yaw) * p.v * dt; p.vy -= 25 * dt; p.y += p.vy * dt;
        T.project(p.x, p.z, p.ti, o); p.ti = o.i; const gy = T.surfY(o.i, o.f, clamp(o.d, -T.HW, T.HW));
        if (p.y <= gy + 0.1 && p.vy < 0) { p.air = false; p.y = gy; p.trap = p.type !== 'bomba' || true; if (p.type === 'bomba') p.fuse = 1.2; if (Math.abs(o.d) > T.HW + (o.d > 0 ? T.SHL[o.i] : T.SHR[o.i]) + 1) p.dead = true; }
        continue;
      }
      if (p.type === 'bola' || p.type === 'misil') {
        if (p.type === 'misil') {
          let tx, tz; const tg = p.target;
          if (tg && !tg.dead && Math.hypot(tg.x - p.x, tg.z - p.z) < 40 && p.t > 0.3) { tx = tg.x; tz = tg.z; }
          else { const i = (p.ti + 12) % T.N; tx = T.X[i] + T.TZ[i] * T.lineD[i]; tz = T.Z[i] - T.TX[i] * T.lineD[i]; }
          const want = Math.atan2(tx - p.x, tz - p.z); p.yaw += clamp(angWrap(want - p.yaw), -5 * dt, 5 * dt);
        }
        p.x += Math.sin(p.yaw) * p.v * dt; p.z += Math.cos(p.yaw) * p.v * dt;
        T.project(p.x, p.z, p.ti, o); p.ti = o.i;
        const sh = o.d > 0 ? T.SHL[o.i] : T.SHR[o.i], wall = o.d > 0 ? T.WL[o.i] : T.WR[o.i]; const lim = T.HW + sh - 0.5;
        if (Math.abs(o.d) > lim) {
          if (wall) {
            if (p.type === 'misil') { p.dead = true; puff(p.x, p.y, p.z, 0xff8a5a, 12); continue; }
            const s = Math.sign(o.d); const lx = o.tz, lz = -o.tx; p.x -= lx * s * (Math.abs(o.d) - lim + 0.05); p.z -= lz * s * (Math.abs(o.d) - lim + 0.05);
            const fx = Math.sin(p.yaw), fz = Math.cos(p.yaw); const dn = fx * lx + fz * lz; const rx = fx - 2 * dn * lx, rz = fz - 2 * dn * lz; p.yaw = Math.atan2(rx, rz);
            p.bounces++; if (p.bounces > 5) { p.dead = true; puff(p.x, p.y, p.z, 0x9ae8ff, 10); continue; } AU.play('bounce', AU.at(p.x, p.z));
          } else if (Math.abs(o.d) > lim + 1) { p.dead = true; continue; }
        }
        p.y = T.surfY(o.i, o.f, clamp(o.d, -T.HW - 7, T.HW + 7)) + 0.55;
        if (Math.random() < 0.5) addPart(p.x, p.y, p.z, rand(-1, 1), rand(0, 1), rand(-1, 1), 0.5, 0.6, p.type === 'misil' ? 0xff7a3a : 0xbff4ff, 0.7, true);
      } else if (p.type === 'avispon') {
        const tg = p.target && !p.target.finished ? p.target : G.karts.find(k => k.place === 1);
        if (!tg) { p.dead = true; continue; } p.target = tg;
        const dp = ((tg.ti - p.s) % T.N + T.N) % T.N;
        if (dp > 45 && dp < T.N - 5 && !p.dive) { p.s = (p.s + 80 * dt) % T.N; const i = Math.floor(p.s); p.x = T.X[i]; p.z = T.Z[i]; p.y = T.Y[i] + 6 + Math.sin(p.t * 6) * 0.4; p.yaw = Math.atan2(T.TX[i], T.TZ[i]); }
        else { p.dive = true; const dx = tg.x - p.x, dz = tg.z - p.z, dy = tg.y + 0.8 - p.y; const l = Math.hypot(dx, dy, dz); const v = 45 * dt; if (l < 1.5 || p.t > 28) { explode(p, 6); continue; } p.x += dx / l * Math.min(v, l); p.z += dz / l * Math.min(v, l); p.y += dy / l * Math.min(v, l) * (l < 12 ? 1 : 0.3); p.yaw = Math.atan2(dx, dz); }
        if (Math.random() < 0.6) addPart(p.x, p.y, p.z, rand(-1, 1), rand(-1, 1), rand(-1, 1), 0.4, 0.5, 0xfff0a0, 0.8, true);
      } else if (p.type === 'bomba') {
        p.fuse -= dt; if (Math.random() < 0.7) addPart(p.x, p.y + 0.7, p.z, rand(-1, 1), rand(1, 3), rand(-1, 1), 0.3, 0.35, 0xffd25a, 1, true);
        if (p.fuse <= 0) { explode(p); continue; }
        for (const k of G.karts) if (Math.hypot(k.x - p.x, k.z - p.z) < 2.6 && (k !== p.owner || p.t > 1)) { explode(p); break; }
        continue;
      }
      // choques con karts
      if (p.dead) continue;
      for (const k of G.karts) {
        if (k.rescueT > 0) continue; if (k === p.owner && p.t < 0.6) continue;
        const rr = (k.megaT > 0 ? 2.6 : k.shrinkT > 0 ? 0.9 : 1.4) + (p.trap ? 0.1 : 0.2);
        const dx = k.x - p.x, dz = k.z - p.z; if (dx * dx + dz * dz > rr * rr || Math.abs(k.y - p.y) > 2.5) continue;
        p.dead = true;
        // objeto sujeto detras protege
        const fx = Math.sin(k.yaw), fz = Math.cos(k.yaw); const behind = (-dx * fx - dz * fz) < 0;
        if (k.holding && behind && (p.type === 'bola' || p.type === 'misil' || p.type === 'medusa')) { k.holding = false; k.itemN--; if (k.itemN <= 0) k.item = null; puff(p.x, p.y, p.z, 0xffffff, 12); AU.play('bump', AU.at(p.x, p.z)); break; }
        if (k.orbitN > 0 && (p.type === 'bola' || p.type === 'misil')) { k.itemN--; if (k.itemN <= 0) k.item = null; puff(p.x, p.y, p.z, 0xffffff, 12); break; }
        hitKart(k, p.type === 'medusa' ? 'spin' : 'tumble', p.owner);
        puff(p.x, p.y, p.z, p.type === 'medusa' ? 0xff7ad8 : p.type === 'bola' ? 0x9ae8ff : 0xff8a5a, 16);
        break;
      }
      // choques entre proyectiles y trampas
      if (!p.dead && (p.type === 'bola' || p.type === 'misil')) for (const q of G.projs) { if (q === p || q.dead || q.type === 'avispon' || q.air) continue; if (Math.hypot(q.x - p.x, q.z - p.z) < 1.4) { p.dead = q.dead = true; puff(p.x, p.y, p.z, 0xffffff, 14); if (q.type === 'bomba') explode(q); break; } }
    }
    G.projs = G.projs.filter(p => !p.dead);
  }
};
function explode(p, rad) {
  const G = GAME; p.dead = true; rad = rad || 7;
  AU.play('boom', Math.max(0.3, AU.at(p.x, p.z)));
  for (let i = 0; i < 50; i++) { const a = rand(TAU), v = rand(4, 14); addPart(p.x, p.y + 1, p.z, Math.cos(a) * v, rand(2, 12), Math.sin(a) * v, rand(0.5, 1.0), rand(1.2, 2.6), pick([0xffe05a, 0xff8a2a, 0xff5a2a, 0xffffff]), 1, true, 10); }
  for (let i = 0; i < 18; i++) addPart(p.x + rand(-2, 2), p.y + 1, p.z + rand(-2, 2), rand(-2, 2), rand(1, 4), rand(-2, 2), rand(1, 1.8), rand(2.5, 4), 0x4a4450, 0.6, false, -1);
  for (const k of G.karts) if (Math.hypot(k.x - p.x, k.z - p.z) < rad && Math.abs(k.y - p.y) < rad) hitKart(k, 'tumble', p.owner);
  if (G.player && Math.hypot(G.player.x - p.x, G.player.z - p.z) < 30) G.shake = Math.max(G.shake, 0.6);
}
function puff(x, y, z, col, n) { for (let i = 0; i < n; i++) addPart(x, y + 0.5, z, rand(-4, 4), rand(1, 5), rand(-4, 4), rand(0.3, 0.6), rand(0.5, 1.1), col, 0.9, true, 6); }
