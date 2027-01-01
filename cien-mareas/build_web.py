"""Cien mareas: construye la web instalable (PWA sin conexion, horizontal) sin dependencias externas.
Uso: python build_web.py [carpeta_salida]   (por defecto: public)"""
import base64
import hashlib
import json
import math
import os
import struct
import sys
import zlib

ROOT = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(ROOT, 'src')
OUT = os.path.join(ROOT, sys.argv[1] if len(sys.argv) > 1 else 'public')
os.makedirs(OUT, exist_ok=True)

JS_ORDER = ['m_data.js', 'm_core.js', 'm_game.js', 'm_boss.js', 'm_mods.js', 'm_draw.js', 'm_ui.js', 'm_main.js']


def read(p):
    with open(p, encoding='utf-8') as f:
        return f.read()


rounds = json.loads(read(os.path.join(ROOT, 'rounds.json')))
js = 'const RDATA = ' + json.dumps(rounds, ensure_ascii=False, separators=(',', ':')) + ';\n'
js += '\n'.join(read(os.path.join(SRC, f)) for f in JS_ORDER)
js = js.replace('</script', '<\\/script')

fonts = ''
LATIN = 'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+2000-206F,U+2074,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD'
for w in (600, 800, 900):
    p = os.path.join(ROOT, 'fonts', 'poppins-latin-%d.woff2' % w)
    p64 = os.path.join(ROOT, 'fontsb64', 'font%d.b64' % w)
    b = None
    if os.path.exists(p):
        with open(p, 'rb') as f:
            b = base64.b64encode(f.read()).decode()
    elif os.path.exists(p64):
        with open(p64, 'rb') as f:
            b = base64.b64encode(base64.b64decode(f.read())).decode()
    if b:
        fonts += "@font-face{font-family:Poppins;font-style:normal;font-weight:%d;font-display:block;src:url(data:font/woff2;base64,%s) format('woff2');unicode-range:%s}\n" % (w, b, LATIN)

head = ('<link rel="manifest" href="manifest.webmanifest">\n'
        '<link rel="apple-touch-icon" href="apple-touch-icon.png">\n'
        '<link rel="icon" href="icon-192.png">\n'
        '<meta name="apple-mobile-web-app-title" content="Cien mareas">\n'
        '<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">')
shell = read(os.path.join(SRC, 'shell.html')).replace('/*FONTS*/', fonts)
web = shell.replace('/*SCRIPTS*/', js).replace('<!--HEAD-->', head)
with open(os.path.join(OUT, 'index.html'), 'w', encoding='utf-8') as f:
    f.write(web)


# ---------- icono del faro (PNG hecho a mano, sin librerias) ----------
def png(w, h, rows):
    raw = b''.join(b'\x00' + bytes(r) for r in rows)
    def chunk(t, d):
        c = struct.pack('>I', len(d)) + t + d
        return c + struct.pack('>I', zlib.crc32(t + d) & 0xffffffff)
    return b'\x89PNG\r\n\x1a\n' + chunk(b'IHDR', struct.pack('>IIBBBBB', w, h, 8, 2, 0, 0, 0)) + chunk(b'IDAT', zlib.compress(raw, 9)) + chunk(b'IEND', b'')


def inpoly(x, y, pts):
    ins = False
    j = len(pts) - 1
    for i in range(len(pts)):
        xi, yi = pts[i]
        xj, yj = pts[j]
        if (yi > y) != (yj > y) and x < (xj - xi) * (y - yi) / (yj - yi) + xi:
            ins = not ins
        j = i
    return ins


def mix(c, d, a):
    return (c[0] + (d[0] - c[0]) * a, c[1] + (d[1] - c[1]) * a, c[2] + (d[2] - c[2]) * a)


STARS = [(0.12, 0.10), (0.27, 0.22), (0.08, 0.35), (0.40, 0.08), (0.62, 0.15), (0.85, 0.09), (0.92, 0.30), (0.20, 0.50), (0.78, 0.45), (0.55, 0.33)]
TOWER = [(0.40, 0.76), (0.44, 0.34), (0.56, 0.34), (0.60, 0.76)]
BEAM_L = [(0.5, 0.28), (-0.2, 0.10), (-0.2, 0.42)]
BEAM_R = [(0.5, 0.28), (1.2, 0.16), (1.2, 0.46)]
ROOF = [(0.41, 0.235), (0.5, 0.17), (0.59, 0.235)]


def sample(u, v):
    col = mix((7, 17, 31), (13, 51, 70), v)
    for sx, sy in STARS:
        if (u - sx) ** 2 + (v - sy) ** 2 < 0.00012:
            col = (230, 236, 255)
    if inpoly(u, v, BEAM_L) or inpoly(u, v, BEAM_R):
        col = mix(col, (255, 232, 160), 0.30)
    g = math.hypot(u - 0.5, v - 0.28)
    if g < 0.2:
        col = mix(col, (255, 240, 190), (1 - g / 0.2) ** 2 * 0.55)
    if v > 0.74:
        col = mix((14, 44, 64), (8, 26, 40), (v - 0.74) / 0.26)
        for k in range(5):
            yy = 0.78 + k * 0.045
            if abs(v - yy - 0.006 * math.sin(u * 30 + k)) < 0.004:
                col = (94, 240, 208) if k == 0 else (40, 90, 110)
    if ((u - 0.5) / 0.3) ** 2 + ((v - 0.765) / 0.05) ** 2 < 1 and v < 0.79:
        col = (34, 30, 30)
    if inpoly(u, v, TOWER):
        col = (232, 228, 220) if u < 0.5 else (200, 196, 190)
        for yb in (0.66, 0.53, 0.40):
            if yb - 0.05 < v < yb:
                col = (200, 64, 58) if u < 0.5 else (170, 50, 46)
    if 0.425 < u < 0.575 and 0.235 < v < 0.345:
        col = (46, 40, 44)
        if 0.45 < u < 0.55 and 0.25 < v < 0.33:
            col = (255, 226, 122)
    if inpoly(u, v, ROOF):
        col = (200, 64, 58)
    return col


def render(size, ss):
    rows = []
    n = size * ss
    inv = 1.0 / n
    for y in range(size):
        row = []
        for x in range(size):
            r = g = b = 0.0
            for j in range(ss):
                for i in range(ss):
                    c = sample((x * ss + i + 0.5) * inv, (y * ss + j + 0.5) * inv)
                    r += c[0]; g += c[1]; b += c[2]
            k = ss * ss
            row += [int(r / k), int(g / k), int(b / k)]
        rows.append(row)
    return rows


for name, sz, ss in (('icon-192.png', 192, 2), ('apple-touch-icon.png', 180, 2), ('icon-512.png', 512, 1)):
    with open(os.path.join(OUT, name), 'wb') as f:
        f.write(png(sz, sz, render(sz, ss)))

manifest = {
    'name': 'Cien mareas', 'short_name': 'Cien mareas', 'start_url': './', 'scope': './',
    'display': 'fullscreen', 'orientation': 'landscape', 'background_color': '#050d1c', 'theme_color': '#0b2233',
    'lang': 'es', 'icons': [
        {'src': 'icon-192.png', 'sizes': '192x192', 'type': 'image/png'},
        {'src': 'icon-512.png', 'sizes': '512x512', 'type': 'image/png'},
        {'src': 'icon-512.png', 'sizes': '512x512', 'type': 'image/png', 'purpose': 'maskable'}]}
with open(os.path.join(OUT, 'manifest.webmanifest'), 'w', encoding='utf-8') as f:
    json.dump(manifest, f, ensure_ascii=False, indent=1)

ver = hashlib.md5(web.encode('utf-8')).hexdigest()[:10]
sw = """const CACHE = 'cienmareas-%s';
const FILES = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png', './apple-touch-icon.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const req = e.request; if (req.method !== 'GET') return;
  if (req.mode === 'navigate') { e.respondWith(caches.match('./index.html').then(r => r || fetch(req))); return; }
  e.respondWith(caches.match(req, { ignoreSearch: true }).then(r => r || fetch(req).then(res => { const cp = res.clone(); caches.open(CACHE).then(c => c.put(req, cp)); return res; })));
});
""" % ver
with open(os.path.join(OUT, 'sw.js'), 'w', encoding='utf-8') as f:
    f.write(sw)
print('OK', OUT, len(web) // 1024, 'KB', 'version', ver)
