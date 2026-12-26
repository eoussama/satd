# Text

Part of [How the game draws a TextDraw](../rendering.md).

Fonts 0 to 3 draw text. The client does not draw it: it sets the state of the game's font code, called `CFont`, and has it print the string. This part covers that state, the two sheets the glyphs are cut from, and how one byte of text becomes one textured rectangle and one step of the pen. How lines are broken and aligned is in [Line breaking and alignment](layout.md).

## What the client sets

For every text TextDraw, on every frame, in this order:

| Font state          | Set to                                                                           |
| ------------------- | -------------------------------------------------------------------------------- |
| Scale               | `Sx = letterX * sx` across, `Sy = letterY * sy / 2` down                         |
| Color               | The text color, or the hover color while the cursor is over it                   |
| Justify             | Off                                                                              |
| Orientation         | Right if the right flag is set, else center if the center flag is set, else left |
| Wrap edge           | `sizeX * sx`                                                                     |
| Center size         | `sizeY * sx`                                                                     |
| Background          | On if the TextDraw uses a box. Its border is always off                          |
| Background color    | The box color                                                                    |
| Proportional        | The proportional flag                                                            |
| Drop color          | The background color                                                             |
| Edge or drop shadow | The outline if it is not 0, otherwise the shadow                                 |
| Font style          | The font                                                                         |

Then it prints the string at `(X, Y)` and sets the edge back to 0.

The names on the left are the game's. The game calls the box a background, the outline an edge, and the color of the shadow and the outline a drop color. The scripting API calls that last one the background color.

The font code has three more values that the client leaves alone.

- The right justify wrap. It decides where right aligned text wraps and where its box starts, and it holds whatever the game's own HUD last put there. See [Line breaking and alignment](layout.md).
- The alpha fade, which scales the alpha of every color the font code is given. The game's help box sets it and puts it back to 255, where it does nothing.
- The slant. The game only ever sets it to 0.

Before printing, the client calls the game routine that fills numbers into a string, but in a way that does nothing. If the text has a `~k~` token, it calls the routine that replaces key tokens with key names. See [Inline tokens](tokens.md).

## The four fonts

| Font | Name      | Sheet   | Width table | Rows of the sheet      | What open.mp calls it |
| ---- | --------- | ------- | ----------- | ---------------------- | --------------------- |
| 0    | Gothic    | `font2` | 0           | Upper, read directly   | Beckett Regular       |
| 1    | Subtitles | `font1` | 1           | Upper, read directly   | Aharoni Bold          |
| 2    | Menu      | `font2` | 0           | Lower, through a remap | Bank Gothic           |
| 3    | Pricedown | `font1` | 1           | Lower, through a remap | Pricedown             |

Fonts 0 and 1 have capital and small letters. Fonts 2 and 3 have one set of letters: a capital and its small letter draw the same glyph.

The names in the second column are the ones this project uses. The typeface names in the last column are labels from the open.mp SDK, not something the game says. Font 1 in particular matches no single known typeface.

## The two sheets

The glyphs are bitmaps, not outlines. They live in `models/fonts.txd`, in two textures named `font1` and `font2`.

| Fact         | Value                                                   |
| ------------ | ------------------------------------------------------- |
| Size         | 512 by 512 texels each                                  |
| Format       | DXT3, one mip level                                     |
| Color        | White everywhere. Only the alpha carries the shapes     |
| Grid         | 16 columns of 32 texels                                 |
| Rows 0 to 11 | 40 texels high                                          |
| Row 12       | 32 texels high, because the sheet ends at 512           |
| Cells        | 208, numbered 0 to 207 from the top left, row after row |

A cell's number is called its slot.

```text
column = slot mod 16
row    = floor(slot / 16)
```

Both sheets are laid out the same way.

| Rows    | Slots      | Holds                                              |
| ------- | ---------- | -------------------------------------------------- |
| 0 and 1 | 0 to 31    | Space, punctuation, digits                         |
| 2 and 3 | 32 to 63   | Capital letters                                    |
| 4 and 5 | 64 to 95   | Small letters                                      |
| 6 to 8  | 96 to 143  | Accented letters                                   |
| 9 to 12 | 144 to 207 | The second font: digits, letters, accented letters |

The upper rows of `font2` are font 0 and its lower rows are font 2. The upper rows of `font1` are font 1 and its lower rows are font 3.

## From a byte to a slot

The game reads the text one byte at a time.

```text
id = (byte - 32) mod 256
```

1. If `id` is 63, the slot is 0. Byte 95 is the underscore, so an underscore is a blank.
2. Otherwise, for fonts 0 and 1: `id` 145 becomes slot 64, any `id` above 155 becomes slot 0, and every other `id` is its own slot.
3. Otherwise, for fonts 2 and 3: the slot comes from the remap below.

Slot 0 is the blank. It draws nothing and moves the pen by its width, like a space.

### The remap of fonts 2 and 3

Font 3 checks these first.

| `id` | Byte   | Character   | Slot   |
| ---- | ------ | ----------- | ------ |
| 1    | 33     | `!`         | 208    |
| 4    | 36     | `$`         | 93     |
| 7    | 39     | `'`         | 206    |
| 8, 9 | 40, 41 | `(` and `)` | 94, 95 |
| 14   | 46     | `.`         | 207    |
| 26   | 58     | `:`         | 154    |

Then fonts 2 and 3 both use these.

| `id`       | Byte       | Character               | Slot                   |
| ---------- | ---------- | ----------------------- | ---------------------- |
| 6          | 38         | `&`                     | 10                     |
| 16 to 25   | 48 to 57   | `0` to `9`              | `id + 128`, 144 to 153 |
| 31         | 63         | `?`                     | 91                     |
| 33 to 58   | 65 to 90   | `A` to `Z`              | `id + 122`, 155 to 180 |
| 62         | 94         | `^`                     | 32                     |
| 65 to 90   | 97 to 122  | `a` to `z`              | `id + 90`, 155 to 180  |
| 96 to 118  | 128 to 150 | Accented capitals and ß | `id + 85`, 181 to 203  |
| 119 to 140 | 151 to 172 | Accented small letters  | `id + 62`, 181 to 202  |
| 141, 142   | 173, 174   | Ñ and ñ                 | 204                    |
| 143        | 175        | ¿                       | 205                    |

Any other `id` is its own slot. So in fonts 2 and 3 the punctuation that is not listed is drawn from the upper rows, in the look of font 0 or font 1.

### Slot 208

Slot 208 does not exist on the sheet. The remap sends only the exclamation mark of font 3 to it. For that one case the game draws slot 0 of `font1`, which holds font 3's exclamation mark where a space would be, and moves the pen by the width the table gives for slot 208, which is 10. The glyph is drawn in the tall rectangle, `20 * Sy` high, because the game has already turned the slot into 0 when it picks the height.

One of the sources treats slot 208 as a blank and draws nothing for it. The decompilation that matches the original bytes draws slot 0, and the stock sheet has the glyph waiting there.

### Bytes with no cell

In fonts 0 and 1 every byte has a defined result, because an `id` above 155 is a blank.

In fonts 2 and 3, bytes below 32 and bytes above 239 give an `id` of 208 or more that the remap leaves alone. The game checks such an `id` against neither its sheets nor its width tables.

| `id`       | Byte                | Drawn                                                                               | Width read                                                                                        |
| ---------- | ------------------- | ----------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| 208        | 240                 | Font 2: a rectangle from below the sheet. Font 3: slot 0, like its exclamation mark | The width of slot 208, which the table has                                                        |
| 209        | 241                 | A rectangle from below the sheet                                                    | The table's own fixed width, which is kept right after it                                         |
| 210 to 255 | 242 to 255, 0 to 31 | A rectangle from below the sheet                                                    | Font 2: the widths of slots 0 to 45 of table 1, which lies right after table 0. Font 3: not known |

A rectangle from below the sheet is `32 * Sx` wide and `16 * Sy` high, as for any slot from 192 on. Font 3 reads the width of an `id` from 210 on in the memory that follows both tables, which holds no font data. The editor treats all these bytes as invalid in fonts 2 and 3.

The font code itself makes such an `id` in one case, which no check on the text can catch: after a token that ends a line it prints `id` 224. See [Inline tokens](tokens.md).

## The character set

The bytes are the game's own set. They are not Unicode and not Windows-1252.

| Bytes      | Draws                                                                                                 |
| ---------- | ----------------------------------------------------------------------------------------------------- |
| 32         | A space: nothing, and the pen moves                                                                   |
| 33 to 125  | The ASCII character of that number, with the exceptions below                                         |
| 95         | The underscore: a blank as wide as a space, where a line cannot break                                 |
| 126        | Nothing. A tilde starts a token and cannot be drawn                                                   |
| 127        | Slot 95, which holds no character of its own: empty on `font2`, a bracket on `font1`                  |
| 128 to 150 | À Á Â Ä Æ Ç È É Ê Ë Ì Í Î Ï Ò Ó Ô Ö Ù Ú Û Ü ß                                                         |
| 151 to 172 | à á â ä æ ç è é ê ë ì í î ï ò ó ô ö ù ú û ü                                                           |
| 173, 174   | Ñ ñ                                                                                                   |
| 175        | ¿                                                                                                     |
| 176 to 187 | Slots 144 to 155 of the lower rows, read directly. In fonts 0 and 1, byte 177 goes to slot 64 instead |
| 188 to 255 | In fonts 0 and 1, a blank. In fonts 2 and 3, bytes up to 239 are slots 156 to 207, read directly      |

There are no other accented letters, and no letters outside the Latin alphabet. Clients made for other alphabets replace `fonts.txd` and `fonts.dat`.

A script has to put these byte values in the string itself. The letter é is byte 158 here and byte 233 in Windows-1252.

### Cells that do not hold their character

On the stock sheets some cells hold something else than the character their position stands for, and some are empty. An empty cell still moves the pen by its width.

On `font2`, for fonts 0 and 2:

| Byte   | Character    | Font 0 draws                            | Font 2 draws    |
| ------ | ------------ | --------------------------------------- | --------------- |
| 35     | `#`          | Nothing                                 | Nothing         |
| 38     | `&`          | Nothing                                 | An ampersand    |
| 40, 41 | `(` and `)`  | Parentheses drawn square, like brackets | The same        |
| 42     | `*`          | An ampersand                            | An ampersand    |
| 63     | `?`          | Nothing                                 | A question mark |
| 64     | `@`          | ¡                                       | ¡               |
| 91     | `[`          | Nothing                                 | Nothing         |
| 93     | `]`          | A star                                  | A star          |
| 94     | `^`          | ¡                                       | ¡               |
| 96     | Backquote    | Nothing                                 | Nothing         |
| 123    | `{`          | A question mark                         | A question mark |
| 124    | Vertical bar | A degree sign                           | A degree sign   |
| 125    | `}`          | Nothing                                 | Nothing         |
| 175    | ¿            | Nothing                                 | ¿               |

On `font1`, for fonts 1 and 3:

| Byte | Character    | Font 1 draws               | Font 3 draws    |
| ---- | ------------ | -------------------------- | --------------- |
| 42   | `*`          | An ampersand               | An ampersand    |
| 64   | `@`          | ¡, the heavy one of font 3 | ¡               |
| 94   | `^`          | ¡                          | ¡               |
| 123  | `{`          | A question mark            | A question mark |
| 124  | Vertical bar | A degree sign              | A degree sign   |
| 125  | `}`          | A dollar sign              | A dollar sign   |

In font 3 the parentheses are drawn square too, like brackets.

The empty cells of `font2` are slots 0, 3, 6, 31, 59, 63, 64, 93, 94, 95, 143, 154, 206 and 207. The only empty cell of `font1` is slot 63. Its slot 0 is not empty: it holds the exclamation mark of font 3.

A player who has replaced the font files sees whatever their own sheets hold.

### The inverted exclamation mark

The set has no byte for ¡ among the accented letters. Each sheet holds the mark twice, in the cells of two ASCII characters: slot 32, the cell of `@`, and slot 62, the cell of `^`.

| Byte | Character | Fonts 0 and 1 draw | Fonts 2 and 3 draw         |
| ---- | --------- | ------------------ | -------------------------- |
| 64   | `@`       | Slot 32            | Slot 32                    |
| 94   | `^`       | Slot 62            | Slot 32, through the remap |

Slot 62 holds the mark of the sheet's first font, and slot 32 that of its second. On `font2` the two are much alike. On `font1` they are not: slot 62 is the mark of font 1, a dot over a bar, and slot 32 is the heavy mark of font 3, a short block over a tall one.

So byte 94 draws ¡ in every font, each in its own look. It is the byte the editor writes for ¡. Byte 64 draws ¡ in every font too, but fonts 0 and 1 get the mark of the other font of their sheet. In font 1 that is the heavy mark of font 3, which reads as a solid block among the letters of font 1.

### The game's own table

The game has a table that turns a character of Latin-1 into a byte of this set. It uses it to show the key a player has bound, when that key is a character. The table has 51 entries. 48 of them are the accented letters and the ¿ of bytes 128 to 175. The other three give bytes that the stock sheets draw something else for:

| Character | Byte the table gives | What the stock sheets draw for that byte                                          |
| --------- | -------------------- | --------------------------------------------------------------------------------- |
| ¡         | 176                  | Slot 144 in all four fonts, which holds the digit `0` of fonts 2 and 3            |
| ´         | 177                  | Font 0: nothing. Font 1: a grave accent. Fonts 2 and 3: slot 145, their digit `1` |
| º         | 95                   | Nothing. Byte 95 is the underscore, which is a blank                              |

Fonts 0 and 1 send byte 177 to slot 64, the cell of the backquote, which is empty on `font2` and holds a grave accent on `font1`.

The editor goes by the sheets and not by these three entries. It writes ¡ as byte 94, and has no byte for ´ and º: such a character is reported and left out of the text. Read back from a script, byte 94 is a `^` and byte 64 an `@`, which is what a script writes them as, and bytes 176 and 177 are not taken for ¡ and ´. That is what `encodeText` and `decodeText` of `@satd/fonts` do.

The table has no entry for the other accented letters of Latin-1, such as Ã, Å, Õ and Ø. The game has no glyph for them.

## The glyph rectangle

A glyph is one textured rectangle. Its top left corner is at the pen, a position in pixels.

| Slots      | Width     | Height    | In units                         |
| ---------- | --------- | --------- | -------------------------------- |
| 0 to 191   | `32 * Sx` | `20 * Sy` | `32 * letterX` by `10 * letterY` |
| 192 to 207 | `32 * Sx` | `16 * Sy` | `32 * letterX` by `8 * letterY`  |

The rectangle is always `32 * Sx` wide, whatever the glyph's own width. The pen moves by less than that, so the rectangles of neighbors overlap. Their empty texels overlap and nothing shows.

### The part of the sheet it samples

The game does not sample the whole cell. It cuts a little off the edges, so that the neighbors do not bleed in.

```text
u0 = column / 16
v0 = row / 12.8
```

| Slots      | Left `u` | Right `u`     | Top `v`       | Bottom `v`                                                       |
| ---------- | -------- | ------------- | ------------- | ---------------------------------------------------------------- |
| 0 to 191   | `u0`     | `u0 + 0.0615` | `v0 + 0.0021` | `v0 + 0.076025`                                                  |
| 192 to 207 | `u0`     | `u0 + 0.0615` | `v0 + 0.0021` | `v0 + 0.062125` at the left corner, `v0 + 0.063125` at the right |

`u` and `v` run from 0 to 1 over the sheet. Multiplied by 512 they are texels:

| Slots      | Texels across                     | Texels down                                                 |
| ---------- | --------------------------------- | ----------------------------------------------------------- |
| 0 to 191   | `32 * column` to that plus 31.488 | `40 * row + 1.0752` to `40 * row + 38.9248`                 |
| 192 to 207 | `32 * column` to that plus 31.488 | 481.0752 to 511.808 at the left corner, 512.32 at the right |

The rectangle is drawn as two triangles, cut from its top left corner to its bottom right one. One has the top left, the top right and the bottom right corners, and the other the bottom left, the top left and the bottom right corners. Inside a triangle, a texture coordinate comes from the three corners of that triangle alone.

For a tall glyph the cut does not show: both bottom corners have the same `v`. For a short glyph they are 0.001 apart, which is about half a texel, and the two halves read the sheet differently.

| Half of the rectangle      | How `v` runs in it                                                                                    |
| -------------------------- | ----------------------------------------------------------------------------------------------------- |
| Upper right, above the cut | From the top `v` down toward `v0 + 0.063125`, that of the right corner, the same all the way across   |
| Lower left, below the cut  | From the top `v` down toward `v0 + 0.062125` at the left edge and `v0 + 0.063125` at the right corner |

So the upper right half of a short glyph goes by the bottom right corner alone. Its `v` grows with the height in the rectangle and does not change across it. In the lower left half, `v` also grows from left to right, by 0.001 over the width of the rectangle.

So a tall glyph samples 31.488 by 37.8496 texels of its 32 by 40 cell. The numbers come from the game's constants: 0.0615 is `1 / 16 - 0.001`, 0.076025 is `1 / 12.8 - 0.0021`, 0.062125 is `1 / 12.8 - 0.016` and 0.063125 is `1 / 12.8 - 0.015`.

An editor that copies whole 32 by 40 cells is off by about a texel at the edges.

## The advance

After each byte the pen moves to the right by the advance.

```text
advance = (width + edge) * Sx
```

| Term    | Value                                                                                                             |
| ------- | ----------------------------------------------------------------------------------------------------------------- |
| `width` | With proportional on, the width of the slot from the font's width table. With it off, the table's one fixed width |
| `edge`  | The outline, as a signed number, when the outline is not 0. Otherwise 0                                           |

In units the advance is `(width + edge) * letterX`.

- There is no kerning. The advance depends on the one byte only.
- A blank and a space move the pen by the width of slot 0: 12 in fonts 0 and 2, 15 in fonts 1 and 3.
- An outline makes every advance larger by its size, blanks included, so outlined text is wider. A shadow changes nothing. See [Outline and shadow](outline-shadow.md).
- With proportional off every byte moves the pen by the fixed width: 27 in fonts 0 and 2, 20 in fonts 1 and 3. The glyph is still drawn at the pen, not centered in that width.

## The line pitch

Each line starts one pitch below the line before it.

```text
pitch = 18 * Sy
```

In units that is `9 * letterY`. A tall glyph's rectangle is `10 * letterY` units high, so the rectangles of two lines overlap by `1 * letterY` units.

## Glyphs that start off the screen

Before it draws a glyph, the game tests the pen position `(px, py)`:

```text
skip the glyph when px < 0, px > W, py < 0 or py > H
```

The glyph is skipped whole. It is not clipped. A glyph whose corner is one pixel left of the screen disappears, although nearly all of it would be visible. The pen still moves, so the glyphs after it are where they would have been. A [picture of the game](pictures.md) shows a name that starts 15 pixels left of the screen without its first letter.

The test is made for each copy of the text on its own. A shadow is a copy drawn lower and further right, so text placed just above or left of the screen can lose its letters and keep its shadow.

A glyph that starts just inside the right or bottom edge is drawn, and the screen cuts off what does not fit.

## Text that draws nothing

- An empty string draws nothing: no text and no box. The client also stores no click area for it.
- A string whose first byte is an asterisk draws nothing: no text and no box.

A string that ends in a space loses its last line. That follows from how lines are broken, and is covered in [Line breaking and alignment](layout.md).

To get a box with no text, the string is one underscore.

## The width tables

The widths are data. They come from `data/fonts.dat`, a text file.

```text
[TOTAL_FONTS]
2

[FONT_ID]
0

[PROP]
(26 lines of 8 numbers: the widths of slots 0 to 207)

[UNPROP]
(one number: the fixed width)

[REPLACEMENT_SPACE_CHAR]
(one number: the width of slot 208)
```

The block from `[FONT_ID]` on comes twice, once for each table. A line that starts with `#` is a comment, and so is what follows the eighth number of a width line.

| Table | Fonts   | Sheet   | Fixed width | Width of slot 208 | First eight widths            |
| ----- | ------- | ------- | ----------- | ----------------- | ----------------------------- |
| 0     | 0 and 2 | `font2` | 27          | 10                | 12, 13, 13, 28, 28, 28, 28, 8 |
| 1     | 1 and 3 | `font1` | 20          | 10                | 15, 9, 17, 27, 20, 34, 23, 12 |

This reference does not repeat the 416 widths, and the code does not hold them either. They are Rockstar's, and the project ships no file of Rockstar's, the width tables of `fonts.dat` included: that is the policy of [The game files the editor reads](../assets.md#policy). The widths come from the user's own `data/fonts.dat`, which `@satd/fonts` reads with `parseFontData`. The same reference has the format as the game reads it, under [data/fonts.dat](../assets.md#datafontsdat).

The game keeps each table in memory as one record of 210 bytes:

| Bytes    | Holds                        |
| -------- | ---------------------------- |
| 0 to 207 | The widths of slots 0 to 207 |
| 208      | The width of slot 208        |
| 209      | The fixed width              |

The two records lie one after the other, 420 bytes in all.

### Telling the stock tables

The package tells the stock tables without holding them, by a fingerprint of each: what its 208 widths add up to, and a hash of its record, byte after byte. The hash is FNV-1a in 32 bits. `isStockFontData` takes the fingerprints of the two tables it is given and compares them with these, which the package keeps as `STOCK_FONT_FINGERPRINTS`:

| Table | Sum of the 208 widths | FNV-1a of the record |
| ----- | --------------------- | -------------------- |
| 0     | 4479                  | `0x7D9C6F6F`         |
| 1     | 3906                  | `0xCC16BC99`         |

A fingerprint tells a table that was changed, by hand or by a tool, from the stock one. It is no proof against a table made on purpose to have the fingerprint of another. The tests of the package have no stock widths, so they cannot work the two hashes out. They hold them to the numbers above, and test the fingerprint itself on tables they make up.

Anyone with the game can check their own file more strictly. Parsed, laid out as the two records and hashed, a stock `fonts.dat` gives the values below. They were computed from the file whose own hash is in [Sources](sources.md), and so were the fingerprints.

| What                    | SHA-256                                                            |
| ----------------------- | ------------------------------------------------------------------ |
| Record of table 0       | `3b576d9c0f42449dc14f9b37797be9705a6ef2144752912f3e54d00c9a530117` |
| Record of table 1       | `f38fcb2d6441217931f41c0d80ccd6926c4edf92ea44343f7633f58e29ecdbfc` |
| Both records, 420 bytes | `81be5057d6055217af34f96a624874daea0214d18acef2132fa3874134904caf` |

Font data that is not the stock one is not refused. Text laid out with it is laid out as its owner's game does, and not as other players' games do. See [Differences and targets](targets.md).

### Before the file is given

Until the user has given their `fonts.dat`, text is laid out with a stand-in, `APPROXIMATE_FONT_DATA`. It gives every glyph of every font one width, 16, which is half a cell, with proportional on or off. The 16 is a round number chosen for this project. It is not a measure of the game's tables.

The game gives the same text other widths and breaks its lines elsewhere. Whatever is shown with the stand-in has to be marked as approximate.

Do not take the tables from another tool without checking them. One editor has the two fixed widths swapped, and modified copies of `fonts.dat` circulate, one of them with the same table for both fonts.

## Example: one glyph at 1920 by 1080

The letter `A` in font 1, with the default letter size of 0.48 by 1.12.

| Step             | Value                                                         |
| ---------------- | ------------------------------------------------------------- |
| `sx`, `sy`       | 3 and 2.4107                                                  |
| `Sx`             | `0.48 * 3 = 1.44`                                             |
| `Sy`             | `1.12 * 2.4107 / 2 = 1.35`                                    |
| `id`             | `65 - 32 = 33`                                                |
| Slot             | 33, so column 1 and row 2                                     |
| Rectangle        | `32 * 1.44 = 46.08` pixels wide, `20 * 1.35 = 27` pixels high |
| Texels sampled   | 32 to 63.488 across, 81.0752 to 118.9248 down                 |
| Width of slot 33 | 22                                                            |
| Advance          | `22 * 1.44 = 31.68` pixels, which is 10.56 units              |
| Pitch            | `18 * 1.35 = 24.3` pixels, which is 10.08 units               |

About 31.5 by 37.8 texels are spread over 46.08 by 27 pixels. The glyph is stretched across and squeezed down, which is why game text looks soft.

## How this is known

| Rule                                                        | Known from   | Where                                                                                                                                                                                            |
| ----------------------------------------------------------- | ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| The font state the client sets, and its order               | source, game | `samp-r3` `CTextDraw.cpp`; `samp-r5` `closure_textdraw_render_text.cpp`; `samp-r4` section 14.2; `samp-2008`; `libsamp` trace of the original client                                             |
| The right justify wrap is never set                         | source       | The same four, and a commented-out call in `samp-2008`                                                                                                                                           |
| The alpha fade is back at 255, the slant is always 0        | source       | `gta-m` `hud.cpp`, `font.cpp`                                                                                                                                                                    |
| Numbers are never filled in                                 | source       | `samp-dashr` `saco/game/font.cpp`; `samp-r3` `FontMenuPad.cpp`                                                                                                                                   |
| Which font uses which sheet, table and rows                 | source, game | `gta-m` `font.cpp` (`SetFontStyle`); `gta-r` `Font.cpp`; the four fonts of the [pictures](pictures.md)                                                                                           |
| The typeface names                                          | source       | `omp-sdk` `textdraws.hpp`. Labels only                                                                                                                                                           |
| Sheet size, format, mip level, white color                  | file         | `stock` `models/fonts.txd`, decoded                                                                                                                                                              |
| The grid of 16 by 12.8 cells                                | source       | `gta-m` `font.h`, `font.cpp` (`PrintChar`)                                                                                                                                                       |
| `id`, the blank, the rule for fonts 0 and 1                 | source       | `gta-m` `font.cpp` (`RenderFontBuffer`, `GetCharacterSize`, `RemapCharacterWithoutGraphic`)                                                                                                      |
| The remap of fonts 2 and 3                                  | source, game | `gta-m` `font.cpp` (`FindSubFontCharacter`); `gta-r` `Font.cpp`. Seen for letters, digits, parentheses and other signs of font 2, and for letters and a digit of font 3: [pictures](pictures.md) |
| Slot 208 draws slot 0 in font 3                             | source, file | `gta-m` `font.cpp` (`PrintChar`), which its project records as matched; `stock` `models/fonts.txd`, where slot 0 of `font1` holds the glyph. `gta-r` makes it a blank                            |
| What an `id` of 208 or more draws and reads                 | source       | `gta-m` `font.cpp` (`PrintChar`, `GetRenderedCharacterWidth`), `font.h` (the record of 210 bytes, two of them in a row)                                                                          |
| Accented letters at bytes 128 to 175, and no other alphabet | source, file | `gta-m` `font.cpp` (the table that maps Latin-1 to these bytes); `stock` `data/fonts.dat` comments and `models/fonts.txd`                                                                        |
| Cells that do not hold their character, empty cells         | file, game   | `stock` `models/fonts.txd`, decoded and read by eye. Seen for the parentheses: [pictures](pictures.md)                                                                                           |
| The two cells of ¡, and what bytes 64 and 94 draw           | source, file | `gta-m` `font.cpp` (`FindSubFontCharacter`); `stock` `models/fonts.txd`, decoded and read by eye                                                                                                 |
| The 51 entries of the game's table, and where it is used    | source       | `gta-m` `font.cpp` (`foreign_table`, `character_code`), `ControllerConfig.cpp`                                                                                                                   |
| What the sheets draw for the three other entries            | source, file | `gta-m` `font.cpp` (`RemapCharacterWithoutGraphic`, `FindSubFontCharacter`); `stock` `models/fonts.txd`, decoded and read by eye                                                                 |
| Rectangle size and the sampled part of the cell             | source, game | `gta-m` `font.cpp` (`PrintChar`), `font.h`, and the [pictures](pictures.md)                                                                                                                      |
| The two triangles a rectangle is drawn as                   | source       | `gta-m` `sprite2d.h` (`AddTrilistIndices`), `sprite2d.cpp` (`AddToBuffer`, `SetVertices`)                                                                                                        |
| Which bottom `v` each half of a short glyph reads           | derived      | From the two rows above. Not seen in game                                                                                                                                                        |
| The advance, with and without proportional                  | source, game | `gta-m` `font.cpp` (`GetCharacterSize`, `RenderFontBuffer`). Without it seen in font 1 only: [pictures](pictures.md)                                                                             |
| The pitch                                                   | source, game | `gta-m` `font.cpp` (`ProcessCurrentString`), `font.h`, and the [pictures](pictures.md)                                                                                                           |
| Whole glyphs are skipped off the screen                     | source, game | `gta-m` `font.cpp` (`PrintChar`). Seen at the left edge of the screen: [pictures](pictures.md). The other three edges were not seen                                                              |
| Empty strings and a leading asterisk                        | source       | `gta-m` `font.cpp` (`PrintString`); `samp-r3` `CTextDraw.cpp`. Not seen in game                                                                                                                  |
| An underscore shows as a blank                              | source, game | `gta-m` `font.cpp`; `libsamp` trace of the original client                                                                                                                                       |
| Layout of `fonts.dat` and of the record in memory           | source, file | `gta-m` `font.cpp` (`LoadFontValues`), `font.h`; `stock` `data/fonts.dat`                                                                                                                        |
| The sums, fingerprints and hashes of the stock tables       | file         | `stock` `data/fonts.dat`, parsed for this reference                                                                                                                                              |
| Another editor has the fixed widths swapped                 | source       | `leonardo541` `assets/js/ui/drawableui/fontui.js`                                                                                                                                                |

The keys in the last column are listed in [Sources](sources.md).
