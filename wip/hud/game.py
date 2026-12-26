#!/usr/bin/env python3
"""Where GTA San Andreas 1.0 (PC) and a SA-MP client put the HUD on a screen of W by H pixels.

    python3 -I final.py 1920 1080                 every rectangle, for SA-MP 0.3.7-R3, R4 and R5
    python3 -I final.py 1920 1080 --map dl        the map as 0.3.DL-R1 draws it
    python3 -I final.py 1920 1080 --map game      the map of the game alone, of 0.3.7-R2, and with /hudscalefix off
    python3 -I final.py 1920 1080 --json

All numbers are the game's own coordinates in pixels, from the top left corner: left, top, right, bottom.
The center of pixel i is at the whole number i (Direct3D 9), so an edge pair (a, b) paints the pixels
ceil(a) .. ceil(b) - 1. painted() gives them. In a renderer with centers at i + 0.5 (WebGL, canvas) add 0.5 to
every coordinate and use it as it is.

The game multiplies on a processor set to 24 bits of precision: f() rounds a step the same way. cut() drops the
fraction toward zero.
"""
import json
import math
import struct
import sys

UX = struct.unpack('<f', struct.pack('<f', 1 / 640))[0]   # 0x859520
UY = struct.unpack('<f', struct.pack('<f', 1 / 448))[0]   # 0x859524


def f(v):
    return struct.unpack('<f', struct.pack('<f', v))[0]


def cut(v):
    return int(v)


def painted(r):
    """First and last painted pixel: left, top, right, bottom."""
    l, t, rr, b = r
    return (math.ceil(l), math.ceil(t), math.ceil(rr) - 1, math.ceil(b) - 1)


class Hud:
    def __init__(self, W, H, map_kind='r3'):
        self.W, self.H, self.kind = W, H, map_kind
        self.sx = f(W * UX)
        self.sy = f(H * UY)

    # ---- helpers ----
    def x(self, a):
        return f(self.sx * a)

    def y(self, a):
        return f(self.sy * a)

    def from_right(self, a):
        return f(self.W - self.x(a))

    def raised(self, a, by):
        """A height with the shift the game takes off while the most health a player can have is below 101."""
        return f(self.y(a) - f(self.sy * by))

    # ---- the map ----
    def map_scale(self):
        """Pixels for a unit across and down, and the map's size in units."""
        W, H = self.W, self.H
        ratio = f(W / H)
        if self.kind == 'game' or ratio < f(1.6):
            return self.sx, self.sy, 94.0, 76.0
        mx = f(W * f(f(0.00222) / ratio))
        my = f(H * f(0.00242))
        return (mx, my, 94.0, 76.0) if self.kind == 'dl' else (mx, my, 96.0, 82.0)

    def map(self):
        mx, my, w, h = self.map_scale()
        l, t = f(40 * mx), f(self.H - f(104 * my))
        return (l, t, f(l + f(w * mx)), f(t + f(h * my)))

    def map_center(self):
        l, t, r, b = self.map()
        return ((l + r) / 2, (t + b) / 2)

    def ring(self):
        mx, my, _, _ = self.map_scale()
        l, t, r, b = self.map()
        return (l - 4 * mx, t - 4 * my, r + 4 * mx, b + 4 * my)

    def ring_ink(self, k):
        """The black of the ring as the stock texture has it: k = 0.990 outside, 0.888 inside, half way between black and the ground."""
        l, t, r, b = self.ring()
        cx, cy = self.map_center()
        return (cx - (cx - l) * k, cy - (cy - t) * k, cx + (r - cx) * k, cy + (b - cy) * k)

    def north(self, heading=0.0):
        """heading: the camera's, counterclockwise from north, in radians."""
        mx, my, w, h = self.map_scale()
        cx, cy = self.map_center()
        x = cx + math.sin(heading) * w * mx / 2
        y = cy - math.cos(heading) * h * my / 2
        a, b = cut(8 * mx), cut(8 * my)
        return (x - a, y - b, x + a, y + b)

    def arrow(self):
        """The square of the arrow while the player faces away from the camera."""
        mx, _, _, _ = self.map_scale()
        cx, cy = self.map_center()
        a = cut(8 * mx) * math.sqrt(0.5)
        return (cx - a, cy - a, cx + a, cy + a)

    def height_bar(self):
        mx, _, _, _ = self.map_scale()
        l, t, _, b = self.map()
        return (l - 20 * mx, t, l - 10 * mx, b)

    def height_mark(self, z):
        mx, my, _, h = self.map_scale()
        l, _, _, b = self.map()
        full = h * my
        y = b - min(full, full * z / (950.0 if z > 200 else 200.0))
        return (l - 25 * mx, y, l - 5.0, y + 2.0)

    # ---- the bars ----
    def health(self, most=100):
        w = cut(f(f(self.sx * most) * 109) / 176)
        left = f(f(self.x(109) - w) + cut(self.from_right(141)))
        top = cut(self.raised(77, 10)) if most < 101 else cut(self.y(77))
        return (left, top, left + w, top + cut(self.y(9)))

    def small_bar(self, at, by):
        left, top = cut(self.from_right(94)), cut(self.raised(at, by))
        return (left, top, left + cut(self.x(62)), top + cut(self.y(9)))

    def armour(self):
        return self.small_bar(48, 3)

    def breath(self):
        return self.small_bar(62, 6)

    def edges(self, bar):
        """The four black rectangles inside a bar."""
        l, t, r, b = bar
        a, c = 2 * self.sx, 2 * self.sy
        return [(l, t, r, t + c), (l, b - c, r, b), (l, t, l + a, b), (r - a, t, r, b)]

    def fill(self, bar, percent):
        l, t, r, b = bar
        m = min(r, l + (r - l) * max(percent, 0) * 0.01)
        return (l, t, m, b), (m, t, r, b)

    # ---- numbers ----
    def units(self, l, t, r, b, top):
        """A box in units, its heights measured from `top`, a height in pixels."""
        return (self.from_right(640 - l), top + t * self.sy, self.from_right(640 - r), top + b * self.sy)

    def money(self, outline=True):
        """What the stock sheet paints of $00000000, right aligned at 608, 77. More digits reach further left by 12.1 units each."""
        o = 2 if outline else 0
        return self.units(499.1 - o, 2.9 - o, 606 + o, 19.2 + o, self.raised(89, 12))

    def clock(self, outline=True):
        o = 2 if outline else 0
        return self.units(547.5 - o, 4.1 - o, 606 + o, 18 + o, self.y(22))

    def pens(self, kind):
        """Left edges of the glyph rectangles: 12.1 units apart; each rectangle is 17.6 wide and 22 units high."""
        n, top = (9, self.raised(89, 12)) if kind == 'money' else (5, self.y(22))
        return [(self.from_right(32) - (n - k) * 22 * 0.55 * self.sx, top) for k in range(n)]

    # ---- the weapon ----
    def _weapon_left(self):
        return f(self.x(32) + f(self.W * f(0.17343046)))

    def weapon(self):
        l, t = cut(f(self.W - self._weapon_left())), cut(self.y(20))
        return (l, t, l + self.x(47), t + self.y(58))

    def ammo(self):
        """Center across, top of the letters."""
        x = cut(f(f(self.W - self._weapon_left()) + f(self.x(47) * 0.5)))
        return (x, cut(f(self.y(20) + self.y(43))))

    def stars(self):
        """Right end and top of the six stars, lit and dark, from the right."""
        out = []
        for k in range(6):
            x = self.from_right(29) - k * self.x(18)
            lit = self.raised(114, 12)
            out.append({'right': x, 'lit top': lit, 'dark top': lit - 2 * self.sy})
        return out

    def star_box(self):
        """What six lit stars paint, their outline of 1 unit included."""
        return self.units(500.4, 1, 610.2, 20.7, self.raised(114, 12))

    # ---- the crosshair and the anchors of the texts ----
    def crosshair(self, spread=0.2):
        mx, my, _, _ = self.map_scale()
        cx, cy = f(self.W * f(0.53)), f(self.H * f(0.4))
        a, b = 32 * mx * spread, 32 * my * spread
        return (cx - a, cy - b, cx + a, cy + b)

    def anchors(self):
        return {
            'radio station (center, top)': (self.W // 2, self.y(22)),
            'area name (right, bottom)': (self.from_right(32), self.H - self.y(104) + self.y(76)),
            'vehicle name (right, top)': (self.from_right(32), self.H - self.y(104)),
            'help box, its text (left, top)': (self.x(34), self.y(28)),
            'subtitle (center, top)': (380 * self.sx, 341 * self.sy),
        }

    # ---- the chat of the client, in pixels ----
    def chat(self, page=10):
        W = self.W
        cell = 14 if W < 1024 else 16 if W < 1400 else 18 if W < 1600 else 20
        line = {14: 14, 16: 16, 18: 18, 20: 19}[cell]      # measured with Arial Bold in Windows
        return {'cell': cell, 'line': line, 'step': line + 1, 'left': 45, 'tops': [10 + k * (line + 1) for k in range(page)],
                'outline': 2 if W > 1280 else 1}

    def all(self):
        return {
            'map': self.map(), 'ring': self.ring(), 'letter N, camera to the north': self.north(), 'arrow, facing away': self.arrow(),
            'height bar': self.height_bar(), 'health': self.health(), 'armour': self.armour(), 'breath': self.breath(),
            'money with its outline': self.money(), 'clock with its outline': self.clock(), 'six lit stars, outlined': self.star_box(), 'weapon': self.weapon(),
            'ring, its outer black edge': self.ring_ink(0.990), 'ring, its inner black edge': self.ring_ink(0.888),
            'crosshair, smallest (0.2)': self.crosshair(),
        }


def main(argv):
    kind = 'r3'
    if '--map' in argv:
        i = argv.index('--map')
        kind = argv[i + 1]
        del argv[i:i + 2]
    as_json = '--json' in argv
    argv = [a for a in argv if a != '--json']
    if len(argv) != 2 or kind not in ('r3', 'dl', 'game'):
        print(__doc__)
        return 2
    h = Hud(int(argv[0]), int(argv[1]), kind)
    if as_json:
        print(json.dumps({'rects': h.all(), 'ammo': h.ammo(), 'stars': h.stars(), 'anchors': h.anchors(), 'chat': h.chat()}, indent=1))
        return 0
    print(f'{h.W} by {h.H}, sx {h.sx:.5f}, sy {h.sy:.5f}, map rule: {kind}')
    for name, r in h.all().items():
        print(f'  {name:32s}', ', '.join(f'{v:.2f}'.rstrip('0').rstrip('.') for v in r), '   painted', painted(r))
    print('  ammunition (center, top)        ', h.ammo())
    for k, s in enumerate(h.stars()):
        print(f'  star {k + 1} from the right           right {s["right"]:.2f}  lit top {s["lit top"]:.2f}  dark top {s["dark top"]:.2f}')
    for name, p in h.anchors().items():
        print(f'  {name:32s}', ', '.join(f'{v:.2f}' for v in p))
    c = h.chat()
    print(f'  chat: left {c["left"]}, first line at 10, step {c["step"]}, cell {c["cell"]}, outline {c["outline"]}')
    return 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
