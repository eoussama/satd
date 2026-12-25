# Still unknown

Part of [How the game draws a TextDraw](../rendering.md).

Almost every rule in this reference was read in code. Reading code says what the game is told to do. It does not show what comes out on a screen. This page lists the points that are open, and for each one the screenshot that would close it.

## How to take a screenshot that counts

- The original SA-MP 0.3.7 client, with its build noted, on an unmodified game with stock `fonts.txd` and `fonts.dat`.
- Antialiasing off, the HUD on, a fixed resolution. Unless a row says otherwise: 1920 by 1080, where `sx = 3`.
- One case in each picture, shown by a script that is kept with the picture.
- The chat hidden, which F7 does when it is pressed until the chat is gone. The picture is of the whole screen, and the chat lies over the TextDraws.
- Taken with the client's own screenshot key, F8. It saves a PNG, which loses nothing, as `sa-mp-000.png` and on in `GTA San Andreas User Files\SAMP\screens`. The file is kept as it is: not a photo of the screen, not a JPEG, not cropped and not resized.
- With each picture: the script, the resolution and the client build.

Each row below gives the values to script, what the code predicts, and what to look at. The rules that were read last have no row. They are written out in full under [Pictures written out](#pictures-written-out), each with its script.

## Layout

| Open point                                 | What to script                                                                                                   | What the code predicts                                                                                                     | What to look at                                                  |
| ------------------------------------------ | ---------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------- |
| The box and the wrap of right aligned text | Right aligned at `x = 400`, box on, a text of one word. Three times, with `sizeX` at 0, 200 and 400              | All three boxes start off the left of the screen and end 4 pixels right of pixel 1200                                      | The left edge of each box                                        |
| The same while an area name shows          | The same three, captured in the seconds after the player enters a new area and its name is on the screen         | The same as above, as long as the HUD was drawn on that frame                                                              | Whether any box now starts at pixel 536, which is `180 * sx - 4` |
| A string that ends in a space              | On a server that does not trim: the text `Hello` and a space, box on                                             | No letters, and a box 8 pixels high                                                                                        | Whether `Hello` is drawn                                         |
| A leading asterisk                         | The text `*Hello`, box on                                                                                        | Nothing at all                                                                                                             | Whether anything is drawn                                        |
| Two tokens before a long word              | Left aligned at `x = 100` with `sizeX = 120`, box on, the text `~r~~h~Hello`. Beside it the same with `~r~Hello` | The first has an empty line on top and a box two lines high. The second has one line                                       | The height of the two boxes                                      |
| The half space of a wrapped centered line  | The centered example of [Line breaking and alignment](layout.md), with `sizeY = 60`                              | `Hello` starts at pixel 891.6 and `World` at 890.88                                                                        | The left ends of the two words                                   |
| Glyphs that start off the screen           | The text `Hello` with a shadow of 2, at (-1, 100) and again at (100, -1)                                         | At (-1, 100) the letter `H` is gone and its shadow is drawn. At (100, -1) all letters are gone and their shadows are drawn | Which letters and which shadows remain                           |
| Text at the top edge of the screen         | The text `Hello` with a shadow of 2 at (100, 0), on a screen 768 pixels high and again on one 1080 pixels high   | At 768 the letters are gone and their shadows are drawn. At 1080 the letters are drawn. See [The canvas](canvas.md)        | Whether the letters show at each height                          |
| A letter size of zero or less              | Letter sizes of (0, 1), (-0.5, 1) and (0.5, -1)                                                                  | Nothing was worked out for this case                                                                                       | What is drawn at all                                             |
| The exclamation mark of font 3             | The text `A!B` in font 3                                                                                         | A heavy exclamation mark between the two letters, and a pen move of 10 for it                                              | Whether the mark is drawn                                        |

## Color, shadow and outline

| Open point                          | What to script                                                                                                         | What the code predicts                                                                          | What to look at                            |
| ----------------------------------- | ---------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- | ------------------------------------------ |
| A negative shadow                   | A shadow of -2                                                                                                         | The shadow is 2 units up and to the left                                                        | Where the shadow is                        |
| A negative outline                  | The same word three times, with an outline of 1, of -1 and of 0                                                        | 1 and -1 show the same outline. The word with -1 is narrower than with 0, the word with 1 wider | The widths of the three words              |
| The alpha of text that has a shadow | Text color `0xFFFFFF40`, background color `0x000000FF`, a shadow of 1. And the reverse: `0xFFFFFFFF` with `0x00000040` | The letters keep their own alpha in both                                                        | How solid the letters are in each          |
| `font1` never reaches full alpha    | The same white word in font 1 and in font 0, each on an opaque black box                                               | The brightest pixel is 221 in font 1 and 255 in font 0                                          | The brightest pixel of each word           |
| `~h~` over a line break             | The text `~r~~h~` and three words, with a text size that puts one word on each line                                    | Each line is lighter than the one above: 255, 37, 43, then 255, 55, 64, then 255, 82, 96        | The color of each line                     |
| Buttons that have no picture on PC  | The text `A~x~B~u~C`                                                                                                   | A white square after `A`, an arrow button after `B`                                             | What stands after `A`                      |
| A line that ends in a token         | The text `HELLO~w~` in font 3 with no shadow, and beside it the text `HELLO`. Then the same two in font 2              | Font 3: a white bar after the word, if the sheet's edge is held. Font 2: nothing                | What stands after the first word           |
| A font above 5                      | Fonts 6, 10 and 16, each with a short text                                                                             | The documentation says nothing is displayed                                                     | What is drawn, on a session that may crash |

## Sprites and previews

| Open point                                     | What to script                                                                                                             | What the code predicts                                                | What to look at                                                             |
| ---------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------- | --------------------------------------------------------------------------- |
| A box whose `sizeX` is left of its `x`         | Left aligned at `x = 400` with `sizeX = 200`, box on, the text one underscore                                              | A box from pixel 604 to pixel 1196                                    | Whether the box is drawn                                                    |
| A sprite with a negative size                  | A sprite of a picture that is not symmetric, with a text size of (-50, 50), then (50, -50)                                 | Drawn to the left of `x`, mirrored. Then above `y`, upside down       | Where the picture is and which way it faces                                 |
| The 201st sprite                               | 201 sprites of `LD_SPAC:white` in a grid                                                                                   | 200 are drawn. The last one is treated as text in font 4              | How many squares are drawn, and what is at the place of the last            |
| The tint alpha of a sprite after a box         | A sprite of `LD_SPAC:white` with the color `0xFF000080`, once alone and once with a boxed TextDraw of a lower id on screen | Half transparent alone, solid after the box                           | Whether the sprite is half transparent in both                              |
| A library name longer than 10 bytes            | A sprite from a weapon icon library with a long name, such as `brassknuckle`, while the player holds that weapon           | No texture is found                                                   | Whether the icon shows                                                      |
| The direction of a positive rotation           | A vehicle preview with rotations of (0, 0, 30), (0, 0, -30) and (-16, 0, 0)                                                | Not settled. The order of the turns is: about `z`, then `y`, then `x` | Which side turns toward the viewer, and whether the roof shows in the third |
| What a preview shows with no rotation          | A vehicle and a skin with a rotation of (0, 0, 0)                                                                          | Both are seen from the front                                          | Which side faces the viewer                                                 |
| The pose of a ped                              | A preview of skin 0                                                                                                        | Not settled                                                           | The stance of the ped                                                       |
| The colors of a vehicle with no preview colors | A preview of one vehicle model with no colors set, shown twice in one session                                              | Not settled                                                           | The two colors, and whether they are the same both times                    |
| Where an object is put, on R5                  | A preview of an object whose collision sphere is not centered on its origin, at zoom 1 and at zoom 2                       | Its origin is moved by `(-cx, (-0.1 - 2.25 * r) * zoom, 50 - cz)`     | Where the object sits in the square, compared with the editor               |
| Whether a preview is upright                   | Any preview                                                                                                                | Upright                                                               | Which way is up                                                             |

## Draw order

| Open point                           | What to script                                                                                                     | What the code predicts                                          | What to look at                 |
| ------------------------------------ | ------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------- | ------------------------------- |
| Text over a later box                | Id 1: a word in font 1. Id 2: an opaque box that covers the word                                                   | The word is visible, above the box                              | Whether the word shows          |
| A change of sheet empties the buffer | Id 1: a word in font 1. Id 2: a word in font 0, elsewhere. Id 3: an opaque box that covers the first word          | The first word is hidden by the box. The second word is visible | Whether the first word shows    |
| A full buffer empties itself         | The five TextDraws of the example in [Draw order](order.md), each box laid over the text of the TextDraw before it | The stacking given in that example                              | Which texts are covered         |
| Text and the screen fade             | A word and a box, captured while the screen is faded to black                                                      | The word is visible on black. The box is not                    | What is visible during the fade |

## Pixels

| Open point              | What to script                                                                                                               | What the code predicts                | What to look at                                                         |
| ----------------------- | ---------------------------------------------------------------------------------------------------------------------------- | ------------------------------------- | ----------------------------------------------------------------------- |
| The half pixel          | A sprite of `LD_SPAC:white` at (100.1, 56) with a text size of (10, 56), with full alpha. Across it runs from 300.3 to 330.3 | Columns 301 to 330 are white          | Whether the white starts at column 300 or at 301                        |
| Edges with antialiasing | The same sprite at (100.5, 56), with antialiasing off and then on                                                            | Off: a hard edge. On: a smoothed edge | The pixels at the left edge                                             |
| The filter of glyphs    | One letter at a letter size of (1, 4), in each font                                                                          | A soft, filtered letter               | The letter against the editor's render of it, pixel by pixel            |
| The click area          | The four TextDraws of the example in [The click area](selection.md), selectable, with a hover color                          | The four rectangles of that example   | The pixels at which the hover color comes on and goes off, on each side |

## Hazards

These are predicted to corrupt or crash the game. They are tested on a session that may be lost.

| Open point                      | What to script                                                                      | What the code predicts                                                                  | What to look at                                                             |
| ------------------------------- | ----------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- | --------------------------------------------------------------------------- |
| The buffer of 256 bytes         | The text `~r~A~n~` and then 300 letters                                             | The game writes past a buffer. A crash is likely                                        | Whether the game survives                                                   |
| A line of more than 463 bytes   | A text of 470 underscores in font 1, and a second TextDraw with two words in font 0 | The first widths of table 0 are overwritten, so the space between the two words changes | The gap between the two words, before and after the first TextDraw is shown |
| A model number of 20000 or more | A preview of model 20000                                                            | A crash, as was measured once on the original client                                    | Whether the game survives                                                   |

## Pictures written out

Each entry below can be followed without the rest of this reference. It says what is open, gives the script, the screen to take the picture on and what to look at, and says what each outcome would mean. None of these rules was seen in the game.

For every entry:

- Run a local server with an empty gamemode and no other script that shows a TextDraw. Put the lines of one entry where the player spawns, in `OnPlayerSpawn`, and create the TextDraws in the order given. One entry is one run: the entries use the same places on the screen. Take the picture after the first spawn: every spawn creates the TextDraws again, over the ones before. The lines use the classic function names. They compile clean with the includes of SA-MP, and with those of open.mp they give warnings about tags and spellings, which change nothing.
- Set the game to 1920 by 1080, with antialiasing off, and leave the HUD on. Pixels are counted from the top left corner of the picture, from 0.
- Press F7 until the chat is gone. The picture is of the whole screen, the client's own interface included, and a line of chat can lie over a TextDraw.
- Press F8 once the TextDraws show. The client saves a PNG, which loses nothing: `sa-mp-000.png`, or the next free number, in `GTA San Andreas User Files\SAMP\screens`. Send that file as it is, not cropped, not resized and not saved again in another format, with the script and the build of the client.

### What a preview that is never rendered shows

A model preview whose model number the client renders nothing for is drawn as text, in font 5, which the font code has no sheet and no width table for. It reads what lies behind its own in memory: the picture of the left button for a sheet, and the game's panes of falling glass for widths, which are all 0 until glass has broken. See [One primitive, many looks](properties.md). Model 612 is such a number.

```pawn
new Text:preview = TextDrawCreate(200.0, 150.0, "HELLO");
TextDrawFont(preview, 5);
TextDrawSetPreviewModel(preview, 612);
TextDrawTextSize(preview, 400.0, 100.0);
TextDrawUseBox(preview, true);
TextDrawBoxColor(preview, 0xFF0000FF);
TextDrawShowForPlayer(playerid, preview);
```

The text size has a height so that a preview the client does render would show. As text, a TextDraw aligned to the left takes only its right edge from the text size, so the height changes nothing of what the code predicts.

Take the picture right after joining, before any glass has broken in the session. Look at the area from column 596 to column 1203 and from row 358 to row 389.

| What the picture shows                                                                                      | What it means                                                                                      |
| ----------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| A red box over that area, with nothing in it                                                                | As the code says: the preview is drawn as text, with its box, and every glyph is 0 wide            |
| Nothing at all                                                                                              | A preview with no texture is not drawn as text. The rule of the text path is wrong                 |
| A red box with marks in it                                                                                  | The widths font 5 reads are not 0 on a fresh session. The marks are pieces of the picture it reads |
| A black rectangle from column 600 to column 1799 and from row 362 to row 602, with a model in it or without | The client does render model 612. Another number is needed: 613 and 614 are the next to try        |

A second picture is worth taking if the first shows the empty box: the same screen after a pane of glass has broken near the player. The code says that pieces of the left button's picture then show in the box, one for each letter, as wide as the bytes the broken glass left.

### The text that is lost after a color token

When a line ends after a color token, the game writes that token again in front of the rest of the text. The code says that it loses the rest when a button follows the token it has put back and the word after the button is too wide for a line of its own. See [Inline tokens](tokens.md). The first TextDraw below has the color token, and the second is the same without it.

```pawn
new Text:lost = TextDrawCreate(100.0, 100.0, "~r~A ~u~Hello World");
TextDrawTextSize(lost, 130.0, 0.0);
TextDrawUseBox(lost, true);
TextDrawBoxColor(lost, 0x000000FF);
TextDrawSetShadow(lost, 0);
TextDrawShowForPlayer(playerid, lost);

new Text:kept = TextDrawCreate(300.0, 100.0, "A ~u~Hello World");
TextDrawTextSize(kept, 330.0, 0.0);
TextDrawUseBox(kept, true);
TextDrawBoxColor(kept, 0x000000FF);
TextDrawSetShadow(kept, 0);
TextDrawShowForPlayer(playerid, kept);
```

Both have a black box 98 pixels wide, from row 238 to row 317, which is three lines high. The first starts at column 296 and the second at column 896. Look at what each box holds.

| What the picture shows                                                                                             | What it means                                                              |
| ------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------- |
| First box: a red `A` on its first line and nothing else. Second: `A`, then the up button and `Hello`, then `World` | As the code says: the button, `Hello` and `World` are lost                 |
| First box: the button, `Hello` or `World` show somewhere                                                           | The rest is not lost. The reading of the machine code is wrong             |
| First box: more or fewer than three lines high                                                                     | The line breaking of two tokens side by side is not what the code says     |
| Second box: anything but the three lines above                                                                     | The widths or the wrap are not the stock ones. The first box tells nothing |

### The empty first entry of the font buffer

A `~n~` at the very start of a text makes a line with no bytes, which is still written to the font buffer. The code says that the font code prints one glyph too many for such a line, from below the sheet, unless the line is the first thing in the buffer when the buffer is emptied. In font 3 that glyph shows as a bar. See [Inline tokens](tokens.md). The three TextDraws below are the same but for their text and their place, and the first of them is the first text on the screen.

```pawn
new Text:first = TextDrawCreate(100.0, 60.0, "~n~HELLO");
TextDrawFont(first, 3);
TextDrawLetterSize(first, 1.0, 4.0);
TextDrawTextSize(first, 400.0, 0.0);
TextDrawColor(first, 0xFFFFFFFF);
TextDrawSetShadow(first, 0);
TextDrawUseBox(first, true);
TextDrawBoxColor(first, 0x000000FF);
TextDrawShowForPlayer(playerid, first);

new Text:second = TextDrawCreate(100.0, 180.0, "~n~HELLO");
TextDrawFont(second, 3);
TextDrawLetterSize(second, 1.0, 4.0);
TextDrawTextSize(second, 400.0, 0.0);
TextDrawColor(second, 0xFFFFFFFF);
TextDrawSetShadow(second, 0);
TextDrawUseBox(second, true);
TextDrawBoxColor(second, 0x000000FF);
TextDrawShowForPlayer(playerid, second);

new Text:third = TextDrawCreate(100.0, 300.0, "HELLO~w~");
TextDrawFont(third, 3);
TextDrawLetterSize(third, 1.0, 4.0);
TextDrawTextSize(third, 400.0, 0.0);
TextDrawColor(third, 0xFFFFFFFF);
TextDrawSetShadow(third, 0);
TextDrawUseBox(third, true);
TextDrawBoxColor(third, 0x000000FF);
TextDrawShowForPlayer(playerid, third);
```

Three black boxes show, each from column 296 to column 1203. The first two are two lines high, with `HELLO` on the second line, and the third is one line high. Look at the top left corner of the first two, above the `H`, and at what follows the `O` in the third.

| What the picture shows                                                                                                                                                   | What it means                                                                                                                  |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------ |
| No bar in the first box. A light gray bar in the second, from column 300 to 325 and from row 434 to 511. The same bar after the `O` of the third, from column 555 to 580 | As the code says: an empty line prints the extra glyph, unless it is first in the buffer                                       |
| A bar in the first box as well                                                                                                                                           | The first entry of the buffer prints the extra glyph too                                                                       |
| A bar in the third box only                                                                                                                                              | A line with no bytes prints nothing, wherever it is in the buffer                                                              |
| No bar in any of the three                                                                                                                                               | The glyph from below the sheet shows nothing: the read of the sheet is not held at its edge, or the sheet is not the stock one |
| The lower part of a `0` where a bar should be                                                                                                                            | The read of the sheet wraps around to its top                                                                                  |

### What the last text of a frame is drawn under

Text that is still in the font buffer after the last TextDraw is drawn after the game's screen fade. The code says that by then the game has set the nearest filter, and that nothing sets a filter for the picture of a button: so a button in that text is read from single texels, where a button in text that was drawn earlier is filtered. See [Sampling](sampling.md). The two TextDraws below show the same button at the same size. The second uses the other font sheet, which makes the game draw the text of the first at once and leaves the second for after the fade.

```pawn
new Text:before = TextDrawCreate(100.0, 100.0, "~u~");
TextDrawFont(before, 1);
TextDrawLetterSize(before, 1.0, 8.0);
TextDrawColor(before, 0xFFFFFFFF);
TextDrawSetShadow(before, 0);
TextDrawShowForPlayer(playerid, before);

new Text:after = TextDrawCreate(300.0, 100.0, "~u~");
TextDrawFont(after, 0);
TextDrawLetterSize(after, 1.0, 8.0);
TextDrawColor(after, 0xFFFFFFFF);
TextDrawSetShadow(after, 0);
TextDrawShowForPlayer(playerid, after);
```

Two pictures of the up button show, each about 164 pixels wide and high, from about row 260 down. The first starts at column 300 and the second at column 900. Look at the edges of the arrow in each.

| What the picture shows                                             | What it means                                                                                 |
| ------------------------------------------------------------------ | --------------------------------------------------------------------------------------------- |
| The first is smooth, and the second is made of clean square blocks | As the code says: the last text is drawn after the fade, with the nearest filter for a button |
| Both are smooth                                                    | A button of the last text is filtered too: something sets the linear filter for it            |
| Both are made of blocks                                            | No linear filter is in force for a button while the TextDraws are drawn                       |
| The first is made of blocks, and the second is smooth              | The two are drawn in the other order, or under states the code does not show                  |
| A white square in place of an arrow                                | The game has no picture for the up button. That is a finding of its own                       |

Whatever it shows, the picture is also the first look this reference gets at the button's own picture, which is in a file that was not examined.

### The line left of an X

Direct3D 9 counts the center of a pixel as a whole coordinate, and the code says the game does not correct for it. A glyph is sampled from the very left edge of its cell, so a glyph whose pen is on a whole pixel has its first column of pixels filtered half from the cell to its left. In font 0 the cell left of the `X` holds the `W`, which reaches the edge of its cell: the `X` should have a faint line down its left side. See [Sampling](sampling.md). It is the cheapest picture to settle where a pixel's center is, which every pixel the editor draws depends on. The letter size below draws one texel of the sheet to one pixel across, so that a pixel whose center is half a pixel inside the glyph reads one texel and nothing of the cell beside it. The second TextDraw is the same in font 1, where no cell reaches its edge.

```pawn
new Text:gothic = TextDrawCreate(100.0, 100.0, "X");
TextDrawFont(gothic, 0);
TextDrawLetterSize(gothic, 0.328, 2.0);
TextDrawTextSize(gothic, 200.0, 0.0);
TextDrawColor(gothic, 0xFFFFFFFF);
TextDrawSetShadow(gothic, 0);
TextDrawUseBox(gothic, true);
TextDrawBoxColor(gothic, 0x000000FF);
TextDrawShowForPlayer(playerid, gothic);

new Text:plain = TextDrawCreate(300.0, 100.0, "X");
TextDrawFont(plain, 1);
TextDrawLetterSize(plain, 0.328, 2.0);
TextDrawTextSize(plain, 400.0, 0.0);
TextDrawColor(plain, 0xFFFFFFFF);
TextDrawSetShadow(plain, 0);
TextDrawUseBox(plain, true);
TextDrawBoxColor(plain, 0x000000FF);
TextDrawShowForPlayer(playerid, plain);
```

Each `X` is white on a black box, and starts at the fifth column of its box: column 300 for the first and column 900 for the second. Open the picture in a program that shows single pixels, and read columns 300 and 301 from row 250 to row 279, then column 900 over the same rows.

| What the picture shows                                                                            | What it means                                                                                         |
| ------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| Column 300 is gray over those 30 rows, up to (128, 128, 128). Column 301 and column 900 are black | As the code says: pixel centers are at whole coordinates, and the editor's offset is right            |
| Columns 300, 301 and 900 are all black                                                            | The game does correct the half pixel, if column 302 says so too. The offset then becomes half a pixel |
| Column 300 is gray and far fainter than 128                                                       | The pen is not on a whole pixel, or the filter weighs the two texels unevenly. Send the picture       |
| Column 900 is not black                                                                           | The font files are not the stock ones. The picture settles nothing                                    |

Column 302, where the strokes of the first `X` start, tells the same a second way, from the `X` alone. It reaches 68 between rows 277 and 282 if pixel centers are at whole coordinates, and 136 between rows 276 and 281 if they are at halves. If columns 300 and 301 are black and column 302 reaches 68, the half pixel is as the code says, and it is the edge that differs: the card did not draw the pixels whose centers are right on a left edge.

The strokes start at column 302 either way. The picture has to be the full 1920 by 1080: on a screen of another width the pen is at another pixel, and the letter size that draws a texel to a pixel is 629.76 divided by the width. A glyph takes 31.488 texels of its cell across, over a rectangle of `32 * letterX` units. At any other letter size the second outcome is not black: with 0.3333, column 300 comes to 2 of 255.

### A button token written longer than three bytes

This one is a hazard: the code says the game reads the memory behind the text. Take it on a session that may be lost.

A button token whose word does not fit on the line moves to the next line with it. The game takes it there by stepping back three bytes, which is the whole token only when the token is written with one letter. The code says that for `~up~` the button stays on the first line, the next line starts inside the token, and the tilde that closed it is left without its partner. See [Line breaking and alignment](layout.md). The first TextDraw below has the token written longer, and the second has it as it should be.

```pawn
new Text:longer = TextDrawCreate(100.0, 100.0, "Hello ~up~World");
TextDrawTextSize(longer, 160.0, 0.0);
TextDrawUseBox(longer, true);
TextDrawBoxColor(longer, 0x000000FF);
TextDrawSetShadow(longer, 0);
TextDrawShowForPlayer(playerid, longer);

new Text:exact = TextDrawCreate(300.0, 100.0, "Hello ~u~World");
TextDrawTextSize(exact, 360.0, 0.0);
TextDrawUseBox(exact, true);
TextDrawBoxColor(exact, 0x000000FF);
TextDrawSetShadow(exact, 0);
TextDrawShowForPlayer(playerid, exact);
```

The second shows a black box two lines high, from column 896 to column 1083 and from row 238 to row 293, with `Hello` on its first line and the up button and `World` on its second. Look at the first, which starts at column 296.

| What the picture shows                                                                                                | What it means                                                                        |
| --------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| First: `Hello` and the up button on one line, then `up` and stray glyphs, a box of another height, or the game closes | As the code says: the line is cut inside the token, and the game reads past the text |
| First: the same as the second                                                                                         | The game steps back over the whole token. Three bytes are not assumed for a button   |
| First: `Hello` and the button on one line, `World` alone on the next                                                  | The line is cut inside the token, but the next line starts after it                  |
| Second: anything but the two lines above                                                                              | The widths or the wrap are not the stock ones. The first tells nothing               |

### The box of a sprite that got no texture

The client holds 200 textures for sprites and model previews together, and a sprite takes one when it is shown. The code says that a sprite shown when all 200 are taken is drawn as text, in font 4, which the font code has no sheet and no width table for. It reads what lies behind its own in memory: the picture of the down button for a sheet, and the game's panes of falling glass for widths, which are all 0 until glass has broken. So nothing of the text shows, and its box does. See [One primitive, many looks](properties.md). `LD_SPAC:white` is a texture every copy of the game has. The loop below shows 200 sprites of it, and the 201st has a box.

```pawn
new Text:square[200];
for (new i = 0; i < 200; i++)
{
    square[i] = TextDrawCreate(20.0 + 22.0 * float(i % 20), 120.0 + 14.0 * float(i / 20), "LD_SPAC:white");
    TextDrawFont(square[i], 4);
    TextDrawTextSize(square[i], 16.0, 8.0);
    TextDrawColor(square[i], 0xFFFFFFFF);
    TextDrawShowForPlayer(playerid, square[i]);
}

new Text:last = TextDrawCreate(200.0, 300.0, "LD_SPAC:white");
TextDrawFont(last, 4);
TextDrawTextSize(last, 400.0, 60.0);
TextDrawColor(last, 0xFFFFFFFF);
TextDrawUseBox(last, true);
TextDrawBoxColor(last, 0xFF0000FF);
TextDrawShowForPlayer(playerid, last);
```

As a sprite the last one would be 400 wide and 60 high. As text, a TextDraw aligned to the left takes only its right edge from the text size, so its box ends at 400 and is one line high.

Take the picture right after joining, before any glass has broken in the session. The 200 squares are white, 48 pixels wide and 19 or 20 high, 20 to a row in 10 rows: the first from column 60 to column 107 and from row 290 to row 308, the last from column 1314 to column 1361 and from row 594 to row 612. Look at what is below them.

| What the picture shows                                                                   | What it means                                                                                          |
| ---------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| A red box from column 596 to column 1203 and from row 720 to row 751, with nothing in it | As the code says: the 201st sprite is drawn as text, with its box, and every glyph is 0 wide           |
| A white rectangle from column 600 to column 1799 and from row 724 to row 867             | The 201st sprite got a texture. The client holds more than 200, or one was free                        |
| Nothing below the squares                                                                | A sprite with no texture is not drawn as text, or not with its box. The rule of the text path is wrong |
| A red box with marks in it                                                               | The widths font 4 reads are not 0 on a fresh session. The marks are pieces of the picture it reads     |
| A red box of another size                                                                | The text of a sprite with no texture is not broken into lines as the code says                         |
| Fewer than 200 squares                                                                   | A sprite before the last one got no texture either. The count tells how many the client holds          |

### A sprite drawn after one that got no texture

The routine that draws a box switches off the blending that uses the alpha of a color, and nothing switches it back on until the font code next empties a buffer that holds text. The code says that this goes for the box of a sprite that got no texture too: a sprite drawn after it, from a texture that is not flagged as having alpha, is then drawn solid, whatever the alpha of its color. See [Sampling](sampling.md). `LD_SPAC:white` is such a texture. The game draws the TextDraws by their ids, which a script gets in the order it creates them, and hands out its 200 textures in the order they are shown. So the one below that is created third and shown last is the one without a texture, and `after` is drawn after it.

```pawn
new Text:back = TextDrawCreate(100.0, 100.0, "LD_SPAC:white");
TextDrawFont(back, 4);
TextDrawTextSize(back, 300.0, 60.0);
TextDrawColor(back, 0xFFFFFFFF);

new Text:before = TextDrawCreate(120.0, 110.0, "LD_SPAC:white");
TextDrawFont(before, 4);
TextDrawTextSize(before, 80.0, 40.0);
TextDrawColor(before, 0xFF000080);

new Text:noslot = TextDrawCreate(100.0, 200.0, "LD_SPAC:white");
TextDrawFont(noslot, 4);
TextDrawTextSize(noslot, 300.0, 40.0);
TextDrawColor(noslot, 0xFFFFFFFF);
TextDrawUseBox(noslot, true);
TextDrawBoxColor(noslot, 0x000000FF);

new Text:after = TextDrawCreate(300.0, 110.0, "LD_SPAC:white");
TextDrawFont(after, 4);
TextDrawTextSize(after, 80.0, 40.0);
TextDrawColor(after, 0xFF000080);

TextDrawShowForPlayer(playerid, back);
TextDrawShowForPlayer(playerid, before);
TextDrawShowForPlayer(playerid, after);

new Text:filler[197];
for (new i = 0; i < 197; i++)
{
    filler[i] = TextDrawCreate(200.0 + 22.0 * float(i % 20), 260.0 + 14.0 * float(i / 20), "LD_SPAC:white");
    TextDrawFont(filler[i], 4);
    TextDrawTextSize(filler[i], 16.0, 8.0);
    TextDrawColor(filler[i], 0xFFFFFFFF);
    TextDrawShowForPlayer(playerid, filler[i]);
}

TextDrawShowForPlayer(playerid, noslot);
```

A white rectangle shows from column 300 to column 1199 and from row 242 to row 385, with two red rectangles on it, each 240 pixels wide, from row 266 to row 361: `before` from column 360 and `after` from column 900. Both have a color that is half transparent. The 197 white squares from row 627 down only take the textures that are left. Look at the two red rectangles, and at the area from column 296 to column 903 and from row 479 to row 510.

| What the picture shows                                                                                 | What it means                                                                                                   |
| ------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------- |
| A black box over that area. `before` is pink, (255, 127, 127), and `after` is pure red, (255, 0, 0)    | As the code says: the box switched the blending off, and the sprite after it is drawn solid                     |
| A black box, and both are pink                                                                         | The box of a sprite with no texture does not switch the blending off, or something switches it back on          |
| A black box, and both are pure red                                                                     | The blending was off before the first TextDraw. The picture tells of what the game left set, not of the box     |
| A black box, `before` is pure red and `after` is pink                                                  | The TextDraws are not drawn by their ids, or under states the code does not show                                |
| A white rectangle from column 300 to column 1199 and from row 483 to row 578 in place of the black box | The sprite shown last got a texture. The client holds more than 200, or one was free. The picture tells nothing |
| Nothing over that area                                                                                 | A sprite with no texture is not drawn as text, or not with its box. The picture before this one tells which     |

## Other clients

Nothing is predicted for these. The same pictures as above, taken on each, would show whether the client draws like the PC 0.3.7 client.

| Target                              | What to capture                                                                        |
| ----------------------------------- | -------------------------------------------------------------------------------------- |
| SA-MP 0.3.7-R1 and R2               | The layout and draw order rows                                                         |
| SA-MP 0.3.DL                        | The layout rows, and a sprite and a preview of a custom model                          |
| The open.mp client                  | The layout, color and draw order rows                                                  |
| A mobile client                     | The layout rows, above all the one on glyphs that start off the screen                 |
| The PC client with a widescreen mod | A word and a sprite at the same `x`, to see whether they still start at the same pixel |

## How this is known

Every row is a rule from another part, and the mark it has there. This page adds no rule. A row whose prediction reads "not settled" has nothing in the sources to predict from.

The numbers the written out entries give were worked out with the editor's own layout and its reference rasterizer, on the stock font files. The two entries on a sprite that got no texture were worked out with the stock `models/txd/ld_spac.txd` as well, whose `white` is 8 by 8, white throughout and not flagged as having alpha. The screenshot key, the file it saves, what the picture is taken of and the key that hides the chat are read in `samp-r3` `gui/PlayerTags.cpp` and `gui/WndProc.cpp`. The keys are listed in [Sources](sources.md).
