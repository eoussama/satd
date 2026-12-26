# How the game draws a TextDraw

This is the reference for how the game puts a TextDraw on the screen. The layout engine and the renderer of this project are ported from it, and their code is checked against it.

"The game" is GTA San Andreas 1.0 for PC, running the SA-MP 0.3.7 client, with nothing else installed. Other clients and mods are covered in their own part.

The client has almost no drawing code of its own. For a TextDraw that shows text, it sets the state of the game's font code and asks the game to print a string. For a sprite or a model preview, it draws one textured rectangle. So showing a TextDraw the way the game does means following the game's font code, rule for rule. Nothing in this reference is tuned by eye.

## Parts

Read them in this order. Each part stands on the ones before it.

| Part                                                                   | What it covers                                                                                               |
| ---------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| [The canvas](rendering/canvas.md)                                      | The 640 by 448 units, how they map to pixels, and what is in pixels instead                                  |
| [One primitive, many looks](rendering/properties.md)                   | The values of a TextDraw, which kind of TextDraw reads which, and the defaults                               |
| [Text](rendering/text.md)                                              | The font state, the two glyph sheets, and how a byte becomes a glyph and a step of the pen                   |
| [Line breaking and alignment](rendering/layout.md)                     | How a string is broken into lines, where each line is drawn, and the three meanings of the text size         |
| [The box](rendering/box.md)                                            | How the box takes its rectangle from the text, and its 4 pixels of padding                                   |
| [Outline and shadow](rendering/outline-shadow.md)                      | The shifted copies drawn behind a line, their colors, and what they cost                                     |
| [Inline tokens](rendering/tokens.md)                                   | The `~x~` tokens: colors, new lines, keys and buttons, and how a color carries over a line break             |
| [Sprites](rendering/sprites.md)                                        | Font 4: how a texture is named and found, and the rectangle it is stretched over                             |
| [Model previews](rendering/previews.md)                                | Font 5: the camera, where the model is put, and how the render is drawn                                      |
| [Draw order](rendering/order.md)                                       | What is drawn over what: the id, and the buffer that holds text back                                         |
| [Sampling](rendering/sampling.md)                                      | How pixels get their color: filtering, the alpha of the sheets, and why a crisp view is not the game's look  |
| [The click area](rendering/selection.md)                               | The rectangle a selectable TextDraw is clicked in, which TextDraw wins, and the hover color                  |
| [Validation and limits](rendering/limits.md)                           | What the client and the server check or change, how many of each thing there can be, and what nothing checks |
| [The HUD and the chat](rendering/hud.md)                               | What the game and SA-MP show besides the TextDraws, where each part is on any screen and what it is made of  |
| [Differences and targets](rendering/targets.md)                        | Other client builds, 0.3.DL, open.mp, mobile clients and widescreen mods: what is known and what is not      |
| [What the documentation and folklore get wrong](rendering/folklore.md) | Claims that scripters meet, set against what the code says                                                   |
| [What pictures of the game show](rendering/pictures.md)                | Pictures of the running game, and how close the editor comes to each                                         |
| [Still unknown](rendering/unknowns.md)                                 | The open points, each with the screenshot that would settle it                                               |
| [Sources](rendering/sources.md)                                        | Where each rule was read, and how far each source can be trusted                                             |

## Notation

The same names are used in every part.

| Name                 | Meaning                                                                 |
| -------------------- | ----------------------------------------------------------------------- |
| `W`, `H`             | Width and height of the screen, in pixels                               |
| unit                 | One step on the canvas TextDraws are placed on                          |
| `sx`, `sy`           | Pixels per unit, across and down: `W / 640` and `H / 448`               |
| `x`, `y`             | Position of the TextDraw, in units, as given to `TextDrawCreate`        |
| `X`, `Y`             | The same position in pixels: `x * sx` and `y * sy`                      |
| `letterX`, `letterY` | The two values of `TextDrawLetterSize`                                  |
| `Sx`, `Sy`           | Glyph scale, in pixels: `letterX * sx` and `letterY * sy / 2`           |
| `sizeX`, `sizeY`     | The two values of `TextDrawTextSize`                                    |
| byte                 | One character of the text. The game reads text as bytes, not as Unicode |
| `trunc(v)`           | `v` with its fraction dropped, toward zero                              |

Positions on the screen have their origin at the top left corner, with `y` growing downward.

Colors are written the way Pawn writes them, as `0xRRGGBBAA`.

The game computes all of this in 32-bit floats. A port that wants the same last digit rounds to 32 bits at the same steps. The steps the client takes for a position, a scale and a text size are in [The canvas](rendering/canvas.md).

Engine names such as `CFont::PrintString` are given where they help a reader find the rule in the sources.

## How each rule is marked

Every part ends with a table that says how each of its rules is known.

| Mark    | Meaning                                                                                 |
| ------- | --------------------------------------------------------------------------------------- |
| source  | Read in the code of the game or of the client, decompiled or rebuilt. Not seen running  |
| file    | Read from the game's own data files                                                     |
| game    | Seen in the running game, on the client the row names, or on the original one           |
| derived | Worked out from rules marked source or file. Not written anywhere as such, and not seen |

Most rules were read in code. What pictures of the running game could show was held to them, pixel by pixel: where a text, a box and a sprite land, how they are filtered, and how lines wrap. See [What pictures of the game show](rendering/pictures.md). What no picture shows is under [Still unknown](rendering/unknowns.md).

## The rules in short

Each line is a summary. The part it links to has the rule itself, with its exceptions.

| What                  | In short                                                                                                                     | Part                                               |
| --------------------- | ---------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------- |
| A position            | `X = x * W / 640` and `Y = y * H / 448`. The canvas is 640 by 448, stretched over the whole screen                           | [The canvas](rendering/canvas.md)                  |
| A glyph               | A rectangle of `32 * letterX` by `10 * letterY` units, cut from a cell of 32 by 40 texels on one of two sheets               | [Text](rendering/text.md)                          |
| The pen               | Moves by `(width + outline) * letterX` units after each byte, with the width from the game's tables                          | [Text](rendering/text.md)                          |
| A line                | Starts `9 * letterY` units below the line before it                                                                          | [Text](rendering/text.md)                          |
| Wrapping              | Left: at `sizeX`, a place on the canvas. Center: lines of at most `sizeY` units. Right: at an edge the TextDraw does not set | [Line breaking and alignment](rendering/layout.md) |
| The box               | As wide as the wrap limit, as high as the lines, plus 4 pixels on every side                                                 | [The box](rendering/box.md)                        |
| A shadow              | One copy of the line in the background color, `n` units to the right and down                                                | [Outline and shadow](rendering/outline-shadow.md)  |
| An outline            | Eight copies around the line, and every glyph `n` wider. It replaces the shadow                                              | [Outline and shadow](rendering/outline-shadow.md)  |
| A sprite or a preview | A rectangle of `sizeX` by `sizeY` units from the position, tinted by the text color                                          | [Sprites](rendering/sprites.md)                    |
| What is on top        | The higher id, except that text is drawn later than boxes, sprites and previews                                              | [Draw order](rendering/order.md)                   |
| The HUD               | Stretched like a TextDraw, but for the map in the later clients. The chat has its size in pixels. Neither moves with the other | [The HUD and the chat](rendering/hud.md)           |
| The click area        | A rectangle from the position and the text size. Not the box, not the text                                                   | [The click area](rendering/selection.md)           |
