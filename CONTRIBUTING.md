# Contributing to SATD

Thank you for your interest in contributing to **SATD**! We appreciate your help in making the project better.

Before you start contributing, please take a moment to review this guide, which outlines the process for contributing and the community guidelines we follow.

## Code of Conduct

We have a [Code of Conduct](CODE_OF_CONDUCT.md) that we expect all contributors to adhere to. Please read it and make sure you understand and follow it in all your interactions within our project.

## Getting Started

- If you are new to our project, please review our [README](README.md) for an overview of the project and how to get started.

- Check our [Issues](https://github.com/eoussama/satd/issues) to find tasks that need assistance or to report any bugs or feature requests.

- For security vulnerabilities, do **not** open an issue. Follow the [Security Policy](SECURITY.md) instead.

## Development Setup

The project uses [pnpm](https://pnpm.io) only. With Node.js 24 or later and pnpm 12 installed:

```bash
pnpm install
pnpm dev
```

Before opening a pull request, make sure everything passes:

```bash
pnpm check
```

It runs the dependency audit, type check, lint, unit tests, build and end-to-end tests, in that order. The end-to-end tests run in Chromium, which `pnpm --filter @satd/editor exec playwright install chromium` installs.

The end-to-end tests do not run against the build `pnpm build` makes. They make a build of their own, in a mode called `e2e`, into `apps/editor/test/e2e/dist`, and serve it on port 4173, or on the port `E2E_PORT` names. That build is the editor as it is published plus one thing: `window.__SATD__`, which hands a test the stores. Outside CI, a server that already answers on that port is used as it is.

No test reads a file of the game's, and the repository holds none. Two things in it show the game without being files of it: the pictures of the README, which show the editor with letters of the game on its canvas, and the five backgrounds in `apps/editor/public/backgrounds`, whose README says on which terms they are there. Nothing is added to either without a word of the owner. A test that needs game files builds them itself, with made-up widths and made-up pictures in the formats the game reads: `apps/editor/src/test/game.ts` writes them, and `models.ts` beside it writes the archives, the models and the lists that model previews are made from. The unit tests and the end-to-end tests both use them.

## Conventions

- The project is a pnpm workspace. A package under `packages/` stands alone: it declares what it depends on, tests itself, and is used only through the barrel at its `src/index.ts`. The app under `apps/` brings the packages together.
- In a package, a folder holds one kind of thing, and its `index.ts` exports all of it: `consts/`, `enums/`, `types/`, `helpers/`, `errors/`. Its tests are under `test/`, which mirrors `src/`.
- A file's name says what it holds: `*.const.ts`, `*.enum.ts`, `*.type.ts`, `*.helper.ts`, `*.error.ts`. The app has more of them, listed below.
- Type aliases start with `T` and interfaces with `I`. An enum is an `as const` object that starts with `E`, beside the `T` type of its values.
- Whatever is exported is documented with a `@description` block, and with `@param` and `@returns` where they apply.

### The app

The editor, under `apps/editor`, follows the same conventions, and these of its own.

- `src/` is split by what a file is to React. `components/` holds the components, `hooks/` the hooks, `state/` the stores, and `core/` everything else: plain TypeScript that renders nothing, the types of the props of the components included. `styles/` holds the style sheet, and `test/` what sets the unit tests up and what the tests share, such as the game files they build.
- `core/` has a folder for each subject, such as `commands/`, `stage/` and `view/`, which holds the helpers of that subject. What the subjects share lies by kind: `consts/`, `enums/`, `errors/`, `types/`, and `utils/` for small tools under plain names.
- `config/` holds the Vite plugins of the app's own. `service-worker.ts` writes the service worker of a build, `sw.js`, from the files the build holds, and `core/app/` follows that worker in the page. The worker keeps every file the editor can ask for, so the editor opens from what the browser kept and a new build waits until the user reloads into it, under `pnpm preview` too. The development server has no worker. `notices.ts` writes `notices.txt`, the licenses of the packages whose files the build holds, which the about section shows. A package that comes with no text of its license stops the build.
- The app has no barrels. A file is imported by its own path, with its extension, and a package by its name.

A file's name says what it holds, as in a package:

| File                                         | Holds                                                    | For example                                             |
| -------------------------------------------- | -------------------------------------------------------- | ------------------------------------------------------- |
| `PascalCase.tsx`                             | One component                                            | `CommandButton` in `CommandButton.tsx`                  |
| `*.props.type.ts`, under `core/types/props/` | The props of a component                                 | `ICommandButtonProps` in `command-button.props.type.ts` |
| `*.hook.ts`, under `hooks/`                  | One hook                                                 | `useCommand` in `command.hook.ts`                       |
| `*.state.ts`, under `state/`                 | One store                                                | `useViewStore` in `view.state.ts`                       |
| `*-state.type.ts`, under `core/types/state/` | What a store holds, with the functions that change it    | `IViewState` in `view-state.type.ts`                    |
| `*.command.ts`, under `core/commands/`       | One command, which `core/consts/commands.const.ts` lists | `zoomInCommand` in `zoom-in.command.ts`                 |
| `*.worker.ts`, under `core/`                 | What runs in a Web Worker, off the page                  | `game.worker.ts`, which reads the game's files          |
| `*.test.ts`, `*.test.tsx`                    | The unit tests of the file beside it                     | `zoom-in.command.test.ts`                               |
| `*.spec.ts`, under `apps/editor/test/e2e/`   | End-to-end tests, with what they share in `helpers/`     | `canvas.spec.ts`                                        |

- A component has a folder of its own, named in kebab-case, under the part of the editor it belongs to: `components/generic/command-button/CommandButton.tsx`. It is a function named as its file, which takes its props as one `props` and is the default export of the file, as it is or wrapped in `memo`. Nothing else is exported from it.
- A store is made with zustand, and holds its values and the functions that change them in one object. Code outside React reads it with `getState()`.
- One thing the editor can do is one command. A button, a menu item and a shortcut that do the same thing run that command, so none of them does what the others would not. Commands that differ by one value alone, such as the side `align.command.ts` aligns to, are made in one file and listed together.
- Everything the editor does and sets is in the command menu, which `core/command-menu/` lists. A command is in it once it is in `commands.const.ts`: its `words` are the other names people look for it by, and `reason.helper.ts` says why it cannot run now. A setting, a property and an option of an export is added to `setting.helper.ts`, `property.helper.ts` or `export.helper.ts`, under the name it has where it is set otherwise. `complete.test.tsx` fails when one of them is missing there or goes by another name. What the menu lists is loaded apart from the editor: a file that is loaded with the editor imports `toggle.helper.ts` and `field.helper.ts` of that folder, and nothing else of it but types.
- The editor is arranged in one way. The top bar has what is of the editor and of its files: the menus, undo and redo, the search in the exact middle of the window, and the preview, Export and the settings at the end, after the button of the side panel, which is over that panel. The bar over the canvas has what is of the project that shows and how it is looked at: the tabs, the code, the screen and the zoom. The toolbox, a column of its own and all there is at the left, has what makes something. The side panel, at the right, has what is selected over all there is: the properties, and under them the layers and the issues. The code opens between the canvas and that panel. What is new goes where the like of it is, and what a menu holds is a command.
- The properties and the layers are the two halves of the side panel, and one of them is always open. Whatever goes to something in one shows it with `showHalf` of `core/panel/half.helper.ts`, or `showLayersTab`, which open the panel and the half as they need, and leave them open. How the two share the height and which is collapsed is a setting, `halves`. In a panel too low for both one gives way until there is room again, which is of the window and not kept: `state/halves.state.ts` has it, and `readCollapsedHalf` tells what shows, whatever the reason.
- The commands that make something new take up a tool, with `take` of `state/tool.state.ts`: what is dragged over the canvas is drawn then, a click puts one of the usual size, and Enter one in the middle. The tool is put down with that, and with Escape and V. What adds a TextDraw at once, as the menu of the canvas and most tests do, calls `addNewTextDraw`.
- The editor is the same in every browser. It is never asked which one runs it, only what that one can do. What some do with a key by themselves is kept from them: `core/commands/shortcut.helper.ts` stops a character that is no shortcut where nothing is typed, which starts a search in Firefox, and `core/utils/alt-key.ts` stops Alt as it is let go of after it was held for something the pointer did, which opens the menu bar there. How far a wheel turned is read before its unit where it moves something along, and after it where its notches count, since Firefox then tells of it in lines and not in pixels. The first question decides it for the whole turn, so whatever listens to the wheel hands the turn to `readWheel`, `toStepPixels` or `countZoomSteps` before it asks anything of it.
- The toolbox goes by `DRAW_TOOLS` of `core/consts/tool.const.ts`. A tool, and a picture in the picker beside it, is dragged onto the canvas with `carryTool`, which makes one there with the very functions a click on the canvas does. What follows a press by itself, as that does, goes by `core/utils/press.ts` for which press it is and for whether it still is one. What is picked before it is drawn is kept in the tool store, and `dressPicked` gives it to whatever makes one, so a tool of another kind that picks something has its case there. The tool for prefabs draws nothing and puts one where it is let go of, which `core/tool/put.helper.ts` tells apart.
- A command that opens something to type in gives it the keys with `takeKeys`, which runs after its shortcut and after the command menu, and not after a button: whoever works with the pointer keeps the keys where they are.
- With several TextDraws selected a property is compared and changed among those the game reads it for, with `getSharedField` and `changeField` of `core/properties/readers.helper.ts`, so that "Mixed" is never said of one that does not have it. A color that is another thing for each kind, as the text color is the tint of a picture, has a field for each kind in `KIND_COLOR_FIELDS`.
- The properties are sections, each a component of its own, and `SelectionProperties.tsx` alone says which come and in what order: what is changed most first, by the kind of what is selected, and what the game ignores last. The order stays while one thing is selected and changed, so that a field is never pulled away from under the keys.
- What the panel calls otherwise than a script does keeps the name a script has for it in the command menu, in the text and in the code. Even letter widths are the game's `proportional` turned around, and `EVEN_WIDTHS_FIELD` of `fields.const.ts` is the one place that turns it.
- The list of layers shows what `core/layers/search.helper.ts` finds. A kind is found by the words people use for it, which are in `core/consts/layer-search.const.ts`, so a new kind of row has its words there. What is searched for is kept by the id of its project, and whatever is done to all of the list from within it, such as selecting it, is done to what shows.
- What a lock keeps is decided in one place, `core/document/locked.helper.ts`. A command that changes what is selected asks it which TextDraws those are, so that a locked one is left as it is by all of them alike.
- Which TextDraws are held together is said by the document: a TextDraw and a group each name the group they are in. The rules groups keep are those of `@satd/model`: none is empty, none is in itself, and what is in one stands together in the drawing order. Whatever makes a document of other TextDraws, groups or places in the order goes through its functions, such as `settleGroups` and `moveMembers`, which give the document back as it was where nothing changes. A name can be any text, and is free of the rules of a variable. The id follows the name, as that of a TextDraw does, through `giveGroupName` of `core/group/`.
- A copy of a prefab is a group that says which one it is of, by the rules of `@satd/prefab`: each TextDraw in it says which part of the original it is and which of its fields are its own. Nothing that changes a TextDraw has to note that. The document store compares what was there before a step with what is after it, in `settleCopies` of `core/prefab/own.helper.ts`, whatever made the change. What scales a group says so with `noteScaled`, since the numbers alone do not tell a larger copy from one with other sizes of its own.
- A prefab is kept as a project is, in the same store, and says besides that it is one. So its tab, the saving, the windows, the undo of a deletion and the cleaning need nothing of their own for it, and what lists projects leaves it out with `listPlain`. `core/prefab/library.helper.ts` reads the prefabs from that list into `state/prefab.state.ts`, whoever kept one, and `follow.helper.ts` has the copies follow in every project that is open. In a project that is opened later nothing changes until somebody asks for it. The ids in a prefab stay as something in it is renamed: its copies go by them.
- A copy whose prefab this browser does not have is a plain group to the editor: ask `findPrefab`, and not whether the group says anything of a prefab.
- What is selected is every TextDraw of it, those in a group that is selected as one among them, and beside them the ids of those groups. What changes TextDraws, as a color does, reads the selection and has nothing to know of groups. What takes a group as one, as aligning, counting and the order do, asks `getSelectedUnits` or `partByUnit` of `core/group/unit.helper.ts`, where a group is one thing. An id can be an empty text, so only `null` says that there is no group.
- What a click on the canvas takes, of the groups around the TextDraw it is on, is told by `core/group/reach.helper.ts` from what is selected. Nothing remembers which group was gone into. What is new goes into that group, over what is in it: whatever makes a TextDraw or brings some in asks `readEntered` of `core/group/entered.helper.ts` where.
- A shortcut can run another command where something holds, as Enter does while a group is selected. The command says so with `context`, and `core/commands/context.helper.ts` tells what holds now.
- The rows of the list of layers are told by their keys, which `core/layers/rows.helper.ts` makes: a group that holds TextDraws of both scopes has a row under each. Which groups are open is kept by the id of the project beside where the list is scrolled to, and is no step of the history.
- A drag on the canvas changes the stores with every move of the pointer, and what it changes is drawn straight from them. A component reads the document and the selection with `useSettledDocument`, which stays as it was until the drag ends, so that nothing renders in the middle of one. The few numbers that go along with a drag are written where they show, by what listens with `followDrag`.
- The id of a TextDraw is the one the text of the document gives it, made of its name. Whatever makes a TextDraw takes its id from `toDerivedId` of `@satd/dsl`, and whatever renames one goes through `giveName` of `core/document/`, so that a TextDraw is the same one on both sides.
- The document and the text it is written as are kept one by `core/sheet/sync.helper.ts`, and there is one history, the document's: each document in it has its text. Nothing else writes the text. A change of the document is made with the `change` of its store like any other, and is written into the text from there.
- A guide is no TextDraw, and nothing that reads the document finds one in it: it is in no code, no picture, no text, no limit and no count. `core/guide/keep.helper.ts` keeps the guides beside the document. Each document of the one history has its own, as it has its text, and whatever makes a document of the one before it hands them on without knowing of them. The project has them under `guides` beside its document. What is done with a guide is a function of `core/guide/change.helper.ts`, each of them one step.
- A guide is selected in place of the TextDraws, never along with them, in the store of `state/guide.state.ts`. A command that acts on what is selected asks `readSelectedGuide` first where it acts on a guide too.
- A TextDraw is exported under its own name unless the compiler or an include of the script has it, and so are the arrays and the functions the user names. The names the compiler has are the model's. Those of the includes are in `core/consts/include-name.const.ts`, each found by compiling it, and `core/export/include-name.helper.ts` is the one place that goes by them.
- What was read from a script goes back out as what the script keeps it in. `importPawn` of `@satd/pawn` gives that home of each TextDraw, the project keeps it under `read` in its settings, and `placeTextDraws` finds a place for what was added since. Whatever it does with a TextDraw that the script does not have is told in the notes of the export.
- Whether a text is a script, a screen written as text or neither is told in one place, by `readScreen` of `core/sheet/open.helper.ts` and `holdsScript` of `core/import/source.helper.ts`, for a paste on the canvas and for a `.txt` file alike.
- What the server is given of a text is said in one place, `core/textdraw/sent.helper.ts`: a text without the spaces at its end, for which the game would lose a line, and a blank in place of nothing. Whatever draws, measures, checks or exports a TextDraw asks it. The document keeps the text as it was typed, and `@satd/layout` stays the game's own.
- The preview has the screen as a player sees it. It is under `components/play/`, and `core/play/stage.helper.ts` runs it from the stores: where the cursor is tested is what `@satd/layout` says the client stores, and what is pointed at is painted straight from `state/play.state.ts`, which no component reads that of. Nothing of the editor is drawn on its screen, but for the click areas somebody asks for and the frame of what the Tab key is on. What is switched in it stands in the middle of its bar as a `PlaySwitch`, and is in the command menu by `core/command-menu/play.helper.ts`.
- The color what a player points at takes is no property of a TextDraw: a script gives one for all of them to `SelectTextDraw`. It is the project's, as what lies behind the TextDraws is. What is kept with a project after a version was released is left out of the text its hash is taken of while it is what a new project has, in `core/project/content.helper.ts`: the browser holds the hash against that of a file it saved before.
- What keyboards, systems, pages and files bring that looks like a plain character or does not show is listed in `core/consts/character.const.ts`, and `core/character/` says what is meant by it, for a field, a number, a name, the text of a document and a script. Every field of the page has it from `core/character/typing.helper.ts` without doing anything for it. A field for numbers says so with `inputMode`, and one for a name that is free to be anything is marked with `data-free-name`.
- A message that quotes something goes through `core/character/describe.helper.ts`, so that a character that does not show goes by its number and is told with what to do about it.
- The Pawn code a project is exported as is written by `core/export/live.helper.ts` alone, into the store of `state/script.state.ts`, for as long as somebody shows it: a component with `useScript`. The panel beside the canvas, the dialog, and what is copied and downloaded have it from there, so they never differ. The preview names what is clicked as that code does, which `core/play/call.helper.ts` reads off the code of the whole document, whatever is written of it elsewhere. It goes along with a drag while that is quick, and waits for the drag to end where it is not.
- `docs/ai.md` is the guide the Export menu and the panel of the text copy for AI chats, word for word. Its tests read every example in it, lay it out, and hold its table to the properties and the defaults of the format, so a change of the format is a change of the guide.
- Code is shown and typed in one kind of field, which `core/code/field.helper.ts` makes with CodeMirror. What the field knows of the code is added to it: `core/sheet/field.helper.ts` for the text of the document, `core/code/pawn-field.helper.ts` for the Pawn code that is imported, and `core/export/field.helper.ts` for the one that is exported, which is only read. Such a field draws itself, and goes through no render of a component.
- What the editor can start without is a part of its own, listed in `core/consts/part.const.ts`: what the settings, the preview and the dialogs show, the pickers, the fields of code, what paints the game view, what writes and reads Pawn code. A component shows one with `LoadedPart`, and anything else asks for one with `askForPart`, which both say so when it cannot be loaded, with the way to try again, or to reload where only that helps: Safari and Firefox never ask again for a file that failed once. Where something is typed in a part, a plain field stands in its place until it arrives and hands on what was typed, as `CodeDraft`, the field of the command menu and `SearchDraft` of the pickers do, Enter included. The frame of a dialog stays with the editor, so that it always opens at once. The parts are loaded ahead once the editor shows and has nothing else to do, and those that show from the start before it does, by `core/app/start.helper.ts`. A file that is loaded with the editor imports nothing of a part but types. The build warns when what is loaded with the editor grows past its limit in `vite.config.ts`.
- What the game and SA-MP show besides the TextDraws is worked out by `@satd/hud` and painted by `core/hud/`, into `state/hud.state.ts`, from which the stage and the preview draw it. It is a setting of the editor and only a sight: nothing of it is in the document, in what is exported, but for a picture that is asked to have it, or in what is counted. Whatever offers its parts lists them from `HUD_GROUPS` of `core/consts/hud.const.ts` and runs their commands, and a menu of them is `HudItems`.
- Several projects can be open, each on a tab of its own, and one of them is on. The stores hold the one that is on, and nothing else of them is read or drawn. All a window has of a project is one `ITabWork`, which `core/tabs/work.helper.ts` takes out of the stores as its tab is left and puts back as it is gone to: nothing is copied, so a large project is gone to as fast as an empty one, and one alone costs what it did. A value of a store that is of a project belongs in there. What is of the window, such as the settings, the clipboard and the game's files, does not.
- What a part of the editor keeps of a project outside the stores, such as where a field was scrolled to or what it made of the document, goes with the tab as well: the part says how with `keepWithTab`. A subscription that reads several stores is wrapped in `onceChanged`, so that it never sees one of them with the project before.
- Whatever opens a project shows it with `showProject`, on a tab of its own, and goes to the tab of one that is open already. Whatever finishes later, as a file that is read or an undo in a toast, says which project it is about by its id, since another can be on by then: `changeWork` changes one that is not, and one whose tab was closed as well, for when that is opened again.
- A tab is closed with `closeTab`, which keeps what there is to keep and asks about what would be lost. It leaves a pinned one where it is, and so does everything that closes several, each of which is a command that says which it means. Where a tab can stand is decided in `core/tabs/pin.helper.ts` alone: the pinned ones before all others, however one is moved, opened, brought back or read from what the browser kept.
- One window edits a project at a time. Whatever shows a project of the browser claims it first, with `claimProject`, which asks when another window has it. What windows have to know of each other goes through `core/window/`.
- A page is opened anew when the browser brings it back with the back button, by `core/app/return.helper.ts`: another window can have the project by then. What is still typed in a field as the page is left is kept, by `core/project/autosave.helper.ts`.
- What the browser keeps beside the projects, such as the files of a model, goes once no project uses it and nothing can be undone to one that does. `core/cleaning/` goes by what `listUses` lists, so something new that a project needs is listed there too.
- A dialog, or what opens beside a field, gives the focus first to what is marked in it with `data-first-focus`, which it finds with `findFirstFocus`. `autoFocus` is not for a dialog: it takes the focus before the dialog has noted where it was, and closing the dialog would lose it.
- The `focus-visible` variant of the style sheet is the editor's own: it holds once a key moved the focus, which `core/utils/keyboard.ts` tells, and for a field that is typed in. What the editor gives the focus to by itself shows no frame, unless the Tab key was used before.
- What has the focus is framed with `focus-frame`, and the item of a menu the keys are on with `highlight-frame`. They are outlines, which a contrast theme of the system draws as well. No other frame is made up for it.
- A field of one value is selected as it is gone to, for what is typed to take its place, and a click leaves it selected: `keepSelected` of `core/focus/select.helper.ts` sees to that, since Safari puts the caret where it was clicked.
- A menu that is asked for with a key is about what has the focus. Safari asks for it at the corner of that, of whatever lies there. `core/utils/menu.ts` tells a key from a right click by where the button of the mouse went down, and asks for the menu again where it belongs, so a menu places itself with `placeMenu` and does nothing else for it.
- A press of the main button that begins or selects something goes by `isMainPress` of `core/utils/press.ts`: with Control held it is a right click on a Mac, and no browser there tells of the button being let go of.
- The Escape key leaves a field of the editor for the canvas, with `leaveField`, and so does Enter in the field of the name of a TextDraw or of the project: the key that comes next is that of a tool. A number and a text keep the focus on Enter. With Control or Command, Enter opens the preview and is no key of a field, which tells the two apart with `isFieldEnter`. In a dialog the field keeps the focus. A search over a list is emptied by one Escape and left with the next. A field that took the place of something, as the one a layer is renamed in does, gives the focus back to what is there again.
- A menu of a right click hands what it does to `holdMenu` of `core/utils/menu.ts`, which keeps it from going with the very click that opened it, on a page that is busy and for a hand that is slow.
- What has the focus can go away with what it was pressed for. `core/focus/keep.helper.ts` then gives it to what is in its place, so no component does that by itself, unless it knows a better one.
- A part of the editor, such as a panel or a bar, is marked with `data-area`, which is what F6 goes through, and with `data-area-start` where the keyboard starts in it, which is the innermost one where there are several, as the list of layers is under its search. What a panel holds there is in the place of nothing outside it: once it is empty the focus goes to the canvas.
- A control is called by the words that stand beside it, first, so that whoever talks to a computer can say what they see. What a script calls it can follow.
- A plain `button`, a link and a box that is ticked say `tabIndex={0}` where nothing else gives them a `tabindex`, as the components under `components/ui` do. Safari goes past one that does not with the Tab key, and leaves it without the focus when it is clicked. `expectAccessible` of the end-to-end tests finds one that is missing.
- Everything the pointer does, a key does too, or a field. What is only there for the pointer, as the marks at the end of a layer are, is hidden from a screen reader, and what it shows is said where the keyboard goes.
- The canvas is a picture to a screen reader. What is on it is said by `describeCanvas`, and what changed on it by `core/announce/`, once everything has rested for a moment, whatever changed it. What only shows on the thing that has the focus, such as that a shortcut is being recorded, is said with `say` of `state/announce.state.ts`. What was done from the command menu is handed over with `finish`, and told once, by what came of it where that says more. Nothing else talks to a screen reader from the side but an alert, a status and a toast.
- A color is a token of `styles/main.css`, and words stand out from every surface they lie on by 4.5 to 1, controls and frames by 3 to 1. `styles/main.test.ts` holds the tokens to it. The edge of a field and of a button that is on, `input`, is soft on purpose: 2 to 1, and 3 to 1 for somebody whose system asks for more contrast. White words lie on `primary-fill`, and lines are drawn in `primary`. A state is never told by a shade alone.
- The blue of the logo says that something is on, selected, in focus or done first, and nothing else is given it. What is under the pointer is `muted`, what is pressed, gone to by the keys or on in a control of several parts is `accent`, and a row that is selected is `selected` with a blue line at its left: all three are slate. One button of a place is filled, the one that is done first.
- Each kind of TextDraw has a color, which is on its icon and nowhere else. `KindIcon` gives it, wherever the icon stands.
- What shows an icon alone has a tooltip that says what it does, with its shortcut if it has one, as the user set it. `CommandButton` brings both, and `CommandKeys` is the shortcut for the tooltip of anything else that does what a command does. `test/e2e/tips.spec.ts` opens everything there is and points at every such button, so a new screen or dialog has its place there, and a button that runs a command says which with `data-command`.
- The editor has two looks, a dark one and a light one. A component names a token and never asks which look shows. A new color has a value in both blocks of `styles/main.css`, and `styles/looks.test.ts` measures it in both. What has the game all around it, as the preview has, is marked with `data-ground="dark"` and has the tokens of the dark look in both.
- What the game shows has no look: the screen, the TextDraws, the exported picture and the thumbnails are the same in both. What the canvas draws over the screen goes by the screen, and what it draws around it goes by the look.
- The script in `index.html` gives the page its look before anything is painted. A test holds it to `core/look/look.helper.ts`, which does the same from then on. With a content security policy, that script would need its hash in it.
- A scroll bar takes room on Windows, and on a Mac with a mouse. `styles/main.css` has it thin and slate, and in a panel it lies in the 12 empty pixels at the edge: what a `PanelPart` holds is as wide with one as without, so nothing in it moves or wraps as one comes.
- What is pressed with the pointer is at least 24 pixels wide and tall. In a window narrower than 768 pixels the panels lie over the stage, between the toolbox and the edge of the window and under the bar with the tabs, and in a wider one they give way to it, by `core/panel/panel.helper.ts`. The bar over the stage goes by its own width and not by that of the window, with the container `bar`: words and arrows go first, then the numbers of the screen, and each is in a tooltip then. In a window narrower than 640 pixels, as one zoomed to four times its size is, the top bar and the status bar scroll sideways and the parts of a dialog stand under one another.
- A new screen or dialog has its place in `test/e2e/accessibility.spec.ts`, where axe reads it, and what the keyboard does in it in `keyboard.spec.ts`.
- The components under `components/ui` are shadcn/ui's, copied in from its registry as `components.json` sets it up. They are left the way the registry writes them: file names in kebab-case, named exports, imports through the `@/` alias, and no `@description` blocks, which the linter does not ask of that folder. Only their looks are changed there, and which props of Base UI they pass on. What the editor adds is built on them in the other folders.

## How to Contribute

1. Fork the repository to your GitHub account.

2. Create a new branch for your contribution:

   ```bash
   git checkout -b feat/your-feature-name
   ```

3. Make your changes, keeping each commit focused on a single concern.

4. Commit your changes with a clear, descriptive message:

   ```bash
   git commit -m "feat: add your feature"
   ```

5. Push the branch to your fork:

   ```bash
   git push origin feat/your-feature-name
   ```

6. Open a pull request against the `master` branch and fill out the pull request template.

## Pull Request Guidelines

- Link the issue your pull request addresses, if any.
- Keep pull requests small and focused; split unrelated changes into separate pull requests.
- Update the documentation when your change affects behavior or usage.
- Be responsive to review feedback.
