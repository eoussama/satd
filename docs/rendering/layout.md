# Line breaking and alignment

Part of [How the game draws a TextDraw](../rendering.md).

The game breaks a string into lines with one routine, `CFont::ProcessCurrentString`. It runs twice for a TextDraw with a box: once to count the lines, so the box knows its height, and once to print them. This part is that routine, in the order it works.

## Terms

| Term    | Meaning                                                                                             |
| ------- | --------------------------------------------------------------------------------------------------- |
| Cursor  | The place in the text the routine has reached                                                       |
| Token   | A tilde, some bytes and a closing tilde, such as `~r~` or `~n~`. See [Inline tokens](tokens.md)     |
| Piece   | What the routine measures in one step: roughly one word                                             |
| `w`     | The width of the line so far, in pixels. For left aligned text it also holds where the line started |
| `L`     | The limit `w` may not pass, in pixels                                                               |
| `space` | The advance of a space, in pixels. It includes the outline. See [Text](text.md)                     |
| `pitch` | The distance from one line to the next, `18 * Sy`                                                   |
| `R`     | The game's right justify wrap, in pixels. The client never sets it                                  |

## Where a line starts and where it must end

| Alignment | `w` starts at | `L`          |
| --------- | ------------- | ------------ |
| Left      | `X`           | `sizeX * sx` |
| Center    | 0             | `sizeY * sx` |
| Right     | 0             | `X - R`      |

For left aligned text `w` is a place on the screen: it starts at the TextDraw's own `X`, and `L` is a place on the screen too. For centered and right aligned text `w` is a plain width.

## Measuring a piece

The measure `m` of the piece at the cursor:

```text
m = 0
if the cursor is on a token:
    if the byte right after that token is another tilde: m is 0, stop
    skip the token
add the advance of every byte, up to the next space, the next tilde or the end of the text
```

A piece is at most one token followed by a run of glyphs. Tokens have no width. The run ends at a space, at the end of the text, and also at the next tilde.

The measure is taken on a copy of the text that holds at most 399 bytes, counted from the cursor. A run of glyphs that goes on past that is measured only as far as the copy reaches.

## The loop

```text
w     = the start value
first = true

repeat while the cursor is not at the end of the text:

    1. m = the measure of the piece at the cursor

    2. if the cursor is on a token, step over that one token

    3. if (w + m > L and not first), or the token was ~n~:
           end the line
           w = the start value, first = true
       otherwise:
           w = w + m
           move the cursor to the next space, the next tilde or the end of the text
           if it is the end of the text:
               this is the last line: draw it
           otherwise:
               if it is a space: w = w + space, and step over the space
               first = false
```

Ending a line, in step 3:

1. If the token stepped over in step 2 was a button, step back to before it. The button starts the next line.
2. The line holds the bytes from where it started up to the cursor. If the token was `~n~`, it holds them up to just before the `~n~`.
3. The line is drawn at the place given below.
4. If a color token was seen, the rest of the text gets that token put back in front of it. See [Inline tokens](tokens.md).
5. The next line starts at the cursor, one `pitch` lower.

When a line ends because the piece did not fit, the piece is not used up. The next round measures it again, as the first piece of the new line.

## Where each line is drawn

Line number `k`, counted from 0, is drawn with its top at `Y + k * pitch`. Its left end is at:

| Alignment | A line that was ended in step 3 | The last line |
| --------- | ------------------------------- | ------------- |
| Left      | `X`                             | `X`           |
| Center    | `X - w / 2`                     | `X - w / 2`   |
| Right     | `X - (w - space)`               | `X - w`       |

The pen starts there and moves right, glyph by glyph.

## What follows from the loop

### Where a line can break

- At a space.
- At a token that comes after at least one glyph, because a piece ends at a tilde. So `Hello~r~World` can break between the two words.
- At `~n~`, always.

An underscore is not a space. Text joined by underscores is one piece and never breaks.

### The first piece of a line always fits

While `first` is true the width test is skipped. A word that is wider than the limit is still put on the line, alone, and sticks out.

If the limit is already behind the start of the line, every line gets exactly one piece. That is the case for left aligned text whose `sizeX` is smaller than its `x`.

There is one exception. `first` is cleared by any piece that is put on the line, even one with no width. When a line starts with two tokens side by side, such as `~r~~h~Hello`, the first round measures 0 and clears `first`. If `Hello` is then too wide, the line ends at once with nothing but the two tokens on it. The text gets an empty line on top, and its box is one line taller.

A space where a line starts does the same. A space by itself is a piece with no width: it is put on the line, it clears `first`, and its advance is added to `w`. So a text that begins with a space can get an empty line on top, and so can a line that starts at the second of two spaces in a row.

### A space is counted with the word before it

The space after a word is added to `w` as soon as the word is placed. A line that ends because the next word did not fit therefore has a `w` that includes that last space.

- Centered: such a line is centered with its space, so its letters sit half a space to the left of where they would be centered.
- Right aligned: such a line is moved right by one `space`, which makes up for it. Its letters end at `X`.

A line ended by `~n~` right after a letter has no space at its end. Right aligned, it is still moved right by one `space`, so its letters end one `space` to the right of `X`. Writing a space before the `~n~` avoids that. The same goes for a line that wraps at a token with no space before it, as `Hello~r~World` can.

Neither of the two moves was seen in the game. They are listed in [Still unknown](unknowns.md).

### What `~n~` does

| Text       | Lines                   |
| ---------- | ----------------------- |
| `A~n~B`    | `A`, `B`                |
| `A~n~~n~B` | `A`, an empty line, `B` |
| `~n~A`     | An empty line, `A`      |
| `A~n~`     | `A`                     |

The code that ends a line assumes the token is exactly three bytes long. A longer spelling such as `~new~` is read as a new line but cuts the line in the wrong place. Tokens are written with one letter.

### A string that ends in a space loses its last line

The last line is drawn only when the cursor reaches the end of the text straight from a piece. If the text ends in a space, the routine steps over that space, finds the end, and stops without drawing the line it was building.

| Text                      | With no wrapping                | With a limit that breaks after `Hello` |
| ------------------------- | ------------------------------- | -------------------------------------- |
| `Hello`                   | One line                        | One line                               |
| `Hello` and a space       | Nothing, and no line is counted | Nothing, and no line is counted        |
| `Hello World` and a space | Nothing, and no line is counted | `Hello` only, one line                 |

The open.mp server removes the spaces at the end of a text before it sends it, so this reaches a client only from a server that does not.

### A button moves to the next line

A button token is not measured, so it never makes a line too long by itself. If the piece that follows it does not fit, the button goes to the next line together with that piece.

The game takes the button there by stepping back three bytes from the end of its token. For a button written longer, such as `~up~`, that is a place inside the token.

- The line that ends is written with the whole token, because its opening tilde is on the line. The button is drawn at the end of that line and does not move.
- The next line starts at the last two bytes between the tildes, which are now read as glyphs, and the closing tilde comes after them. That tilde now opens a token. Every tilde after it is paired the other way around, and the last one is left with no partner.

```text
Hello ~up~World   with a limit that World does not fit in after Hello

line 1    Hello ~up~     the button is drawn here
line 2    up~World       two glyphs, then a token that nothing closes
```

The font code looks for the closing tilde of a token without watching for the end of the text, so it reads on into the memory behind the text, as it does for a key token with an unknown action name. See [Inline tokens](tokens.md). A longer button whose piece fits, or that is the first piece of its line, is skipped whole and does no harm. The editor warns about a button token written longer than three bytes. None of this was seen, and it is listed in [Still unknown](unknowns.md).

## The three meanings of the text size

`TextDrawTextSize` means something different for each alignment.

| Alignment | `sizeX`                                                                           | `sizeY`                                                         |
| --------- | --------------------------------------------------------------------------------- | --------------------------------------------------------------- |
| Left      | The right edge, as a place on the canvas. Lines wrap there and the box ends there | Only the height of the click area                               |
| Center    | Only the height of the click area                                                 | The width lines may have. The box is that wide, centered on `x` |
| Right     | Only the click area                                                               | Only the height of the click area                               |

For left aligned text `sizeX` is not a width. A TextDraw at `x = 100` with `sizeX = 160` has 60 units of room, not 160.

For centered text the two values swap roles, and the width in `sizeY` is scaled by `sx`.

For right aligned text neither value reaches the font code. That is the next section.

For sprites and previews the text size is a plain width and height. See [Sprites](sprites.md).

## Right aligned text

The font code takes the left edge for right aligned text from its own value, the right justify wrap `R`. The client sets the wrap edge and the center size from the text size, but it never sets `R`. The SA-MP team's source from 2008 has the call that would set it to 0, commented out.

So `R` holds whatever the game's own HUD code last wrote to it.

| Who writes `R`                                             | Value          | When                                                                                    |
| ---------------------------------------------------------- | -------------- | --------------------------------------------------------------------------------------- |
| The mission timers of the HUD                              | 0              | On every frame the HUD is drawn                                                         |
| The clock, the vehicle name, the stats box, the radio name | 0              | When they are drawn                                                                     |
| The area name                                              | `180 * sx`     | While an area name is on the screen. It is drawn after the TextDraws, late in the frame |
| The pause menu                                             | 10, 84 or more | While the menu is open                                                                  |

On a normal frame the HUD pass runs before the TextDraws and leaves `R` at 0. Then, for a right aligned TextDraw:

- A line may be as wide as `X`. It wraps when it would start left of the screen's left edge.
- The box starts 4 pixels left of the screen's left edge and ends 4 pixels right of `X`.

On a frame where the HUD pass did not run and an area name was drawn the frame before, `R` is still `180 * sx`.

The scripting documentation says something else, that the text size is the left corner of the box, and another editor draws a third thing. A [picture of the game](pictures.md) shows the box as the code has it: a right aligned text at `x = 501.5` with a text size of (501, 0) has a box from the left edge of the screen to 4 pixels right of the text. What the box does while an area name shows was not seen. That is listed in [Still unknown](unknowns.md).

## Example: centered text

A TextDraw at (320, 200), font 1, the default letter size 0.48 by 1.12, proportional on, the default shadow, the text `Hello World`, on a screen of 1920 by 1080.

`sx = 3`, `sy = 2.4107`, `Sx = 1.44`, `X = 960`, `Y = 482.14`, `pitch = 24.3`.

| Piece   | Widths from table 1 | Sum | In pixels |
| ------- | ------------------- | --- | --------- |
| `Hello` | 22, 19, 9, 9, 21    | 80  | 115.2     |
| A space | 15                  | 15  | 21.6      |
| `World` | 31, 21, 15, 9, 20   | 96  | 138.24    |

With `sizeY = 200`, `L = 600`. Everything fits on one line: `w = 115.2 + 21.6 + 138.24 = 275.04`. The line is drawn from `960 - 137.52 = 822.48` to `1097.52`, at `y = 482.14`.

With `sizeY = 60`, `L = 180`:

| Round | Piece   | `w` before | `m`    | Test                     | Result                              |
| ----- | ------- | ---------- | ------ | ------------------------ | ----------------------------------- |
| 1     | `Hello` | 0          | 115.2  | Skipped, `first` is true | Placed. With its space, `w = 136.8` |
| 2     | `World` | 136.8      | 138.24 | `275.04 > 180`           | The line ends                       |
| 3     | `World` | 0          | 138.24 | Skipped, `first` is true | Placed. End of text, the last line  |

| Line                  | `w`    | Left end               | Top    |
| --------------------- | ------ | ---------------------- | ------ |
| `Hello` and its space | 136.8  | `960 - 68.4 = 891.6`   | 482.14 |
| `World`               | 138.24 | `960 - 69.12 = 890.88` | 506.44 |

The letters of `Hello` run from 891.6 to 1006.8. Their middle is at 949.2, which is 10.8 pixels, half a space, left of `X`.

## Example: left aligned text and its right edge

The same text and sizes, left aligned at (100, 100), with `sizeX = 160`.

`X = 300`, `L = 160 * 3 = 480`. `w` starts at 300.

| Round | Piece   | `w` before | `m`    | Test                     | Result                              |
| ----- | ------- | ---------- | ------ | ------------------------ | ----------------------------------- |
| 1     | `Hello` | 300        | 115.2  | Skipped, `first` is true | Placed. With its space, `w = 436.8` |
| 2     | `World` | 436.8      | 138.24 | `575.04 > 480`           | The line ends                       |
| 3     | `World` | 300        | 138.24 | Skipped, `first` is true | Placed. End of text, the last line  |

Both lines start at 300 pixels. With `sizeX = 200`, `L` is 600 and the text stays on one line, which ends at 575.04.

## Example: right aligned text

The same text and sizes, right aligned at (600, 100), with `R` at 0. `X = 1800` and `L = 1800`.

| Text                         | Line         | `w`                    | Left end | Its letters end at |
| ---------------------------- | ------------ | ---------------------- | -------- | ------------------ |
| `Hello World`                | The only one | 275.04                 | 1524.96  | 1800               |
| `Hello~n~World`              | `Hello`      | `115.2 - 21.6 = 93.6`  | 1706.4   | 1821.6             |
| `Hello~n~World`              | `World`      | 138.24                 | 1661.76  | 1800               |
| `Hello`, a space, `~n~World` | `Hello`      | `136.8 - 21.6 = 115.2` | 1684.8   | 1800               |

## Where a caret stands

The game has no caret. Whoever types a text on the canvas needs one, and where it stands follows from the lines above and from the steps of the pen along them. Each place of the text, before a letter, between two and after the last one, is then on one line and in one spot of it.

The pen starts at the left end of the line. A letter moves it by its advance, and a caret before the letter stands where the pen was.

| What stands in the text                  | Where a caret stands                                                                                                        |
| ---------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| A token                                  | In one spot, before it and after it: it has no width                                                                        |
| A button token                           | Before the button, and after it, which is `17 * Sy` and the outline further on                                              |
| A key token                              | Before the name of the key, and after it                                                                                    |
| The space a line wrapped at              | Before the space at the end of that line, and after it at the start of the next one                                         |
| The token of a piece that did not fit    | Before the token at the end of that line, and after it at the start of the next one, where the game puts a color token back |
| `~n~`                                    | Before it at the end of the line it ends, and after it at the start of the next one                                         |
| `~n~` at the end of the text, or no text | On a line the game begins and never draws: where the alignment puts a line with no width                                    |
| A character the game has no byte for     | In one spot, before it and after it: it is never sent                                                                       |
| What the game loses of a text            | At the end of the last line. See [Inline tokens](tokens.md)                                                                 |

A token longer than three bytes at which a line ends is cut, and the next line starts within it: see [`~n~`](#what-n-does) and [A button moves to the next line](#a-button-moves-to-the-next-line).

A text the client puts a message in place of has no such places, and neither has one it does not take. See [Validation and limits](limits.md).

## How this is known

| Rule                                                          | Known from    | Where                                                                                                                                                                                                     |
| ------------------------------------------------------------- | ------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Start value and limit per alignment                           | source, game  | `gta-m` `font.cpp` (`ProcessCurrentString`); `gta-r` `Font.cpp`; the lines and the breaks of the [pictures](pictures.md)                                                                                  |
| The measure of a piece, and its copy of 399 bytes             | source        | `gta-m` `font.cpp` (`GetStringWidth`, `GetNextSpace`), `font.h`                                                                                                                                           |
| The loop, the width test and `first`                          | source, game  | `gta-m` `font.cpp` (`ProcessCurrentString`); `gta-r` `Font.cpp`; twelve captions of the [pictures](pictures.md), broken where the loop breaks them                                                        |
| Where each line is drawn                                      | source, game  | `gta-m` `font.cpp` (`ProcessCurrentString`); the three alignments of the [pictures](pictures.md). A right aligned line that is not the last was not seen, and neither was a centered one that was wrapped |
| The advance of a space includes the outline                   | source, game  | `gta-m` `font.cpp` (`GetCharacterSize`); the outlined texts of the [pictures](pictures.md)                                                                                                                |
| Two tokens side by side, or a space, clear `first`            | derived       | Follows from `GetStringWidth` and the loop. Not seen in game                                                                                                                                              |
| A line ending in a space, and the half space shift            | derived       | Follows from the loop. Not seen in game                                                                                                                                                                   |
| A string ending in a space loses its last line                | source        | `gta-m` `font.cpp` and `gta-r` `Font.cpp` agree. Not seen in game                                                                                                                                         |
| open.mp removes spaces at the end                             | source        | `omp` `Server/Components/TextDraws/textdraw.hpp` (`trimText`)                                                                                                                                             |
| The three-byte assumption for `~n~` and buttons               | source        | `gta-m` `font.cpp` (`ProcessCurrentString`)                                                                                                                                                               |
| A longer button leaves a tilde unpaired where a line wraps    | derived       | From the row above and `gta-m` `font.cpp` (`RenderString`, `ParseToken`). Not seen in game                                                                                                                |
| Left: `sizeX` is the right edge. Center: `sizeY` is the width | source, game  | `samp-r3` `CTextDraw.cpp`; `samp-r5`; `gta-m` `font.cpp`; the boxes of the [pictures](pictures.md)                                                                                                        |
| The client never sets `R`                                     | source        | `samp-r3`; `samp-r5`; `samp-r4` section 14.2; `samp-2008`, where the call is commented out                                                                                                                |
| Who writes `R`, and with what                                 | source        | `gta-m` `hud.cpp`, `Frontend.cpp`                                                                                                                                                                         |
| What right aligned text does in a real session                | derived, game | From the two rows above. The box and the place of the line were seen: [pictures](pictures.md). A line that wraps was not. `omp-docs` and `leonardo541` say otherwise                                      |
| Where a caret stands                                          | derived       | Follows from the lines and the steps of the pen. The game has no caret                                                                                                                                    |
| The worked examples                                           | derived       | Computed from the rules and the stock width table                                                                                                                                                         |

The keys in the last column are listed in [Sources](sources.md).
