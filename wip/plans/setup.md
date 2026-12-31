# 0.3.0, part "setup": the setup on the very first use, and the tour


Words in `code style` are the exact words of the interface.

---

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
