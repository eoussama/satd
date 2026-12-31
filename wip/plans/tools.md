# Study "tools": the color picker (I), the zoom tool (Z), distances (Option/Alt), repeat in a grid

State looked at: wt/release (0.2.0). Everything below was read in that code, and what is measured was measured with that build. Pictures and numbers for whoever draws are in `work-tools/for-the-drawings/`.

## 0. Changes after the drawings (31 Dec, 12:15 UTC, BINDING: where this and a later section differ, this holds)

The owner has seen the drawings and said yes to them as they are. The drawings are the measure for how it looks: `ui030/draw-one/shots/`, `ui030/draw-two/shots/` (pictures) and `ui030/draw-*/project/*.dc.html` (what is clicked). These points came out of drawing it:

- Section 6, distances: list the numbers by the one rule of T24. The plan has 211.89 where that rule gives 211.9.
  Why: The drawing shows the plan's numbers, and the editor would show others.
- 2.4 (48): fix the place of the grid popover as 8 px from the side panel and 84 px from the top, the mirror of the picker of a tool.
  Why: It is drawn so. With the rule above, everything that floats beside a panel then has one distance.

## 1. What it is

**Color picker.** Press I, or the pipette in any open color, and point at anything on the screen: a small magnifier shows the pixels there and which color you would get. A click gives that color to what is selected, or copies it when nothing is. From a TextDraw you get the color it was really given, `0xF2C14EFF`, and not the shade that is left of it on the screen; from the picture behind and from the HUD you get what you see.

**Zoom tool.** Press Z: a click zooms in at that place, with Option/Alt it zooms out, and a frame that is dragged fills the view. It stays taken up until you take another tool, or only for as long as you hold Z.

**Distances.** With something selected, hold Option/Alt and point at something else: pink lines and numbers say how far apart the two are, or how far the one is from each side of the other. Pointing at nothing measures to the edges of the screen.

**Repeat in a grid.** Turns what is selected into columns and rows with gaps between them. You type four numbers, see the real thing on the canvas while you do, and keep it or not. One undo takes all of it back.

## 2. How it works

### 2.0 Where the two tools stand

1. The toolbox has two more buttons in its upper part, under Select and Hand and over the line: **Zoom** (icon `ZoomIn`) and **Color picker** (icon `Pipette`), in the color Select and Hand have. Nothing else of the toolbox changes, and there is no second line. Order from the top: Select, Hand, Zoom, Color picker, line, Text, Box, Sprite, Model, Prefab.
2. Their tooltips are `Zoom  Z` and `Color picker  I`, with the shortcut as the user set it. The one that is taken up is filled with the blue, as every tool is.
3. The commands are `Zoom tool` (shortcut `z`) and `Color picker` (shortcut `i`), both in the group Tools of the shortcuts and in the command menu. Other words they are found by: zoom tool: `magnifier, magnify, loupe, zoom in there, zoom to an area`; color picker: `eyedropper, dropper, pipette, sample, take a color, pick a color from the canvas`.
4. One tool is taken up at a time: Select, Hand, Zoom, Color picker or one that draws. Pressing the key or the button of Zoom or of the Color picker again puts it down, as the Hand does. V, Escape and any other tool put it down too. What is selected stays selected.
5. I and Z are free today (taken without a modifier: B H M P S T V, `[`, `]`, arrows, Enter, Escape, Delete, F2, page keys). Whoever gave I or Z to something else keeps that: a shortcut the user gave goes before one a later version brought (`rank` in `packages/keymap/src/helpers/keymap.helper.ts`), and the settings say so beside it as they do now.

### 2.1 Color picker

**Which color it takes**

6. The rule: *the color the thing on top was given; where nothing was given one, the color that shows.*

| Under the pointer | What is taken | What the magnifier calls it |
| --- | --- | --- |
| Letters of a text | The color of those letters: the text color, or that of a token such as `~r~` before them, alpha included | `Text of shop_title` |
| Its outline or shadow | The background color, alpha included | `Outline of shop_title`, `Shadow of shop_title` |
| Its box | The box color, alpha included | `Box of shop_back` |
| A sprite | The pixel of the texture times the tint, before it is blended with what is behind. For a white texture that is the tint itself | `Picture of slot_icon` |
| A model preview | The pixel of its picture times the tint, before it is blended | `Model of car` |
| A color behind (Black, White, Color) | That color | `Background` |
| The picture behind | The pixel that shows | `Background` |
| The HUD, the chat, the kill list | The pixel that shows | The name the HUD menu has for it: `Money`, `Map`, `Chat`, `Kill list` |
| The checkerboard, or off the game's screen | Nothing | `Nothing here` |

7. Why the color that was given, and not the one that shows, which is what Figma takes. In the sheet that holds fonts 1 and 3 (1 is the one a TextDraw starts with) no part of a letter is more opaque than 221 of 255. So the color of such a text is **never** on the screen, at any size: in the shop of the guide at 1920 × 1080, 1280 × 720, 1024 × 768 and 800 × 600 not one pixel of `$1,200` or of the title has `F2C14E`, and the nearest over black is `D4AA47`. In fonts 0 and 2 it is in 35 to 43 % of the pixels of the letters, and a blend in the others. A box of `0x10141FE0` shows as `0E121B` over black and as `171D29` over a blue gray, and its alpha is gone. Whoever scripts wants the number that is in the code. And in the outline view, or without the game's files, what shows are the editor's own lines, whose colors are nobody's.
8. What is "on top" goes by what the game paints there, pixel by pixel, from the top of the display list down. A letter, a sprite and a model count where they cover at least an eighth of the pixel (32 of 255): between the strokes of a letter you get the box behind it, and through the see-through part of a sprite what is under it. A box counts all over, however faint, unless its alpha is 0.
9. Hidden TextDraws are not there. Locked ones are: a lock keeps a TextDraw from being changed, and this only reads it.
10. A color of a palette stays one: where the taken color is the very color the TextDraw was given, and that is a color of a palette, what is taken is the palette's color, and the magnifier has its name before the number: `gold  0xF2C14EFF`. Where a palette's color cannot go (the background of the project) its value is taken. A pixel never becomes a palette's color by itself, even if the numbers match.

**The magnifier**

11. It is beside the pointer, its corner 16 px to the right of and below it; at the right and bottom edge of the canvas it goes to the other side. It is 132 px wide: 11 × 9 pixels of the game's screen, each a square of 12 px, with no smoothing. The pixel in the middle has a frame of 1 px white in 1 px black. Under them, on the ground of a popover: a swatch of 14 px on squares, the color, and in the second line, muted, what it is. Long names end in an ellipsis.
12. It shows the screen as the game paints it: background, HUD, TextDraws, chat, and nothing of the editor (no guide, frame or handle). A color a TextDraw was given is written `0xF2C14EFF`. A color that only shows has no alpha and is written `#4C8373`.
13. In the outline view, or where a texture is not there yet, a letter is a full block in its color and a picture a full block in its tint, and that color is what is taken.
14. A pixel is one of the target screen, not of the display. At 35 % one step of the mouse is three of them, so the wheel, Space, the pinch and every zoom shortcut work as ever while the tool is taken up, and the arrow keys go one pixel at a time.

**Taking it**

15. The cursor is the crosshair the drawing tools have. A click takes the color. With a finger or a pen: press, slide, let go; the magnifier is over the finger then. What counts is where it is let go of. A second finger gives it up and moves the canvas.
16. With the keys: the arrow keys move the point by a pixel, with Shift by ten, and the canvas follows once it leaves the view; Enter takes the color. Without a pointer on the canvas it begins in the middle of the view. After a rest a screen reader is told the color and what it is of: `0xF2C14EFF, text of shop_title`.
17. After a color was taken the tool is put down, as a tool that draws is. `Nothing here` takes nothing, and the tool stays.
18. Escape, V or the key again: nothing is changed.

**What it is given to**

19. Called with I, the toolbox or the command menu, each selected TextDraw gets it as its main color:

| Kind | Field | Step in the history |
| --- | --- | --- |
| Text (also one with a box, such as a button) | Text color | `Change color` |
| Box | Box color | `Change box color` |
| Sprite, model preview | Tint | `Change tint` |
| Several kinds at once | Each its own | `Change color` |

A group counts as all the TextDraws in it, as it does for every color in the properties. It is one step, whatever the number. A copy of a prefab has the color as its own from then on, as with any change of it.

20. Called from a color, it goes to that color and no other: the pipette is in the popover of **every** color of the properties (text color, box color, tint, the color of outline and shadow, the one behind a model, the project's background) and of a palette's color. It is a button of 32 px at the left of the hue and the alpha slider, which get shorter by it, so the popover stays as large as it is. Its tooltip is `Take a color from the canvas  I`. Pressing I while the popover is open and no field is typed in does the same. The popover closes, so that nothing covers the canvas, and stays closed once the color is taken; the keys go back to the swatch. If something else is selected meanwhile, 19 holds. The hover color in the preview has no pipette, since the canvas is not there.
21. The alpha: a color a TextDraw was given brings its own. A pixel of a picture or of the HUD has none, so each TextDraw keeps the alpha it has, as Figma keeps the opacity of a fill; one that is at 0 becomes solid. The project's background stays solid as ever.
22. With nothing selected the color is copied as Pawn writes it, `0xF2C14EFF` or `0x4C8373FF`, and a toast says `Copied 0xF2C14EFF`.
23. The status bar has what a click does, where the drawing tools have it, with the pipette before it:
    - `Click to take a text color for pistol.` / `a box color` / `a tint` / `a background color`
    - `Click to take a color for 12 TextDraws.` (one kind: `a box color for 12 TextDraws`)
    - `Click to copy a color.` with nothing selected; `Click to take a background color for the screen.` from the project's background
    - and after it, where there is room: `The arrow keys go by a pixel, Enter takes it.`
24. The browsers' EyeDropper has no part in it. Only Chrome and Edge have it, it gives the shade on the display and no alpha, it knows no TextDraw, and the editor is the same in every browser. One way, everywhere.

### 2.2 Zoom tool

25. **Click**: one step in, to the next stop there is already (25, 50, 75, 100, 150, 200, 300, 400, 600, 800 % and so on), and the place under the pointer stays under it.
26. **Option/Alt and click**: one step out, the same way. The cursor is `zoom-in`, and `zoom-out` from the moment Option/Alt goes down.
27. **Drag**: a frame, drawn as the one that selects, with the zoom it comes to as its number (`381%`). Letting go fits the canvas to it, with nothing left free around it but the rulers. A frame of less than 3 px is a click, a very small one stops at 6400 %. Option/Alt makes no difference to a drag. Escape in the middle gives the frame up and keeps the tool.
28. **Double click**: two steps. There is nothing special to it.
29. **Wheel, pinch, Space, middle button**: as with every tool. Space held is the hand, and after it the zoom tool goes on.
30. **Right click**: the menu of the canvas, as ever.
31. It stays taken up after a click and after a frame, as the hand does. **Held**: if Z was down when the zoom was made, letting go of it brings back the tool there was before. A tap keeps it.
32. While it is taken up nothing is pointed at, pressed or moved: no hover frame and no handles, what is selected keeps its frame. A guide still comes out of a ruler. Enter edits what is selected, as without a tool.
33. One finger: a tap zooms in, a slide draws the frame.
34. Nothing of it is a step of the history: the camera is none.
35. Status bar: `Click to zoom in there.` and after it `Alt and click to zoom out, drag to fill the view with a frame.` (`Option and click …` on a Mac.)

### 2.3 Distances

36. They show while all of this holds: Option/Alt is down, something that shows is selected, Select is the tool, the pointer is over the canvas, and nothing is pressed. No click, no setting, no mode.
37. **From** what is selected: the rectangle around all of it that shows. **To** what is pointed at: by the rule of a click, so a group as one, or what is right in it once you have gone into it, and with Control/Command the TextDraw itself. Locked ones count here, which a click passes through, since a panel behind a screen is often locked and is what one measures to. Guides do not count: the pointer looks through them.
38. Where nothing is pointed at, or only what is selected, it is measured **to the game's screen**.
39. **The bounds are those that catch, align and spread**: `getTextDrawBounds`, which is everything the game draws of a TextDraw, its letters with outline and shadow, and its box with the pixels the game adds. Not the click area, and not the room a text without a box is given to wrap in. So the number is the one the pink gaps show while something is dragged, and the one Repeat in a grid is given. In the shop, `M4` is 11.76 wide and its frame with the handles 204, since its right edge is set for the click: while distances show, the frame of what is selected is drawn around what is measured, without handles.
40. What is drawn:
    - **Apart on one axis only** (side by side, or one over the other): one line, the gap, in the middle of the stretch the two share.
    - **Apart on both**: two lines, across and down, each from the middle of the side of what is selected to the level of the other, and from there a dashed line to its corner.
    - **One in the other, or over it in part**: four lines, left to left, right to right, top to top, bottom to bottom.
    - 0 is written as `0`, with no line.
41. The numbers are canvas units, as a script counts and as the gaps are told while dragging, whatever the rulers count in. Up to two decimals, and none that only rounding made: `13.33`, `12.55`, `10`.
42. The look is that of the gaps there are: the pink `--guide` with a dark edge, small ends, the number on a pink label. What is pointed at has a pink frame of one line in place of the blue one. A number stands in the middle of what of its line is in view.
43. Option/Alt can go down before or after the pointer is there, and the lines come and go at once with the key. Escape is not needed.
44. They go along with what is changed meanwhile: Option/Alt and an arrow key nudges by a pixel of the screen, and the numbers follow. So do the shortcuts that align (`Alt+A` and the rest).
45. **Beside "Alt and drag duplicates"**: nothing changes there. Pointing shows distances, with the copy cursor it has today; from the press on they are gone, and a drag makes a copy and shows its own gaps.
46. Not on touch, which has no such key. For the keyboard and a screen reader the position and the size in the properties say the same.

### 2.4 Repeat in a grid

47. The command is `Repeat in a grid`, in the menus `Repeat in a grid…`, with the icon `Grid2x2Plus`, right under Duplicate: in the Edit menu, the menu of the canvas and that of the layers. Shortcut `Ctrl+Shift+D`, `⇧⌘D`: the one of Duplicate and Shift. Other words: `array, tile, rows, columns, slots, inventory, shop, table, step and repeat, duplicate many`. It is available when something selected shows.
48. It opens a popover at the top right of the canvas, beside the side panel, 248 px wide, as the picker of a tool stands beside the toolbox:

```
[icon] Repeat in a grid
Columns    × 4
Rows       × 3
Gap        X 10    Y 10
12 in all, 48 TextDraws
              Cancel  [Repeat]
```

    The fields are the number fields of the properties: typed, stepped with the arrow keys and the wheel, scrubbed by their letter. `Repeat` is the filled button. Columns has the focus and is selected as it opens.
49. **The canvas shows the real thing from the start**: the copies are in the document as an open gesture, so letters, colors, the layers, the counts and the warnings are those there will be. Each change of a number shows at once; what is typed counts on Enter, on Tab and when the field is left, as in every field.
50. It starts with 4 columns and 3 rows, or fewer where the screen has no room for them from where it stands (a list row 204 wide gets 1 × 3), and gaps of 8. After that, with what was used last in this window.
51. **Keeping it**: `Repeat`, Enter while nothing is being typed, or a press anywhere else. **Giving it up**: `Cancel`, or Escape while nothing is being typed. Panning and zooming leave it open: the wheel, the middle button, the hand tool, the zoom shortcuts. Undo, or any other change of the document from elsewhere, closes it; undo takes the grid with it.
52. **Where the copies go**: what is selected is the first one and does not move. The others go to the right and down, row after row. The step is the size of all of it (bounds of 39) and the gap, so a gap of 10 measures 10 with Option/Alt. Positions have two decimals at most (`256.67`), as Space out leaves them; the rounding of drags is not applied, since it would make the gaps differ from what was typed. Everything of one copy goes the same way, so the parts keep their distance.
53. Gaps can be below 0, for copies that lie over one another in part. The step from one to the next is never less than 1 unit, so that none hides the one before.
54. **What is copied**: what is selected and shows. A hidden one is left out, as in a drag with Alt; a copy of a locked one is not locked.
55. **Names**: each part keeps its name and gets a number that goes on: `slot_box`, `slot_box2` … `slot_box12`; `row_1` → `row_2` … `row_12`. All parts of one copy get the **same** number, the next that is free for all of them, so that `slot_icon7` belongs to `slot_price7`. Where what is repeated differs by its number alone (`btn1`, `btn2`, `btn3`), the numbers go on in order: `btn4`, `btn5`, `btn6`. Names stay within 31 characters by losing the end of the word, never the number.
56. **Groups**: a group gives groups, `slot 2` … `slot 12`, beside it. Loose TextDraws stay loose, in the group the originals are in. The grid is not put in a group: afterward all of it is selected, originals included, and Ctrl+G / ⌘G is one key.
57. **Copies of a prefab** give copies of that prefab, which follow it, with what was changed on the one that is repeated. As Duplicate has it.
58. **Order**: the copies come right after what is repeated, first the first row from the left. So the code has them in reading order, and the last one is on top in the layers.
59. **Limits**: the grid never grows past what the server holds of a scope, what is in the project included. Then the canvas stays at the last one that fits, `Repeat` is disabled, and in place of the count stands `That makes 2100 global TextDraws. A server holds 2048.`, or `That makes 300 per-player TextDraws. A player has room for 256.` The 200 textures and the rest are said in the issues, as ever.
60. 1 × 1 changes nothing, and `Repeat` is disabled.
61. **Undo**: one step, `Repeat in a grid`. After an undo the popover remembers the numbers.
62. A screen reader is told once it is kept: `Repeated in 4 columns and 3 rows, 12 in all`.

## 3. What it changes in what is kept

- **Document, project file, text format, prefabs: nothing.** No new property, no new statement, no new field. A grid is no object: it leaves plain TextDraws and groups. Settings: nothing new is kept but the shortcuts, which are kept already.
- The text beside the canvas gets the copies as those of Duplicate are written today, after the original, which keeps the way it was written:

```text
@group slot {
  origin: 200 140;
  shadow: 0;
  letter-size: 0.18 0.8;

  slot_box { text-size: 44 0; letter-size: 0 4.2; use-box: true; box-color: #10141FE0; }
  slot_icon { font: 4; text: "LD_SPAC:white"; position: 4 3; text-size: 36 18; color: #F2C14EFF; }
  slot_name { text: "Pistol"; position: 4 22; text-size: 40 8; selectable: true; }
  slot_price { text: "$1,200"; position: 4 30; color: #F2C14E; }
}

@group "slot 2" {
  slot_box2 {
    position: 256.67 140;
    letter-size: 0 4.2;
    text-size: 300.67 0;
    use-box: true;
    box-color: #10141FE0;
    shadow: 0;
  }
  …
}
```

- The Pawn code, for that second one:

```pawn
// slot 2
slot_box2 = TextDrawCreate(256.67, 140.0, "_");
TextDrawLetterSize(slot_box2, 0.0, 4.2);
TextDrawTextSize(slot_box2, 300.67, 0.0);
TextDrawUseBox(slot_box2, true);
TextDrawBoxColour(slot_box2, 0x10141FE0);
TextDrawSetShadow(slot_box2, 0);
```

  With `Arrays` in the export options they are places of the array of their scope, in the same order.
- Files of 0.1.0 and 0.2.0 open as they do. A file saved after any of this opens in 0.2.0 with everything in it. Settings with a shortcut for a command an older editor does not have bind nothing there (`createKeymap`).

## 4. What it must agree with, and the traps

**The tool that is taken up** (`state/tool.state.ts`, `core/enums/tool-kind.enum.ts`)

- T1. Today `tool !== null` means "it draws" in many places. Give the two their own kinds in a new enum, `EStageTool` (`ZOOM`, `COLOR`), have the store hold `TToolKind | TStageTool | null`, and ask `isDrawTool(tool)` where drawing is meant, so that the type check finds each place: `core/tool/pointer.helper.ts` (`findOver`, `refresh`, `onPointerDown`, `begin`, `onClick`, `finishDrawing`), `core/commands/edit-content.command.ts` (Enter would *put a TextDraw* with the zoom tool), `core/commands/context.helper.ts`, `deselect.command.ts` (Escape puts the tool down: keep), `create.helper.ts`, `core/stage/hover.helper.ts` (nothing hovered: keep), `state/stores.helper.ts` (`followDrag`), `components/layout/status-bar/StatusBar.tsx`, `components/tools/tool-box/ToolBox.tsx`, `core/command-menu/root.helper.ts`.
- T2. `core/announce/change.helper.ts` takes "the tool was put down and the document changed" for something drawn (`isDrawn`), and says `Drawing is off` for any tool that is put down. Both ask `isDrawTool`; the two new ones say `Zooming is off` and `Picking a color is off`, and as they are taken up the words of the status bar.
- T3. `hand` lives in the view store. Taking up either turns it off, as `takeTool` does; `selectToolCommand` and `handToolCommand` put them down with `take(null)` already.
- T4. Holding Z: a command does not know its key. `runKeyPress` gives back the command that ran; where it is called, keep `event.code` and the tool before for `ZOOM_TOOL`, and on `keyup` of that code, if a zoom was made since, take the earlier tool again. On `blur` forget it. A key the user set works the same.

**Reading a color** (`packages/raster`, `packages/layout`, `core/stage`, `core/hud`, `core/shot/paint.helper.ts`)

- T5. Do not read the graphics card. `readScreen` of `@satd/renderer` is there for it, but it is slower, not there in the outline view, cannot tell what was given, and what Firefox and Safari hand out of a canvas can be made imprecise on purpose against tracking. The page has every texture (`TEXTURES` of `core/game/textures.helper.ts`), and `@satd/raster` is the reference for the pixels.
- T6. The magnifier: give `paintDisplayList` an area, so that it paints only that part, on a surface as large as the part. It has to walk **all** of the list for the state the game leaves (`blending`, `linear`, `address`), or a sprite without alpha after a box outside the area is blended wrongly; only the painting is skipped. Go by `getRuns` and `readPlace` and not by `list.commands`, which would make an object of each of 25 000 glyphs. Tried: 0 of 255 apart from the whole picture at 3000 places.
- T7. What is on top: a new `findColorAt(list, textures, pixel)` in `@satd/raster`, from the last run to the first; how much of the pixel a glyph or a picture covers is its alpha painted alone in white on one pixel. It gives the TextDraw, which command, and the color. A sprite the game paints solid, whatever its alpha says, is solid here as well, which the state of T6 tells. Which print a glyph is of (line, outline, shadow) is told by `prints[].kind` of the layout, which the field for a palette's color (text color or background color) goes by too.
- T8. Textures that are not there: hand in a sheet or a picture of one white texel, and the letter or the picture is a block of its color. No case of its own in the rule.
- T9. The rest of the magnifier is a small canvas made with `willReadFrequently`: the background and the HUD images that are not `isOver`, the painted TextDraws over them, then the `isOver` ones. The picture behind is laid over the screen by `getCover` or stretched, as `paintBackdrop` does, with the same smoothing. Only for a pixel nobody was given a color for, that one pixel is read.
- T10. A Firefox set to resist fingerprinting gives stripes for what is read (`givesBack` in `core/shot/paint.helper.ts`, to be shared). Then colors of TextDraws work as ever, and a click on a picture or the HUD takes nothing and says `This browser is set to keep sites from reading pictures, so no color can be taken from one. Allow it for this site.`
- T11. Safari writes to the clipboard only in the click itself: take the color in the `click` of the canvas and in the `keydown` of Enter, and call `copyText` before anything is waited for.
- T12. The keys: while the picker is taken up the arrow keys would nudge what is selected and Enter would edit it. They are heard on the way down (as `onKeyDown` of `pointer.helper.ts`), only while the canvas has the focus, and stopped there.
- T13. From a color: the popover gives the focus back to its swatch as it closes, and Enter would press that. Close it with `finalFocus` off and give the focus to the canvas; give it to the swatch once a color was taken or the tool put down, if the swatch is still there.
- T14. What a color goes to is an edit and not a color, since each TextDraw keeps its own alpha (21): `textdraw => field.write(textdraw, …)` through `changeField`, so a field that is of some of what is selected changes those alone. The main field of a kind is one table beside `KIND_COLOR_FIELDS`: text → `text`, box → `COLOR_FIELDS.boxColor`, sprite → `sprite`, model → `model`, by `getTextDrawKind`.
- T15. With palettes: the picker hands on a value, or a value and the palette color it is. Whatever sets a palette's color on a field is the one function of that part; the picker has none of its own.
- T16. The magnifier is one component beside `ToolGhost`, moved without rendering, as `followCarried` does. It is `aria-hidden`; what it says goes through `say` of `state/announce.state.ts` after a rest.

**Zoom** (`packages/viewport`, `state/view.state.ts`)

- T17. `zoomIn` and `zoomOut` of `@satd/viewport` take the place that stays already: the view store only needs to be given it. `fitCamera` takes a padding: `fitView` has 32 px fixed, and the frame wants 0. Rulers are left free by the insets.
- T18. The frame is `createMarqueeDrag`'s drawing with another end: a new `EDragKind.ZOOM`, `marquee` with no ids. `getFramed` of `frame-painter.helper.ts` frames what a marquee would select in place of what is selected, which must stay framed here: hand it the ids that are selected.
- T19. Option/Alt and click: `alt-key.ts` counts the press as a use, so no menu opens. Nothing to do.

**Distances** (`core/tool/pointer.helper.ts`, `core/utils/alt-key.ts`, `packages/snap`, `core/stage/tool-painter.helper.ts`)

- T20. **Firefox on Windows and Linux opens its menu bar as Alt is let go of.** `watchAltKey` keeps it from that once the pointer *moved* with Alt held, but holding Alt with the pointer at rest is the usual way to measure. Tried in the real Firefox: the page is pushed down by 25 px and the next key goes to the bar; with the release kept from it, it is not. So `watchAltKey` counts "distances showed while it was held" as a use as well. Alt alone with nothing selected opens the menus as ever.
- T21. Alt is a key of its own for typing: Option+E types an accent on a Mac. A press of Alt while something is typed in (`takesKeys(document.activeElement)`) shows nothing; a move of the pointer over the canvas with it held does.
- T22. `hover.helper.ts` leaves out what is locked. Distances ask `findTextDrawAt` themselves with only the hidden ones left out, then `readReach(isDeep)`. The blue hover frame is not drawn meanwhile.
- T23. In the game view a frame lies around whole pixels (`getShownRect`). The lines end there, the numbers come from the exact rectangles: that is what `paintGuides` does with its gaps (`toEdge`). Paint them with it.
- T24. The numbers: a grid of gap 10 measures 9.993 at one place and 10.003 at the next, since positions have two decimals. Tell a distance with `toNeat(value, 2 × DRAG_TOLERANCE / unit)`, and have the gaps of a drag, which use `toFixed(2)` today, go through the same function, or the two would say 10 and 9.99 of one gap.
- T25. The rectangle around thousands of selected ones is not to be worked out with each move: keep it by the selection and the layout, and change the store only when what is pointed at is another. Then nothing is drawn while the pointer moves within one thing.
- T26. At 100 % the lines to the edges of the screen leave the view, and `paintLabel` would push all their numbers into the corners: work out the middle of the part that is in view first.
- T27. `measureRects(from, to)` belongs in `@satd/snap`, as pure geometry: the gaps as `ISnapGap`, and the dashed ones.

**Grid** (`core/document/document.helper.ts`, `core/arrange`, `packages/history`)

- T28. `duplicateTextDraws` puts a copy right after its original. Called once for each cell it would give the cells the wrong way around, and cost the document each time. Let it take a list of offsets, one for each copy, and Duplicate be the case of one: names, groups, copies of prefabs (`shiftCopies`, `without`), traces and ids stay in the one place that knows them.
- T29. Move with `moveTextDraw` / `shiftTextDraw` and never by `position` alone: the right edge of a box and of a text with one is a place of its own (`text-size: 300.67 0` above).
- T30. The offset of a cell is worked out as `placeParts` does it: from the whole distance and not from the cell before, made neat with `holdNeat` for the first TextDraw of the cell and the same for the rest.
- T31. Names: `findFreeName` finds the numbers one by one, and `icon2` could stand beside `price3`. First look for one number for all, comparing the words as they are *after* they were cut to 31 characters: two long names that differ at their end become the same word, and a search for one number would never end. Those go on one by one.
- T32. **A gesture that is open swallows the next one**: `beginGesture` in the middle of one changes nothing, and a drag on the canvas would then be made of the document *before* the grid, which would be gone. So the grid is settled before anything else hears of a press: a `pointerdown` heard on the way down at the window, by the main button, outside the popover, and not with the hand tool on.
- T33. The history ends a gesture by itself when anything else is recorded or undone. The popover listens for `history.gesture` becoming null and closes. A tab that is left settles it first (`core/tabs/work.helper.ts`), or the project would come back with a gesture open and the announcer would wait for its end for good (`watch.helper.ts`).
- T34. Do not `hold` the panels as a drag does: the layers and counts are to be seen growing, and it is quick enough (below). Changes within one frame are drawn once. The text beside the canvas is written once the grid is kept, as after a drag (`isDragged` of `core/sheet/sync.helper.ts`), and the live Pawn code goes along up to 500 TextDraws.
- T35. Fields of the popover take Enter and Escape first (what is typed), then the popover. An Escape that gives up on something typed goes no further already, and in a `role=dialog` the field keeps the focus. For Enter the popover looks on the way down whether the field says `data-settled`: only then it keeps the grid. `Ctrl+Enter` stays the preview: `isFieldEnter`.
- T36. `Ctrl+Shift+D` bookmarks all tabs in Firefox, Chrome and Edge, and adds to the reading list in Safari. Tried in the real Firefox: once the page keeps it from the browser, as every shortcut does, nothing of the browser opens. It is none of those browsers keep to themselves (`RESERVED_SHORTCUTS`). To be tried once in Safari on a Mac.
- T37. The popover hangs on the right edge of the stage and not on the side panel, which can be closed, and lies over the canvas in a narrow window.

**Everywhere**

- T38. `complete.test.tsx` wants each command in the menu; `tips.spec.ts` each icon button, with `data-command`; `accessibility.spec.ts` and `keyboard.spec.ts` the popovers. `CONTRIBUTING.md` says today that commands that take up a tool "draw", and what Alt is watched for: both sentences change.
- T39. For the languages that come later: the sentences of the status bar are written whole, one for each color (text, box, tint, background, any) and one each for several, with nothing put in but the name and the number. No `a ${noun} for`. The same for `Text of`, `Box of` and the rest. The magnifier and the popover grow in height, not in width, with longer words.

### Measured

Without a graphics card, on 4 busy cores: a real machine is faster. Milliseconds, the middle one and in brackets the 95th of 100.

| | Chromium 159 | Firefox 153 | WebKitGTK 2.52 |
| --- | --- | --- | --- |
| One pixel from the graphics card, after a paint (`readPixels`) | 3.5 (7.5) | 8 (19) | 2 (7) |
| 9 × 9 from it, nothing painted since | 0.4 (3.6) | 1 (4) | 0 (1) |
| All of 1920 × 1080 from it | 8.9 (15.7) | 11 (13) | 1 (2) |
| One pixel of the canvas behind, just drawn | 5.7 (10.8) | 0 (0) | 0 (1) |
| The picture behind on the small canvas, and one pixel of it | 0.1 (0.3) | 0 (1) | 0 (1) |
| Same pixel as the whole picture drawn | yes | yes | within 1 of 255 |

The clock of Firefox counts whole milliseconds and that of WebKitGTK two. EyeDropper: Chromium alone.

- The 9 × 9 pixels of the TextDraws, painted by `@satd/raster` in Node: 0.005 ms for the shop, 1.0 ms (2.1) for 2048 TextDraws with 25 088 things to paint. Finding what is under the pointer, which every move does today, takes 0.15 ms there. The rule of 6 for one pixel: 0.03 ms in the shop.
- How much of the letters shows the color of the text: `Desert Eagle $1,200` over black at 1920 and 1280, letter sizes 0.24 × 1.05, 0.48 × 1.12 and 1 × 4. Fonts 1 and 3: 0 % every time. Fonts 0 and 2: 35 to 43 %.
- What the rule gives in the shop at 1920, 1280 and 800: over every pixel of the title, a price and a button exactly two colors each, the one of the letters and the one of the box. 35 % of the rectangle of `$1,200` is letters, 54 % of that of the title: with the magnifier they are easy to hit.
- The grid as an open gesture in the editor, from the change to the picture, with everything around the canvas rendering: 48 TextDraws 0.05 to 0.1 s, 240 0.1 to 0.2 s, 1024 0.15 to 0.35 s, 2048 0.25 to 0.4 s. Giving it up: 0.05 s.

## 5. The order to build it in

Each is one commit, with its tests; `pnpm check` holds after each.

1. `feat: hold tools that draw nothing in the tool store` (T1, T2). No button yet. Tests: every place named in T1 with a `ZOOM` in the store; Enter puts nothing; Escape puts it down; what is announced.
2. `feat: add the zoom tool` (toolbox, command, click, Alt, frame, held key, status bar). Unit: stops around a place, the fit without padding, the held key with another shortcut and with a blur. e2e: the place under the pointer stays; frame; Alt cursor; Space in between; a tap by touch; a guide out of the ruler meanwhile; both looks in `tips`. In Firefox and WebKit as well.
3. `feat: measure two rectangles` in `@satd/snap`. Unit: apart on x, on y, on both, inside, around, over in part, touching, equal, no size.
4. `feat: tell a distance without the noise of rounding` (T24), for the gaps of a drag too.
5. `feat: show distances with Alt held` (T20 to T26). Unit: to a locked one, a group, into a group, nothing, the selected one; the rectangle of a text with room. e2e: numbers against known places; Alt before and after the pointer; lines gone on the press and a copy made by the drag; the arrow keys with Alt. Firefox with a real pointer: at rest, no menu bar; with nothing selected, the menu bar.
6. `feat: paint a part of a display list` in `@satd/raster` (T6). Unit: a part is the same bytes as the whole picture, at random places of the test screens, with the sprite after a box.
7. `feat: find which color is on top at a pixel` (T7, T8). Unit: letters, between letters, a token color, outline, shadow, box, faint box, alpha 0, sprite see-through, sprite white, model, missing textures.
8. `feat: add the color picker` (toolbox, command, magnifier, keys, what is selected, copying). Unit: the main field of each kind, mixed kinds, alpha kept, alpha 0, a group, a copy of a prefab, one step. e2e: with and without game files, over a picture, HUD and chat, the checkerboard, off the screen, arrow keys and Enter, touch, nothing selected and the clipboard in all three engines, resisted fingerprinting in Firefox.
9. `feat: take a color from the canvas out of a color` (the pipette in `ColorPicker`, T13, T14). e2e: each color of the properties, the background, the focus after taking and after Escape, I in the popover, none in the preview.
10. `feat: duplicate to several places at once` (T28 to T31), Duplicate through it. Unit: Duplicate as before in every test there is; order, names, one number for all, long names, groups in groups, copies of prefabs with parts left out.
11. `feat: repeat what is selected in a grid` (popover, live, limits, T32 to T37). Unit: the start numbers, the limits of both scopes, gaps below 0. e2e: live, Enter, Escape, a press elsewhere, a drag right after, undo and redo, a tab change, text and Pawn beside it, wheel and pan while open, 2048.
12. `doc:` README (one line each under "What it does"), CONTRIBUTING (T38, and that colors are read from the display list and never from a canvas). With palettes in: the name in the magnifier and the link (10, T15).

Palettes do not have to be there first: 8 and 9 give plain colors until they are.

## 6. The drawings

Five. Bases with real numbers are in `work-tools/for-the-drawings/`: `shop-dark.png` with `shop-places.json` (1440 × 900, where each thing is in CSS px), `popover-dark.png`, `popover-light.png`, `slot-dark.png`, `grid-dark.png` with `grid-places.json`, and `lens.json` with the 11 × 9 pixels of three places. The letters in them come from the game's files: they are to look at, and whether a picture of them goes on the canvas is for whoever puts it there. The toolbox has the two new buttons in **every** drawing of 0.3.0. The bases write the shortcuts of Windows (`Ctrl+K`); he works on a Mac, so all drawings should have one of the two, and the words of this part go with it (`Option and click`, `⇧⌘D`, or `Alt and click`, `Ctrl+Shift+D`).

**1. `tools-color` — the color picker over the shop.** 1440 × 900, dark.
- The Weapon shop over the picture of Los Santos, 103 %, as `shop-dark.png`. Selected: `pistol` ("Desert Eagle", `0xE1E1E1FF`). Color picker filled in the toolbox. The pointer is a crosshair on the first letter of the title, at 503, 340.
- The magnifier beside it with the pixels `title` of `lens.json`: they show `#D7AD4A` at most, and under them stands `0xF2C14EFF` and `Text of shop_title`. That difference is what this drawing is for.
- Status bar: `Click to take a text color for pistol.  The arrow keys go by a pixel, Enter takes it.`
- He can: point at the title, the Buy button (`0xF2C14EFF`, `Box of shop_buy`), the panel (`0x10141FE0`, `Box of shop_back`), the green wall under it at 589, 640 (`#4C8373`, `Background`), and see the magnifier change; click, and "Desert Eagle" takes the color, the field in the properties too, and Select is on again; point at the two new tools for their tooltips.

**2. `tools-color-field` — from a color of the properties.** A crop of 640 × 460 around the side panel. **Dark and light.**
- `shop_buy` selected, the popover of its box color open as in `popover-*.png`, with the pipette at the left of the two sliders and its tooltip `Take a color from the canvas  I`.
- He can click the pipette: the popover goes, the magnifier stands over the picture with `picture` of `lens.json`, `#4C8373`, `Background`; a click sets the box to `0x4C8373FF`.

**3. `tools-zoom` — the zoom tool.** A crop of 900 × 620 with the toolbox and the status bar. Dark.
- Zoom filled, and a frame drawn around the title, from 470, 318 to 770, 370, with `381%` under it, the cursor `zoom-in` at its corner. Status bar: `Click to zoom in there.  Option and click to zoom out, drag to fill the view with a frame.`
- Nothing to click, or: a click on the frame shows the canvas after it, the title filling the width, with 381 % in the bar over it.

**4. `tools-distances` — Option held.** The canvas of the shop, 1132 × 800. Dark. A small key `⌥` in its corner says that it is held; that is of the drawing and not of the editor.
- Selected: `shop_buy`, its blue frame without handles. He points, without holding anything:
  - at **Close** (the state it starts in): one line, `13.33`, from 599 to 641 at 559;
  - at **the panel**: four, left `12`, right `118`, top `95`, bottom `12.55`;
  - at **$200**: across `87.8` and down `18.84`, each with its dashed line;
  - at **the picture**: to the screen, `220.67`, `326.67`, `223.34`, `211.89`, the numbers in the middle of what is in view.
- What is pointed at has a pink frame.

**5. `tools-grid` — repeat in a grid.** 1440 × 900, dark.
- Inventory: one group `slot` (box, picture, `Pistol`, `$1,200`), 46.67 × 41.12 units at 198.67, 138.34, repeated as in `grid-dark.png`: 4 × 3, gaps of 10. Layers with `slot 12` … `slot`, `Global 48 / 2048`. At the top right of the canvas the popover of 48 with `Columns × 4`, `Rows × 3`, `Gap X 10 Y 10`, `12 in all, 48 TextDraws`, `Cancel`, `Repeat`.
- He can step the four numbers, and the canvas, the layers and the count go along; with 32 columns and 17 rows the canvas stays at the last that fitted and the sentence of 59 stands there (`That makes 2176 global TextDraws. A server holds 2048.`); `Repeat` closes the popover and leaves all twelve selected; `Cancel` leaves the one.

The popover of 5 has the parts of the one in 2, so the light look is judged there and need not be drawn twice.

## 7. For the owner

1. *From a TextDraw the picker gives the color it was given, not the shade on the screen, which is not what Figma does. Is that right?* **Yes, I would do it this way.** Letters of fonts 1 and 3 never show their full color in the game, so the shade would be wrong for every text in them, and a half see-through box would lose its alpha. The picture behind and the HUD give what is seen. Drawing 1 shows it.
2. *Zoom and Color picker as buttons in the toolbox, or keys only, as in Figma?* **As buttons.** Nobody finds a tool that is only a key, and it is two icons more. Drawing 1 shows how it looks.
