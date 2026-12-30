# -*- coding: utf-8 -*-
"""Servidor de la Canasta en familia (solo libreria estandar de Python).

Salas en memoria con codigo de 4 letras. Los navegadores reciben los cambios por
"long polling" (GET /api/state espera hasta que cambie algo).
"""
import copy
import json
import os
import re
import secrets
import sys
import threading
import time
import traceback
from http.server import ThreadingHTTPServer, BaseHTTPRequestHandler
from urllib.parse import urlparse, parse_qs, unquote

import canasta

BASE = os.path.dirname(os.path.abspath(__file__))
STATIC = os.path.join(BASE, 'static')
TYPES = {'.html': 'text/html; charset=utf-8', '.js': 'application/javascript; charset=utf-8',
         '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png',
         '.ico': 'image/x-icon', '.json': 'application/json', '.webmanifest': 'application/manifest+json'}
CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ'
POLL_TIMEOUT = 25
ROOM_TTL = 24 * 3600
ROOMS = {}
ROOMS_LOCK = threading.Lock()
OPTION_VALUES = {'close': (1, 2), 'draw': (1, 2), 'target': (2000, 3000, 5000),
                 'frozen': (True, False), 'hand': (11, 13, 15), 'nocan': (True, False)}


def clean(s, maxlen):
    s = re.sub(r'\s+', ' ', str(s or '')).strip()
    s = ''.join(ch for ch in s if ch.isprintable())
    return s[:maxlen]


def err(msg, **extra):
    d = {'ok': False, 'error': msg}
    d.update(extra)
    return d


class Room:
    def __init__(self, code, nplayers):
        self.code = code
        self.cond = threading.Condition()
        self.version = 1
        self.seats = [None] * nplayers
        self.host = None
        self.opt = dict(canasta.DEFAULTS)
        self.opt.pop('maxwild', None)
        self.game = None
        self.log = []
        self.touched = time.time()

    def bump(self):
        self.version += 1
        self.touched = time.time()
        self.cond.notify_all()

    def say(self, text):
        self.log.append({'k': 'g', 't': text})
        if len(self.log) > 300:
            del self.log[:100]

    def seat_of(self, token):
        if not token:
            return None
        for i, s in enumerate(self.seats):
            if s and s['token'] == token:
                return i
        return None

    def view(self, token):
        me = self.seat_of(token)
        now = time.time()
        return {
            'code': self.code,
            'status': 'game' if self.game else 'lobby',
            'n': len(self.seats),
            'seats': [None if s is None else {'name': s['name'], 'online': now - s['seen'] < 40}
                      for s in self.seats],
            'me': me,
            'host': self.seat_of(self.host),
            'opt': self.opt,
            'log': self.log[-80:],
            'game': self.game.view(me) if (self.game is not None and me is not None) else None,
        }

    # ------------------------------------------------------------ acciones
    def act(self, me, token, t, d):
        G = canasta.GameError
        is_host = token == self.host
        name = self.seats[me]['name']
        if t == 'chat':
            text = clean(d.get('text'), 140)
            if not text:
                return False
            self.log.append({'k': 'c', 'w': name, 't': text})
            return True
        if t == 'ping':
            return False
        if self.game is None:
            return self._lobby(me, is_host, name, t, d)
        g = self.game
        if t == 'draw':
            g.draw(me)
        elif t == 'take':
            g.take(me, d.get('groups'))
        elif t == 'meld':
            g.meld(me, d.get('groups'), d.get('discard'))
        elif t == 'next':
            if not g.hand_over or g.game_over or d.get('hand') != g.hand_no:
                return False
            g.next_hand()
        elif t == 'newgame':
            if not g.game_over:
                return False
            g.new_game()
            self.say('%s empieza otra partida.' % name)
        elif t == 'lobby':
            if not is_host:
                raise G('Solo el anfitrión puede terminar la partida.')
            self.game = None
            self.say('%s ha terminado la partida y vuelve a la sala.' % name)
        else:
            raise G('Acción no válida.')
        return True

    def _lobby(self, me, is_host, name, t, d):
        G = canasta.GameError
        if t == 'leave':
            self.seats[me] = None
            self.say('%s sale de la sala.' % name)
            if is_host:
                self.host = next((s['token'] for s in self.seats if s), None)
            return True
        if t == 'seat':
            try:
                i = int(d.get('seat'))
            except (TypeError, ValueError):
                raise G('Sitio no válido.')
            if not 0 <= i < len(self.seats) or self.seats[i] is not None:
                raise G('Ese sitio está ocupado.')
            self.seats[i], self.seats[me] = self.seats[me], None
            return True
        if not is_host:
            raise G('Eso solo lo puede hacer el anfitrión.')
        if t == 'kick':
            try:
                i = int(d.get('seat'))
            except (TypeError, ValueError):
                raise G('Sitio no válido.')
            if not 0 <= i < len(self.seats) or self.seats[i] is None or i == me:
                raise G('Sitio no válido.')
            self.say('%s ha sacado a %s de la sala.' % (name, self.seats[i]['name']))
            self.seats[i] = None
            return True
        if t == 'options':
            if 'players' in d:
                try:
                    n = int(d['players'])
                except (TypeError, ValueError):
                    raise G('Número de jugadores no válido.')
                if n not in canasta.PLAYERS:
                    raise G('Se juega con 2, 3, 4, 6 u 8 jugadores.')
                sat = [s for s in self.seats if s]
                if len(sat) > n:
                    raise G('Ya hay %d personas en la sala.' % len(sat))
                if n != len(self.seats):
                    self.seats = sat + [None] * (n - len(sat))
            for k, allowed in OPTION_VALUES.items():
                if k in d:
                    v = d[k]
                    if isinstance(allowed[0], bool):
                        v = bool(v)
                    else:
                        try:
                            v = int(v)
                        except (TypeError, ValueError):
                            raise G('Opción no válida.')
                    if v not in allowed:
                        raise G('Opción no válida.')
                    self.opt[k] = v
            return True
        if t == 'start':
            if any(s is None for s in self.seats):
                raise G('Faltan jugadores por sentarse.')
            self.game = canasta.Game([s['name'] for s in self.seats], self.opt, log=self.log)
            return True
        raise G('Acción no válida.')


# ---------------------------------------------------------------- API
def cleanup():
    now = time.time()
    for code in [c for c, r in ROOMS.items() if now - r.touched > ROOM_TTL]:
        del ROOMS[code]


def new_token():
    return secrets.token_urlsafe(16)


def api_create(d):
    name = clean(d.get('name'), 16)
    if not name:
        return err('Escribe tu nombre.')
    try:
        n = int(d.get('players', 4))
    except (TypeError, ValueError):
        n = 4
    if n not in canasta.PLAYERS:
        return err('Se juega con 2, 3, 4, 6 u 8 jugadores.')
    with ROOMS_LOCK:
        cleanup()
        while True:
            code = ''.join(secrets.choice(CODE_CHARS) for _ in range(4))
            if code not in ROOMS:
                break
        room = Room(code, n)
        ROOMS[code] = room
    token = new_token()
    with room.cond:
        room.seats[0] = {'name': name, 'token': token, 'seen': time.time()}
        room.host = token
        room.say('%s ha creado la sala.' % name)
        room.bump()
        return {'ok': True, 'room': code, 'token': token, 'v': room.version, 'state': room.view(token)}


def api_join(d):
    code = clean(d.get('room'), 8).upper()
    name = clean(d.get('name'), 16)
    if not name:
        return err('Escribe tu nombre.')
    room = ROOMS.get(code)
    if room is None:
        return err('No hay ninguna sala con ese código.')
    with room.cond:
        for s in room.seats:
            if s and s['name'].casefold() == name.casefold():
                s['seen'] = time.time()
                room.bump()
                return {'ok': True, 'room': code, 'token': s['token'], 'v': room.version,
                        'state': room.view(s['token'])}
        if room.game is not None:
            return err('La partida ya ha empezado. Si estabas jugando, entra con el mismo nombre.')
        free = [i for i, s in enumerate(room.seats) if s is None]
        if not free:
            return err('La sala está llena.')
        token = new_token()
        room.seats[free[0]] = {'name': name, 'token': token, 'seen': time.time()}
        room.say('%s entra en la sala.' % name)
        room.bump()
        return {'ok': True, 'room': code, 'token': token, 'v': room.version, 'state': room.view(token)}


def api_action(d):
    room = ROOMS.get(clean(d.get('room'), 8).upper())
    if room is None:
        return err('Esta sala ya no existe (puede que el servidor se haya reiniciado).', gone=True)
    token = str(d.get('token') or '')
    with room.cond:
        me = room.seat_of(token)
        if me is None:
            return err('Ya no estás en esta sala.', gone=True)
        room.seats[me]['seen'] = time.time()
        backup = copy.deepcopy(room.game, {id(room.log): room.log}) if room.game else None
        try:
            changed = room.act(me, token, str(d.get('type') or ''), d)
        except canasta.GameError as e:
            if backup is not None:
                room.game = backup
            return err(str(e), v=room.version, state=room.view(token))
        except Exception:
            traceback.print_exc()
            if backup is not None:
                room.game = backup
            return err('Error inesperado del servidor. Prueba otra vez.', v=room.version,
                       state=room.view(token))
        if changed:
            room.bump()
        return {'ok': True, 'v': room.version, 'state': room.view(token)}


def api_state(q):
    room = ROOMS.get(clean(q.get('room', [''])[0], 8).upper())
    if room is None:
        return err('Esta sala ya no existe (puede que el servidor se haya reiniciado).', gone=True)
    token = q.get('token', [''])[0]
    try:
        v = int(q.get('v', ['0'])[0])
    except ValueError:
        v = 0
    with room.cond:
        me = room.seat_of(token)
        if me is None:
            return err('Ya no estás en esta sala.', gone=True)
        room.seats[me]['seen'] = time.time()
        room.touched = time.time()
        room.cond.wait_for(lambda: room.version != v, timeout=POLL_TIMEOUT)
        me = room.seat_of(token)
        if me is None:
            return err('Te han sacado de la sala.', gone=True)
        room.seats[me]['seen'] = time.time()
        return {'ok': True, 'v': room.version, 'state': room.view(token)}


# ---------------------------------------------------------------- HTTP
class Handler(BaseHTTPRequestHandler):
    protocol_version = 'HTTP/1.1'
    server_version = 'Canasta'

    def log_message(self, fmt, *args):
        pass

    def _send(self, code, body, ctype='application/json; charset=utf-8'):
        if isinstance(body, (dict, list)):
            body = json.dumps(body, ensure_ascii=False, separators=(',', ':')).encode('utf-8')
        elif isinstance(body, str):
            body = body.encode('utf-8')
        self.send_response(code)
        self.send_header('Content-Type', ctype)
        self.send_header('Content-Length', str(len(body)))
        self.send_header('Cache-Control', 'no-cache')
        self.send_header('X-Content-Type-Options', 'nosniff')
        self.end_headers()
        if self.command != 'HEAD':
            self.wfile.write(body)

    def do_HEAD(self):
        self.do_GET()

    def do_GET(self):
        u = urlparse(self.path)
        if u.path == '/api/info':
            return self._send(200, {'ok': True, 'rooms': len(ROOMS)})
        if u.path == '/api/state':
            try:
                res = api_state(parse_qs(u.query))
            except Exception:
                traceback.print_exc()
                res = err('Error inesperado del servidor.')
            return self._send(200, res)
        return self._static(unquote(u.path))

    def do_POST(self):
        u = urlparse(self.path)
        routes = {'/api/create': api_create, '/api/join': api_join, '/api/action': api_action}
        fn = routes.get(u.path)
        if fn is None:
            return self._send(404, err('No encontrado.'))
        try:
            length = int(self.headers.get('Content-Length') or 0)
            if length > 65536:
                return self._send(413, err('Petición demasiado grande.'))
            data = json.loads(self.rfile.read(length) or b'{}')
            if not isinstance(data, dict):
                raise ValueError
        except (ValueError, UnicodeDecodeError):
            return self._send(400, err('Petición no válida.'))
        try:
            res = fn(data)
        except Exception:
            traceback.print_exc()
            res = err('Error inesperado del servidor.')
        self._send(200, res)

    def _static(self, path):
        if path in ('', '/'):
            path = '/index.html'
        full = os.path.normpath(os.path.join(STATIC, path.lstrip('/')))
        if not full.startswith(STATIC + os.sep) or not os.path.isfile(full):
            return self._send(404, 'No encontrado', 'text/plain; charset=utf-8')
        with open(full, 'rb') as f:
            body = f.read()
        ext = os.path.splitext(full)[1].lower()
        self._send(200, body, TYPES.get(ext, 'application/octet-stream'))


class Server(ThreadingHTTPServer):
    def handle_error(self, request, client_address):
        # un móvil que cierra la pestaña a mitad de una espera no es un error
        if isinstance(sys.exc_info()[1], (ConnectionError, TimeoutError)):
            return
        super().handle_error(request, client_address)


def main():
    port = int(os.environ.get('PORT', '8000'))
    srv = Server(('0.0.0.0', port), Handler)
    srv.daemon_threads = True
    print('Canasta en familia escuchando en el puerto %d' % port, flush=True)
    srv.serve_forever()


if __name__ == '__main__':
    main()
