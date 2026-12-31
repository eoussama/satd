# Palettes of named colors, for 0.3.0

Read against the code of 0.2.0 in `wt-app13` (branch `wt/release`) and against the running build. `decided.md` is binding and stands over this.

Words used here: a **palette** is a named list of colors. A color of a TextDraw that comes from one **follows** it. A color that follows nothing is **free**. The **link** is what a TextDraw says of the color it follows. "The browser's palettes" are those every tab and window of this browser has.

---

## 0. Changes after the drawings (31 Dec, 12:15 UTC, BINDING: where this and a later section differ, this holds)

The owner has seen the drawings and said yes to them as they are. The drawings are the measure for how it looks: `ui030/draw-one/shots/`, `ui030/draw-two/shots/` (pictures) and `ui030/draw-*/project/*.dc.html` (what is clicked). These points came out of drawing it:

- 2.3 and 2.4: the popover of a color opens beside the side panel, 8 px from it, level with its row. In ColorField that means an offset measured to the panel, as getPaletteOffset does for vehicle colors, in place of sideOffset 12 from the swatch.
  Why: With palettes in it the popover is about 380 px high. Where it opens today it covers the labels of the properties, its own label and the names of the layers. The page of a palette color, the setting popover and the vehicle palette stand beside the panel already.
- 2.3: once there is any palette, the top line is always there. For a free color it shows a square swatch and 'Not from a palette', without the two buttons. With no palette at all there is no line, as today.
  Why: By the plan the first drag of a track frees the color, the line goes, and the tracks jump up 32 px under the pointer. Keeping the line only until the drag ends just moves the jump to the release.
- 2.3 and 2.4: say that the pipette of the tools plan (20) stands at the left of hue and alpha here too, and on the page that changes a palette color. The name in the top line is 12 px like the palette beside it, and the round dot is 16 px.
  Why: The two plans describe one popover and neither shows all of it, so the two sets of drawings came out different.
- 2.5: show fewer dots behind a folded palette, or let the dots give way before the name does. Five and '+3' would do.
  Why: With eight dots 'Los Santos' only just fits at 9 px a dot. A longer name, or a longer word in another language, would be cut.
- 2.4: the sentence about a name that is taken needs 'an' before a vowel ('Los Santos has an ink already'), or a wording without an article: 'The name ink is taken in Los Santos.'
  Why: The fixed 'a' is wrong for ink, and an article put before a name cannot be translated.

## 1. What it is

A color gets a name once, in a palette, and any TextDraw can use it: for its text, its box, its outline or shadow, or its tint. Change the color in one place and everything that uses it changes with it, in every open tab, and one undo takes it back. Nobody has to use it: a color that is picked freely stays as it is, and the code has plain values unless you ask for names.

---

## 2. How it works

### 2.1 The rules underneath, in ten lines

1. A palette belongs to the browser. Every tab and every window has the same ones, as they have the same prefabs.
2. A project has a copy of each palette it uses, in its document. So its file is whole for whoever gets it, and nobody else's change reaches it unseen.
3. A TextDraw keeps its color as the plain number it always had, and says beside it which color of which palette that follows. All that draws, measures and exports goes on reading the number.
4. A palette color has its own alpha. A TextDraw can have the same color with an alpha of its own: gold at 50%. It still follows gold.
5. A palette is changed from any tab. What changes is the project that is on (one step), the browser's palette, and every open project that had the palette just as it was (one step in each).
6. A project that was closed, or in which that step was undone, is left alone. It says that the browser has other colors, and takes them when it is told to.
7. A color or a palette that is deleted leaves its color behind: what used it looks the same and is free.
8. A palette that comes in with a project (its file, a script, a text that is typed or pasted) is in that project only, until somebody keeps it in the browser.
9. A name of a color is one word of letters, digits and `_`, as a `$` name of the text is. It is the same word everywhere: `gold` in the field, `$gold` in the text, `COLOR_GOLD` in Pawn.
10. A palette of the browser is in a project for as long as something in it uses it, and goes with the last thing that does. Nobody adds one to a project or takes one out by hand. One that is only in this project stays until it is deleted.

### 2.2 The color field (the row in the properties)

`ColorField`, everywhere it stands for a color of a TextDraw, and for the hover color. The background color of the project (`BackgroundProperty`) stays as it is and knows no palettes: no player sees it.

| State | The swatch | The field says |
| --- | --- | --- |
| Free | Square, as today | `0xF2C14EFF` |
| Follows | **Round** | `gold` |
| Follows, with its own alpha | Round | `gold 50%` |
| Follows, and another palette of the project has a `gold` too | Round | `Shop.gold`, which is what the text writes, without the `$` |
| The selected ones differ | Striped, as today | `Mixed` |

- Round for a palette color and square for a free one is Figma's own sign for the two. The word in the field says it as well, so it is never told by a shape alone.
- Typing a name and Enter takes that color: `gold`, `$gold`, `Shop.gold`, `gold 50%`. Upper and lower case are the same here. A name in two palettes is that of the palette the field has now, else of the first that has it.
- What reads as a color is a color first. `facade` is six hexadecimal digits: `$facade` is the name.
- Typing a color, as today, makes the field free. Typing the color it has already changes nothing, and it goes on following.
- `gold 50%` typed over `gold` sets the alpha alone.
- What is neither is told on Enter: "That is no color and no name in a palette. Write one as 0xRRGGBBAA or #RRGGBB." With no palette at all the sentence is today's.

**Several selected.** They follow together when all of them follow the same color with the same alpha: then the field says its name. When the numbers are the same but not all of them follow, the field shows the number and a square. When the numbers differ it is Mixed. Whatever is picked then is given to all of them the game reads the color for, as today.

### 2.3 The popover of the field

The popover of today, 232 pixels wide inside, with one line more at the top while the color follows, and the palettes between the sliders and the game's colors.

```
 (o) gold  Los Santos      [pencil] [unlink]     only while it follows
 [ saturation and brightness                 ]
 [ hue                                       ]
 [ alpha                                     ]
 Los Santos                                      heading, 11 px, muted
 (o) (o) (o) (o) (o) (o) (o) (o)                 round, 9 to a row, as the game's colors
 Police                                    [+]
 (o) (o) (o) (o)
 Game                                            this heading only when there is a palette
 [ ] [ ] [ ] [ ] [ ] [ ] [ ] [ ] [ ]             square, as today
```

**Order.** The palettes the project uses first, then the others of the browser in the order they were made. More than 168 pixels of palettes scroll by themselves, and the one the color follows is scrolled to as it opens.

**A swatch.** A click gives the color as the palette has it, alpha included, to what is selected: one step, "Change color" as today. Its tooltip and its name for a screen reader: `gold, 0xF2C14EFF`. The one that is followed has the ring of today (`aria-pressed`). A free color that only happens to be the same number rings nothing. A palette the project did not use yet comes into it with the same step.

**The three tracks.** Dragging the area or the hue makes the color free. Dragging the alpha keeps it following, with an alpha of its own; at the alpha the palette has, it has none of its own again. The rule is one: a color with the red, green and blue of the color it follows goes on following it, however it was set.

**The two buttons of the top line.** Icons, each with a tooltip:

| Button | Tooltip | Does |
| --- | --- | --- |
| Pencil | Change gold wherever it is used | Turns the popover to the page that changes gold (2.4) |
| Unlink | Let go of gold, and keep the color | The color stays and is free. One step: "Let go of gold" |

**The plus at a heading.** Tooltip: "Add this color to Police". The color of the field goes into that palette and the field follows it. The name is made up (below), stands in the top line as a field, selected, and what is typed takes its place: Enter gives it, Escape keeps the made-up one. Adding and naming are one step, "Add color". There is no plus while the field is Mixed, nor in the palette that has this very color.

**No palette yet.** Under the game's colors stands one quiet line, `+ Add to a palette`. It makes the first palette, called `Palette 1`, with this color in it, and goes on as the plus does. That line is all that somebody who wants no palettes ever sees of them in the popover.

**A name that is made up.** The `$name` the text has for that very color, if it has one. Else one plain word for how it looks: white, gray, black, red, orange, yellow, green, cyan, blue, purple, pink, brown. `_2`, `_3` behind it when the palette has it already.

**Keys.** Tab goes through the top line, the three tracks, then one stop for each palette, and the game's colors as today. In a palette the arrows go from swatch to swatch and Home and End to its ends; Enter and Space pick. Escape closes the popover, or only gives up on a name while one is typed.

### 2.4 Changing a color of a palette

One small page, which opens in two places: from the pencil, in the popover of the field, and from a row of the section in 2.5, as a popover to the left of the panel.

```
 [<]  Los Santos                          the arrow only from the pencil; tooltip "Back"
 [ gold             ] [ 0xF2C14EFF ]      name, value
 [ saturation and brightness            ]
 [ hue                                  ]
 [ alpha                                ]
 Used 5 times here, 3 in other tabs        Delete
```

- Dragging changes everything that follows gold on the canvas as it goes, and is one step: "Change gold". The keys and a typed value are one step each, as in any color field.
- What has an alpha of its own keeps it. What is hidden or locked follows as well: a lock keeps the pointer off a thing, and this is no change of that thing.
- The name: letters, digits and `_`, a letter or `_` first, 31 characters at most, and none that another color of the palette has, however either is written. A space or a hyphen between words is taken as `_`, and accents are dropped: `Or foncé` is `Or_fonce`. What is wrong is said as it is typed: "A name has letters, digits and _, starts with a letter or _, and is 31 characters long at most." and "Los Santos has a gold already." Enter and leaving the field give it, Escape gives up. One step: "Rename gold". Everything that follows gold goes on following it.
- "Used 5 times here" counts colors, not TextDraws: a button with a gold box and a gold text is two. The other tabs are those that are open in this window. With none: "Not used here", and nothing of other tabs when there is nothing to say.
- `Delete` takes the color out at once, with no question. What used it keeps the color and is free. One step: "Delete gold". The popover of a field goes back to its first page.
- The value has the keys first as the page opens (`data-first-focus`).

### 2.5 The section "Palettes"

In the properties while **nothing is selected**, where Figma lists the styles of a file. It is the second section, right under Screen. There is no dialog and no new panel.

```
 Palettes                                 [+]
 v Los Santos                        [+] [...]
     (o) gold                      0xF2C14EFF
     (o) ink                       0x10141FFF
     ...
 > Police   . . . .                  [+] [...]
```

- **No palette yet**: the heading and its plus, and nothing else. It is one line for whoever wants none, and what is under it stays where it was but for that.
- **The plus of the heading** (tooltip "New palette") opens a menu: `Empty palette`, `From this project's colors`. The second is off while there is nothing to take, and says "No colors of its own yet" at its end.
- **A palette** is a row that folds, as a group in the layers does. All start folded, so that the section is a few lines and what is under it stays in view; one that was just made is open. Which are open is of the window and not kept. A folded one shows its colors as small round dots behind its name, eight at most and then `+4`: a palette is known by its look sooner than by a number. A double click on the name or F2 renames it. `+`: "Add a color to Los Santos", which unfolds it, adds white and opens its page with the name selected. `...`: "More of Los Santos": `Rename`, `Copy as text`, then `Use this one in this browser` where 2.7 says so, then `Delete`.
- **A color** is a row: round swatch, name, value. A click or Enter opens its page. The arrows go up and down, one Tab stop for each palette.
- **The name of a palette** can be any text, such as `Los Santos`. An empty one is none. A new one, and one that is kept in the browser, gets a number behind it when the browser has that name already.
- **Deleting a palette**: at once, no question, one step "Delete Los Santos". A toast says "Deleted Los Santos. Where it was used the colors stay." Ctrl+Z brings it back with everything that followed it.
- **Order**: the palettes the project uses first, then the others, each in the order they were made, and the colors as they were added. In the text the lines can be put in another order. No dragging in the panel.
- A project that another window has can be looked at here and not changed, and neither can the palettes from its tab.

**From this project's colors** makes one palette, called what the project is called, puts it in the browser, and has everything follow it that has one of its colors. The picture does not change.

1. It takes the colors the game reads that somebody gave: the color of a box that is off, a color a sprite does not read, and whatever is still what a new TextDraw has, make none. Such a color follows all the same where it is one that was taken, but for what a new TextDraw has.
2. Colors with the same red, green and blue are one, with the alpha that is used most, or the more solid one of two. The others follow it with their own alpha.
3. The 24 that are used most, in that order. Colors that follow a palette already stay with it.
4. Names as in 2.3. A `$gold: #F2C14E;` of the text gives gold its name, and its line goes into the palette.
5. One step: "Make a palette". The section shows it open, with its name selected to be typed over.

The weapon shop of the guide gives `gold` (5 uses), `black` (2 uses: `0x10141FFF`, and the panel with its own alpha of 88%) and `blue` (1).

### 2.6 One step, and the other tabs

Each thing done to a palette is **one step of the project that is on**, even when that project does not use the palette: so Ctrl+Z always takes back the last thing that was done, and says what in its tooltip ("Undo Change gold").

- Undoing or redoing such a step takes the browser's palette along, and with it every open project that has it as it was. So one undo takes back the change everywhere.
- In another tab the change came in as a step of its own, called the same. Undoing it **there** takes it back in that project alone, which then has other colors than the browser and says so (2.7). That is how a prefab and its copies do it today, and a tab never undoes something of another tab.
- Changes of one palette that follow one another with nothing done between them are one step in the other tabs.
- When the browser's palette has been changed again since, by another tab, an undo here takes the palette back in this project only. If the project does not use it, nothing would show, so a toast says "Los Santos was changed since in another tab, and stays as it is there."

### 2.7 A project that has other colors than the browser

It happens when a project was closed while the palette changed, when the change was undone in it, and when a file comes from somebody who changed the palette. Neither is "newer": both are told as what they are.

**Over the stage**, in the place and the look of the notice about prefabs: "This browser has other colors for Los Santos." with the button `Use them` and a cross, tooltip "Leave this project as it is". Several: "This browser has other colors for Los Santos and Police." The button brings the project to the browser's palettes in one step, "Use this browser's colors". A color the browser's no longer has stays as it was and is free. The cross sends it away until the palette changes again or the project is opened anew.

**In the section**, under the name of the palette:

| State | The line | Its button | In the menu of the palette |
| --- | --- | --- | --- |
| As in the browser | Nothing | | |
| The browser has other colors | Not as in this browser. | `Use those` | `Use this one in this browser` |
| The browser does not have it | Only in this project. | `Keep in this browser` | |

On the tab of a prefab the lines speak of the prefab: "Only in this prefab." While a palette is not as in the browser, what is done to it here stays here. "Use this one in this browser" puts the project's in the browser's place, and the open projects that had the browser's go along.

The popover lists one palette once: the project's, where the project has it.

### 2.8 Copying, pasting, prefabs

- **Pasted into another project**, a TextDraw follows the palette that project has; where it has none by that id, the browser's; where the browser has none, the one that comes along. Gold is gold there. A color that palette does not have stays as the number and is free.
- **Duplicated, repeated in a grid, grouped**: it goes on following.
- **A prefab** follows palettes as any project does. Its copies have the links as part of their colors. When gold changes, a copy changes with it and nothing on it counts as changed by hand. Giving a part of a copy another color, letting go of gold, or giving it its own alpha does.
- A prefab that nobody has open follows the browser's palette at once, since both are of the browser. Its picture in the picker is right the next time it shows.

### 2.9 The text

```text
@name "Weapon shop";

@palette "Los Santos" {
  $gold: #F2C14EFF;
  $ink: #10141FFF;
}

shop_title {
  text: "Weapon shop";
  color: $gold;
}

shop_back {
  use-box: true;
  box-color: $ink 224;
}
```

- `@palette`, a name, and in its braces a line `$name: color;` for each color. Nothing else stands in it.
- `color: $gold;` follows gold. `color: $gold 128;` follows it with an alpha of its own, from 0 to 255, as the game counts it.
- `$gold: #F2C14E;` **outside** a palette is what it was: a name in this text alone, which the canvas knows nothing of. No text of 0.2.0 changes its meaning.
- Two palettes with a `gold`: `$gold` alone is a problem then, and `$Shop.gold` and `$Bank.gold` tell them apart. A plain `$gold: ...;` of the text wins over a palette's, which is then `$Shop.gold` too. The editor writes the short one wherever it is enough.
- A value changed in the block changes everything at once, on the canvas too. A name typed over there is taken once the caret leaves its line, and the lines that use it get the new name in the same step.
- What was typed in a palette goes to the browser and the other tabs once the caret has left the block. So a line that is cut and pasted a line lower loses nobody its color. A palette whose block is deleted is gone from the project, never from the browser. One that is typed in is in this project only, as one that is pasted.
- What follows a color through the group around it stays so: `@group panel { color: $gold; }`.
- The list the text offers has the names of the browser's palettes as well, each with its palette beside it. Picking one that is not in the text writes the block too.
- `Copy as text` of a palette copies its `@palette` block. Pasted on the canvas, with no TextDraw in it, it goes among the browser's palettes: "Added Los Santos to the palettes of this browser." Pasted in the text it is of that text.

### 2.10 The Pawn code

In the options of the export, under `Colors`, only while the project uses a palette:

| Option | Choice | Hint |
| --- | --- | --- |
| `Palette colors` | `Values` (the default) | 0xF2C14EFF, written where it is used. |
| | `Names` | COLOR_GOLD, from a #define line above the code. |

It is the project's own and kept with it, as every option is. The panel beside the canvas, the dialog, what is copied and what is downloaded all go by it.

With `Names`:

```pawn
// Los Santos
#define COLOR_GOLD 0xF2C14EFF
#define COLOR_INK 0x10141FFF

new Text:shop_back;
new Text:shop_title;

shop_back = TextDrawCreate(210.0, 130.0, "_");
TextDrawUseBox(shop_back, true);
TextDrawBoxColour(shop_back, (COLOR_INK & 0xFFFFFF00) | 0xE0);

shop_title = TextDrawCreate(320.0, 136.0, "Weapon shop");
TextDrawColour(shop_title, COLOR_GOLD);
```

- Only the colors the code uses are defined, a palette at a time, under a comment with its name while comments are on. Of a selection, those the selection uses.
- **The name**: `COLOR_` and the name in capitals. One that is in capitals already is a script's own and is written as it is: `GOLD` is `GOLD`, `C_GOLD` is `C_GOLD`. One that starts with `color_` gets no second one: `color_1` is `COLOR_1`.
- **Two palettes with a gold**, of those the code uses: `COLOR_SHOP_GOLD` and `COLOR_BANK_GOLD`, both of them, and `SHOP_C_GOLD` for one in capitals. With one in use it is `COLOR_GOLD`.
- **A name that is taken**, by a TextDraw, an array, a function, the script the project was imported from, the includes or the language, gets `_2`. The notes under the code say so: "gold of Los Santos is written as COLOR_GOLD_2, since the code has a COLOR_GOLD already."
- An alpha of its own is written with the name, so that changing the `#define` in the script still changes it.
- A color that follows is always written, also where it is what a new TextDraw has: otherwise it would not follow the `#define`.
- With `Decimal` the `#define` line is decimal. The mask stays hexadecimal.

### 2.11 A script with names

The import dialog finds the colors of the TextDraws that are given by a name the script defines: `#define COLOR_GOLD 0xF2C14EFF`, or a `const`. Under the list of TextDraws stands `Named colors 2`, and at its right a switch, on, with the words `As a palette`. Its tooltip: "Keep the names the script has for its colors. Off, their values are taken." With no such name none of it shows.

- They come in as a palette called what the file is called, or `Script`, with the import, in its one step. It is only in this project until it is kept.
- `COLOR_GOLD` becomes `gold`, which goes out as `COLOR_GOLD` again. Any other name stays as it is, and so does one in capitals on its way out.
- `(COLOR_GOLD & 0xFFFFFF00) | 0x80` is gold with its own alpha.
- The code goes out with values, as every project does, until `Names` is chosen.
- A name the code does not define stays what it is today: computed, and written back as it was.

### 2.12 The hover color

Its field in the preview has the palettes too, and follows one. The line to copy says `SelectTextDraw(playerid, COLOR_GOLD);` when the code is written with names and defines that one, and the value otherwise, so it always compiles.

### 2.13 The command menu

- On the level of a color, such as `Box color`: the palettes first, each under its name. Typing `gold` lists the palette's gold before the gold of CSS.
- Each color of a palette is found by its name when it is searched for, with its palette beside it, and opens the level its value is typed or picked on: that changes the palette.
- Commands, none with a shortcut and none that needs a selection:

| Title | Found by | Does |
| --- | --- | --- |
| Palettes | colors, swatches, styles, variables, named colors, theme | Clears the selection, opens the properties, goes to the section and gives it the keys |
| New palette | add colors, library | As the button |
| Make a palette of this project's colors | extract, collect, from colors | As the button |
| Use this browser's colors | update, sync, refresh, palette | As the notice. Only while a palette differs |

- No new shortcut anywhere. No item in the menus of the top bar.

### 2.14 For the keyboard, a screen reader, a finger, right to left

- Whatever the pointer does here is a button, a slider or a field. What is pressed is 24 pixels at least.
- A field that follows is read as "Color, gold". A swatch says its name, its value, and whether it is the one.
- What a change of a palette did is told once, after it rests: "gold changed, 5 follow it", "gold renamed to amber", "Los Santos added", "Los Santos deleted".
- The top line, the headings and the rows are laid out by start and end, and the names are cut with an ellipsis and whole in a tooltip. A name such as `gold` stays left to right in any language.
- Contrast themes: round and square stay apart, since both are outlined.

### 2.15 Left out, on purpose

Folders in a palette, colors that follow other colors, light and dark versions of a palette, dragging colors into another order, a file of its own for a palette, sharing by a link, gradients, palettes for the vehicle colors or for the background. None of them was asked for, and none is in the way later.

---

## 3. What it changes in what is kept

### 3.1 The document

```ts
/** One color of a palette. The id is what its name gave as it was made (toDerivedId), and stays as it is renamed. */
interface IPaletteColor { readonly id: string; readonly name: string; readonly color: TColor }

/** A palette. The id is random, as that of a prefab is. */
interface IPalette { readonly id: string; readonly name: string; readonly colors: ReadonlyArray<IPaletteColor> }

/** Which color of a palette a color follows, and the alpha that is its own, left out where it has none. */
interface INamedColor { readonly palette: string; readonly color: string; readonly alpha?: number }

ITextDraw.named?: { readonly color?: INamedColor; readonly boxColor?: INamedColor; readonly backgroundColor?: INamedColor }
IDocument.palettes: ReadonlyArray<IPalette>
```

- `color`, `boxColor` and `backgroundColor` always hold the number that is drawn.
- There is no version and no date. Two palettes with one id are the same when their names and their colors are, in the same order.
- At most 64 palettes in a document and 256 colors in a palette, for what is read from outside.

### 3.2 The project file

Both are left out where there is nothing to say, as groups are, so a document without palettes is written byte for byte as 0.2.0 writes it. The new option of the export is written with the others in a project that has any, and is left out of the hash its file is known by while it is `values` (`writeContent`), as the comments are. So no file of 0.2.0 is taken for one that changed.

```json
{
  "version": 1,
  "id": "k2f8…",
  "document": {
    "version": 1,
    "name": "Weapon shop",
    "textdraws": [
      { "id": "shop_back", "name": "shop_back", "…": "…", "boxColor": 269754336,
        "named": { "boxColor": { "palette": "p4k9x2m7qa", "color": "ink", "alpha": 224 } } },
      { "id": "shop_title", "name": "shop_title", "…": "…", "color": 4072754943,
        "named": { "color": { "palette": "p4k9x2m7qa", "color": "gold" } } }
    ],
    "palettes": [
      { "id": "p4k9x2m7qa", "name": "Los Santos", "colors": [
        { "id": "gold", "name": "gold", "color": 4072754943 },
        { "id": "ink", "name": "ink", "color": 269754367 }
      ] }
    ]
  },
  "editor": { "…": "…", "export": { "pawn": { "…": "…", "paletteColors": "values" } } }
}
```

`editor.hoverNamed` (an `INamedColor`) stands beside `hoverColor`, left out where it follows nothing. A `.tdp` file has all of it too, since each prefab in it is written as a project is.

**Reading, from outside or from the browser.** The number counts, never the link: a link whose palette or color is not there, or that comes to another number than the TextDraw has, is left out. A name that is none is made one. So nothing that is read ever looks other than it was saved. An id that two palettes, or two colors of one, have is a problem that is told, as it is for TextDraws.

**An older editor with a new file.** Tried with 0.2.0: it opens the file, every color is right, and it leaves out what it does not know. Its text panel says "There is no @palette" and that nothing defines `$gold`, and leaves the text as it is; what it cannot read it takes from the document. Saved there, the names are gone from the document and the colors stay. Opened again in 0.3.0, a text that still has its `@palette` gives them back, for every color whose number is still what the text says. 0.1.0 reads fields the same way by its code, which keeps those it knows and nothing else; that was read and not run.

**A file of 0.1.0 or 0.2.0 in 0.3.0** has no palettes and is not touched.

### 3.3 The browser

`localStorage`, key `satd.palettes`: `{ "version": 1, "palettes": [ IPalette, … ] }`. It is small, read at once as the editor starts, and every other window is told by the browser (`storage` event). A change is made on what is there at that moment, for the one palette it is about, so two windows never write over each other's palettes. A browser that keeps nothing has them for as long as the window is open, and each project keeps those it uses.

### 3.4 The text format

New in `docs/dsl.md`:

```text
statement   = name | definition | palette | group | rule
palette     = "@palette" ( WORD | TEXT ) "{" { definition } "}"
VARIABLE    = "$" name [ "." name ]          the second only for a use
```

| What | Is |
| --- | --- |
| `@palette` | Stands outside every block. Its definitions each hold a color; a number, a text or a word there is `invalid-value` |
| `color: $gold 128;` | A color takes a second value, a whole number from 0 to 255, only behind a color of a palette. Behind any other it is `wrong-value-count`: "Only a color of a palette takes an alpha of its own. Write it in the last two digits." |
| `ambiguous-variable`, a new code, an error | "Shop and Bank both have a gold. Write $Shop.gold or $Bank.gold." It sets nothing |
| The word of a palette behind the `$` | Its name with `_` for whatever is no letter, digit or `_`, one more in front of a digit, `palette` where nothing is left, and `_2` for the second palette that comes to the same |
| A block that is not closed | Ends before the first line that is neither a definition, a comment nor blank |
| A plain definition that names a palette color, `$title: $gold;` | Is that color: what uses it follows gold |
| Two definitions of one name in a palette | `duplicate-definition`, the later counts, as today |

**The printer** writes the palettes right after `@name`, each with a blank line after it, every color of it, and a link as the shortest name that is enough. A color that follows is written even where it is the default.

**No ids in the text.** A text says a palette by its name. `parseSheet` gives it the id its name gives, and the editor puts the right one in its place: that of the project's palette of that name, else that of the browser's when it has the same name and the very same colors, else a new one. So the promise of the round trip is, word for word: "gives that document back, field for field, with each palette and each of its colors under the id its name gives". This keeps a line of noise out of every text. The palettes and the colors of a text are paired by name with those of the document that goes with it, and one that is left over on each side, at the same place, is the same one under another name.

**The write-back**, one new kind of edit, `palettes`, with the palettes the sheet is to have:

1. A value or a name that changed is replaced where it stands. A new color is a line under the last one, a deleted one goes with its line. Comments and spacing stay.
2. A palette that comes in is written under `@name`. A plain definition with the name and the value of one of its colors moves into it, with the comment behind it, where everything the text gives that name to follows the color in the document, as after "From this project's colors". Otherwise it stays, and the palette's is `$Los_Santos.gold`: a line of the user's own never begins to follow something by itself.
3. Every use in the text that would mean something else then is rewritten: `$gold` to `$amber`, to `$Shop.gold`, or, where the color is gone, to the value it had. Also what a group shares, which no other edit touches: it would mean nothing otherwise.
4. Only then the TextDraws. One that already says what it is to have is left as it is.

"The color of … is a value of its own now, where it was a name or a sum." is still said of a plain name, and never of a palette's: there the user let go of it, and the field shows it.

### 3.5 The Pawn code

`IPawnSettings.paletteColors: "values" | "names"`. Missing means values. What it looks like is in 2.10. The package gets the definitions and the links as options and writes them; it knows no palettes, only names: `defines: [{ name, value, heading }]` and `named: { [id]: { [argument]: { define, alpha? } } }`.

### 3.6 Prefabs

Nothing new in what a copy says. A link is part of its field: `own: ["color"]` covers the number and what it follows. The version of a prefab does not count on when only a palette changed.

---

## 4. What it has to agree with, and the traps

### 4.1 Where it touches the code

| Place | What is concerned |
| --- | --- |
| `packages/model` | `types/textdraw.type.ts`, `types/document.type.ts`; `createTextDraw` and `createDocument`, which name their fields and would drop the new ones; `toWrittenDocument`, `serializeDocument`, `readTextDraw`, `readFields`. New: `types/palette.type.ts`, `helpers/palette.helper.ts` |
| `packages/prefab` | `readField`, `isSameField`, `takeField` (`field.helper.ts`); `createPrefab`, which starts from an empty document; `followPrefab`; `countVersion` and `trackCopies` through `isSameField` |
| `packages/dsl` | `token.helper.ts` (line 321), `statement.helper.ts`, `sheet.helper.ts` (`parseSheet`, the look-up of a variable at line 321), `field.helper.ts`, `print.helper.ts`, `edit.helper.ts`, `outline.helper.ts`; the enums of the at-words, the problems and the edits; `docs/dsl.md`, `docs/ai.md` |
| `packages/pawn` | `exportPawn` (`toProperties`, `writeColor`, `toBlocks`, `toScriptBlocks`), `importPawn` (`readArgument`), `docs/scripting.md` |
| The document store | `state/document.state.ts`: `change` and `updateGesture`, beside `settleCopies`; `apply`, beside `carryGuides` |
| What is changed off the stage | `core/prefab/follow.helper.ts` (`updateAside`, `updateHolders`), `core/prefab/manage.helper.ts` (`changePrefab`), `core/tabs/work.helper.ts` (`changeWork`, `takeWork`, `giveWork`) |
| What comes in | `core/document/document.helper.ts` (`insertTextDraws`), `core/clipboard/clipboard.helper.ts` (`readTextDraws`, `copySelection`, `insertPasted`, `pasteWritten`), `core/prefab/place.helper.ts`, `core/import/import.helper.ts`, `core/sheet/open.helper.ts` |
| Whether something changed | `core/project/mark.helper.ts` (`isSameContent`), `core/project/content.helper.ts` (`writeContent`), `core/project/versions.helper.ts` (`describeDifference`), `core/sheet/same.helper.ts` (`isAlike`), `core/sheet/sync.helper.ts` (`write`, line 458), `core/export/live.helper.ts` (`isCurrent`, `readSource`) |
| The text beside the canvas | `core/sheet/`: `sync`, `reading`, `document` (`toDocument`, `isSaid`, `holdUnsaid`), `writing` (`findFields`, `writeSteps`), `fragment`, `suggest`, `hint`, `explain`, `highlight` |
| The export | `core/export/script.helper.ts`, `include-name.helper.ts`, `settings.helper.ts`; `components/export/pawn-options/PawnOptions.tsx`; `core/command-menu/export.helper.ts`, whose table is typed by the options, so that one that is forgotten does not compile |
| The fields | `components/generic/color-field`, `color-picker`, `components/properties/color-property`, `document-properties`; `components/play/play-bar`, `play-words`; `core/command-menu/control.helper.ts` (`listColors`), `value.helper.ts` |
| New | `state/palette.state.ts`, `core/palette/`, `components/palettes/` |

### 4.2 The traps, each with its answer

1. **Nothing that changes a color knows of palettes**: the properties, the command menu, a prefab, the text, a tool of 0.3.0. So nobody is asked to. As with the copies of prefabs, the store looks at each change once it is made, with one function, `settleColors(before, after)`: a link that was there before, under a number that was changed by itself, goes; a link under a palette that changed, or a new one, brings the number to it; a link to nothing goes and the number stays. Tried as a small program: 0.3 ms for a drag of 2,304 TextDraws that all follow, 0.5 ms for a color that changes under them, 1.5 and 2.2 ms for 10,000. The links are compared by what they say and not by which object they are, since a typed text makes new ones each time.
2. **It comes before `settleCopies`**, so that a copy that let go of gold has the color as its own, and one whose gold changed has not. For that `isSameField` compares a color by its link where both have one, and by the number where neither has; one with and one without differ. Without this, every change of a palette would mark the colors of all copies as changed by hand, and nothing of a prefab would follow anymore.
3. **`takeField` leaves early** when the numbers are the same. It has to look at the link too, or putting a color back leaves a copy free that looks right. And where a project has other colors than the prefab was kept with, `followPart` must not bring the number of the prefab under a link that is the same in both: trap 1 would take that for a color somebody gave, and the copy would let go of gold as its text is brought up to date. For such a color it keeps the number the project has.
4. **The last use of a palette goes, and the palette with it.** That is the editor's rule and not the model's, right behind `settleColors` in the store: only for a palette that was used before the change and is not after it, and that the browser has by its id. One that is only in this project has no other home, and stays. One that was never used stays too, as the one that somebody types in the text before the first use. A document that comes from the text is told apart and loses nothing by this, or the block would be taken from under the hands of whoever deletes the last `$gold`. The hover color counts as a use.
5. **A step for what is in no document.** Renaming a palette the project does not use changes nothing in it, and has to be undone all the same. So such a step is another document with the same content, exactly as a change of the guides is (`withGuides`). Beside each document stands what the steps of this project last made of each palette: a `WeakMap` from the document to a palette, or to none, by its id, handed on in `apply` where the guides are. A step on a palette notes there what it made of it, and in the document before it what was there. On an undo or a redo the two are held against each other, for each palette both speak of: where they differ and the browser has what the document that is left says, the browser gets what the one that is gone to says, and the other projects follow as after any change. A step that came from another tab takes its palette out of what is noted, which is why undoing it stays in its tab. A step typed in the text notes it too, and the browser hears of it later (trap 17), so an undo in the middle of it is right as well.
6. **`isSameContent` goes by which document it is.** After trap 5 it would say that the file is behind when only a palette of the browser was renamed. It has to take two documents for the same whose TextDraws, groups, palettes, name and guides are the very same ones.
7. **The text would be written again for nothing**, or not at all: `write` in `sync.helper.ts` knows the case "only its guides are others" by three comparisons. The palettes are the fourth. The same goes for `isCurrent` of the live code: without it a changed `#define` would show only after the next change of a TextDraw.
8. **`findFields` compares objects one level deep.** `named` has two. Compared as today, every TextDraw that follows would look changed after each letter. `getShared` compares with `Object.is`: what several TextDraws follow is read as one text, or two that follow gold would be Mixed. And what is typed in a color field is given up once "the color it was typed over" is another: that goes by the link too, since letting go changes no number.
9. **A line in a rule needs its palettes around it** when the rule is read or written alone (`createFragment`), as it needs the plain names today. The list of names finds what is typed by a pattern with no dot in it (`suggest`), and has to take `$Shop.g`.
10. **`#define` over a name the script has.** Compiled with version 3.10.11 of the community compiler, after `a_samp` and after `open.mp`: the same `#define` twice with the same value says nothing, however it is spaced. With another value it is warning 201, "redefinition of constant/macro", and the later one counts from there on. So code that goes back into its script repeats its `#define` lines without harm. Only a `const` of that name below the `#define` does not compile (error 020), and that cannot be known here.
11. **A lower-case `#define gold` breaks scripts**: any variable called `gold` in it is an error 001. That is why a name goes out in capitals behind `COLOR_`.
12. **31 characters** bind variables and no `#define`: two names that are the same for their first 33 characters were two. So a name with its palette in it is not cut.
13. **The names of others.** No name the includes have starts with `COLOR_` or `COLOUR_`. Of 5,624 names the scripts and includes on this machine define as an eight-digit hexadecimal number, 192 start with `COLOR_`, all of them in capitals, one with `COLOUR_`, and the longest has 29 characters. Of 4,981 colors given to TextDraws in those scripts 307 are a name, in 30 of 102 files. The free name is still looked for among everything the code has, before the first line is written: the names of all TextDraws of the project and not only of those that are written, the variables of the script, what it computed, the includes, the language. The names the code defines are none of those it "takes from its script" (`names` of `exportPawn`).
14. **"Computed values" of an import against a link.** Once a color follows, the link is what is written. A color that came as a name the script does define is not computed and has nothing written back over it.
15. **The setter that is left out.** A color that is what a new TextDraw has is not written with `Needed`. With names it is, or it would not follow the `#define`. With values nothing changes, so the code of today stays the code of today.
16. **`gold` is a color of CSS too**, in the text without the `$` and in the command menu, where typing it sets `0xFFD700FF` at once today. The palette's comes first there. In the color field no name of CSS is taken today, and that stays.
17. **A rename in the text, letter by letter.** `$gol` would be another color for a moment, in the browser and in every tab. So a line whose name is typed over waits for the caret to leave it, as the lines about prefabs do (`isTypingOfCopy`), and the block waits before it goes to the browser.
18. **A drag in another tab or window.** What follows waits for it (`waitForDrag`). While a color is dragged nothing is written to the browser: that is done once, as the drag ends.
19. **A project another window has** is not touched here (`project.away`); that window hears of the palette and does it. The prefabs nobody has open are brought along by the window the change was made in, and by no other.
20. **A closed project with a palette that was deleted** would bring it back if a palette came into the browser by opening a project. It does not: it is "Only in this project".
21. **A copy of a prefab in a project with other colors.** The project has one gold, so the copy has that. It is the notice about the palette that says so, and not the one about the prefab, since the links are the same.
22. **Reloading into 0.3.0 with 0.2.0 open in another window**: that one never reads `satd.palettes`, and one window has a project at a time. A project that was kept by 0.2.0 after 0.3.0 had it loses its links, not its colors.
23. **Clearing the browser** takes the palettes with the projects. Every project that is still open here has those it uses.
24. **Safari** gives no focus to a plain button by itself: the swatches and rows say `tabIndex={0}`. **Firefox** and Safari both send the `storage` event only to the other windows, which is what is wanted.
25. **The popover near the edge**: with many palettes it is taller. It scrolls inside `--available-height` already; the palettes scroll by themselves before that, so the tracks stay in view.
26. **The hover color is in no document and in no step of the history** (`state/view.state.ts`), and that stays so. What it follows is kept beside it, `hoverNamed`. Its palette is put into the document with `amend`, for the file to have it, and as any palette it is only let go of once nothing uses it. The number is worked out again whenever the palettes of the project change, by an undo too: from the project's palette, else the browser's, else it stays and is free.
27. **The tools and the prefabs of 0.3.0.** Whatever sets a color by its number is right without knowing this. Where a color is a value somebody gives and keeps, as a setting of a prefab is, it is kept as `{ color, named? }` and shown with the same `ColorField`. The color picker takes a number, as in Figma: what it takes is free.

---

## 5. The order to build it in

Each is a commit that passes `pnpm check` by itself. The first four show nothing to anybody, and from 10 on each adds one thing to be seen.

1. **feat: let a color of a TextDraw follow a color of a palette, and save it where older editors leave it out.** `@satd/model`: the types, `settleColors`, reading, writing. Tests: a document without palettes is written as before, byte for byte; everything reads back; a link that comes to another number goes and the number stays; two of one id; the limits; every line of trap 1.
2. **feat: have the copies of a prefab follow a color with what it follows.** `@satd/prefab`. Tests: a palette that changes makes nothing a copy's own and no copy unlike; letting go, another color and an own alpha do; what is put back brings the link; a copy in a project with other colors is brought up to date and goes on following; a new prefab has the palettes it uses.
3. **feat: keep the colors of a document as its palettes have them, whatever changes it.** The store, what is changed aside, inserting, pasting, `isSameContent`, the hash. Tests: each way in of 4.1 with a TextDraw that follows; the hash of a 0.2.0 project; undo and redo; the last use goes with its palette, and not from a typed text.
4. **feat: keep palettes in the browser for every tab and window, with one undo for a change of one.** `state/palette.state.ts`, `core/palette/`. Tests with two tabs and two windows: a change, its undo, its redo; an undo in the other tab; a palette nobody uses; a change while a drag goes on; a project that is closed; a prefab nobody has open; a browser that keeps nothing.
5. **feat: read and print palettes in the text.** `@satd/dsl`, `docs/dsl.md`. Tests: the grammar, every problem of 3.4 with its place, a block with no brace, the round trip on random documents, no text of the reference reads otherwise than before.
6. **feat: write a change of a palette into the text where it stands.** Tests: value, name, add, delete, in and out; two palettes that get a name in common and lose it; a plain name that moves in; what a group shares; comments and spacing byte for byte; the promise that is checked after each edit.
7. **feat: keep the palettes of the text and of the document one.** `core/sheet/`, the list of names, the tips, the colors of the code, `docs/ai.md` with three lines and an example. Tests: typing a value, a name, a new line, a cut and a paste, the caret that leaves; a project that is opened with its text; a text whose document lost its palettes in 0.2.0.
8. **feat: write colors by the names of `#define` lines.** `@satd/pawn`, `docs/scripting.md`. Tests: the names of 2.10 one by one, collisions, own alpha, decimal, a selection, the shapes of the variables, functions, comments off; what is written reads back the same.
9. **feat: choose in the export whether palette colors are names or values.** The option, the live code, the notes, the command menu. End to end: the panel and the dialog say the same and what is copied is it.
10. **feat: pick a color of a palette in the field of a color, and let go of it.** The round swatch, the name, typing one, the top line, the swatches, the alpha. Tests: one, several, mixed, a sprite among texts; the keys; axe; the tooltips.
11. **feat: add a color to a palette from the field, and change it wherever it is used.** The plus, the first palette, the page of 2.4. End to end: one drag, five things change, one undo.
12. **feat: list the palettes where nothing is selected.** The section, its menus, renaming, deleting, folding, `From this project`. Tests: the weapon shop gives the three colors of 2.5; the picture is the same pixel for pixel before and after; the focus after a delete.
13. **feat: find palettes and their colors in the command menu.** With `complete.test.tsx`.
14. **feat: say when a project has other colors than the browser, and bring it to them.** The notice, the lines, the three buttons.
15. **feat: take the names a script has for its colors as a palette.** Tests: `#define`, `const`, the mask, a name with two meanings, one that is not defined, in and out again.
16. **feat: let the hover color follow a palette.**
17. **feat: copy a palette as text and paste it in another browser.**
18. **doc: say what palettes are** in the README, and in CONTRIBUTING what whoever changes the editor has to know: that nothing that changes a color has to know of them, what counts when a number and a link differ, and what stands beside a document.

`test/e2e/palettes.spec.ts` grows with 10 to 17, in Chromium, and 4, 10, 11 and 12 are run once in Firefox and WebKit. Each new surface goes into `accessibility.spec.ts`, `keyboard.spec.ts` and `tips.spec.ts`.

---

## 6. The drawings

Six. The project is the weapon shop of the guide (`docs/ai.md`), with the letters of the game, tabs `Weapon shop` (on), `Bank`, `Speedometer`. Exact values:

| Los Santos | | Police | |
| --- | --- | --- | --- |
| gold | `0xF2C14EFF` | navy | `0x1B2B5EFF` |
| ink | `0x10141FFF` | siren | `0xE5484DFF` |
| steel | `0x2A3247FF` | badge | `0xD9B44AFF` |
| paper | `0xE1E1E1FF` | chalk | `0xF4F6FBFF` |
| mint | `0x5FD3A1FF` | | |
| brick | `0xC8553DFF` | | |
| sky | `0x6FB7E9FF` | | |
| night | `0x0A0E17C8` | | |

Gold is the title, the three prices and the box of Buy: five. Ink is the text of Buy, and the panel with its own alpha of 88%. Steel is the box of Close.

**1. Picking a color. 1440 by 900, dark and light.** `shop_title` is selected; no code panel. In the properties the row Color: a round gold swatch and `gold`. Its popover is open to the left of it, as in 2.3: the top line with `gold`, `Los Santos`, the pencil and the unlink; the area, the hue, the alpha; `Los Santos` with eight round swatches, gold ringed; `Police` with four and a plus at the end of its heading; `Game` with today's nine squares. The pointer rests on the pencil: "Change gold wherever it is used".
*To click*: any swatch gives the title that color and the field that name. The pencil turns to the page of 2.4 and back. On that page three places of the hue, and mint typed in the value, turn all five gold things on the canvas. Undo in the top bar takes it back. Unlink makes the swatch square and the field `0xF2C14EFF`.

**2. All palettes, and one color being changed. 1440 by 900, dark.** Nothing is selected. The line between properties and layers is lower than usual, at 640, so that the section is whole. The properties: Screen, then Palettes with `Los Santos` unfolded, all eight rows, its plus and its dots, and `Police` folded, with its four colors as dots; What the game shows begins under it. The row gold is on, and its page is open to the left: `gold`, `0xF28C4EFF`, "Used 5 times here, 3 in other tabs", `Delete`. On the canvas the title, the three prices and Buy are that orange. Undo is lit, its tooltip "Undo Change gold".
*To click*: the button with the three dots (menu: Rename, Copy as text, Delete), and the fold of either palette. With both folded the section is three lines.

**3. The same names in the text. 1440 by 900, dark.** The code panel shows Text. The `@palette "Los Santos"` block with its eight lines, a small square before each value, then `$top` and `$row`, then the group. The lines of `shop_back` are marked, with `box-color: $ink 224;`, and in `shop_title` it says `color: $gold;`. `shop_back` is selected: in Box the row Color has a round dark swatch and `ink 88%`. "No problems" under the text.

**4. The export. 1440 by 900, dark.** The dialog Export to Pawn over the editor. At the left the options of today with `Colors` on Hex, and under it `Palette colors` with `Values` and `Names`, on Names: "COLOR_GOLD, from a #define line above the code." At the right the code, which starts:

```pawn
// Los Santos
#define COLOR_GOLD 0xF2C14EFF
#define COLOR_INK 0x10141FFF
#define COLOR_STEEL 0x2A3247FF

new Text:shop_back;
new Text:shop_title;
```

and goes on as today's, with `TextDrawBoxColour(shop_back, (COLOR_INK & 0xFFFFFF00) | 0xE0);` and `TextDrawColour(shop_title, COLOR_GOLD);` in view.
*To click*: Values and Names, which change the code; without names the comment and the three lines go.

**5. A project that was closed while the palette changed. 1440 by 900, dark.** `Bank` was just opened, nothing is selected. Over the stage: "This browser has other colors for Los Santos.", `Use them`, the cross. In the section, with both folded, under `Los Santos`: "Not as in this browser." and `Use those`. A second palette, `Night shift`, says "Only in this project." and `Keep in this browser`.
*To click*: `Use them`: the gold of the canvas turns to that of drawing 2, the notice and the line go.

**6. The beginnings, four crops on one sheet, dark.**
a. The popover with no palette: today's, with `+ Add to a palette` under the game's colors.
b. The moment after: the top line has the field with `yellow` selected in it, and `Palette 1` under the tracks has one swatch.
c. The section with no palette: the heading, its plus, and the menu of that open with its two items. What the game shows is right under it.
d. The right column of Import from Pawn: `TextDraws 2` with its rows, under it `Named colors 2`, the switch `As a palette` on, and the rows gold `0xF2C14EFF` and panel `0x10141FE0`.

Only 1 is needed in the light look: it has every new thing the look touches, round swatches on both grounds, the ring, the headings.
