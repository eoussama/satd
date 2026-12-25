# Differences and targets

Part of [How the game draws a TextDraw](../rendering.md).

Everything before this part is about one target: the SA-MP 0.3.7 client for PC on an unmodified game. This part says what is known about the others, and says plainly where nothing is known.

## SA-MP 0.3.7 builds

| Build           | What was read                                                   | Finding                                                                                                |
| --------------- | --------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| 0.3.7-R3-1      | A rebuild of the client                                         | The draw path of this reference                                                                        |
| 0.3.7-R4        | Notes on two builds of it, compared function by function        | The same. The two builds draw their interface alike                                                    |
| 0.3.7-R5        | A reconstruction, a rebuild, and traces of the original running | The same                                                                                               |
| 0.3.7-R1 and R2 | Nothing                                                         | Not known                                                                                              |
| The 2008 source | The team's own client source                                    | The same mapping onto the font code, and the same 640 and 448. No sprites, previews or click areas yet |

One renderer covers R3-1, R4 and R5. Nothing was read for R1 and R2. The documentation of another editor warns that the R1 client may stop showing some TextDraws when there are many. That was not checked.

## SA-MP 0.3.DL

0.3.DL lets a server send its own models and textures.

- A sprite can name the texture dictionary of a custom model, with a library name of `mdl` and the model's number. See [Sprites](sprites.md).
- A preview can show a custom object, which has a negative model number. See [Model previews](previews.md).

The code for both is already in the 0.3.7-R3-1 and R5 clients. It is used only when the client has its custom model manager, which is what 0.3.DL adds.

No rebuild of a 0.3.DL client was read. It was seen: seven [pictures](pictures.md) of 0.3.DL-R1 were compared, with 74 texts, their boxes and four sprites, and each is where the rules of this reference put it.

## open.mp

### The server

The open.mp server changes what reaches the client, not how the client draws it.

- It cuts a text to 799 bytes and removes the spaces at its end. See [Validation and limits](limits.md).
- It changes a font of 16 or more to 0.
- It adds functions the SA-MP server does not have: functions that read every value back, a function that moves a TextDraw, a function that sets the text of a global TextDraw for one player, and format arguments for the text.
- Moving a TextDraw stores the new position only. It shows after the TextDraw is shown again, like every other change.

A design made for one server can therefore reach the client differently on the other: a text that ends in a space is the clearest case.

### The client

open.mp has a launcher of its own, which starts the SA-MP client with a modification of open.mp's added. Its code was not available to read. The client in those pictures of 0.3.DL-R1 names that modification in its first line, and it draws like the others. So as far as the pictures go, the modification changes nothing of how a TextDraw is drawn.

## Mobile clients

The mobile clients run on the Android build of the game. Its font code differs from the PC one in the same routines this reference describes.

| Point                              | PC                                             | Android build of the game                                                                                     |
| ---------------------------------- | ---------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| A glyph that starts off the screen | Dropped whole when its corner is past any edge | At the left and the top, dropped only when all of it is off the screen. At the right and the bottom, as on PC |
| Characters                         | One byte each                                  | Two bytes each                                                                                                |
| Room kept free in the font buffer  | 52 bytes                                       | 26 characters                                                                                                 |
| Font sheets                        | Two                                            | Three, and branches for more languages                                                                        |

One reimplementation of the client for Android draws a model preview upside down, to make up for its own render target.

No mobile client was checked against this reference. What a given one draws is not known.

## Widescreen mods

The client does not use 640 and 448 as plain numbers when it places text. It reads two numbers from the game on every frame, `ux` and `uy`, which are `1 / 640` and `1 / 448` in an unmodified game. See [The canvas](canvas.md).

A mod that changes those two numbers changes TextDraws, and not evenly. If a mod sets `ux` to `k / 640`:

| Value                      | Becomes                    |
| -------------------------- | -------------------------- |
| `X` of text                | `W * (1 - k) + x * sx * k` |
| `X` of a sprite or preview | `x * sx * k`               |
| `Sx`                       | `letterX * sx * k`         |
| The wrap edge of text      | `sizeX * sx * k`           |

Text is pressed toward the right edge of the screen and sprites toward the left. At 1920 wide with `k = 0.75`, a text at `x = 320` starts at pixel 1200 and a sprite at `x = 320` starts at pixel 720. The same goes for `uy`, with the bottom and the top.

This is worked out from the formulas only. No mod was tested, and whether the common widescreen mods change these two numbers at all is not known.

The client's own `/hudscalefix` does change them, but only while the radar and the crosshair are drawn, and it puts them back. TextDraws always see the stock values.

## Replaced font files

A player who has replaced `fonts.txd` or `fonts.dat` sees other glyphs and other widths. Other widths mean other line breaks and other centered positions. Clients made for other alphabets do this, and so do font mods.

The stock files are identified by their hashes in [Sources](sources.md). A design is checked against the stock files, because that is what most players have.

## What the editor shows

The editor draws the PC target with stock files. It names the other targets and says what is not known about them. It does not draw a guess and call it a preview.

## How this is known

| Rule                                                   | Known from | Where                                                                                                                 |
| ------------------------------------------------------ | ---------- | --------------------------------------------------------------------------------------------------------------------- |
| R3-1, R4 and R5 share the draw path                    | source     | `samp-r3`; `samp-r4`, whose header says its two builds were compared; `samp-r5`; `resamp`; `libsamp`                  |
| The 2008 client has the same mapping                   | source     | `samp-2008` `saco/game/textdraw.cpp`                                                                                  |
| The warning about R1                                   | source     | `sa-map-studio` `docs/multiplayer/test-server.md`. A statement of that project, not checked                           |
| The custom model code is in R3-1 and R5                | source     | `samp-r3` `CTextDraw.cpp`; `samp-r5` `closure_textdraw_texture_loader.cpp`                                            |
| 0.3.DL-R1, with open.mp's modification, draws the same | game       | `wild-west`: see [What pictures of the game show](pictures.md)                                                        |
| R4 has no custom model table                           | source     | `samp-r4` section 14.3a                                                                                               |
| What the open.mp server changes                        | source     | `omp` `Server/Components/TextDraws/textdraw.hpp`, `Natives.cpp`, `PlayerNatives.cpp`; `omp-stdlib` `omp_textdraw.inc` |
| The Android build's font code                          | source     | `gta-android` `src/Code/Renderer/font.cpp`; the comments in `gta-m` `font.cpp` on where the two differ                |
| The preview drawn upside down on Android               | source     | `samp-mobile` `game/textdraw.cpp`                                                                                     |
| The effect of a changed `ux` or `uy`                   | derived    | From the position formulas in `samp-r3` `CTextDraw.cpp`                                                               |
| `/hudscalefix` leaves TextDraws alone                  | source     | `samp-r4` sections 2.5 and 9                                                                                          |

The keys in the last column are listed in [Sources](sources.md).
