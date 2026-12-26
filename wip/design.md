# The design of 0.2.0

How the next version is arranged and what it looks like. Nothing the editor does today is lost: what is not named here goes where it fits best by the same order.

## Colors

The surfaces are the navy of the logo (#161d2e) and its neighbors, close to what master has. The violet of the logo marks only what is on, selected, in focus or done first: the tool taken up, the line of the tab that is on, the frame of the selection, a switch that is on, and the one button that is filled, Export. A row that is selected in a list is a slate blue with a violet line at its left edge, no violet fill. The part of a segmented control that is on is slate too.

A kind has a color of its own, on its icon alone, everywhere it stands: the toolbox, the layers, the head of the properties, the pickers. Dark: text #6fc3f7, box #9d9aff, sprite #6fd6a8, model preview #ffb26b, prefab #ff9ac6. Light: #0b63a8, #4f49c9, #0f7048, #9c4d00, #ab2166. A group is the muted gray. Colors that must be told apart are never told by color alone: the icons differ too.

Other values, dark and light: panel #161d2e / #f7f8fc, fields and code #0f1521 / #eff1f7, around the screen #0b0f18 / #dfe3ee, what floats #1c2438 / #ffffff, lines #27314a / #d8dce8, selected row #25304a / #dfe4f3, segment that is on #2c3751 / #dbe1f0, secondary words #9aa5c0 / #4a536b. They are tokens in src/styles/main.css and nothing else; keep the comments there true, and the tests that hold every pair of colors to its contrast.

## The bars

Top bar, 44 px: at the left the logo and SATD, then File, Edit, View, then undo and redo. In the exact middle of the window the search field, 340 px, "Search or do anything" with its shortcut at its right end. At the right Preview (outlined, a play icon), Export (filled violet, with a menu), and Settings.
- File: New project, Open file | Save file, Save file as | Import from Pawn | the recent projects | Install the app, Support SATD.
- Export: Copy the Pawn code, Export to Pawn | Export as a picture, Save as text.
- Edit: Copy, Paste, Duplicate, Delete | Select all, Deselect | Group, Ungroup, Make a prefab (once they exist) | the order. What else is in it today stays, by the same order.
- View: Preview | Game, Outline | Grid, Rulers, Guides, Snapping | Layers, Properties, Text, Pawn code | the look | the command menu.

Over the canvas, between the two panels, 32 px, always there: the button that shows the layers, the tabs, a button for a new project; at the right HUD (once it exists), Code, the target screen, the zoom, the button that shows the properties.

At the left edge of the canvas, 44 px wide, the toolbox, standing: Select, Hand | Text, Box, Sprite, Model, Prefab (once it exists), each 32 by 32 px. The one taken up is filled violet. Sprite, Model and Prefab open their picker right beside them, 348 px wide, with a search, its kinds, and pictures to pick from. A tool is clicked and then the screen, or dragged onto the screen, where it puts one right where it is let go; what follows the pointer says what it is.

The code opens between the canvas and the properties, at the right.

Status bar, 25 px: at the left how many there are and how many are selected, issues, saved; at the right the position in units, the position in pixels, the view (Outline or Game), the version, each 24 px from the next, with no line between them.

## The layers

Layers and Issues as today, how many there are at the right. Under them a search field over the whole width, "Find a layer". It finds by the name, by what the text says, and by the kind; what is found shows inside its group, which opens for it, with the number of what was found and a cross in the field. Nothing found says so, with a button that shows all.

A row, 28 px: the arrow of a group or an empty place as wide, the icon in the color of its kind, the name, what it says in the muted gray; at the right a small pointer icon on a light violet ground when players can click it, then the lock and the eye.

## The properties

The head: the icon in its color, the name to type in, duplicate, delete. Then, by what is changed most:
- A text: **Text** (the text, font, letters, align, color), **Place** (position, then the text size, by the words it has today for each alignment, in one row where they fit), **Box** (its switch in the head of the section, then the color), **Outline and shadow** (both sizes in one row, then their color, and the sentence that says which is in effect), **In the game** (scope as Global and Per-player side by side, whether players can click it, even letter widths).
- A box: **Box** (color), **Place**, **In the game**.
- A sprite: **Sprite** (the picture, its tint), **Place**, **In the game**.
- A model preview: **Model** (picture, name and number, a button to change it, turn X Y Z, zoom, both paints), **Place**, what lies behind it, **In the game**.
- Several: **Arrange** first, then what they share, "Mixed" where they differ.
- Nothing: **Screen** (size, background, and the pictures to pick), **What the game shows** (once it exists), **Canvas** (grid, rulers, guides, snapping), **Document** (name and the counts).

Arrange, in rows like every other section, each group of icons in one outlined box, icons and their targets as large as today: Align (three across, three down), Order (four), Space out (two) and Mirror (two) in one row. "to each other" or "to the screen" stands at the right of the section's head.

What the game ignores stays hidden, or dimmed with the setting on, as today.

## Tooltips

Every button that shows an icon alone has a tooltip that says what it does, with its shortcut if it has one, taken from what the user set. A test holds all of them to it.
