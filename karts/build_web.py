"""Isla Turbo: construye la web instalable (PWA sin conexion, horizontal) sin dependencias externas.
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

JS_ORDER = ['k_math.js', 'k_gl.js', 'k_geo.js', 'k_data.js', 'k_models.js', 'k_props.js', 'k_track.js',
            'k_audio.js', 'k_race.js', 'k_items.js', 'k_ui.js', 'k_main.js']


def read(p):
    with open(p, encoding='utf-8-sig') as f:
        return f.read()


js = '"use strict";\n' + '\n'.join(read(os.path.join(SRC, f)) for f in JS_ORDER)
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
        '<meta name="apple-mobile-web-app-title" content="Isla Turbo">\n'
        '<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">')
shell = read(os.path.join(SRC, 'shell.html')).replace('/*FONTS*/', fonts)
web = shell.replace('/*SCRIPTS*/', js).replace('<!--HEAD-->', head)
with open(os.path.join(OUT, 'index.html'), 'w', encoding='utf-8') as f:
    f.write(web)


# ---------- icono: kart rojo en carretera al atardecer (PNG hecho a mano) ----------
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
    a = max(0.0, min(1.0, a))
    return (c[0] + (d[0] - c[0]) * a, c[1] + (d[1] - c[1]) * a, c[2] + (d[2] - c[2]) * a)


ROAD = [(0.38, 0.52), (0.62, 0.52), (1.05, 1.0), (-0.05, 1.0)]
BODY = [(0.22, 0.80), (0.26, 0.66), (0.40, 0.60), (0.60, 0.60), (0.74, 0.66), (0.78, 0.80)]
WING = [(0.18, 0.60), (0.82, 0.60), (0.80, 0.55), (0.20, 0.55)]


def sample(u, v):
    # cielo de atardecer
    col = mix((58, 120, 230), (255, 170, 90), v / 0.55)
    g = math.hypot(u - 0.5, v - 0.42)
    if g < 0.16:
        col = mix(col, (255, 236, 150), 1.0)
    elif g < 0.3:
        col = mix(col, (255, 220, 140), (1 - (g - 0.16) / 0.14) * 0.5)
    if v > 0.5:
        # hierba y montes
        col = mix((110, 200, 90), (60, 150, 60), (v - 0.5) / 0.5)
    hill = 0.5 - 0.04 * math.sin(u * 7 + 1) - 0.03 * math.sin(u * 13)
    if v > hill and v <= 0.52:
        col = (80, 170, 80)
    if inpoly(u, v, ROAD):
        col = (96, 100, 116)
        # bordillos
        t = (v - 0.52) / 0.48
        le = 0.38 - 0.43 * t
        re = 0.62 + 0.43 * t
        w = 0.03 + 0.05 * t
        if u < le + w or u > re - w:
            k = int((1 / max(v - 0.45, 0.02)) * 1.2) % 2
            col = (235, 60, 50) if k else (250, 250, 250)
        # lineas
        if abs(u - 0.5) < 0.006 + 0.014 * t and int((1 / max(v - 0.45, 0.02)) * 1.5) % 2 == 0:
            col = (250, 250, 250)
    # kart
    if inpoly(u, v, WING):
        col = (40, 44, 60)
    if inpoly(u, v, BODY):
        col = (232, 56, 44) if v > 0.68 else (255, 96, 70)
    for cx in (0.27, 0.73):
        d = math.hypot((u - cx) / 0.9, v - 0.82)
        if d < 0.085:
            col = (30, 30, 36) if d > 0.04 else (210, 214, 224)
    # casco
    d = math.hypot(u - 0.5, v - 0.52)
    if d < 0.11 and v < 0.6:
        col = (255, 210, 50) if v < 0.5 or abs(u - 0.5) > 0.06 else (40, 60, 110)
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
    'name': 'Isla Turbo', 'short_name': 'Isla Turbo', 'start_url': './', 'scope': './',
    'display': 'fullscreen', 'orientation': 'landscape', 'background_color': '#0b1a3a', 'theme_color': '#0b1a3a',
    'lang': 'es', 'icons': [
        {'src': 'icon-192.png', 'sizes': '192x192', 'type': 'image/png'},
        {'src': 'icon-512.png', 'sizes': '512x512', 'type': 'image/png'},
        {'src': 'icon-512.png', 'sizes': '512x512', 'type': 'image/png', 'purpose': 'maskable'}]}
with open(os.path.join(OUT, 'manifest.webmanifest'), 'w', encoding='utf-8') as f:
    json.dump(manifest, f, ensure_ascii=False, indent=1)

ver = hashlib.md5(web.encode('utf-8')).hexdigest()[:10]
sw = """const CACHE = 'islaturbo-%s';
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
