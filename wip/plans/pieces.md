# Ready-made pieces, and the settings of prefabs, for 0.3.0

Read against the code of 0.2.0 in `wt-app13` (branch `wt/release`), tried with the project's own painters and with the running build. `decided.md` is binding and stands over this. It is made to fit `study-palettes.md` and `study-tools.md`, which were written at the same time.

Words used here. A **piece** is one of the six ready-made things once it is on the canvas: a group of TextDraws that knows its kind, its place, its size and its settings. A **part** is one TextDraw of it. The **recipe** of a kind is the function that gives the parts from the place, the size and the settings. **Laying a piece anew** is giving its parts what the recipe says now. A **setting** is a value with a name that parts take. **By hand** is whatever was changed on a part itself.

Everything measured is under `ui030/work-pieces/`. The recipes of section 2.3 run there as `final.mjs`. The pictures are in `out/`.

---

## 0. Changes after the drawings (31 Dec, 12:15 UTC, BINDING: where this and a later section differ, this holds)

The owner has seen the drawings and said yes to them as they are. The drawings are the measure for how it looks: `ui030/draw-one/shots/`, `ui030/draw-two/shots/` (pictures) and `ui030/draw-*/project/*.dc.html` (what is clicked). These points came out of drawing it:

- 2.5.2: his own prefabs use the same tile as the ready-made ones, three to a row, with 11 px names and the dots at the lower right. COLUMNS in PrefabBrowser becomes 3. This changes today's picker, so he should say yes to it.
  Why: Two tile sizes and two letter sizes in one small panel look like a mistake, and he has complained about things of different size side by side.
- 2.5.2: the pictures of all prefabs lie on one plain ground, #5A6A7E in both looks, as a new color in main.css, in place of the checkerboard.
  Why: The dark pieces can hardly be seen on today's checkerboard in the dark look. The gray-blue of a switch that is off, tried first, looks lavender.
- 2.8.2 and 2.8.3: headings and tooltips name what it is about, as whole sentences: 'Let each copy have its own color', '... text', '... number', and once it is a setting 'Each copy can have its own color'. 'Or one there is' becomes 'Or use an existing one'.
  Why: 'Let each copy have its own' leaves open its own what. Whole sentences can be translated.
- 2.8.3: in place of 'No setting' stands the unlink icon beside the name, with the tooltip 'Let go of Accent, and keep the color' ('... keep the text').
  Why: 'Used in 3 places, No setting' reads as a state that contradicts itself. Letting go of a setting is the same act as letting go of a palette color, so it should look and be called the same.
- 2.9.2: the room of the put-back button at the end of a row is always kept, and the button only appears in it.
  Why: Otherwise every field gets narrower the moment it is changed, under the pointer, and jumps when he goes from one copy to the next.
- 2.9 and section 6: a copy whose picture was changed also lists 'card_picture3 Model' with its put-back, and the button for all keeps today's words 'Put back what was changed'. Section 6 should use another project name than Weapon shop, such as Gun store.
  Why: The drawing needed all three, and the plan mentions none. Two different screens with one name confuse.

### 0.1 RADIAL PROGRESS, THE SEVENTH PIECE (the owner, 31 Dec 13:00 to 13:30 UTC, BINDING)

His words: "Also add a radial progress prefab". "Have one with a parameter for the dots that goes into smooth when we have a big amount of dots. Like have a stepped slider between a few does to smooth." "I assume this would be a trade-off, because too many text jobs will drive the maximum amount the server is allowed to have, right?" "Of course, we need to be able to customize the color of the progress, the background, the text in the middle, if we want something else besides the number, whatever."

Everything said below of "the six pieces" holds for seven. In lists it stands after `Progress bar`. The sketch of its recipe runs: `ui030/radial/one.mjs` (every stop and many values: `ui030/radial/out/stops.png`, painted by `try3.mjs`). To be held against, not copied. How it looks and behaves in the editor: `ui030/draw-two/shots/Piece-Radial.png`, `@few`, `@more`, `@smooth`, `@own`, `@none`, and `ui030/draw-two/project/Piece-Radial.dc.html` to be clicked.

**Settings, in this order:**

| Row | Kind | Starts as | In code and files |
| --- | --- | --- | --- |
| Full | number 0 to 100 | 60 | `full` |
| Dots | a stepped slider with 8 stops: 8, 12, 16, 20, 24, 32, 40, `Smooth` | 24 | `dots` (a number of the list, or `smooth`) |
| Thickness | number 1 to 224, step 1 | 8 | `thickness` |
| Color | color: the steps that are lit | `0x4CC38AFF` | `color` |
| Background | color: the steps that are not | `0x2A3440FF` | `background` |
| Middle | color of the disc in the middle; with an alpha of 0 there is none | `0x101820FF` | `middle` |
| Text | `Percent`, `Own`, `None` | Percent | `text-kind` |
| (no label) | text, only there for `Own` | what the percent said | `text` |
| Text color | color, not there for `None` | white | `text-color` |

- The slider: the name of the stop at its right (`24`, `Smooth`), and under it one line that says what it costs: `Takes 25 of the game's 200 sprites.` The number of TextDraws is in the head of the section as for every piece. It is dragged, clicked, and stepped with the arrow keys, Home and End; `aria-valuetext` is the name of the stop. One drag is one step of the history. A slider like this is new in the editor: make it a generic one.
- `Percent` follows `Full`. The size of the text goes with the size of the ring (`0.044` of the radius as letter height at the default). `100%` never touches the ring at the default thickness.

**The recipe.** Round on the screen the project is laid out for, as the corners are. The radius is the largest that fits the frame; the ring is in the middle of it.
- A step is a disc (`LD_BEAT:chit`). Step 1 is at the top, and they go clockwise. **All of them are always there**, lit or not: filling the ring only changes colors, so the number of TextDraws does not change with `Full`, and a script gives one TextDraw another color for one step.
- They are made from the last to the first, so that what is lit lies over what is not and ends round.
- Dots: as thick as `Thickness`, but never thicker than 0.68 of the way from one to the next, so there is a gap at every stop. The disc of the middle lies under them and has the radius of the ring; the dots stand inside of it.
- Smooth: as many steps as leave the outer edge less than 0.3 of a unit from a circle, a multiple of 4, from 24 to 80. The disc of the middle lies over them and covers a little of the inner edge (0.7 of a unit), so that this edge is a clean circle. Look closely for a line of the background between the two.
- How many are lit: none at 0, all at 100, else the nearest number, but at least 1 and at most one less than all.
- With no middle there is no disc: the steps alone, and the game is seen through the ring.
- Colors that are see-through show how a smooth ring is made, since its discs overlap. Say it where the corners say it.
- Names: `radial_middle`, `radial_step_1` and so on, `radial_label`. A part keeps its id as the number of steps changes.
- **A script has to reach the steps by number.** 24 variables called `radial_step_1` to `radial_step_24` are of no use for that. See how the export writes arrays today and how names with a number in brackets fare, and have the steps of a radial progress come out as one array (`new Text:radial_step[24];`) in both ways of writing variables, if that can be read back. The comment over it says what a script needs, in one or two lines: how many there are, that step i has the color while i is below the number that is lit, and the two colors. If an array cannot be had cleanly, say so in the report with what stands in the way.
- Without the game's files the outline view shows one circle for the ring and one for the middle, not 24 (2.11).
- Tests: every stop, thick and thin, small and large, 0, 1, 50, 99 and 100, on the five screens; no gap between two discs of a smooth ring; the frame is that of what is seen; undo of one drag.

## 1. What it is

The Prefab tool comes with six pieces that take several TextDraws to make: a rounded rectangle, a rounded button, a frame, a gradient, a progress bar and a window with a title. You draw one like a box, and then change its color, its text or its corners in one field, whatever it is made of; a rounded corner stays round and a border as thick, however large you make it. Your own prefabs can have such settings too: say in the original that a color or a text is a setting, and each copy can have its own.

---

## 2. How it works

### 2.1 What the pieces are made of

Two sprites of the plain game do all of it. Both are files the game is installed with (`models/txd/LD_SPAC.txd` and `LD_BEAT.txd`), so a player needs nothing.

| Sprite | What it is | Used for |
| --- | --- | --- |
| `LD_SPAC:white` | 8 by 8, white, no alpha | Every rectangle. Its size is exactly the text size, on every screen |
| `LD_BEAT:chit` | 64 by 64, a pure white disc with soft edges, flagged as having alpha | Every rounded corner |

Measured on `LD_BEAT:chit`: the middle at 49.9% of the picture both ways, the edge (half its alpha) at 21.2 texels from there, all of it white, so it takes any tint. **The disc fills the middle two thirds of the picture.** So a disc of a radius `r` is a sprite of `3r`, put `r / 2` before the disc. Of eight factors tried against an ideal round corner, at five radii and four screens, the ones around 1.5 (42.5 to 43 of 64 texels) are the closest in 19 of the 20 cases.

All 468 textures of the 22 libraries at hand were measured for how white and how opaque they are, and the ones that could do, with pictures others took of `particle`, `ld_dual`, `ld_chat` and the menu libraries, were looked at. No other white disc has soft edges and one flat color (`LD_POOL:ball` is shaded gray with a hard edge). There is **no quarter of a disc** and **no gradient** that takes a tint (`hud:radardisc` is a quarter ring, and black).

**Why sprites and not boxes.** The game adds 4 real pixels around a box: 4 units on a screen 640 wide, 1.33 at 1920, 0.67 at 3840. Boxes that meet on one screen overlap or gape on another.

**What it costs, and a limit.** The game has 200 texture slots for the sprites and model previews on the screen at once. A rounded rectangle takes 6 of them. The editor warns of that limit today.

### 2.2 How it looks on the screens

Painted with `@satd/raster` and the real sprites at 640x480, 1280x720, 1920x1080, 2560x1080 and 3840x2160: `out/final-<screen>.png`.

| Question | Answer, as measured |
| --- | --- |
| For which screen is a corner round? | For the screen the project is laid out for when the piece is put there. A unit is 1.244 times as wide as high at 16:9, so there a corner of 8 is 6.4375 units across and 8 down. The piece remembers that screen |
| And on the others? | An oval, as every circle is: 25% narrower than high at 4:3, a third wider at 21:9. `out/round-for-which-screen.png` |
| Seams between parts | None. Windows, gradients and frames in a half see-through color, on the five screens at 20 places each, 50,694 pixels across them: no double line in any, and no gap in the windows and the gradients. Gradients that were then moved by 0.05, 0.1, 0.3, a third and 0.37 of a unit have none either. The rule that does it is in 2.3 |
| Are the four sides of a frame alike? | With the thickness in units: on the project's screen in 6 of 24 places for a thickness of 1, 5 of 24 for 2, 10 of 24 for 3 (one side 3 pixels, another 2). With the thickness brought to whole pixels of that screen: **24 of 24** for each |
| ... and elsewhere? | One pixel off on some sides, whatever is done. At 640x480 a line of 1 can be missing on one side: it is 0.7 of a pixel there |
| See-through | **Not for rounded pieces.** The discs are whole, so they lie over the middle, and a color of 70% shows circles and a cross (`out/seethrough.png`, first picture). Steps in place of discs have no overlap, take 11 TextDraws for something passable, and look like stairs. Pieces with no corner do not overlap. And `LD_SPAC:white` comes out solid anyway when a box was drawn before it (`docs/rendering/sampling.md`); the editor notes that already |
| A gradient | Strips of one color each. Between two near colors 12 look smooth. Between two far ones 12 show, and 24 hardly do (`out/steps.png`) |

### 2.3 The recipes, version 1

`x y w h` is the piece in units. `s` is the screen it is made for: `ux = s.width / 640`, `uy = s.height / 448`. All numbers are 32-bit floats in the end.

```text
snap(v)  = round(v * 16) / 16          exact in 32 bits, 4 decimals
floor(v) = the same, never up
radius:    r  = min(corner, h / 2, (w / 2) * ux / uy)
           ry = min(snap(r), floor(h / 2)),  rx = min(snap(r * uy / ux), floor(w / 2))
border:    n = 0 for a border of 0, else round(border * uy) whole pixels,
           at least 1, and at most half of the shorter side of the piece in pixels
           near side: n / ux across, n / uy down, cut to 3 decimals
           far side:  the same, brought up to 3 decimals
flat(x, y, w, h)  LD_SPAC:white at (x, y), text size (w, h)
disc(x, y)        LD_BEAT:chit at (x - rx / 2, y - ry / 2), text size (3 rx, 3 ry)
```

Near sides are cut and far sides brought up because the game counts a pixel right on a left edge as inside and one right on a right edge as outside. Without that the right side loses a pixel in half of all places.

**Two parts that meet**: the second starts at the 32-bit sum of the start and the size of the first, never at a number worked out by itself. That is what leaves no seam.

**A part thinner than an eighth of a unit is not made**, but for the fill of a bar, the sides of a frame and the strips of a gradient, which only have to be more than nothing. **Nor is a disc right on another one of its color**, nearer than that. So a rounded rectangle with corner 0 is one TextDraw, and one as round as it can be is three.

Drawn in this order, which is also their order in the code. The names are the Pawn variables, free ones as always (`button_label`, then `button_label2`).

| Kind | Parts | TextDraws | Usual size |
| --- | --- | --- | --- |
| **Rounded rectangle** `panel` | `panel_top_left` disc(x, y), `panel_top_right` disc(x + w - 2rx, y), `panel_bottom_left` disc(x, y + h - 2ry), `panel_bottom_right` disc(x + w - 2rx, y + h - 2ry), `panel_fill` flat(x + rx, y, w - 2rx, h), `panel_sides` flat(x, y + ry, w, h - 2ry) | 6. Corner 0: 1. Fully round: 3 | 160 x 100 |
| **Rounded button** `button` | The same six as `button_...`, and `button_label` | 7. Corner 0: 2. Fully round: 4 | 80 x 24 |
| **Frame** `frame` | `frame_top` flat(x, y, w, top), `frame_bottom` flat(x, y + h - bottom, w, bottom), `frame_left` flat(x, y + top, left, h - top - bottom), `frame_right` flat(x + w - right, y + top, right, h - top - bottom) | 4 | 120 x 80 |
| **Gradient** `gradient` | `gradient_1` ... `gradient_n`: strip `i` ends at snap(start + length * i / n), never before it starts, the last one at the end. Its color is From + (To - From) * (i - 1) / (n - 1), channel by channel, alpha too, rounded | As many as Steps, 12 | 120 x 80 |
| **Progress bar** `bar` | `bar_back` flat(x, y, w, h), `bar_fill` flat(x + left, y + top, (w - left - right) * full / 100, h - top - bottom). Upward: from y + top + (h - top - bottom) * (1 - full / 100) down | 2, also when it is empty | 120 x 10 |
| **Window** `window` | b = min(bar height, h), corner no larger than b and h - b. `window_bar_left` disc(x, y), `window_bar_right` disc(x + w - 2rx, y), `window_bar` flat(x + rx, y, w - 2rx, b), `window_bar_sides` flat(x, y + ry, w, b - ry), `window_bottom_left` disc(x, y + h - 2ry), `window_bottom_right` disc(x + w - 2rx, y + h - 2ry), `window_body` flat(x + rx, y + b, w - 2rx, h - b), `window_body_sides` flat(x, y + b, w, h - b - ry), `window_title` | 9. Corner 0: 3 | 200 x 140 |

Texts. `c` is where the middle of the capitals is, in units for a letter height of 1, as measured: font 0 5.5, font 1 5.1, font 2 5.3, font 3 4.3.

- `button_label`: font 1, letters 0.3 by 1.2, centered, no shadow, **clickable**. Position (x + w / 2, ty) with ty = snap(y + h / 2 - c * letterY). Text size ((y + h - ty) * uy / ux snapped, w).
- `window_title`: font 1, letters 0.32 by 1.3, left, no shadow. Position (x + p, snap(y + b / 2 - c * letterY)), text size (x + w - p, 0), p = snap(8 * uy / ux).
- Both go by the letter size and the font the part has. So letters that were made larger by hand stand in the middle again.

**What is clicked.** One TextDraw, so one id in the script: the label. It lights up under the pointer, as texts do in every SA-MP menu. The game counts the click area of a text from the top of its letters, so the top 24% of a button of the usual size is not in it, and the area is as high as the button only at the shape of the screen it was made for: at 4:3 it ends 23% early, at 21:9 it reaches 24% below. Tried and left: the middle rectangle as what is clicked is exact on every screen, but it lights up as a flat block between two ends of the old color and can hide the label (`out/hover.png`, third and fourth columns). See question 1.

### 2.4 The settings of each piece

Few, in this order, in these words. In code and files they go by the word in the last column.

| Piece | Row | Kind | Starts as | |
| --- | --- | --- | --- | --- |
| Rounded rectangle | Color | color | `0x1B2533FF` | `color` |
| | Corner | number 0 to 224, step 1 | 8 | `corner` |
| Rounded button | Text | text | Button | `text` |
| | Text color | color | white | `text-color` |
| | Color | color | `0x2F7DEBFF` | `color` |
| | Corner | number 0 to 224 | 6 | `corner` |
| Frame | Color | color | white | `color` |
| | Thickness | number 0.5 to 50, step 0.5 | 1 | `thickness` |
| Gradient | From, To | color | `0x2B3B52FF`, `0x121A26FF` | `from`, `to` |
| | Direction | Across, Down | Down | `direction` |
| | Steps | number 2 to 32, whole | 12 | `steps` |
| Progress bar | Full | number 0 to 100 | 60 | `full` |
| | Color | color | `0x4CC38AFF` | `color` |
| | Background | color | `0x101820FF` | `background` |
| | Border | number 0 to 50, step 0.5 | 1 | `border` |
| | Direction | Across, Up | Across | `direction` |
| Window | Title | text | Window | `text` |
| | Title color | color | white | `text-color` |
| | Bar color | color | `0x2B3B52FF` | `bar-color` |
| | Bar height | number 4 to 200, step 1 | 20 | `bar-height` |
| | Color | color | `0x16202CFF` | `color` |
| | Corner | number 0 to 224 | 8 | `corner` |

The number of a corner is how high it is, in units. A corner larger than fits is kept as it was typed and drawn as large as fits, so it is back when the piece is made larger. Left out: a text size (a double click on the letters goes to them, as in any group), a border around a panel or a button, a rounded frame and a rounded bar.

### 2.5 Putting one there

1. **P**, or the Prefab button of the toolbox, opens the picker **Prefabs** while nothing was picked in this window and there is no prefab of one's own, as today. Otherwise it takes up what was picked last, and P again opens the picker. Nothing else about P changes.
2. The picker has two parts, always in this order.
   - **Ready-made**, a heading in the muted 11 px of the pickers, then three tiles to a row, two rows: a picture of 95 by 54, the name, and `6 TextDraws` under it, both in 11 px, on two lines where a language needs them. No menu of three dots: there is nothing to rename or delete.
   - **Your own**, then today's tiles, two to a row, with their dots. With none: the sentence of today in one paragraph and the button "Make a prefab of what is selected", without the large icon in the middle. "Select something on the canvas first." stays.
3. The search looks through both. A part with nothing found is left out with its heading. Nothing at all: "No prefab matches." The foot says `6 ready-made, 2 of your own`, and `3 found` while something is typed. Import stays. The arrows go through all tiles as one list, Home and End to its ends, Enter in the search picks the first that was found.
4. **Drag on the canvas** draws it from corner to corner like a box: it catches on the same things, Shift makes it square on the target screen, Alt draws from the middle, Ctrl/⌘ catches nothing, the size is said beside the pointer, Escape gives up. **A click** puts one of the usual size, with its corner there. **Enter** puts one in the middle. Dragging a tile out of the picker does what a click does. The hint in the footer: "Drag to draw a rounded rectangle", "Click for the usual size", "Enter for the middle", "P to pick another".
5. It is **one step**: "Add rounded button". It is selected as one, the tool is put down, and it goes into the group that was gone into, over what is there. After a button or a window the caret is in its Text or Title with the word selected, as after drawing a text.
6. Its group is called what the piece is called, `Rounded button`, then `Rounded button 2`. The parts are made for the scope the settings of the editor have for new TextDraws.
7. The menu of the canvas has the six in its submenu **Prefab**, a line, then one's own. The submenu is always there now. The command menu lists them with the prefabs, found by their names and by `shape, panel, card, rounded, border, outline, fade, health, loading, meter, dialog, header`.

### 2.6 A piece that is selected

The properties of one piece, or of several of one kind, in this order:

1. **Its section.** Heading `Rounded button`, at its right in muted letters `7 TextDraws`. Then the rows of 2.4, each the field the panel has for such a value today: `ColorField`, `NumberField` with its letter in it (R for Corner, T for Thickness and Border, N for Steps, H for Bar height, % for Full), the field of a text, and two icon buttons side by side for Direction (arrow right "Across", arrow down "Down", arrow up "Up", each with its tooltip). Under the rows what is said below, and last the buttons `Ungroup` and `Make a prefab`, as for any group.
2. **Arrange**, **Place** with the four numbers of the frame, and **In the game** with Scope alone: whether a part can be clicked is set on the part. The sections Text, Sprite, Box and Outline are left out: what they would show is a mix of parts. A double click goes into the piece, as into any group, and there every part has everything.

Several pieces of one kind: a value they share shows, others say `Mixed`, and an edit is for all. Pieces of different kinds, or a piece with other things: the panel of today for several things.

- **Each change is one step**: "Change corner", "Change color", "Edit text". A scrub, a drag in the color picker and a burst of the arrow keys are one step each, as everywhere.
- Lines under the rows, only when they are true:
  - A color of less than full alpha on a piece with a corner: "See-through, its parts show where they lie over each other. With corner 0 none do."
  - The piece is made for another shape of screen: "Made for 16:9, and this screen is 4:3." with the button `Fit to this screen`, tooltip "Have its corners round and its lines even on this screen". One step, "Fit to the screen". Screens of one shape within 2% are the same. Nothing is said of a piece without a corner or a border.
- **What was changed by hand** is listed as on a copy of a prefab today, by the same component: the part, what about it, the button "Put it back as the settings have it", and under the list `Put back` for all.
- One part selected inside a piece: over its properties `In a rounded button`, and what was changed by hand on that part.

### 2.7 How a piece holds together

1. **It is independent.** Nothing outside the project reaches it: no original, no other tab. It says which version of its recipe it was made with, and SATD keeps every recipe it ever shipped. A new version of SATD never moves a pixel of it.
2. **It is laid anew only when** a setting changes, when it is made larger or smaller as a whole (handles, W and H in Place, with other things around it or in a group that is scaled), or with `Fit to this screen`. The corners keep their radius, the borders their thickness, the texts their size.
3. **A part that is changed by itself** keeps what was changed: that field is by hand from then on, and no setting and no resize touches it. A place or a size by hand is scaled along as in any group.
4. **A value that all of a setting's parts are given together is the setting**, those left out that have one by hand already. Typing another word into the label of a button changes its Text. Giving all six blue parts one color, with the command menu or a color of a palette, changes its Color. Only what makes one part differ from the others is by hand. Which parts those are:

   | Setting | Its parts |
   | --- | --- |
   | Color of a rounded rectangle, a frame | All |
   | Color of a button | All but the label |
   | Text, Text color, Title, Title color | The one text |
   | Color, Background of a bar | The fill, the back |
   | Bar color, Color of a window | What starts with `window_bar`, the other rectangles and discs |
   | From, To | None: each strip is of both. A strip that is changed is by hand |

5. **A part that is deleted**, or taken out of the group, stays away. `Put back` brings it again.
6. **What is put into the piece** and is no part of it is as in any group: over what it was put over, moved and scaled along, and never touched by a setting.
7. **Another order**, or parts in groups of their own, stays as it was put.
8. **A part that is locked** is left as it is, and what it would have become is by hand from then on. With all of it locked the rows are off, as other fields are.
9. **Moved, copied, pasted into another project, duplicated, repeated in a grid**: it is a piece, with everything above.
10. **Mirror** moves pieces to the other side with what they are selected with, and mirrors nothing in them. On one piece alone the two buttons are off: "There is nothing in it to mirror".
11. **It stops being a piece** when it is ungrouped, when its last part is gone, and when it is saved by an editor that knows no pieces. Nothing that is drawn changes with that. Nothing else ends it.
12. **Parts that come and go**: a corner that goes from 0 to 8 makes five TextDraws, one that goes back takes them away. They come with the scope of the others, a free name, and right where the recipe has them in the order. What was by hand on a part that went is gone with it, and undo has it.

### 2.8 Settings of a prefab: in the original

A setting has a name, a kind and a value. Three kinds: a **color**, a **text**, and a **number**, which only comes from a piece inside, such as how full a bar is. A picture and a model are not settings: a copy can be given its own today, and goes on to.

1. **Making one.** On the tab of a prefab, and only there, each row that can be a setting has one more button at its end, with the icon `SlidersHorizontal`: the color of a text, of a box, of an outline or a shadow, of a sprite; the heading of the text of a text (not what names a sprite); and in the section of a piece every row but Direction. Tooltip: "Let each copy have its own".
2. It opens a small popover to the left: the heading "Let each copy have its own", a field `Name` with a name in it that is selected (`Text color`, `Box color`, `Color`, `Outline color`, `Text`, or what the row of the piece is called; with a 2 behind it when there is one), and `Add`. Enter adds, Escape closes. If the prefab has settings of that kind, they stand under it as "Or one there is": a click has this field take that one too. So one color can reach a text, a box and a piece.
3. A row that takes a setting has the button in blue, with the tooltip "Setting: Accent". The popover then has the name to change, `Used in 3 places`, the others, and `No setting`.
4. With several TextDraws selected the button is for all of them.
5. **In the original a setting is one value.** Changing the color or the text of one part that takes it changes the setting, and so all that take it, in the same step. Were several of them given different ones in one step, the topmost counts. `No setting` lets one go, with what it has.
6. **The section "Settings of this prefab"**, the first one while nothing is selected on that tab. Each setting is a row: its name, its value in the field for its kind, and `...` ("More of Accent"): `Rename`, `Move up`, `Move down`, `Select what takes it`, `Remove`. A double click on the name and F2 rename. With none: "Each copy can have its own color or text: select a part, and press the button beside it." with the icon in the sentence.
7. A setting goes with the last thing that takes it. There are none that do nothing.
8. A setting's color is free or of a palette, as any color is.
9. Each of these is one step of the original: "Add Accent", "Change Accent", "Rename Accent", "Remove Accent".
10. **A prefab made of one piece** has the settings of the piece from the start, but for Direction. It holds the piece whole, so on its own tab it is still a piece.

### 2.9 Settings of a prefab: on a copy

1. The section `Copy of Weapon card` has the settings as rows, right under its heading, in the order of the original, before "Edit the original" and "Make unique".
2. A copy takes the prefab's value until it is given one. Given one, it keeps it, whatever the original does. The row then has the button "Put it back as the prefab has it" at its end. `Put back` does it for all rows and changes together.
3. **It is not a change by hand.** The list of what was changed on the copy says nothing of it. What was changed by hand on a part stays when a setting changes, as with everything.
4. The rule of 2.7.4 holds here too: a word typed into the one text that takes Name is this copy's Name.
5. Several copies of one prefab: shared values, `Mixed`, and an edit for all. Copies of several prefabs: no rows.
6. On a copy that is behind or ahead of its prefab the rows are off, with the reasons of today ("It is brought up to date first", "The prefab here is older than this copy").
7. One step each: "Change Accent". In the command menu they are found by their names.
8. Removed in the original, a setting is gone from the copies as they follow, and so is what they had for it: they take the prefab's.
9. **What is ready-made inside a prefab stays round** when a copy is made larger. Its own settings cannot be reached from the copy, only what the prefab offers. Whoever wants the corner of a button on each copy makes it a setting. This holds for the group the prefab was made of as well, which is its first copy from then on, as today.
10. **Made unique**, a copy is a plain group as today, and what is ready-made in it is a piece again, with what the copy had.

### 2.10 Keys and screen readers

No new shortcut. Everything is a field, a button or a menu the editor has. The rows are named by their words (`Corner`), the section by its heading, the two parts of the picker by theirs. A tile is read "Rounded button 7 TextDraws". Icon buttons have tooltips, and `tabIndex={0}` where Safari needs it. The names of settings are the user's and stay as typed in any language.

### 2.11 Without the game's files

Today such a piece is a tangle: six crossed rectangles with their names, and the picture in the picker the same (`out/ed-nogame.png`). So in the outline view, the plain rectangles and discs of one group that have one color are drawn as **one line around all of them**, with no diagonals, no caption and no names of parts. A window then looks like a window. Tried: `out/outline-contour.png`. It goes by the two names of the sprites, so it also holds for copies, for groups that were pieces, and for what somebody builds the same way.

---

## 3. What it changes in what is kept

### 3.1 The document

```ts
IGroup.piece?: {
  kind: "panel" | "button" | "frame" | "gradient" | "bar" | "window";
  version: number;                               // of the recipe, 1
  place: IVector2; size: IVector2;               // the frame, 32-bit floats
  screen: { width: number; height: number };     // the one it is round on
  values: Record<string, number | string>;       // by the words of 2.4
  named?: Record<string, INamedColor>;           // the palette colors among them, as in study-palettes.md
  settings?: Record<string, string>;             // in an original: which setting of the prefab gives a value
  without: string[]; isArranged: boolean;        // as a copy has them
}
ITextDraw.part, ITextDraw.own                    // as in a copy: which part it is, and what is by hand
ITextDraw.settings?: { text?, color?, boxColor?, backgroundColor?: string }   // in an original
IDocument.settings?: { id, name, kind: "color" | "text" | "number", value, named?, min?, max? }[]
ICopy.values?: Record<string, number | string>;  ICopy.named?: Record<string, INamedColor>
```

- A group is a copy or a piece, never both. **`part` is of the nearest group around it that is either.** So a piece inside a prefab is a plain group in its copies, exactly as a copy inside a prefab is today, and no TextDraw ever has two owners.
- The number is what is drawn, the link stands beside it. The TextDraws are always whole: nothing needs a recipe to show, export or measure them.
- The id of a setting is the word its name gave as it was made (`Text color` gives `text_color`), and stays as it is renamed. It is the `$` name in the text for as long as the two agree.

### 3.2 The project file and the .tdp file

All of it is left out where there is nothing to say, so a project without pieces is written byte for byte as by 0.2.0 and has the hash it had.

```json
"groups": [
  { "id": "Rounded button", "name": "Rounded button",
    "piece": { "kind": "button", "version": 1,
      "place": { "x": 200, "y": 140 }, "size": { "x": 80, "y": 24 },
      "screen": { "width": 1920, "height": 1080 },
      "values": { "text": "Buy", "text-color": 4294967295, "color": 796781567, "corner": 6 },
      "without": [], "isArranged": false } }
]
```

One of its TextDraws: `{ "id": "button_fill", "name": "button_fill", "group": "Rounded button", "part": "button_fill", ... }`. In the document of a prefab: `"settings": [ { "id": "accent", "name": "Accent", "kind": "color", "value": 4072754943 } ]`, and a text that takes it: `"settings": { "color": "accent" }`. In a copy: `"values": { "accent": 3846721023 }`.

**Reading.** What is said of a piece never keeps a project from opening. A kind or a version this editor does not know, a value of the wrong type, a size that is none: the group is a plain one. A value that is missing is the one a piece starts with.

**An older editor.** Tried with the reader of 0.2.0: it opens all of it, draws and exports it right, and leaves `piece`, `settings` and `values` out; without them `part` and `own` go as well, by its own rules. So after it saved, a piece is a plain group, and a prefab has no settings. A copy that had its own Accent keeps the color, but nothing says anymore that it is its own: the next change of the original gives it the original's. 0.1.0 keeps the fields it knows in the same way; that was read in the code and not run. `PREFAB_FILE_VERSION` stays 1, since every prefab goes on working there.

**Files of 0.1.0 and 0.2.0** have none of it and are not touched. Panels somebody built by hand out of the same sprites stay plain groups.

### 3.3 The text

A piece is written whole, as a copy is, with a few lines at the top of its group.

```text
@group "Rounded button" {
  piece: button 1;
  piece-place: 200 140 80 24;
  piece-screen: 1920 1080;
  piece-settings: "text" "Buy" "text-color" #FFFFFFFF "color" $gold "corner" 6;

  button_fill {
    part: "button_fill";
    text: "LD_SPAC:white";
    position: 204.8125 140;
    text-size: 70.375 24;
    color: $gold;
    font: 4;
  }
  ...
}
```

| Property | Takes | Is |
| --- | --- | --- |
| `piece` | A word, a number | The kind and the version of the recipe. Without it the group is a plain one |
| `piece-place` | Four floats | x, y, width, height |
| `piece-screen` | Two numbers | The screen it is made for |
| `piece-settings` | Pairs of a text and a value | The settings. A color of a palette can have its own alpha behind it |
| `piece-without`, `piece-arranged` | As `prefab-without`, `prefab-arranged` | Written only where there is something to say |

The original of a prefab has a block after the palettes, and uses its names:

```text
@settings {
  $name: "Pistol";
  $accent: $gold;
  $stock: 80 0 100;
}

card_name { text: $name; ... }
card_price { color: $accent; ... }
@group "Progress bar" { piece-settings: "full" $stock "color" $accent ...; ... }
```

- The word gives the name: `$text_color` is Text color. Where it does not, the name stands behind the value: `$c2: #FFFFFFFF "Colour of the lid";`. A number has its least and its most behind it.
- A `$name` of `@settings` goes before one of a palette, as a plain one does.
- A copy has one line more, `prefab-settings: "accent" #E5484DFF "name" "Rifle";`.
- The editor writes these lines. Typed over, they count once the caret has left the line, as the lines about prefabs do, and the piece is laid anew.
- The reader of 0.2.0, tried: each line it does not know is told, and the rules are read. A field that takes a `$name` of `@settings` is not set there. That is only met in the text of a prefab's original.

### 3.4 The Pawn code

The same as for the same TextDraws made by hand. A color of a palette in a piece is that color in each part, so `#define` names come out by themselves.

One addition, while comments are on. Over a bar, behind the name of its group, stands what a script needs to move it:

```pawn
// Progress bar, 60% full. bar_fill is 118.667 wide when it is full
bar_back = TextDrawCreate(200.0, 140.0, "LD_SPAC:white");
```

Upward it says `is 8.341 high when it is full, and grows from the bottom`. Reading code back is as today: it gives TextDraws, no groups and no pieces.

---

## 4. What it has to agree with, and the traps

### 4.1 Where it touches the code

| Place | What is concerned |
| --- | --- |
| New: `packages/piece` | The recipes, the table of 2.4, the table of 2.7.4, `layPiece(piece, kept)`. Pure, knows the model and nothing else |
| `packages/model` | `group.type.ts`, `textdraw.type.ts`, `document.type.ts`, `copy.type.ts`; `createTextDraw` and `createDocument`, which name their fields; `readGroups`, `readTextDraw`, `readFields`, `toSavedGroup`; `tree.helper.ts` (`readHolders`, `settleGroups`: a group with `piece` is a holder as one with `copy` is; `write` takes the mark away from one with no part left) |
| `packages/prefab` | `copy.helper.ts`, `track.helper.ts` (`trackCopies`, `findTracked`), `update.helper.ts` (`followMember`, `followPrefab`, `createUnlikeList`), `make.helper.ts` (`createPrefab`, `toGroupPart`, `makeUnique`), `place.helper.ts` (`placeParts`, `stretchCopies`, `shiftCopies`), `version.helper.ts` (`countVersion`), `change.helper.ts` (`listChanges`, `putBack`), `ECopyChange` |
| The store | `state/document.state.ts`: `change`, `updateGesture`; `core/prefab/own.helper.ts` `settleCopies`; `core/tool/move-drag.helper.ts` line 123, which calls it by itself |
| Off the stage | `core/prefab/follow.helper.ts` (`updateAside`, `updateHolders`), `core/tabs/work.helper.ts` |
| Size and place | `core/textdraw/bounds.helper.ts` (`getLayoutBounds`), `core/prefab/scale.helper.ts` (`createScaler`, `noteScaled`), `core/tool/scale-drag.helper.ts`, `core/group/frame.helper.ts` (`setFrame`), `core/arrange/arrange.helper.ts` (`flipParts`) |
| Coming in | `core/document/document.helper.ts` (`insertTextDraws`, `duplicateTextDraws`), `core/clipboard/clipboard.helper.ts` |
| The tool | `core/prefab/pick.helper.ts`, `place.helper.ts`, `core/tool/put.helper.ts`, `draw-drag.helper.ts`, `draw-hint.helper.ts`, `pointer.helper.ts` (`finishDrawing`), `core/commands/create.helper.ts` |
| Components | `components/prefabs/prefab-browser`, `prefab-section`, `prefab-change`; `components/properties/selection-properties`, `group-section`, `document-properties`, `color-property`, `text-section`; `components/generic/prefab-items`; new `components/pieces` |
| Pictures | `core/stage/outline-painter.helper.ts`, `core/prefab/picture.helper.ts` |
| The rest | `core/command-menu/prefab.helper.ts`, `property.helper.ts`; `core/issues/sprite.helper.ts`; `packages/dsl` with `docs/dsl.md`; `core/sheet/` (`isTypingOfCopy`, `writing`); `packages/pawn` `comment.helper.ts`; `docs/rendering/sprites.md`, `docs/ai.md` |

### 4.2 The one function

Nobody who changes a TextDraw has to know of pieces, as nobody knows of copies. What a field, a handle or a menu does to a piece is change **its record alone**: a value, the frame, the screen. The store then runs, on every change and every move of a gesture:

```text
settleColors (palettes)  ->  settleCopies, with pieces and settings in it
```

For each piece, by comparing before with after:

1. New here (placed, pasted, opened): left as it is.
2. Its record says other values, another frame or another screen: the parts are laid anew. A field in `own` keeps what the document has, a part in `without` stays out, a part that is new gets the scope of the first part and a free name.
3. Its record is the same, and all its parts moved as far: the place goes along.
4. Else what differs: a part that is gone goes into `without`, one that is back leaves it, another order is `isArranged`. A field that all the parts of a setting got alike becomes the setting's value, and the piece is laid anew. Any other field that differs goes into `own`, but for the scope, which is never by hand. A letter size or a font by hand lays the text in the middle again.

In the original of a prefab one thing comes before that: a field or a value of a piece that takes a setting and changed gives the setting its value, everything that takes it gets it, and a setting nothing takes anymore goes.

`noteScaled` gives a piece that was scaled whole its new frame, and step 2 does the rest over what the scaling left. A piece of which only some parts were scaled has those by hand, as a copy has.

A copy follows **the prefab as its settings make it**: `withSettings(prefab.document, copy.values)` gives the TextDraws, with the pieces inside laid anew, and everything after that is today's `followMember`. As a setting can move things (how full a bar is), the numbers are looked up whatever the version says (`isAstray`), whenever a value changed.

### 4.3 The traps, each with its answer

1. **The frame of a piece stuck out.** The picture of a corner is three times its radius, so the frame around a button of 66 by 22 is 70.81 by 28 today, and it is aligned, spread, snapped and measured by that. Answer: `getLayoutBounds` leaves out the empty rim of `LD_BEAT:chit`, a sixth of the picture on each side. It says itself that it holds "everything that shows of it", and does the same for the empty end of the last letter. All of the canvas is right with that one line of a table: groups, copies, distances, the grid. The handles of a single disc stay on its numbers.
2. **A scaled copy would have oval corners.** `scaleTextDraw` stretches (`out/resize-stretched-and-laid-anew.png`, middle column). `createScaler` gets the groups of the prefab and lays its pieces anew, and the drag of a copy takes its numbers from there when the prefab is known. Where it is not known here they stretch, until the copy is brought to its prefab.
3. **A color for all of it hits the label.** The color picker of the tools gives a group's color to every TextDraw in it, and a button would have blue letters on blue. A piece that is selected as one takes a color as its Color, a gradient as its From. The same for a palette swatch and the command menu where they set the main color.
4. **"From this project's colors" would take twelve strips for twelve colors.** Of a piece it takes the colors of its settings.
5. **A palette color that changes** changes the parts by their links. The strips between From and To have none: `settleColors` brings the values in `piece`, in `settings` and in `copy.values` along as well, and the record that changed has the piece laid anew. It has to come first for that.
6. **`part` with no owner.** The 0.2.0 reader strips it. Ours has to count a piece as an owner in `readHolders` before anything is read, or every piece loses its parts as it opens.
7. **A prefab made of a piece** would lose it: `createPrefab` takes what is in the group and not the group. Such a group is wrapped, as a selection of several things is in `make()`: `readPlainGroup` says null for a piece, and the group around it takes the piece's name. The layers show one level more, `Buy` over `Rounded button`.
8. **Ids go by names.** A part that is renamed has another id, and `findPart` finds it by `part`. The links of a setting stand on the TextDraw and not in a list of ids, so a rename or a duplicate in the original loses none.
9. **What is selected.** Parts come and go while the piece is selected. A change of it selects what `listGroupTextDraws` gives after it, with the group.
10. **A gesture counts from its beginning.** `updateGesture` compares with the document the drag began with, so a corner that is scrubbed from 8 to 0 and back has the names it had. A setter must not take the piece it changes from the store in the middle.
11. **Numbers at the end of a name.** `gradient_1` is taken for the second gradient, and the free name after it is `gradient_13`. The strips are then 13 to 24, in their order. That is right, and it is why no corner is called `corner_1`.
12. **Names of 31 characters**: the longest part is `window_bottom_right`.
13. **The version of a prefab** counts on when a setting comes, goes, is taken by something else or gets other limits, and not for its name or its place in the list. Otherwise every rename would tell copies that they are behind.
14. **A setting on a copy inside an original.** A prefab that holds a copy of another: its TextDraws can take settings of the outer one like any others. The rows of the inner copy have no button, or two prefabs would have to be followed at once.
15. **The note about solid sprites** would come six times for a see-through panel behind a box. One for each group and box.
16. **Two windows**: a project is in one at a time, a prefab too. Settings come with the prefab, and `followEverywhere` does what it does today.
17. **Undo in the original**, once copies followed, is another version, as today. The values of copies are theirs and are not touched.
18. **Locked**: `settleCopies` follows a prefab into what is locked, and a setting of a piece does not. The two part at step 2.
19. **Thousands of TextDraws**: a document with no copy, no piece and no setting leaves at the first look, as `settleCopies` does. Only a piece whose record or parts are other objects than before is looked at.
20. **Decimals.** Parts at 5 of them (`197.59375`) are exact in 32 bits. A recipe does not go through `tidyNumber`, which cuts to 4. In the copies of a prefab, which do, only discs have 5, and a disc meets nothing: what does has 4 at most.
21. **A size of 0** of an empty bar draws nothing, is no error, and the bar is still clicked and selected by its back.
22. **The picture in the picker** has to be painted for the target screen, or its corners are ovals: `paintPrefab` does. The usual pieces are laid once for each screen and kept.
23. **Android players**: whether their client has the two sprites is not known (`docs/rendering/targets.md`). Nothing is said of it in the editor, as of nothing else there.

---

## 5. The order to build it in

After the first three commits of the palettes (their model, their prefabs, their store). Each passes `pnpm check` by itself.

1. **fix: leave the empty rim of the game's white disc out of what is seen of it.** `getLayoutBounds`, and "A disc" in `docs/rendering/sprites.md` with the numbers of 2.1. Tests: a group of discs and rectangles has the frame of what shows; a single disc keeps its handles; snapping and aligning go by it.
2. **feat: make panels, buttons, frames, gradients, bars and windows out of TextDraws.** `packages/piece`. Tests with a made-up disc: the counts of 2.3; no seam, pixel by pixel, on the five screens, with a see-through color for what has no corner; the four sides of a frame alike at 24 places; corner 0, fully round, 40,000 random sizes and settings, in which no part is negative or reaches out of the piece; full at 0 and 100; the names; a snapshot of version 1 that nobody may change.
3. **feat: say of a group which piece it is, and save it where older editors leave it out.** `@satd/model`. Tests: byte for byte without pieces; round trip; every broken record is a plain group; a part keeps its owner through reading; the hash of a 0.2.0 project.
4. **feat: keep a piece together whatever changes it.** `trackCopies` for both owners, laying anew. Tests: each line of 2.7, one by one; random edits, after which every part is what the recipe gives or is by hand; a gesture that comes back.
5. **feat: lay a piece anew as it is resized, moved, copied and mirrored.** Tests: handles, W and H, with others, in a scaled group; paste into another project; duplicate; the grid; a part that is locked; one undo.
6. **feat: draw plain shapes of one group as one outline without the game's files.** Tests: a window, a button, two colors, a group that is none of ours; speed with 2,000.
7. **feat: put ready-made pieces on the canvas with the prefab tool.** Picker, drag, click, Enter, carrying, menus, hint. End to end in all three engines: P, pick, draw; the keys through both parts; a search; into a group; on the tab of a prefab.
8. **feat: set the colors, texts and corners of a piece in one place.** Its section, several, the lines of 2.6, put back, the caret after a button. Tests: each row; one step each; Mixed; axe, tooltips, keyboard.
9. **feat: read and write pieces in the text.** `packages/dsl`, `core/sheet/`, `docs/dsl.md`; three lines in `docs/ai.md` on the disc. Tests: grammar and problems; typing over a value; comments kept; the round trip on random documents.
10. **feat: let a prefab have settings that its copies follow.** `@satd/model`, `@satd/prefab`. Tests: a color to a text, a box and a piece; own value against a change of the original; by hand against a setting; removed; renamed; a prefab in a prefab; the version.
11. **feat: make a color, a text or a number a setting in the original.** The button, the popover, the section. Tests: one value everywhere in one step; no setting; the last use; focus after each.
12. **feat: set the settings of a copy.** Tests: rows, put back, several, behind and ahead, the command menu; two tabs.
13. **feat: keep what is ready-made round in the copies of a prefab, and its settings when one is made of it.** Traps 2 and 7, made unique.
14. **feat: write the settings of prefabs in the text.** `@settings`, `prefab-settings`.
15. **feat: say in the code how wide a bar is when it is full.** `@satd/pawn`. Tests: across, up, accents, comments off, the code compiles and reads back.
16. **doc: say what is ready-made** in the README (the sentence on prefabs, the row of the package) and in CONTRIBUTING: change a piece by its record alone; a recipe that shipped is never edited, a new one is version 2.

---

## 6. The drawings

Six. The game's letters where the kit has them. Corners are drawn as plain round shapes. Tabs, top bar and footer as in 0.2.0, palettes as in `study-palettes.md`. The background of the canvas is black unless said.

**1. The Prefab tool. 1440 by 900, dark and light.** Tab `Garage`, nothing selected, code closed. The Prefab button is on. The picker beside the toolbox: the search, **Ready-made** with six tiles in two rows of three (Rounded rectangle, 6 TextDraws; Rounded button, 7; Frame, 4; Gradient, 12; Progress bar, 2; Window, 9), **Your own** with Weapon card, 18 TextDraws, and Speedo, 9 TextDraws, with their dots. Foot: `6 ready-made, 2 of your own`, Import, and the line "Pick one and click the screen, or drag it there." On the canvas a window that is being built: a Window of 200 by 200 at 220, 90, title Garage.
*To click*: a tile closes the picker and turns the footer into the hint of 2.5.4; typing `bar` leaves one tile and `1 found`.

**2. A button and its settings. 1440 by 900, dark.** The window Garage, filled: a rounded rectangle of 168 by 60 at 236, 126, corner 6, in it a progress bar of 144 by 10 at 248, 160, full 60, two buttons of 66 by 22 at 248 and 326, 250, `Buy` in `0x6FB7E9FF` with letters in `0x10141FFF` and `Close` in `0x3A4656FF`. `Buy` is selected; its frame lies right on its edge. The section: `Rounded button`, `7 TextDraws`; Text `Buy`; Text color `0x10141FFF`; Color round, `sky`, of the palette Los Santos; Corner `R 6`; Ungroup, Make a prefab. Arrange and Place (248, 250, 66, 22) under it. Footer: `Buy  66 × 22 units | 198 × 53 px`.
*To click*: Corner to 0, 6 and 11 (fully round, and the number at the top right turns to 2, 7, 4); three colors; a click on the bar shows its section, where Full can be 25, 60 and 100.

**3. A color becomes a setting. 1440 by 900, dark.** The tab of the prefab `Weapon card`, pink icon. One card in the middle, 90 by 112: a rounded rectangle, a picture of a pistol, `Pistol`, `$1,200` in gold, a bar, the button Buy in gold. `card_price` is selected. In Text the row Color with the button at its end, in blue; its popover open: Name `Accent`, `Used in 3 places`, `No setting`, and no others, since the prefab has one color setting. The heading Text has the button too, blue. Tooltip on the pointer: "Setting: Accent".
*To click*: a click beside the card shows the state with nothing selected: `Settings of this prefab` with Name `Pistol`, Price `$1,200`, Accent gold, Stock `% 80`, each with its dots. Another color for Accent turns the price, the bar and the button at once.

**4. Three copies, each with its own. 1440 by 900, dark.** A project `Weapon shop` with three copies of the card at 170, 275 and 380, 150: Pistol $1,200 gold 80; Shotgun $2,800 `0x5AA9FFFF` 45; Rifle $5,500 `0xE5484DFF` 10. The third is selected: `Copy of Weapon card`, Name `Rifle`, Price `$5,500`, Accent, Stock `% 10`, each with the button that puts it back; Edit the original, Make unique; Put back. Layers: three groups with the prefab's icon, 18 each; Global 54 / 2048.
*To click*: each card shows its values; the button at Accent gives it the prefab's gold.

**5. The six as a player sees them. A sheet of 1440 by 900, no editor around it.** Each piece large on a mid gray, its name and its number of TextDraws under it. Below, one rounded rectangle at 4:3, 16:9 and 21:9, "round on 16:9, where it was made". At the right, small, the same panel at 70%: "a see-through color shows how it is made".

**6. What is said when it matters. Four crops on one sheet, dark.**
a. Under the rows of a panel: "Made for 16:9, and this screen is 4:3." with `Fit to this screen`.
b. A list with two changes by hand, `button_top_left` Color and `button_label` Letter size, each with its button, and `Put back`.
c. Drawing 2 without the game's files: the window, the panel, the bar and the buttons as single lines.
d. The section `Settings of this prefab` with none.

Only 1 is needed in the light look: tiles, headings and pictures lie on a light ground there. The rest is made of fields the look has already.

---

## 7. What could not be looked at

- Real files were at hand for 21 libraries and `hud.txd`. `LD_DUAL`, `LD_CHAT`, `LD_RACE`, `particle` and the menu libraries were only seen as pictures others took of them, so whether their textures are flagged as having alpha is not known. None of them is used.
- Nothing was seen in the running game. All pictures come from the project's own painter, which was held to pictures of the game. That a sprite with no alpha is solid after a box is read from the code of the game and not seen.
- The click areas are computed by `getClickArea`, by the rules in `docs/rendering/selection.md`, which were read and not measured.
- Edges are drawn hard. With antialiasing on they are smoother, and parts that meet share each sample, so no seam is expected. Not tried.

---

## 8. Two questions for the owner

1. **Where is a button clicked?** On its label, as wide as the button and from the top of its letters down to its lower edge. The label lights up, there is one id to test, and it takes no more TextDraws. The upper quarter of the button is not clicked then: the game counts from where the letters start. One more TextDraw under the button could close that gap on every screen, but it would not light up, and the script would have two ids where the label lights up too. *I would leave it at the label*: a button that answers to the pointer is worth more than the strip.
2. **A rounded corner cannot be see-through without showing how it is made.** The game has a white disc and no quarter of one. The other way is stairs of flat strips, 11 TextDraws for a panel in place of 6, and they look like stairs. *I would keep the discs*, take any color that is given, and say it under the color, with the way out: a corner of 0 has nothing that overlaps.
