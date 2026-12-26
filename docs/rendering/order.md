# Draw order

Part of [How the game draws a TextDraw](../rendering.md).

Which TextDraw ends up on top is not something a script sets. It follows from the id of each TextDraw and from one small buffer in the game's font code.

## When TextDraws are drawn

On every frame the game draws the 3D scene, then its own 2D pass: the HUD, the radar and its own text. The client draws the TextDraws right after that pass. The game then goes on with its menus, its screen fade, what it draws after the fade, and the last of its own text.

- Every shown TextDraw is drawn again on every frame. Nothing is cached, apart from the texture of a model preview.
- No TextDraw is drawn while the game's pause menu is open, or while the scoreboard is open.
- The client's own interface, such as the chat, dialogs and name tags, is drawn later still, when the frame is presented. It is above everything on this page. Where the HUD and the chat are is in [The HUD and the chat](hud.md).

## The order is the id

The client walks its table of TextDraws from id 0 to id 2303 and draws each one that is shown.

| Ids          | Which TextDraws            |
| ------------ | -------------------------- |
| 0 to 2047    | Global TextDraws           |
| 2048 to 2303 | The player's own TextDraws |

So a player's own TextDraws always come after the global ones. A script cannot put a global TextDraw over a player's.

The id is given by the server when the TextDraw is created: the lowest id that is free. To change the order of two TextDraws a script has to destroy them and create them again.

## Three things are drawn at once, and text is not

| Part of a TextDraw                                    | When it reaches the screen             |
| ----------------------------------------------------- | -------------------------------------- |
| Its box                                               | At once, in the TextDraw's turn        |
| A sprite                                              | At once, in the TextDraw's turn        |
| A model preview                                       | At once, in the TextDraw's turn        |
| Its lines of text, and their shadow or outline copies | Later, when the font buffer is emptied |

The font code does not draw a line when it is asked to. It writes the line into a buffer, and draws everything in the buffer in one go when the buffer is emptied.

A box is drawn before the text of its own TextDraw is written into the buffer, so a TextDraw's text is always above its own box.

For everything else, the rule is this: text is above every box, sprite and preview that is drawn before the buffer is next emptied, including those of TextDraws with a higher id. It is below every box, sprite and preview drawn after that. A [picture of the game](pictures.md) shows the first half: a title that is wholly covered by the opaque box of the TextDraw created right after it, and is read all the same. The second half was not seen. It is listed in [Still unknown](unknowns.md).

## The font buffer

The buffer holds 512 bytes. Every line of text is one entry, and so is every shadow or outline copy of a line.

```text
size of an entry = 48 + n + 1, rounded up to a multiple of 4
```

`n` is the number of bytes of the line as it is written: its tokens are counted, and so is the space a wrapped line ends with.

Before an entry is written, the font code makes two tests, in this order.

1. If the entry uses a different sheet than the text already in the buffer, the buffer is emptied. Fonts 0 and 2 use one sheet, fonts 1 and 3 the other. Fonts 4 and 5, which a sprite or a preview without a texture slot is printed in, each count as one more. See [One primitive, many looks](properties.md).
2. If the bytes in use are `460 - n` or more, the buffer is emptied.

Then the entry is written.

For one kind of line the two counts differ. A line that was cut inside a token written longer than three bytes is tested with the bytes up to the cut, and written with the whole token, which is 3 bytes more. See [Line breaking and alignment](layout.md).

Emptying the buffer draws its entries in the order they were written, and leaves it empty. One thing is drawn out of that order: a button token is drawn the moment the font code reaches it, while the glyphs are collected and drawn together, each time 384 of them have been collected and once more at the end. So a button lies under the glyphs of the same emptying, the ones before it included, but for those that were already drawn when it was reached. See [Inline tokens](tokens.md).

The buffer is empty when the TextDraws start, because the game's own 2D pass ends by emptying it.

### What the rule means in entries

| Lines of 20 bytes, each with   | Entries for each line | Entries that fit before the buffer is emptied     |
| ------------------------------ | --------------------- | ------------------------------------------------- |
| No shadow and no outline       | 1                     | 7 lines                                           |
| A shadow, which is the default | 2                     | 7 entries: three lines and the shadow of a fourth |
| An outline                     | 9                     | 7 entries: not even one line                      |

An entry for 20 bytes is 72 bytes. Seven of them are 504 bytes. The test passes while fewer than 440 bytes are in use, so the seventh entry is still written at 432, and the eighth empties the buffer.

An outlined line of 8 bytes or more empties the buffer in the middle of its own nine entries, even when the buffer was empty before it.

### A line that is too long

An entry needs `48 + n + 1` bytes and the buffer has 512. A single line of more than 463 bytes does not fit even an empty buffer. The font code does not check for that. It writes past the end of the buffer, into the memory that holds its width tables.

Lines that long are rare, because text wraps. A long run with no spaces, such as a row of underscores, can do it. The editor reports a line of more than 463 bytes as an error.

## Text that is emptied during the pass

When the buffer is emptied while the TextDraws are still being drawn, all the text in it reaches the screen at that moment. It is above everything drawn so far and below everything drawn after.

## Text that is left at the end

Text that is still in the buffer when the last TextDraw has been drawn stays there. The game empties the buffer at the end of the frame, after its screen fade.

| Drawn before the fade                                 | Drawn after the fade                            |
| ----------------------------------------------------- | ----------------------------------------------- |
| Boxes, sprites and previews                           | Text still in the buffer at the end of the pass |
| Text that was emptied from the buffer during the pass |                                                 |

While the screen is faded to black, what is drawn before the fade is hidden by it, and what is drawn after it stays visible.

The text that is left is also drawn under what the game has set by then, which is not what the rest of the TextDraws are drawn under: a texture is read held at its edge, and the picture of a button is read with the nearest filter. See [Sampling](sampling.md).

## Example: five TextDraws

Five TextDraws with ids 1 to 5. Each has a box, font 1, the default shadow, and one line of 20 bytes. An entry is 72 bytes, and the buffer is emptied when 440 bytes or more are in use.

| Step            | In use before | What happens                                                 | In use after |
| --------------- | ------------- | ------------------------------------------------------------ | ------------ |
| Box of 1        |               | Drawn                                                        |              |
| Shadow of 1     | 0             | Written                                                      | 72           |
| Line of 1       | 72            | Written                                                      | 144          |
| Box of 2        |               | Drawn                                                        |              |
| Shadow of 2     | 144           | Written                                                      | 216          |
| Line of 2       | 216           | Written                                                      | 288          |
| Box of 3        |               | Drawn                                                        |              |
| Shadow of 3     | 288           | Written                                                      | 360          |
| Line of 3       | 360           | Written                                                      | 432          |
| Box of 4        |               | Drawn                                                        |              |
| Shadow of 4     | 432           | Written, because 432 is less than 440                        | 504          |
| Line of 4       | 504           | The buffer is emptied: seven entries are drawn. Then written | 72           |
| Box of 5        |               | Drawn                                                        |              |
| Shadow of 5     | 72            | Written                                                      | 144          |
| Line of 5       | 144           | Written                                                      | 216          |
| End of the pass | 216           | Three entries stay in the buffer                             |              |

What the player sees, from the bottom up:

1. The boxes of 1, 2, 3 and 4.
2. The text of 1, 2 and 3 with their shadows, and the shadow of 4.
3. The box of 5.
4. The screen fade, when there is one.
5. The letters of 4, and the shadow and the letters of 5.

So the text of TextDraw 1 is above the box of TextDraw 4, which has a higher id, and below the box of TextDraw 5. The letters of 4 are above the box of 5 while their own shadow is below it.

The buffer was emptied between the shadow of 4 and its line. That is the case in which a line does not hand its color on to the next line. See [Inline tokens](tokens.md).

## What this means for the editor

- The stacking can be computed exactly. It needs the ids, the fonts, the byte length of every line and whether it has a shadow or an outline.
- A list of layers that the user can reorder freely would promise what the game cannot draw. The editor shows the order the game will use, with the global TextDraws below the player's own, and shows where text jumps over a box.

## How this is known

| Rule                                                      | Known from    | Where                                                                                                                                    |
| --------------------------------------------------------- | ------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| TextDraws are drawn right after the game's 2D pass        | source        | `samp-r3` `SampMain.cpp`; `samp-r4` section 2.4                                                                                          |
| Not drawn with the pause menu or the scoreboard open      | source        | `samp-r3` `SampMain.cpp`, `SimplePools.cpp`; `samp-r4` sections 2.4 and 14.1                                                             |
| The client's own interface is drawn at present time       | source        | `samp-r4` sections 1 and 2.3                                                                                                             |
| Ids 0 to 2303 in rising order                             | source, game  | `samp-r3` `SimplePools.cpp`, `Pools.h`; `samp-r4` section 14.1; `libsamp` trace: a preview and the next TextDraw drawn in id order       |
| Player TextDraws are ids 2048 and up                      | source        | `omp` `Shared/NetCode/textdraw.hpp`; `omp-sdk` `values.hpp`                                                                              |
| The server gives the lowest free id                       | source        | `omp-sdk` `include/Impl/pool_impl.hpp`; `samp-2008` `server/textdrawpool.cpp`                                                            |
| The box is drawn at once, the text is written to a buffer | source, game  | `gta-m` `font.cpp` (`PrintString`, `RenderString`), and the title of a shop in the [pictures](pictures.md), which shows over a later box |
| Sprites and previews are drawn at once                    | source        | `samp-r3` `CTextDraw.cpp`, `ScriptAndTasks.cpp`                                                                                          |
| Buffer size, entry size, the two tests                    | source        | `gta-m` `font.cpp` (`RenderString`), `font.h`, and the original machine code of `RenderString`                                           |
| Fonts 4 and 5 count as sheets of their own                | source        | `gta-m` `font.cpp` (`SetFontStyle`, `RenderString`). Not seen in game                                                                    |
| A line cut inside a token is tested with 3 bytes fewer    | source        | `gta-m` `font.cpp` (`RenderString`, `ProcessCurrentString`), and the original machine code of `RenderString`                             |
| A button is drawn at once, glyphs 384 at a time           | source        | `gta-m` `font.cpp` (`PrintChar`, `RenderFontBuffer`), `sprite2d.cpp` (`AddToBuffer`, `IsVertexBufferFull`), `Sprite.h`                   |
| The buffer is empty when the TextDraws start              | source        | `gta-r` `app_game.cpp` (`Render2dStuff`)                                                                                                 |
| The numbers of entries that fit                           | derived       | Computed from the two tests                                                                                                              |
| A line of more than 463 bytes overruns the buffer         | derived       | From `gta-m` `font.cpp` and the addresses of the buffer and the width tables. Not seen in game                                           |
| What the game does after the TextDraws, and the fade      | source        | `gta-r` `app_game.cpp` (`Idle`); `samp-r4` section 2.4, which marks the effect on screen as inferred                                     |
| Text over later boxes                                     | derived, game | From the rows above. Seen while the buffer is not emptied between the two: [pictures](pictures.md)                                       |
| Text under later boxes once the buffer is emptied         | derived       | From the rows above. Not seen in game                                                                                                    |
| Text over the fade                                        | derived       | From the rows above. Not seen in game                                                                                                    |
| What the text left at the end is drawn under              | derived       | From `gta-m` `hud.cpp` (`DrawAfterFade`) and the rows of [Sampling](sampling.md). Not seen in game                                       |
| The worked example                                        | derived       | Computed from the rules                                                                                                                  |

The keys in the last column are listed in [Sources](sources.md).
