# One primitive, many looks

Part of [How the game draws a TextDraw](../rendering.md).

The game has one thing called a TextDraw. A line of text, a filled box, a sprite and a 3D model preview are the same record with different values in it. The font decides which of them a TextDraw is.

## The properties

These are the values the server sends when a TextDraw is shown. The function names are the classic ones. The `PlayerTextDraw` functions set the same values on a player's own TextDraw.

| Property               | Set with                              | What the client receives                                     |
| ---------------------- | ------------------------------------- | ------------------------------------------------------------ |
| Id                     | `TextDrawCreate`                      | 0 to 2047 for a global TextDraw, 2048 to 2303 for a player's |
| Position               | `TextDrawCreate`                      | Two floats, in units                                         |
| Text                   | `TextDrawCreate`, `TextDrawSetString` | Up to 799 bytes                                              |
| Letter size            | `TextDrawLetterSize`                  | Two floats                                                   |
| Text size              | `TextDrawTextSize`                    | Two floats                                                   |
| Alignment              | `TextDrawAlignment`                   | Three flags: left, center, right                             |
| Text color             | `TextDrawColor`                       | Four bytes: red, green, blue, alpha                          |
| Box                    | `TextDrawUseBox`                      | On or off                                                    |
| Box color              | `TextDrawBoxColor`                    | Four bytes                                                   |
| Shadow                 | `TextDrawSetShadow`                   | One byte, which the game reads as signed                     |
| Outline                | `TextDrawSetOutline`                  | One byte, which the game reads as signed                     |
| Background color       | `TextDrawBackgroundColor`             | Four bytes                                                   |
| Font                   | `TextDrawFont`                        | One byte                                                     |
| Proportional           | `TextDrawSetProportional`             | On or off                                                    |
| Selectable             | `TextDrawSetSelectable`               | On or off                                                    |
| Preview model          | `TextDrawSetPreviewModel`             | 16 bits, which the client reads as signed                    |
| Preview rotation       | `TextDrawSetPreviewRot`               | Three floats, in degrees                                     |
| Preview zoom           | `TextDrawSetPreviewRot`               | One float                                                    |
| Preview vehicle colors | `TextDrawSetPreviewVehCol`            | Two signed 16-bit values                                     |

Scripts give the alignment as 1 for left, 2 for center and 3 for right. The client tests the right flag first, then the center flag. If neither is set the text is left aligned, so an alignment that was never set draws as left.

## Nothing changes on screen until it is shown again

The setters only store a value on the server. A TextDraw that is already on a player's screen changes when the script shows it again, and the client then builds it anew from the values it receives.

The text is the one exception. `TextDrawSetString` reaches the players the TextDraw is shown to at once.

So what the editor models is a TextDraw as it is at the moment it is shown.

## Which kind it is

| Font   | Kind          |
| ------ | ------------- |
| 0 to 3 | Text          |
| 4      | Sprite        |
| 5      | Model preview |

The client does not look at the font when it draws. It looks at whether the TextDraw holds a texture slot, which is a place in a table of 200 textures that sprites and previews share.

- A TextDraw with a texture slot is drawn as one textured rectangle.
- A TextDraw without one is drawn as text.

A sprite takes a slot when the client creates it. A preview takes a slot once its model has been rendered into a texture.

A sprite or a preview that has no slot is drawn as text, with font 4 or 5. That happens to a sprite when all 200 slots are taken, and to a preview until its model has been rendered, or forever if the model is one the client never renders. The font code has no texture and no width table for fonts 4 and 5. It uses the font as an index all the same, and reads what lies behind its own two sheets and two tables in memory.

| Font | In place of a sheet            | In place of a width table                                |
| ---- | ------------------------------ | -------------------------------------------------------- |
| 4    | The picture of the down button | The first 210 bytes of the game's panes of falling glass |
| 5    | The picture of the left button | The 210 bytes after those                                |

The two sheets are followed in memory by the pictures of the buttons a token can draw, and fonts 4 and 5 land on two of them. The two tables are followed by the rest of the font code's own data and then by the records the game keeps of the panes of a window that broke, which start where a fifth table would. So the width of a glyph is a byte of whatever the last broken windows left there. Before any glass has broken, those bytes are zero: every glyph is 0 wide, and none shows.

A glyph is then cut from the button's picture as from a grid of 16 by 16 cells, `width * Sx` wide and `16 * Sy` high.

Everything else is done by the same code as for any text.

| What                     | For a TextDraw without a slot                                                                                         |
| ------------------------ | --------------------------------------------------------------------------------------------------------------------- |
| The box                  | Drawn if the TextDraw uses one, as high as the lines its text breaks into                                             |
| The lines                | Broken as for any text, by the widths the font code reads. While those are zero, a glyph moves the pen by the outline |
| A button token           | Draws its button at the pen                                                                                           |
| The font buffer          | Each line is written to it, after its shadow or outline copies. Fonts 4 and 5 each count as a sheet of their own      |
| A text ending in a space | Loses its last line. When that leaves it no line, nothing is written to the buffer, and the buffer is not emptied     |
| Blending                 | The box switches the blending by the alpha of a color off, and emptying the buffer switches it back on, as for a text |

So the text of a TextDraw without a slot empties the buffer of the text of any other font, and stays there until text of another font is printed, the buffer is full, or the frame ends. That decides what the texts around it are drawn over, and whether the sprite after it is blended. See [Draw order](order.md) and [Sampling](sampling.md).

The editor treats a TextDraw without a slot as an error to warn about. It shows what the game draws of one while those bytes are zero, which is its box and its buttons, and follows its text through the font buffer. None of it was seen, and it is listed in [Still unknown](unknowns.md).

## What each kind reads

| Property                         | Text                                    | Sprite            | Preview                          |
| -------------------------------- | --------------------------------------- | ----------------- | -------------------------------- |
| Position                         | Where the text is anchored              | Top left corner   | Top left corner                  |
| Text                             | The string to print                     | `library:texture` | Not read                         |
| Letter size                      | Glyph scale                             | Not read          | Not read                         |
| Text size                        | Wrap, box and click area, per alignment | Width and height  | Width and height                 |
| Alignment                        | Read                                    | Not read          | Not read                         |
| Text color                       | Color of the glyphs                     | Tint              | Tint                             |
| Box and box color                | Read                                    | Not read          | Not read                         |
| Shadow and outline               | Read                                    | Not read          | Not read                         |
| Background color                 | Color of the shadow and the outline     | Not read          | Color the model is drawn on      |
| Proportional                     | Read                                    | Not read          | Not read                         |
| Selectable                       | Read                                    | Read              | Read                             |
| Preview model, rotation and zoom | Not read                                | Not read          | Read                             |
| Preview vehicle colors           | Not read                                | Not read          | Read when the model is a vehicle |

While a player is selecting TextDraws with the mouse, every selectable TextDraw under the cursor uses the hover color in place of its text color, whatever its kind.

A filled box is not a kind. It is a text TextDraw with its box turned on, and the box takes its shape from the text. That is covered in [The box](box.md).

## Defaults

A TextDraw that is created and shown with nothing else set has these values.

| Property               | Default                               |
| ---------------------- | ------------------------------------- |
| Text color             | `0xE1E1E1FF`, a light gray            |
| Letter size            | 0.48 by 1.12                          |
| Text size              | 1280 by 1280                          |
| Alignment              | Not set, which draws as left          |
| Box                    | Off                                   |
| Box color              | `0x80808080`, a half transparent gray |
| Shadow                 | 2                                     |
| Outline                | 0                                     |
| Background color       | `0x000000FF`, opaque black            |
| Font                   | 1                                     |
| Proportional           | On                                    |
| Selectable             | Off                                   |
| Preview model          | 0                                     |
| Preview rotation       | 0, 0, 0                               |
| Preview zoom           | 1                                     |
| Preview vehicle colors | -1 and -1, which means not set        |

The open.mp server and the SA-MP team's server source from 2007 agree on every value the older one has. The older source has no selectable flag and no preview values.

Three of these defaults surprise people.

- The text size of 1280 is wider than the canvas. A box that is turned on without a text size runs off the right of the screen, and a sprite without one covers the screen.
- The shadow is on, at 2 units, in black. A plain new TextDraw has a drop shadow.
- The text color is not white. A sprite or a preview is tinted by it, so it is drawn at 225 of 255 until the script sets the color to `0xFFFFFFFF`.

## How this is known

| Rule                                                       | Known from | Where                                                                                                     |
| ---------------------------------------------------------- | ---------- | --------------------------------------------------------------------------------------------------------- |
| The values sent and their types                            | source     | `omp` `Shared/NetCode/textdraw.hpp`; `samp-r3` `CTextDraw.cpp`; `samp-r5`                                 |
| Id ranges                                                  | source     | `omp-sdk` `values.hpp`; `omp` `Shared/NetCode/textdraw.hpp`; `samp-r3` `Pools.h`                          |
| Right is tested before center, and left is the rest        | source     | `samp-r3` `CTextDraw.cpp`; `samp-r5` `closure_textdraw_render_text.cpp`; `samp-2008`                      |
| Setters only store, and only the text is sent at once      | source     | `omp` `Server/Components/TextDraws/textdraw.hpp`; `samp-2008` `server/textdrawpool.cpp`                   |
| Texture slot decides the draw path                         | source     | `samp-r3` `CTextDraw.cpp`; `samp-r4` section 14.3a                                                        |
| 200 slots shared by sprites and previews                   | source     | `samp-r3` `ScriptAndTasks.cpp`; `samp-r4` section 14.3a; `resamp`                                         |
| Fonts 4 and 5 without a slot go through the font code      | source     | `samp-r3` `CTextDraw.cpp`; `samp-r4` section 14.3a; `gta-m` `font.cpp`. Not seen in game                  |
| What fonts 4 and 5 read in place of a sheet and a table    | source     | `gta-m` `font.cpp`, `Init_overlay.cpp`, `glass.h`, its data listing. Not seen in game                     |
| Every glyph is 0 wide before any glass has broken          | derived    | From the row above                                                                                        |
| A TextDraw without a slot runs through the whole text path | source     | `samp-r3` `CTextDraw.cpp` (`Draw`, `RenderText`); `gta-m` `font.cpp` (`PrintString`)                      |
| Fonts 4 and 5 are each kept apart in the font buffer       | source     | `gta-m` `font.cpp` (`SetFontStyle`, `RenderString`), and the machine code of both                         |
| What it draws while those bytes are zero                   | derived    | From the rows above and `gta-m` `font.cpp` (`PrintChar`). Not seen in game                                |
| What each kind reads                                       | source     | `samp-r3` `CTextDraw.cpp`, `Snapshot.cpp`; `samp-r5`                                                      |
| Preview drawn with the text color and the sprite rectangle | game       | `samp-r4` section 14.3a, from a Direct3D call log of the original client, and the [pictures](pictures.md) |
| Defaults                                                   | source     | `omp` `Server/Components/TextDraws/textdraw.hpp`; `samp-2008` `server/textdrawpool.cpp`                   |
| Sprites and previews look dim by default                   | derived    | The tint rule and the default text color                                                                  |

The keys in the last column are listed in [Sources](sources.md).
