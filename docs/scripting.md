# TextDraws from the script's side

This is the reference for the package that will write Pawn code for a design and read existing code back. It says what the scripting interface is on each server, what a call does, what the engine assumes when a call is missing, what the server and the client reject, what code scripters expect to receive, and what real code looks like when it has to be read.

Every statement here was checked against the source it names in [Sources](#sources). Where a source could not be read, or where two disagree, the text says so.

## Contents

- [Terms](#terms)
- [The natives](#the-natives)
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

SA-MP 0.3.7 has no native that reads a property back and none that moves a TextDraw. The YSF plugin adds both, under the names open.mp later took; a script that calls `TextDrawGetAlignment` or `TextDrawSetPos` on SA-MP depends on it.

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

So the same text needs `%` written once in a call without arguments and twice in a call with them. SA-MP 0.3.7 declares these natives with exactly one text parameter: a call with more arguments does not compile there, and scripts build the text first with `format`.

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
| `TextDrawLetterSize(td, 1, 2)`                  | 213            | 213                | 213           | 213       | 213           |
| `TextDrawCreate(320.0, 240.0, "text")`          | Clean, or 239  | Clean              | Clean         | Clean     | Clean         |

Three consequences for an exporter:

- One way of writing compiles cleanly in every open.mp mode: `Colour` spellings, the named font and alignment constants, `true` and `false`, and a decimal point in every `Float:` argument.
- One way of writing compiles cleanly with the SA-MP includes: `Color` spellings, plain numbers for font and alignment, `1` and `0` or `true` and `false` for the switches. With the compiler that ships with SA-MP nothing else is reported. With the newer community compiler and the original includes, every quoted text draws warning 239, because the original `text[]` parameters are not `const`; includes that add `const` do not have it.
- An integer in a `Float:` parameter is more than a warning. The cell is passed unchanged, so `TextDrawCreate(320, 240, ...)` hands the server the bit patterns of the integers 320 and 240, which read as floats are almost zero.

The rows for `NO_TAGS` and `SAMP_COMPAT` with `bool:` follow from the declarations, which keep `bool:` in every mode. The whole table comes from reading the includes and the compiler's source; nothing was compiled for it.

## Sources

Each entry names what was read and at which commit. The files were read from clones made on 24 December 2026.

The servers and their scripting interface:

- [openmultiplayer/open.mp](https://github.com/openmultiplayer/open.mp/tree/2b4a69dd606dc2f93e98b0f1ffe8801cc01633f5) at `2b4a69d`: [`Server/Components/TextDraws/textdraw.hpp`](https://github.com/openmultiplayer/open.mp/blob/2b4a69dd606dc2f93e98b0f1ffe8801cc01633f5/Server/Components/TextDraws/textdraw.hpp) (defaults, setters, show, text trimming, font and alignment handling), [`Shared/NetCode/textdraw.hpp`](https://github.com/openmultiplayer/open.mp/blob/2b4a69dd606dc2f93e98b0f1ffe8801cc01633f5/Shared/NetCode/textdraw.hpp) (the four messages), [`Server/Components/Pawn/Scripting/TextDraw`](https://github.com/openmultiplayer/open.mp/tree/2b4a69dd606dc2f93e98b0f1ffe8801cc01633f5/Server/Components/Pawn/Scripting/TextDraw) (the natives), [`Server/Components/Pawn/format.cpp`](https://github.com/openmultiplayer/open.mp/blob/2b4a69dd606dc2f93e98b0f1ffe8801cc01633f5/Server/Components/Pawn/format.cpp) (format arguments and the float formatter).
- [openmultiplayer/open.mp-sdk](https://github.com/openmultiplayer/open.mp-sdk/tree/08cc69a32d96c0eb8fe063d26c78259e54ca853f) at `08cc69a`: `include/values.hpp` (pool sizes, text length), `include/Impl/pool_impl.hpp` (lowest free id), `include/types.hpp` (color layout).
- [openmultiplayer/omp-stdlib](https://github.com/openmultiplayer/omp-stdlib/tree/716125eaed368456dd8e243bf63e642b7002463c) at `716125e`: [`omp_textdraw.inc`](https://github.com/openmultiplayer/omp-stdlib/blob/716125eaed368456dd8e243bf63e642b7002463c/omp_textdraw.inc) (every declaration, constant and deprecation), [`_open_mp.inc`](https://github.com/openmultiplayer/omp-stdlib/blob/716125eaed368456dd8e243bf63e642b7002463c/_open_mp.inc) (the modes), `documentation/readme-expert.md`.
- [openmultiplayer/web](https://github.com/openmultiplayer/web/tree/842c4dee12ed56f7dca3e77b6f5961709e21e4c4) at `842c4de`: `frontend/docs/scripting/functions` (101 TextDraw pages, 57 of them marked as open.mp only), `frontend/docs/scripting/resources/limits.md`, `frontend/docs/changelog.md`.
- The SA-MP 0.3.7 includes, as kept in [dashr9230/SA-MP](https://github.com/dashr9230/SA-MP/tree/44395b4a615356015573fac7ac17908646378caf) at `44395b4`: `pawno/include/a_samp.inc` and `a_players.inc`.
- The YSF include, in the copy kept in [adri1-/TDEdtior](https://github.com/adri1-/TDEdtior/tree/9b17dd74b88afa02992da7ce6d69d65953359cc7): `Server/pawno/include/YSF.inc`.
- [pawn-lang/compiler](https://github.com/pawn-lang/compiler/tree/134ad7a836c581546665340aedb59efd4636e269) at `134ad7a`, version 3.10.10: `source/compiler/sc2.c` (number and string literals, escapes), `sci18n.c` (UTF-8 detection), `sc5.c` (warning texts), `source/amx/amx.c` (strings cut to bytes).
