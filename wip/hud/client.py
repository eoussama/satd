#!/usr/bin/env python3
"""Where the SA-MP 0.3.7 client puts its own parts on a screen of W by H pixels. The rules are in final.md.

    python3 -I final.py 1920 1080 [--pagesize 10] [--fontsize 0] [--timestamps] [--json]
    python3 -I final.py --table     the chat, the typing line and the list of kills on every screen of the editor
    python3 -I final.py --check     the rules against what was measured in pictures of the game

A rectangle is (left, top, right, bottom) in pixels. The right and the bottom edge are not part of it.
"""
import argparse
import json

SCREENS = [(640, 480), (800, 600), (1024, 768), (1280, 720), (1280, 800), (1366, 768), (1440, 900), (1680, 1050),
           (1920, 1080), (1920, 1200), (2560, 1080), (2560, 1440), (3440, 1440), (3840, 2160)]

# Arial Bold, by the table of heights inside the font (VDMX): cell -> pixels per em, line height, ascent,
# rows of a capital, rows of an x, rows a p reaches under the baseline.
FONT = {10: (8, 10, 8, 6, 5, 2), 12: (10, 12, 10, 7, 5, 2), 14: (11, 14, 11, 8, 6, 2), 16: (13, 16, 13, 10, 7, 3),
        18: (15, 18, 14, 11, 8, 3), 20: (17, 19, 15, 12, 9, 3), 22: (19, 22, 18, 14, 11, 4), 24: (20, 24, 19, 15, 11, 4),
        26: (22, 26, 21, 16, 12, 4), 28: (23, 27, 22, 17, 12, 5), 30: (25, 30, 24, 18, 14, 5), 32: (27, 32, 25, 20, 15, 5)}

# Advance in units of 2048 to the em. Liberation Sans Bold and Arimo Bold have the same.
UNITS = {}
for _chars, _w in ((' ,./\\Iijl', 569), ('!()-:;[]`ft', 682), ('"', 971), ('#$0123456789J_aceksxvy', 1139), ('%m', 1821), ('&ABCDHKNRU', 1479),
                   ("'", 487), ('*r{}', 797), ('+<=>^~', 1196), ('?FLTZbdghnopqu', 1251), ('@', 1997), ('EPSVXY', 1366), ('GOQw', 1593),
                   ('M', 1706), ('W', 1933), ('z', 1024), ('|', 573)):
    for _c in _chars:
        UNITS[_c] = _w

# Pixels Arial's hinting adds to the rounded advance, by pixels per em.
HINTED = {
    8: {-2: '!', -1: '-Awy', 1: '%Wjv'}, 10: {-1: 'Ty', 1: 'Mjvw'}, 11: {-1: '!%:;BDEFGHKNOQRU', 1: 'MVekmrsw'},
    13: {-2: '%', -1: 'EYZs|', 1: 'Waewx'}, 15: {-2: 'A', -1: '!:;VWZmwy', 1: 'MTev'}, 17: {-1: 'AIMYZfijlm|', 1: '%W'},
    19: {-1: '!AHNRUWZ|', 1: ':;MTr'}, 20: {-1: '%-AIZijlmw', 1: 'T'}, 22: {-2: '%', -1: 'AIMZilmry', 1: '-v', 2: 'Tw'},
    23: {-2: '%y', -1: '!:;IWZmx', 1: 'Thijlnuw'}, 25: {-4: '%', -1: '!:;AWZmy', 1: '-v'},
    27: {-1: '!M|', 1: '&:;?BCDFHKLNRUZbdghnopqu', 2: 'Tm'}}

# Kerning in the same units, for the pairs that can move a letter. Cut toward zero after scaling.
KERN = {}
for _v, _pairs in {-264: 'P, P.', -227: 'F, F. T, T. T: T; Y, Y.', -188: 'AY LY V, V. YA',
                   -152: 'AT AV LT LV PA TA Ta Tc Te To Ts Tu Tw Ty VA Vo Y: Y; Yo Yq v, v. y, y.',
                   -113: '11 AW FA LW T- Tr V- V: V; Va Ve Vr W, W. WA Y- Ya Ye Yp Yu Yv r, r.',
                   -76: 'Av Ay Ly RY Vu Vy Wa Yi w, w.'}.items():
    for _p in _pairs.split():
        KERN[_p] = _v
KERN[' A'] = KERN['A '] = -76

# Alpha of a letter's pixel that is covered by k sixteenths: 255 * (k / 16) ** (1 / 2.33), as Windows gives it. 2 to 16 were seen.
ALPHA = (0, 77, 104, 124, 140, 154, 167, 178, 189, 199, 208, 217, 225, 233, 240, 248, 255)

LONGEST_NICK = 'LONGESTNICKNICK_NICKNICK'
SAMPLE_72 = 'Use /cmds and /help for more information about our server and to kick of'  # 72 characters, no more
F03, F06, F75 = 0.30000001192092896, 0.6000000238418579, 0.75


def advance(char, em):
    a = int(UNITS.get(char, 1139) * em / 2048 + 0.5)
    for d, chars in HINTED.get(em, {}).items():
        if char in chars:
            a += d
    return a


def pens(text, cell):
    """x of every letter's pen from the start of the text, and the width of the whole."""
    em, x, out = FONT[cell][0], 0, []
    for i, c in enumerate(text):
        out.append(x)
        x += advance(c, em)
        if i + 1 < len(text):
            x += int(KERN.get(c + text[i + 1], 0) * em / 2048)
    return out, x


def width(text, cell):
    return pens(text, cell)[1]


def cells(W, fontsize=0):
    main = (14 if W < 1024 else 16 if W < 1400 else 18 if W < 1600 else 20) + 2 * fontsize
    least = 12 if W < 1024 else 14
    return {'main': main, 'small': main - 2, 'kills': max(least, least + 2 * fontsize), 'gui0': 20 + 2 * fontsize, 'gui1': 18 + 2 * fontsize}


def line(cell):
    return FONT[cell][1]


def chat(W, H, pagesize=10, fontsize=0, texts=None, timestamps=False, mode=2):
    c = cells(W, fontsize)['main']
    em, h, asc, cap, _, under = FONT[c]
    o = 0 if mode != 2 else 2 if W > 1280 else 1
    x = 45 if not timestamps else 50 + width('[19:58:34]', c)
    tops = [10 + k * (h + 1) for k in range(pagesize)]
    end = x + max(width(t, c) for t in (texts or [SAMPLE_72]))
    return {'cell': c, 'em': em, 'line_height': h, 'step': h + 1, 'outline': o, 'text_x': x, 'tops': tops, 'baselines': [t + asc for t in tops],
            'ink': (46 - o, tops[0] + asc - cap - o, end + o, tops[-1] + asc + under + o), 'bottom': 10 + (pagesize + 1) * (h + 1)}


def scroll_bar(W, pagesize=10, fontsize=0, position=None):
    h = line(cells(W, fontsize)['main'])
    top, bottom = 40, 40 + (h + 1) * pagesize - 60
    a, b = top + 20, bottom - 20
    position = 100 - pagesize if position is None else position
    thumb = max((b - a) * pagesize // 99, 8)
    at = a + (position - 1) * (b - a - thumb) // (99 - pagesize)
    return {'all': (10, top, 30, bottom), 'up': (10, top, 30, a), 'track': (10, a, 30, b), 'down': (10, b, 30, bottom), 'thumb': (10, at, 30, at + thumb)}


def typing_line(W, pagesize=10, fontsize=0):
    top = chat(W, 0, pagesize, fontsize)['bottom']
    box = (40, top, 40 + min(int(W * F06), 800), top + 14 + int(1.5 * line_gui0(fontsize)))
    return {'box': box, 'middle': tuple(a + d for a, d in zip(box, (5, 5, -5, -5))), 'text': tuple(a + d for a, d in zip(box, (9, 9, -9, -9)))}


def line_gui0(fontsize):
    return 20 + 2 * fontsize  # the height that was asked for, not the 19 rows Windows gives


def kills(W, H, fontsize=0):
    c = cells(W, fontsize)['kills']
    nick = width(LONGEST_NICK, c)
    em = int((c + 12) * 2048 / 1480 + 0.5)   # gtaweap3.ttf: 1509 up and 29 above the baseline to the lower edge
    iw, ih = int(2000 * em / 2048 + 0.5), int(1509 * em / 2048 + 0.5)
    left, top = min(int(W * F75), W - 2 * nick - iw), int(H * F03)
    rows = []
    for k in range(5):
        y = top + k * (ih + 5)
        x = left + nick + 3
        rows.append({'top': y, 'killer_ends': left + nick, 'icon': (x, y - 5, x + iw, y - 5 + ih), 'victim_starts': x + iw})
    square = {26: (5, 2, 27, 26), 24: (4, 1, 26, 25)}.get(c + 12)
    for r in rows if square else ():
        r['black_square'] = (r['icon'][0] + square[0], r['icon'][1] + square[1], r['icon'][0] + square[2], r['icon'][1] + square[3])
    return {'cell': c, 'nick': nick, 'icon': (iw, ih), 'step': ih + 5, 'left': left, 'rows': rows,
            'all': (left, top - 5, left + 2 * nick + iw + 3, top + 4 * (ih + 5) - 5 + ih)}


def name_tag(W, X, Y, text='Player_Name (0)', armour=0, health=100, fontsize=0):
    X, Y, c = int(X), int(Y), cells(W, fontsize)['small']
    w, h = width(text, c), line(c)

    def bar(v, top):
        return {'border': (X - 20, top, X + 21, top + 6), 'back': (X - 19, top + 1, X + 20, top + 5), 'fill_width': min(v, 100) * 0.3846154}
    out = {'name': (X - w // 2, Y + 17 - h, X - w // 2 + w, Y + 17)}
    if armour > 0:
        out['armour'] = bar(armour, Y + 18)
    out['health'] = bar(health, Y + (26 if armour > 0 else 18))
    return out


def player_list(W, H):
    w, h = (800, 600) if W > 800 else (640, 480)
    x, y, s = W // 2 - w // 2, H // 2 - h // 2, line(cells(W)['small'])
    cols = [x + 11]
    for part in (0.085, 0.4375, 0.265625):
        cols.append(cols[-1] + int(part * w + 1e-4))
    return {'all': (x, y, x + w, y + h), 'server_name': (x + 5, y + 5), 'players': (x + w - width('Players: 10000', cells(W)['small']), y + 5),
            'titles': [(c - 1, y + 60 - s - 3) for c in cols], 'list': (x, y + 60, x + w, y + h), 'columns': cols, 'first_row': y + 66, 'row': 18}


def dialog(W, H, style, lines=1, text=0, buttons=2, rows=8, fontsize=0):
    """style 0 message, 1 input, 2 list, 3 password, 4 table, 5 table with headers. text: width of the widest line; for a table
    the sum of the widest cell of each column."""
    c = cells(W, fontsize)
    C, t, r = line(c['main']) + 4, line(c['small']), 18 + 2 * fontsize
    if style in (0, 1, 3):
        L, w = None, max(230, text + 40)
        h = C + lines * t + 55 + (0 if style == 0 else int(1.6 * r + 14))
    else:
        L = min(400, max(200, rows * r + 12))
        w = min(800, max(400, text + 60)) if style == 2 else max(400, text + 120)
        h = C + 45 + L + (t if style == 5 else 0)
    x, y = W // 2 - w // 2, H // 2 - h // 2
    out = {'all': (x, y, x + w, y + h), 'title': (x, y, x + w, y + C)}
    if L is None:
        out['text_at'] = (x + 20, y + C + 5)
        if style:
            tall = int(1.5 * line_gui0(fontsize))
            out['field'] = (x + 5, y + h - tall - 54, x + w - 5, y + h - tall - 54 + 14 + tall)
    else:
        top = y + C + 5 + (t if style == 5 else 0)
        out['list'] = (x + 5, top, x + w - 5, top + L)
        out['first_row_text_at'] = (x + 16, top + 6)
        if style == 5:
            out['headers_at'] = (x + 16, y + C + 3)
    b = y + h - 35
    out['buttons'] = [(x + w // 2 + d, b, x + w // 2 + d + 100, b + 30) for d in ((-110, 10) if buttons == 2 else (-50,))]
    return out


def class_buttons(W, H):
    x, y = W // 2 - 155, H - 90
    return {'all': (x, y, x + 310, y + 40), 'buttons': [(x + d, y + 5, x + d + 90, y + 35) for d in (10, 110, 210)]}


def menu(W, H, x, y, column=200, columns=1, rows=4, headers=False):
    sx, sy = W / 640.0, H / 448.0
    wide = columns * int(int(column) * sx)
    left, top, at, tops = x * sx, y * sy, int((40 if headers else 20) * sy), []
    for _ in range(rows):
        tops.append(top + at)
        at = int(at + 16 * sy)
    return {'panel': tuple(round(v, 2) for v in (left, top, left + 20 * sx + wide, top + 16 * sy * rows + (70 if headers else 50) * sy)),
            'title_at': (left + 10 * sx, top - 16 * sy), 'rows_at': [(left + 10 * sx, t) for t in tops]}


def game_map(W, H, client='R3-R5'):
    """What the client makes of the game's own map. client: R1-R2 (also /hudscalefix off, and the game alone), R3-R5, DL."""
    fixed = client != 'R1-R2' and W / H >= 1.6
    mx, my = (0.00222 * H, 0.00242 * H) if fixed else (W / 640.0, H / 448.0)
    w, h = (96, 82) if fixed and client == 'R3-R5' else (94, 76)
    box = (40 * mx, H - 104 * my, (40 + w) * mx, H - (104 - h) * my)
    cx, cy, a, b = (box[0] + box[2]) / 2, (box[1] + box[3]) / 2, (w / 2 + 4) * mx * 0.987, (h / 2 + 4) * my * 0.987
    return {'map': tuple(round(v, 1) for v in box), 'outer_edge_of_the_ring': tuple(round(v, 1) for v in (cx - a, cy - b, cx + a, cy + b))}


def everything(W, H, pagesize=10, fontsize=0, timestamps=False):
    c = cells(W, fontsize)
    h = line(c['main'])
    return {'screen': (W, H), 'cells': c, 'line_heights': {k: line(v) for k, v in c.items()},
            'chat': chat(W, H, pagesize, fontsize, timestamps=timestamps), 'scroll_bar': scroll_bar(W, pagesize, fontsize),
            'typing_line': typing_line(W, pagesize, fontsize), 'kills': kills(W, H, fontsize),
            'name_tag_in_the_middle': name_tag(W, W // 2, H // 2, fontsize=fontsize), 'player_list': player_list(W, H),
            'dialog_message': dialog(W, H, 0, fontsize=fontsize), 'dialog_input': dialog(W, H, 1, fontsize=fontsize),
            'dialog_list': dialog(W, H, 2, fontsize=fontsize), 'dialog_table_headers': dialog(W, H, 5, fontsize=fontsize),
            'class_buttons': class_buttons(W, H), 'net_statistics': {'title_at': (10, 10), 'lines_from': (10, 10 + h), 'step': h},
            'radio_line_at': (15, H - 20), 'menu_200_150': menu(W, H, 200, 150),
            'game_map': {k: game_map(W, H, k) for k in ('R1-R2', 'R3-R5', 'DL')}}


def check():
    """(what, picture, rule, measured, how far they may be apart)"""
    k = lambda W, H, r=4: kills(W, H)['rows'][r]
    tag = lambda W, X, Y, t, a=0: name_tag(W, X, Y, t, a)
    end = lambda s, c: width(s, c)
    T = [
        ('chat step', '800x600, b2e7af14 (old client, same cell)', chat(800, 600)['step'], 15, 0),
        ('chat step', '1024x768, 0bba6e3b', chat(1024, 768)['step'], 17, 0), ('chat step', '1280x720, 6244ecdd', chat(1280, 720)['step'], 17, 0),
        ('chat step', '1366x768, d95cc1b1', chat(1366, 768)['step'], 17, 0), ('chat step', '1440x900, 45e9bab2', chat(1440, 900)['step'], 19, 0),
        ('chat step', '1680x1050, 177375c0', chat(1680, 1050)['step'], 20, 0), ('chat step', '1920x1080, 2e6dc40a', chat(1920, 1080)['step'], 20, 0),
        ('chat step', '1920x1200, 80e045c0', chat(1920, 1200)['step'], 20, 0),
        ('chat step, fontsize 2', '1366x768, e7cb044c', chat(1366, 768, fontsize=2)['step'], 20, 0),
        ('chat step, fontsize -1', '1366x768, 261975d9', chat(1366, 768, fontsize=-1)['step'], 15, 0),
        ('chat step, fontsize 1', '1600x900, 80182168', chat(1600, 900, fontsize=1)['step'], 23, 0),
        ('chat step, fontsize -2', '2560x1440, 2e486c95', chat(2560, 1440, fontsize=-2)['step'], 17, 0),
        ('chat, first capital', '1440x900', chat(1440, 900)['baselines'][0] - 11, 13, 0), ('chat, first capital', '1920x1080', chat(1920, 1080)['baselines'][0] - 12, 13, 0),
        ('chat, text after the time', '1024x768, 0b5e7803', chat(1024, 768, timestamps=True)['text_x'], 108, 0),
        ('typing line', '1280x768, 24f5739f', typing_line(1280)['box'], (40, 197, 808, 241), 0),
        ('typing line', '1680x1050 (width of an old client), 177375c0', typing_line(1680)['box'][1::2], (230, 274), 0),
        ('typing line', '1920x1080, 2e6dc40a', typing_line(1920)['box'], (40, 230, 840, 274), 0),
        ('scroll bar', '1280x768, 24f5739f', scroll_bar(1280)['all'], (10, 40, 30, 150), 0), ('scroll bar', '1920x1080, 2e6dc40a', scroll_bar(1920)['all'], (10, 40, 30, 180), 0),
        ('its thumb', '1680x1050, 177375c0', scroll_bar(1680)['thumb'][1::2], (150, 160), 0), ('its thumb', '1920x1080, 2e6dc40a', scroll_bar(1920)['thumb'][1::2], (150, 160), 0),
        ('its thumb, scrolled up by 6 lines', '1280x768, 24f5739f', scroll_bar(1280, position=84)['thumb'][1::2], (117, 125), 0),
        ('kills, killer ends', '1024x768, 0bba6e3b', k(1024, 768)['killer_ends'], 833, 0), ('kills, killer ends', '1366x768, da7e41ea', k(1366, 768)['killer_ends'], 1175, 0),
        ('kills, killer ends', '1440x900, 45e9bab2', k(1440, 900)['killer_ends'], 1236, 0), ('kills, killer ends', '1920x1080, 2e6dc40a', k(1920, 1080)['killer_ends'], 1596, 0),
        ('kills, victim starts', '1920x1080, 2e6dc40a', k(1920, 1080)['victim_starts'], 1634, 0),
        ('kills, black square', '1024x768, 0bba6e3b', k(1024, 768)['black_square'], (841, 355, 863, 379), 0),
        ('kills, black square', '1440x900, 45e9bab2', k(1440, 900)['black_square'], (1244, 395, 1266, 419), 0)]
    T += [('kills, row %d' % r, '1920x1080, 2e6dc40a', k(1920, 1080, r)['top'], 324 + 32 * r, 0) for r in range(5)]
    T += [
        ('name over a player', '1366x768, 2fa819ea', tag(1366, 1172, 186, 'Michel_David (319)', 5)['name'], (1122, 189, 1222, 203), 0),
        ('its armour bar', '1366x768, 2fa819ea', tag(1366, 1172, 186, 'x', 5)['armour']['border'], (1152, 204, 1193, 210), 0),
        ('its health bar', '1366x768, 2fa819ea', tag(1366, 1172, 186, 'x', 5)['health']['border'], (1152, 212, 1193, 218), 0),
        ('name over a player', '1920x1080, b2328e84', tag(1920, 1321, 376, 'Rych (0)')['name'], (1293, 375, 1350, 393), 0),
        ('its health bar', '1920x1080, b2328e84', tag(1920, 1321, 376, 'x')['health']['border'], (1301, 394, 1342, 400), 0),
        ('small font, width of "Ted (0)"', '800x600, f3e40f1a', end('Ted (0)', cells(800)['small']), 32, 0),
        ('dialog, password', '1440x900, ctf sa-mp-000', dialog(1440, 900, 3, buttons=1)['all'], (605, 383, 835, 518), 0),
        ('dialog, list of 8, fontsize 2', '1366x768, asiania sa-mp-081', dialog(1366, 768, 2, rows=8, fontsize=2)['all'], (483, 250, 883, 518), 0),
        ('its fifth row of text', '1366x768, asiania sa-mp-081', (dialog(1366, 768, 2, fontsize=2)['first_row_text_at'][0], dialog(1366, 768, 2, fontsize=2)['first_row_text_at'][1] + 88), (499, 372), 0),
        ('class buttons', '1440x900, ctf sa-mp-001', class_buttons(1440, 900)['all'], (565, 810, 875, 850), 0),
        ('player list', '1920x1080, samp-r4 log', player_list(1920, 1080)['all'][:2], (560, 240), 0),
        ('player list columns', '1920x1080, samp-r4 log', [c - 560 for c in player_list(1920, 1080)['columns']], [11, 79, 429, 641], 0)]
    for name, W, H, c, m in (('2323fd39', 1920, 1080, 'R3-R5', (87.7, 799.0, 334.3, 1031.7)), ('10-hunting', 1920, 1080, 'DL', (87.6, 798.9, 329.5, 1016.3)),
                             ('80e045c0', 1920, 1200, 'DL', (98.4, 888.5, 365.3, 1128.2)), ('2e486c95', 2560, 1440, 'DL', (117.0, 1065.1, 439.3, 1354.5)),
                             ('2e6dc40a', 1920, 1080, 'R1-R2', (109.9, 820.9, 412.2, 1021.0)), ('45e9bab2', 1440, 900, 'R1-R2', (81.5, 683.3, 310.0, 851.6))):
        T.append(('ring of the map, ' + c, '%dx%d, %s' % (W, H, name), game_map(W, H, c)['outer_edge_of_the_ring'], m, 1.05))
    bad = 0
    for what, where, rule, seen, slack in T:
        a, b = (rule, seen) if isinstance(rule, (tuple, list)) else ((rule,), (seen,))
        far = max(abs(p - q) for p, q in zip(a, b))
        ok = len(a) == len(b) and far <= slack
        bad += not ok
        print('%s | %s | %s | %s | %s | %s' % ('ok ' if ok else 'BAD', what, where, rule, seen, round(far, 1)))
    print(len(T) - bad, 'of', len(T), 'hold')
    return bad


def main():
    p = argparse.ArgumentParser()
    p.add_argument('size', nargs='*', type=int)
    p.add_argument('--pagesize', type=int, default=10)
    p.add_argument('--fontsize', type=int, default=0)
    for flag in ('timestamps', 'json', 'table', 'check'):
        p.add_argument('--' + flag, action='store_true')
    a = p.parse_args()
    if a.check:
        raise SystemExit(1 if check() else 0)
    if a.table:
        print('| Screen | Letters | Step | Outline | Ink of ten lines | Typing line | Kills: all five rows | Lowest black square |\n| --- | --- | --- | --- | --- | --- | --- | --- |')
        for W, H in SCREENS:
            c, k = chat(W, H), kills(W, H)
            print('| %dx%d | %d | %d | %d | %s | %s | %s | %s |' % (W, H, c['em'], c['step'], c['outline'], ', '.join(map(str, c['ink'])),
                  ', '.join(map(str, typing_line(W)['box'])), ', '.join(map(str, k['all'])), ', '.join(map(str, k['rows'][4].get('black_square', ())))))
        return
    if len(a.size) != 2:
        p.error('give a width and a height')
    out = everything(a.size[0], a.size[1], a.pagesize, a.fontsize, a.timestamps)
    if a.json:
        print(json.dumps(out, indent=1))
        return
    for name, v in out.items():
        print(name if isinstance(v, dict) else '%s %s' % (name, v))
        for x, y in v.items() if isinstance(v, dict) else ():
            if isinstance(y, list) and y and isinstance(y[0], dict):
                for i, row in enumerate(y):
                    print('   %s %d %s' % (x, i, row))
            else:
                print('   %-20s %s' % (x, y))


if __name__ == '__main__':
    main()
