# -*- coding: utf-8 -*-
"""Reglas de la Canasta (como se juega en casa) para 2, 3, 4, 6 u 8 jugadores.

Con 4, 6 u 8 jugadores se juega por parejas (2, 3 o 4); una baraja por pareja
(con 2 o 3 jugadores sueltos, 2 barajas). Cada baraja: 52 cartas + 2 jokers.
Carta = entero: baraja * 54 + k, con k < 52 carta normal y k = 52, 53 jokers.
"""
import random

_rng = random.SystemRandom()

RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K']
SUITS = ['S', 'H', 'D', 'C']  # picas, corazones, diamantes, treboles
SYM = {'S': '\u2660', 'H': '\u2665', 'D': '\u2666', 'C': '\u2663'}
DECK = 54
ORDER = ['4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A', '2', 'JK', '3', 'W']
ORDER_IDX = {r: i for i, r in enumerate(ORDER)}
PLURAL = {'A': 'ases', '3': 'treses', '4': 'cuatros', '5': 'cincos', '6': 'seises',
          '7': 'sietes', '8': 'ochos', '9': 'nueves', '10': 'dieces', 'J': 'jotas',
          'Q': 'reinas', 'K': 'reyes', 'W': 'monos'}
# 'W' es la canasta de monos (solo comodines). Una "oculta" es una canasta que se baja entera de
# golpe desde la mano: de cartas normales (sin monos) vale 1000 y de monos 2000.
OCULTA = 1000
MONOS = 2000
MAX_REFILLS = 3   # veces que se puede barajar el pozo como mazo nuevo en una mano
PLAYERS = (2, 3, 4, 6, 8)
DECKS = {2: 2, 3: 2, 4: 2, 6: 3, 8: 4}
PILE_HIDDEN = 6   # cartas tapadas debajo de la primera carta del pozo
DEFAULTS = {'close': 1, 'draw': 1, 'target': 5000, 'frozen': True, 'maxwild': 3, 'hand': 13,
            'nocan': True}


class GameError(Exception):
    """Jugada no permitida (el mensaje se ensena al jugador)."""


# ---------------------------------------------------------------- cartas
def _k(c):
    return c % DECK


def rank(c):
    k = _k(c)
    return 'JK' if k >= 52 else RANKS[k % 13]


def suit(c):
    k = _k(c)
    return None if k >= 52 else SUITS[k // 13]


def is_wild(c):
    return rank(c) in ('JK', '2')


def is_red3(c):
    return rank(c) == '3' and suit(c) in ('H', 'D')


def is_black3(c):
    return rank(c) == '3' and suit(c) in ('S', 'C')


def points(c):
    r = rank(c)
    if r == 'JK':
        return 50
    if r in ('2', 'A'):
        return 20
    if r in ('8', '9', '10', 'J', 'Q', 'K'):
        return 10
    if r == '3':
        return 100 if is_red3(c) else 5
    return 5


def label(c):
    return 'un joker' if rank(c) == 'JK' else rank(c) + SYM[suit(c)]


def sort_key(c):
    s = suit(c)
    return (ORDER_IDX[rank(c)], SUITS.index(s) if s else 9, c)


def card_obj(c):
    return {'id': c, 'r': rank(c), 's': suit(c)}


def _groups(raw):
    """Valida el formato de una lista de combinaciones enviada por el cliente."""
    if raw is None:
        return []
    if not isinstance(raw, list) or len(raw) > 20:
        raise GameError('Jugada no válida.')
    out = []
    for g in raw:
        if not isinstance(g, dict):
            raise GameError('Jugada no válida.')
        cards = g.get('cards')
        if not isinstance(cards, list) or not cards or len(cards) > 60:
            raise GameError('Hay una combinación vacía.')
        try:
            cards = [int(c) for c in cards]
        except (TypeError, ValueError):
            raise GameError('Jugada no válida.')
        if len(set(cards)) != len(cards) or any(c < 0 or c >= DECK * 4 for c in cards):
            raise GameError('Jugada no válida.')
        to = g.get('to')
        if to not in RANKS:
            to = None
        out.append((cards, to))
    return out


def _canastas(melds):
    return sum(1 for cs in melds.values() if len(cs) >= 7)


def _is_natural(cs):
    return not any(is_wild(c) for c in cs)


# ---------------------------------------------------------------- partida
class Game:
    def __init__(self, names, options=None, log=None):
        self.names = list(names)
        self.n = len(self.names)
        if self.n not in PLAYERS:
            raise GameError('Se juega con 2, 3, 4, 6 u 8 jugadores.')
        self.opt = dict(DEFAULTS)
        if options:
            self.opt.update({k: v for k, v in options.items() if k in DEFAULTS})
        self.ndecks = DECKS[self.n]
        if self.n >= 4:   # por parejas: el compañero se sienta enfrente
            half = self.n // 2
            self.sides = [[i, i + half] for i in range(half)]
        else:
            self.sides = [[i] for i in range(self.n)]
        self.side_of = {p: s for s, ps in enumerate(self.sides) for p in ps}
        self.log = log if log is not None else []
        self.dealer = _rng.randrange(self.n)
        self.new_game(rotate=False)

    # ------------------------------------------------------------ utilidades
    def _say(self, text):
        self.log.append({'k': 'g', 't': text})
        if len(self.log) > 300:
            del self.log[:100]

    def min_meld(self, side):
        sc = self.scores[side]
        if sc < 0:
            return 15
        if sc < 1500:
            return 50
        if sc < 3000:
            return 90
        return 120

    def pile_wild(self):
        """Hay un comodín (o 3 rojo) a la vista dentro del pozo."""
        return any(is_wild(c) or is_red3(c) for c in self.pile[self.hidden:])

    def is_frozen(self, side):
        return bool(self.opt['frozen']) or not self.melds[side] or self.pile_wild()

    def _close_msg(self):
        k = self.opt['close']
        return 'Para cerrar hace falta %d canasta%s.' % (k, '' if k == 1 else 's')

    def _check_turn(self, p, phase):
        if self.game_over or self.hand_over:
            raise GameError('La mano ha terminado.')
        if p != self.turn:
            raise GameError('No es tu turno.')
        if phase == 'draw' and self.phase != 'draw':
            raise GameError('Ya has robado en este turno.')
        if phase == 'play' and self.phase != 'play':
            raise GameError('Primero roba del mazo o coge el pozo.')

    # ------------------------------------------------------------ manos
    def new_game(self, rotate=True):
        self.scores = [0] * len(self.sides)
        self.history = []
        self.game_over = False
        self.winners = []
        self.hand_no = 0
        if rotate:
            self.dealer = (self.dealer + 1) % self.n
        self.result = None
        self._deal()

    def next_hand(self):
        if not self.hand_over or self.game_over:
            raise GameError('La mano no ha terminado.')
        self.dealer = (self.dealer + 1) % self.n
        self._deal()

    def _deal(self):
        self.hand_no += 1
        deck = list(range(DECK * self.ndecks))
        _rng.shuffle(deck)
        self.stock = deck
        self.pile = []
        self.hands = [[] for _ in range(self.n)]
        self.melds = [dict() for _ in self.sides]
        self.red3 = [[] for _ in self.sides]
        self.oculta = [set() for _ in self.sides]
        self.refills = 0
        self.hand_over = False
        prev = getattr(self, 'result', None)
        self.prev = {'hand_no': self.hand_no - 1, 'result': prev} if prev else None
        self.result = None
        self.last_drawn = []
        self.last_from = None
        for _ in range(int(self.opt['hand'])):
            for p in range(self.n):
                self.hands[p].append(self.stock.pop())
        self._say('Mano %d. Reparte %s.' % (self.hand_no, self.names[self.dealer]))
        for i in range(self.n):
            self._extract_red3((self.dealer + 1 + i) % self.n)
        # pozo: 6 cartas tapadas y una descubierta encima
        for _ in range(PILE_HIDDEN):
            self.pile.append(self.stock.pop())
        self.hidden = PILE_HIDDEN
        while True:
            c = self.stock.pop()
            self.pile.append(c)
            if not (is_wild(c) or is_red3(c)):
                break
        self.turn = (self.dealer + 1) % self.n
        self.phase = 'draw'
        self.melded_at_start = False

    def _extract_red3(self, p):
        side = self.side_of[p]
        while True:
            reds = [c for c in self.hands[p] if is_red3(c)]
            if not reds:
                return
            for c in reds:
                self.hands[p].remove(c)
                self.red3[side].append(c)
                self._say('%s pone un 3 rojo (%s).' % (self.names[p], label(c)))
                if self.stock:
                    self.hands[p].append(self.stock.pop())

    def _next_turn(self):
        self.turn = (self.turn + 1) % self.n
        self.phase = 'draw'
        self.last_drawn = []
        self.last_from = None
        self.melded_at_start = bool(self.melds[self.side_of[self.turn]])

    # ------------------------------------------------------------ combinaciones
    def _simulate(self, side, available, groups):
        """Aplica las combinaciones sobre una copia. Devuelve (melds, usadas, puntos, rangos)."""
        avail = list(available)
        new = {r: list(cs) for r, cs in self.melds[side].items()}
        used = []
        touched = []
        for cards, to in groups:
            for c in cards:
                if c not in avail:
                    raise GameError('Esa carta no está en tu mano.')
                avail.remove(c)
            if any(is_red3(c) for c in cards):
                raise GameError('Los treses rojos no se bajan en combinaciones.')
            nats = [c for c in cards if not is_wild(c)]
            rs = {rank(c) for c in nats}
            if len(rs) > 1:
                raise GameError('Cada combinación tiene que ser de un solo número.')
            if rs:
                r = rs.pop()
                if to is not None and to != r:
                    raise GameError('Esas cartas no van en esa combinación.')
            elif to is None:
                r = 'W'   # monos solos: canasta de monos
            elif to in new:
                r = to
            else:
                raise GameError('Los comodines tienen que ir con cartas naturales.')
            if r == '3' and any(is_wild(c) for c in cards):
                raise GameError('Los treses negros no se pueden bajar con comodines.')
            before = new.get(r)
            if (before and len(before) >= 7 and _is_natural(before)
                    and any(is_wild(c) for c in cards)):
                raise GameError('A una canasta limpia no se le pueden poner comodines.')
            new.setdefault(r, []).extend(cards)
            used.extend(cards)
            if r not in touched:
                touched.append(r)
        for r in touched:
            cs = new[r]
            if r == 'W':
                if len(cs) < 7:
                    raise GameError('Los monos solos solo se bajan de golpe, 7 o más (oculta de '
                                    'monos). Si no, tienen que ir con cartas normales.')
                continue
            w = sum(1 for c in cs if is_wild(c))
            if len(cs) < 3:
                raise GameError('Una combinación necesita al menos 3 cartas (%s).' % PLURAL[r])
            if len(cs) - w < 2:
                raise GameError('Una combinación necesita al menos 2 cartas naturales.')
            if w > self.opt['maxwild']:
                raise GameError('Como mucho %d comodines por combinación.' % self.opt['maxwild'])
        return new, used, sum(points(c) for c in used), touched

    def _after_check(self, new, touched, hand_after, discarding):
        can_close = _canastas(new) >= self.opt['close']
        if '3' in touched and hand_after != 0:
            raise GameError('Los treses negros solo se pueden bajar para cerrar.')
        if hand_after == 0 and not can_close:
            raise GameError(self._close_msg())
        if hand_after == 0 and not discarding:   # regla de casa: se cierra siempre descartando
            raise GameError('Para cerrar tienes que dejar una carta en el pozo: quédate con una '
                            'y descártala.')
        if not discarding and hand_after == 1 and not can_close:
            raise GameError('Tienes que quedarte con al menos 2 cartas (una para descartar) '
                            'hasta que podáis cerrar.')

    def _describe(self, side, old, new, touched, ocultas=()):
        parts, news = [], []
        for r in touched:
            k = len(new[r]) - len(old.get(r, []))
            if r in old:
                parts.append('%d a los %s' % (k, PLURAL[r]))
            else:
                parts.append('%d %s' % (k, PLURAL[r]))
            if r in ocultas:
                news.append('¡Oculta de %s! (%s puntos)'
                            % (PLURAL[r], '2.000' if r == 'W' else '1.000'))
            elif len(new[r]) >= 7 and len(old.get(r, [])) < 7:
                news.append('¡Canasta %s de %s!' % ('limpia' if _is_natural(new[r]) else 'sucia',
                                                    PLURAL[r]))
        return ', '.join(parts), news

    @staticmethod
    def _new_ocultas(old, new, top=None):
        """Canastas nuevas bajadas enteras de golpe desde la mano (sin la carta del pozo):
        de cartas normales sin monos, o de monos."""
        out = []
        for r, cs in new.items():
            if r in old or len(cs) < 7 or (top is not None and top in cs):
                continue
            if r == 'W' or _is_natural(cs):
                out.append(r)
        return out

    # ------------------------------------------------------------ acciones
    def _refill(self):
        """Mazo vacío: se deja la carta de arriba del pozo y el resto se baraja como mazo nuevo."""
        if self.stock:
            return True
        if len(self.pile) < 2 or self.refills >= MAX_REFILLS:
            return False
        rest = self.pile[:-1]
        _rng.shuffle(rest)
        self.stock = rest
        self.pile = self.pile[-1:]
        self.hidden = 0
        self.refills += 1
        self._say('Se ha acabado el mazo: se barajan %d cartas del pozo y se sigue (%d de %d).'
                  % (len(rest), self.refills, MAX_REFILLS))
        return True

    def _empty_msg(self):
        if self.refills >= MAX_REFILLS:
            return 'Se ha acabado el mazo por %sª vez: se acaba la mano.' % (MAX_REFILLS + 1)
        return 'Se ha acabado el mazo y no quedan cartas en el pozo para barajar.'

    def draw(self, p):
        self._check_turn(p, 'draw')
        side = self.side_of[p]
        if not self._refill():
            self._say(self._empty_msg())
            self._end_hand(None)
            return
        drawn, ended = [], False
        for _ in range(self.opt['draw']):
            if not self._refill():
                break
            c = self.stock.pop()
            while c is not None and is_red3(c):
                self.red3[side].append(c)
                self._say('%s roba un 3 rojo (%s).' % (self.names[p], label(c)))
                c = self.stock.pop() if self._refill() else None
            if c is None:
                ended = True
                break
            self.hands[p].append(c)
            drawn.append(c)
        self.last_drawn = drawn
        self.last_from = 'stock'
        if ended:
            self._say(self._empty_msg())
            self._end_hand(None)
            return
        self.phase = 'play'
        self._say('%s roba del mazo.' % self.names[p])

    def take(self, p, raw_groups):
        self._check_turn(p, 'draw')
        side = self.side_of[p]
        if not self.pile:
            raise GameError('El pozo está vacío.')
        top = self.pile[-1]
        if is_black3(top):
            raise GameError('Hay un 3 negro encima: el pozo está bloqueado.')
        if is_wild(top):
            raise GameError('Con un comodín encima no se puede coger el pozo.')
        r = rank(top)
        groups = _groups(raw_groups)
        with_top = [i for i, (cs, _) in enumerate(groups) if top in cs]
        if len(with_top) > 1:
            raise GameError('Jugada no válida.')
        if not with_top:
            groups.append(([top], r))
        hand_r = [c for cs, _ in groups for c in cs
                  if c != top and not is_wild(c) and rank(c) == r]
        top_cards = groups[with_top[0]][0] if with_top else [top]
        if r not in self.melds[side] and not hand_r and len(top_cards) == 1:
            raise GameError('Para coger el pozo elige en tu mano las cartas que van con el %s.'
                            % label(top))
        if self.is_frozen(side) and len(hand_r) < 2:
            if self.opt['frozen']:
                raise GameError('Para llevarte el pozo necesitas una pareja de %s '
                                '(sin comodines) en la mano.' % PLURAL[r])
            raise GameError('El pozo está congelado: necesitas una pareja de %s '
                            '(sin comodines) en la mano.' % PLURAL[r])
        old = self.melds[side]
        new, used, pts, touched = self._simulate(side, self.hands[p] + [top], groups)
        ocultas = self._new_ocultas(old, new, top)
        if not old and not ocultas:   # con una oculta se sale sin contar puntos
            need = self.min_meld(side)
            if pts < need:
                raise GameError('Para bajar por primera vez necesitas %d puntos (llevas %d '
                                'contando el %s del pozo).' % (need, pts, label(top)))
        rest = self.pile[:-1]
        rest_hand = [c for c in rest if not is_red3(c)]
        hand_after = len(self.hands[p]) - (len(used) - 1) + len(rest_hand)
        self._after_check(new, touched, hand_after, False)
        # -- aplicar
        for c in used:
            if c != top:
                self.hands[p].remove(c)
        self.melds[side] = new
        self.oculta[side].update(ocultas)
        self.pile = []
        self.hidden = 0
        for c in rest:
            if is_red3(c):
                self.red3[side].append(c)
        self.hands[p].extend(rest_hand)
        self.last_drawn = list(rest_hand)
        self.last_from = 'pile'
        self.phase = 'play'
        desc, news = self._describe(side, old, new, touched, ocultas)
        self._say('%s coge el pozo (%d carta%s) y baja %s.'
                  % (self.names[p], len(rest) + 1, '' if not rest else 's', desc))
        for t in news:
            self._say(t)
        if hand_after == 0:
            self._end_hand(p)

    def meld(self, p, raw_groups, discard=None):
        self._check_turn(p, 'play')
        side = self.side_of[p]
        groups = _groups(raw_groups)
        if discard is not None:
            try:
                discard = int(discard)
            except (TypeError, ValueError):
                raise GameError('Jugada no válida.')
        if not groups and discard is None:
            raise GameError('No has elegido ninguna carta.')
        old = self.melds[side]
        ocultas = []
        if groups:
            new, used, pts, touched = self._simulate(side, self.hands[p], groups)
            ocultas = self._new_ocultas(old, new)
            if not old and not ocultas:   # con una oculta se sale sin contar puntos
                need = self.min_meld(side)
                if pts < need:
                    raise GameError('Para bajar por primera vez necesitas %d puntos (llevas %d).'
                                    % (need, pts))
        else:
            new, used, touched = old, [], []
        remaining = list(self.hands[p])
        for c in used:
            remaining.remove(c)
        if discard is not None:
            if discard not in remaining:
                raise GameError('Esa carta no está en tu mano.')
            remaining.remove(discard)
        self._after_check(new, touched, len(remaining), discard is not None)
        # -- aplicar
        self.hands[p] = remaining
        self.melds[side] = new
        self.oculta[side].update(ocultas)
        if groups:
            desc, news = self._describe(side, old, new, touched, ocultas)
            self._say('%s baja %s.' % (self.names[p], desc))
            for t in news:
                self._say(t)
        if discard is not None:
            self.pile.append(discard)
            extra = ''
            if is_wild(discard):
                extra = ' El pozo queda congelado.'
            elif is_black3(discard):
                extra = ' El pozo queda bloqueado.'
            self._say('%s descarta %s.%s' % (self.names[p], label(discard), extra))
        if not remaining:
            self._end_hand(p)
        elif discard is not None:
            self._next_turn()

    # ------------------------------------------------------------ puntuacion
    def _end_hand(self, went_out):
        self.hand_over = True
        self.phase = 'end'
        concealed = went_out is not None and not self.melded_at_start
        if went_out is not None:
            self._say('%s cierra%s.' % (self.names[went_out],
                                         ' de golpe (sin haber bajado antes)' if concealed else ''))
        rows = []
        for s, ps in enumerate(self.sides):
            melds = self.melds[s]
            hid = self.oculta[s]
            cans = [(r, cs) for r, cs in melds.items() if len(cs) >= 7]
            mon = sum(1 for r, _ in cans if r == 'W' and r in hid)
            oc = sum(1 for r, _ in cans if r != 'W' and r in hid)
            nat = sum(1 for r, cs in cans if r not in hid and _is_natural(cs))
            mix = sum(1 for r, cs in cans if r not in hid and not _is_natural(cs))
            nr = len(self.red3[s])
            red_pts = 200 * nr if nr >= 4 else 100 * nr   # los 4 (o mas) valen doble
            meld_pts = sum(points(c) for cs in melds.values() for c in cs)
            if self.opt['nocan'] and not cans:
                # regla de casa: sin ninguna canasta, todo resta (lo bajado y los 3 rojos)
                meld_pts = -meld_pts
                red_pts = -red_pts
            elif not melds:
                red_pts = -red_pts
            out_pts = 0
            if went_out is not None and self.side_of[went_out] == s:
                out_pts = 200 if concealed else 100
            hand_pts = -sum(points(c) for p in ps for c in self.hands[p])
            total = (nat * 500 + mix * 300 + oc * OCULTA + mon * MONOS
                     + red_pts + out_pts + meld_pts + hand_pts)
            self.scores[s] += total
            rows.append({'nat': nat, 'mix': mix, 'oc': oc, 'mon': mon, 'red3': nr, 'red_pts': red_pts,
                         'out_pts': out_pts, 'meld_pts': meld_pts, 'hand_pts': hand_pts,
                         'total': total, 'score': self.scores[s]})
        self.result = {'went_out': went_out, 'concealed': concealed, 'sides': rows}
        self.history.append([r['total'] for r in rows])
        best = max(self.scores)
        if best >= self.opt['target']:
            self.game_over = True
            self.winners = [s for s, sc in enumerate(self.scores) if sc == best]
            self._say('Fin de la partida.')

    # ------------------------------------------------------------ vista
    def view(self, p):
        side = self.side_of[p]
        top = self.pile[-1] if self.pile else None
        sides = []
        for s, ps in enumerate(self.sides):
            melds = sorted(self.melds[s].items(), key=lambda kv: ORDER_IDX[kv[0]])
            sides.append({
                'players': ps,
                'melds': [{'r': r, 'cards': [card_obj(c) for c in sorted(cs, key=sort_key)],
                           'canasta': len(cs) >= 7, 'natural': _is_natural(cs),
                           'oculta': r in self.oculta[s]}
                          for r, cs in melds],
                'red3': [card_obj(c) for c in self.red3[s]],
                'score': self.scores[s],
                'min': self.min_meld(s),
                'melded': bool(self.melds[s]),
                'canastas': _canastas(self.melds[s]),
            })
        return {
            'n': self.n, 'me': p, 'my_side': side, 'names': self.names,
            'turn': self.turn, 'phase': self.phase, 'dealer': self.dealer,
            'hand_no': self.hand_no,
            'counts': [len(h) for h in self.hands],
            'hand': [card_obj(c) for c in sorted(self.hands[p], key=sort_key)],
            'stock': len(self.stock),
            'refills_left': MAX_REFILLS - self.refills,
            'decks': self.ndecks,
            'pile': {'count': len(self.pile), 'top': card_obj(top) if top is not None else None,
                     'hidden': self.hidden,
                     'wild': self.pile_wild(), 'frozen': self.is_frozen(side),
                     'blocked': top is not None and (is_black3(top) or is_wild(top))},
            'sides': sides,
            'opt': self.opt,
            'last_drawn': self.last_drawn if p == self.turn else [],
            'last_from': getattr(self, 'last_from', None) if p == self.turn else None,
            'hand_over': self.hand_over, 'result': self.result, 'prev': self.prev,
            'game_over': self.game_over, 'winners': self.winners,
            'history': self.history,
        }

    def total_cards(self):
        cs = list(self.stock) + list(self.pile)
        for h in self.hands:
            cs += h
        for m in self.melds:
            for v in m.values():
                cs += v
        for r in self.red3:
            cs += r
        return cs
