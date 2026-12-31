# 0.3.0, part "setup": the setup on the very first use, and the tour

Everything here was tried in a rough prototype of the real editor (scratch only, `ui030/work-setup/proto`, not to be merged: it has no tests, no comments and known gaps, listed in 4.3). Numbers are measured in it. Reference pictures for whoever draws are in `ui030/work-setup/ref/`. They show nothing of the game's files. Those in `work-setup/shots/` were partly taken with a game folder given: none of that folder leaves this machine.

Words in `code style` are the exact words of the interface.

---

## 0. Changes after the drawings (31 Dec, 12:15 UTC, BINDING: where this and a later section differ, this holds)

The owner has seen the drawings and said yes to them as they are. The drawings are the measure for how it looks: `ui030/draw-one/shots/`, `ui030/draw-two/shots/` (pictures) and `ui030/draw-*/project/*.dc.html` (what is clicked). These points came out of drawing it:

- 2.4: the button is called 'Choose folder' in every browser and state. Not 'Pick folder' in Chrome, and not '... another folder' after a wrong one.
  Why: One thing should have one name. The settings need two words because they show two ways at once, and the setup shows one.
- 2.4: in the state Done the paragraph 'SATD ships no file of the game. Give it your ... folder' is left out, and the area takes its room.
  Why: It went on asking for the folder right above 'SATD draws with your game now'.
- 2.3 and 2.7: call the kill list 'Kill list' in the properties too. That is the label 'Kills' in hud.const.ts, and there is room for it.
  Why: Setup and properties are on the screen together, and the switch in one moves the switch in the other.
- 2.2 and section 6: the footer has 20 px at its sides like the rows above it, and the Server control is as wide as the Language list (176 px). (The width of Server is overtaken by 0.1.)
  Why: The buttons stuck out 4 px beyond the rows, and two controls over one another had different widths.
- Section 6, tour step 1: with the two new tools the frame is at 8, 204 and the card at 46, 202. In the code it should come from data-tour, never from numbers.
  Why: At the plan's numbers the frame would lie around the new tools and leave out Prefab.
- 2.3: decide whether the kill list needs a hint. At 1440 px wide it lies mostly behind the dialog, so switching it on shows little until the setup is closed.
  Why: It is the one choice on the page whose effect he cannot see at once.

### 0.1 THREE STEPS WITH A STEPPER ON TOP (the owner, 31 Dec 12:20 to 12:40 UTC, BINDING, over all of 2.2 to 2.7 where they differ)

His words, in the order they came:
1. "can the setup dialog, can it have like 3 phases and have a stepper on top? And start with language and theme, and then the game stuff like the HUD, the background of the canvas, etc. And then the final step is the import of the game's assets."
2. "offer more BGs. Like we already have the white BG and the color BG, the checkerboard BG. You can also offer those on the setup, and also a custom BG if they want there."
3. "Step 2 should also offer the option between" open.mp and SA-MP.
4. "I remember there was a client selector for the HUD because it is stretched or whatever on the 03 DL versions, whatever. Can you also add that choice in there?"
5. "The game files step should be called assets."
6. "Can OpenMP and SAMP choice on the game step also be similar to how we do the theme cards?"

So the setup has three pages, not two. What a choice of 2.3 writes and holds for, and what is filled in, stay as they are there unless this says otherwise.

| Step | Name in the stepper | Title | Line under it | Rows |
| --- | --- | --- | --- | --- |
| 1 | `Editor` | `Set up SATD` | `It is filled in already, and you can change all of it later.` | `Language` (comes with the languages, left out of what is built now), `Theme`, `Mouse wheel`, `On the canvas` |
| 2 | `Game` | `Your game's screen` | `What you write for, and what you see around your TextDraws.` | `Server`, `Background`, `What the game shows`, `Client` |
| 3 | `Assets` | `Your game's assets` | `SATD draws as the game does once it has them.` | the page of 2.4 as it is |

**How the rows look.** As the rows of the settings: name and hint at the left, the control at the right of the same line (Language, Mouse wheel, On the canvas, What the game shows, Client). Where the control is made of cards or pictures it lies under name and hint over the whole width (Theme 3 in a row, Server 2 in a row, Background 5 in a row).

- **Mouse wheel** (he said "Yeah, do those." to this and the next one, 31 Dec, since step 1 looked very empty): two buttons `Pans` `Zooms` (WHEEL_ACTION_OPTIONS), 160 px wide, `Pans` filled in. Hint: `What it does by itself. With ⌘ held it always zooms.` (the key as the system has it, `Ctrl` elsewhere). Writes `settings.canvas.wheel`, at once, for the whole editor. The settings call it `The wheel`: it is called `Mouse wheel` there too from now on, so that one thing has one name.
- **On the canvas:** three switches in one row like those of What the game shows: `Rulers`, `Grid`, `Snapping`. Hint: `To place things by.` They are the options of the view (EViewOption.RULERS, GRID, SNAPPING), on, off and on as now, and switch what is seen behind the dialog at once, together with the switches in the properties and the View menu.
- **Server:** two cards made like those of the theme, with two lines of the code each writes in place of a picture, and the name under it. open.mp: `TextDrawColour(title, gold);` `TextDrawUseBox(title, true);`. SA-MP: `TextDrawColor(title, gold);` `TextDrawUseBox(title, 1);`. What differs (`Colour`/`Color`, `true`/`1`) is in the accent, the rest quiet, in the font of the code. For a screen reader the button is just `open.mp` or `SA-MP`.
- **Background:** ten tiles. First row: `Black`, `White`, `Checkerboard`, `Color` (filled with the color it has, with the icon palette on it), `Your own picture` (dashed, the icon image-plus, as in the properties). Second row: the five pictures of San Andreas. Names are tooltips. Where there are no such pictures, the second row is not there.
  - `Color` picks it and opens the popover the properties have for the background's color, under the tile. The color starts as in the properties (0x2A3550FF) and is always solid.
  - `Your own picture` asks for a file. Once there is one, the tile shows it, and a click on it when it is on already asks for another. What a project says of such a picture in the properties holds here too: it stays in this browser, no file carries it, 32 MB at most, the same words when a file is no picture.
  - **What it writes:** the setting of new projects is a whole background, not only the name of a picture: `settings.editor.scene` (new in this branch, never released) becomes `settings.editor.background`, with the kind, the color and the name of the scene, read as carefully as that of a project. The own picture itself is kept once in the browser's store of pictures, under a key that is no project's.
  - A new project gets it as if its owner had chosen it there: it has its own copy from the moment the browser keeps the project, so changing or removing the default later changes no project, and deleting a project never takes the default away. An untouched project leaves nothing behind.
  - A default that says "own picture" in a browser that has none (settings brought in from a file, storage cleared) gives new projects black, with no error, and the tile asks for a picture. A settings file never carries the picture. Settings that are reset go back to black and let go of the kept picture.
  - The settings, `New projects`, row `Background`, offer the same: the list `Black`, `White`, `Color`, `Checkerboard`, the five pictures, `Your own picture`, with the field of the color beside it for `Color`, and `Choose` / `Replace` for one's own picture.
- **What the game shows:** as in 2.3.
- **Client:** a list with the words the HUD menu has (HUD_CLIENT_OPTIONS: `SA-MP 0.3.7`, `SA-MP 0.3.DL`, `Map stretched`); its hint is the sentence of the one that is on (HUD_CLIENT_HINTS). Writes `settings.hud.client`, at once, for the whole editor, as the HUD menu does.
- **The stepper** is the topmost strip of the dialog (48 px, a line under it), over the whole width: three buttons in an ordered list called `Steps of the setup`, each a round mark of 20 px and its name, with a thin line between them. The step one is on: mark filled as a filled button is, name in full strength, `aria-current="step"`. Steps before it: a check mark in the accent, the line to it in the accent. Steps ahead: the number, quiet. Every step can be clicked at any time, as everything is filled in already. `1 of 2` is gone.
- **The buttons** stand where they always are, in the order the tour has: `Skip` at the left (steps 1 and 2), at the right `Back` (steps 2 and 3) and then `Next` (1 and 2), `Later` or `Done` (3).
- All three steps have the same height (580 px as drawn), so nothing moves when one goes on. In a low window the middle scrolls; stepper and footer stay.
- `Escape` and `Skip` end it on every step, with no tour, and what was chosen stays. Escape while a list or the popover of the color is open closes only that. A reload in the middle shows it on step 1 again.
- A folder that is dropped on step 1 or 2 brings step 3 up. The notice over the canvas is sent away for good once step 3 was seen, not before.
- Keys: the focus starts on `Next`; on step 3 on `Choose folder`, and on `Done` once the files are read. Arrow keys go through the cards and tiles as in 2.3. A screen reader is told the title and `step 2 of 3` as the step changes.
- At a phone's width (390 px) the names of the steps that are not the current one may give way, never the marks.
- In the settings: `Set up SATD again` · `How the editor looks and works, the server, the background and what the game shows, then your game's files.`
- `Game files` stays the name of the page of the settings and in the status bar: he renamed the step.
- How it looks: `ui030/draw-two/shots/First-Use.png`, `@canvas` (step 1), `@game`, `@color`, `@clients`, `@stretched`, `@checkerboard`, `@desert` (step 2), `@files`, `@reading`, `@read` (step 3), `Game-Files.png`, all drawn anew for this.

## 1. What it is

The first time somebody opens SATD, one page asks what their code is written for, how the editor should look, and what they want to see behind and over the game's screen. It is filled in already, so one press goes on.
A second page takes their game folder, for the real letters and sprites, or is left for later.
Then five small cards point at the parts of the editor one after the other. All of it can be skipped, and started again from the settings.

---

## 2. How it works

### 2.1 When it shows

1. **First use** means: the browser keeps nothing of SATD for this site, that is, no key in `localStorage` that starts with `satd.`, looked at before the editor writes anything. Every visit of 0.1.0 and of 0.2.0 leaves `satd.project` behind, even one on which nothing was done (tried with both builds: neither is asked). So people who were here before are never asked, and no new mark is needed for them.
2. It shows with the first paint of the editor, over an empty new project.
3. **Reloaded in the middle:** the same window shows it again, on its first page, with what was chosen. The window (`sessionStorage`) has the key `satd.setup` with the value `true` from when it is found to be due until it closes, whatever closes it. Whoever closes the window in the middle is not asked again: the next visit finds the keys of the first.
4. **A second window** opened meanwhile does not show it (the first has left its keys).
5. **A private window** is a first use each time. The page cannot know better, and Escape is one key.
6. **A browser that keeps nothing** (storage that is refused): it never shows, or it would show on every visit. It is told by the write of `satd.setup` failing. The setup can still be started from the settings there.
7. **Storage that was cleared,** by the person or by Safari after a week without a visit: a first use again. That is right, as the settings are gone too.
8. **Files the installed app is opened with, or dropped on the window:** they open as they always do, on their tab behind the setup. The setup stays. A folder that is dropped goes to the second page (2.4).
9. If its own file cannot be loaded in time on a slow line, it opens when it arrives, but only while the project is still untouched and no dialog is open. If it cannot be loaded at all, nothing is said and the editor is simply there; the window's key stays, so a reload tries again.
10. People who used SATD before find it in the settings and in the command menu (2.7). The release notes say so; the editor does not.

### 2.2 The frame of the setup

- A dialog like the others: 560 px wide (`35rem`), corners and border as they are, header with title, a line under it and `1 of 2` at the right, a footer with the buttons. It has **no** close button in the corner, since `Skip` says it in a word.
- What lies over the editor behind it is half as strong as for other dialogs (`bg-veil/50`), because **the editor behind is the preview**: each choice is in force at once, so the theme changes the whole window, the background appears on the canvas, and the HUD, the chat and the list of kills come on where a player has them. So no extra picture is needed inside the dialog.
- The page in the middle scrolls when the window is low; header and footer stay. Both pages have the same height, so the buttons do not move.
- A click outside does nothing. It is shown once, and must not be lost by a slip.
- `Escape` closes it on either page, and no tour follows. What was chosen stays.
- `⌘K` / `Ctrl+K` opens the command menu over it, as over every dialog. What is run from there closes it, as it does every dialog.
- Nothing in it is a step of the document. There is nothing to undo, and undo is not reached from it.

### 2.3 First page

Title `Set up SATD`, under it `It is filled in already, and you can change all of it later.`, at the right `1 of 2` (read out as "Step 1 of 2").

| Row | Line under it | Control | Filled in | Writes | Holds for |
| --- | --- | --- | --- | --- | --- |
| `Language` | `Of the editor, not of your texts.` | a list, `English` | English | nothing yet | the editor. **Only drawn. Left out of what is built now.** |
| `Server` | `What the code of new projects is written for.` | two buttons, `open.mp` `SA-MP` | open.mp | `settings.editor.server` (new): `"open.mp"` or `"samp"` | new projects only |
| `Theme` | `Auto follows your system.` | three tiles with a small picture of the editor: `Auto` (cut diagonally, dark over light), `Dark`, `Light` | Auto | `settings.editor.theme` | the editor, at once |
| `Background` | `Behind the TextDraws of new projects.` | six tiles, 3 by 2: Black, Las Venturas, Los Santos, San Fierro, Desert, Desert base. The name of each is its tooltip, as in the properties. | Black | `settings.editor.scene` (new): the name of a picture, or `null` for black | new projects only |
| `What the game shows` | `Over the screen, to lay things out around.` | three switches, `HUD` `Chat` `Kill list` | all off | `settings.hud.parts`: `HUD` is map, health, money, weapon, clock and stars together; `Chat` is `chat`; `Kill list` is `kills` | the editor, at once, in every project |

Footer: `Skip` at the left, `Next` at the right, filled.

- What is filled in is what the settings say now, on a first use their defaults. So going through without touching anything and skipping come to the same, and nobody gets a different editor for having skipped.
- **The project behind it** is new and nobody touched it, so it counts as a new project: a pick of `Server` or `Background` starts it again with that. It stays untouched, is not kept, and gives its tab away as before (measured: 0 projects kept, 1 tab). When the setup is started again over a project with work in it, that project keeps its own server and background.
- `HUD` is on when any of its six parts is. Turned off it hides the six, turned on it shows the six. It never touches the chat or the kills.
- The own picture, white, a color and the checkerboard are not offered here: they are in the properties of each project.
- Were the five pictures ever taken out (`SCENES` is empty), the row is not there.
- `Skip` closes everything, with no tour. `Next` goes on.

**Keys.** The focus starts on `Next`, so Enter goes on. Tab goes through 8 places (9 with Language): Server, Theme, Background, HUD, Chat, Kill list, Skip, Next. In Server, Theme and Background the left and right arrows go from one to the next, through both rows of the backgrounds, and Enter or Space picks. The focus stays where it was when the project behind starts again.

### 2.4 Second page

Title `Your game's files`, under it `SATD draws as the game does once it has them.`, `2 of 2`.

Text: `SATD ships no file of the game. Give it your GTA San Andreas folder, the one that holds gta_sa.exe, and it reads the fonts, the sprites and the models there.`

Then a dashed area that takes the room there is, and under it `The files are read here, in your browser. Nothing leaves this computer.`

The area has one of these states:

| State | In the area | Under it | Footer |
| --- | --- | --- | --- |
| Asked, Chrome and Edge | folder icon, `Drop the folder here`, button `Pick folder` (filled); on Windows and Linux also `Chrome and Edge do not let you pick a folder under Program Files. Drop it here instead.`; on a Mac no such line | | `Back` · `Later` |
| Asked, Safari and Firefox | the same with `Choose folder` and `The browser may ask to confirm an upload. That is its word for handing files to a page: nothing is sent.` | | `Back` · `Later` |
| Asked, a browser with neither | the same with `Choose files` and `models/fonts.txd and data/fonts.dat are enough for text.` | | `Back` · `Later` |
| Read | a bar with `Looking through the folder`, then `Reading models/txd/ld_card.txd` and `14 of 38`, then `Keeping the files in this browser` (the progress the settings have) | | `Back` · `Later` |
| Wrong folder | as asked | in red, what the settings say now: `Nothing the editor reads was found there. Give it the folder that holds gta_sa.exe: it looks for data/fonts.dat, models/fonts.txd and the texture dictionaries (.txd) of the models folder.` | `Back` · `Later` |
| Not all of the fonts there, as when the folder `models` was given | as asked, with `Pick another folder` or `Choose another folder` | in the color of a warning: `The fonts were not all in that folder. Give it the one that holds gta_sa.exe.` | `Back` · `Later` |
| Done | check mark, `SATD draws with your game now`, the sentence the settings have: `Read from GTA San Andreas just now. 5 files, 1.2 MB, kept in this browser.` (`Read just now. …` for files without a folder; the end is `known until this window is closed.` where the browser does not keep them, with the warning the settings have) | | `Back` · `Done` (filled) |

- The folder, or the font files alone, can be dropped anywhere on the window, on either page, with the overlay that is there now. As a reading begins while the first page shows, the second comes up by itself and shows how far it is (tried).
- `Later` and `Done` close the setup, and the tour begins if this is the first use. `Later` while files are read lets the reading go on, and a toast says how it ended, as now.
- `Back` goes to the first page, with everything as it was.
- Started again with a game that is known, the page opens in the state Done. Another folder, reading again and forgetting are in the settings.
- **What is not said twice.** Once this page was seen, the notice over the canvas (`This is the outline view…`) is sent away for good: it asks for the same thing. The status bar goes on saying `Outline · no game files` and leads to the settings. While the setup shows, that notice is hidden. No toast says `Your game's files were read…` while the page says it itself.
- **Focus:** on `Pick folder` / `Choose folder` as the page opens, on `Done` once the files are read. A screen reader is told `Your game's files, step 2 of 2` as the page changes.

### 2.5 The tour

Five cards. Each points at something with a blue frame of 2 px around it and lies beside it. **Nothing is dimmed and nothing is blocked:** whoever wants to try at once what a card says does so, and the card stays. It only points. It adds nothing to the project, opens nothing, and changes no setting. (The earlier drawing darkened the whole window. That is left: the person has just come out of a dialog, and a tour that locks the editor is what people click away.)

| | Frame around | Card | Title | Text |
| --- | --- | --- | --- | --- |
| 1 | the five tools T, B, S, M, P in the toolbox | beside, at the right | `Put something on the screen` | `Pick a tool and draw with it on the game's screen, or drag it there.` |
| 2 | the panel at the right, properties and layers | beside, at the left | `Change what is selected` | `Its text, its place and its colors are in this panel. The layers are under them.` |
| 3 | `HUD` and `Code`, in the bar over the canvas | under | `See what goes with it` | `HUD shows the map, the chat and the rest a player has on the screen. Code shows the Pawn code, which changes as you work.` |
| 4 | `Preview` and `Export` | under | `Try it, then take it along` | `Preview shows the screen as a player sees it. Export copies the Pawn code for your server.` |
| 5 | the search | under | `Find anything` | `Type what you want to do or what you are looking for. ⌘K opens it from anywhere.` (the shortcut as the person has it, `Ctrl+K` on other systems, in a key cap; the second sentence is left out when the shortcut was taken away) |

Under the text of each: `1 of 5` at the left; at the right `Skip` (not on the last), `Back` (not on the first), `Next` (filled), which is `Done` on the last. The card is 304 px wide and 124 or 142 px high.

- Goes on with `Next`. Is left with `Skip`, with `Done`, or with Escape while the focus is in the card. Escape on the canvas does there what it always does, and the card stays.
- The focus starts on `Next` and stays there, so Enter goes through all five. A screen reader hears the new title and text each time. At the end the canvas has the focus.
- Letters are shortcuts again as soon as the canvas has the focus, that is, after a click on it. While the focus is in the card they do nothing.
- **When what it points at is hidden:**
  - The panel at the right is closed: step 2 frames the button that shows it, in the top bar, and says `Its text, its place and its colors are in the panel this button shows, with the layers under them.` The tour does not open it: how the person left the editor is theirs.
  - The bar is too narrow for `HUD`: `Code` alone is framed. The words stay, since the View menu has the HUD.
  - At 390 px the names are icons, and the frame is around the icons. `Export` is partly out of the window there: the top bar is scrolled until both are in it.
  - No step is ever left out: at every size that was tried (1440, 1280, 1024, 768, 390 wide, 390 high) each has something to point at.
- The frame follows as the window is resized or a panel is opened, closed or dragged.
- While a dialog, the preview, the command menu or a question is open, the card and the frame are not there. They come back after it, and do not take the focus then. So somebody who tries `Preview` at step 4 comes back to step 4. An open menu lies over the card.
- A reload ends it. It can be started again.

### 2.6 How they follow one another

First use: page 1, `Next`, page 2, `Later` or `Done`, tour, editor. `Skip` or Escape on either page: the editor, with no tour.
Started again: the setup ends in the editor. The tour does not follow, as it has a button of its own.

### 2.7 Started again, and changed later

- **Settings, Editor**, a last group `First steps`:
  - `Set up SATD again` · `The server, the theme, the background and what the game shows, then your game's files.` · button `Start`
  - `Take the tour` · `Five short steps through the editor.` · button `Start`

  For a screen reader the buttons are called `Start the setup again` and `Start the tour`, so that each has the word it shows in its name. Either closes the settings.
- **Command menu**, among the settings, under those same two names. Other words they are found by: "setup, wizard, first use, welcome, onboarding, start" and "tour, tutorial, introduction, first steps, how to, help".
- **Settings, Editor, New projects**, under `Target screen`:
  - `Server` · `What the code of a new project is written for. A project keeps its own from then on.` · `open.mp` `SA-MP`
  - `Background` · `What lies behind the TextDraws of a new project.` · a list: Black, Las Venturas, Los Santos, San Fierro, Desert, Desert base

  As with the target screen now, they change nothing of the project that is open.
- The theme has its row there already. HUD, chat and kills are in the `HUD` menu over the canvas and in the properties. No second place is made for them: they are one setting for the whole editor, so "the default" and "now" are the same.

---

## 3. What it changes in the files

**Document, text format, Pawn code, prefabs: nothing.** The code of a project is written for the server that project says, as today.

**Project file: no new field.** A new project says what its defaults gave it, in fields that exist. With SA-MP and Las Venturas (from the prototype):

```json
"background": { "kind": "picture", "color": 708137215, "scene": "las-venturas" },
"export": { "pawn": { "target": "samp", "...": "every other option as it comes" }, "picture": { "...": "" }, "read": {} }
```

With open.mp and black it says what a new project of 0.2.0 says, byte for byte: `"export": null`, and black as its background.

- Files of 0.1.0 and 0.2.0 open as they did. One that says nothing of its export **stays open.mp**, and one that says nothing of its background stays black, whatever the person's defaults are. The defaults are used in one place, where a new project is made, and never where a project is read.
- An older editor opens a new file (tried: no question, no error). 0.2.0 shows all of it. 0.1.0, which has no pictures, shows black behind and the right server.

**Settings** (`satd.settings`, and the file they are exported to; version stays 1): two new fields in `editor`:

```json
"editor": { "theme": "auto", "screen": { "width": 1920, "height": 1080 }, "server": "samp", "scene": "las-venturas", "...": "" }
```

- Missing or odd: `server` becomes `"open.mp"`, `scene` becomes `null`. So does a scene this version has no picture of.
- An older editor ignores both, and drops them when it next changes a setting.

**Browser storage:** `satd.setup` in `sessionStorage`, only while the setup is open on a first use.

---

## 4. What it has to agree with, and the traps

### 4.1 Where in the code (under `apps/editor/`)

| What | Where |
| --- | --- |
| First use, before anything is written | `src/core/app/start.helper.ts`, `prepareEditor`: ask first, before `restoreSession()`; `src/core/storage/storage.helper.ts`, `listStorage("satd.")`, `writeStorage(..., EStorageArea.WINDOW)`; the key in `src/core/consts/storage.const.ts` |
| The dialog | a fourth value `SETUP: "setup"` in `src/core/enums/dialog.enum.ts`. Everything that asks whether a dialog is open (`clipboard.hook.ts`, `field.helper.ts`, `preview.command.ts`, `LoadedPart.tsx`, `ExportMenu.tsx`, `FileMenu.tsx`) is right by itself then. Pattern: `components/export/pawn-dialog/PawnDialog.tsx` |
| What it shows, loaded apart | two parts in `src/core/consts/part.const.ts`, at the end of `PARTS`; `listShown()` waits for the first when the setup is due |
| New projects | `src/core/project/session.helper.ts`: `startProject` and the empty project of `openUnread`; `src/core/import/import.helper.ts`: `importAsProject` with a name. One function makes a new project for all three. Any other part of 0.3.0 that wants a default for new projects puts it there, and not in the setup |
| The untouched project | `isUntouched()` of `src/core/tabs/show.helper.ts`, then `startProject(id of the project)` |
| Settings | `settings.type.ts`, `settings.const.ts`, `readEditor` of `settings.helper.ts`, `EditorSettings.tsx`, and `EDITOR_CONTROLS` of `src/core/command-menu/setting.helper.ts`, without which it does not compile |
| HUD | `HUD_GROUPS[0]` of `src/core/consts/hud.const.ts` is the six parts; `showHudPart` of `src/core/hud/parts.helper.ts` for the chat and the kills |
| Game files | `src/core/game/game.helper.ts` (`pickGameFolder`, `takeGameInput`, `takeGameDrop`, `fail`, `report`), `listing.helper.ts` (`hasDirectoryPicker`, `hasFolderInput`), `getGamePartState` of `part.helper.ts`, `components/settings/game-progress/GameProgress.tsx` |
| Notice over the canvas | `components/layout/stage-notice/StageNotice.tsx`, `useNoticeStore.dismiss(EOutlineReason.NO_GAME)` |
| What the tour points at | `ToolBox.tsx` with `ToolPicker.tsx`, `SidePanel.tsx`, `HudButton.tsx`, `SheetButton.tsx`, `PlayButton.tsx`, `ExportMenu.tsx`, `MenuButton.tsx`, and the button of the side panel in `TopBar.tsx`: each gets a `data-tour` with the name of its step. The frame is around all that have the same one and are visible |

### 4.2 Traps, each with the answer

1. **Every end-to-end test starts in an empty browser, so every one would meet the setup** (tried: all of `app.spec.ts` fails). Answer: `playwright.config.ts` gives each context a key it kept: `use.storageState: { cookies: [], origins: [{ origin: "http://localhost:<PORT>", localStorage: [{ name: "satd.setup", value: "true" }] }] }`. Contexts a test opens itself take it too. `pwa.spec.ts` serves from addresses of its own: one line in its `open`, `page.addInitScript(...)` with the same key. Tried with 12 of the spec files: 178 of 178 tests pass with those two changes and no other. The rigs for Firefox and Safari take `storageState` too (tried). The spec of the setup itself says `test.use({ storageState: { cookies: [], origins: [] } })`.
2. **Changing the background of the open project would make it a changed project:** it would be kept, listed, and no longer give its tab away. Answer: while it is untouched it is started again under its own id, which puts its mark where it is.
3. **A project file that says nothing of its export or its background (`null`) means open.mp and black.** Were the fallbacks of `showProject` or of `useExportStore.open` changed to the person's defaults, every old project would be exported for another server without a word. Answer: they stay as they are.
4. **A text file (`.tds`) opened as a project** says nothing of a server, and starts with open.mp and black as now, not with the defaults. Were they put in, the same file opened again after a default changed would be taken for another version, and a question asked. Text that is *pasted* goes into the project that is open, which has the defaults.
5. **The tab of a prefab** shows code for open.mp as now: a prefab says nothing of its export (`toPrefabProject`).
6. **`showHud()` counts the kill list as part of the HUD.** The setup has a switch of its own for it, so it needs a change of just the six parts.
7. **A folder one level too deep reads "well".** Given `models` or `data`, the reading succeeds and the settings call it done, though a font file is missing and texts still have stand-in letters (tried). Answer: Done only when `getGamePartState` gives `FOUND` for both `FONT_DATA` and `FONT_SHEETS`, which modified fonts give too; else the state "Not all of the fonts".
8. **A second folder must take the place of the first there.** `takeGameDrop` holds what is dropped against what is known, unless the store says it was asked for. Answer: while the page asks, `useGameStore.ask(EGameReading.REPLACE)`, and `ask(null)` as it is left.
9. **What goes wrong with the folder** is said in a toast unless the settings are open (`fail`). The setup has to count as such a place, or it is said twice.
10. **A double click on `Next`** lands its second click on `Later`, which is in the same spot, and the second page is gone unseen. Answer: `Later` and `Done` ignore a click whose `detail` is over 1.
11. **The card of the tour takes Escape away from the canvas.** A popover of Base UI swallows it even when it is told not to close: a box that was drawn could not be deselected (tried). Answer: in `onOpenChange`, for Escape from outside the card and for a press outside: `details.cancel()` and `details.allowPropagation()`. Tried: Escape deselects then.
12. **The focus is lost** where what had it goes: after the reading, and at the end of the setup and of the tour, for nothing had the focus before them on a first visit. Answer: `Done`, and `findCanvas()`.
13. **Whatever closes the dialog has to take the window's key away.** The command menu, the settings and the preview close it through the store, not through the dialog's own close: `About SATD` run from the menu left the key behind, and the setup came back at the next reload (tried). Answer: do it as the dialog stops being open, not in a button.
14. **Going through values in the command menu** (`trial`) shows them for a moment without keeping them. `Server` and `Background` of new projects get no trial: there is nothing to see.
15. **The main script is at 1,196 kB, and the build warns from 1,200.** The prototype, with the tour in it, went to 1,201 kB. Answer: both the pages and the tour are parts of their own (the prototype's: 3.6 kB compressed). Only the frame of the dialog, the check for the first use and which step is on are in the main script.
16. **The frame of the tour is measured in a `ResizeObserver`:** set it in the next animation frame, or Safari's engine reports a loop.
17. **Colors stand in `styles/main.css` alone,** and the tiles of the theme need both looks at once. Answer: the three pictures are small SVG files, as the logo is.
18. **Longer words and right to left, later:** no button has a fixed width but the two of `Server`, which is a least width; the lines under the rows wrap; the card grows; margins and sides are said by start and end (`side="inline-end"` in Base UI).
19. **The question about storage for good** (`watchPersistence`) does not come up in the setup: it is asked when a project is first kept after the game's files were given. Nothing to change. The same holds for the offer to install, which waits in the File menu, and for the toast `SATD now works with no network`, which may show under the setup for its four seconds.
20. **Safari gives an app in the Dock storage of its own,** so its first start there is a first use, with the settings empty as well. Known of Safari, not tried here.

### 4.3 What the prototype does not have

The fallback words of step 2, `Choose files`, the words of a browser that keeps nothing, the check by `getGamePartState` (it looks at the message of the part), the key taken away by whatever closes the dialog, the settings rows, the menu items, and the focus after reading and at the end of the tour.

### 4.4 Tried, with numbers

- Chromium at 1440 × 900, 390 × 844 and 844 × 390, both looks at the first; Safari's engine at 1440 × 900; Firefox at 1280 × 720: setup, reload in the middle, folder and tour go through. Not tried: a real Safari on a Mac, a screen reader, a finger, a real drop out of the file manager onto the setup (a drop made by a script was), a whole game folder with its archives.
- The dialog: 560 × 602 at 440, 121 in a window of 1440 × 900, with the row for the language; 526 high without it. At 390 × 844: 358 × 754 at 16, 17.
- At 844 × 390 it is 358 high and its middle scrolls.
- 8 stops of the Tab key without the language, 9 with it, then around again, in Chromium and in Firefox.
- Enter on `Next`, `Later` and the five cards goes through all of it.
- A paste while it is open puts nothing in the project. A project file dropped on it opens behind it, and a background picked after that leaves that project as it is.
- Letters, a box that was drawn, the settings, the preview and the Export menu while the tour is open: all as said in 2.5.

---

## 5. The order to build it in

Each is one small commit that leaves the editor whole.

1. **`feat: have new projects start for the server and with the background the settings say`** — `server` and `scene` in the settings, the two rows under `New projects`, their controls in the command menu, one function that makes a new project.
   Test: read, missing, odd and unknown values; a new project, a Pawn script imported as a project and the empty project of a browser that cannot be read have them; a project file that says nothing stays open.mp and black with other defaults; with the defaults as they come a new project is written as in 0.2.0, with the same hash; it is untouched and gives its tab away with a picture behind it; e2e: set both, New project, the code panel says SA-MP and the picture shows, the project that was open keeps its own.
2. **`test: have the end-to-end tests start in a browser that was here before`** — `playwright.config.ts` and `pwa.spec.ts`.
   Test: the whole suite passes as before, in all three engines.
3. **`feat: ask on the first use how the editor is to start`** — the first use, `EDialog.SETUP`, the first page alone, with `Skip` and `Done`.
   Test (unit): due with no key, not with any `satd.` key, not when the window's key cannot be written, due again after a reload. Test (e2e): shows on an empty browser at the first paint; not on the next visit, in a second window or with storage refused; each choice writes its setting and shows behind; the project stays untouched and is not kept; a project with work keeps its own when it is started again; keys alone; paste, letters and a click outside do nothing; the command menu over it, and the key is gone however it closes; a project file dropped on it opens behind it; axe in both looks; 390 px; `tips.spec.ts` for the backgrounds.
4. **`feat: take the game folder in the setup`** — the second page, `Next` in place of `Done`, the notice sent away, no second word in a toast.
   Test: each state with a real, a wrong, a too deep and an empty folder; with and without a directory picker; a drop on either page; `Later` while it reads; a double click on `Next`; the focus after it.
5. **`feat: show around the editor in five steps`** — the tour, after the setup of a first use.
   Test: each step frames what it names (one unit test holds every step to a `data-tour` that exists, so that a button that is moved is noticed); goes on, back, ends; Escape from the card and from the canvas; a TextDraw drawn while it is open; the panel closed; the preview, the settings and the menu over it and back; 390 px, where `Export` is scrolled in; nothing of the document or the settings changes; axe.
6. **`feat: start the setup and the tour again from the settings`** — the group `First steps` and the two items of the command menu.
   Test: both ways; over a project with work; the tour does not follow a setup that was started again; `complete.test.tsx` holds the names to those of the menu.
7. **`doc: say what is asked on the first use`** — README, "The game's files": it is asked for on the first use, or later in the settings. CONTRIBUTING: defaults of new projects are used only where one is made; `data-tour`; tests that want an empty browser say so.

Later, with the languages: the row `Language`, first on the page. Nothing else changes for it.

---

## 6. The drawings

Six pictures. The HUD in them is the one SATD draws **without** the game's files (`ref/2-first-light.png` has it, with the pistol and not the fist). The backgrounds are the five that come with the editor.

**A. "First use" — 1440 by 900, dark, can be played.** The one that matters; the others are for what is not seen by clicking.
Starts as `ref/1-first-dark.png`: the editor as it opens with nothing in it (`Untitled`, 1920 × 1080, 55%, `Nothing selected`, `No TextDraws yet`, `Outline · no game files`, `v0.3.0`), under a light veil, and the first page over it with everything as filled in, the row `Language` included.
Can be clicked:
- `open.mp` / `SA-MP`: the pressed one changes.
- `Auto` / `Dark` / `Light`: the whole picture takes that look (Auto is dark here).
- the six backgrounds: the picture appears on the canvas behind, and the properties at the right say `Picture`.
- the three switches: the parts appear on the canvas behind, and the switches in the properties go along.
- `Language`: opens to a list with `English` alone. It is not built now.
- `Next`: the second page (`ref/3-second-chrome.png`). `Back` returns.
- `Pick folder`: the bar for a second, then `SATD draws with your game now` and `Done`.
- `Later` or `Done`: the tour, five cards as `ref/4-tour-1-dark.png` to `ref/4-tour-5-dark.png`, with `Next`, `Back`, `Skip`, `Done`.
- `Skip`, or the end of the tour: the editor alone, with a small link in a corner of the drawing, outside the editor, `Play again`.

Places, in pixels of the window. The dialog: 440, 121, 560 × 602; header and footer 53 each; 20 of padding; labels 152 wide, 16 of gap, controls 350 wide; rows at 191 (Language), 267 (Server), 343 (Theme), 449 (Background), 597 (What the game shows). A tile of the theme 111 × 86, of which the picture is 60; a background 111 × 60; 8 between tiles.

| Step | Frame | Card |
| --- | --- | --- |
| 1 | 8, 134, 28 × 168 | 46, 132, 304 × 124 |
| 2 | 1179, 46, 259 × 827 | 865, 44, 304 × 124 |
| 3 | 853, 50, 123 × 20 | 851, 80, 304 × 142 |
| 4 | 1210, 10, 186 × 24 | 1094, 44, 304 × 142 |
| 5 | 552, 10, 336 × 24 | 550, 44, 304 × 124 |

**B. "First page, light" — 1440 by 900, light, still.** As `ref/2-first-light.png`: `Las Venturas` picked, `HUD` and `Chat` on, `Kill list` off. It shows what the light veil is for: the choices are seen on the editor behind.

**C. "Your game's files, all states" — a row of six crops of the dialog, 560 by 602 each, dark, still,** each with its name over it: `Chrome and Edge` · `Safari and Firefox` · `While it reads` (14 of 38, `Reading models/txd/ld_card.txd`) · `The wrong folder` · `A folder too deep` · `Read` (`Read from GTA San Andreas just now. 5 files, 1.2 MB, kept in this browser.`). As `ref/3-second-*.png`, where that last sentence still lacks `just now`.

**D. "The five steps" — five crops of about 480 by 280, dark, still,** in a row, each the corner of the editor its card is in, so that all the words are read at a glance. The third also in light beside it, to judge the frame there.

**E. "On a phone" — four windows of 390 by 844, dark, still:** the first page, the second page, step 2 and step 4 of the tour (with the top bar scrolled to `Export`). As `ref/5-phone-1.png`, `5-phone-2.png`, `5-phone-tour-2.png`, `5-phone-tour-4.png`.

**F. "Settings, Editor" — the dialog of the settings, 736 wide and as tall as its content, dark, still,** with a note that it scrolls in the editor. In order: `Appearance` (Theme), `New projects` (Target screen, **Server**, **Background** with `Black`), `New TextDraws`, `Properties`, `Confirmations`, **`First steps`** (`Set up SATD again` · `Start`, `Take the tour` · `Start`). What is new has a thin mark in the margin of the drawing, outside the dialog.

Icon-only buttons in all of them have their tooltip with the shortcut, as in the editor. The setup and the tour have none of their own but the tiles of the backgrounds, whose tooltip is their name.

---

## 7. What only the owner can say

1. **What is filled in on the first page.** Proposed: open.mp, Auto, black, and nothing of the HUD, which is how 0.2.0 starts. Then skipping and agreeing come to the same, and nobody's editor changes. The other way: Las Venturas with the HUD and the chat on, which looks like the game from the first second, but puts much in the way of an empty canvas.
2. **The tour leaves the editor bright and usable,** other than in the earlier drawing, where all but one thing was dark. Proposed: bright. It is quieter, and one can try at once what a card says.
