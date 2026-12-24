# The game files the editor reads

This is the reference for the package that will read the game's own files in the browser: the two font files, the texture dictionaries that hold the sprites and, later, the models. It gives each format in enough detail to write a parser from, the contents of the files that matter, and what reading them costs.

How the game turns these files into pixels on the screen is a separate subject and is not repeated here.

Every statement was checked against the source it names in [Sources](#sources), and the layouts against real files. Where something could not be checked, the text says so.

## Contents

- [data/fonts.dat](#datafontsdat)
- [Sources](#sources)

## data/fonts.dat

A text file that holds, for each of two font tables, the width of every glyph. The stock file is 3,576 bytes, 103 lines ending in a carriage return and a line feed, with no line end after the last.

### Format

The file is read line by line. Before a line is looked at, every control character and every comma in it becomes a space, and leading spaces are dropped.

| Line                        | Meaning                                                                              |
| --------------------------- | ------------------------------------------------------------------------------------ |
| Empty, or starting with `#` | Skipped                                                                              |
| `[TOTAL_FONTS]`             | The next line holds the number of fonts. The game reads it and does nothing with it  |
| `[FONT_ID]`                 | The next line holds the number of the table that the following sections fill, from 0 |
| `[PROP]`                    | The next 26 lines hold 8 integers each: the 208 proportional widths, in order        |
| `[UNPROP]`                  | The next line holds one integer: the width used when proportional is off             |
| `[REPLACEMENT_SPACE_CHAR]`  | The next line holds one integer, kept after the 208 widths                           |

The value lines are taken as they come: the game does not skip a comment or an empty line between a section name and its values, or inside the 26 lines of `[PROP]`. Whatever follows the integers on a line is ignored, which is how the stock file carries a comment on every row. Integers are separated by spaces or tabs. Every value is stored in one unsigned byte.

The stock file has this shape:

```text
[TOTAL_FONTS]
2

[FONT_ID]
0

[PROP]
12  13  13  28  28  28  28  8     # a comment, which the game ignores
...25 more lines...

[UNPROP]
27

[REPLACEMENT_SPACE_CHAR]
10

[FONT_ID]
1
...the same three sections...
```

### The two tables

Each table is 210 bytes in the game: the 208 widths, then the replacement space value, then the fixed width.

| Table | Comment in the file | Used by TextDraw fonts | Texture | Fixed width | Replacement space | Sum of the 208 widths |
| ----- | ------------------- | ---------------------- | ------- | ----------- | ----------------- | --------------------- |
| 0     | GOTHIC              | 0 and 2                | `font2` | 27          | 10                | 4479                  |
| 1     | GTA HEADER          | 1 and 3                | `font1` | 20          | 10                | 3906                  |

Table 0 starts `12 13 13 28 28 28 28 8` and ends `26 26 26 21 25 30 27 27`. Table 1 starts `15 9 17 27 20 34 23 12` and ends `19 19 19 19 21 19 10 9`. The sums are there so that a test can tell the stock tables without holding them.

Slot n of a table is the glyph in cell n of the texture, counted along the rows. The first font of each texture maps byte b of the text to slot b - 32. The second font of each texture (fonts 2 and 3) reaches its glyphs, which sit in the higher slots, through a remapping that belongs to the drawing rules.

Which fixed width goes with which table is a trap. Another editor, whose tables are otherwise right, pairs 27 with the table that starts `15 9 17 27` and 20 with the other, the opposite of the file. The file is the authority: table 0, which starts `12 13 13 28`, has 27.

### Validation

A parser should read the way the game does and then check what it got:

- Both tables 0 and 1 are present, and no other.
- Each has exactly 208 widths, a fixed width and a replacement space value.
- Every value is an integer from 0 to 255.
- `[TOTAL_FONTS]`, when present, says 2. A different number is worth a warning, not a refusal, since the game ignores it.

A file that fails is refused with the reason; a half-read table must never reach the renderer.

A file that passes is then compared with the stock one by its SHA-256:

```text
0b6ecb4493b0261eece4b025e31aa7b55ae68ca8529c4f7064b5b3b7297c913c
```

A different hash is not an error. Modified files circulate: of the three other copies found while writing this, none equals the stock one, and in one of them the two tables are identical. With such a file the preview matches that user's game and not other players'. The editor says which it is, stock or modified, wherever it names the loaded fonts.

The hash is that of the file in one public copy of the PC version, whose keepers say their hashes are not a certificate of a retail disc. Its two tables equal, value for value, the tables embedded in another editor.

## Sources

The files were read from clones and copies made on 24 December 2026. The game files themselves were read where they lay and are not in this repository.

The game's files:

- Stock PC files as collected by [Sir-Teo/web-gta](https://github.com/Sir-Teo/web-gta/tree/7126fbc3be5bb60af16704810d30bc09d1b9071d) at `7126fbc`, under `public/play/world/files`: `data/fonts.dat`, `models/fonts.txd`, `models/hud.txd`, `particle.txd` and 21 files of `models/txd`. Its `scripts/content/world-sources.json` records where they come from and states that its hashes are not a certificate of a retail copy. Every figure headed "measured" or "examined" above comes from these files, read with scripts that are not part of this repository.

How the game and the client read them:

- [Almamu/gtasa-windows-matching](https://github.com/Almamu/gtasa-windows-matching/tree/ea41f44e753c5fc22fce41bf5ec6ef0f038582de) at `ea41f44`, a byte-matching decompilation of the game: `src/Game/Renderer/font.cpp` (`LoadFontValues`, the font textures), `src/Game/Renderer/font.h` (208 widths, the 210-byte table), and the file loader's `LoadLine`.

Other readers of the same files, used as cross-checks:

- [Leonardo541/TextDrawEditor](https://github.com/Leonardo541/TextDrawEditor/tree/51fd815ab21799fd476834cb29745229192293d7) at `51fd815`: `assets/js/txd/texturedictionary.js` (header offsets), `assets/js/ui/drawableui/fontui.js` (its copy of the width tables and its pairing of the fixed widths), `assets/images/font1.png` and `font2.png` (the atlases the decoded alpha was compared with).
