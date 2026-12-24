# The canvas

Part of [How the game draws a TextDraw](../rendering.md).

A TextDraw is placed on a canvas of 640 by 448 units. The game stretches that canvas over the whole screen, whatever the screen's resolution and shape.

## Size

The canvas is 640 units wide and 448 units high. Its center is (320, 224).

The scripting documentation says 640 by 480, and calls (320, 240) the center of the screen. Both are wrong. The game's own constants are 640 and 448, and the client's draw code has 640 and 448 written in it.

## From units to pixels

```text
sx = W / 640
sy = H / 448

X = x * sx
Y = y * sy
```

The two axes are scaled apart. Nothing keeps a unit square, and nothing is added at the sides of a wide screen: screenshots of the original client at 2560 by 1440 show TextDraws spread over the full width. The client's `/hudscalefix` command corrects the radar and the crosshair only.

| Screen       | Shape | `sx`  | `sy`   | `sx / sy` |
| ------------ | ----- | ----- | ------ | --------- |
| 640 by 448   | 10:7  | 1     | 1      | 1         |
| 640 by 480   | 4:3   | 1     | 1.0714 | 0.9333    |
| 1024 by 768  | 4:3   | 1.6   | 1.7143 | 0.9333    |
| 1680 by 1050 | 16:10 | 2.625 | 2.3438 | 1.12      |
| 1920 by 1080 | 16:9  | 3     | 2.4107 | 1.2444    |
| 2560 by 1080 | 21:9  | 4     | 2.4107 | 1.6593    |

`sx / sy` is the shape of one unit: its width over its height. It is `(W / H) * (448 / 640)`.

- At 4:3 a unit is about 7% narrower than it is tall.
- At 16:10 it is 12% wider than it is tall.
- At 16:9 it is about 24% wider.
- At 21:9 it is about 66% wider.
- A unit is square only at 10:7, which no common screen has.

So a sprite of 100 by 100 units is 100 by 107.1 pixels at 640 by 480, and 300 by 241.1 pixels at 1920 by 1080. A circle drawn in units is a circle on no player's screen.

### Example: positions at 1920 by 1080

`sx = 1920 / 640 = 3` and `sy = 1080 / 448 = 2.4107`.

| Position in units | Position in pixels |
| ----------------- | ------------------ |
| (0, 0)            | (0, 0)             |
| (320, 224)        | (960, 540)         |
| (320, 240)        | (960, 578.57)      |
| (497.5, 101.25)   | (1492.5, 244.08)   |
| (640, 448)        | (1920, 1080)       |

(320, 240) lands 38.57 pixels below the middle of the screen.

### The form the client uses

The client does not write `x * W / 640`. It reads two numbers from the game's memory on every frame, `ux` and `uy`, which hold `1 / 640` and `1 / 448` in an unmodified game.

```text
text:               X = W - (640 - x) * W * ux
                    Y = H - (448 - y) * H * uy

sprite and preview: X = x * W * ux
                    Y = y * H * uy
```

With the stock values both forms give `x * sx` and `y * sy`. They differ only if something changes `ux` or `uy`, which is what [Differences and targets](targets.md) covers.

## Positions are not rounded

`x`, `y` and everything computed from them stay fractional. The game does not snap a TextDraw to whole pixels.

A position may be negative or lie beyond 640 or 448. The game does not clamp it. What happens to text that starts off the screen is in [Text](text.md).

## Scales that use the other axis

Two values are scaled by an axis a reader would not expect.

- `Sy`, the vertical glyph scale, carries a factor of one half: `letterY * sy / 2`.
- `sizeY` of a text TextDraw is scaled by `sx`, not by `sy`. It is a width for centered text, and it is still scaled by `sx` where the click area uses it as a height. For sprites and previews `sizeY` is scaled by `sy`.

## What is in pixels, not in units

Some sizes are fixed in real pixels. They do not grow with the resolution, so they get smaller next to everything else as the screen gets larger.

| What                                                   | Size                                       |
| ------------------------------------------------------ | ------------------------------------------ |
| Padding of the box around text                         | 4 pixels on every side                     |
| Test that drops a glyph off the screen                 | Against 0, `W` and `H`, in pixels          |
| Click area of a selectable TextDraw                    | Edges truncated to whole pixels            |
| Left edge and wrap of right aligned text               | A pixel value the TextDraw does not set    |
| Extra advance an outline gives a button sprite in text | The outline value in pixels, not in units  |
| Filtering of glyphs and sprites                        | Done at the screen's resolution, per pixel |

This is why the editor lays a screen out at a chosen resolution. A picture laid out at 640 by 448 and then scaled up does not match: the box padding alone is 4 units at 640 by 448 and 1.33 by 1.66 units at 1920 by 1080.

## How this is known

| Rule                                           | Known from | Where                                                                                            |
| ---------------------------------------------- | ---------- | ------------------------------------------------------------------------------------------------ |
| The canvas is 640 by 448                       | source     | `gta-m` `dma.h`; `gta-r` `common.h`; `samp-r3` `CTextDraw.cpp`; `samp-r5`; `samp-2008`           |
| Text position formula                          | source     | `samp-r3` `CTextDraw.cpp`; `samp-r5` `closure_textdraw_render_text.cpp`; `samp-r4`; `samp-2008`  |
| Sprite position formula                        | source     | `samp-r3` `CTextDraw.cpp`; `samp-r4` section 14.3                                                |
| `ux` and `uy` are read on every frame          | source     | `samp-r3`; `samp-r5`; `samp-r4` section 14.2                                                     |
| TextDraws span the full width of a wide screen | game       | `libsamp`: screenshots of the original 0.3.7-R5 client at 2560 by 1440                           |
| No aspect correction for TextDraws             | source     | `samp-r4` sections 2.5 and 9; `resamp` `ScreenScale.h`                                           |
| The stretch table                              | derived    | Arithmetic on the two formulas                                                                   |
| The documentation says 640 by 480              | source     | `omp-docs` `TextDrawCreate.md`, `TextDrawTextSize.md`, `CreatePlayerTextDraw.md`, `textdraws.md` |
| `sizeY` of text is scaled by `sx`              | source     | `samp-r3` `CTextDraw.cpp`; `samp-r5`; `samp-2008`                                                |
| The sizes that are in pixels                   | source     | `gta-m` `font.cpp`, `font.h`; `samp-r3` `CTextDraw.cpp`. Each is detailed in its own part        |

The keys in the last column are listed in [Sources](sources.md).
