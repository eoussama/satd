# Inline tokens

Part of [How the game draws a TextDraw](../rendering.md).

A token is a tilde, some bytes and a closing tilde, written inside the text. Tokens change the color, break the line or draw a button. They are the game's own, from `CFont::ParseToken`. The client adds none.

## The form

The game looks at the first byte after the opening tilde and at nothing else. It then skips everything up to the closing tilde.

Tokens are written with exactly one byte between the tildes, three bytes in all. The code that breaks lines assumes that length for `~n~` and for buttons. What a longer one does to a line is in [Line breaking and alignment](layout.md).

A token draws no glyph and has no width when lines are measured.

## The tokens

| Token                             | What it does                                       |
| --------------------------------- | -------------------------------------------------- |
| `~r~`                             | Red                                                |
| `~g~`                             | Green                                              |
| `~b~`                             | Blue                                               |
| `~y~`                             | Yellow                                             |
| `~p~`                             | Purple                                             |
| `~w~` and `~s~`                   | White                                              |
| `~l~`                             | Black                                              |
| `~h~`                             | Makes the current color lighter                    |
| `~n~`                             | Starts a new line                                  |
| `~k~`                             | Stands for the name of a key, see below            |
| `~u~`, `~d~`, `~<~`, `~>~`        | Draws the up, down, left or right button           |
| `~x~`, `~o~`, `~q~`, `~t~`        | Draws the cross, circle, square or triangle button |
| `~m~`, `~a~`, `~j~`, `~v~`, `~c~` | Draws the L2, L3, R1, R2 or R3 button              |
| Anything else                     | Nothing. The token is skipped                      |

Capital letters work the same, with one exception: black is the small `l` only. `~L~` is skipped.

## Colors

| Token           | Red | Green | Blue | As hex   |
| --------------- | --- | ----- | ---- | -------- |
| `~r~`           | 180 | 25    | 29   | `B4191D` |
| `~g~`           | 54  | 104   | 44   | `36682C` |
| `~b~`           | 50  | 60    | 127  | `323C7F` |
| `~y~`           | 226 | 192   | 99   | `E2C063` |
| `~p~`           | 168 | 110   | 252  | `A86EFC` |
| `~w~` and `~s~` | 225 | 225   | 225  | `E1E1E1` |
| `~l~`           | 0   | 0     | 0    | `000000` |

A color token replaces the red, green and blue of the text from that point on. The alpha stays what the text color gave it.

### Lighter

`~h~` multiplies each of red, green and blue by 1.5, drops the fraction, and stops at 255. It works on whatever the color is at that point, including the TextDraw's own text color. Several in a row add up.

| After | `~h~`         | `~h~~h~`      | `~h~~h~~h~`   |
| ----- | ------------- | ------------- | ------------- |
| `~r~` | 255, 37, 43   | 255, 55, 64   | 255, 82, 96   |
| `~g~` | 81, 156, 66   | 121, 234, 99  | 181, 255, 148 |
| `~b~` | 75, 90, 190   | 112, 135, 255 | 168, 202, 255 |
| `~y~` | 255, 255, 148 | 255, 255, 222 | 255, 255, 255 |
| `~p~` | 252, 165, 255 | 255, 247, 255 | 255, 255, 255 |
| `~w~` | 255, 255, 255 | 255, 255, 255 | 255, 255, 255 |
| `~l~` | 0, 0, 0       | 0, 0, 0       | 0, 0, 0       |

Every color but black ends at pure white.

### Back to the color of the TextDraw

No token gives a text the color of its TextDraw again. That color is there before the first color token and nowhere after it, and `~h~` only makes it lighter.

What comes after a colored word can have its old color only where that is one a token can write: the seven of the table above, and what each comes to with `~h~`. The color a TextDraw starts with, `E1E1E1`, is `~w~`, and pure white is `~w~~h~`. A gold of the script's own is none of them.

## New line

`~n~` ends the line. What it does to line counts, and why it is best written with a space before it in right aligned text, is in [Line breaking and alignment](layout.md).

## Key names

A key token is written as two tokens: `~k~` and then the name of an action, such as `~k~~VEHICLE_ENTER_EXIT~`. Before the text is printed, the client has the game replace the pair with the name of the key the player has bound to that action.

- What is shown depends on each player's controls. The editor cannot know them, so it shows the keys the English game has from the start: `N` for `~k~~CONVERSATION_NO~` and `LALT` for `~k~~SNEAK_ABOUT~`. They are in `DEFAULT_KEY_NAMES` of the layout package.
- An action can have a button of the mouse and two keys. With mouse and keyboard the game shows the button if there is one, then the first key, then the second. From the start `PED_FIREWEAPON` shows `LMB`, and `VEHICLE_ENTER_EXIT` shows `RETURN` although `F` does the same.
- Nothing is bound to `TOGGLE_DPAD`, `SHOW_MOUSE_POINTER_TOGGLE`, `NETWORK_TALK`, `SWITCH_DEBUG_CAM_ON` and `TAKE_SCREEN_SHOT` from the start, and they show nothing.
- The game looks for a small `k`. The name has to be one of the 56 below, written in capitals and closed by a tilde.
- If the name that follows is not one of them, the game removes `~k~` and the one byte after it, and leaves the rest. For `~k~~JUMP~` the rest is `JUMP~`, with a tilde that has no partner. The font code looks for the closing tilde of a token without watching for the end of the text, so it reads on into the memory behind the text. The client checked the tildes before the replacement and does not check them again. The editor reports an unknown action name as an error.
- A text with a key token may be at most 255 bytes long. See [Validation and limits](limits.md).
- Eight of the 56 names cannot be used. The client lets a pair of tildes hold 23 bytes at most, and the name of an action stands between a pair of its own. `PED_CENTER_CAMERA_BEHIND_PLAYER`, `PED_1RST_PERSON_LOOK_LEFT`, `PED_1RST_PERSON_LOOK_RIGHT`, `PED_1RST_PERSON_LOOK_DOWN`, `VEHICLE_RADIO_STATION_UP`, `VEHICLE_RADIO_STATION_DOWN`, `SHOW_MOUSE_POINTER_TOGGLE` and `CAMERA_CHANGE_VIEW_ALL_SITUATIONS` are longer than that. The client puts `Error: unmatched tilde` in place of a text that names one of them, before the game looks for a key. A TextDraw can name the other 48.
- `~K~` with a capital is not replaced. It reaches the font code, which reads it as the L1 button.
- The client asks for the replacement when a token of the text starts with `k` or `K`. The game then replaces every `~k~` of the text, wherever the three bytes stand, also where the first of them is the tilde that closes another token. In such a text, `Go~n~k~~GO_LEFT~~` becomes `Go~n`, the name of the key and a tilde: the name is inside the new line token, which is longer than three bytes for it. It is the same with a button token. What a longer token does to a line is in [Line breaking and alignment](layout.md). The editor warns about both.
- The routine that measures a piece runs the same replacement on its own copy of the text, every time. It matches the three bytes `~k~` wherever they stand, also where the `k` is a letter between two tokens, as in `~r~k~w~`. That piece is then measured wrong: the copy has lost the `k` and the token after it, and the glyphs that follow are measured in their place. The line itself is drawn from the real text.

```text
PED_FIREWEAPON              PED_FIREWEAPON_ALT          PED_LOCK_TARGET
PED_CYCLE_WEAPON_LEFT       PED_CYCLE_WEAPON_RIGHT      PED_CYCLE_TARGET_LEFT
PED_CYCLE_TARGET_RIGHT      PED_JUMPING                 PED_SPRINT
PED_DUCK                    PED_LOOKBEHIND              PED_ANSWER_PHONE
PED_SNIPER_ZOOM_IN          PED_SNIPER_ZOOM_OUT         PED_CENTER_CAMERA_BEHIND_PLAYER
PED_1RST_PERSON_LOOK_LEFT   PED_1RST_PERSON_LOOK_RIGHT  PED_1RST_PERSON_LOOK_UP
PED_1RST_PERSON_LOOK_DOWN   SNEAK_ABOUT                 GO_LEFT
GO_RIGHT                    GO_FORWARD                  GO_BACK
VEHICLE_FIREWEAPON          VEHICLE_FIREWEAPON_ALT      VEHICLE_ENTER_EXIT
VEHICLE_STEERLEFT           VEHICLE_STEERRIGHT          VEHICLE_STEERUP
VEHICLE_STEERDOWN           VEHICLE_ACCELERATE          VEHICLE_BRAKE
VEHICLE_HANDBRAKE           VEHICLE_HORN                VEHICLE_LOOKLEFT
VEHICLE_LOOKRIGHT           VEHICLE_LOOKBEHIND          VEHICLE_MOUSELOOK
VEHICLE_RADIO_STATION_UP    VEHICLE_RADIO_STATION_DOWN  VEHICLE_TURRETLEFT
VEHICLE_TURRETRIGHT         VEHICLE_TURRETUP            VEHICLE_TURRETDOWN
CONVERSATION_YES            CONVERSATION_NO             GROUP_CONTROL_FWD
GROUP_CONTROL_BWD           TOGGLE_SUBMISSIONS          TOGGLE_DPAD
SHOW_MOUSE_POINTER_TOGGLE   CAMERA_CHANGE_VIEW_ALL_SITUATIONS
NETWORK_TALK                SWITCH_DEBUG_CAM_ON         TAKE_SCREEN_SHOT
```

## Buttons

A button token draws a small picture at the pen, in place of a glyph, and moves the pen past it.

| Property  | Value                                                                     |
| --------- | ------------------------------------------------------------------------- |
| Left edge | The pen                                                                   |
| Top       | `2 * Sy` below the top of the line                                        |
| Size      | `17 * Sy` pixels across and down                                          |
| Color     | White, with the alpha of the text                                         |
| Pen moves | `17 * Sy` pixels, plus the outline's size taken as pixels, not as units   |
| In copies | Not drawn in shadow and outline copies, but the pen moves the same        |
| Measured  | As nothing. A line with buttons is wider on screen than the game measured |

The font code draws the picture with the routine the game draws its own sprites with. The whole picture is stretched over the square, with the texture coordinates of a sprite: from `1 / 1024` to `1 + 1 / 1024`, across and down. See [Sampling](sampling.md).

That routine sets the texture and nothing else. No filter is set for a button, so its picture is read with the filter that was set last.

- While the TextDraws are drawn, that is the linear filter on a frame on which the game's own 2D pass printed any text: the font code sets it each time it draws the glyphs it has collected, and the HUD pass sets it at its start. The client sets it before every sprite as well.
- On a frame on which that pass printed nothing, it is whatever the game's drawing left, until glyphs or a sprite are drawn. That was not followed further.
- For the text that is still in the font buffer after the last TextDraw, it is the nearest filter, which the game sets after its screen fade. The buttons of that text are read from the one texel a pixel's center falls in. See [Sampling](sampling.md).

A button is drawn the moment the font code reaches it. Glyphs are collected and drawn together: each time 384 of them have been collected, and once more when the whole buffer has been gone through. So the glyphs that are emptied from the buffer together with a button, and their shadow and outline copies, are drawn over the button where they overlap it. The exception is a button that the font code reaches after 384 glyphs or more of the same emptying: the glyphs that were already drawn lie under it. See [Draw order](order.md).

On PC the game loads the pictures of only four buttons: up, down, left and right. They are the textures `up`, `down`, `left` and `right` of `models\pcbtns.txd`, which the font code loads beside its two sheets. That file was not among the ones examined for this reference, so the size of the pictures and what they hold are not given here. The other ten have no picture. The game draws a rectangle with no texture as a plain rectangle in its color, so those ten should come out as white squares. That is read from the code and was not seen.

## Tokens that do nothing

Any other first byte gives a token that is skipped. Two tildes with nothing between them are such a token too.

That is why a tilde cannot be shown in a TextDraw: every tilde opens or closes a token.

Number tokens such as `~1~` are among these. The game can fill numbers into them, but the client calls that routine in a way that does nothing.

## Braces do nothing

`{RRGGBB}`, which colors chat and dialogs, is not a token here. Neither the font code nor the client looks for a brace in a TextDraw. The braces and the six digits are drawn as glyphs.

## Tokens and line breaking

- A token after a glyph is a place where a line can break.
- Two tokens side by side at the start of a line change how the first word is treated.
- A button whose word does not fit moves to the next line with it.

All three are explained in [Line breaking and alignment](layout.md).

## A line that ends in a token

When the last thing on a line is a token, the font code prints one glyph too many. After the token it reads the byte that ends the line, which is 0, and takes it for a character. Its `id` is `(0 - 32) mod 256`, which is 224.

| Font    | What `id` 224 gives                                                                          |
| ------- | -------------------------------------------------------------------------------------------- |
| 0 and 1 | A blank, because every `id` above 155 is one. Nothing shows                                  |
| 2 and 3 | Slot 224, which the remap leaves alone. A rectangle is drawn for it, and it is off the sheet |

In fonts 2 and 3 the rectangle is at the pen, where the next glyph would have been. It is `32 * Sx` wide and `16 * Sy` high, in the color the line has at that point. Its texture coordinates lie wholly below the bottom edge of the sheet, in column 0.

What it shows depends on how the texture is read past its edge. See [Sampling](sampling.md).

- If the read is held at the edge, the rectangle repeats the last row of texels of the sheet, under slot 192. On `font2` that row is empty and nothing shows. On `font1` its first 8 texels are filled, which gives font 3 a bar about `8 * Sx` wide and `16 * Sy` high after the line.
- If the read wraps around, the rectangle shows the lower three quarters of slot 16, which holds the digit `0` of the sheet's upper font.

A line ends in a token when:

- the text ends in one, as in `~r~Hello~w~`,
- a token stands right before a `~n~`,
- the line wraps at a piece that starts with a token other than a button, because that token stays at the end of the line before it. Wrapped text with colored words does this,
- the line holds nothing but tokens.

A button token is not one of these: the font code prints nothing more after a button at the end of a line.

The shadow and outline copies of the line print the same extra glyph, in the background color.

### A line that holds nothing

A `~n~` at the very start of a text, or right after another `~n~`, makes a line with no bytes at all, as long as no color token was seen before it. With one, the line holds the token that was put back, and ends in a token. A line with no bytes is still written to the font buffer, as one entry for the line and one for each of its copies, each with nothing in it but the byte 0 that ends it.

Such an entry gets the extra glyph too, with one exception. When the font code goes through its buffer, it looks for the end of an entry at the top of its loop, which is where it starts on the first entry. From the end of one entry it goes straight into the next without that look, so the first byte of every later entry is read as a character, also when it is the 0 of an empty one. An empty entry that is the first in the buffer when the buffer is emptied prints nothing. Any other prints `id` 224. In the original machine code the look is at `0x7198D2`, and the next entry is entered at `0x71993F`.

So the empty first line of `~n~Hello` prints `id` 224 at the start of that line when text of an earlier TextDraw waits in the buffer, and also when it has a shadow or an outline of its own: the first of its entries prints nothing, and the others do. In fonts 2 and 3 that is the rectangle from below the sheet.

Both decompilations of the game have this code. What it shows was not seen, and it is listed in [Still unknown](unknowns.md).

## Colors across lines

Two things carry a color from one line of a wrapped text to the next.

**A line starts in the color the line before it ended in.** The game applies each line's color tokens to its own idea of the current color while it lines the text up, and the next line starts from there.

**The last color token is written again at the start of the next line.** When a line ends, the game takes the letter of the last color token it has seen in the text so far and puts that token back in front of the rest of the text.

For the seven plain colors the second rule changes nothing: the token sets the color the line already has.

For `~h~` it does. The line already starts in the lighter color, and the token that is put back lightens it once more. A text that wraps after `~r~~h~` gets lighter with every line:

| Line | Starts in   | After the `~h~` that was put back |
| ---- | ----------- | --------------------------------- |
| 1    | Text color  | 255, 37, 43, from `~r~~h~`        |
| 2    | 255, 37, 43 | 255, 55, 64                       |
| 3    | 255, 55, 64 | 255, 82, 96                       |

The same happens at a `~n~`.

### When the first rule is switched off

The first rule depends on a flag the font code keeps from the last time it emptied its buffer. The flag says whether the last thing drawn was a shadow or outline copy.

- When the last thing drawn was a line itself, the flag is off, and the first rule holds. That is the usual case for text with a shadow or with neither a shadow nor an outline.
- If the last entry in the buffer was a copy when the buffer was last emptied, the flag is on. That happens when the buffer fills up after one or more copies of a line were written and before the line itself. The flag stays on until the buffer is emptied with a line as its last entry. While it is on, lines do not hand their end color on. The next line starts in the color this line started in, and then gets the token that was put back.
- For an outlined line of 8 bytes or more, tokens and the space it wrapped at included, the flag is always on. Its eight copies and the line do not fit the buffer together, so the buffer is emptied after one of the copies and before the line itself. Such a line never hands its end color on.

So in outlined text the first rule is mostly off. After `~r~~h~Hello~n~World`, the second line is `~h~World`, and it starts in the text color, not in the lighter red: `World` is drawn in the text color made lighter once. With a shadow in place of the outline, it is drawn in the red made lighter twice. A third line would start in the text color again: where the lines of a text with a shadow get lighter one after the other, each further line of an outlined text is the text color made lighter once.

When the buffer is emptied can be worked out exactly. See [Draw order](order.md).

### Giving a part of a text a color

The editor colors a word by the tokens around it, and holds every other letter to the color it had. It breaks the text into lines as the game does and asks each letter for its color, since the tokens before a letter do not tell it alone.

| What follows from the rules above                                | What is written                                                                                                    |
| ---------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| A color holds up to the next token                               | The color right before the first letter of the word, and the old one right before the next letter after it         |
| A blank shows no color                                           | Nothing for blanks alone: in `one ~y~two ~w~three` the space after the word is yellow                              |
| No token leads back to the color of the TextDraw                 | The color a token can write that looks most like it, where the old one is none of those                            |
| A `~h~` goes by the color before it                              | That color again before the `~h~`, as in `~r~shop ~w~~h~now`                                                       |
| The next line starts with the last token once more               | A lighter color again on each line that a `~n~` starts: `~r~~h~one~n~~r~~h~two`                                    |
| A token before a word that does not fit stays on the line before | The nearest there is: the first word of a line that wrapped has every plain color, and only some lighter ones     |
| `~k~` is a key wherever it stands in a text with a key in it     | Nothing at all where a single `k` would stand between two tokens there                                             |

Where a letter outside of the word cannot keep its color, for either of the two reasons in the table, the editor says so before the word is colored. A lighter color that no letter of the word can have where it stands is passed by.

The distance that tells which color looks most like another is taken in Oklab. Another hue counts four times as much in it as another lightness, so a gray goes to white or to black, and not to a green that is as light as it is.

### When the rest of the text is lost

The game puts the token back by writing it at the start of a buffer of its own, the one of 256 bytes below, with the byte 0 that ends a text right after it, and then appending the rest of the text. From the second time on, the text it works on is that same buffer. If the rest then starts right after the token, 3 bytes in, the byte 0 has just been written over its first byte: the rest is empty, nothing is appended, and the text ends there. In the original machine code the byte is written at `0x71A42C`, and the first byte of the rest is read after that, at `0x71A458`.

A line ends 3 bytes into the buffer in one case: a button stands right after the token that was put back, and the piece after the button is too wide for a line of its own. The two tokens side by side clear `first`, the piece does not fit, the line ends with nothing but the token on it, and the cursor steps back to the button. The token is put back again, and this time the rest is lost. One more line follows, which holds the token and nothing else.

```text
~r~A ~u~BB        with a limit that BB does not fit in, even alone

line 1    ~r~A
line 2    ~r~     nothing but the token
line 3    ~r~     the same, and the text ends here
```

The button, the piece and all the text after them are never drawn, and the box is three lines high. If the piece fits on a line of its own, nothing is lost. See [Line breaking and alignment](layout.md) for `first` and for the button that moves to the next line. This was not seen, and it is listed in [Still unknown](unknowns.md).

## The 256 byte hazard

When a line ends and a color token has been seen, the game builds the rest of the text, with the token in front, in a buffer of 256 bytes. It does not check the length.

If more than 252 bytes of text are left at that point, the game writes past the buffer. That corrupts its memory and can crash it.

```text
hazard: the text has a color token,
        and at the first line end after that token more than 252 bytes remain
```

What remains is counted from after the `~n~` for a forced break. For a wrap it is counted from the piece that did not fit, without the token that piece starts with, unless that token is a button. Only the first line end after the token matters, because less text remains at every later one.

The documentation puts this as color codes beyond the 255th character. The rule above is what the code does. The editor reports it as an error.

## How this is known

| Rule                                                           | Known from   | Where                                                                                                                                                           |
| -------------------------------------------------------------- | ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Only the first byte counts, capitals work, `l` is small only   | source       | `gta-m` `font.cpp` (`ParseToken`); `gta-r` `Font.cpp`                                                                                                           |
| The color values                                               | source, game | `gta-m` `hud_colour.cpp`; `gta-r` `HudColours.cpp`. Cross-checked with `sa-map-studio`. All but black were seen, blue only after `~h~`: [pictures](pictures.md) |
| Colors keep the alpha                                          | source       | `gta-m` `font.cpp` (`ParseToken`)                                                                                                                               |
| `~h~` is times 1.5, capped at 255                              | source, game | `gta-m` `font.cpp` (`ParseToken`), `font.h`. Seen once after `~g~` and after `~b~`: [pictures](pictures.md)                                                     |
| The lighter table                                              | derived      | Computed from the rule. `omp-docs` `gametextstyles.md` shows the same stacking                                                                                  |
| Tokens are kept in the text and a key token becomes a key name | source, game | `samp-r3` `CTextDraw.cpp`; `gta-m` `messages.cpp`; `libsamp` trace of the original client                                                                       |
| How an unknown action name is handled, and `~K~`               | derived      | From `gta-m` `messages.cpp` and `font.cpp`. Not seen in game                                                                                                    |
| The name of a key can land inside another token                | derived      | From `gta-m` `messages.cpp` and `samp-r3` `CTextDraw.cpp` (`SetText`). Not seen in game                                                                         |
| The action names                                               | source       | `gta-m` `ControllerConfig.cpp`                                                                                                                                  |
| Which key a token shows, and the keys from the start           | source       | `gta-m` `ControllerConfig.cpp`. The names of the keys are those of the English texts of the game                                                                |
| Eight of the names are too long for a pair of tildes           | derived      | From the row above and the 23 bytes of [Validation and limits](limits.md). Not seen in game                                                                     |
| The measuring routine replaces key tokens in its copy          | source       | `gta-m` `font.cpp` (`GetStringWidth`), `messages.cpp`                                                                                                           |
| A letter `k` between two tokens is measured wrong              | derived      | From the row above. Not seen in game                                                                                                                            |
| Button size, place, color and pen move                         | source       | `gta-m` `font.cpp` (`PrintChar`, `RenderFontBuffer`)                                                                                                            |
| A button's picture has the texture coordinates of a sprite     | source       | `gta-m` `font.cpp` (`PrintChar`), `sprite2d.cpp` (`Draw`, `SetVertices`)                                                                                        |
| No filter is set for a button                                  | source       | `gta-m` `sprite2d.cpp` (`Draw`, `SetRenderState`, `RenderVertexBuffer`), `hud.cpp` (`Draw`)                                                                     |
| The filter a button is read with on each kind of frame         | derived      | From the row above and `gta-m` `Main.cpp` (`Render2dStuff`). Not seen in game                                                                                   |
| The buttons of the text left at the end are read nearest       | derived      | From `gta-m` `hud.cpp` (`DrawAfterFade`) and the rows above. Not seen in game                                                                                   |
| A button is drawn at once, glyphs 384 at a time and at the end | source       | `gta-m` `font.cpp` (`PrintChar`), `sprite2d.cpp` (`Draw`, `AddToBuffer`), `Sprite.h`                                                                            |
| Only four button pictures are loaded on PC                     | source       | `gta-m` `Init_overlay.cpp` (`CFont::Initialise`), `font.cpp` (`Shutdown`); `gta-r` `Font.cpp`                                                                   |
| The file the four pictures come from, and their names          | source       | `gta-m` `Init_overlay.cpp` (`CFont::Initialise`); `gta-r` `Font.cpp`. The file was not read                                                                     |
| The other buttons are white squares                            | derived      | From `gta-m` `sprite2d.cpp`. Not seen in game                                                                                                                   |
| Unknown tokens are skipped, a tilde cannot be shown            | source       | `gta-m` `font.cpp` (`ParseToken`)                                                                                                                               |
| Numbers are never filled in                                    | source       | `samp-dashr` `saco/game/font.cpp`; `samp-r3` `FontMenuPad.cpp`                                                                                                  |
| Braces are not parsed                                          | source       | `gta-m` `font.cpp`; `samp-r3` `CTextDraw.cpp` (`SetText`)                                                                                                       |
| One more glyph after a token that ends a line                  | source       | `gta-m` `font.cpp` (`RenderFontBuffer`, `PrintChar`); `gta-r` `Font.cpp` has the same                                                                           |
| An entry with no bytes prints it too, unless it is the first   | source       | `gta-m` `font.cpp` (`RenderFontBuffer`) and its original machine code. Not seen in game                                                                         |
| What that glyph would show on each sheet                       | derived      | From the row above and `stock` `models/fonts.txd`, decoded. Not seen in game                                                                                    |
| A line starts in the color the last one ended in               | source       | `gta-m` `font.cpp` (`RenderString`). Not seen in game                                                                                                           |
| The last color token is put back                               | source       | `gta-m` `font.cpp` (`ProcessCurrentString`)                                                                                                                     |
| The rest is lost when it starts right after that token         | source       | `gta-m` `font.cpp` (`ProcessCurrentString`) and its original machine code. Not seen in game                                                                     |
| A button before a piece too wide for a line loses the rest     | derived      | From the row above and the loop of [Line breaking and alignment](layout.md). Not seen in game                                                                   |
| The flag that switches the first rule off                      | source       | `gta-m` `font.cpp` (`RenderString`, `RenderFontBuffer`). Not seen in game                                                                                       |
| An outlined line of 8 bytes or more always switches it off     | derived      | From the row above and the two tests of [Draw order](order.md). Not seen in game                                                                                |
| The 256 byte buffer and the unchecked copy                     | source       | `gta-m` `font.cpp` (`ProcessCurrentString`). `gta-r` has a checked copy, which is its own fix                                                                   |
| The crash                                                      | derived      | From the row above. `omp-docs` `limits.md` warns of a crash in other words                                                                                      |
| What the editor writes to color a part of a text               | derived      | From the colors and the lines above. Held to the layout by random texts                                                                                         |

The keys in the last column are listed in [Sources](sources.md).
