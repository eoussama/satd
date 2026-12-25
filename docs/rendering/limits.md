# Validation and limits

Part of [How the game draws a TextDraw](../rendering.md).

This part gathers what the client and the server check, what they change without saying so, how many of each thing there can be, and what neither of them checks although it breaks. The last list is what the editor checks for them.

## What the client does to a text

The client checks a text when a TextDraw is shown and when its text is set. It checks three things, in this order.

| Check                                                                          | What the client does                                                                                                                                                                                                                                                                    |
| ------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| The text is 800 bytes or longer                                                | The text is not taken. On show, the TextDraw is not created and the client writes `Warning: ignoring large TextDraw size=` and the length to the chat. When the text of a shown TextDraw is set, 800 bytes leave it with an empty text, and more than 800 leave it with the text it had |
| A tilde has no partner, or more than 23 bytes stand between two tildes         | The text is replaced by `Error: unmatched tilde`                                                                                                                                                                                                                                        |
| The text has a token that starts with `k` or `K`, and is longer than 255 bytes | The text is replaced by `Error: can't use k-codes in long string`                                                                                                                                                                                                                       |

So the longest text a TextDraw can show is 799 bytes.

The two error messages are put in place of the text and are drawn like any text. The player reads them on the screen.

The tilde check pairs tildes from the start of the text. It does not know which tokens exist: `~zz~` passes, and is skipped when drawn.

## What the client checks in a sprite name

See [Sprites](sprites.md): a colon, fewer than 64 bytes in all, no slash and no backslash. A library name is looked up by its first 10 bytes.

## How many

| Limit                                                     | Value                    |
| --------------------------------------------------------- | ------------------------ |
| Global TextDraws on a server                              | 2048, with ids 0 to 2047 |
| TextDraws of one player                                   | 256, with ids 0 to 255   |
| TextDraws on one player's screen                          | 2304                     |
| Sprites and model previews on one player's screen at once | 200                      |
| Bytes of text                                             | 799                      |
| Bytes of text with a key token                            | 255                      |
| Bytes between two tildes                                  | 23                       |
| Bytes of a sprite name                                    | 63                       |

The 200 is the number of texture slots. A shown sprite holds one, and so does every preview that has been rendered. The one after the 200th is drawn as text in font 4 or 5, which is an error state. The editor warns before the limit is reached, not at it.

## The range of each value

| Value              | What is meant        | What happens outside                                                                             |
| ------------------ | -------------------- | ------------------------------------------------------------------------------------------------ |
| Font               | 0 to 5               | See below                                                                                        |
| Alignment          | 1, 2 or 3            | See below                                                                                        |
| Shadow and outline | 0 and up             | Sent as one byte. 128 to 255 are read as -128 to -1. See [Outline and shadow](outline-shadow.md) |
| Preview model      | A model the game has | Sent as 16 bits and read as signed. See [Model previews](previews.md)                            |
| Text size          | Above 0              | Zero or less cannot be clicked. A negative size turns a box or a sprite around                   |
| Position           | Any                  | Not clamped. Glyphs that start off the screen are dropped. See [Text](text.md)                   |

### Fonts above 5

| Font         | open.mp server | What the documentation says of the client |
| ------------ | -------------- | ----------------------------------------- |
| 6 to 15      | Sent as it is  | Nothing is displayed                      |
| 16           | Changed to 0   | Nothing is displayed                      |
| 17 and above | Changed to 0   | The client crashes                        |
| Below 0      | Changed to 0   |                                           |

The font code uses the font as an index into its sheets and width tables. It has two of each. For any font above 3 that reaches it, it reads the memory that follows them. The editor accepts 0 to 5 only.

### Alignments other than 1, 2 and 3

A script value of 0 means not set, which draws as left.

On the open.mp server any other value is stored unchecked, and when the TextDraw is shown the alignment flags it sends are left undefined. The SA-MP team's server source from 2007 clears all three flags for any value other than 1, 2 and 3, which draws as left. The editor accepts 1, 2 and 3.

## What the open.mp server does to a text

| What                             | Result                                                                 |
| -------------------------------- | ---------------------------------------------------------------------- |
| A text of 800 bytes or more      | Cut to 799 bytes                                                       |
| Spaces at the end of a text      | Removed. A text of nothing but spaces becomes empty, and shows nothing |
| A font of 16 or more, or below 0 | Changed to 0                                                           |

The text is treated this way when a TextDraw is created and whenever its text is set. The font is checked when it is set.

### Format arguments and the percent sign

On open.mp, `TextDrawCreate` and `TextDrawSetString` take a format string and arguments, like `format`.

- With no arguments after the text, the text is used as it is. A percent sign is an ordinary character.
- With one argument or more, the text is a format. A percent sign that should be shown has to be written twice.
- A format string of 8192 characters or more gives an empty text.

The classic SA-MP functions take a plain text and no arguments.

What the SA-MP 0.3.7 server does to a text before it sends it is not known. That server is closed.

## What nothing checks

These pass the server and the client and then go wrong in the game. The editor reports them.

| Case                                                                     | What goes wrong                                             | Where it is explained                      |
| ------------------------------------------------------------------------ | ----------------------------------------------------------- | ------------------------------------------ |
| A color token, then a line end with more than 252 bytes of text after it | The game writes past a buffer of 256 bytes. It can crash    | [Inline tokens](tokens.md)                 |
| A single line of more than 463 bytes                                     | The game writes past its font buffer, into its width tables | [Draw order](order.md)                     |
| In fonts 2 and 3, a byte below 32 or above 239                           | The game reads past its sheets and tables                   | [Text](text.md)                            |
| A key token whose action name the game does not know                     | A tilde is left unpaired: the game reads past the text      | [Inline tokens](tokens.md)                 |
| A button token written longer than three bytes, where a line wraps at it | The same                                                    | [Line breaking and alignment](layout.md)   |
| A sprite or a preview with no texture slot                               | It is drawn as text in a font that does not exist           | [One primitive, many looks](properties.md) |
| A preview of a model number that is never rendered                       | The same                                                    | [Model previews](previews.md)              |
| A preview of model 20000 or more                                         | The client can crash                                        | [Model previews](previews.md)              |
| A text that ends in a space, on a server that does not trim it           | The last line is not drawn                                  | [Line breaking and alignment](layout.md)   |

## What is legal and still surprises

The editor points these out without calling them errors.

| Case                                                      | What happens                                                                                                  | Where it is explained                      |
| --------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- | ------------------------------------------ |
| A text that starts with an asterisk                       | Nothing is drawn                                                                                              | [Text](text.md)                            |
| A character the font has no glyph for                     | A gap, or another character                                                                                   | [Text](text.md)                            |
| `{RRGGBB}` in a text                                      | It is drawn as letters                                                                                        | [Inline tokens](tokens.md)                 |
| A new line token written longer than `~n~`                | The line is cut in the wrong place                                                                            | [Line breaking and alignment](layout.md)   |
| Two tokens side by side, or a space, before a long word   | An empty line on top                                                                                          | [Line breaking and alignment](layout.md)   |
| `~h~` as the last color token before a line end           | Every further line is lighter than the one before. In outlined text, each is the text color made lighter once | [Inline tokens](tokens.md)                 |
| In fonts 2 and 3, a line that ends in a token or is empty | An extra glyph from off the sheet is drawn                                                                    | [Inline tokens](tokens.md)                 |
| After a color token, a button and a word too wide to fit  | The button, the word and all the text after them are not drawn                                                | [Inline tokens](tokens.md)                 |
| An outline on text that wraps or is centered              | The text is wider than without it                                                                             | [Outline and shadow](outline-shadow.md)    |
| Right aligned text with a box                             | The box runs to the left edge of the screen                                                                   | [Line breaking and alignment](layout.md)   |
| A selectable TextDraw with the default text size          | It can be clicked far outside what it shows                                                                   | [The click area](selection.md)             |
| A sprite or a preview with the default text size or color | It covers the screen, or is drawn dim                                                                         | [One primitive, many looks](properties.md) |
| A sprite of a texture with no alpha, drawn after a box    | The alpha of its color is not used                                                                            | [Sampling](sampling.md)                    |
| A box that another TextDraw's text should be under        | Text drawn earlier can end up above it                                                                        | [Draw order](order.md)                     |
| A preview of a vehicle with no preview colors             | The colors are not defined                                                                                    | [Model previews](previews.md)              |

## How this is known

| Rule                                                 | Known from | Where                                                                                                                          |
| ---------------------------------------------------- | ---------- | ------------------------------------------------------------------------------------------------------------------------------ |
| The three checks on a text, their order and messages | source     | `samp-r3` `CTextDraw.cpp` (`SetText`), `ScriptRPCObjects.cpp`; `samp-r5` `closure_textdraw_set_text.cpp`; `samp-r4` section 22 |
| 23 bytes between tildes                              | source     | `samp-r3` and `samp-r5`: the count starts at the opening tilde and may reach 24                                                |
| 2048 global and 256 for each player                  | source     | `omp-sdk` `values.hpp`; `omp-docs` `limits.md`                                                                                 |
| 2304 on one client                                   | source     | `samp-r3` `Pools.h`, `SimplePools.cpp`                                                                                         |
| 200 texture slots                                    | source     | `samp-r3` `ScriptAndTasks.cpp`; `samp-r4` section 14.3a; `resamp`. `omp-docs` says 100 sprites                                 |
| What open.mp does with fonts, and to a text          | source     | `omp` `Server/Components/TextDraws/textdraw.hpp` (`setStyle`, `trimText`); `omp-sdk` `values.hpp`                              |
| What the documentation says of fonts above 5         | source     | `omp-docs` `TextDrawFont.md`                                                                                                   |
| The font is an index into two sheets and two tables  | source     | `gta-m` `font.cpp` (`SetFontStyle`, `RenderFontBuffer`), `font.h`                                                              |
| Alignment on open.mp                                 | source     | `omp` `Server/Components/Pawn/Scripting/TextDraw/Natives.cpp`, `Server/Components/TextDraws/textdraw.hpp`                      |
| Alignment on the old SA-MP server                    | source     | `samp-2008` `server/textdrawpool.cpp`                                                                                          |
| Format arguments and the percent sign                | source     | `omp` `Server/Components/Pawn/format.cpp`, `Natives.cpp`; `omp-stdlib` `omp_textdraw.inc`                                      |
| The cases nothing checks                             | derived    | Each from the part it links to                                                                                                 |

The keys in the last column are listed in [Sources](sources.md).
