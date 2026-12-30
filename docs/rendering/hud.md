# The HUD and the chat

Part of [How the game draws a TextDraw](../rendering.md).

What the game and SA-MP show over a screen besides the TextDraws: the map, the bars, the money, the weapon, the clock and the wanted stars of the game, and the chat and the list of kills of the client. A TextDraw is laid out around them, so the editor can show each where it is in the game.

## In short

- The HUD of the game is stretched like a TextDraw: `sx` across and `sy` down, on every shape of screen.
- The map is the one part that is not, in the later clients: from SA-MP 0.3.7-R3 on it keeps its shape on a screen of 16:10 or wider.
- Nothing of the client is stretched. Its parts have a size in pixels, and its letters go by the width of the screen in four steps.
- Nothing moves when another part goes on or off.
- Every TextDraw lies over the HUD, and the client's own parts lie over every TextDraw. See [Draw order](order.md).

A place here is in pixels from the top left corner, with the center of a pixel at a whole number, as in [Sampling](sampling.md): a rectangle from `a` to `b` paints the pixels from `ceil(a)` to `ceil(b) - 1`. `trunc` drops a fraction. In the parts of the client every number is whole, and the right and the bottom edge are not part of a rectangle.

## The map

`mx` and `my` are the pixels of one unit of the map.

| Client                                                         | Screen          | `mx`          | `my`          | Units    |
| -------------------------------------------------------------- | --------------- | ------------- | ------------- | -------- |
| 0.3.7-R3, R4 and R5                                            | `W / H >= 1.6`  | `0.00222 * H` | `0.00242 * H` | 96 by 82 |
| 0.3.DL                                                         | `W / H >= 1.6`  | `0.00222 * H` | `0.00242 * H` | 94 by 76 |
| Any                                                            | `W / H < 1.6`   | `sx`          | `sy`          | 94 by 76 |
| The game alone, 0.3.7-R1 and R2, any with `/hudscalefix` off   | Any             | `sx`          | `sy`          | 94 by 76 |

A screen of 16:10 is exactly 1.6 and counts as wide. `/hudscalefix` is on unless the player turns it off.

```text
left = 40 * mx                 right  = left + width * mx
top  = H - 104 * my            bottom = top + height * my
```

What lies over it, in the order it is drawn:

| Part                       | Where                                                                                                                                                               | Made of             |
| -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------- |
| The map itself             | The ellipse in that rectangle, made of 24 straight pieces                                                                                                           | Tiles               |
| The ring                   | The rectangle grown by `4 * mx` and `4 * my` on each side, in four pieces that meet in its middle, each mirrored. The black reaches from 0.888 to 0.990 of its half size | `hud:radardisc`, black |
| The letter N               | On the edge of the ellipse in the direction of north, `trunc(8 * mx)` to each side and `trunc(8 * my)` up and down                                                    | `hud:radar_north`   |
| The arrow of the player    | In the middle. Its corners are `trunc(8 * mx)` away on both axes. It is mirrored, and points up while the player faces away from the camera                          | `hud:radar_centre`  |

### What the map shows

180 meters to each side of the player, for one on foot or in a slow vehicle. San Andreas is 6000 by 6000 meters and is cut into 12 by 12 tiles of 500. They are counted from the upper left corner, row by row, and each is a texture in a dictionary of its own: `radar00` to `radar143`, in `gta3.img`. The sea beyond them is `0x6F89AAFF`. Inside an interior there is no map: the ring, the letter and the arrow stand over the scene.

The editor shows Grove Street with the camera looking north. Without the tiles the map has one plain color.

## The right side

For a player whose health is 100 at the most, as it is in SA-MP. With a higher limit the bars, the money and the stars stand 10, 3, 12 and 12 units lower.

| Part           | Left                                             | Top              | Width                           | Height          |
| -------------- | ------------------------------------------------ | ---------------- | ------------------------------- | --------------- |
| Health         | `trunc(W - 141 * sx) + 109 * sx - w`             | `trunc(67 * sy)` | `w = trunc(100 * sx * 109 / 176)` | `trunc(9 * sy)` |
| Armour         | `trunc(W - 94 * sx)`                             | `trunc(45 * sy)` | `trunc(62 * sx)`                | `trunc(9 * sy)` |
| The weapon     | `trunc(W - 32 * sx - 0.17343046 * W)`            | `trunc(20 * sy)` | `47 * sx`                       | `58 * sy`       |

A bar is drawn in this order: what is left, in its color; the rest, with each channel halved; then four black edges inside it, `2 * sy` high and `2 * sx` wide, which are not cut to whole pixels. The health is `0xB4191DFF` and the armour `0xE1E1E1FF`. The bar of the armour shows with more than 1 of it.

### The texts

The game prints these with the font code it prints a TextDraw with, so each is one, with the values below. The HUD has no shadow, and its outlines are black.

| Text             | Position in units      | Aligned | Font | Letter size    | Proportional | Outline | Color                                   |
| ---------------- | ---------------------- | ------- | ---- | -------------- | ------------ | ------- | --------------------------------------- |
| Money            | 608, 77                | Right   | 3    | 0.55 by 2.2    | No           | 2       | `0x36682CFF`, below zero `0xB4191DFF`   |
| Clock            | 608, 22                | Right   | 3    | 0.55 by 2.2    | No           | 2       | `0xE1E1E1FF`                            |
| Star `k`, lit    | 611 - 18 * `k`, 102    | Right   | 0    | 0.605 by 2.42  | Yes          | 1       | `0x906210FF`                            |
| Star `k`, dark   | 611 - 18 * `k`, 100    | Right   | 0    | 0.726 by 2.904 | Yes          | 0       | `0x000000B2`                            |
| Ammunition       | See below              | Center  | 1    | 0.3 by 1.4     | Yes          | 1       | `0xACCBF1FF`                            |

- The money is `$` and eight digits, or `-$` and seven. The clock is two numbers of two digits.
- A star is the closing bracket of font 0. `k` runs from 0, the right one, to 5. The lit ones fill from the right. A player who is not wanted has none, not even dark ones.
- The clock is hidden until a script calls `TogglePlayerClock`.

### The weapon

The picture of bare hands is `hud:fist`. That of a weapon is named after its model with `icon` added, and lies in the dictionary of the model: `m4:m4icon`. The ammunition is written over the lower part of it, as what is left apart from the clip, a hyphen and what is in the clip. Its middle is at `trunc(W - 32 * sx - 0.17343046 * W + 23.5 * sx)`, and its top at `trunc(63 * sy)`. Bare hands show none.

## The letters

The client writes in Arial, bold. It asks Windows for a height, and Windows gives the letters a table inside the font has for it.

| Asked for | Pixels to the em | Line | Baseline under the top | A capital |
| --------- | ---------------- | ---- | ---------------------- | --------- |
| 12        | 10, hard edges   | 12   | 10                     | 7         |
| 14        | 11               | 14   | 11                     | 8         |
| 16        | 13               | 16   | 13                     | 10        |
| 18        | 15               | 18   | 14                     | 11        |
| 20        | 17               | 19   | 15                     | 12        |

- Every letter stands on a whole pixel. The pen moves by the width of the letter rounded to whole pixels, with one or two more or fewer that the hints of the font add.
- Pairs such as `Yo` and `Ta` stand nearer, by what the font says. The chat cuts that to whole pixels, and the list of kills rounds it, so that in 11 pixels to the em `Te` stands a pixel nearer there and not in the chat.
- A pixel that a letter covers `k` sixteenths of has an alpha of `255 * (k / 16) ^ (1 / 2.33)`, so letters look heavier than what they cover.
- An outline is black copies of the text. One of 1 pixel has four, straight up, down, left and right. One of 2 has eight, two pixels away on the axes and one pixel away on the diagonals.
- A pixel of a text with its outline is `color * a * A + behind * (1 - A)`, where `a` is the alpha of the letter there and `A` the sum of the squares of the alphas of the letter and of all its copies, 1 at the most.

### How the editor draws them

A browser cannot give these letters. It has Arial on some systems only, and smooths it in a way of its own on each. So the letters are part of the editor: they were made from Liberation Sans Bold 2.1.5, a free font of the same widths, drawn by FreeType with the hints of the font in full, as Windows draws for the client. They are kept as how many sixteenths of each pixel they cover, for the characters from the space to the tilde, at the five sizes above.

They were held to the letters in pictures of the game that lost nothing when they were saved, over every pixel of 55 lines of chat whose value does not hang on the scene behind, and at 11 pixels to the em over 21 names in the lists of kills of five pictures, where every letter stands on its pixel. How far they are off, of 255, beside what the same font comes to without the hints, which is how a browser on a Mac draws one:

| Pixels to the em | With the hints | Without |
| ---------------- | -------------- | ------- |
| 13               | 41             | 50      |
| 15               | 23             | 38      |
| 17               | 29             | 42      |

What is left is the shape of Arial itself, whose round letters are a little wider. A few letters stand a pixel further left or right in Arial, such as the `7`, and were moved there. At 11 pixels the stems of the free font are a pixel and a half wide where those of Arial are two, so they were made that wide. At 17 pixels the letters that reach under the baseline are one row shorter, as in the pictures.

At 10 pixels, which only the list of kills has here, on a screen below 1024 wide, every pixel is there or is not. The free font drawn that way loses its thin parts: a `t` had no bar and a comma no tail. A third of the small letters and a few others were mended by hand, with stems of one pixel. One picture at 800 by 600 has a name and a bubble in letters of that size, and both texts are the same as there, pixel by pixel. The letters that are not in it were mended the way the others are made.

## The chat

| Screen               | Pixels to the em | From line to line | Outline |
| -------------------- | ---------------- | ----------------- | ------- |
| Below 1024 wide      | 11               | 15                | 1       |
| 1024 to 1280 wide    | 13               | 17                | 1       |
| 1281 to 1399 wide    | 13               | 17                | 2       |
| 1400 to 1599 wide    | 15               | 19                | 2       |
| 1600 wide and up     | 17               | 20                | 2       |

- The first line starts at 45, 10 on every screen.
- It has 10 lines, or as many as the player sets with `/pagesize`, up to 20. It is filled from the bottom, and rows with no line keep their place.
- What a player says is the name with a colon in the color of the player, then the words 5 pixels after it.
- It has no box behind it, and no line is wrapped by its width.

### The line a player types in

It opens under the chat, from 40, `10 + (page + 1) * step`, where `page` is the number of lines and `step` how far they are apart. It is `min(800, trunc(0.6 * W))` wide and 44 high. The cursor stands 9 pixels in, and is 2 wide.

The bar the chat is scrolled with shows with it, from 10 to 30 across and from 40 to `40 + step * page - 60` down. An arrow of 20 is at each end, and what is dragged between them is `max(8, trunc(length * page / 99))` high.

The client takes the frames and the arrows from a picture of its own. The editor draws plain ones with the same edges.

## The list of kills

```text
room   the width of LONGESTNICKNICK_NICKNICK in the font of the list     156, below 1024 wide 150
icon   35 by 27, below 1024 wide 32 by 24
left   min(trunc(0.75 * W), W - 2 * room - icon)
row k  trunc(0.3 * H) + k * (height of the icon + 5)                      k = 0 to 4
```

- Its letters have 11 pixels to the em, or 10 on a screen below 1024 wide, and an outline of 1.
- The newest kill is in the fifth row, and one alone stands there too.
- The name of the killer ends at `left + room`. The icon starts 3 pixels after it and 5 above the row. The name of the victim starts where the icon ends.
- The black square is smaller than the icon: 22 by 24, at 5, 2 in it. Below 1024 wide it is at 4, 1.

The client draws the weapon with a font of its own, which the editor does not read. It shows a plain gun on the square.

## How this is known

| Rule                                                   | Known from          | Where                                                                                                                                                                                        |
| ------------------------------------------------------ | ------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| The places and sizes at the right, and their stretch   | source, game        | `gta-m` `Core/dma.h`, `FrontEnd/hud.cpp` (`DrawPlayerInfo`, `PrintHealthForPlayer`, `PrintArmourForPlayer`); `gta-r` `Hud.cpp`; pictures of 13 sizes of screen, within a pixel for the bars |
| The parts move up while the most health is 100         | source, game        | `gta-m` `hud.cpp` (`GetYPosBasedOnHealth`); pictures with both limits                                                                                                                          |
| How a bar is made up                                   | source, game        | `gta-m` `Renderer/sprite2d.cpp` (`DrawBarChart`); the four rows of black over the red and the three under it at 1280 by 720                                                                    |
| The texts: their values and places                     | source, game        | `gta-m` `hud.cpp`; 20 pictures for the money, 7 for the clock and 5 for the ammunition, within 0.05 pixels; 3 for the lit stars and 1 for the dark ones                                        |
| The weapon                                             | source, game        | `gta-m` `hud.cpp` (`DrawWeaponIcon`, `DrawWeaponAmmo`); 12 pictures of the fist                                                                                                                |
| The place of the map, its ring, letter and arrow       | source, game        | `gta-m` `FrontEnd/Radar.h`, `Radar.cpp`, `hud.cpp` (`DrawRadar`); `gta-r` `Hud.cpp`, `Radar.cpp`; the ring in 22 pictures, within 1.5 pixels |
| The map keeps its shape from 0.3.7-R3 on               | source, game        | `samp-r3` `game/CGameFrame.cpp`; `samp-r4` `docs/phase3/fixa-notes.md`; `samp-dashr` `saco/game/hooks.cpp`; one picture that names 0.3.7-R5, at 1920 by 1080                                     |
| The map of 0.3.DL                                      | game                | Pictures at 1280 by 800, 1920 by 1080, 1920 by 1200 and 2560 by 1440. Why it keeps 94 by 76 units was not read                                                                                                          |
| The game alone and 0.3.7-R2 stretch the map            | source, game        | `gta-m` `Radar.h`; pictures of both, the one of R2 at 1440 by 900                                                                                                                              |
| 16:10 counts as wide                                   | derived, game       | From the precision the game computes in. Seen in 0.3.DL. No picture of 0.3.7-R3 or later at 16:10 was found                                                                                    |
| What the map shows, the tiles and the sea              | source              | `gta-m` `Radar.cpp` (`DrawMap`, `TransformRadarPointToScreenSpace`, `DrawRadarSection`). No picture was held to it                                                                             |
| The clock is hidden from the start, stars by script    | source              | `samp-r3` `game/hooks/GtaPatches.cpp`, `game/CGameWorld.cpp`; `samp-r4` `docs/re/data/gta-patches-r4-annotated.csv`                                                                             |
| Font, heights, and what Windows makes of them          | source, file, game  | `samp-r3` `gui/CFonts.cpp`; the tables of Arial Bold 2.82; 71 lines in pictures that end on the exact pixel                                                                                    |
| Pairs of letters: cut in the chat, rounded in the list of kills | game       | The pairs in lines of chat and of dialogs at four sizes; `Tr`, `Te`, `Vo` and `PA` in the lists of kills of three pictures. Why the two differ was not read |
| How a letter's edge is blended                         | game                | 2,070 pixels at the edge of letters in three sizes, within 0.009                                                                                                                              |
| The chat, its place, step and outline                  | source, game        | `samp-r3` `gui/CChat.cpp`; `samp-r4` `docs/re/subsystems/ui-rendering.md`; pictures at eight sizes of screen                                                                                   |
| The line a player types in, and the bar                | source, game        | `samp-r3` `gui/CInput.cpp`; `samp-r4`, the same page; pictures at 1280 by 768 and 1920 by 1080                                                                                                  |
| The list of kills                                      | source, game        | `samp-r3` `gui/CDeathWindow.cpp`; `samp-dashr` `saco/deathwindow.cpp`; pictures at four sizes. Below 1024 wide it comes from the tables of the fonts alone                                       |

The keys are listed in [Sources](sources.md). The pictures are ones that others published of the running game, in the repositories of `Capture-The-Flag`, `ACNR-OPENMP`, `Asiania-RPG`, `samp-hack`, `SampVoice-Plus`, `velo-andreas`, `scmcleoscripts`, `gta-chronicles`, `Wild-West-Roleplay`, `libsamp` and others. None of them is part of this project. The tests of `@satd/hud` hold the numbers that were measured in them.

What is open: a picture of 0.3.7-R3 or later at 16:10, and the parts of the client on a screen of 21:9 or 3840 wide, where the code has no step of its own.
