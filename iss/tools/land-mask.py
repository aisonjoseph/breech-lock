"""Bakes img/land.png, the coastline mask for the Orbit view, from Natural Earth 1:50m land (public domain, npm world-atlas 2.0.2).
   python3 tools/land-mask.py path/to/land-50m.json"""
import json, os, sys
from PIL import Image, ImageDraw
t = json.load(open(sys.argv[1])); (sx, sy), (tx, ty) = t['transform']['scale'], t['transform']['translate']
arcs = []
for a in t['arcs']:
    x = y = 0; o = []
    for q in a: x += q[0]; y += q[1]; o.append((x * sx + tx, y * sy + ty))
    arcs.append(o)
W, H = 6144, 3072; im = Image.new('L', (W, H), 0); d = ImageDraw.Draw(im)
def ring(r):
    o = []
    for i in r: a = arcs[i] if i >= 0 else arcs[~i][::-1]; o += a if not o else a[1:]
    out = [o[0]]
    for x, y in o[1:]:                      # follow a ring across the date line instead of jumping back
        while x - out[-1][0] > 180: x -= 360
        while x - out[-1][0] < -180: x += 360
        out.append((x, y))
    if abs(out[-1][0] - out[0][0]) > 180: out += [(out[-1][0], -90), (out[0][0], -90)]      # Antarctica goes round the pole
    return out
g = t['objects']['land']; gs = g['geometries'] if g['type'] == 'GeometryCollection' else [g]
for q in gs:
    for poly in (q['arcs'] if q['type'] == 'MultiPolygon' else [q['arcs']]):
        for i, r in enumerate(poly):
            p = ring(r)
            for off in (-360, 0, 360): d.polygon([((x + off + 180) / 360 * W, (90 - y) / 180 * H) for x, y in p], fill=0 if i else 255)
os.makedirs('img', exist_ok=True); im.resize((3072, 1536), Image.LANCZOS).quantize(8).save('img/land.png')
