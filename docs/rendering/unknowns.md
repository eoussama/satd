# Still unknown

Part of [How the game draws a TextDraw](../rendering.md).

The rules of this reference were read in code. Reading code says what the game is told to do. It does not show what comes out on a screen. For most of the rules a picture of the running game does, and [What pictures of the game show](pictures.md) lists them. This page lists the points that no picture has shown, and for each one the screenshot that would close it. The points that matter most come first, here and in each table.

## What to take first

Four pictures matter more than the rest.

| Picture                                                                                       | What rests on it                                                                                                                    |
| --------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| [A sprite after a box, and text under a box](#a-sprite-after-a-box-and-text-under-a-box)      | The half transparent panels made of `LD_SPAC:white` that follow a TextDraw with a box, and what is on top where fonts are mixed     |
| [Lines that are not the last](#lines-that-are-not-the-last)                                   | Where each line stands in right aligned text with a `~n~` in it and in centered text that wraps, and how high a box of two lines is |
| [The bar after a token that ends a line](#the-bar-after-a-token-that-ends-a-line)             | Every text in font 3 that has a line ending in a color token                                                                        |
| [What the last text of a frame is drawn under](#what-the-last-text-of-a-frame-is-drawn-under) | How a key's picture looks. It is also the first look at that picture itself, which is in a file that was not examined               |

The rest are rarer cases.

## How to take a screenshot that counts

- The original SA-MP 0.3.7 client, with its build noted, on an unmodified game with stock `fonts.txd` and `fonts.dat`.
- Antialiasing off, the HUD on, a fixed resolution. Unless a row says otherwise: 1920 by 1080, where `sx = 3`.
- One case in each picture, shown by a script that is kept with the picture.
- The chat hidden, which F7 does when it is pressed until the chat is gone. The picture is of the whole screen, and the chat lies over the TextDraws.
- Taken with the client's own screenshot key, F8. It saves a PNG, which loses nothing, as `sa-mp-000.png` and on in `GTA San Andreas User Files\SAMP\screens`. The file is kept as it is: not a photo of the screen, not a JPEG, not cropped and not resized.
- With each picture: the script, the resolution and the client build.

The points that need a script of their own are written out in full under [Pictures written out](#pictures-written-out). Each row of the tables after them gives the values to script, what the code predicts, and what to look at.

## Pictures written out

Each entry below can be followed without the rest of this reference. It says what is open, gives the script, the screen to take the picture on and what to look at, and says what each outcome would mean. None of these rules was seen in the game. The first four are the ones to take first, and the last one can close the game.

For every entry:

- Run a local server with an empty gamemode and no other script that shows a TextDraw. Put the lines of one entry where the player spawns, in `OnPlayerSpawn`, and create the TextDraws in the order given. One entry is one run: the entries use the same places on the screen. Take the picture after the first spawn: every spawn creates the TextDraws again, over the ones before. The lines use the classic function names. They compile clean with the includes of SA-MP, and with those of open.mp they give warnings about tags and spellings, which change nothing.
- Set the game to 1920 by 1080, with antialiasing off, and leave the HUD on. Pixels are counted from the top left corner of the picture, from 0.
- Press F7 until the chat is gone. The picture is of the whole screen, the client's own interface included, and a line of chat can lie over a TextDraw.
- Press F8 once the TextDraws show. The client saves a PNG, which loses nothing: `sa-mp-000.png`, or the next free number, in `GTA San Andreas User Files\SAMP\screens`. Send that file as it is, not cropped, not resized and not saved again in another format, with the script and the build of the client.

### A sprite after a box, and text under a box

The routine that draws a box switches off the blending that uses the alpha of a color. The code says that nothing switches it back on until the font code next empties a buffer that holds text, which it does when a text of the other font sheet follows. Until then a sprite from a texture that is not flagged as having alpha is drawn solid, whatever the alpha of its color. See [Sampling](sampling.md). `LD_SPAC:white` is such a texture.

Text that waits in the buffer is drawn over boxes that come after it, and text that was emptied before a box is under it. See [Draw order](order.md). The first half was seen. The second is what this picture shows as well.

```pawn
new Text:back = TextDrawCreate(100.0, 100.0, "LD_SPAC:white");
TextDrawFont(back, 4);
TextDrawTextSize(back, 380.0, 60.0);
TextDrawColor(back, 0xFFFFFFFF);
TextDrawShowForPlayer(playerid, back);

new Text:alone = TextDrawCreate(120.0, 110.0, "LD_SPAC:white");
TextDrawFont(alone, 4);
TextDrawTextSize(alone, 80.0, 40.0);
TextDrawColor(alone, 0xFF000080);
TextDrawShowForPlayer(playerid, alone);

new Text:box = TextDrawCreate(100.0, 200.0, "_");
TextDrawFont(box, 1);
TextDrawLetterSize(box, 0.5, 2.0);
TextDrawTextSize(box, 480.0, 0.0);
TextDrawSetShadow(box, 0);
TextDrawUseBox(box, true);
TextDrawBoxColor(box, 0x000000FF);
TextDrawShowForPlayer(playerid, box);

new Text:after = TextDrawCreate(240.0, 110.0, "LD_SPAC:white");
TextDrawFont(after, 4);
TextDrawTextSize(after, 80.0, 40.0);
TextDrawColor(after, 0xFF000080);
TextDrawShowForPlayer(playerid, after);

new Text:hidden = TextDrawCreate(110.0, 250.0, "HIDDEN");
TextDrawFont(hidden, 0);
TextDrawLetterSize(hidden, 0.5, 2.0);
TextDrawColor(hidden, 0xFFFFFFFF);
TextDrawSetShadow(hidden, 0);
TextDrawShowForPlayer(playerid, hidden);

new Text:again = TextDrawCreate(360.0, 110.0, "LD_SPAC:white");
TextDrawFont(again, 4);
TextDrawTextSize(again, 80.0, 40.0);
TextDrawColor(again, 0xFF000080);
TextDrawShowForPlayer(playerid, again);

new Text:shown = TextDrawCreate(300.0, 250.0, "SHOWN");
TextDrawFont(shown, 1);
TextDrawLetterSize(shown, 0.5, 2.0);
TextDrawColor(shown, 0xFFFFFFFF);
TextDrawSetShadow(shown, 0);
TextDrawShowForPlayer(playerid, shown);

new Text:cover = TextDrawCreate(100.0, 250.0, "_");
TextDrawFont(cover, 1);
TextDrawLetterSize(cover, 0.5, 2.0);
TextDrawTextSize(cover, 480.0, 0.0);
TextDrawSetShadow(cover, 0);
TextDrawUseBox(cover, true);
TextDrawBoxColor(cover, 0x0000FFFF);
TextDrawShowForPlayer(playerid, cover);
```

A white rectangle shows from column 300 to column 1439 and from row 242 to row 385. On it stand three red rectangles, each 240 pixels wide, from row 266 to row 361: `alone` from column 360, `after` from column 720 and `again` from column 1080. All three have the same color, which is half transparent. Below them is a black box, and below that a blue one, from column 296 to column 1443 and from row 599 to row 650. Look at the colors of the three red rectangles, and at what stands on the blue box.

| What the three red rectangles show                                                  | What it means                                                                                                    |
| ----------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| `alone` and `again` are pink, (255, 127, 127), and `after` is pure red, (255, 0, 0) | As the code says: a box switches the blending off, and emptying the buffer switches it back on                   |
| All three are pink                                                                  | A box does not switch the blending off for the sprites after it. The editor draws half transparent panels wrong  |
| `alone` is pink, `after` and `again` are pure red                                   | The blending stays off longer than the code says, or a text of the other sheet does not empty the buffer         |
| `alone` is pure red                                                                 | The blending was off before the first TextDraw. The picture tells what the game left set, and nothing of the box |

| What stands on the blue box                                | What it means                                                                                             |
| ---------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| `SHOWN`, from column 903 to column 1084, and no other word | As the code says: `SHOWN` empties the buffer of `HIDDEN`, and is itself still in it when the box is drawn |
| Both words                                                 | A text of the other font sheet does not empty the buffer                                                  |
| Neither word                                               | The buffer is emptied more often than the code says                                                       |

### Lines that are not the last

The code takes one space off the width of a line that is not the last, for right aligned text only. That makes up for the space such a line ends in when it was wrapped. A line ended by `~n~` has no such space, and the code moves it to the right all the same, past the point the text is aligned to. Centered text keeps the space, so a line that was wrapped stands half a space to the left. See [Line breaking and alignment](layout.md). Each of the two TextDraws below has the same word on both of its lines, so any move shows as a step between them.

```pawn
new Text:right = TextDrawCreate(400.0, 100.0, "HOME~n~HOME");
TextDrawFont(right, 1);
TextDrawLetterSize(right, 0.5, 2.0);
TextDrawAlignment(right, 3);
TextDrawColor(right, 0xFFFFFFFF);
TextDrawSetShadow(right, 0);
TextDrawUseBox(right, true);
TextDrawBoxColor(right, 0x000000FF);
TextDrawShowForPlayer(playerid, right);

new Text:center = TextDrawCreate(320.0, 200.0, "HOME HOME");
TextDrawFont(center, 1);
TextDrawLetterSize(center, 0.5, 2.0);
TextDrawAlignment(center, 2);
TextDrawTextSize(center, 0.0, 80.0);
TextDrawColor(center, 0xFFFFFFFF);
TextDrawSetShadow(center, 0);
TextDrawUseBox(center, true);
TextDrawBoxColor(center, 0x000000FF);
TextDrawShowForPlayer(playerid, center);
```

The first shows on a black box from the left edge of the screen to column 1203 and from row 238 to row 331, the second on one from column 836 to column 1083 and from row 479 to row 572. Look at the left ends of the two words in each, and at the right end of the first box. No picture so far shows a box of more than one line, so the bottom rows of the two boxes tell something too.

| What the picture shows                                                                                     | What it means                                                                                        |
| ---------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| First: the upper `HOME` stands 23 columns right of the lower one and sticks out of the box, to column 1223 | As the code says for right aligned text                                                              |
| First: the two words stand one above the other                                                             | A line ended by `~n~` is not moved. The editor puts right aligned lines a space too far to the right |
| Second: the upper `HOME` stands 11 columns left of the lower one, from column 882 and from column 893      | As the code says for centered text                                                                   |
| Second: the two words stand one above the other                                                            | The space at the end of a wrapped line is not counted                                                |
| A box that ends at another row                                                                             | The height of a box does not grow by one pitch a line as the code says                               |

### The bar after a token that ends a line

The code says that the font code prints one glyph too many after a token that ends a line, from below the sheet. In font 3 that glyph shows as a bar, and in the other fonts as nothing. See [Inline tokens](tokens.md). A `~n~` at the very start of a text makes a line with no bytes, which is still written to the font buffer, and the code says that such a line prints the extra glyph too, unless it is the first thing in the buffer when the buffer is emptied. The three TextDraws below are the same but for their text and their place, and the first of them is the first text on the screen.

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

| What the picture shows                                                                                                                                                   | What it means                                                                                                |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------ |
| No bar in the first box. A light gray bar in the second, from column 300 to 325 and from row 434 to 511. The same bar after the `O` of the third, from column 555 to 580 | As the code says: an empty line prints the extra glyph, unless it is first in the buffer                     |
| A bar in the first box as well                                                                                                                                           | The first entry of the buffer prints the extra glyph too                                                     |
| A bar in the third box only                                                                                                                                              | A line with no bytes prints nothing, wherever it is in the buffer                                            |
| No bar in any of the three                                                                                                                                               | The extra glyph is not printed, or it shows nothing. Or the sheet is not the stock one                       |
| The lower part of a `0` where a bar should be                                                                                                                            | The read of the sheet wraps around to its top. In the [pictures](pictures.md) at hand it is held at the edge |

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

## Selection

| Open point     | What to script                                                                                      | What the code predicts              | What to look at                                                         |
| -------------- | --------------------------------------------------------------------------------------------------- | ----------------------------------- | ----------------------------------------------------------------------- |
| The click area | The four TextDraws of the example in [The click area](selection.md), selectable, with a hover color | The four rectangles of that example | The pixels at which the hover color comes on and goes off, on each side |

## Layout

| Open point                                             | What to script                                                                                                                                                                | What the code predicts                                                                                                     | What to look at                                                  |
| ------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------- |
| The box of right aligned text while an area name shows | The TextDraw `right` of [Lines that are not the last](#lines-that-are-not-the-last), captured in the seconds after the player enters a new area and its name is on the screen | The same as with no area name, as long as the HUD was drawn on that frame                                                  | Whether the box now starts at pixel 536, which is `180 * sx - 4` |
| A string that ends in a space                          | On a server that does not trim: the text `Hello` and a space, box on                                                                                                          | No letters, and a box 8 pixels high                                                                                        | Whether `Hello` is drawn                                         |
| Two tokens before a long word                          | Left aligned at `x = 100` with `sizeX = 120`, box on, the text `~r~~h~Hello`. Beside it the same with `~r~Hello`                                                              | The first has an empty line on top and a box two lines high. The second has one line                                       | The height of the two boxes                                      |
| A glyph off the screen whose shadow is on it           | The text `Hello` with a shadow of 2, at (-1, 100) and again at (100, -1)                                                                                                      | At (-1, 100) the letter `H` is gone and its shadow is drawn. At (100, -1) all letters are gone and their shadows are drawn | Which letters and which shadows remain                           |
| Text at the top edge of the screen                     | The text `Hello` with a shadow of 2 at (100, 0), on a screen 768 pixels high and again on one 1080 pixels high                                                                | At 768 the letters are gone and their shadows are drawn. At 1080 the letters are drawn. See [The canvas](canvas.md)        | Whether the letters show at each height                          |
| The exclamation mark of font 3                         | The text `A!B` in font 3                                                                                                                                                      | A heavy exclamation mark between the two letters, and a pen move of 10 for it                                              | Whether the mark is drawn                                        |
| A leading asterisk                                     | The text `*Hello`, box on                                                                                                                                                     | Nothing at all                                                                                                             | Whether anything is drawn                                        |
| A letter size below zero                               | Letter sizes of (-0.5, 1) and (0.5, -1), no box                                                                                                                               | Nothing was worked out for this case                                                                                       | What is drawn at all                                             |

## Color, shadow and outline

| Open point                         | What to script                                                                      | What the code predicts                                                                          | What to look at                            |
| ---------------------------------- | ----------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- | ------------------------------------------ |
| Buttons that have no picture on PC | The text `A~x~B~u~C`                                                                | A white square after `A`, an arrow button after `B`                                             | What stands after `A`                      |
| `~h~` over a line break            | The text `~r~~h~` and three words, with a text size that puts one word on each line | Each line is lighter than the one above: 255, 37, 43, then 255, 55, 64, then 255, 82, 96        | The color of each line                     |
| A negative outline                 | The same word three times, with an outline of 1, of -1 and of 0                     | 1 and -1 show the same outline. The word with -1 is narrower than with 0, the word with 1 wider | The widths of the three words              |
| A font above 5                     | Fonts 6, 10 and 16, each with a short text                                          | The documentation says nothing is displayed                                                     | What is drawn, on a session that may crash |

## Sprites and previews

Which way a preview turns, which side it shows with no rotation, that it is upright and how a skin stands were seen. See [The models a preview draws](../models.md#what-pictures-settled), which has a list of its own of what is open about the models themselves.

| Open point                                     | What to script                                                                                                   | What the code predicts                                               | What to look at                                               |
| ---------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------- | ------------------------------------------------------------- |
| Where an object is put, on R5                  | A preview of an object whose collision sphere is not centered on its origin, at zoom 1 and at zoom 2             | Its origin is moved by `(-cx, (-0.1 - 2.25 * r) * zoom, 50 - cz)`    | Where the object sits in the square, compared with the editor |
| The colors of a vehicle with no preview colors | The row of [The models a preview draws](../models.md#what-is-built) on the colors of a vehicle with none         | As given there                                                       | As given there                                                |
| A sprite with a negative size                  | A sprite of a picture that is not symmetric, with a text size of (-50, 50), then (50, -50)                       | Drawn to the left of `x`, mirrored. Then above `y`, upside down      | Where the picture is and which way it faces                   |
| A library name longer than 10 bytes            | A sprite from a weapon icon library with a long name, such as `brassknuckle`, while the player holds that weapon | No texture is found                                                  | Whether the icon shows                                        |
| The sun on a vehicle                           | Model 411 with colors 3 and 3 at 12:00 in weather 1, in two separate starts of the game                          | No side is shaded: the sun is off                                    | Whether the roof is brighter than a door, each time           |
| A vehicle and the time of day                  | Model 411 with colors 3 and 3, at 12:00 and at 0:00 in weather 1                                                 | A painted panel has a red of 147 at noon and of 137 at night         | The red of the same panel in each                             |
| The lamps of the map near a preview            | Model 411 at 0:00, with the player near (0, 0, 10) and then far from it                                          | The same picture twice                                               | Whether one of the two is brighter                            |
| The dirt on a vehicle                          | Model 411 with colors 1 and 1, on a game whose `vehicle.txd` is the stock one                                    | Clean: the client has a white texture for the dirt                   | The sills and the bumpers                                     |
| The reflections on a vehicle                   | Model 411 with colors 0 and 0                                                                                    | Not plain black: a reflection lies on the paint                      | The hood and the roof                                         |
| The kinds of vehicle no picture shows          | Models 417, 473, 520, 522, 539, 556 and 606 with a rotation of (-15, 0, -40)                                     | As the editor draws them                                             | The size of each, and which parts are there                   |
| A train                                        | Models 449, 537, 538 and 569 with a rotation of (-15, 0, -40)                                                    | Not settled. 569 shows what 537 does                                 | What is drawn, and how large                                  |
| The alpha threshold of glass and rotors        | Models 487, 513, 473 and 537 on a background color of `0xFF0000FF`                                               | Not settled: the threshold that was left, 2 or 0. The editor takes 1 | Whether the edges of glass and rotors are soft                |
| The alpha threshold of an object               | A fence or a tree with a cut out texture, on a background color of `0xFF0000FF`                                  | Every texel above an alpha of 0 is blended in                        | Whether the edges are soft                                    |
| The cull mode of an object                     | An object that is one flat face, with rotations of (0, 0, 0) and (0, 0, 180)                                     | Drawn both times                                                     | Whether one of the two is empty                               |
| The cull mode of a skin                        | Skin 7 with a rotation of (0, 0, 180), alone and then beside model 411 with a lower id                           | Hair and clothes of one face show alone, not beside the car          | Whether they show from behind, each time                      |
| The placeholder                                | Model 12000, which nothing declares, with a rotation of (0, 0, 45)                                               | Model 18631, turned by half a turn and not by 45                     | What it shows, and which way it faces                         |
| The skins above 299                            | Skins 300 to 311 with a rotation of (-10, 0, -20)                                                                | A whole skin each, in the stance the editor gives it                 | The stance of each                                            |
| A custom object with no collision              | One such object, added on base 1337 and again on base 3524                                                       | Each as far away as its base would be                                | How large it is, each time                                    |

## Draw order

| Open point                   | What to script                                                                                                     | What the code predicts                       | What to look at                 |
| ---------------------------- | ------------------------------------------------------------------------------------------------------------------ | -------------------------------------------- | ------------------------------- |
| Text and the screen fade     | A word and a box, captured while the screen is faded to black                                                      | The word is visible on black. The box is not | What is visible during the fade |
| A full buffer empties itself | The five TextDraws of the example in [Draw order](order.md), each box laid over the text of the TextDraw before it | The stacking given in that example           | Which texts are covered         |

## Hazards

These are predicted to corrupt or crash the game. They are tested on a session that may be lost.

| Open point                      | What to script                                                                      | What the code predicts                                                                  | What to look at                                                             |
| ------------------------------- | ----------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- | --------------------------------------------------------------------------- |
| The buffer of 256 bytes         | The text `~r~A~n~` and then 300 letters                                             | The game writes past a buffer. A crash is likely                                        | Whether the game survives                                                   |
| A line of more than 463 bytes   | A text of 470 underscores in font 1, and a second TextDraw with two words in font 0 | The first widths of table 0 are overwritten, so the space between the two words changes | The gap between the two words, before and after the first TextDraw is shown |
| A model number of 20000 or more | A preview of model 20000                                                            | A crash, as was measured once on the original client                                    | Whether the game survives                                                   |

## Other clients

SA-MP 0.3.DL-R1 with open.mp's modification was seen to draw text, boxes and stock sprites as this reference says. See [What pictures of the game show](pictures.md). Nothing is predicted for the rest. The pictures above, taken on each, would show whether the client draws like the PC 0.3.7 client.

| Target                              | What to capture                                                                                            |
| ----------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| A mobile client                     | The first two pictures of [What to take first](#what-to-take-first), and the row on a glyph off the screen |
| The PC client with a widescreen mod | A word and a sprite at the same `x`, to see whether they still start at the same pixel                     |
| SA-MP 0.3.DL                        | A sprite and a preview of a custom model                                                                   |
| SA-MP 0.3.7-R1 and R2               | The first two pictures of [What to take first](#what-to-take-first)                                        |

## How this is known

Every row is a rule from another part, and the mark it has there. This page adds no rule. A row that says nothing was worked out has nothing in the sources to predict from.

The numbers the written out entries give were worked out with the editor's own layout and its reference rasterizer, on the stock font files. The three entries on sprites were worked out with the stock `models/txd/ld_spac.txd` as well, whose `white` is 8 by 8, white throughout and not flagged as having alpha. The screenshot key, the file it saves, what the picture is taken of and the key that hides the chat are read in `samp-r3` `gui/PlayerTags.cpp` and `gui/WndProc.cpp`. The keys are listed in [Sources](sources.md).
