# -*- coding: utf-8 -*-
"""Pruebas del motor: reglas concretas + miles de manos jugadas por bots."""
import random
import sys

import canasta as C
from canasta import Game, GameError, rank, is_wild, is_black3, is_red3


def card(r, s='S', deck=0):
    if r == 'JK':
        return deck * C.DECK + 52
    return deck * C.DECK + C.SUITS.index(s) * 13 + C.RANKS.index(r)


def check_total(g):
    cs = g.total_cards()
    assert sorted(cs) == list(range(C.DECK * g.ndecks)), 'se han perdido o duplicado cartas'


def bare(n=4, **opt):
    g = Game(['P%d' % i for i in range(n)], opt)
    return g


def test_basics():
    for n, decks in ((2, 2), (3, 2), (4, 2), (6, 3), (8, 4)):
        g = bare(n)
        assert g.ndecks == decks
        assert all(len(h) == 13 for h in g.hands), [len(h) for h in g.hands]
        assert len(g.pile) >= 7 and g.hidden == 6
        assert not any(is_red3(c) for h in g.hands for c in h)
        check_total(g)
    assert C.points(card('JK')) == 50 and C.points(card('2')) == 20 and C.points(card('A')) == 20
    assert C.points(card('K')) == 10 and C.points(card('8')) == 10 and C.points(card('7')) == 5
    assert C.points(card('3', 'S')) == 5 and is_red3(card('3', 'H')) and is_black3(card('3', 'C'))
    assert sum(1 for c in range(C.DECK * 4) if rank(c) == 'JK') == 8
    g = bare()
    for sc, need in ((-10, 15), (0, 50), (1495, 50), (1500, 90), (2995, 90), (3000, 120)):
        g.scores[0] = sc
        assert g.min_meld(0) == need


def setup(g, p, hand, pile, melds=None, phase='draw'):
    """Coloca una situacion concreta (las cartas sobrantes van al mazo)."""
    used = set(hand) | set(pile)
    for m in (melds or {}).values():
        used |= set(m)
    g.hands = [[] for _ in range(g.n)]
    g.hands[p] = list(hand)
    g.pile = list(pile)
    g.hidden = 0
    g.melds = [dict() for _ in g.sides]
    if melds:
        g.melds[g.side_of[p]] = {r: list(cs) for r, cs in melds.items()}
    g.red3 = [[] for _ in g.sides]
    g.oculta = [set() for _ in g.sides]
    g.hand_over = False
    g.stock = [c for c in range(C.DECK * g.ndecks) if c not in used]
    g.turn, g.phase = p, phase
    g.melded_at_start = bool(melds)


def raises(fn, text=''):
    try:
        fn()
    except GameError as e:
        assert text.lower() in str(e).lower(), (text, str(e))
        return
    raise AssertionError('debia fallar: ' + text)


def test_pile_needs_pair():
    g = bare(4)
    Q = lambda s, d=0: card('Q', s, d)
    # sin bajar: pareja + carta de arriba = 30 puntos < 50
    setup(g, 0, [Q('S'), Q('H'), card('5'), card('6'), card('9')], [card('4'), Q('D')])
    raises(lambda: g.take(0, [{'cards': [Q('D'), Q('S'), Q('H')]}]), '50 puntos')
    # con un joker extra llega a 80
    setup(g, 0, [Q('S'), Q('H'), card('JK'), card('6'), card('9')], [card('4'), Q('D')])
    g.take(0, [{'cards': [Q('D'), Q('S'), Q('H'), card('JK')]}])
    assert g.phase == 'play' and len(g.melds[0]['Q']) == 4 and card('4') in g.hands[0]
    check_total(g)
    # ya bajados: aun asi hace falta pareja natural (regla de casa)
    setup(g, 0, [Q('S'), card('2'), card('6'), card('9')], [card('4'), Q('D')],
          melds={'Q': [Q('C'), Q('S', 1), Q('H', 1)]})
    raises(lambda: g.take(0, [{'cards': [Q('D'), Q('S'), card('2')]}]), 'pareja')
    raises(lambda: g.take(0, []), 'pareja')
    # el compañero no necesita los 50: con la pareja basta
    setup(g, 0, [Q('S'), Q('H'), card('6'), card('9')], [card('4'), Q('D')],
          melds={'7': [card('7'), card('7', 'H'), card('7', 'D')]})
    g.take(0, [{'cards': [Q('D'), Q('S'), Q('H')]}])
    assert len(g.melds[0]['Q']) == 3
    # 3 negro encima: bloqueado
    setup(g, 0, [card('3', 'C'), card('3', 'S', 1), card('6')], [card('4'), card('3', 'S')])
    raises(lambda: g.take(0, [{'cards': [card('3', 'S'), card('3', 'C'), card('3', 'S', 1)]}]),
           'bloqueado')


def test_classic_pile():
    g = bare(4, frozen=False)
    Q = lambda s, d=0: card('Q', s, d)
    setup(g, 0, [Q('S'), card('2'), card('6'), card('9')], [card('4'), Q('D')],
          melds={'7': [card('7'), card('7', 'H'), card('7', 'D')]})
    g.take(0, [{'cards': [Q('D'), Q('S'), card('2')]}])
    assert len(g.melds[0]['Q']) == 3
    setup(g, 0, [card('6'), card('9'), card('10')], [card('4'), Q('D')],
          melds={'Q': [Q('C'), Q('S', 1), Q('H', 1)]})
    g.take(0, [])
    assert len(g.melds[0]['Q']) == 4


def test_meld_rules():
    g = bare(4)
    K = lambda s, d=0: card('K', s, d)
    hand = [K('S'), K('H'), K('D'), card('9'), card('9', 'H'), card('5')]
    setup(g, 0, hand, [card('4')], phase='play')
    raises(lambda: g.meld(0, [{'cards': [K('S'), K('H'), K('D')]}]), '50 puntos')
    raises(lambda: g.meld(0, [{'cards': [K('S'), card('9'), K('D')]}]), 'un solo número')
    # canasta limpia no admite comodines
    nat = [K('S'), K('H'), K('D'), K('C'), K('S', 1), K('H', 1), K('D', 1)]
    setup(g, 0, [card('2'), card('5'), card('6'), card('8')], [card('4')], melds={'K': nat}, phase='play')
    raises(lambda: g.meld(0, [{'cards': [card('2')], 'to': 'K'}]), 'canasta limpia')
    # maximo 3 comodines
    setup(g, 0, [card('2'), card('2', 'H'), card('JK'), card('JK', 'S', 1), card('6'), card('8')],
          [card('4')], melds={'K': [K('S'), K('H')] + [K('D')]}, phase='play')
    raises(lambda: g.meld(0, [{'cards': [card('2'), card('2', 'H'), card('JK'), card('JK', 'S', 1)],
                               'to': 'K'}]), 'como mucho 3')
    # no puedes quedarte con 1 carta sin poder cerrar
    setup(g, 0, [K('C'), card('8')], [card('4')], melds={'K': [K('S'), K('H'), K('D')]},
          phase='play')
    raises(lambda: g.meld(0, [{'cards': [K('C')], 'to': 'K'}]), 'al menos 2')
    # cerrar sin canasta: no
    raises(lambda: g.meld(0, [{'cards': [K('C')], 'to': 'K'}], card('8')), 'canasta')
    # descartar normal
    g.meld(0, [], card('8'))
    assert g.turn == 1 and g.pile[-1] == card('8')
    check_total(g)


def test_going_out_and_score():
    g = bare(4)
    K = lambda s, d=0: card('K', s, d)
    canasta = [K('S'), K('H'), K('D'), K('C'), K('S', 1), K('H', 1)]
    # para cerrar hay que dejar siempre una carta en el pozo
    setup(g, 0, [K('D', 1)], [card('4')], melds={'K': canasta}, phase='play')
    raises(lambda: g.meld(0, [{'cards': [K('D', 1)], 'to': 'K'}]), 'pozo')
    Q = lambda s, d=0: card('Q', s, d)
    setup(g, 0, [Q('S'), Q('H')], [Q('D')], melds={'K': canasta + [K('D', 1)]})
    raises(lambda: g.take(0, [{'cards': [Q('D'), Q('S'), Q('H')]}]), 'pozo')
    setup(g, 0, [K('D', 1), card('9')], [card('4')], melds={'K': canasta}, phase='play')
    g.hands[1] = [card('JK')]  # rival con un joker en la mano: -50
    g.stock.remove(card('JK'))
    g.melds[1] = {'7': [card('7', 'S', 1), card('7', 'H', 1), card('7', 'D', 1)]}  # sin canasta: -15
    for c in g.melds[1]['7']:
        g.stock.remove(c)
    g.red3[0] = [card('3', 'H')]
    g.stock.remove(card('3', 'H'))
    g.meld(0, [{'cards': [K('D', 1)], 'to': 'K'}], card('9'))
    assert g.hand_over
    r = g.result['sides']
    # 500 limpia + 70 cartas + 100 cierre + 100 tres rojo
    assert r[0]['total'] == 500 + 70 + 100 + 100, r[0]
    assert r[1]['total'] == -50 - 15, r[1]
    check_total(g)
    g.next_hand()
    assert not g.hand_over and g.hand_no == 2


def test_oculta():
    g = bare(4)
    F = lambda s, d=0: card('4', s, d)
    four7 = [F('S'), F('H'), F('D'), F('C'), F('S', 1), F('H', 1), F('D', 1)]   # 35 puntos
    # oculta de cartas normales: sale aunque no llegue a los 50 puntos
    setup(g, 0, four7 + [card('9'), card('K')], [card('5')], phase='play')
    g.meld(0, [{'cards': four7}])
    assert g.oculta[0] == {'4'} and len(g.melds[0]['4']) == 7
    assert g.view(0)['sides'][0]['melds'][0]['oculta']
    check_total(g)
    # con un mono dentro no es oculta (y entonces si pide los puntos de salida)
    six = four7[:6] + [card('2')]
    setup(g, 0, six + [card('9'), card('K')], [card('5')], phase='play')
    g.scores[0] = 1500
    raises(lambda: g.meld(0, [{'cards': six}]), '90 puntos')
    g.scores[0] = 0
    # monos: menos de 7 no se pueden bajar solos
    W = [card('2', s, d) for d in (0, 1) for s in C.SUITS] + [card('JK', deck=d) for d in (0, 1)]
    setup(g, 0, W[:6] + [card('9'), card('K')], [card('5')], phase='play')
    raises(lambda: g.meld(0, [{'cards': W[:6]}]), 'de golpe')
    # oculta de monos
    setup(g, 0, W[:7] + [card('9'), card('K')], [card('5')], phase='play')
    g.meld(0, [{'cards': W[:7]}])
    assert g.oculta[0] == {'W'} and g.view(0)['sides'][0]['canastas'] == 1
    check_total(g)
    # se le pueden añadir mas monos
    g.hands[0].append(W[7])
    g.stock.remove(W[7])
    g.meld(0, [{'cards': [W[7]]}])
    assert len(g.melds[0]['W']) == 8
    # puntos: oculta de monos 2000 + oculta normal 1000 + cierre
    K = lambda s, d=0: card('K', s, d)
    kings = [K('S'), K('H'), K('D'), K('C'), K('S', 1), K('H', 1), K('D', 1)]
    setup(g, 0, W[:7] + kings + [card('9')], [card('5')], phase='play')
    g.meld(0, [{'cards': W[:7]}, {'cards': kings}], card('9'))
    assert g.hand_over
    r = g.result['sides'][0]
    assert r['mon'] == 1 and r['oc'] == 1 and r['nat'] == 0 and r['mix'] == 0, r
    wild_pts = sum(C.points(c) for c in W[:7])
    assert r['total'] == 2000 + 1000 + wild_pts + 70 + 200, r   # cierra de golpe: 200
    # una canasta que se va completando poco a poco no es oculta
    g = bare(4)
    setup(g, 0, kings[3:] + [card('9'), card('8')], [card('5')], melds={'K': kings[:3]},
          phase='play')
    g.meld(0, [{'cards': kings[3:], 'to': 'K'}])
    assert not g.oculta[0]
    # con la carta del pozo tampoco es oculta
    setup(g, 0, kings[:6] + [card('9'), card('8')], [card('5'), K('C', 1)])
    g.take(0, [{'cards': kings[:6] + [K('C', 1)]}])
    assert not g.oculta[0] and len(g.melds[0]['K']) == 7


def test_refill():
    g = bare(4)
    setup(g, 0, [card('9'), card('K')], [card('4'), card('5'), card('6'), card('7')])
    keep = list(g.stock)
    g.stock = []
    g.hands[1] = keep          # para no perder cartas en la cuenta
    g.draw(0)
    assert not g.hand_over and g.phase == 'play'
    assert g.pile == [card('7')] and len(g.stock) == 2 and len(g.hands[0]) == 3
    check_total(g)
    # como mucho 3 barajadas por mano
    g = bare(4)
    setup(g, 0, [card('9'), card('K')], [card('4'), card('5'), card('6'), card('7')])
    g.hands[1] = list(g.stock)
    g.stock = []
    g.refills = 3
    g.draw(0)
    assert g.hand_over
    # sin cartas en el pozo para barajar: se acaba la mano
    g = bare(4)
    setup(g, 0, [card('9'), card('K')], [card('7')])
    g.hands[1] = list(g.stock)
    g.stock = []
    g.draw(0)
    assert g.hand_over


# ---------------------------------------------------------------- bots
def bot_turn(g, p, rnd):
    side = g.side_of[p]
    top = g.pile[-1] if g.pile else None
    if top is not None and not is_wild(top) and not is_black3(top):
        r = rank(top)
        nat = [c for c in g.hands[p] if not is_wild(c) and rank(c) == r]
        if len(nat) >= 2:
            grp = [top] + nat[:2]
            wild = [c for c in g.hands[p] if is_wild(c)]
            if not g.melds[side] and wild:
                grp.append(wild[0])
            try:
                g.take(p, [{'cards': grp}])
            except GameError:
                pass
    if g.hand_over:
        return
    if g.phase == 'draw':
        g.draw(p)
        if g.hand_over:
            return
    # bajar lo que se pueda
    by = {}
    for c in g.hands[p]:
        if not is_wild(c) and not is_black3(c):
            by.setdefault(rank(c), []).append(c)
    groups = []
    for r, cs in by.items():
        if r in g.melds[side]:
            groups.append({'cards': cs, 'to': r})
        elif len(cs) >= 3:
            groups.append({'cards': cs})
    wilds = [c for c in g.hands[p] if is_wild(c)]
    if wilds and g.melds[side] and rnd.random() < 0.5:
        for r, cs in g.melds[side].items():
            if r != '3' and not (len(cs) >= 7 and C._is_natural(cs)) and sum(map(is_wild, cs)) < 3:
                groups.append({'cards': [wilds[0]], 'to': r})
                break
    if groups:
        for k in range(len(groups), 0, -1):
            try:
                g.meld(p, groups[:k])
                break
            except GameError:
                continue
    if g.hand_over:
        return
    hand = list(g.hands[p])
    rnd.shuffle(hand)
    hand.sort(key=lambda c: is_wild(c))
    for c in hand:
        try:
            g.meld(p, [], c)
            return
        except GameError:
            continue
    raise AssertionError('el bot no puede descartar: %r' % [C.label(c) for c in g.hands[p]])


def test_bots(games=75):
    rnd = random.Random(7)
    outs = hands = 0
    for gi in range(games):
        n = (2, 3, 4, 6, 8)[gi % 5]
        g = Game(['B%d' % i for i in range(n)], {'target': 3000})
        guard = 0
        while not g.game_over:
            while not g.hand_over:
                bot_turn(g, g.turn, rnd)
                check_total(g)
                guard += 1
                assert guard < 20000
            hands += 1
            outs += g.result['went_out'] is not None
            if not g.game_over:
                g.next_hand()
        v = g.view(0)
        assert v['game_over'] and v['winners']
    print('  %d partidas, %d manos, %d cerradas por un jugador' % (games, hands, outs))
    assert outs > 0


if __name__ == '__main__':
    for name, fn in list(globals().items()):
        if name.startswith('test_') and callable(fn):
            fn()
            print('OK', name)
    print('Todo bien')
    sys.exit(0)
