// ===== CIEN MAREAS — datos =====
// RDATA (100 rondas del documento de diseño) se inyecta antes de este archivo.
const ARENA_W = 30, ARENA_H = 18;

// Enemigos: vida/daño en el barrio 1 (escala +20 % vida y +8 % daño por barrio)
const ETYPES = {
  arrastrado: { n: 'Arrastrado', hp: 18, dmg: 8, r: 0.42, spd: 1.5, col: '#4fb3a9', col2: '#1d5f63' },
  corredor: { n: 'Corredor', hp: 12, dmg: 7, r: 0.36, spd: 2.3, col: '#e0a34a', col2: '#7a4a1a' },
  pua: { n: 'Púa', hp: 18, dmg: 8, r: 0.42, spd: 1.2, col: '#c06bd6', col2: '#4d2160' },
  blindado: { n: 'Blindado', hp: 42, dmg: 12, r: 0.62, spd: 1.1, col: '#8fa3b3', col2: '#38485a', elite: true },
  hinchado: { n: 'Hinchado', hp: 24, dmg: 16, r: 0.56, spd: 1.3, col: '#8ad14f', col2: '#3c6a1c' },
  nodriza: { n: 'Nodriza', hp: 30, dmg: 5, r: 0.52, spd: 1.2, col: '#f08fb4', col2: '#7a2d50' },
  topo: { n: 'Topo', hp: 26, dmg: 12, r: 0.46, spd: 2.6, col: '#b98a5e', col2: '#5a3a1e' },
  remolcador: { n: 'Remolcador', hp: 32, dmg: 7, r: 0.5, spd: 1.2, col: '#6f8fe0', col2: '#263d80' },
  medusa: { n: 'Medusa', hp: 16, dmg: 8, r: 0.46, spd: 1.5, col: '#9ad8ff', col2: '#3a7fb0' },
  lapa: { n: 'Lapa', hp: 8, dmg: 4, r: 0.27, spd: 2.9, col: '#d9d27a', col2: '#6a6420' },
  mazo: { n: 'Mazo', hp: 60, dmg: 18, r: 0.78, spd: 1.1, col: '#d0674a', col2: '#5e2414', elite: true },
  saltador: { n: 'Saltador', hp: 24, dmg: 10, r: 0.46, spd: 1.6, col: '#5fd68a', col2: '#1f6a3a' },
  fantasma: { n: 'Fantasma', hp: 23, dmg: 10, r: 0.42, spd: 2.0, col: '#c8d4ff', col2: '#5a64a0' },
  vigia: { n: 'Vigía', hp: 22, dmg: 15, r: 0.42, spd: 1.0, col: '#ff6b6b', col2: '#6a1c1c' },
  reflector: { n: 'Reflector', hp: 38, dmg: 10, r: 0.58, spd: 1.0, col: '#e8f0f6', col2: '#5b7386', elite: true },
};
const ENAME = {
  arrastrado: 'arrastrado', corredor: 'corredor', 'púa': 'pua', pua: 'pua', blindado: 'blindado', hinchado: 'hinchado', nodriza: 'nodriza', topo: 'topo',
  remolcador: 'remolcador', medusa: 'medusa', lapa: 'lapa', mazo: 'mazo', saltador: 'saltador', fantasma: 'fantasma', 'vigía': 'vigia', vigia: 'vigia', reflector: 'reflector'
};
function parseWho(s) {
  const out = [];
  for (const part of s.split('·')) {
    const m = part.trim().match(/^(\d+)\s+(.+)$/); if (!m) continue;
    let w = m[2].toLowerCase().trim();
    let k = ENAME[w] || ENAME[w.replace(/es$/, '')] || ENAME[w.replace(/s$/, '')];
    if (!k) for (const key in ENAME) if (w.startsWith(key)) { k = ENAME[key]; break; }
    if (k) out.push([k, +m[1]]);
  }
  return out;
}

const BARRIOS = [
  { n: 'El espigón', floor: '#2b4a5c', floor2: '#345a6e', deco: 'planks', wood: '#6b4a32', acc: '#5ef0d0', water: '#0d2a3d', haz: 'circles' },
  { n: 'El mercado sumergido', floor: '#2f4f4a', floor2: '#3a6058', deco: 'tiles', wood: '#7a5436', acc: '#ffcf5a', water: '#0b2a2e', haz: 'lanes' },
  { n: 'La estación', floor: '#3b3f52', floor2: '#474c63', deco: 'rails', wood: '#5d4a3a', acc: '#ff9a5a', water: '#15192a', haz: 'trains' },
  { n: 'Las salinas', floor: '#5a6a78', floor2: '#6b7d8c', deco: 'salt', wood: '#8a7a6a', acc: '#ffffff', water: '#24323f', haz: 'circles' },
  { n: 'El astillero', floor: '#4a3d36', floor2: '#5a4a40', deco: 'plates', wood: '#8a5a3a', acc: '#ffb347', water: '#1c1512', haz: 'lanes' },
  { n: 'El acuario', floor: '#123a52', floor2: '#184a68', deco: 'glass', wood: '#2f6a80', acc: '#7af0ff', water: '#061826', haz: 'dark' },
  { n: 'Las azoteas', floor: '#5a4048', floor2: '#6a4c56', deco: 'roof', wood: '#7a5a4a', acc: '#ffd27a', water: '#1d1420', haz: 'wind' },
  { n: 'La central', floor: '#2d3340', floor2: '#373e4e', deco: 'grid', wood: '#4a5060', acc: '#8af7ff', water: '#0d1018', haz: 'lanes' },
  { n: 'El rompeolas', floor: '#38505a', floor2: '#44606c', deco: 'blocks', wood: '#6a6a6a', acc: '#b0f0ff', water: '#0a1e28', haz: 'trains' },
  { n: 'El faro', floor: '#2a2d44', floor2: '#34385a', deco: 'spiral', wood: '#6a5a8a', acc: '#ffe27a', water: '#0a0b1a', haz: 'circles' },
];

// Mejoras fijas A / B
const FIXED = {
  'Potencia': { k: 'dmg', v: 0.05, d: '+5 % de daño con todas tus armas y estelas.' },
  'Mecanismo': { k: 'rate', v: 0.05, d: '+5 % de cadencia del arpón.' },
  'Luz intensa': { k: 'trailDmg', v: 0.12, d: '+12 % de daño de la estela.' },
  'Puntería': { k: 'crit', v: 3, d: '+3 puntos de probabilidad de crítico.' },
  'Perforación': { k: 'vsHigh', v: 0.08, d: '+8 % de daño contra objetivos por encima del 50 % de vida.' },
  'Remate': { k: 'vsLow', v: 0.10, d: '+10 % de daño contra objetivos al 50 % o menos.' },
  'Cazajefes': { k: 'vsBoss', v: 0.10, d: '+10 % de daño contra élites y jefes.' },
  'Vitalidad': { k: 'maxHp', v: 8, d: '+8 de vida máxima (y te curas 8).' },
  'Zancada': { k: 'speed', v: 0.03, d: '+3 % de velocidad.' },
  'Barrera': { k: 'maxBar', v: 5, d: '+5 de barrera máxima.' },
  'Recuperación': { k: 'dashRe', v: -0.15, d: 'Cada carga de impulso tarda 0,15 s menos.' },
  'Blindaje': { k: 'armor', v: 0.03, d: '−3 % de daño recibido.' },
  'Dinamo': { k: 'barRegen', v: 1, d: '+1 de regeneración de barrera por segundo.' },
  'Fósforo': { k: 'trailDur', v: 0.25, d: 'La estela dura 0,25 s más.' },
};

const WEAPONS = {
  'Gaviota': { ico: '🕊️' }, 'Abanico': { ico: '🔱' }, 'Boyas mina': { ico: '⚓' }
};

// Objetivos (rondas OBJETIVO): tipo y parámetros
const OBJ = {
  3: ['carry', 2, 'batería'], 7: ['zone', 12], 9: ['escort', 'bote'], 13: ['stations', 3, 3], 17: ['carry', 3, 'nevera'],
  19: ['sequence', 3, 1], 23: ['stations', 3, 2, 'palanca'], 27: ['collect', 4, 'maleta'], 29: ['escort', 'vagoneta'], 33: ['stations', 3, 2, 'aspa'],
  37: ['stations', 1, 2.5, 'campana'], 39: ['carry', 6, 'saco'], 43: ['stations', 3, 2.5, 'fuga'], 47: ['carry', 1, 'lente'], 49: ['stations', 5, 1.5, 'amarra'],
  53: ['stations', 4, 2, 'depósito'], 57: ['stations', 3, 2.5, 'cierre'], 59: ['sequence', 3, 1, 'válvula'], 63: ['stations', 2, 3, 'transmisor'], 67: ['collect', 5, 'bandera', true],
  69: ['zone', 18], 73: ['stations', 6, 1, 'borne'], 77: ['collect', 12, 'energía'], 79: ['escort', 'ascensor'], 83: ['escort', 'farero'],
  86: ['escort', 'bote'], 89: ['stations', 6, 2, 'fogata'], 93: ['sequence', 4, 2], 97: ['carry', 1, 'caja'], 99: ['zone', 24, true],
};

// Jefes y minijefes: forma, color, ataques por fase (inicio / 65 % / 30 %) y piezas destructibles
const BOSSES = {
  5: { col: '#c98a4a', r: 1.1, shape: 'brute', spd: 1.5, ph: [['cone'], ['cone', 'chain'], ['cone2']] },
  10: { col: '#d9b45a', r: 1.3, shape: 'bell', spd: 0, ph: [['ring'], ['ring', 'echo'], ['ringfull', 'echo']], weak3: true, pillars: 4 },
  15: { col: '#b0603a', r: 1.05, shape: 'brute', spd: 1.6, ph: [['mark', 'fan'], ['lanes', 'fan'], ['lanes', 'fan']], parts30: { n: 2, hp: 4, fx: 'stun' } },
  20: { col: '#5fb7a8', r: 1.3, shape: 'queen', spd: 0.6, ph: [['brine'], ['brine'], ['brinerot']], parts65: { n: 2, hp: 8, fx: 'heal' } },
  25: { col: '#4a4a6a', r: 1.0, shape: 'brute', spd: 1.8, ph: [['rect'], ['rect', 'fan'], ['rect2']], front: 0.5 },
  30: { col: '#2d2d3a', r: 1.4, shape: 'train', spd: 7, ph: [['orbit'], ['orbit', 'rails'], ['orbit', 'rails']], stopWeak: true },
  35: { col: '#e6eef2', r: 1.05, shape: 'queen', spd: 1.2, ph: [['cross'], ['crossrot'], ['crossrot', 'burst']] },
  40: { col: '#ffcf5a', r: 1.5, shape: 'sun', spd: 0, ph: [['beam'], ['beam', 'burst'], ['beam', 'pulse']], parts0: { n: 3, hp: 6, fx: 'shield25' }, pillars: 4 },
  45: { col: '#d08a3a', r: 1.2, shape: 'crane', spd: 0.8, ph: [['hook'], ['hook', 'slam'], ['hook2']] },
  50: { col: '#5a6a7a', r: 1.7, shape: 'levi', spd: 0.5, ph: [['fan', 'slam'], ['tilt', 'fan'], ['flame', 'fan']], parts0: { n: 2, hp: 12, fx: 'block' } },
  55: { col: '#3a2a5a', r: 1.3, shape: 'manta', spd: 3.2, ph: [['zigzag'], ['shadows'], ['drops']], parts0: { n: 2, hp: 7, fx: 'block' } },
  60: { col: '#8a3a5a', r: 1.6, shape: 'eye', spd: 0, ph: [['eyebeam', 'burst'], ['eyebeam', 'dark'], ['eyebeam', 'burst']] },
  65: { col: '#5ac0e0', r: 1.0, shape: 'brute', spd: 2.4, ph: [['blades'], ['blades2'], ['dive', 'blades2']] },
  70: { col: '#8ad0f0', r: 1.4, shape: 'king', spd: 1.5, ph: [['fan5'], ['tornado', 'fan5'], ['suck', 'fan5']], parts0: { n: 3, hp: 8, fx: 'blade' } },
  75: { col: '#f0e05a', r: 1.05, shape: 'brute', spd: 1.2, ph: [['cables'], ['cables3'], ['gloves', 'cables']] },
  80: { col: '#8af7ff', r: 1.6, shape: 'dynamo', spd: 0, ph: [['arms'], ['arms', 'burst'], ['rings3']] },
  85: { col: '#6a4a3a', r: 1.2, shape: 'brute', spd: 1.3, ph: [['chains'], ['chains', 'lanes3'], ['spin', 'lanes3']] },
  90: { col: '#6a7a8a', r: 1.8, shape: 'wall', spd: 0, ph: [['gates'], ['gates', 'waves'], ['heart']], parts0: { n: 3, hp: 10, fx: 'gate' } },
  95: { col: '#ffcf5a', r: 0.5, shape: 'mirror', spd: 0, ph: [['copy'], ['copy', 'copydash'], ['copy', 'copydash', 'decoys']] },
  100: { col: '#5ef0d0', r: 1.8, shape: 'heart', spd: 0, ph: [['anchors'], ['mimic', 'ring'], ['ring', 'sweep2']], parts0: { n: 3, hp: 15, fx: 'anchor' } },
};
const MINI_HP = [936, 1500, 2268, 3045, 4032, 4995, 6120, 7260, 8820, 10530];
const BOSS_HP = [1512, 2310, 3240, 4410, 6240, 7668, 9600, 11220, 13320, 16965];

const TIPS = [
  'El impulso te hace invulnerable 0,22 s: atraviesa proyectiles y enemigos.',
  'La estela del impulso daña y frena un 35 %. Ignora las placas de los blindados.',
  'Toca a un enemigo para fijarlo. Toca el suelo para volver al apuntado automático.',
  'La barrera se regenera tras 5 s sin recibir golpes.',
  'Cada 5 rondas hay taller: recuperas vida y se guarda la partida.',
  'Los avisos brillan antes de cada ataque: aprende a leerlos.',
  'Los módulos C se guardan: solo 4 pueden estar activos a la vez.',
];

// Preparar rondas: tipo, barrio, oleadas y textos
const ROUNDS = RDATA.map(r => {
  const b = Math.floor((r.n - 1) / 10);
  const o = { n: r.n, b, name: r.name, type: r.type, dur: r.dur, goal: r.goal, tac: r.tac, reto: r.reto, choose: r.choose, hdr: r.hdr, waves: [], opts: {} };
  const pz = (r.hdr.match(/\+(\d+) PIEZAS/) || [])[1]; o.piezas = pz ? +pz : 30 + 5 * b;
  const cz = (r.choose.match(/\+(\d+) PIEZAS/) || [])[1]; if (cz) o.piezas = +cz;
  r.waves.forEach((w, i) => {
    let t = 0;
    const m = w.t.match(/^(\d+) S/); if (m) t = +m[1];
    else if (/65/.test(w.t)) t = 0.65; else if (/30/.test(w.t)) t = 0.30; else t = 1;
    o.waves.push({ t, tag: w.t, who: parseWho(w.who), txt: w.who, d: w.d });
  });
  for (const k of ['A', 'B', 'C']) {
    const s = r.opts[k] || ''; const ws = s.split(' '); let i = 1;
    while (i < ws.length && !/^[A-ZÁÉÍÓÚÑ¿¡]/.test(ws[i])) i++;
    o.opts[k] = { name: ws.slice(0, i).join(' '), d: ws.slice(i).join(' ') };
  }
  o.kind = r.n === 5 ? 'weapon' : r.n === 100 ? 'legacy' : r.n === 99 ? 'perk' : (r.type === 'JEFE' || r.type === 'MINIJEFE') ? 'special' : 'normal';
  o.boss = r.type === 'JEFE' || r.type === 'MINIJEFE';
  if (o.boss) o.bhp = r.type === 'JEFE' ? BOSS_HP[b] : MINI_HP[b];
  o.obj = OBJ[r.n] || null;
  o.rc = retoCode(r.n, r.reto, o);
  return o;
});

// Reto: se comprueba de forma genérica cuando es posible
function retoCode(n, t, o) {
  let m;
  if ((m = t.match(/antes del segundo (\d+)/))) return { k: 'time', v: +m[1], txt: t };
  if ((m = t.match(/Acaba con (\d+) enemigos usando una sola estela/))) return { k: 'trailkills', v: +m[1], txt: t };
  if (/sin recibir daño|sin perder vida|barrera intacta|Evita perder vida/.test(t)) return { k: 'nohp', txt: t };
  if ((m = t.match(/Evita todos los golpes de (\w+)/))) return { k: 'nodmgfrom', v: ENAME[m[1]] || 'corredor', txt: t };
  if ((m = t.match(/No recibas ningún proyectil de (\w+)/))) return { k: 'nodmgfrom', v: ENAME[m[1]] || 'pua', txt: t };
  if (/sin que sus proyectiles te alcancen/.test(t)) return { k: 'nodmgfrom', v: 'pua', txt: t };
  if ((m = t.match(/Derrota a (\d+) blindados desde atrás/))) return { k: 'backkills', v: +m[1], txt: t };
  if ((m = t.match(/Provoca (\d+) bajas con explosiones enemigas/))) return { k: 'boomkills', v: +m[1], txt: t };
  if ((m = t.match(/Derriba a (\d+) reflectores con estelas/))) return { k: 'trailtype', v: +m[1], t: 'reflector', txt: t };
  if ((m = t.match(/Abate a (\d+) topos/))) return { k: 'killtype', v: +m[1], t: 'topo', txt: t };
  if ((m = t.match(/Revela a (\d+) fantasmas con un mismo impulso/))) return { k: 'reveal', v: +m[1], txt: t };
  if ((m = t.match(/Haz que (\d+) saltadores aterricen sobre estelas/))) return { k: 'landtrail', v: +m[1], txt: t };
  if ((m = t.match(/Derrota a (\d+) mazos mientras estén de rodillas/))) return { k: 'mazostun', v: +m[1], txt: t };
  if (/Acaba sin tocar ningún círculo de explosión/.test(t)) return { k: 'nodmgfrom', v: 'hinchado', txt: t };
  if ((m = t.match(/Pasa menos de (\d+) s en total dentro de charcos/))) return { k: 'puddle', v: +m[1], txt: t };
  if (/mitad de la vida/.test(t)) return { k: 'hp50', txt: t };
  if ((m = t.match(/sin perder más de (\d+) de vida/))) return { k: 'hploss', v: +m[1], txt: t };
  if (/sin usar más de (\d+) impulsos/.test(t)) return { k: 'dashes', v: +t.match(/más de (\d+) impulsos/)[1], txt: t };
  if (/sin gastar ningún impulso/.test(t)) return { k: 'dashes', v: 0, txt: 'Gana la ronda sin usar el impulso.' };
  if (/Vence sin activar ninguna resurrección/.test(t)) return { k: 'norevive', txt: t };
  // retos que dependen de piezas del escenario: versión equivalente
  if (o.boss) return { k: 'nohitboss', txt: 'Derrota al jefe sin perder más de la mitad de tu vida.' };
  if (o.type === 'RESISTENCIA') return { k: 'hploss', v: 25, txt: 'Resiste sin perder más de 25 de vida.' };
  if (o.type === 'OBJETIVO') return { k: 'time', v: Math.round(o.dur * 0.8), txt: 'Completa el objetivo antes del segundo ' + Math.round(o.dur * 0.8) + '.' };
  return { k: 'hploss', v: 20, txt: 'Limpia la ronda sin perder más de 20 de vida.' };
}
