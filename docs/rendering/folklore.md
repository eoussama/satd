# What the documentation and folklore get wrong

Part of [How the game draws a TextDraw](../rendering.md).

Much of what scripters know about TextDraws comes from the scripting documentation and from formulas handed around between scripts. Some of it does not hold against the code. An editor that follows the code will disagree with these, so they are listed here with what the code says.

## The documentation

"The documentation" is the open.mp scripting documentation.

| The claim                                                                  | Where it is made                                             | What the code says                                                                                                                  | Part                                     |
| -------------------------------------------------------------------------- | ------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------- |
| The canvas is 640 by 480                                                   | `TextDrawCreate`, `TextDrawTextSize`, `CreatePlayerTextDraw` | It is 640 by 448                                                                                                                    | [The canvas](canvas.md)                  |
| (320, 240) is the center of the screen                                     | `textdraws.md`                                               | The center is (320, 224)                                                                                                            | [The canvas](canvas.md)                  |
| The box starts 10 units above and 5 units left of the position             | `TextDrawTextSize`, `PlayerTextDrawTextSize`                 | The box starts 4 pixels above and 4 pixels left of it. Pixels, not units                                                            | [The box](box.md)                        |
| Multiply the letter size's Y by 0.135 to get a box height like a text size | `TextDrawLetterSize`                                         | A box is `9 * letterY` units for each line, plus 8 pixels. No single factor turns one into the other                                | [The box](box.md)                        |
| For right aligned text, the text size is the left corner of the box        | `TextDrawTextSize`                                           | Neither value of the text size reaches the font code for right aligned text. The left edge is a value the game's HUD sets           | [Line breaking and alignment](layout.md) |
| A text can be 1024 characters long                                         | `limits.md`                                                  | The client takes at most 799 bytes, and open.mp cuts a text to 799                                                                  | [Validation and limits](limits.md)       |
| Color codes past the 255th character may crash the client                  | `limits.md`                                                  | The hazard is a line end with more than 252 bytes of text after it, once a color token was used. Where the token is does not matter | [Inline tokens](tokens.md)               |
| 100 sprites can be shown at once                                           | `limits.md`                                                  | There are 200 texture slots, shared by sprites and model previews                                                                   | [Validation and limits](limits.md)       |
| Only libraries in `models/txd` and `SAMP` can be used for sprites          | `textdrawsprites.md`                                         | Any texture dictionary the game already has loaded can be used. The same page lists some that are not in those folders              | [Sprites](sprites.md)                    |
| Changing the background color seems to change the text color               | `TextDrawBackgroundColour`                                   | The background color is used for the shadow and outline copies only. The text keeps its own color and its own alpha                 | [Outline and shadow](outline-shadow.md)  |
| Whole numbers for positions give the best fit on every resolution          | `TextDrawCreate`, `textdraws.md`                             | Nothing rounds a position. A whole number of units is a whole number of pixels only where `sx` or `sy` is whole                     | [The canvas](canvas.md)                  |

The documentation is right about the swap for centered text, about the text size being a width and a height for sprites, about the click area coming from the text size, and about which tokens exist.

## Formulas and tools

These are other people's work on the same problem. They are listed because a reader may trust them, not to fault them.

| Where             | What it has                                                                               | What the code says                                                              | Part                                     |
| ----------------- | ----------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------- | ---------------------------------------- |
| `progress2`       | A box's letter size is 0.1 times its height                                               | The height is `9 * letterY` units for each line, plus 8 pixels                  | [The box](box.md)                        |
| `leonardo541`     | The fixed width is 27 for fonts 1 and 3, and 20 for fonts 0 and 2                         | It is the other way around: 27 for fonts 0 and 2, 20 for fonts 1 and 3          | [Text](text.md)                          |
| `leonardo541`     | A right aligned box starts at `640 - sizeX`                                               | The text size does not reach the font code for right aligned text               | [Line breaking and alignment](layout.md) |
| `leonardo541`     | A glyph is the whole cell of 32 by 40 texels                                              | The game samples the cell minus a margin, about 31.5 by 37.8 texels             | [Text](text.md)                          |
| `pawn-playground` | A preview camera with a field of view of 22 degrees, moved closer by dividing by the zoom | The field of view is 53.13 degrees, and the zoom multiplies the distance        | [Model previews](previews.md)            |
| `gta-r`           | After a shadow or an outline, only the red, green and blue of the text color are restored | The original machine code restores all four bytes                               | [Outline and shadow](outline-shadow.md)  |
| `gta-r`           | The sizes of the outline and the shadow are unsigned                                      | They are signed                                                                 | [Outline and shadow](outline-shadow.md)  |
| `gta-r`           | The exclamation mark of font 3 is a blank that draws nothing                              | The game draws slot 0 of the sheet for it, where the stock sheet holds the mark | [Text](text.md)                          |

The keys in the first column are listed in [Sources](sources.md).

## Why the editor disagrees with a tutorial

When the editor and a tutorial give different numbers, the tutorial is usually repeating one of the rows above. The editor shows the rule it used and where that rule was read, so that the user can check it instead of taking either side on trust.

Many of the editor's own rules have been seen in the running game, and [What pictures of the game show](pictures.md) says which and how closely. Among them are three of the rows above: the 4 pixels around a box, the box of right aligned text, and a text that keeps its own alpha. Those that have not been seen are in [Still unknown](unknowns.md).

## How this is known

| Rule                             | Known from | Where                                                                                                               |
| -------------------------------- | ---------- | ------------------------------------------------------------------------------------------------------------------- |
| What the documentation says      | source     | `omp-docs`, the pages named in the table, under `frontend/docs/scripting/`                                          |
| What `progress2` computes        | source     | `progress2` `progress2.inc`                                                                                         |
| What `leonardo541` has           | source     | `leonardo541` `assets/js/ui/drawableui/fontui.js`, `assets/js/textdraw.js`, `assets/js/ui/drawableui/textdrawui.js` |
| What `pawn-playground` has       | source     | `pawn-playground` `web/model3d.js`                                                                                  |
| What `gta-r` has                 | source     | `gta-r` `Font.cpp`, `FontSpecifiers.h`                                                                              |
| What the code says, in every row | source     | The part named in the row                                                                                           |

The keys in the last column are listed in [Sources](sources.md).
