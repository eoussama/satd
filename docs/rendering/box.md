# The box

Part of [How the game draws a TextDraw](../rendering.md).

A box is not a thing of its own. It is the background of a text TextDraw, and the font code works out its rectangle from the text: from where the text is anchored, from the limit its lines wrap at, and from how many lines it has. A box cannot be given a width and a height.

## When there is a box

A box is drawn when all of these hold:

- The TextDraw is drawn as text.
- `TextDrawUseBox` is on.
- The string is not empty and does not start with an asterisk.

## The rectangle

`N` is the number of lines the string breaks into. The font code gets it by running the loop of [Line breaking and alignment](layout.md) once without drawing. `pitch` is `18 * Sy`, and `R` is the right justify wrap of that part.

All four edges are in pixels.

| Alignment | Left edge                  | Right edge                 |
| --------- | -------------------------- | -------------------------- |
| Left      | `X - 4`                    | `sizeX * sx + 4`           |
| Center    | `X - (sizeY * sx / 2 + 4)` | `X + (sizeY * sx / 2 + 4)` |
| Right     | `R - 4`                    | `X + 4`                    |

| Edge   | For every alignment |
| ------ | ------------------- |
| Top    | `Y - 4`             |
| Bottom | `Y + N * pitch + 4` |

In units the height is `9 * letterY * N`, plus the padding.

The box follows the limit, not the text. A left aligned box runs to `sizeX` however short the text is. A centered box is `sizeY` wide however short the text is. Text that sticks out past the limit, such as one long word, sticks out of the box.

With `R` at 0, a right aligned box starts just off the left of the screen. See the notes on right aligned text in [Line breaking and alignment](layout.md).

## The padding is 4 pixels

The 4 is four real pixels on every side, at every resolution. It is not 4 units.

| Screen       | The padding in units, across and down |
| ------------ | ------------------------------------- |
| 640 by 448   | 4 and 4                               |
| 640 by 480   | 4 and 3.73                            |
| 1920 by 1080 | 1.33 and 1.66                         |

So the same TextDraw has a slightly smaller box, in units, on a larger screen. Two boxes that touch on one screen overlap or leave a gap on another.

## What is drawn

One flat rectangle in the box color. It has no texture and no border.

- With an alpha of 255 it is drawn solid.
- With any other alpha it is blended over what is behind it, by that alpha.

The game does not check that the left edge is left of the right edge, or the top above the bottom. A box whose `sizeX` is smaller than its `x` is still drawn, between the same two edges. There are gamemodes that give all their panels that way, and [pictures](pictures.md) show them. The 2D pass of the game runs with culling off, so a rectangle that is wound backward is not dropped.

The box is drawn at once, before the text of its own TextDraw. How it stacks with other TextDraws is in [Draw order](order.md).

## A box with no text

The usual way to draw a plain rectangle is a TextDraw whose text is one underscore, with the box on. An underscore is a blank, and one blank is one line.

Its height in pixels is `pitch + 8`, which is `9 * letterY * sy + 8`. To get a box `h` units high:

```text
letterY = h / 9 - 8 / (9 * sy)
```

The second term depends on the screen: it is 0.83 at 640 by 480 and 0.37 at 1920 by 1080. No letter size gives the same height in units on every screen. Its top edge is 4 pixels above `y`, not at `y`.

A sprite of a plain white texture, tinted, is the way to get a rectangle whose size is exact. See [Sprites](sprites.md).

### A letter size of zero or less

A letter size of 0 across makes every glyph 0 wide, so any word does the work of the underscore, and scripts use that. A letter size below 0 down makes `pitch` negative, and the box thinner than its padding: -0.25 gives a line 2.6 pixels high on a screen of 1080 rows. Both were seen in [pictures of the game](pictures.md). Letters drawn at a size below 0 were not.

### No lines at all

A string that ends in a space can break into no lines. Then `N` is 0 and the box is 8 pixels high: the padding and nothing else. A string of one space does that, on a server that does not trim it.

`N` is held in one byte. A string with more than 255 lines wraps around to a small number.

## Example: a box of three lines at two resolutions

A left aligned TextDraw at (200, 150), with a letter size of 0.3 by 1.5, `sizeX = 440`, and a text that breaks into three lines.

| Value          | 640 by 480                       | 1920 by 1080                     |
| -------------- | -------------------------------- | -------------------------------- |
| `sx`, `sy`     | 1 and 1.0714                     | 3 and 2.4107                     |
| `X`, `Y`       | 200 and 160.714                  | 600 and 361.607                  |
| `Sy`           | `1.5 * 1.0714 / 2 = 0.8036`      | `1.5 * 2.4107 / 2 = 1.8080`      |
| `pitch`        | 14.464                           | 32.545                           |
| Left           | `200 - 4 = 196`                  | `600 - 4 = 596`                  |
| Right          | `440 + 4 = 444`                  | `1320 + 4 = 1324`                |
| Top            | `160.714 - 4 = 156.714`          | `361.607 - 4 = 357.607`          |
| Bottom         | `160.714 + 43.393 + 4 = 208.107` | `361.607 + 97.634 + 4 = 463.241` |
| Size in pixels | 248 by 51.393                    | 728 by 105.634                   |
| Size in units  | 248 by 47.97                     | 242.67 by 43.82                  |

The text takes 40.5 units of height on both screens. The rest is the padding: 7.47 units on the small screen, 3.32 on the large one.

## What this means for the editor

- A box has no handles of its own. Dragging its right edge changes `sizeX` for left aligned text, or `sizeY` for centered text. Its height changes only with `letterY` or with the number of lines.
- The rectangle is computed at the chosen resolution, with its 4 pixels, and not scaled from another one.

## How this is known

| Rule                                              | Known from    | Where                                                                                                                             |
| ------------------------------------------------- | ------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| The box is the background of the text             | source        | `gta-m` `font.cpp` (`PrintString`); `samp-r3` `CTextDraw.cpp`                                                                     |
| No box for an empty string or a leading asterisk  | source        | `gta-m` `font.cpp` (`PrintString`)                                                                                                |
| The four edges                                    | source, game  | `gta-m` `font.cpp` (`GetTextRect`), `font.h`; `gta-r` `Font.cpp`; the boxes of the [pictures](pictures.md), all of one line       |
| The padding is 4 and is not scaled                | source, game  | `gta-m` `font.h`, `font.cpp`. Cross-checked with `leonardo541` and `samp-web`, and seen on three screens: [pictures](pictures.md) |
| The line count comes from the line breaking loop  | source        | `gta-m` `font.cpp` (`GetTextRect`, `GetNumberLines`)                                                                              |
| Solid at alpha 255, blended otherwise             | source, game  | `gta-m` `sprite2d.cpp` (`DrawRect`), and the [pictures](pictures.md)                                                              |
| No check on the order of the edges                | source        | `gta-m` `sprite2d.cpp` (`DrawRect`, `SetVertices`)                                                                                |
| Culling is off in the 2D pass                     | source        | `gta-r` `app_game.cpp` (`Render2dStuff`)                                                                                          |
| An inverted box is drawn                          | derived, game | From the two rows above. Seen turned around across: [pictures](pictures.md)                                                       |
| The box is drawn before its text                  | source, game  | `gta-m` `font.cpp` (`PrintString`), and the [pictures](pictures.md)                                                               |
| The height formula for a box with no text         | derived, game | From the bottom edge with `N = 1`, and the boxes of the [pictures](pictures.md), of letter sizes from -0.28 to 23                 |
| A box of no lines, and the count held in one byte | derived       | From the loop and from `GetTextRect`. Not seen in game                                                                            |
| The worked example                                | derived       | Computed from the rules                                                                                                           |

The keys in the last column are listed in [Sources](sources.md).
