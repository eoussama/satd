# Sprites

Part of [How the game draws a TextDraw](../rendering.md).

A TextDraw with font 4 shows a picture from the game's texture files. Its text is not printed. It names the picture.

## The name

The text is a library, a colon and a texture: `library:texture`. A library is a texture dictionary, a `.txd` file. `hud:radardisc` is the texture `radardisc` of the library `hud`.

The client accepts the name only if:

- it has a colon,
- the whole text is shorter than 64 bytes,
- it has no slash and no backslash.

The library is what stands before the first colon. The texture is everything after it.

If the name is not accepted, no texture is loaded and nothing is drawn.

Setting the text again with `TextDrawSetString` loads the texture anew.

## How the library is found

The client tries these in order and takes the first that applies.

| The library is                                   | The client uses                                                                                                               |
| ------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------- |
| Exactly `hud`                                    | The game's HUD dictionary, which is always loaded                                                                             |
| Exactly `samaps`                                 | `SAMP\samaps.txd`                                                                                                             |
| Exactly `vehicleprev`                            | `SAMP\vehicles128.txd`                                                                                                        |
| `mdl` and a number, shorter than 10 bytes in all | The dictionary of the custom model with that number. Only on a client with custom models                                      |
| Anything else                                    | A dictionary the game already has under that name. If there is none, the file of that name in `models\txd`, with `.txd` added |

In the fourth row the rest of the name is read as a number, sign included. `mdl-2000` is custom model -2000: the hyphen is a minus sign, not a separator.

The last row is the one most sprites go through, and it has consequences.

- Any dictionary the game already knows works, whichever file it came from. That is why libraries that are not files in `models\txd` can be shown, such as `fonts`. The documentation says only `models\txd` and `SAMP` work, which is too narrow.
- A dictionary the game knows but has not loaded at that moment gives no texture.
- Only the first 10 bytes of the library's name are used to look for a dictionary the game already has. The file is then opened under the full name. A library with a longer name that is not a file in `models\txd` cannot be found.
- The game's lookup by name ignores case. The three fixed names in the first rows are compared exactly, in small letters.

The texture is then looked up by its name in that dictionary.

## The rectangle

| Edge   | In pixels          |
| ------ | ------------------ |
| Left   | `x * sx`           |
| Top    | `y * sy`           |
| Right  | `(x + sizeX) * sx` |
| Bottom | `(y + sizeY) * sy` |

For a sprite the text size is a width and a height in units, counted from the position. Each is scaled by its own axis. This is unlike text, where `sizeY` is scaled by `sx`.

The default text size is 1280 by 1280. A sprite that is shown before `TextDrawTextSize` is set covers everything to the right of and below its position.

## What is drawn

- The whole texture, stretched over the rectangle.
- Every texel is multiplied by the text color, alpha included. That is the tint. While the cursor is over a selectable sprite, the hover color is used in place of the text color.
- Whether the alpha is blended at all depends on the texture and on what was drawn just before the sprite. A sprite whose texture has no alpha, drawn right after a box, comes out solid. See [Sampling](sampling.md).
- The texture is read with linear filtering. See [Sampling](sampling.md).
- The sprite is drawn at once, in its turn. It is not held back the way text is. See [Draw order](order.md).

The default text color is `0xE1E1E1FF`, so a sprite is drawn slightly dim until its color is set to `0xFFFFFFFF`.

## What is not read

The letter size, the alignment, the box and its color, the background color, the shadow, the outline and the proportional flag have no effect on a sprite.

## A plain rectangle

The library `LD_SPAC` has a small texture that is plain white, `LD_SPAC:white`. It is 8 by 8 texels and is stored with no alpha. Tinted, it is a rectangle of one flat color whose size is exactly the text size. It is the precise way to draw a filled rectangle, where the box of a text TextDraw has its 4 pixels of padding.

Its alpha is the text color's only while the game blends by the alpha of the color, which a box drawn just before it switches off. See [Sampling](sampling.md).

## A disc

The library `LD_BEAT` has a white disc, `LD_BEAT:chit`. It is 64 by 64 texels and is stored with an alpha, so it blends whatever was drawn before it. All that shows of it is pure white, so it takes any tint.

The disc does not fill its picture. Its middle is at 49.9% of the picture both ways, and it reaches 21.3 texels from there: it fills the middle two thirds, and a sixth of the picture is empty on every side. A disc with a radius of `r` is a sprite with a text size of `3r`, created `r / 2` to the left of the disc and above it.

Its edge is soft. It goes from nothing to solid within two texels. A disc with a radius of 20 pixels has an edge about two pixels wide, and a larger one has a wider one.

A disc on two crossed plain rectangles is how a corner is rounded with the files every player has. There is no quarter of a disc, so a color that is see-through shows where the disc and the rectangles lie over each other.

The straight edge of a plain rectangle is hard, and the soft edge of a disc beside it looks like a step of up to a pixel, depending on where the two fall between the pixels. The two look like one edge where the disc starts half a pixel before the first pixel the rectangle fills, and ends half a pixel before the first one past it. That holds on one screen. On others it is off by less than a pixel.

## Negative sizes

The game does not check the sign of the width or the height. The texture's corners stay tied to the rectangle's corners, so:

- a negative `sizeX` draws the sprite to the left of `x`, mirrored,
- a negative `sizeY` draws it above `y`, upside down.

This is read from the code. It was not seen in the game.

A sprite with a size of zero or less cannot be clicked. See [The click area](selection.md).

## When there is nothing to show

| Case                                    | Result                                                           |
| --------------------------------------- | ---------------------------------------------------------------- |
| The name is not accepted                | Nothing is drawn. The click area is still stored                 |
| The library or the texture is not found | Nothing is drawn. The click area is still stored                 |
| All 200 texture slots are taken         | The TextDraw is drawn as text in font 4, which is an error state |

A sprite holds one of the 200 slots from the moment the client creates it until it is hidden or destroyed. Model previews take their slots from the same 200. See [Validation and limits](limits.md).

## How this is known

| Rule                                               | Known from    | Where                                                                                                                                                                                                                                                    |
| -------------------------------------------------- | ------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| The form of the name and its three checks          | source        | `samp-r3` `CTextDraw.cpp` (`LoadSprite`); `samp-r5` `closure_textdraw_texture_loader.cpp`                                                                                                                                                                |
| Setting the text loads the texture again           | source        | `samp-r3` `CTextDraw.cpp` (`SetText`); `samp-r5` `closure_textdraw_set_text.cpp`                                                                                                                                                                         |
| The order in which the library is found            | source        | `samp-r3` `CTextDraw.cpp`, `ScriptAndTasks.cpp`; `samp-r5` `closure_textdraw_texture_loader.cpp`, `closure_textdraw_txd.cpp`                                                                                                                             |
| The first 10 bytes are used for the lookup         | source        | `samp-r3` and `samp-r5`, the same files                                                                                                                                                                                                                  |
| The game's lookup ignores case                     | source        | `gta-r` `TxdStore.cpp`                                                                                                                                                                                                                                   |
| A known but unloaded dictionary gives no texture   | derived       | From the lookup. Not seen in game                                                                                                                                                                                                                        |
| The documentation's rule for libraries             | source        | `omp-docs` `textdrawsprites.md`                                                                                                                                                                                                                          |
| The rectangle                                      | source, game  | `samp-r3` `CTextDraw.cpp` (`DrawSpriteBox`); `samp-r4` section 14.3; the [pictures](pictures.md)                                                                                                                                                         |
| Whole texture, tinted by the text or hover color   | source, game  | `samp-r3` `CTextDraw.cpp`; `gta-m` `sprite2d.cpp` (`Draw`, `SetVertices`); the [pictures](pictures.md), for the text color                                                                                                                               |
| Linear filtering                                   | source, game  | `samp-r3` `ScriptAndTasks.cpp`; `samp-r5` `closure_textdraw_native_sprite.cpp`; the [pictures](pictures.md)                                                                                                                                              |
| Drawn at once                                      | source        | `samp-r3` `CTextDraw.cpp`; `samp-r4` section 2.4                                                                                                                                                                                                         |
| Negative sizes mirror                              | derived       | From `gta-m` `sprite2d.cpp` and culling being off. Not seen in game                                                                                                                                                                                      |
| No texture draws nothing, the click area is stored | source        | `samp-r3` `ScriptAndTasks.cpp` (`DrawSprite`), `CTextDraw.cpp`                                                                                                                                                                                           |
| `LD_SPAC:white` as the precise rectangle           | source, game  | `omp-docs` `TextDrawLetterSize.md`; the [pictures](pictures.md)                                                                                                                                                                                          |
| `LD_SPAC:white` is 8 by 8, white, with no alpha    | file          | `stock` `models/txd/LD_SPAC.txd`, parsed for this reference                                                                                                                                                                                              |
| `LD_BEAT:chit`, how large its disc is and its edge | file          | `stock` `models/txd/LD_BEAT.txd`, parsed and measured for this reference                                                                                                                                                                                 |
| Where a disc and a rectangle look like one edge    | derived       | Painted by the rules in [Sampling](sampling.md) and held to an ideal corner. Not seen in game                                                                                                                                                            |
| When the alpha of a sprite is blended              | derived, game | From `gta-m` `sprite2d.cpp`, `font.cpp` and `d3d9rendst.c`. Seen for a texture flagged as having alpha after a box, and for one that is not flagged with no box before it: [pictures](pictures.md). The one that is not flagged after a box was not seen |
| 200 slots, and the text path without one           | source        | `samp-r3` `ScriptAndTasks.cpp`, `CTextDraw.cpp`; `samp-r4` section 14.3a                                                                                                                                                                                 |

The keys in the last column are listed in [Sources](sources.md).
