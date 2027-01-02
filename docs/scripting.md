# TextDraws from the script's side

This is the reference for `@satd/pawn`, the package that writes Pawn code for a design and reads existing code back. It says what the scripting interface is on each server, what a call does, what the engine assumes when a call is missing, what the server and the client reject, what code scripters expect to receive, and what real code looks like when it has to be read.

Every statement here was checked against the source it names in [Sources](#sources). Where a source could not be read, or where two disagree, the text says so.

## Contents

- [Terms](#terms)
- [The natives](#the-natives)
- [What a call does](#what-a-call-does)
- [Defaults](#defaults)
- [Limits and validation](#limits-and-validation)
- [The code scripters expect](#the-code-scripters-expect)
- [Reading code back](#reading-code-back)
- [Project formats of the in-game editors](#project-formats-of-the-in-game-editors)
- [Targets other than Pawn](#targets-other-than-pawn)
- [Sources](#sources)

## Terms

| Term            | Meaning                                                                                                                      |
| --------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| Target          | The server the code is written for: SA-MP 0.3.7 or open.mp. Both serve the same SA-MP client                                 |
| Global TextDraw | Created once on the server with `TextDrawCreate` and shown to any number of players. Its handle has the tag `Text:`          |
| Player TextDraw | Created for one player with `CreatePlayerTextDraw`. Its handle has the tag `PlayerText:` and is valid for that player only   |
| Handle          | The expression a script stores the created TextDraw in and passes to every later call, such as `gLogo` or `hud[playerid][3]` |
| Setter          | A native that changes one property of a TextDraw, such as `TextDrawLetterSize`                                               |
| Show            | The call that sends a TextDraw to a client: `TextDrawShowForPlayer`, `TextDrawShowForAll` or `PlayerTextDrawShow`            |
| Cell            | Pawn's only data type, 32 bits. A `Float:` cell holds an IEEE 754 single precision number, called float32 here               |
| Byte            | One character of a TextDraw's text as the server sends it. The game's fonts are indexed by byte, not by Unicode character    |
| Literal         | An argument written as a number, `true`, `false` or one quoted string                                                        |
| Computed        | An argument whose value the source text alone does not give: a variable, a call, arithmetic on either                        |

The existing tools are named throughout by their author or by a short name:

| Name in this document | What it is                                                                                |
| --------------------- | ----------------------------------------------------------------------------------------- |
| Zamaroht's editor     | An in-game editor, a filterscript                                                         |
| iPLEOMAX's editor     | An in-game editor, a filterscript                                                         |
| adri1's TDEditor      | An in-game editor, a filterscript, with the save format of iPLEOMAX's extended            |
| Nickk's editor (NTD)  | An in-game editor, a filterscript                                                         |
| Nexor's editor        | An in-game editor, a gamemode                                                             |
| Leonardo541's editor  | A web editor that draws with the game's font atlases                                      |
| The web designer      | San-Andreas-Online's web-textdraw-editor                                                  |
| pawn-playground       | A web tool that compiles Pawn in the browser and edits the TextDraws it finds in a script |
| SA-Map-Studio         | A desktop map editor with a TextDraw editor                                               |

## The natives

A global native takes the handle first. A per-player native takes `playerid` first and the handle second. The tables give the parameters that follow the handle.

### SA-MP 0.3.7

From the includes shipped with the 0.3.7 server (`a_samp.inc` and `a_players.inc`, copyright line 2005-2015). No parameter has a tag except `Float:`, and the handles are tagged `Text:` and `PlayerText:`.

| Global                                          | Per-player                                                            | Parameters after the handle                                |
| ----------------------------------------------- | --------------------------------------------------------------------- | ---------------------------------------------------------- |
| `Text:TextDrawCreate(Float:x, Float:y, text[])` | `PlayerText:CreatePlayerTextDraw(playerid, Float:x, Float:y, text[])` | None: these return the handle                              |
| `TextDrawDestroy`                               | `PlayerTextDrawDestroy`                                               | None                                                       |
| `TextDrawLetterSize`                            | `PlayerTextDrawLetterSize`                                            | `Float:x, Float:y`                                         |
| `TextDrawTextSize`                              | `PlayerTextDrawTextSize`                                              | `Float:x, Float:y`                                         |
| `TextDrawAlignment`                             | `PlayerTextDrawAlignment`                                             | `alignment`                                                |
| `TextDrawColor`                                 | `PlayerTextDrawColor`                                                 | `color`                                                    |
| `TextDrawUseBox`                                | `PlayerTextDrawUseBox`                                                | `use`                                                      |
| `TextDrawBoxColor`                              | `PlayerTextDrawBoxColor`                                              | `color`                                                    |
| `TextDrawSetShadow`                             | `PlayerTextDrawSetShadow`                                             | `size`                                                     |
| `TextDrawSetOutline`                            | `PlayerTextDrawSetOutline`                                            | `size`                                                     |
| `TextDrawBackgroundColor`                       | `PlayerTextDrawBackgroundColor`                                       | `color`                                                    |
| `TextDrawFont`                                  | `PlayerTextDrawFont`                                                  | `font`                                                     |
| `TextDrawSetProportional`                       | `PlayerTextDrawSetProportional`                                       | `set`                                                      |
| `TextDrawSetSelectable`                         | `PlayerTextDrawSetSelectable`                                         | `set`                                                      |
| `TextDrawSetString`                             | `PlayerTextDrawSetString`                                             | `string[]`                                                 |
| `TextDrawSetPreviewModel`                       | `PlayerTextDrawSetPreviewModel`                                       | `modelindex`                                               |
| `TextDrawSetPreviewRot`                         | `PlayerTextDrawSetPreviewRot`                                         | `Float:fRotX, Float:fRotY, Float:fRotZ, Float:fZoom = 1.0` |
| `TextDrawSetPreviewVehCol`                      | `PlayerTextDrawSetPreviewVehCol`                                      | `color1, color2`                                           |
| `TextDrawShowForPlayer(playerid, Text:text)`    | `PlayerTextDrawShow(playerid, PlayerText:text)`                       |                                                            |
| `TextDrawHideForPlayer(playerid, Text:text)`    | `PlayerTextDrawHide(playerid, PlayerText:text)`                       |                                                            |
| `TextDrawShowForAll(Text:text)`                 | None                                                                  |                                                            |
| `TextDrawHideForAll(Text:text)`                 | None                                                                  |                                                            |

Selection is per player and takes no handle: `SelectTextDraw(playerid, hovercolor)` and `CancelSelectTextDraw(playerid)`. The callbacks are `OnPlayerClickTextDraw(playerid, Text:clickedid)` and `OnPlayerClickPlayerTextDraw(playerid, PlayerText:playertextid)`.

Constants: `MAX_TEXT_DRAWS (2048)`, `MAX_PLAYER_TEXT_DRAWS (256)`, `INVALID_TEXT_DRAW (0xFFFF)`, `TEXT_DRAW_FONT_SPRITE_DRAW 4` and `TEXT_DRAW_FONT_MODEL_PREVIEW 5`. None is tagged, so scripts write `Text:INVALID_TEXT_DRAW` and `PlayerText:INVALID_TEXT_DRAW`. There are no names for fonts 0 to 3 and none for the alignments.

SA-MP 0.3.7 has no native that reads a property back and none that moves a TextDraw. The YSF plugin adds both; a script that calls `TextDrawGetAlignment` or `TextDrawSetPos` on SA-MP depends on it. open.mp later took the plugin's names. The copy of the YSF include read for this, from a repository last changed in 2014, differs in two places: it has no `TextDrawSetStringForPlayer`, and where open.mp has `...GetTextSize` it declares `...GetFontSize`, with the same parameters. That the two are the same getter is read from the declaration alone; the plugin's source was not.

### open.mp

From `omp_textdraw.inc` of the open.mp standard library. Every setter returns `bool:`. The names in the first two columns are the ones the library prefers; the last column gives the other spellings it still declares.

| Global                                                                    | Per-player                                                                                      | Parameters after the handle                                           | Other spellings                                                                                           |
| ------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- | --------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| `Text:TextDrawCreate(Float:x, Float:y, const format[], OPEN_MP_TAGS:...)` | `PlayerText:CreatePlayerTextDraw(playerid, Float:x, Float:y, const format[], OPEN_MP_TAGS:...)` | None: these return the handle                                         |                                                                                                           |
| `TextDrawDestroy`                                                         | `PlayerTextDrawDestroy`                                                                         | None                                                                  |                                                                                                           |
| `TextDrawLetterSize`                                                      | `PlayerTextDrawLetterSize`                                                                      | `Float:width, Float:height`                                           |                                                                                                           |
| `TextDrawTextSize`                                                        | `PlayerTextDrawTextSize`                                                                        | `Float:width, Float:height`                                           |                                                                                                           |
| `TextDrawAlignment`                                                       | `PlayerTextDrawAlignment`                                                                       | `TEXT_DRAW_ALIGN:alignment`                                           |                                                                                                           |
| `TextDrawColour`                                                          | `PlayerTextDrawColour`                                                                          | `textColour`                                                          | `...Color`, deprecated                                                                                    |
| `TextDrawUseBox`                                                          | `PlayerTextDrawUseBox`                                                                          | `bool:enableBox`                                                      |                                                                                                           |
| `TextDrawBoxColour`                                                       | `PlayerTextDrawBoxColour`                                                                       | `boxColour`                                                           | `...BoxColor`, deprecated                                                                                 |
| `TextDrawSetShadow`                                                       | `PlayerTextDrawSetShadow`                                                                       | `shadowSize`                                                          |                                                                                                           |
| `TextDrawSetOutline`                                                      | `PlayerTextDrawSetOutline`                                                                      | `outlineSize`                                                         |                                                                                                           |
| `TextDrawBackgroundColour`                                                | `PlayerTextDrawBackgroundColour`                                                                | `backgroundColour`                                                    | `...BackgroundColor`, deprecated                                                                          |
| `TextDrawFont`                                                            | `PlayerTextDrawFont`                                                                            | `TEXT_DRAW_FONT:font`                                                 |                                                                                                           |
| `TextDrawSetProportional`                                                 | `PlayerTextDrawSetProportional`                                                                 | `bool:proportional`                                                   |                                                                                                           |
| `TextDrawSetSelectable`                                                   | `PlayerTextDrawSetSelectable`                                                                   | `bool:selectable`                                                     |                                                                                                           |
| `TextDrawSetString`                                                       | `PlayerTextDrawSetString`                                                                       | `const format[], OPEN_MP_TAGS:...`                                    |                                                                                                           |
| `TextDrawSetPreviewModel`                                                 | `PlayerTextDrawSetPreviewModel`                                                                 | `model`                                                               |                                                                                                           |
| `TextDrawSetPreviewRot`                                                   | `PlayerTextDrawSetPreviewRot`                                                                   | `Float:rotationX, Float:rotationY, Float:rotationZ, Float:zoom = 1.0` |                                                                                                           |
| `TextDrawSetPreviewVehicleColours`                                        | `PlayerTextDrawSetPreviewVehicleColours`                                                        | `colour1, colour2`                                                    | `...SetPreviewVehCol`, the only one a 31-character compiler has; `...SetPreviewVehicleColors`, deprecated |
| `TextDrawShowForPlayer(playerid, Text:textid)`                            | `PlayerTextDrawShow(playerid, PlayerText:textid)`                                               |                                                                       |                                                                                                           |
| `TextDrawHideForPlayer(playerid, Text:textid)`                            | `PlayerTextDrawHide(playerid, PlayerText:textid)`                                               |                                                                       |                                                                                                           |
| `TextDrawShowForAll(Text:textid)`                                         | None                                                                                            |                                                                       |                                                                                                           |
| `TextDrawHideForAll(Text:textid)`                                         | None                                                                                            |                                                                       |                                                                                                           |

The parameter names are those of the global natives. Two per-player natives name theirs differently, which matters only to a call that passes arguments by name: `PlayerTextDrawUseBox` has `bool:boxEnabled`, and `PlayerTextDrawSetPreviewRot` has `Float:rotX, Float:rotY, Float:rotZ, Float:zoom = 1.0`.

The natives below exist only on open.mp.

| Global                                                                                | Per-player                                             | Parameters after the handle                                         | Returns            |
| ------------------------------------------------------------------------------------- | ------------------------------------------------------ | ------------------------------------------------------------------- | ------------------ |
| `TextDrawSetPos`                                                                      | `PlayerTextDrawSetPos`                                 | `Float:x, Float:y`                                                  | `bool:`            |
| `TextDrawSetStringForPlayer(Text:textid, playerid, const format[], OPEN_MP_TAGS:...)` | None                                                   |                                                                     | `bool:`            |
| `IsValidTextDraw(Text:textid)`                                                        | `IsValidPlayerTextDraw(playerid, PlayerText:textid)`   |                                                                     | `bool:`            |
| `IsTextDrawVisibleForPlayer(playerid, Text:textid)`                                   | `IsPlayerTextDrawVisible(playerid, PlayerText:textid)` |                                                                     | `bool:`            |
| `TextDrawGetString`                                                                   | `PlayerTextDrawGetString`                              | `string[], stringSize = sizeof (string)`                            | `bool:`            |
| `TextDrawGetPos`                                                                      | `PlayerTextDrawGetPos`                                 | `&Float:x, &Float:y`                                                | `bool:`            |
| `TextDrawGetLetterSize`                                                               | `PlayerTextDrawGetLetterSize`                          | `&Float:width, &Float:height`                                       | `bool:`            |
| `TextDrawGetTextSize`                                                                 | `PlayerTextDrawGetTextSize`                            | `&Float:width, &Float:height`                                       | `bool:`            |
| `TextDrawGetColour`                                                                   | `PlayerTextDrawGetColour`                              | None                                                                | The color          |
| `TextDrawGetBoxColour`                                                                | `PlayerTextDrawGetBoxColour`                           | None                                                                | The color          |
| `TextDrawGetBackgroundColour`                                                         | `PlayerTextDrawGetBackgroundColour`                    | None                                                                | The color          |
| `TextDrawGetShadow`                                                                   | `PlayerTextDrawGetShadow`                              | None                                                                | The size           |
| `TextDrawGetOutline`                                                                  | `PlayerTextDrawGetOutline`                             | None                                                                | The size           |
| `TextDrawGetFont`                                                                     | `PlayerTextDrawGetFont`                                | None                                                                | `TEXT_DRAW_FONT:`  |
| `TextDrawGetAlignment`                                                                | `PlayerTextDrawGetAlignment`                           | None                                                                | `TEXT_DRAW_ALIGN:` |
| `TextDrawIsBox`                                                                       | `PlayerTextDrawIsBox`                                  | None                                                                | `bool:`            |
| `TextDrawIsProportional`                                                              | `PlayerTextDrawIsProportional`                         | None                                                                | `bool:`            |
| `TextDrawIsSelectable`                                                                | `PlayerTextDrawIsSelectable`                           | None                                                                | `bool:`            |
| `TextDrawGetPreviewModel`                                                             | `PlayerTextDrawGetPreviewModel`                        | None                                                                | The model          |
| `TextDrawGetPreviewRot`                                                               | `PlayerTextDrawGetPreviewRot`                          | `&Float:rotationX, &Float:rotationY, &Float:rotationZ, &Float:zoom` | `bool:`            |
| `TextDrawGetPreviewVehicleColours`                                                    | `PlayerTextDrawGetPreviewVehicleColours`               | `&colour1, &colour2`                                                | `bool:`            |

Selection is `bool:SelectTextDraw(playerid, hoverColor)` and `bool:CancelSelectTextDraw(playerid)`. The callbacks are the same two as on SA-MP.

The getters have the same alternative spellings as the setters: `...GetColor`, `...GetBoxColor` and `...GetBackgroundColor` are deprecated, and `...GetPreviewVehCol` is the short name. One name is irregular: the short per-player getter is `PlayerTextDrawGetBackgroundCol`, because `PlayerTextDrawGetBackgroundColour` has 33 characters and the older compiler keeps 31.

Since which version: the documentation pages of all 57 names that SA-MP lacks carry the note "omp v1.1.0.2612", which is the first stable release. The changelog of the same site lists the new functions under the earlier beta v0.0.11.2331, the format arguments under RC1 and the deprecated spellings under RC2. The two do not contradict each other for a stable server: every stable open.mp release has all of them.

### Constants and enums on open.mp

| Value | Numbered name                  | Name from the game        | Name from open.mp                |
| ----- | ------------------------------ | ------------------------- | -------------------------------- |
| -1    | `UNKNOWN_TEXT_DRAW_FONT`       |                           |                                  |
| 0     | `TEXT_DRAW_FONT_0`             | `TEXT_DRAW_FONT_BANK`     | `TEXT_DRAW_FONT_BECKETT_REGULAR` |
| 1     | `TEXT_DRAW_FONT_1`             | `TEXT_DRAW_FONT_STANDARD` | `TEXT_DRAW_FONT_AHARONI_BOLD`    |
| 2     | `TEXT_DRAW_FONT_2`             | `TEXT_DRAW_FONT_SPACEAGE` | `TEXT_DRAW_FONT_BANK_GOTHIC`     |
| 3     | `TEXT_DRAW_FONT_3`             | `TEXT_DRAW_FONT_HEADING`  | `TEXT_DRAW_FONT_PRICEDOWN`       |
| 4     | `TEXT_DRAW_FONT_SPRITE_DRAW`   |                           | `TEXT_DRAW_FONT_SPRITE`          |
| 5     | `TEXT_DRAW_FONT_MODEL_PREVIEW` |                           | `TEXT_DRAW_FONT_PREVIEW`         |

`TEXT_DRAW_FONT_BANK` is 0 and `TEXT_DRAW_FONT_BANK_GOTHIC` is 2. An importer that matches on a prefix gets one of them wrong.

| Value | Name                                                 |
| ----- | ---------------------------------------------------- |
| -1    | `UNKNOWN_TEXT_DRAW_ALIGN`                            |
| 1     | `TEXT_DRAW_ALIGN_LEFT`                               |
| 2     | `TEXT_DRAW_ALIGN_CENTRE` or `TEXT_DRAW_ALIGN_CENTER` |
| 3     | `TEXT_DRAW_ALIGN_RIGHT`                              |

No name stands for alignment 0, the value a TextDraw has before `TextDrawAlignment` is called.

The limits and the invalid handles are tagged on open.mp: `MAX_TEXT_DRAWS` is `Text:2048`, `MAX_PLAYER_TEXT_DRAWS` is `PlayerText:256`, `INVALID_TEXT_DRAW` is `Text:0xFFFF` and `INVALID_PLAYER_TEXT_DRAW`, which SA-MP does not define, is `PlayerText:0xFFFF`.

### Format arguments

On open.mp the text parameter of `TextDrawCreate`, `CreatePlayerTextDraw`, `TextDrawSetString`, `PlayerTextDrawSetString` and `TextDrawSetStringForPlayer` is a format string followed by any number of arguments.

| Call                           | What the server does with the text                                                                                                                     |
| ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| No argument after the text     | Copies it as it is. A `%` is an ordinary character                                                                                                     |
| At least one argument after    | Formats it. `%%` gives `%`. The specifiers are `%d` `%i` `%u` `%f` `%s` `%c` `%x` `%h` `%H` `%b` `%o` `%q` `%a`, with width, `-`, `0` and `.precision` |
| Text of 8192 bytes or more     | The result is an empty string                                                                                                                          |
| More arguments than specifiers | Formats what it can and logs "Insufficient specifiers given"                                                                                           |

A width or a precision may also be `*`, which takes its number from the next argument. A `%` followed by a letter that is not in the list is dropped and the letter is kept, so `"50%~n~"` with an argument after it loses its percent sign.

So the same text needs `%` written once in a call without arguments and twice in a call with them. SA-MP 0.3.7 declares these natives with exactly one text parameter, and scripts build the text first with `format`. The compiler answers a call with more arguments with warning 202, that their number does not match the definition, and compiles it all the same, so the call gets as far as a server that has no use for them. What the closed server does with such a call was not seen. An exporter that is given such a text to write back for SA-MP has to say so.

### Tag and spelling modes of the open.mp standard library

A script chooses a mode by defining a symbol before `#include <open.mp>`.

| Symbol                 | Effect on the TextDraw natives                                                                                                                                                                                     |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| None                   | Weak tags: `TEXT_DRAW_FONT:` and `TEXT_DRAW_ALIGN:` become `t_TEXT_DRAW_FONT:` and `t_TEXT_DRAW_ALIGN:`. An untagged value passed to them draws a warning; a tagged result stored in an untagged variable does not |
| `STRONG_TAGS`          | The tags become `T_TEXT_DRAW_FONT:` and `T_TEXT_DRAW_ALIGN:`, which also warn when a result is stored in an untagged variable                                                                                      |
| `NO_TAGS`              | Both tags become `_:`, which is no tag. `bool:` is written in the declarations themselves and stays                                                                                                                |
| `MIXED_SPELLINGS`      | Removes the deprecation of the `Color` spellings                                                                                                                                                                   |
| `LEGACY_SCRIPTING_API` | Removes the deprecation of the short names `...PreviewVehCol` and `PlayerTextDrawGetBackgroundCol`                                                                                                                 |
| `SAMP_COMPAT`          | Defines `NO_TAGS`, `MIXED_SPELLINGS` and `LEGACY_SCRIPTING_API`                                                                                                                                                    |

The long names `...PreviewVehicleColours` are declared only when the compiler keeps more than 31 characters of a name, which the library tests itself (`__namemax`). The short names are deprecated only under the same condition, so on a 31-character compiler the short name is the clean one.

What each way of writing an argument does, by mode. "Clean" means no diagnostic; the numbers are the compiler's warning numbers (213 tag mismatch, 234 deprecated, 239 literal string passed to a parameter that is not `const`).

| Written in the call                             | SA-MP includes | open.mp, no symbol | `STRONG_TAGS` | `NO_TAGS` | `SAMP_COMPAT` |
| ----------------------------------------------- | -------------- | ------------------ | ------------- | --------- | ------------- |
| `TextDrawFont(td, 1)`                           | Clean          | 213                | 213           | Clean     | Clean         |
| `TextDrawFont(td, TEXT_DRAW_FONT_1)`            | Does not exist | Clean              | Clean         | Clean     | Clean         |
| `TextDrawAlignment(td, 2)`                      | Clean          | 213                | 213           | Clean     | Clean         |
| `TextDrawAlignment(td, TEXT_DRAW_ALIGN_CENTER)` | Does not exist | Clean              | Clean         | Clean     | Clean         |
| `TextDrawUseBox(td, 1)`                         | Clean          | 213                | 213           | 213       | 213           |
| `TextDrawUseBox(td, true)`                      | Clean          | Clean              | Clean         | Clean     | Clean         |
| `TextDrawColor(td, 0xFF0000FF)`                 | Clean          | 234                | 234           | 234       | Clean         |
| `TextDrawColour(td, 0xFF0000FF)`                | Does not exist | Clean              | Clean         | Clean     | Clean         |
| `TextDrawLetterSize(td, 1, 2)`                  | Clean          | Clean              | Clean         | Clean     | Clean         |
| `TextDrawCreate(320.0, 240.0, "text")`          | Clean, or 239  | Clean              | Clean         | Clean     | Clean         |

Three consequences for an exporter:

- One way of writing compiles cleanly in every open.mp mode: `Colour` spellings, the named font and alignment constants, and `true` and `false`.
- One way of writing compiles cleanly with the SA-MP includes: `Color` spellings, plain numbers for font and alignment, `1` and `0` or `true` and `false` for the switches. With the compiler that ships with SA-MP nothing else is reported. With the newer community compiler and the original includes, every quoted text draws warning 239, because the original `text[]` parameters are not `const`; includes that add `const` do not have it.
- A whole number in a `Float:` parameter is no mistake. `float.inc`, which both servers' includes bring in, declares `native Float:operator=(oper) = float;`, and the compiler applies it to each argument it passes: `TextDrawCreate(320, 240, ...)` calls `float` on both numbers, and the server receives 320.0 and 240.0. The operator is for numbers without a tag. One with a tag of its own, such as `bool:1` or `true`, is passed as its bits with warning 213, and `Float:320` is those bits called a float with no warning at all: not 320.0 but a number next to zero.

Every row was compiled in every column, with version 3.10.11 of the community compiler. The rows with `bool:` come out alike in the last four columns because the declarations keep `bool:` in every mode.

## What a call does

### Setters only store

On both servers a setter writes a field of the server's copy of the TextDraw and sends nothing. The client learns the value of every property in one message, when the TextDraw is shown. That is why a change made after showing is invisible until the script shows the TextDraw again, as the documentation of the setters warns.

Showing a TextDraw that is already shown sends the whole message again. There is no lighter way to change a color, a size, a font or, on open.mp, a position.

The text is the one exception.

### The messages

The server and the client talk about TextDraws through four message numbers (RPC, the protocol's remote procedure call).

| RPC | Direction        | Sent by                                     | Carries                                        |
| --- | ---------------- | ------------------------------------------- | ---------------------------------------------- |
| 134 | Server to client | A show call                                 | Every property and the text, as laid out below |
| 135 | Server to client | A hide call, or destroying a shown TextDraw | The id                                         |
| 105 | Server to client | `TextDrawSetString` and its variants        | The id and the new text                        |
| 83  | Server to client | `SelectTextDraw` and `CancelSelectTextDraw` | On or off, and the hover color                 |
| 83  | Client to server | A click, or leaving selection               | The clicked id, or `0xFFFF`                    |

RPC 134 is the complete description of a TextDraw as the game sees it: 67 bytes and the text.

| Offset | Size | Type    | Field                                                                       |
| ------ | ---- | ------- | --------------------------------------------------------------------------- |
| 0      | 2    | uint16  | Id. A player TextDraw is sent as 2048 plus its id                           |
| 2      | 1    | uint8   | Flags: bit 0 box, bit 1 left, bit 2 right, bit 3 center, bit 4 proportional |
| 3      | 8    | float32 | Letter size, width then height                                              |
| 11     | 4    | bytes   | Letter color, as red, green, blue, alpha                                    |
| 15     | 8    | float32 | Text size, width then height                                                |
| 23     | 4    | bytes   | Box color                                                                   |
| 27     | 1    | uint8   | Shadow                                                                      |
| 28     | 1    | uint8   | Outline                                                                     |
| 29     | 4    | bytes   | Background color                                                            |
| 33     | 1    | uint8   | Font                                                                        |
| 34     | 1    | uint8   | Selectable                                                                  |
| 35     | 8    | float32 | Position, x then y                                                          |
| 43     | 2    | uint16  | Preview model                                                               |
| 45     | 12   | float32 | Preview rotation, x, y, z                                                   |
| 57     | 4    | float32 | Preview zoom                                                                |
| 61     | 4    | int16   | Preview vehicle colors, first then second                                   |
| 65     | 2    | uint16  | Length of the text in bytes                                                 |
| 67     |      | bytes   | The text                                                                    |

Numbers are little-endian. Alignment travels as the three flag bits, not as the number the script passed: 1 sets bit 1, 2 sets bit 3, 3 sets bit 2, and 0 sets none.

These are the 20 fields this document speaks of: the flags byte holds three of them (box, alignment, proportional), the two vehicle colors count as two, and the length is not one. They are all there is. An editor property that is not one of them, or a combination of them, cannot reach the game.

### Setters the game does not read

The font decides whether a TextDraw is a text, a sprite or a model preview, and each of them reads a part of the fields: [One primitive, many looks](rendering/properties.md#what-each-kind-reads) says which. A setter of another field stores its value all the same, the show message carries it, and nothing on the screen comes of it.

| Kind          | Font   | Setters the game does not read                                                                                                                                               |
| ------------- | ------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Text          | 0 to 3 | `...SetPreviewModel`, `...SetPreviewRot`, `...SetPreviewVehCol`                                                                                                              |
| Sprite        | 4      | `...LetterSize`, `...Alignment`, `...UseBox`, `...BoxColor`, `...SetShadow`, `...SetOutline`, `...BackgroundColor`, `...SetProportional`, and the three a text does not read |
| Model preview | 5      | `...LetterSize`, `...Alignment`, `...UseBox`, `...BoxColor`, `...SetShadow`, `...SetOutline`, `...SetProportional`                                                           |

Writing one of them is never wrong. A setter stores what it is given whatever the font is, the compiler has nothing to say of it, and it changes nothing of how the other fields are read. There is one case in which they show: a sprite or a preview that has no [texture slot](rendering/properties.md#which-kind-it-is) is drawn as a text is, with its box, and then these are the values it is drawn by.

Leaving one out loses its value, though. Code that is read again gives a TextDraw the engine's default for a setter that is not there, so a sprite whose shadow was set to 0 comes back with a shadow of 2. Nobody sees that until its font is changed to one that draws text.

So the exporter has two ways, and must do what each says:

- **Needed**: the setters of what the game reads of the kind, and of those only the ones whose value is not the default. It is the shortest code that draws the same, and the one scripters expect.
- **All**: all 15 setters for every TextDraw, whatever its kind and its values. It draws the same too, and it is the code to keep when a design is to be read from it again: every field comes back as it was, given a float style that holds the floats.

### What SetString does

`TextDrawSetString` and `PlayerTextDrawSetString` store the new text and send RPC 105 at once to every player the TextDraw is shown to. No show call is needed afterwards. Players it is not shown to receive the new text with the next show.

On open.mp the stored copy is cut to 799 bytes and loses its trailing spaces, as at creation. The text in RPC 105 is the text as given, before that trimming. So a text of 800 bytes or more never arrives as written: players who have the TextDraw on screen keep the old text, or an empty one at exactly 800 bytes, and players shown it later get the first 799 bytes.

### Per-player text on a global TextDraw

`TextDrawSetStringForPlayer`, on open.mp only, sends RPC 105 to one player and stores nothing. It does not check that the TextDraw is shown to that player. The next show, to that player or to all, sends the stored text again and replaces what the player saw.

### Selection

`SelectTextDraw` takes one color for the whole selection session; there is no hover color per TextDraw. The server reports a click only for a TextDraw that is selectable and shown to the clicking player. Leaving selection calls `OnPlayerClickTextDraw` with `INVALID_TEXT_DRAW`, whether the player pressed Escape or the script called `CancelSelectTextDraw`: the client answers the cancel message with that click. A click handler that calls `CancelSelectTextDraw` without first testing for `INVALID_TEXT_DRAW` therefore calls itself through the client without end, which the documentation warns about. Generated handlers must start with that test. A script that hides one screen and shows another in the same step is told of the cancel once the second one shows already, so a handler that takes every such click for the Escape key closes that one. The generated functions note when a script cancelled, for as long as the answer can take, and have the pointer back in place of closing. The area that reacts to the cursor comes from the text size, which is a matter for the renderer; for the exporter it means `TextDrawTextSize` must be written for a selectable TextDraw even when it has no box.

### Ids and order

The server gives a new TextDraw the lowest free id of its pool, and an id freed by a destroy is used again by the next create. Code that creates TextDraws in a fixed order gets ids in that order only while nothing was destroyed in between. The order in which the client draws is the renderer's subject; what matters here is that the script controls it only through the order of its create calls.

A player's TextDraws are destroyed with the player on disconnect, so per-player code belongs in `OnPlayerConnect` or in a function called from it.

## Defaults

What a TextDraw has after the create call and before any setter. An importer gives an absent setter this value. An exporter may leave a setter out only when the value equals this one.

| Property               | Setter                | Engine default                      |
| ---------------------- | --------------------- | ----------------------------------- |
| Letter size            | `...LetterSize`       | `0.48, 1.12`                        |
| Text size              | `...TextSize`         | `1280.0, 1280.0`                    |
| Alignment              | `...Alignment`        | 0: none set, which is drawn as left |
| Letter color           | `...Colour`           | `0xE1E1E1FF`                        |
| Box                    | `...UseBox`           | Off                                 |
| Box color              | `...BoxColour`        | `0x80808080`                        |
| Shadow                 | `...SetShadow`        | 2                                   |
| Outline                | `...SetOutline`       | 0                                   |
| Background color       | `...BackgroundColour` | `0x000000FF`                        |
| Font                   | `...Font`             | 1                                   |
| Proportional           | `...SetProportional`  | On                                  |
| Selectable             | `...SetSelectable`    | Off                                 |
| Preview model          | `...SetPreviewModel`  | 0                                   |
| Preview rotation       | `...SetPreviewRot`    | `0.0, 0.0, 0.0`                     |
| Preview zoom           | `...SetPreviewRot`    | `1.0`                               |
| Preview vehicle colors | `...SetPreviewVehCol` | `-1, -1`                            |

The values are open.mp's, read from the server. The SA-MP 0.3.7 server is not public. An older SA-MP server whose source is public sets the same letter size, text size, colors, shadow, outline, font, box and proportional values, and the same absence of alignment; that version predates selection and previews, so the last five rows are known for open.mp only.

Three of these defaults are easy to get wrong, and other tools do:

- The shadow is 2, not 0. A design with no shadow needs `TextDrawSetShadow(td, 0)` written out.
- Proportional is on. A design with fixed-width text needs `TextDrawSetProportional(td, false)` written out.
- The text size is 1280 by 1280, not 0 by 0. A left-aligned text with no `TextDrawTextSize` call never wraps.

What other tools assume when a setter is missing, or leave out when they export:

| Tool                      | Where it differs from the engine                                                                                                                                                                                                                                                                             |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| iPLEOMAX's editor, export | Leaves out `SetProportional` when off and `BackgroundColor` when 0, although its own preview sets both. The exported code then draws proportional text with an opaque black shadow or outline. Also leaves out `TextSize` when its two values add up to zero, which its preview passes on when the box is on |
| The web designer, export  | Leaves out `SetProportional` when off. For player TextDraws also leaves out `SetShadow` and `SetOutline` when 0, so a shadow of 0 becomes 2. For a sprite writes only the font, the text size and the letter color                                                                                           |
| The web designer, import  | Starts from font 0, letter size 0.2 by 0.9, shadow 0, proportional off, letter color `0xFFFFFFFF`, background `0x00000080`                                                                                                                                                                                   |
| SA-Map-Studio, import     | Starts from shadow 1, box color `0x00000080` and alignment 1                                                                                                                                                                                                                                                 |
| YSI `TD_Create`           | Same numbers as the engine except proportional, which it takes as off                                                                                                                                                                                                                                        |

The rule that avoids all of these: decide what to write by comparing with the engine default, never with zero and never with the editor's own starting values.

## Limits and validation

What a design must respect, and who enforces it. "Server" is open.mp unless a row says otherwise; the SA-MP server is not public. "Client" is the SA-MP 0.3.7 client, which both servers serve.

| What                                  | Limit                                                     | What happens beyond it                                                                                                                                                                                                                    |
| ------------------------------------- | --------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Global TextDraws                      | 2048, ids 0 to 2047                                       | Server: create returns `INVALID_TEXT_DRAW`                                                                                                                                                                                                |
| Player TextDraws                      | 256 per player, ids 0 to 255                              | Server: create returns `INVALID_TEXT_DRAW`                                                                                                                                                                                                |
| Text length                           | 799 bytes                                                 | Server: cuts the text it stores to 799 bytes. Client: ignores a show message whose text has 800 bytes or more, so the TextDraw does not appear. It empties the text on a set-string message of exactly 800 bytes and ignores a longer one |
| Trailing spaces                       | None are kept                                             | Server: removes them. A text of spaces only becomes empty                                                                                                                                                                                 |
| Empty text, or text starting with `*` | Draws nothing, box included                               | Client: the game's own rule. Use `_` for a TextDraw that is only a box                                                                                                                                                                    |
| Tildes                                | They must pair up                                         | Client: replaces the text with "Error: unmatched tilde"                                                                                                                                                                                   |
| Characters between two tildes         | 23                                                        | Client: the same error                                                                                                                                                                                                                    |
| Key codes (`~k~`)                     | Only in texts of 255 bytes or fewer                       | Client: replaces the text with "Error: can't use k-codes in long string"                                                                                                                                                                  |
| Sprite text (font 4)                  | `library:texture`, fewer than 64 bytes, no `/` and no `\` | Client: no texture is loaded                                                                                                                                                                                                              |
| Sprite library name                   | The first 10 characters are what the client looks up      | Client: a longer name can miss a dictionary that is loaded                                                                                                                                                                                |
| Sprites and previews shown at once    | 200 texture slots on the client                           | Client: a TextDraw with no slot has no texture. The documentation says 100                                                                                                                                                                |
| Font                                  | 0 to 5 are meaningful                                     | Server: a value below 0 or from 16 up becomes 0. Values 6 to 15 are sent as they are; the documentation says they do not display                                                                                                          |
| Alignment                             | 0 to 3                                                    | Server: any other value puts a number that was never set into the flags byte. The three alignment bits are then undefined, and the proportional bit can come out set                                                                      |
| Shadow, outline                       | One byte each on the wire                                 | Server: only the low 8 bits are sent                                                                                                                                                                                                      |
| Preview model                         | 16 bits on the wire                                       | Server: only the low 16 bits are sent                                                                                                                                                                                                     |
| Preview vehicle colors                | 16 bits each, signed                                      | Server: only the low 16 bits are sent. -1 on either leaves the vehicle's own colors                                                                                                                                                       |
| Format string                         | Fewer than 8192 bytes                                     | Server: the text becomes empty                                                                                                                                                                                                            |

The documentation's 1024-character limit for the text and its warning about color codes past the 255th character are older statements. The enforced limit is 799 on both sides. The warning has a cause in the game, which belongs to the renderer's reference; a linter should still flag color codes in long texts that wrap.

Each row is something an exporter must refuse to write or a linter must report. None of them is reported by the Pawn compiler.

## The code scripters expect

Taken from the exporters of the existing editors and from four public gamemodes. The gamemode figures are measured; their limits are stated under [What real code looks like](#what-real-code-looks-like).

### Variables

| Shape               | Declaration                            | Used by                                                                                                               | Share of 655 creates |
| ------------------- | -------------------------------------- | --------------------------------------------------------------------------------------------------------------------- | -------------------- |
| `name[playerid][N]` | `new PlayerText:name[MAX_PLAYERS][N];` | adri1 (`TDEditor_PTD`), Nickk (`PlayerTD`), Nexor (`Text_Player`), the web designer (`prefix_player`)                 | 49.0%                |
| `name[N]`           | `new Text:name[N];`                    | adri1 (`TDEditor_TD`), Nickk (`PublicTD`), Nexor (`Text_Global`), the web designer (`prefix_global`)                  | 17.3%                |
| `name`              | `new Text:name;`                       | Zamaroht and iPLEOMAX (`Textdraw0`, `Textdraw1`, ...), Leonardo541 (names the user gives), Nickk with named TextDraws | 16.8%                |
| `name[playerid]`    | `new PlayerText:name[MAX_PLAYERS];`    | iPLEOMAX (`Textdraw0[MAX_PLAYERS]`), Nickk with named TextDraws                                                       | 13.9%                |
| Anything else       |                                        | Indexes that are variables, enum members or expressions                                                               | 3.1%                 |

adri1's export declares its per-player array with the tag of a global TextDraw: `new Text:TDEditor_PTD[MAX_PLAYERS][N];`. Every per-player native the array is then passed to takes a `PlayerText:`, which the compiler answers with a tag mismatch warning on each line. So the kind of a TextDraw is read from its create call, never from the tag of its declaration.

iPLEOMAX's export numbers its global TextDraws and its player TextDraws apart, each from 0. A project that has both kinds comes out with `new Text:Textdraw0;` and `new PlayerText:Textdraw0[MAX_PLAYERS];`, one name for two variables, which do not compile side by side until one of them is renamed.

An exporter should offer all four shapes, with the names under the user's control. An array index is a plain number in almost all real code; enum members as indexes are rare enough to be an option, not the default.

### What is ready-made

A bar and a ring that come ready-made with the editor are what a script goes on with once it has them, as health or fuel does. So the exporter keeps them for that, and says over them, in comments, what the script has to know. The colors are said by their names where [they have some](#colors-by-their-names).

```pawn
// Health, 60% full. bar_fill is 118.667 wide when it is full
bar_back = TextDrawCreate(200.0, 140.0, "LD_SPAC:white");

// Fuel, 60% full: 14 of its 24 steps are lit
// radial_step[i] is TD_COLOR_GOLD while i is below 14, and TD_COLOR_INK from there on
radial_step[23] = TextDrawCreate(217.085, 141.9072, "LD_BEAT:chit");
```

- A bar that goes up has a fill that is `high when it is full, and grows from the bottom`. Of a fill that was given a place or a size by hand nothing is said.
- The steps of a ring are in an array of their own, `new Text:radial_step[24];`, or `new PlayerText:radial_step[MAX_PLAYERS][24];` for each player, whatever the others are kept in. The first is at the top, and they go on clockwise. Where they are not all made for the same players they are variables like any others.
- Beside the variables of a script they are added as [any TextDraw is](#the-variables-a-script-has-already).

### The variables a script has already

Code that goes back into the script it was read from has to name the TextDraws as that script does, since everything else in the script goes by those names: what shows and hides them, what changes their text, and the loops over an array. So the exporter writes a TextDraw that was read under its own handle again, whatever the handle looks like, and declares the variable as the script does.

| Case                                                        | What is written                                                                                                                                                                      |
| ----------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `cardTD[playerid][0]`, `g_Shop[i]`, `Info[playerid][pCash]` | The same handle, with its spaces, for the player the script creates it for, also where the script goes by `id` or `0`                                                                |
| `JB::Logo`, for `JB_Logo` by `#define JB:: JB_`             | The same, and the `JB::` is among what the code takes from its script                                                                                                                |
| A variable declared beside others                           | A statement of its own: `new Text:a, Text:b;` gives `new Text:a;` and `new Text:b;`                                                                                                  |
| A variable that starts with a value                         | The value with it: `new Text:gLogo = Text:INVALID_TEXT_DRAW;`. The script goes by it until the TextDraw is made. A variable of a function that is given its TextDraw has none        |
| Two variables of one name, each of a function of its own    | One of them. A TextDraw whose handle does not name a place of that one gets a variable of its own                                                                                    |
| A variable the code that was read does not declare          | The usual declaration, `new Text:name[8];` where the handles go up to 7. Where an index is a name, nothing tells how many places there are, and the declaration is left to the script |
| A variable called as a function of the exporter             | The variable as it is, and the function with a number: `CreateGlobalTextDraws_2`. The exporter says so                                                                               |
| A TextDraw that was added                                   | The place after the last one the script names in the array the TextDraw before it is in, or a gap where there is none after it. Every place the script names counts as taken         |
| One more than the array has places for                      | A variable of its own. The declaration stays as it is, because loops and other arrays of the script may count on its size                                                            |
| A TextDraw whose scope was changed                          | As one that was added: a handle of a per-player TextDraw cannot hold a global one                                                                                                    |
| Two TextDraws created in one variable                       | Both, one after the other. In the script each is usually in a function of its own                                                                                                    |

Which places are free is known only for an array that has a TextDraw in each, `new Text:name[N];`, whose size the code tells. It is not known where the script fills the array in a loop.

Such code compiles where the names it takes from the script are declared: the `i` of an index, a constant an array is sized by, the fields of an enum. The exporter lists them.

### Names a variable cannot have

A variable cannot be called what the compiler or an include of the script calls something else. The compiler's own names are the words of the language and the constants it declares, such as `new` and `cellmax`. The includes add many more: `#include <open.mp>` and `#include <a_samp>` each bring in the core library and the natives of the server, and both of them have `main`, `printf`, `min`, `max`, `random` and `format`.

Every identifier in the two sets of includes was tried as the name of a TextDraw: declared, created and shown, after either include. The compiler refused 1,652 names, beside its own and the ones that start with an underscore.

| Name                                   | What the compiler says                                                               |
| -------------------------------------- | ------------------------------------------------------------------------------------ |
| A native or a function, such as `Kick` | Error 021, the symbol is already defined                                             |
| A constant, such as `MAX_PLAYERS`      | Error 020, an invalid symbol name: its value is put in place of the name first       |
| A callback, such as `OnPlayerConnect`  | Nothing where the variable is declared, and error 076 at the first line that uses it |

A name that only looks like a function's is free: `time`, `timer`, `text` and `error` compile, and so does `Main`, since the compiler tells names apart by their case. The usual way out of a taken name is an underscore behind it, `main_`.

### Global or per-player

In the same sample 75.6% of the creates are per-player (495 of 655). Per-player is the common case, not the special one, and the exporter must be able to write the whole design as either.

The two kinds differ in every call: the function names, the extra `playerid` argument, the tag of the handle, and where the code runs. A global TextDraw is created once, usually in `OnGameModeInit` or `OnFilterScriptInit`. A player TextDraw is created for each player, usually in `OnPlayerConnect`.

### Lines, functions and whole files

The existing tools write one or more of these layouts:

| Layout       | What is written                                                                                                              | Written by                                       |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------ |
| Lines only   | The declarations, then for each TextDraw its create call and setters, separated by a blank line                              | The five in-game editors, SA-Map-Studio          |
| Functions    | The same lines inside functions the script calls: one that creates, usually one that shows and one that hides or destroys    | The web designer, SA-Map-Studio, pawn-playground |
| Filterscript | A complete script, or its callbacks: `OnFilterScriptInit`, `OnFilterScriptExit` and, for player TextDraws, `OnPlayerConnect` | Zamaroht, Nickk, Leonardo541, SA-Map-Studio      |
| Include      | A file the gamemode includes, which hooks the callbacks itself                                                               | SA-Map-Studio                                    |

One mistake to avoid is in the web designer's function layout: its single create function takes `playerid` and also creates the global TextDraws, so they are created again for every player.

A create call is followed directly by its setters, one call per line. Four of the editors (iPLEOMAX, adri1, Nexor and Leonardo541) and the example in open.mp's documentation write them in the same order:

```text
LetterSize, TextSize, Alignment, Color, UseBox, BoxColor, SetShadow, SetOutline,
BackgroundColor, Font, SetProportional, SetSelectable, then the preview calls
```

Two of the four depart from it in one place each. Nexor's writes `SetSelectable` after the preview calls, not before. adri1's writes `SetShadow` a second time after `SetProportional`, with the same value, so its files hold that setter twice for every TextDraw. iPLEOMAX's and Leonardo541's have no preview calls, and Leonardo541's stops at `SetProportional`.

Zamaroht, Nickk and the web tools each have an order of their own. New code should use the common one. An edited file keeps the order it has.

### Numbers

Every coordinate and size is a float32 from the script to the screen: a Pawn `Float:` cell is a float32, the server stores one, the message carries one. The editor's model holds float32 values too, not doubles, so that what it shows is what the code will produce. A TextDraw that is created, read from a saved document or read from code has each of these numbers as the float32 nearest to what was given, which `toFloat32` of `@satd/model` makes of it. `formatFloat32` writes one as the shortest decimal that reads back as it, so that a letter size of `0.48`, which the model holds as 0.47999998927, still shows and saves as `0.48`.

The in-game editors write floats with the server's `%f`, which gives six decimals. On open.mp that formatter does not round: it writes the digits of the value one after another and stops. So `0.48`, which as a float32 is 0.47999998927, is written `0.479999`, and `317.8` is written `317.799987`. The SA-MP server's formatter is not public, but code exported on it carries the same cut numbers.

How to reproduce it exactly: take the float32, write out its exact decimal expansion, and cut it after the sixth decimal. The cut is toward zero for both signs. In JavaScript the exact expansion of a float32 held in a number is `value.toFixed(60)`, so the classic text is that string up to and including six digits after the point. This recipe and a line-for-line port of the server's formatter both matched exact truncation on all 200,000 float32 values they were tried on.

The recipe has two limits, both far above any size a TextDraw uses. From 1e16 up the server's own text is no longer the exact value: its formatter writes 16 digits and fills the rest with zeros, so the float32 nearest to 1e16, which is 10000000272564224, is written `10000000272564220.000000`. And from 1e21 up `toFixed` writes an exponent, so the digits have to come from elsewhere, such as `BigInt(value)`. The exporter writes the exact value at every size. That is not the server's text from 1e16 up, and it is a number the compiler reads back as the same float32.

The classic form has a cost that the model must know about. Its six decimals are fewer than a float32 below 32 can need, so the written number does not always read back as the same float32:

| Size of the value | Any float32 of that size | A decimal with up to three places |
| ----------------- | ------------------------ | --------------------------------- |
| 32 and above      | Always                   | Always                            |
| 16 to 32          | 95.4%                    | 97.6%                             |
| 8 to 16           | 47.9%                    | 50.4%                             |
| 4 to 8            | 23.9%                    | 50.4%                             |
| 2 to 4            | 11.9%                    | 50.4%                             |
| 1 to 2            | 6.0%                     | 50.4%                             |
| Below 1           | 2.0%                     | 51.1%                             |

The middle column is 100,000 values drawn evenly from each range; it is what a position or a size computed by a tool looks like. The cut removes up to a millionth, and the text reads back as the same float32 only when it removed less than half the distance to the next float32. From 32 up that distance is at least 0.0000038, so it always does. Each halving of the size halves the distance and with it the chance.

The last column is every multiple of 0.001 in each range; it is what a person types. The float32 nearest to such a number is the number itself, or just above it, or just below it. At it or just above, the cut takes away only the excess and nothing is lost: 0.3 and 1.12 are of that kind. Just below, the cut lands a millionth lower, and below 16 that is a different float32: `0.48` is written `0.479999`, and `0.29` is written `0.289999`. It is one typed number in two.

A value saved and loaded several times through `%f` can lose one unit of the sixth decimal each time. `1.8` becomes `1.799999`, then `1.799998`, and stays there; in a sample of 200,000 values the loss stopped after at most 17 rounds.

Real code holds both forms. In the four gamemodes scanned for this document, 1.799999 appears 11 times and 1.800000 never, which is truncation. But 0.290000 and 0.480000 appear too, once each, where truncation would have written 0.289999 and 0.479999. Nothing can be assumed about a number from its look.

The exporter therefore needs three ways of writing a float, and must say which one is in use:

| Style    | Text for float32 0.48 | Text for float32 317.8 | Reads back as the same float32            |
| -------- | --------------------- | ---------------------- | ----------------------------------------- |
| Shortest | `0.48`                | `317.8`                | Always                                    |
| Classic  | `0.479999`            | `317.799987`           | From 32 up, and less and less often below |
| Fixed    | `0.480`               | `317.800`              | Only when the decimals suffice            |

"Shortest" is the shortest decimal that reads back as the same float32, with at least one digit after the point; nine significant digits are always enough. It is the only style that is both exact and readable, and should be the default for new code.

Whatever the style, the text must be a number the compiler accepts as a float: digits, a point, at least one digit after it, optionally `e` and an exponent. `6.` and `.5` are not valid, and `6` is an integer. The exponent is a lowercase `e`, an optional minus sign and digits. `1.0e-7` has that form. `1e-7` has no point and is no number at all, `1.0e+7` is refused for its plus sign, and `1.0E-7` is read as `1.0` followed by a name, `E`. That rules out what JavaScript prints for very small and very large numbers. A plus sign in front of a number is not valid either, and a minus sign is an operator applied to the number, not part of it.

An exponent the compiler accepts is still not safe to write, because not every build of the compiler raises ten to it alike. Built with Visual Studio, as its Windows packages are, the compiler calls the C library and gets the right power. Built with GCC or Clang, as its Linux and macOS packages are, it uses a routine of its own, which is right for the exponents 0 to 4 and for no other. It takes a negative exponent for 0, so that `1.0e-7` is read as 1.0. From 5 up it falls a power of ten short, and from 10 up two or more, so that `1.0e5` is read as 10000.0. The exporter never writes an exponent. The importer reads one as the number it stands for, and reports it unless it is from 0 to 4.

The compiler's own conversion of a literal with no exponent was emulated for 400,000 values in both the shortest and the classic style and gave the intended float32 every time.

### Colors

A color argument is one cell: `0xRRGGBBAA`. A cell is signed, so the same color has a decimal form that is negative from `0x80000000` up:

```text
decimal = hex < 0x80000000 ? hex : hex - 0x100000000
```

`0xFFFFFFFF` is `-1`, `0x000000FF` is `255`, `0xFF0000FF` is `-16776961`.

Zamaroht's, iPLEOMAX's, adri1's, Nickk's and Nexor's editors write the decimal form. The web tools write eight hex digits. Hex shows the four channels, so it is the default; decimal is an option for code that must look like an older tool's. In hex the compiler requires a lowercase `0x`; the digits may be either case.

### Colors by their names

A script that uses a color more than once gives it a name, with a `#define` line or a `const`. The exporter can write a color that has a name in the design the same way, so that a change of one line in the script changes all of them:

```pawn
// Los Santos
#define TD_COLOR_GOLD 0xF2C14EFF
#define TD_COLOR_INK 0x10141FFF

new Text:shop_back;
new Text:shop_title;

shop_back = TextDrawCreate(210.0, 130.0, "_");
TextDrawUseBox(shop_back, true);
TextDrawBoxColour(shop_back, (TD_COLOR_INK & 0xFFFFFF00) | 0xE0);

shop_title = TextDrawCreate(320.0, 136.0, "Weapon shop");
TextDrawColour(shop_title, TD_COLOR_GOLD);
```

A `#define` is no variable. The compiler puts the value in the place of the name wherever the name stands below that line, before it reads the code. What that means was tried with version 3.10.11 of the community compiler, after `a_samp` and after `open.mp`:

| Case                                                           | What the compiler says                                                       |
| -------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| The same line twice, with the same value, however it is spaced | Nothing. Code that goes back into its script repeats its lines without harm  |
| The same value written otherwise, as `255` for `0x000000FF`    | Warning 201, a redefinition. It is the same color all the same               |
| The same name with another value                               | Warning 201, a redefinition. The later value counts from there on            |
| A variable or a `const` of the name below the line             | Error 020, an invalid symbol name                                            |
| A `const` of the name above the line                           | Nothing                                                                      |
| `#define gold`, and a variable `gold` anywhere below           | Error 001 at the variable                                                    |
| Two names whose first 31 characters are the same               | Nothing. They are two names: the limit of a variable does not go for a macro |

So the exporter writes these names:

- `TD_COLOR_` and the name in capitals, `TD_COLOR_GOLD` for gold. Nearly every script defines a `COLOR_RED` and a `COLOR_WHITE` with values of its own, and the same names here would change the colors of its chat messages. A name in small letters would break every script that has a variable called so.
- A name that is in capitals already is one a script made, and is written as it is: `C_GOLD`. One that starts with `color_` gets no second one: `TD_COLOR_1` for `color_1`.
- Two colors of one name, from two palettes, both have the name of theirs in it: `TD_COLOR_SHOP_GOLD` and `TD_COLOR_BANK_GOLD`. No such name is cut.
- A name that anything else in the code has gets a number, `TD_COLOR_GOLD_2`, and the exporter says so. Anything else is a TextDraw of the design, whether it is written or not, an array, a function, what the script the design was read from calls its own, what the includes have and what the language has. A color that was read from that script under the very name is no such thing: beside `Fade(COLOR_GOLD, random(3))`, which is written back as it was, its gold is `COLOR_GOLD` again.

Only the colors the code uses have a line, and the two that are [said over a ring](#what-is-ready-made). An alpha of its own is put in where the color is passed, so that the script can still change the color in one place. The setter of such a color is written also where the color is the default of the engine, since it would not follow the line otherwise.

Read back, a color that is given by a name is told with that name, and so is one that is given with an alpha put into it, `(TD_COLOR_INK & 0xFFFFFF00) | 0xE0`, in whichever order and with whatever spaces. The name is a `#define`, a `const` or a member of an enum of the code that is read. One the code does not define is computed, as any other is, and so is one it gives two meanings. `TD_COLOR_GOLD` becomes gold, since that goes out as `TD_COLOR_GOLD` again, and every other name stays as it is, `COLOR_GOLD` too. One in capitals of more than 31 characters is cut in the palette, and goes out whole.

### Switches, fonts and alignments

`UseBox`, `SetProportional` and `SetSelectable` take `1` and `0` in the SA-MP style and `true` and `false` in the open.mp style. Fonts and alignments are plain numbers in the SA-MP style and named constants in the open.mp style. For the names, the numbered font names (`TEXT_DRAW_FONT_0`) are the ones other tools and the documentation use most.

### The two styles side by side

The same player TextDraw, every setter written out, first for the SA-MP includes:

```pawn
new PlayerText:hud[MAX_PLAYERS][2];

hud[playerid][0] = CreatePlayerTextDraw(playerid, 320.0, 400.0, "Score");
PlayerTextDrawLetterSize(playerid, hud[playerid][0], 0.3, 1.2);
PlayerTextDrawTextSize(playerid, hud[playerid][0], 20.0, 200.0);
PlayerTextDrawAlignment(playerid, hud[playerid][0], 2);
PlayerTextDrawColor(playerid, hud[playerid][0], 0xFFFFFFFF);
PlayerTextDrawUseBox(playerid, hud[playerid][0], 1);
PlayerTextDrawBoxColor(playerid, hud[playerid][0], 0x00000080);
PlayerTextDrawSetShadow(playerid, hud[playerid][0], 0);
PlayerTextDrawSetOutline(playerid, hud[playerid][0], 1);
PlayerTextDrawBackgroundColor(playerid, hud[playerid][0], 0x000000FF);
PlayerTextDrawFont(playerid, hud[playerid][0], 1);
PlayerTextDrawSetProportional(playerid, hud[playerid][0], 1);
```

and then for open.mp, where seven of the twelve calls differ:

```pawn
new PlayerText:hud[MAX_PLAYERS][2];

hud[playerid][0] = CreatePlayerTextDraw(playerid, 320.0, 400.0, "Score");
PlayerTextDrawLetterSize(playerid, hud[playerid][0], 0.3, 1.2);
PlayerTextDrawTextSize(playerid, hud[playerid][0], 20.0, 200.0);
PlayerTextDrawAlignment(playerid, hud[playerid][0], TEXT_DRAW_ALIGN_CENTER);
PlayerTextDrawColour(playerid, hud[playerid][0], 0xFFFFFFFF);
PlayerTextDrawUseBox(playerid, hud[playerid][0], true);
PlayerTextDrawBoxColour(playerid, hud[playerid][0], 0x00000080);
PlayerTextDrawSetShadow(playerid, hud[playerid][0], 0);
PlayerTextDrawSetOutline(playerid, hud[playerid][0], 1);
PlayerTextDrawBackgroundColour(playerid, hud[playerid][0], 0x000000FF);
PlayerTextDrawFont(playerid, hud[playerid][0], TEXT_DRAW_FONT_1);
PlayerTextDrawSetProportional(playerid, hud[playerid][0], true);
```

Three of these values equal the engine default: the background color, font 1 and proportional on. An exporter set to leave defaults out would drop those three lines and no other.

### Text, encoding and the game's bytes

The text of a TextDraw is a sequence of bytes, and the game's fonts give each byte a glyph of their own. Bytes 32 to 126 are close to ASCII. The accented letters are not where any Windows or ISO character set has them:

| Bytes      | Glyphs                                                    |
| ---------- | --------------------------------------------------------- |
| 128 to 150 | À Á Â Ä Æ Ç È É Ê Ë Ì Í Î Ï Ò Ó Ô Ö Ù Ú Û Ü ß             |
| 151 to 172 | à á â ä æ ç è é ê ë ì í î ï ò ó ô ö ù ú û ü               |
| 173 to 175 | Ñ ñ ¿                                                     |
| 94         | ¡, in the place of `^`, in every font                     |
| 64         | ¡ also, in the place of `@`, in the look of fonts 2 and 3 |

So to show `ñ` a script must contain byte 174, which in the Windows character set cp1252 is the sign `®`. Scripts either contain such stand-ins or pass their texts through a conversion table; the TypeScript runtime Infernus ships one, and it agrees with the table above for every letter it covers. It writes ¡ as byte 64, which draws the mark in every font, but as fonts 2 and 3 have it: in font 1 that is the heavy mark of font 3, which reads as a solid block among its letters. Not every font has every glyph: in the stock atlas the cell for ¿ is empty in font 0. For the accented letters the table is the game's own conversion table, and the atlas agrees with it wherever it was looked at. The comments in `fonts.dat` do not: read as cp1252 they name Ã and ã at bytes 131 and 154, where the game's table and the atlas have Ä and ä.

The game's table has three more entries, and there the atlas does not agree with it. It sends ¡ to byte 176, ´ to byte 177 and º to byte 95. In the stock fonts byte 176 draws a digit, byte 177 a digit, a grave accent or nothing, depending on the font, and byte 95 is the underscore, a blank. So ¡ is written as byte 94, which draws it in every font in that font's own look, and ´ and º have no byte: such a character is left out of the exported text, and reported.

Which glyphs each font has is the renderer's subject, and [Text](rendering/text.md#the-character-set) has the whole set, cell by cell. The exporter needs the mapping from the characters the user typed to these bytes, and the importer needs its inverse. Both take it from `@satd/fonts`, where the layout takes it too, so that the bytes that are written are the bytes that are drawn.

How a byte gets from the source file into the compiled script depends on the file's encoding, and the compiler decides the encoding by itself. It reads the whole file first; if every byte sequence in it is valid UTF-8, it treats the file as UTF-8 and turns each character of a string into its Unicode number. Otherwise it takes each byte as it is. The server then keeps the low 8 bits of each cell of the string.

The decoding applies to ordinary strings and to character constants. A packed string, written `!"text"`, is never decoded: its bytes are taken as they are in either encoding, so in a UTF-8 file `!"®"` holds two bytes, 194 and 174. `#pragma pack` swaps which of the two forms is the packed one.

| Source file     | Written in the string | Byte the client receives | Works |
| --------------- | --------------------- | ------------------------ | ----- |
| Any             | `\xAE;`               | 174                      | Yes   |
| Not valid UTF-8 | The single byte 174   | 174                      | Yes   |
| UTF-8           | `®`, which is U+00AE  | 174                      | Yes   |
| Not valid UTF-8 | The single byte 128   | 128                      | Yes   |
| UTF-8           | `€`, which is U+20AC  | 172                      | No    |
| UTF-8           | The character U+0080  | 128                      | Yes   |

Bytes 160 to 255 survive either encoding when the file shows them as their cp1252 characters, because cp1252 and Unicode agree there. Bytes 128 to 159 do not: cp1252 shows them as characters such as `€` and `Š`, whose Unicode numbers are far above 255, and five of them (129, 141, 143, 144, 157) have no cp1252 character at all. That range holds every accented capital and the first nine lowercase letters.

What follows for the exporter:

- The escape `\xNN;`, with the semicolon, is right in every encoding and should be the default for bytes from 128 up. It is ugly but cannot go wrong.
- Raw bytes are what older tools write and what scripters are used to seeing in an ANSI editor. They need a file that is not valid UTF-8, which in practice means saving as cp1252. SA-Map-Studio defaults to that. The bytes 0x97 and 0xA5 stay escapes even so: copied on a computer with Japanese letters, the long dash and the yen they show as become a backslash, which takes the quote behind it along.
- A UTF-8 file with the visible stand-in characters works only for bytes 160 to 255.
- The file as a whole must stay in one encoding. Adding one raw byte from 128 up to a file that was pure ASCII changes nothing else; adding it to a UTF-8 file that holds other non-ASCII text stops the compiler from reading that text as UTF-8.

The automatic detection was read in the source of the community compiler, version 3.10.10. That it is the same in the compiler shipped with SA-MP and in the one shipped with open.mp is expected, since all three come from the same code, but was not checked.

Inside a string the compiler's escape character is `\`. The exporter must write `\\` for a backslash and `\"` for a quote. The escapes an importer must read are `\\`, `\"`, `\'`, `\%`, `\a`, `\b`, `\e`, `\f`, `\n`, `\r`, `\t`, `\v`, `\xNN;` in hex and `\NNN;` in decimal, where the semicolon is optional. The number is not limited to two or three digits: `\x` takes every hex digit that follows and `\` before a digit takes every decimal digit, so the semicolon is what keeps the next character out of the number. `\xAE;5` is two characters and `\xAE5` is one, of which the client receives the low 8 bits.

Two more forms change how a string is read. A string with the escape character in front of its opening quote, `\"text"`, is raw: nothing inside it is an escape. A line that ends in `\` is joined to the next line, whose leading blanks are dropped; that works between any two characters, the middle of a string included.

A string cannot be longer than a line. The compiler has room for 4,095 characters of a line and takes one fewer: 4,094, with the ending of the line among them and joined lines counted together. So a line can have 4,093 characters before a line feed, and 4,092 before a carriage return and a line feed where the compiler is handed both. The 4,095 was read in the source of the community compiler, where it has stood since the earliest tagged version; the limit of the older compiler shipped with SA-MP was not read, and is commonly given as 511. A text near the 799-byte limit fits while most of it is plain. Written in escapes it only just does: `\xNN;` takes five characters, so a text of 799 escaped bytes takes 3,995 and leaves 98 for the rest of its line, which is the handle and the call around the text, or 97 before a carriage return. The exporter must measure each line it is about to write and report one that would not fit, since the compiler's message for it names no TextDraw.

A script can change the escape character with `#pragma ctrlchar`; a file that does so is rare and should be reported, not guessed at.

## Reading code back

### What real code looks like

Four public gamemodes were scanned with a tokenizer that skips comments and splits arguments on balanced brackets. A create call counts as literal when x and y are numbers, the text is one quoted string and nothing follows it. A setter counts as literal when every value after the handle is a number, `true` or `false`.

| Gamemode           | Creates | Literal creates | Setters | Literal setters | Literal or named constant |
| ------------------ | ------- | --------------- | ------- | --------------- | ------------------------- |
| SP-RP              | 228     | 215 (94.3%)     | 2195    | 2150 (97.9%)    | 2178 (99.2%)              |
| gta-chronicles     | 268     | 255 (95.1%)     | 2594    | 2490 (96.0%)    | 2518 (97.1%)              |
| ScavengeSurvive    | 105     | 84 (80.0%)      | 1086    | 1018 (93.7%)    | 1042 (95.9%)              |
| Wild-West-Roleplay | 54      | 10 (18.5%)      | 332     | 175 (52.7%)     | 231 (69.6%)               |
| All four           | 655     | 564 (86.1%)     | 6207    | 5833 (94.0%)    | 5969 (96.2%)              |

In 45 of the 655 creates the text is not a quoted string: it comes from a variable, an array or a function, for translation or because it is built at run time.

What the figures support and what they do not:

- Most calls in code of this kind can be read completely from their text. A reader that handles literals, named constants and nothing else covers about 19 of 20 setters.
- The exception is not noise. The gamemode at 18.5% builds its interface by hand, with positions computed from variables. Code written that way is mostly out of reach of any reader that does not run it.
- The sample is small and narrow: three of the four repositories belong to one owner and two of them share history, so it is two or three independent code bases. Private gamemodes may look different. The figures size the work; they do not describe the community.
- The scan was repeated three times with separately written scanners. The counts of literal calls agree exactly; the totals differ by at most 1.5% from how declarations are excluded.

### What a tolerant importer must recognize

The importer works on statements, not on lines. It must first remove comments from consideration without disturbing strings, then find calls, then split their arguments.

| It must accept                           | Examples                                                                                                                                                                                                              |
| ---------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Both spellings of every name             | `TextDrawColor` and `TextDrawColour`, `...SetPreviewVehCol` and `...SetPreviewVehicleColours`                                                                                                                         |
| Global and per-player forms              | `TextDrawFont(td, 1)` and `PlayerTextDrawFont(playerid, td, 1)`                                                                                                                                                       |
| Any handle expression                    | `td`, `td[3]`, `td[playerid][3]`, `g_Hud[playerid][E_HUD_CLOCK]`, compared without their spaces                                                                                                                       |
| A declaration with the create            | `new Text:td = TextDrawCreate(...)`, `static PlayerText:td = ...`, and a blank after the tag's colon, as in the `new Text: Text_Global[18];` that Nexor's editor writes                                               |
| Calls across several lines               | A line break anywhere between two tokens, and a line joined to the next by a trailing `\`                                                                                                                             |
| Several calls on one line                | `TextDrawFont(td, 1); TextDrawSetOutline(td, 1);`                                                                                                                                                                     |
| Comments anywhere                        | `// ...` to the end of the line and `/* ... */`, also between arguments                                                                                                                                               |
| The message of `#warning` or `#error`    | `#error Don't call TextDrawCreate("here")`: what follows the word on its line is free text. A quote or an apostrophe in it opens no string, a name is no call, and a comment is one even between quotes               |
| Numbers in every form                    | `320.0`, `-5.5`, `1_000.0`, `1.0e2`, `0xFF0000FF`, `0b101`, `-1`, and the same in parentheses                                                                                                                         |
| A whole number where a float is taken    | `TextDrawLetterSize(td, 1, 2)` passes 1.0 and 2.0, and `HUD_X` does the same when it is defined as 320                                                                                                                |
| A tag in front of a value                | `bool:1`, `TEXT_DRAW_FONT:1`, `_:TEXT_DRAW_FONT_1`. A tag changes no bits, so `Float:320` is not 320.0                                                                                                                |
| `true` and `false`                       | In any argument that is a switch                                                                                                                                                                                      |
| Arguments left out or passed another way | `TextDrawSetPreviewRot(td, 0.0, 0.0, 30.0)` leaves the zoom at its declared `1.0`; `_` in the place of an argument does the same; `.zoom = 2.0` passes one by name, under the names of the include in use             |
| The named constants                      | Every name in the tables above, with both spellings of center                                                                                                                                                         |
| Constants the file defines               | `#define HUD_X 320.0`, `const HUD_FONT = 1;`, an enum member used as an index                                                                                                                                         |
| Constant arithmetic on those             | `HUD_X + 12.0`, `(HUD_W / 2.0)`, `float(3)`                                                                                                                                                                           |
| Wrapper functions around the natives     | A known name with a prefix ending in `_` or a suffix starting with `Ex` or `_`, such as `my_TextDrawCreate` or `CreatePlayerTextDrawEx`                                                                               |
| The names of the streamer plugin         | `CreateDynamicTextDraw`, `DynamicTextDrawColour`, `DynPlayerTextSetProportional`: see [The streamer plugin's names](#the-streamer-plugins-names)                                                                      |
| Strings in every form                    | `"text"`, the packed form `!"text"`, the raw form `\"text"`, the escapes listed above, two strings side by side, which the community compiler joins, and `#NAME` between them, which inserts the text of a definition |
| A setter for a handle created elsewhere  | Setters in a function other than the one that creates                                                                                                                                                                 |

A setter belongs to the TextDraw whose handle expression it names. When a handle is created more than once in a file, a setter belongs to the nearest create before it in the same function, and failing that to the last create of that handle in the file.

The player is the same one whatever a function calls it: `hud[playerid][3]` in a call for `playerid` and `hud[i][3]` in a call for `i` are one handle. Real scripts also create a TextDraw for player `0` and set it for `playerid`, which works for the first player only. The importer takes the two for one player, and says so. It does not where both are numbers and differ: what is set for player 1 is no TextDraw of player 0.

A place of an array is the same one however it is given, too: `hud[CLOCK]` is `hud[0]` where the code gives `CLOCK` that value. What is set for `hud[i]` in a loop is for whichever TextDraw the running script picks. The importer leaves it out, and says so.

Declarations are not calls: a line that starts with `native`, `forward`, `stock`, `public` or `static` and then names one of these functions declares a wrapper, and so does a `#define`.

When a setter appears twice for one handle, the last one before the show wins in the game, and the importer keeps both statements.

### The streamer plugin's names

The include of the textdraw streamer plugin redefines the ordinary names as macros over natives of its own. A script that uses the plugin therefore still reads `TextDrawCreate` and `PlayerTextDrawColor`, and the importer needs nothing more for it.

A script can also call the plugin's natives by their own names. They take the same arguments in the same order. All but the creates and the set-strings take two more at the end, a file name and a line number, which the macros fill in and the importer must skip.

The global names are regular: `CreateDynamicTextDraw`, `DestroyDynamicTextDraw`, and for the rest `DynamicTextDraw` in the place of `TextDraw`, as in `DynamicTextDrawLetterSize` and `DynamicTextDrawSetPreviewVehCol`. The colors exist in the `Colour` spelling only.

The per-player names are `CreateDynamicPlayerTextDraw`, `DestroyDynamicPlayerTextDraw`, and for the rest `DynamicPlayerTextDraw` in the place of `PlayerTextDraw`, with seven exceptions:

| Ordinary name                    | The plugin's native               |
| -------------------------------- | --------------------------------- |
| `PlayerTextDrawBoxColour`        | `DynamicPlayerTextDrawBoxColor`   |
| `PlayerTextDrawBackgroundColour` | `DynamicPlayerTextDrawBGColour`   |
| `PlayerTextDrawSetProportional`  | `DynPlayerTextSetProportional`    |
| `PlayerTextDrawSetSelectable`    | `DynamicPlayerTextDrawSelectable` |
| `PlayerTextDrawSetPreviewModel`  | `DynamicPlayerTextDrawSetPrevMdl` |
| `PlayerTextDrawSetPreviewRot`    | `DynamicPlayerTextDrawSetPrevRot` |
| `PlayerTextDrawSetPreviewVehCol` | `DynamicPlayerTextDrawPrevVehCol` |

### What it must mark as computed and leave untouched

An argument is computed when its value cannot be worked out from the file. The importer shows what it can, locks the property against editing, and writes the argument back exactly as it was.

A project file can have come from anybody, and what it says a script computed would run on the server of whoever compiles the code. So it is read and written anew from its pieces, without comments and ends of lines, and only where it is made of what an argument is made of. Where one calls a function or changes a variable, the editor writes the plain values until the user turns "Computed values" on in the export. And whatever a file says, the code declares the variables it keeps TextDraws in, so that it does not compile where a script has one of that name for something else.

| Case                                                          | Example                                                                                                                 |
| ------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| A variable or an array element                                | `TextDrawCreate(baseX, baseY, text)`                                                                                    |
| A function call that is not constant arithmetic               | `floatadd(x, offset)`, `GetLanguageString(playerid, "TITLE")`                                                           |
| Arithmetic that contains either                               | `uiX[playerid] - (uiWidth[playerid] * 0.666666667)`                                                                     |
| A float worked with a whole number that has a tag of its own  | `10.0 * E_HUD_ROW`, a member of `enum E_HUD`: the includes have no operator for the two, so the bits are worked with    |
| A macro that takes arguments                                  | `COLOR_WITH_ALPHA(0xFF0000, alpha)`                                                                                     |
| Text with format arguments after it                           | `TextDrawSetString(td, "Score: %d", score)`                                                                             |
| A handle indexed by a loop variable                           | `slot[playerid][i] = CreatePlayerTextDraw(playerid, 100.0 + i * 20.0, ...)`, which is many TextDraws from one statement |
| A create inside a condition that the file decides at run time | `if (IsPlayerAdmin(playerid)) { ... }`                                                                                  |
| A value changed after the show                                | A second `TextDrawColour` in a callback: the importer keeps the first as the design and the second as a statement       |

One statement can be partly computed. `TextDrawLetterSize(td, 0.3, scale * 1.2)` has an editable width and a locked height.

A value that is in the file but that a TextDraw has no place for is locked the same way, and written back as it was:

- A font that is none of 0 to 5, and an alignment that is none of 0 to 3.
- A float whose bits make no number, or an infinite one, as `Float:-6` does. The tag has the compiler take the bits of the whole number for those of a float, which every whole number from -8388607 to -1 makes no number of. Without the tag there is nothing to it: `TextDrawSetPreviewRot(td, -6, 5, 25, 1.0)`, which stands in a real gamemode, passes -6.0, 5.0 and 25.0.

### What it must keep verbatim

Everything it will have to write again and the user did not change:

- The text of every argument, character for character: `0.479999` stays `0.479999`, `0xff0000ff` keeps its case, `TEXT_DRAW_ALIGN_CENTRE` stays `CENTRE`, `HUD_X + 12.0` stays an expression.
- The name of the function as written, with its spelling and any wrapper prefix or suffix.
- The handle expression as written, with its spaces.
- The order of the statements.
- Every statement it does not understand, in place.
- Comments, blank lines and indentation.
- The line endings of the file, and whether its last line has one.
- The bytes of the file outside what it rewrites, which also keeps the encoding.

### What lossless round trip means

Three properties, each stronger than the one before. The package should state which one it guarantees for a given file.

1. **Same values.** Importing a file and exporting it produces code that creates the same TextDraws: every one of the 20 fields is the same float32, integer or byte string. A file of literal calls can always have this.
2. **Same tokens.** An argument the user did not change is written with its original text. This is what keeps `0.479999` from becoming `0.48` and a hand-written `320.0` from becoming `320.000000`.
3. **Same bytes.** Importing and exporting without a change gives back the file byte for byte. After a change, the output differs from the input only where it must:

| Change in the editor               | Difference in the file                                                       |
| ---------------------------------- | ---------------------------------------------------------------------------- |
| A property that has a setter       | The bytes of that argument, and nothing else                                 |
| A property that has no setter yet  | One inserted statement after the TextDraw's last setter, in the file's style |
| A property returned to the default | Nothing removed: the argument takes the default value                        |
| A deleted TextDraw                 | Its create, its setters and its declaration removed; other statements stay   |
| A new TextDraw                     | A declaration and a block of statements added, in the file's style           |
| A locked property                  | Not possible                                                                 |

"The file's style" is read from the file: the float style, hex or decimal colors, the spelling, numbers or names for fonts and alignments, `1` or `true`, the indentation. Where the file gives no example, the exporter's own settings apply.

Two existing tools already work in this direction and are the standard to meet. pawn-playground replaces only the arguments that changed and keeps the file's decimals, spelling and constants. SA-Map-Studio keeps the comments and the blank lines around each TextDraw. Their code was read for this document; neither was run.

## Project formats of the in-game editors

Each of the five in-game editors keeps its projects in a format of its own. All five also write Pawn, which the importer above reads; these layouts are for reading the project files directly.

Colors in all five are signed decimal numbers in the `0xRRGGBBAA` layout. Floats are written with `%f` in the four text formats.

### iPLEOMAX's editor, version 1.16

A project is `<name>.itd`; `projects.lst` lists the projects. One line per TextDraw, ending in a carriage return and a line feed, with 18 fields separated by `|`:

```text
posX|posY|letterX|letterY|textX|textY|alignment|color|usebox|boxcolor|shadow|outline|bgcolor|font|proportional|selectable|type|text
```

The first six are floats and the next eleven are integers. `type` is 0 for a global TextDraw and 1 for a player TextDraw. `text` comes last and runs to the end of the line; the editor reads at most 127 characters of it. The format has no preview fields.

The editor does not pass every field to the game as stored. It shows alignment 0 as 1, and it applies the text size only when the box is on or the font is 4. Its export, as [Defaults](#defaults) notes, drops two more calls.

This layout was read from a copy of version 1.16 kept in another project's repository, not from the author's release. Later versions may add fields.

### adri1's TDEditor, version 1.12

A project is `<name>.tde`; `tdelist.txt` lists the projects. One line per TextDraw with 25 fields separated by `|`: the 18 above, then

```text
...|text|previewModel|rotX|rotY|rotZ|zoom|vehicleColor1|vehicleColor2
```

`previewModel` and the two colors are integers; the rotation and the zoom are floats. Here the text is in the middle, so it cannot contain `|`.

For alignment 2 the editor passes the two text size values to the game in the opposite order, `textY` then `textX`, in its Pawn export and in most of what it does while editing. Its loader, and the two dialogs that take a typed size, pass them as stored. A migration should follow the export, since that is the code that ran on servers. The export writes the text size only when the box is on or the font is 4 or 5.

The script names itself V1.12. The repository it was read from was last changed in 2014 and also holds an empty file named `1.2.rtf`, so which release this is cannot be told more exactly; later releases may differ.

### Zamaroht's editor

A project is `<name>.tde`, a different format from adri1's with the same extension; `tdlist.lst` lists the projects. The file holds `key=value` lines. The first is `TDFile=yes`. Every other key starts with the number of the TextDraw, from 0:

| Key suffix                       | Type    | Meaning                                                                                              |
| -------------------------------- | ------- | ---------------------------------------------------------------------------------------------------- |
| `T_Created`                      | Integer | Present when the TextDraw exists. The loader tests for the key, not for its value, which is always 1 |
| `T_Text`                         | Text    | The text                                                                                             |
| `T_X`, `T_Y`                     | Float   | Position                                                                                             |
| `T_XSize`, `T_YSize`             | Float   | Letter size                                                                                          |
| `T_TextSizeX`, `T_TextSizeY`     | Float   | Text size                                                                                            |
| `T_Alignment`                    | Integer | Alignment                                                                                            |
| `T_Color`                        | Integer | Letter color                                                                                         |
| `T_BackColor`                    | Integer | Background color                                                                                     |
| `T_BoxColor`                     | Integer | Box color                                                                                            |
| `T_UseBox`                       | Integer | Box                                                                                                  |
| `T_Font`                         | Integer | Font                                                                                                 |
| `T_Outline`, `T_Shadow`          | Integer | Outline and shadow                                                                                   |
| `T_Proportional`, `T_Selectable` | Integer | Proportional and selectable                                                                          |
| `T_Mode`                         | Integer | 0 global, 1 player                                                                                   |
| `T_PreviewModel`                 | Integer | Preview model, -1 for none                                                                           |
| `PMRotX`, `PMRotY`, `PMRotZ`     | Float   | Preview rotation                                                                                     |
| `PMZoom`                         | Float   | Preview zoom                                                                                         |

So the letter width of TextDraw 3 is the line `3T_XSize=0.500000`. The numbers run from 0 to 89. The editor writes a key only when its value was changed, so most keys are absent. An absent key means the editor's own starting value, not the engine's:

| Key suffix                       | Starting value    |
| -------------------------------- | ----------------- |
| `T_Text`                         | `New Textdraw`    |
| `T_X`, `T_Y`                     | 250.0, 10.0       |
| `T_XSize`, `T_YSize`             | 0.5, 1.0          |
| `T_TextSizeX`, `T_TextSizeY`     | 0.0, 0.0          |
| `T_Alignment`                    | 0                 |
| `T_Color`                        | `0xFFFFFFFF`      |
| `T_BackColor`, `T_BoxColor`      | `0x000000FF`      |
| `T_UseBox`                       | 0                 |
| `T_Font`                         | 1                 |
| `T_Outline`, `T_Shadow`          | 0, 1              |
| `T_Proportional`, `T_Selectable` | 1, 0              |
| `T_Mode`                         | 0                 |
| `T_PreviewModel`                 | -1                |
| `PMRotX`, `PMRotY`, `PMRotZ`     | -16.0, 0.0, -55.0 |
| `PMZoom`                         | 1.0               |

The editor does not pass every value to the game. It applies the box, its color and the text size only when the box is on, and the preview model and rotation only when the model is 0 or more, in the game and in its plain export alike. That export also leaves out the alignment when it is 0 or 1 and the shadow when the outline is not 0; its other exports, which write whole filterscripts, were not read line by line. The format has no vehicle colors.

### Nickk's editor (NTD), version 6.1.1

A project is `scriptfiles/ntd/projects/<name>.ntdp`; `ntd/projects.list` lists the projects. The file holds `key=value` lines, three for each TextDraw numbered from 0:

```text
td_<n>_string=<text>
td_<n>_data=<28 fields separated by spaces>
td_<n>_bar_data=<max> <direction>
```

The 28 fields of `td_<n>_data`, in order:

| Fields   | Type           | Meaning                                                         |
| -------- | -------------- | --------------------------------------------------------------- |
| 1, 2     | Float          | Position                                                        |
| 3        | Integer        | Font. 6 is the editor's own progress bar, not a TextDraw        |
| 4        | Integer        | 1 global, 0 player                                              |
| 5, 6     | Integer        | Outline, shadow                                                 |
| 7, 8     | Float          | Letter size                                                     |
| 9 to 11  | Integer        | Letter color, background color, box color                       |
| 12       | Integer        | Box                                                             |
| 13, 14   | Float          | Text size                                                       |
| 15       | Integer        | Selectable                                                      |
| 16       | Integer        | Alignment                                                       |
| 17       | Integer        | Proportional                                                    |
| 18       | Integer        | Preview model                                                   |
| 19, 20   | Integer        | Preview vehicle colors                                          |
| 21 to 23 | Float          | Preview rotation                                                |
| 24       | Float          | Preview zoom                                                    |
| 25 to 27 | Integer        | Alpha of the letter, background and box colors, kept separately |
| 28       | Text, up to 34 | Variable name, empty for none                                   |

`td_<n>_bar_data` belongs to the progress bars. This format and Nexor's are the two that keep the user's variable names.

### Nexor's editor, version 1.4

A project is the SQLite database `scriptfiles/projects/<name>.db`, with four tables. `textdrawlar` holds the TextDraws:

| Column                                            | Type    | Meaning                                 |
| ------------------------------------------------- | ------- | --------------------------------------- |
| `id`                                              | Integer | Number of the TextDraw, the primary key |
| `icerik`                                          | Text    | The text                                |
| `posX`, `posY`                                    | Real    | Position                                |
| `lettersizeX`, `lettersizeY`                      | Real    | Letter size                             |
| `textsizeX`, `textsizeY`                          | Real    | Text size                               |
| `alignment`                                       | Integer | Alignment                               |
| `color`, `boxcolor`, `bgcolor`                    | Integer | Letter, box and background colors       |
| `usebox`                                          | Integer | Box                                     |
| `shadow`, `outline`                               | Integer | Shadow and outline                      |
| `font`                                            | Integer | Font                                    |
| `proportional`, `selectable`                      | Integer | Proportional and selectable             |
| `previewModel`                                    | Integer | Preview model                           |
| `previewX`, `previewY`, `previewZ`, `previewZoom` | Real    | Preview rotation and zoom               |
| `previewVC1`, `previewVC2`                        | Integer | Preview vehicle colors                  |
| `globalPlayer`                                    | Integer | 0 global, 1 player                      |
| `degiskenadi`                                     | Text    | Variable name                           |
| `grup`                                            | Integer | Group                                   |

That is 28 columns. `ayarlar` has one row of settings: `version`, `saat`, `hud`, and the array names `global` and `player` used in the export (by default `Text_Global` and `Text_Player`). `gerial` is the undo history and `silinenler` the deleted TextDraws; both have the columns of `textdrawlar` and one more.

Reading it in a browser needs a SQLite reader. The editor's own text export is ordinary Pawn with three decimals, which the importer reads without one.

## Targets other than Pawn

Every binding exposes the same 20 properties under other names, so once the model is the native one a generator for any of them is a table of names. What follows is how alive each one was on 24 December 2026.

| Language   | Runtime                       | State                                                                                                                     |
| ---------- | ----------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| C and C++  | The open.mp SDK and its C API | Part of the server. The C API ships a machine-readable description with 45 `TextDraw_` and 42 `PlayerTextDraw_` functions |
| C#         | SampSharp                     | Last commit October 2026                                                                                                  |
| Rust       | omprs-gdk                     | Last commit December 2026                                                                                                 |
| Go         | kodeyeen/omp, ompgo           | Last commits June and April 2026                                                                                          |
| TypeScript | omp-node                      | Described by its authors as work in progress. Last commit August 2026                                                     |
| TypeScript | Infernus                      | Its readme says it is no longer maintained and will be archived, yet its repository still changed in December 2026        |
| TypeScript | samp-node                     | Last commit December 2021                                                                                                 |
| Python     | PySAMP                        | An SA-MP plugin. Last commit August 2025                                                                                  |
| Lua        | Several small projects        | Found by search only; none was inspected                                                                                  |

Pawn is the language both servers are scripted in out of the box and the only one their documentation covers. How many servers use any of the others was not measured. Two of the three TypeScript options are stale or winding down. The others are worth generating only as thin back ends over the same model, and only after Pawn in both styles is right.

## Sources

Each entry names what was read and at which commit. The files were read from clones made on 24 December 2026.

The servers and their scripting interface:

- [openmultiplayer/open.mp](https://github.com/openmultiplayer/open.mp/tree/2b4a69dd606dc2f93e98b0f1ffe8801cc01633f5) at `2b4a69d`: [`Server/Components/TextDraws/textdraw.hpp`](https://github.com/openmultiplayer/open.mp/blob/2b4a69dd606dc2f93e98b0f1ffe8801cc01633f5/Server/Components/TextDraws/textdraw.hpp) (defaults, setters, show, text trimming, font and alignment handling), [`Shared/NetCode/textdraw.hpp`](https://github.com/openmultiplayer/open.mp/blob/2b4a69dd606dc2f93e98b0f1ffe8801cc01633f5/Shared/NetCode/textdraw.hpp) (the four messages), [`Server/Components/Pawn/Scripting/TextDraw`](https://github.com/openmultiplayer/open.mp/tree/2b4a69dd606dc2f93e98b0f1ffe8801cc01633f5/Server/Components/Pawn/Scripting/TextDraw) (the natives), [`Server/Components/Pawn/format.cpp`](https://github.com/openmultiplayer/open.mp/blob/2b4a69dd606dc2f93e98b0f1ffe8801cc01633f5/Server/Components/Pawn/format.cpp) (format arguments and the float formatter).
- [openmultiplayer/open.mp-sdk](https://github.com/openmultiplayer/open.mp-sdk/tree/08cc69a32d96c0eb8fe063d26c78259e54ca853f) at `08cc69a`: `include/values.hpp` (pool sizes, text length), `include/Impl/pool_impl.hpp` (lowest free id), `include/types.hpp` (color layout).
- [openmultiplayer/omp-stdlib](https://github.com/openmultiplayer/omp-stdlib/tree/716125eaed368456dd8e243bf63e642b7002463c) at `716125e`: [`omp_textdraw.inc`](https://github.com/openmultiplayer/omp-stdlib/blob/716125eaed368456dd8e243bf63e642b7002463c/omp_textdraw.inc) (every declaration, constant and deprecation), [`_open_mp.inc`](https://github.com/openmultiplayer/omp-stdlib/blob/716125eaed368456dd8e243bf63e642b7002463c/_open_mp.inc) (the modes), `documentation/readme-expert.md`.
- [openmultiplayer/web](https://github.com/openmultiplayer/web/tree/842c4dee12ed56f7dca3e77b6f5961709e21e4c4) at `842c4de`: `frontend/docs/scripting/functions` (101 TextDraw pages, 57 of them marked as open.mp only), `frontend/docs/scripting/resources/limits.md`, `frontend/docs/changelog.md`.
- The SA-MP 0.3.7 includes, as kept in [dashr9230/SA-MP](https://github.com/dashr9230/SA-MP/tree/44395b4a615356015573fac7ac17908646378caf) at `44395b4`: `pawno/include/a_samp.inc` and `a_players.inc`.
- The YSF include, in the copy kept in [adri1-/TDEdtior](https://github.com/adri1-/TDEdtior/tree/9b17dd74b88afa02992da7ce6d69d65953359cc7): `Server/pawno/include/YSF.inc`.
- An SA-MP server source from 2007 (`server/textdrawpool.cpp`), read for the defaults of the SA-MP line. It is older than 0.3.7.
- [pawn-lang/compiler](https://github.com/pawn-lang/compiler/tree/134ad7a836c581546665340aedb59efd4636e269) at `134ad7a`, version 3.10.10: `source/compiler/sc2.c` (number and string literals, the two ways an exponent is raised, escapes, packed and raw strings, joined lines, the messages of `#warning` and `#error`), `sc.h` (the room a line has, also at the tag `binaries-20140330`), `libpawnc.c` (`pc_readsrc`, which takes one character fewer than that), `sc3.c` (arguments by name and by placeholder, the unary operators), `sci18n.c` (UTF-8 detection), `sc5.c` (warning texts), `source/amx/amx.c` (strings cut to bytes), `appveyor.yml` and `.travis.yml` (what its packages for each system are built with).

The client and the game:

- [ts03-coder/samp-re](https://github.com/ts03-coder/samp-re/tree/4035427d3ee9135ed158388d721ca60fc23ce328) at `4035427`, a rebuild of the 0.3.7 client: `samp-re/src/game/CTextDraw.cpp` (text checks, sprite names), `samp-re/src/game/util/ScriptAndTasks.cpp` (200 texture slots), `samp-re/src/net/rpc/ScriptRPCObjects.cpp` (what the two text messages do with a long text), `samp-re/src/gui/CObjectSelection.cpp` (the click sent when selection is canceled).
- [Almamu/gtasa-windows-matching](https://github.com/Almamu/gtasa-windows-matching/tree/ea41f44e753c5fc22fce41bf5ec6ef0f038582de) at `ea41f44`, a byte-matching decompilation of the game: `src/Game/Renderer/font.cpp` (the accent table and its three other entries, the rule for empty text and `*`).
- [dockfries/infernus](https://github.com/dockfries/infernus/tree/a539f39399f312ac16d344da2cb8a871d9324f1e) at `a539f39`: `packages/core/src/utils/i18n.ts` (a second table of the game's bytes).
- The stock `models/fonts.txd` of the game (SHA-256 starting `5ca77cdd`), looked at cell by cell for the glyphs at bytes 64, 94, 173 to 175, 176 and 177.

The editors:

- [dimmyi/Zamaroht-s-TextDraw-Editor-V4.0](https://github.com/dimmyi/Zamaroht-s-TextDraw-Editor-V4.0/tree/4867f79bc6a200612b819bda889cb6595a0b5045) at `4867f79`: `filterscripts/TD.pwn`.
- iPLEOMAX's editor 1.16, as kept in [Yiin/story-of-cities-2013](https://github.com/Yiin/story-of-cities-2013/tree/7801be7bd2ed4b9575e21c06b78b08b7a038bc07) at `7801be7`: `filterscripts/iTD.pwn`.
- [adri1-/TDEdtior](https://github.com/adri1-/TDEdtior/tree/9b17dd74b88afa02992da7ce6d69d65953359cc7) at `9b17dd7`: `Server/filterscripts/TDE.pwn`.
- [Nickk888SAMP/TextDraw-Editor](https://github.com/Nickk888SAMP/TextDraw-Editor/tree/095b2e557d3e51c294ec84d60a412bef3af05431) at `095b2e5`: `filterscripts/ntd/ntd.pwn`.
- [nexquery/samp-textdraw-editor](https://github.com/nexquery/samp-textdraw-editor/tree/c3bf06d5de8acdc3d1d0f7b5c0e4eb8b8fd8331d) at `c3bf06d`: `scriptfiles/projects/TestAll.db`, `scriptfiles/export/TestAll.txt`, `gamemodes/kutuphane/hud/proje.pwn`.
- [Leonardo541/TextDrawEditor](https://github.com/Leonardo541/TextDrawEditor/tree/51fd815ab21799fd476834cb29745229192293d7) at `51fd815`: `assets/js/main.js`.
- [San-Andreas-Online/web-textdraw-editor](https://github.com/San-Andreas-Online/web-textdraw-editor/tree/d1161493a44a85926be7c9d626620a8fdafb996e) at `d116149`, called the web designer above: `app/src/utils/exportPawn.js`, `importPawn.js`.
- [Walter-Correa/SA-Map-Studio](https://github.com/Walter-Correa/SA-Map-Studio/tree/462570477bc0e83ecdee40fe2c3c284eaec1ec01) at `4625704`: `compile-sources/js/editor/pwn.js`, `docs/multiplayer/export.md`.
- [xarutadas/pawn-playground](https://github.com/xarutadas/pawn-playground/tree/93a6b64634543d9c99bc333b442dcce509800869) at `93a6b64`: `web/tdparse.js`, `web/tdwrite.js`, `web/textdraw.js`.
- [nexquery/samp-textdraw-streamer](https://github.com/nexquery/samp-textdraw-streamer/tree/ef7ad25a758f45ece7c3f8a57c4ee8b4a417e115) at `ef7ad25`: `textdraw-streamer.inc`.
- [pawn-lang/YSI-Includes](https://github.com/pawn-lang/YSI-Includes/tree/fa673344659bce16fc13f0c11151eafbdf7c890f) at `fa67334`: `YSI_Server/y_td/y_td_entry.inc`.

The gamemodes scanned:

- [DignitySAMP/SP-RP](https://github.com/DignitySAMP/SP-RP/tree/b4dea02d73ad4660c7a02536b2d11be7c2a42ded) at `b4dea02`, [DignitySAMP/gta-chronicles](https://github.com/DignitySAMP/gta-chronicles/tree/73ab10c17fd6def214af0377076f4cfd2906ddd1) at `73ab10c`, [DignitySAMP/Wild-West-Roleplay](https://github.com/DignitySAMP/Wild-West-Roleplay/tree/97717002a9a6e06472a8069936f1726fdcb5129e) at `9771700`, [Southclaws/ScavengeSurvive](https://github.com/Southclaws/ScavengeSurvive/tree/399ba8e8fd164243b32fb694f4bb6ce37fe40c35) at `399ba8e`. Files ending in `.pwn`, `.inc` and `.p`.

The other runtimes:

- [openmultiplayer/open.mp-capi](https://github.com/openmultiplayer/open.mp-capi/tree/d952ccb75511fe50880d9bd1fe0648bb2a172d30) (`apidocs/api.json`), [ikkentim/SampSharp](https://github.com/ikkentim/SampSharp), [Sreyas-Sreelal/omprs-gdk](https://github.com/Sreyas-Sreelal/omprs-gdk), [kodeyeen/omp](https://github.com/kodeyeen/omp), [ompgo-dev/ompgo](https://github.com/ompgo-dev/ompgo), [omp-node/core](https://github.com/omp-node/core), [AmyrAhmady/omp-node](https://github.com/AmyrAhmady/omp-node), [dockfries/infernus](https://github.com/dockfries/infernus), [AmyrAhmady/samp-node](https://github.com/AmyrAhmady/samp-node), [pysamp/PySAMP](https://github.com/pysamp/PySAMP). Dates are those of the last commit in each clone.

Measured for this document, with scripts that are not part of the repository: the float tables (the server's formatter emulated in Python and ported to JavaScript on Node 26, compared with exact truncation), the compiler's literal conversion (emulated in Python), and the gamemode counts. What the compiler warns of and what it makes of an argument was compiled with version 3.10.11 of the community compiler, in the WebAssembly build that pawn-playground ships, against `omp-stdlib` and a copy of the SA-MP includes.
