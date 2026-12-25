# Outline and shadow

Part of [How the game draws a TextDraw](../rendering.md).

An outline and a shadow are the same trick. Before the game draws a line of text, it draws the whole line again, shifted, in the background color. A shadow is one such copy. An outline is eight.

## One or the other

A TextDraw never has both.

- If the outline is not 0, the text has an outline and the shadow value is not used.
- Otherwise the text has a shadow, of the shadow's size. A shadow of 0 is no shadow.

The client makes that choice, and the font code enforces it as well: setting an outline clears the shadow and setting a shadow clears the outline.

## The size is a signed byte

Both values travel as one byte, and the game reads that byte as a signed number.

```text
size = byte          for a byte of 0 to 127
size = byte - 256    for a byte of 128 to 255
```

A script that sets -1 sends 255, and the game takes it as -1. A script that sets 200 gets -56.

## The copies

All offsets are from the place the line itself is drawn. `d` is the shadow's size and `e` the outline's.

A shadow is one copy:

| Copy | Across   | Down     |
| ---- | -------- | -------- |
| 1    | `d * sx` | `d * sy` |

That is `d` units to the right and `d` units down. A negative shadow goes left and up.

An outline is eight copies, in this order:

| Copy | Across    | Down      |
| ---- | --------- | --------- |
| 1    | `e * sx`  | `-e * sy` |
| 2    | `-e * sx` | `-e * sy` |
| 3    | `e * sx`  | `e * sy`  |
| 4    | `-e * sx` | `e * sy`  |
| 5    | `e * sx`  | 0         |
| 6    | `-e * sx` | 0         |
| 7    | 0         | `e * sy`  |
| 8    | 0         | `-e * sy` |

After the copies, the line itself is drawn on top.

An outline is not a stroke around the letters. It is eight stamps of the letters, `e` units away in eight directions. When `e` is larger than the letters are thick, the stamps come apart and gaps show between them.

Every line of a wrapped text gets its own copies.

## An outline makes text wider

The outline's size is added to the width of every glyph before the pen moves. See the advance in [Text](text.md).

```text
advance = (width + e) * Sx
```

This goes for the blanks and spaces too, for the eight copies, and for the measuring that breaks lines. So turning an outline on changes where the text wraps, how wide a centered line is, and where right aligned text starts.

A shadow adds nothing.

A negative outline draws its eight copies in the same eight places, because the pattern is symmetric. It makes every advance smaller, so the text is tighter.

### Example: the width of an outlined word

`Hello` in font 1, proportional, with a letter size of 0.48 across. Its five widths add up to 80.

| Outline         | Sum of `width + e` | In units | At 1920 by 1080 |
| --------------- | ------------------ | -------- | --------------- |
| 0               | 80                 | 38.4     | 115.2 pixels    |
| 1               | 85                 | 40.8     | 122.4 pixels    |
| 2               | 90                 | 43.2     | 129.6 pixels    |
| -1, sent as 255 | 75                 | 36       | 108 pixels      |

## Colors

| What       | Color                                                       |
| ---------- | ----------------------------------------------------------- |
| Every copy | The background color, with the background color's own alpha |
| The line   | The text color, with the text color's own alpha             |

- Color tokens in the text do not recolor the copies. A shadow stays in the background color from the first glyph to the last.
- Button sprites are not drawn in the copies.
- The line keeps its own alpha when it has a shadow or an outline. One of the sources restores only the red, green and blue of the text color after the copies, which would give the text the background color's alpha. The original machine code restores all four bytes. This question is closed.

## Glyphs of a copy can be dropped on their own

Each copy is tested against the edges of the screen with its own position. A copy can lose glyphs the line keeps, and keep glyphs the line loses. See the rule in [Text](text.md).

## What it costs

A glyph is one rectangle. Blanks draw none.

| Text has   | Rectangles for each visible glyph | Entries in the font buffer for each line |
| ---------- | --------------------------------- | ---------------------------------------- |
| Neither    | 1                                 | 1                                        |
| A shadow   | 2                                 | 2                                        |
| An outline | 9                                 | 9                                        |

A text can be 799 bytes long, so one outlined TextDraw can be 7,191 rectangles. The editor's renderer is sized in rectangles, not in TextDraws.

The entries matter for more than speed. The font buffer is small, and an outline fills it nine times as fast, which changes what is drawn over what. See [Draw order](order.md).

## The default

A new TextDraw has a shadow of 2 and a background color of opaque black. Text that should have no shadow needs `TextDrawSetShadow` set to 0.

## How this is known

| Rule                                                           | Known from    | Where                                                                                                                                                                                                                               |
| -------------------------------------------------------------- | ------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| The client sets the outline if it is not 0, else the shadow    | source        | `samp-r3` `CTextDraw.cpp`; `samp-r5` `closure_textdraw_render_text.cpp`; `samp-2008`; `libsamp` trace                                                                                                                               |
| Setting one clears the other                                   | source        | `gta-m` `font.cpp` (`SetEdge`, `SetDropShadowPosition`)                                                                                                                                                                             |
| Both values are one byte on the wire                           | source        | `omp` `Shared/NetCode/textdraw.hpp`                                                                                                                                                                                                 |
| The game reads them as signed                                  | source        | `gta-m` `font.h` and the original machine code of `RenderString`. `gta-r` declares them unsigned                                                                                                                                    |
| One shadow copy, eight outline copies, their offsets and order | source, game  | `gta-m` `font.cpp` (`RenderString`) and the original machine code, and the [pictures](pictures.md), where the eight copies of an outline of 5 stand apart                                                                           |
| The outline is added to every advance                          | source, game  | `gta-m` `font.cpp` (`GetCharacterSize`, `RenderString`, `RenderFontBuffer`), and the [pictures](pictures.md)                                                                                                                        |
| What a negative size does                                      | derived, game | From the signed read and the offsets. The shadow was seen, the outline was not: [pictures](pictures.md)                                                                                                                             |
| Copies use the background color with its alpha                 | source, game  | `gta-m` `font.cpp` (`RenderString`), and the [pictures](pictures.md)                                                                                                                                                                |
| Tokens do not recolor the copies, buttons are skipped          | source, game  | `gta-m` `font.cpp` (`RenderFontBuffer`, `ParseToken`). The first half was seen: [pictures](pictures.md)                                                                                                                             |
| The line keeps the text color's alpha                          | source, game  | The original machine code of `RenderString`, recovered from the history of `gta-m`. `gta-r` differs and is wrong here. Letters of an alpha of 255 and of 170 were seen over copies of one of 150 and of 51: [pictures](pictures.md) |
| The cost in rectangles and entries                             | derived       | From the copies                                                                                                                                                                                                                     |
| The default shadow and background color                        | source        | `omp` `Server/Components/TextDraws/textdraw.hpp`; `samp-2008`                                                                                                                                                                       |

The keys in the last column are listed in [Sources](sources.md).
