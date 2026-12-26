# Where the game puts its HUD: the checked table

`final.py` beside this page gives every rectangle for a screen of `W` by `H`. `test_final.py` holds it to the pictures: 50 parts in 27 pictures, none outside its tolerance (`test_out.txt`).

```text
python3 -I final.py 1920 1080               SA-MP 0.3.7-R3, R4, R5
python3 -I final.py 1920 1080 --map dl      0.3.DL-R1
python3 -I final.py 1920 1080 --map game    the game alone, 0.3.7-R2, or /hudscalefix off
```

## The rules in short

- `sx = W / 640`, `sy = H / 448`. Everything but the map (and the crosshair on foot) uses these two. Nothing keeps its shape on a wide screen.
- `cut` drops the fraction, on a value rounded to 24 bits. Bars, icon and ammunition are cut to whole pixels. Texts, map and ring are not.
- A pixel's center is at a whole number. A rectangle from `a` to `b` paints the pixels `ceil(a)` to `ceil(b) - 1`. In WebGL or a canvas, add 0.5 to every coordinate. This is the rule of `docs/rendering/sampling.md`, and the four black rows above the red and three below it at 1280x720 show it here too.
- With antialiasing on, the edges spread over half a pixel. The places are the same.
- Nothing moves when another part goes on or off.

## The map

`mx`, `my` are pixels per unit, `w`, `h` the map's size in units.

| Client | Screen | `mx` | `my` | `w` by `h` |
| --- | --- | --- | --- | --- |
| 0.3.7-R3, R4, R5 | `W/H >= 1.6` | `0.00222 * H` | `0.00242 * H` | 96 by 82 |
| 0.3.DL-R1 | `W/H >= 1.6` | `0.00222 * H` | `0.00242 * H` | 94 by 76 |
| any | `W/H < 1.6` | `sx` | `sy` | 94 by 76 |
| the game alone, 0.3.7-R2, `/hudscalefix` off | any | `sx` | `sy` | 94 by 76 |

16:10 is exactly 1.6 and counts as wide.

```text
left = 40 * mx                 right  = left + w * mx
top  = H - 104 * my            bottom = top + h * my
ring = the map grown by 4 * mx and 4 * my on each side
```

| Part | Rule |
| --- | --- |
| Map picture | the ellipse in the rectangle, of 24 straight pieces |
| Ring | four mirrored quarters meeting in the map's center. Black from 0.888 to 0.990 of the half size of the ring's rectangle, on both axes |
| N | on the map's ellipse in the direction of north, `cut(8*mx)` to each side and `cut(8*my)` up and down |
| Arrow | in the center. Its corners are `cut(8*mx)` pixels away, on both axes. Mirrored left to right, upright when the player's back is to the camera |
| Height bar | `left - 20*mx` to `left - 10*mx`, as high as the map. Mark: `left - 25*mx` to `left - 5` pixels, 2 pixels high |
| Ring of a plane | turned square, corners `(w - 18) * mx` and `(h - 18) * my` from the center: 76 by 58, with R3 and later 78 by 64 |

Order: map picture, gang zones, ring of a plane, height bar, ring, N, icons, arrow.

## The right side

| Part | Left | Top | Width | Height |
| --- | --- | --- | --- | --- |
| Health | `cut(W - 141*sx) + 109*sx - w` | `cut(67*sy)` | `w = cut(100*sx*109/176)` | `cut(9*sy)` |
| Armour | `cut(W - 94*sx)` | `cut(45*sy)` | `cut(62*sx)` | `cut(9*sy)` |
| Breath | `cut(W - 94*sx)` | `cut(56*sy)` | `cut(62*sx)` | `cut(9*sy)` |
| Weapon | `cut(W - 32*sx - 0.17343046*W)` | `cut(20*sy)` | `47*sx` | `58*sy` |

In a bar: the filled part, the rest at half its color, then four black edges inside, `2*sy` and `2*sx` thick, not cut.

| Text | Anchor in units | Font, letter size | Outline |
| --- | --- | --- | --- |
| Money | (608, 77), right | 3, 0.55 by 2.2, not proportional | 2 |
| Clock | (608, 22), right | 3, 0.55 by 2.2, not proportional | 2 |
| Star `k`, lit | (611 - 18k, 102), right | 0, 0.605 by 2.42, `]` | 1 |
| Star `k`, dark | (611 - 18k, 100), right | 0, 0.726 by 2.904, `]` | 0 |
| Ammunition | pixels: `cut(W - 32*sx - 0.17343046*W + 23.5*sx)`, `cut(63*sy)`, centered | 1, 0.3 by 1.4 | 1 |

A single-player game with a raised limit of health has the bars, the money and the stars 10, 3, 6 and 12 units lower. SA-MP keeps the limit at 100.

### Shapes without the game's files

In units, the letters without their outline, read off the stock sheets.

| What | Left | Top | Right | Bottom |
| --- | --- | --- | --- | --- |
| `$` of the money | 499.1 | 79.9 | 509.1 | 96.2 |
| A digit of the money, the last one | 595.9 | 81.1 | 606 | 95 |
| Clock, five characters | 547.5 | 26.1 | 606 | 40 |
| Star, lit, the last one | 591.4 | 104 | 609.2 | 121.7 |
| Star, dark, the last one | 588.2 | 102.4 | 609.6 | 123.6 |

Characters are 12.1 units apart, stars 18. The outline goes 2 units further, that of a lit star 1. The black frame of the fist fills texels 2 to 61 across and 5 to 62 down of its picture of 64.

## The crosshair on foot

Center (`0.53*W`, `0.4*H`). Half size `32*mx*s` by `32*my*s` with the map's `mx`, `my`; `s` is the spread, 0.2 at the least. A thin dark ring, half transparent, with four white ticks. At 0.2 also a white dot of 2 by 2 pixels.

## The chat

Pixels, not units: left 45, first line at 10, one line each `line + 1`: 15 below 1024 wide, 17 below 1400, 19 below 1600, else 20. Ten lines. My own reading of R3 and R5 gives what `client/client.md` gives; that page has the rest.

## What each client hides

| Part | In SA-MP |
| --- | --- |
| Clock | blank until `TogglePlayerClock` |
| Stars | the number the script sets; none at 0 |
| Vehicle name, help box, "Wasted" | removed |
| Area name | its routine is removed |
| Map picture | not drawn in an interior; ring, N and arrow are |

All TextDraws lie over the whole HUD: the game empties its text buffer at the end of its own 2D pass, before the client draws them. The chat lies over both.

## How it was checked

1. Derived from `gta-r` and from the original listings in the history of `gta-m`, before the other table was read. That table leans on `gta-m`'s own source. No place differs.
2. The scale fix was read in R3 (`samp-r3`, source and raw decompilation), R4 (`samp-r4`, which also compared its map with the original client's at 1280x720 and found no difference) and R5 (`samp-dashr`).
3. Each part was drawn from the stock pictures by the rule and slid over the picture in steps down to 0.03 pixels. The last column is the difference left in the letters, of 255.

| Part | Pictures | Best shift | Left over in PNG files |
| --- | --- | --- | --- |
| Money | 20 | 0.00 to 0.05 px | 0.3 to 1.1 on plain files |
| Clock of the game | 7 | 0.00 to 0.05 px | 0.5 to 1.3 |
| Ammunition | 5 | 0.00 | 0.7 to 0.9 |
| Fist | 12 | 0.00 | 0.4 to 1.5 |
| Lit stars | 3 | 0.00 to 0.05 px | 0.3 at 1024x768 |
| Dark stars | 1 | 0.00, size 1.2 as read | |
| Arrow | 6 | 0.00, size exact | about 2 |
| N | 7 | on the ellipse, size exact | 1.1 to 2.9 on plain ground |
| Crosshair, stretched | 3 | one compared pixel by pixel: the same | |

4. The map of R5: a 1920x1080 picture (`Walter-Correa/SampVoice-Plus`, `images/sampvoice_plus_client_demo.jpg`) that names SA-MP 0.3.7-R5 on the screen. Black of the ring measured at 87.7, 799.0, 334.3, 1031.7; computed 87.6, 798.9, 334.4, 1031.8. A picture of another maker (`MrAventador/multiple-checkpoints-samp`) has the same shape.
5. 21:9: one picture, a window of 0.3.7-R2. Its size solved from the letters alone is 3440 by 1414, and then bar, fist and ring are within 1 to 2 pixels.

Pictures that looked like exceptions:

- 1600x900 (`samp-graphfunc`): all is exactly one row higher. The capture tool cut the first row.
- 1680x1050 (`Debug2.png`): the letters are off by a pixel, the fist and the bar are exact. The player has another font sheet; its colon sits elsewhere in the cell.
- 1920x1080 (`samp-hack`): its clock is 0.6 pixels too high to be the game's. It is a TextDraw.
- 1366x768 (`dropgun-samp`), R5: the map is stretched. Ring and fist art are replaced there, so a mod or `/hudscalefix` off is likely. The only one against the rule.

## Open

1. R3 and later at 16:10. The code says wide; 0.3.DL-R1 does it at 1280x800 and 1920x1200 (12 pictures). No picture of R3 or later.
2. R3 and later at 21:9: from the code. It is the same map as at 16:9.
3. The corrected crosshair of R3 and later: three rebuilds, no picture.
4. The height bar, the ring of a plane, the radio's name: read, not seen.
5. 0.3.7-R1 was not read. No 3840x2160 picture was found.
6. Why 0.3.DL-R1 keeps 94 by 76: measured, not read.
