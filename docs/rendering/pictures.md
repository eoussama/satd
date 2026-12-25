# What pictures of the game show

Part of [How the game draws a TextDraw](../rendering.md).

The other parts were read in code. Code says what the game is told to do, not what comes out on a screen. This part holds them to the screen: to pictures of the running game whose TextDraws are known to the last value, since the scripts that made them are published beside them.

The same TextDraws were laid out and painted by the editor's own packages, from the stock font files, and laid over the pictures. No difference was found that the picture itself does not account for. On the pictures that lost nothing when they were saved, every pixel of every text, box and flat sprite is within 3 of 255 of the game's.

None of the pictures is in this repository. Each can be looked at where it was published.

## The pictures

| Key         | Pictures                                                                                                            | Client                                                             | Screen       |
| ----------- | ------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------ | ------------ |
| `nexquery`  | `img/git/editor.png`, `editor-tr.png` and `sbrowser.png`                                                            | SA-MP. The script takes 0.3.7 and 0.3.DL, and nothing says which   | 1600 by 900  |
| `pb-plus`   | `images/ring_bars_example.png`, `circle_bars_example.png`, `retangular_bars_example.png` and `all_bars_example.png` | SA-MP on an open.mp server. Nothing says which build               | 1920 by 1080 |
| `wild-west` | `screenshots/02-select.jpg` and on to `11-horse.jpg`                                                                | SA-MP 0.3.DL-R1 with open.mp's modification, by its own first line | 1920 by 1080 |
| `samp-r4`   | `docs/img/gallery/ui-textdraws.jpg`, `ui-select.jpg`, `ui-sprite.jpg` and `ui-spritesel.jpg`                        | Not SA-MP's own: a client written anew, in the original game       | 1280 by 720  |

The keys are listed in [Sources](sources.md).

The client of `samp-r4` asks the game's own font code and sprite routine for what it draws. The project logged the Direct3D calls of both clients for these very TextDraws, and its notes say that the boxes, the glyphs, their places and their colors are the same in the two logs. The logs are not published, so that is taken on its word. What a client decides by itself, such as the hover color, these pictures show of that client and not of SA-MP's. The notes give two rectangles of the original client on a screen of 1280 by 720: a sprite at (500, 20) of 100 by 60 is drawn from (1000, 32.1) to (1200, 128.6), and a preview at (300, 200) of 100 by 100 from (600, 321.4) to (800, 482.1).

### What was done to them

A picture that was scaled or squeezed is no evidence of a pixel until it is known how. Each was settled from the picture itself.

| Key         | The file                                                                                                                                                               | How that is known                                                                                                          |
| ----------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| `nexquery`  | PNG, as the screen had it. `sbrowser.png` is cut out of the screen from the pixel (328, 202)                                                                           | Edges of boxes and sprites go from one color to the other from one pixel to the next, where a screen of that size has them |
| `pb-plus`   | PNG, as the screen had it, without the last column and the last row of the screen                                                                                      | The same                                                                                                                   |
| `wild-west` | JPEG of quality 88, not scaled. Taken with antialiasing on. Five of the ten, 04, 05, 07, 08 and 09, are brighter than the game drew them, by one curve for every color | The edges are at the places a screen of 1920 by 1080 gives, and smoothed there and nowhere else                            |
| `samp-r4`   | Scaled to 640 by 360 with a Lanczos filter, then JPEG of quality 78                                                                                                    | A red sprite painted, scaled and saved that way comes out the same as the picture, byte for byte                           |

## How they were compared

- The TextDraws were laid out and painted at the size of the screen, by `@satd/layout` and `@satd/raster`, from the stock `fonts.dat` and `fonts.txd`.
- What was done to the picture was done to the result: the scaling, the curve of brightness, the JPEG.
- The two were compared over the rectangle of each text. How far off they are is the root of the mean square of the difference, in steps of 255.
- Then everything was moved, by parts of a pixel, across and down, to see where the two agree best.

Every comparison was made twice: with the centers of pixels at whole coordinates, as Direct3D 9 is said to have them, and with the centers at halves. See [Sampling](sampling.md#half-a-pixel).

## What was compared

| Picture                                  | TextDraws                                                                                                                                                | Off by, centers at whole coordinates                                                   | Off by, centers at halves |
| ---------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------- | ------------------------- |
| `editor.png`                             | 15 texts: the four fonts, left, center and right, proportional on and off, a shadow of -1, outlines of 1, 2 and 5                                        | 0.3 to 0.5. No pixel by more than 2                                                    | 14 to 35                  |
| `editor-tr.png`                          | The same with other words. Where six of them stand across the screen is not in the script: each agrees at one place, which is a half unit or a whole one | 0.2 to 0.4. No pixel by more than 2                                                    | 14 to 35                  |
| `editor.png`                             | A flat sprite with an alpha of 80                                                                                                                        | 0                                                                                      | 4.2                       |
| `editor.png`                             | All 24 sprites of a toolbar, from a file that is published with the script                                                                               | 0.6 to 1.2. No pixel by more than 6                                                    | 9 to 39                   |
| `sbrowser.png`                           | All 33 TextDraws of a panel: 3 flat sprites, 12 stock sprites of 128 by 128 texels, 5 small ones and 13 texts                                            | 0.4 over the whole picture. No pixel by more than 6, and none of a text by more than 2 | 20                        |
| The four pictures of `pb-plus`           | The 11 words of a bar of buttons in font 2, a line of 122 characters with 15 color tokens, two stacks of one character a line                            | 0.1 to 0.6. No pixel by more than 3                                                    | 20 and more               |
| `02`, `06`, `10` and `11` of `wild-west` | 36 texts on plain panels: fonts 1 and 2, left, center and right, with the default shadow and without                                                     | 0.4 to 1.4                                                                             | 14 to 50                  |
| `04`, `07` and `08` of `wild-west`       | 38 more, 7 captions that wrap among them                                                                                                                 | 1.6 to 2.7                                                                             | 9 to 65                   |
| `11-horse.jpg`                           | Four stock sprites of 16 by 16 texels, drawn 45 by 36 pixels large                                                                                       | 0.8 to 1                                                                               | 7 to 20                   |
| The four pictures of `samp-r4`           | A text of font 1 in a box, over a sky and a hangar                                                                                                       | 2.5                                                                                    | 18.7                      |
| The four pictures of `samp-r4`           | A centered text of font 2 in a box, over a player who moves a little from picture to picture                                                             | 4.8 to 5.9                                                                             | 30                        |
| `ui-spritesel.jpg`                       | A flat sprite under the cursor                                                                                                                           | 0                                                                                      | 8.4                       |

The two rows of `wild-west` leave out 27 texts that have something behind or beside them which the scripts do not give: the world, a model or an icon. What is behind them makes them off by 3 to 35. They agree best within a tenth of a pixel of the place ours have.

Where the best place is:

- On `editor.png`, at 0. Moving everything by 0.005 of a pixel, on either axis, already agrees less.
- On `wild-west`, within 0.02 of a pixel of 0 for every text on a plain panel, but for a single small letter, at 0.03.
- On `samp-r4`, within 0.015 of a pixel of 0 for the letters of both texts.

The steps that are left on the lossless pictures lie as often above as below. They are how a graphics card rounds, and for a compressed texture how it mixes the colors of a block.

## What the pictures settle

| Rule                                                                                               | Where it is shown                                                                                                                                                                                                                                                                             |
| -------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [Positions, scales and the glyph rectangle](text.md), and the widths of the stock `fonts.dat`      | Every text compared, on screens of three sizes                                                                                                                                                                                                                                                |
| The four fonts, their sheets and their remap                                                       | `editor.png`                                                                                                                                                                                                                                                                                  |
| Proportional off: every byte moves the pen by the fixed width                                      | `editor.png`, in font 1                                                                                                                                                                                                                                                                       |
| [Left, centered and right aligned lines](layout.md), the outline counted in their width            | `editor.png`                                                                                                                                                                                                                                                                                  |
| Lines wrap at `sizeX`, and at `~n~`, one pitch apart                                               | `04-shop.jpg`: twelve captions of two and three lines, none with a `~n~` in the script, break where the loop breaks them. The widest line that fits ends 1.7 pixels short of the limit, and the narrowest that does not would end 5 past it. The bars of `pb-plus`: four lines ended by `~n~` |
| [The box](box.md) and its 4 pixels, at any resolution                                              | Every box compared                                                                                                                                                                                                                                                                            |
| The box of right aligned text starts at the left edge of the screen, whatever the text size        | `04-shop.jpg`: `PAGE: 1/3` at `x = 501.5` with a text size of (501, 0) has a black box from column 0 to column 1508                                                                                                                                                                           |
| A box whose `sizeX` is left of its `x` is drawn                                                    | `02-select.jpg`, and every other panel of `wild-west`: its scripts give their boxes that way round                                                                                                                                                                                            |
| A letter size of 0 across draws no letters. One below 0 down makes the box thinner than 8 pixels   | The panels of `wild-west`, whose texts are not seen, and the lines in them, which are boxes with a letter size of -0.22 to -0.28 down                                                                                                                                                         |
| A glyph that starts left of the screen is dropped whole                                            | `10-hunting.jpg`: `Nekoti Rock South`, centered at `x = 70`, shows without its `N`, though more than half of the letter would lie on the screen                                                                                                                                               |
| [One shadow copy, eight outline copies](outline-shadow.md), and where a negative shadow goes       | `editor.png`: a shadow of -1 is one unit to the left and up. An outline of 5 shows its eight copies apart                                                                                                                                                                                     |
| The line keeps its own alpha when the background color has another                                 | `editor.png`: opaque letters over copies with an alpha of 150. `wild-west`: letters with an alpha of 170 and of 255 over a shadow with one of 51                                                                                                                                              |
| `font1` never reaches full alpha                                                                   | `editor.png`: the inside of a white letter of fonts 1 and 3 is 221 on its black outline                                                                                                                                                                                                       |
| [The colors of `~w~`, `~y~`, `~p~`, `~g~~h~` and `~b~~h~`](tokens.md)                              | The pictures of `pb-plus`. `~g~` and `~w~` in those of `samp-r4`, `~r~` in `07-blackjack.jpg`                                                                                                                                                                                                 |
| Cells that do not hold their character                                                             | The parentheses of font 2 are square in `wild-west`                                                                                                                                                                                                                                           |
| [The rectangle of a sprite](sprites.md) and of a preview, and the tint                             | Every sprite compared                                                                                                                                                                                                                                                                         |
| [A sprite is read with the linear filter, shifted by 1/1024](sampling.md)                          | `sbrowser.png`: without the shift the cards would be off by 6.9 in place of 0.5                                                                                                                                                                                                               |
| A sprite whose texture is not flagged as having alpha is blended by its tint while the state is on | The flat sprite of `editor.png`, the panel of `sbrowser.png`, the bars of `pb-plus`                                                                                                                                                                                                           |
| A sprite whose texture is flagged as having alpha is blended after a box too                       | `11-horse.jpg`: the first icon follows four boxes, with no text emptied in between. Drawn solid it would be off by 4.3 in place of 0.9                                                                                                                                                        |
| Glyphs are read with the linear filter, and the read is held at the edge of the sheet              | `sbrowser.png`: the `p` and the `P` of font 1 are in the first column of the sheet. On the 22 pixels that tell, the picture is off by 0.4 from a read that is held and by 14 from one that wraps around. The faint column of the `0` in `wild-west` tells the same                            |
| [Text lies over the box of a later TextDraw](order.md)                                             | `04-shop.jpg`: `GENERAL STORE` is created before `PAGE: 1/3`, whose opaque black box covers it. The words show                                                                                                                                                                                |
| 0.3.DL-R1 with open.mp's modification draws by the rules read in 0.3.7                             | All of `wild-west`                                                                                                                                                                                                                                                                            |

What the previews of a skin and of a vehicle show is in [The models a preview draws](../models.md#what-pictures-settled).

## Where a pixel's center is

At whole coordinates. No picture leaves room for the other reading. They come from four people and their machines, one of which draws Direct3D 9 through Vulkan.

It shows in the edges and in the letters. The box of `editor.png` runs from 528.37 to 563.49 down the screen. It covers rows 529 to 563, where centers at halves would give 528 to 562. The letters settle it to a hundredth of a pixel, and tell more: a word that starts on a whole pixel, as those at `x = 80` do on a screen 1600 wide, has a first column of pixels that lies right on the edge of its glyph. The `F` of font 3 has ink there, and the column is drawn.

## With antialiasing on

The pictures of `wild-west` were taken with antialiasing on, and the edges of its boxes are smoothed.

The edges of the panel of `11-horse.jpg` are what four samples a pixel give, a quarter of a pixel apart, with the center of the pixel at a whole coordinate: to within 1 of 255 on all four sides. With centers at halves they would be off by 18. The samples are put together as light and not as numbers, with a gamma of 2.2, so a pixel that a bright box covers by half is brighter than halfway between the two colors. That last step is the graphics card's own, and another card may leave it out.

So a player with antialiasing on sees an edge that falls inside a pixel as a pixel in between, where the editor shows it hard, as it is with antialiasing off.

Letters come out the same with it on as with it off, because nearly every glyph ends inside its rectangle. The `0` of font 2 does not: its ink starts at the left edge of its cell. A `0` whose pen stands at 1835.25 gets a faint column more, at 1835, a quarter of which its rectangle covers. That is seen in five texts of `wild-west` that hold one, and it is why they are left out of the count above.

## What the pictures cannot tell

- How high a box of more than one line is. Every box that can be seen has one line.
- Where a line stands that is not the last one, in right aligned text and in centered text that wraps. The centered lines that were seen were ended by `~n~`.
- Anything that goes by the order in which the game empties its font buffer, beyond the one case above.
- Which byte draws a degree sign in font 1. One stands in the status line of `pb-plus`, where a vertical bar would give it by the sheet, but the script published since has a hyphen in its place.
- What color SA-MP's own client gives a sprite under the cursor. The one that was seen is in a picture of `samp-r4`.
- What the HUD had left set, beyond the read at the edge of a texture and the blending that was on.

What is still open is in [Still unknown](unknowns.md).

## How this is known

| Rule                                                              | Known from | Where                                                                                                                                                                              |
| ----------------------------------------------------------------- | ---------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Everything in the tables above                                    | game       | The pictures named there, compared for this reference                                                                                                                              |
| The values of the TextDraws of `nexquery`                         | source     | Its `scriptfiles/export/TestAll.txt`, `gamemodes/kutuphane/hud/fonksiyonlar.pwn`, `sprite-browser.pwn` and `renkler.pwn`. The words of `editor-tr.png` were read off it            |
| The values of the TextDraws of `pb-plus`                          | source     | Its `filterscripts/FS_ProgressBarEditor.pwn`, `ProgressBar.inc` and `All_Bars_Examples.pbp`                                                                                        |
| The values of the TextDraws of `wild-west`                        | source     | Its `gamemodes/modules/`: `gui/gui-hud.pwn`, `gui/gui-picker.pwn`, `account/account-select.pwn`, `posse/posse-poster-gui.pwn`, `games/blackjack/blackjack-main.pwn`, `world/zones` |
| The values of the TextDraws of `samp-r4`                          | source     | Its `tools/diff/visual-scenario.sh` and `tools/e2e/probe/m8afs.pwn`                                                                                                                |
| Both clients make the same calls for them, and the two rectangles | game       | `samp-r4` `docs/phase3/m8a-notes.md`, which reports Direct3D call logs of the original client. The logs themselves were not seen                                                   |
| Four samples and a gamma of 2.2                                   | derived    | The model that agrees with the picture, among those with one, four and eight samples, with and without the gamma                                                                   |

The keys in the last column are listed in [Sources](sources.md).
