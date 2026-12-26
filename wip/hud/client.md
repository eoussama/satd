# What the SA-MP 0.3.7 client puts on the screen: the checked rules

Pixels of a screen of `W` by `H`. A rectangle is left, top, right, bottom; the right and bottom edges are not part of it. `trunc` cuts toward zero, `//` is whole division. `final.py` beside this file prints every rectangle for a `W` and `H`; `--table` gives all the editor's screens; `--check` holds it to 53 measured values, and all hold.

This replaces `../client/client.md` where the two differ. The differences are listed at the end.

## The short of it

- Nothing here is stretched. Every part has a size in pixels. Font sizes follow the **width** of the screen, with steps at 1024, 1400 and 1600.
- All of it lies over every TextDraw.
- Always on the screen: the chat. Always, but only with other players near: names and bars. The list of kills only when a script sends kills. The rest comes with a key or a script.
- The client also moves one part of the game's own HUD, the **map**, on every screen of 16:10 and wider. See the end.

## The font

Arial, weight 700. The client asks for a cell; Windows picks the letters by a table inside the font. That table and the font's own advances were read from Microsoft's free core font package (Arial Bold 2.82), and 71 whole lines of chat and dialogs in lossless pictures then end on the exact pixel.

| Cell | Letters, px per em | Line | Ascent | Capital | x | Under the baseline |
| --- | --- | --- | --- | --- | --- | --- |
| 12 | 10, hard edges | 12 | 10 | 7 | 5 | 2 |
| 14 | 11 | 14 | 11 | 8 | 6 | 2 |
| 16 | 13 | 16 | 13 | 10 | 7 | 3 |
| 18 | 15 | 18 | 14 | 11 | 8 | 3 |
| 20 | 17 | **19** | 15 | 12 | 9 | 3 |
| 22 | 19 | 22 | 18 | 14 | 11 | 4 |
| 24 | **20** | 24 | 19 | 15 | 11 | 4 |
| 26, 28, 30, 32 | 22, 23, 25, 27 | 26, 27, 30, 32 | 21, 22, 24, 25 | 16, 17, 18, 20 | 12, 12, 14, 15 | 4, 5, 5, 5 |

`$` is one row higher than a capital. `@` and `|` can reach one row lower than a p.

| Font | Cell | For |
| --- | --- | --- |
| main | `W < 1024` 14, `< 1400` 16, `< 1600` 18, else 20; plus `2 * fontsize` | chat, F5, height of a dialog's title |
| small | main - 2 | names, labels, bubbles, dialog text, table headers, texts of the player list, radio line |
| kills | 12 below 1024, else 14; plus `2 * fontsize`, never less than 12 or 14 | list of kills |
| gui 0, gui 1 | 20 and 18, plus `2 * fontsize`, on every screen | buttons and the typing line; titles and rows of lists |

### Drawing it without Arial

1. Liberation Sans Bold or Arimo Bold at the px per em of the table. The widths are the same.
2. Every letter at a whole x. Advance = `round(units * em / 2048)` plus the corrections in `HINTED` of `final.py`.
3. **Kerning is on.** `trunc(kern * em / 2048)` from the font's `kern` table. Liberation Sans Bold has the same 93 ASCII pairs with the same values. It moves letters by a pixel in pairs like `Yo`, `Ta`, `To`, `AV`, `P,` from 15 px per em on.
4. **Letters are heavier than plain coverage.** A pixel covered by `k` sixteenths gets alpha 0 77 104 124 140 154 167 178 189 199 208 217 225 233 240 248 255 (`k` = 0 to 16), which is `255 * (k/16)^(1/2.33)`. Steps 2 to 16 were read off the pictures.
5. Letters of 10 px per em (the small font below 1024 wide) have hard edges: black or full, no smoothing. A picture at 800 by 600 matches with no difference at all.

## The chat

```text
h        line of the main font: 14, 16, 18, 19
top(k)   10 + k * (h + 1)     k = 0 .. page - 1, newest at the bottom
pen      x = 45
```

| Screen | Letters | Step | Outline | Ink of ten lines (one line of 72 characters) |
| --- | --- | --- | --- | --- |
| 640x480, 800x600 | 11 | 15 | 1 | 45, 12, 449, 159 |
| 1024x768, 1280x720, 1280x800 | 13 | 17 | 1 | 45, 12, 506, 180 |
| 1366x768 | 13 | 17 | 2 | 44, 11, 507, 181 |
| 1440x900 | 15 | 19 | 2 | 44, 11, 558, 200 |
| 1680 wide and up | 17 | 20 | 2 | 44, 11, 620, 210 |

- `page` is 10; `/pagesize` 10 to 20. Empty rows keep their place. No box, no fading, no wrap by width.
- A script's message is one line of up to 144 characters. A player's message breaks after 72, at the last space if that is at most 12 back.
- A player's line is `Name:` in his color, then white text 5 pixels after the name. A line a script writes has a space there, 4 pixels at 13 px per em.
- `/timestamp`: `[HH:MM:SS]` at 45, the rest from 100, 108, 116 or 128 (letters of 11, 13, 15, 17).
- **Outline**, only in the first mode of F7. `W <= 1280`: black copies at (0,-1) (0,1) (-1,0) (1,0). `W > 1280`: at (0,-2) (-1,-1) (1,-1) (0,2) (-1,1) (1,1) (-2,0) (2,0).
- **Blending.** With `a` the alpha of each copy at a pixel, the text's own included: `A = min(1, sum of a * a)`, and the pixel is `color * a_text * A + behind * (1 - A)`. 2,070 edge pixels in three sizes: off by 0.003 to 0.009.
- F7: outline and text; text alone; nothing, with the HUD and the map gone too; then the first again.
- Not shown with the pause menu, the player list, F5 or F10.

**Scroll bar**, only while one types or has scrolled up: x 10 to 30, y 40 to `40 + (h+1)*page - 60`. Arrows 20 high at both ends. Thumb `max(8, track * page // 99)` high in B92228.

**Typing line** (T, F6): `40, 10 + (page+1)*(h+1)`, `min(800, trunc(0.6*W))` wide, 44 high. The outermost row is a faint edge, the second is white. Text from 9 inside, cell 20. Cursor 2 wide, 969696, no blinking.

## The list of kills

```text
nick   width of LONGESTNICKNICK_NICKNICK in the kills font     156, below 1024 wide 150
icon   35 by 27, below 1024 wide 32 by 24
left   min(trunc(0.75 * W), W - 2 * nick - icon)
row k  trunc(0.3 * H) + k * (icon height + 5)                  k = 0 .. 4, newest at 4
```

- The killer's name ends at `left + nick`. The icon stands 3 further and 5 higher. The victim's name starts at the icon's right edge.
- The black rounded square is smaller than the icon's box: 22 by 24, at +5, +2 in it.
- 47 pictures at 1024x768, 1366x768, 1440x900 and 1920x1080 have the square at exactly this place, and none has it where 168 for `nick` would put it.
- Below 1024 wide the numbers come from the fonts' own tables, not from a picture of 0.3.7.

## Over a player

`X`, `Y`: the point the head falls on, raised by `0.2 + 0.0475 * distance`, truncated.

- Name `Name (id)`: small font, left `X - w // 2`, bottom of the line `Y + 17`, outline 1.
- Bar: black `X-20 .. X+21` by `Y+18 .. Y+24`; inside 4B0B14, health B92228, `health * 0.3846154` wide. With armour the health bar is 8 lower and the armour bar (282828, C8C8C8) takes its place.
- Measured at 1366x768 and 1920x1080: exact. Clients of 2009 and one later old one had the name 3 to 5 pixels higher. That is not 0.3.7.
- 3D labels: small font, centered on the point, first line starting at it. Outline only when the color is opaque. Bubbles the same, always with outline, wrapped at 36 characters.

## The rest

The rules of `../client/client.md` for the player list, dialogs, class buttons, F5, the radio line and `CreateMenu` were derived again from `resamp`, `samp-r4` and `gta-r` and hold. With the font's own table the heights below 1024 wide are now certain too. `final.py` has them.

## The map, which the client moves

`/hudscalefix` is **on unless the player turns it off**, in R3, R4 and R5. For `W / H >= 1.6` one unit of the map becomes `0.00222 * H` across and `0.00242 * H` down, and the map 96 by 82 units instead of 94 by 76. On 4:3 nothing changes.

| Client | 640x480 | 1280x800 | 1920x1080, 2560x1080 | 3840x2160 |
| --- | --- | --- | --- | --- |
| R1, R2, or the fix off | 36.7, 364.9, 137.3, 453.7 | 73.3, 608.1, 274.7, 756.2 | 110.0, 821.0, 412.0, 1020.8 (2560: 146.7 to 549.3) | 220.0, 1641.9, 824.0, 2041.7 |
| **R3, R4, R5** | the same as above | 65.1, 592.0, 247.4, 764.0 | 87.9, 799.3, 334.0, 1031.4 | 175.9, 1598.5, 668.1, 2062.9 |
| 0.3.DL-R1 | the same as above | 65.1, 592.0, 243.9, 752.5 | 87.9, 799.2, 329.3, 1015.8 | 175.8, 1598.3, 658.6, 2031.7 |

Outer edge of the black ring. The picture `2323fd39` (1920x1080) was filed as "follows none of the three rules, some other mod". It is the R3 to R5 row, to 0.3 of a pixel, and the first picture that shows it. `5df00e81` has the same shape. Bars, money, stars, weapon and clock are not moved.

A widescreen fix moves none of the client's own parts by the code. That was not seen in a picture.

## What was corrected

1. List of kills: `nick` is 156, not 168. The names' edges and the icon stood 12 pixels too far left from 1024 to 1366 wide, 1 too far right at 1440, and 12 too far right from 1484 wide on. The "12 pixels" of the 2016 pictures were the right place.
2. Kerning exists.
3. Letters of the edges are heavier than coverage.
4. Cell 24 is 20 px per em, not 21.
5. Cells 10, 12 and 26 to 32 are known from the font.
6. 57 more advances of ASCII characters at 11 to 19 px per em, mostly capitals.
7. Ten lines of chat end at y 210 from 1600 wide on, 211 only with `@` or `|` in the last line.
8. The name over a player is measured now.

## Still open

- The smoothing of the small font below 1024 wide was seen in a client of 2009, not in 0.3.7. Its size is certain.
- The player list, F5, the radio line, the download window and `CreateMenu` were not found in any of 969 pictures. The list rests on code of three clients and on `samp-r4`'s log of the original at 1920x1080.
- `fontsize` 3 to 5 was never seen; the sizes come from the font's table.
- No picture of the chat at 21:9 or 3840 wide without other changes. The code has no step above 1600.
- A computer without Arial, such as Linux under Wine: a line of 20 from 1600 wide on, so a step of 21.

## Where from

`samp-r3` CFonts, CChat, CDeathWindow, PlayerTags, CDialog, CGameFrame; `samp-r4` ui-rendering.md and trace-notes.md; `samp-dashr` main, deathwindow, game/hooks; `resamp` GUI; `gta-r` and `gta-m` MenuSystem. Font: `arial32.exe` of the corefonts project on SourceForge, SHA-256 `85297a4d146e9c87ac6f74822734bdee5f4b2a722d7eaa584b7f2cbf76f478f6`, read as data, tables VDMX, hdmx, kern, gasp; not kept.

Pictures: `DevD4v3/Capture-The-Flag`, `Kingvornex/ACNR-OPENMP`, `Axiania/Asiania-RPG`, `wildangelcult/samp-hack` (`2e6dc40a`, 1920x1080, all five kills), `Drizzyz/Betting-System` (`b2328e84`, name tag at 1920x1080), `FAHMIWIRP/SA-MP-STORE` (`2fa819ea`, name tag with armour at 1366x768), `Sreyas-Sreelal/samp-ai-chatbot`, `Walter-Correa/SampVoice-Plus` (`2323fd39`), `Just-Archives/team.sa-mp.com` (`f3e40f1a`, 800x600, 0.3-RC3).
