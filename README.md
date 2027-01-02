<p align="center">
  <img width="100" src="./assets/logo.png" alt="SATD logo">
</p>

<h1 align="center">SATD</h1>
<p align="center">San Andreas Textdraw Editor: your online, on-the-go TextDraw editor for SA-MP and open.mp servers.</p>

<p align="center">
    <img src="https://img.shields.io/github/v/tag/eoussama/satd" alt="Latest tag" />
    <img src="https://img.shields.io/github/license/eoussama/satd" alt="License" />
    <img src="https://img.shields.io/github/languages/code-size/eoussama/satd" alt="Code size" />
    <a href="https://github.com/eoussama/satd/actions/workflows/ci.yml"><img src="https://github.com/eoussama/satd/actions/workflows/ci.yml/badge.svg" alt="Check workflow status" /></a>
    <a href="https://github.com/eoussama/satd/actions/workflows/deploy.yml"><img src="https://github.com/eoussama/satd/actions/workflows/deploy.yml/badge.svg" alt="Deploy workflow status" /></a>
</p>

## Description

TextDraws are the texts, boxes, pictures and model views a [SA-MP](https://www.sa-mp.mp) or [open.mp](https://open.mp) server puts on the screen of a GTA San Andreas player: a speedometer, a shop, a scoreboard. A script places each by numbers, and the game is the only place to see what comes of them.

SATD, the San Andreas Textdraw Editor, is a browser editor for them. Lay a screen out on a canvas, see it the way the game draws it, and export the Pawn code, with nothing to install in the game or outside it. It runs at [satd.ouss.es](https://satd.ouss.es).

![The editor, with a shop on the canvas in the letters and colors of the game, and at its right the properties of a button over the layers](assets/editor.png)

## What it does

- **A canvas** to pan and zoom without end, with the game's screen on it at any resolution. Texts, boxes, sprites and model previews are drawn on it or dragged onto it from the toolbox, moved, resized, aligned and spread, one or thousands at once, and catch on each other, on a grid, on the edges of the screen and on guides you drag out of the rulers. Double click a text, or the words of a button or a window, and type right on it, in the letters and lines of the game. Select a word of it, and a click on a dot over it gives it one of the colors the game knows within a text, with no code to type.
- **A start page with templates.** A new tab begins with an empty project, a file, a script, what you worked on last, or one of eight whole screens: a login, a shop, an inventory, a speedometer, player stats, a scoreboard, a dialog and a phone. Each takes the color you pick for it, all of it can be changed, and its Pawn code has one function that shows it to a player and one that hides it. Any project of yours can be saved as a template too, and is there beside your prefabs and palettes.
- **Help where you work.** The button under the tools, or `?`, opens it beside the canvas: six tutorials you follow step by step, short guides and answers to what people ask first. It can point at the part of the editor a step is about, is searched as you type, and works offline.
- **A screen as a link.** Copy link puts the whole screen into the link itself, packed small enough for one chat message, and whoever opens it has it as a project of their own. Nothing is uploaded, and the link works for good. With a password it is encrypted in your browser, and opens for those who know it.
- **A zoom tool.** Z zooms in where you click, and out with Alt, or Option on a Mac. A frame you drag fills the view. Hold Z for as long as you need it, and the tool you had is back.
- **A color picker.** I, and a click on anything on the screen, gives its color to what is selected: from a TextDraw the color it was given, alpha included, and not the shade that is left of it on the screen, and from the picture behind it or the HUD the one you see.
- **Distances.** Hold Alt, or Option on a Mac, and point at something: how far it is from what is selected, on every side, or how far that is from the edges of the screen.
- **Repeat in a grid.** Ctrl+Shift+D, or ⇧⌘D on a Mac, or the button beside Duplicate, makes the slots of a shop or an inventory out of one: say how many columns and rows and how far apart, and see them on the canvas while you do.
- **Groups.** Ctrl+G, or ⌘G on a Mac, holds TextDraws together, and groups in groups. A group is moved, resized, aligned, copied, locked and hidden as one, is gone into with a double click, takes what you draw and paste while you are in it, and folds up in the layers. The game knows of none: the code is the same, with the name of the group in a comment over it.
- **Ready-made pieces.** A rounded rectangle, a rounded button, a frame, a gradient, a progress bar, a ring that fills up and a window, drawn on the canvas like a box. Each is made of plain TextDraws of the game and is one thing to you: its colors, its text, its corners and how full it is are set in one place, its words are typed right on it once it is drawn, and it stays round and even as it is made larger. Any part of it can be changed by hand, which stays, and be put back.
- **Prefabs.** A group saved under a name, to put again and again on any screen of any project, from the toolbox or by its name. Change the original on its own tab, and its copies follow, but for what was changed on each: its texts, its colors, its place. A prefab can have settings: one color for all the parts that have it, a name, a price, how full a bar is. Each copy is given its own of them in a field, and a prefab of a ready-made piece has them from the start. A copy can be put back to the original, or made unique, and a prefab is shared as a file or as text.
- **Palettes**, for whoever wants them. Colors under names of your own, such as gold and ink, that texts, boxes, outlines, the ready-made pieces and the hover color can follow: change gold once, and it changes wherever it is used, in every project that is open and in your prefabs. A palette can be made of the colors a screen has already, has the same names in the text of the screen, and is copied as text for another browser. One undo takes a change back everywhere.
- **The game's own drawing.** Lines break, letters stand and colors blend by the rules of the game, which are [written down](docs/rendering.md) and checked against its code and against pictures of it.
- **A preview as in the game.** The Preview button, Ctrl+Enter, or ⌘Enter on a Mac, shows the screen as a player sees it over the whole window. What can be clicked takes the hover color under the pointer, where the game tests it, and a click says what the script is told.
- **What else is on the screen.** The HUD of the game, its map, and the chat and the list of kills of SA-MP show under and over the TextDraws where a player has them, on the canvas and in the preview, on every shape of screen, each turned on by itself. Pictures of San Andreas lie behind them, or one of your own.
- **Every property** a TextDraw has on either server, with pickers for the models, by name and with their pictures, the sprites and the vehicle colors.
- **Pawn code** for SA-MP and for open.mp, live beside the canvas, copied, or downloaded as a script. The code of an existing script is read back, with what it computes kept as it was written, and goes out again under the script's own variables. It can be written ready for a gamemode, with one function that shows the screen to a player, one that hides it and one for the clicks. Colors of a palette are written as their values or by names of their own, from `#define` lines, and the names a script has for its colors come in as a palette.
- **Text.** A screen can be [written as text](docs/dsl.md) beside the canvas, and each follows the other. A [guide](docs/ai.md), which the Export menu copies, has an AI chat write screens in it, and its answer is pasted back as it is.
- **An AI that sees what it makes.** The [MCP server](apps/mcp) of SATD, [`@eoussama/satd-mcp`](https://www.npmjs.com/package/@eoussama/satd-mcp) on npm, gives the AI app you use the tools to design a screen: it writes it, sees it as the game draws it, is told what does not fit, holds it against a screenshot with a score, and exports the Pawn code. It runs on your computer, opens screens in the editor by link, and sends nothing anywhere.
- **One search for everything.** Ctrl+K, or ⌘K on a Mac, finds whatever the editor does and sets by typing what it is called, and does it from there. Ctrl+F, or ⌘F, finds a layer by its name, by what it says, or by what it is.
- **What would go wrong**, said while you work: a text the client refuses, a limit of the server, a name that does not compile.
- **Seventeen languages**: English, French, Spanish, Brazilian Portuguese, Italian, German, Indonesian, Romanian, Russian, Polish, Bosnian, Serbian, Turkish, Chinese, Thai, Arabic and Persian. The editor starts in the one your browser asks for, another is a choice in the settings, and in Arabic and Persian it is laid out from the right. Pawn code and the text of a screen are the same in all of them. None was written by a native speaker, so [a better word is welcome](CONTRIBUTING.md#the-languages).
- **Projects** kept in the browser and saved to files, several of them open at once on tabs of their own, which can be pinned, pictures of a screen, shortcuts of your own, a dark look and a light one. Once opened it works with no network, and it can be installed as an app where the browser offers to, as Chrome, Edge and Safari do.

![The text of the same shop beside the canvas, with the lines of the selected TextDraw marked](assets/text.png)

## The game's files

SATD ships no file of the game. The pictures here show it with the game's files picked. Until it knows your copy of the game it draws in outline, with letters that are not the game's, as wide as the game makes each line, and in color only where a code such as `~r~` colors them.

To see a screen as players do, give it the folder GTA San Andreas is installed in. It asks for that on the first use, and takes it later in the settings, under **Game files**, or as you drop it on the window. It reads the fonts, the sprites and the models from there, in the browser. The [reference on the game files](docs/assets.md) says which files those are.

## What it never does

- It sends nothing anywhere. There is no server behind it, no account and no tracking: your projects, your settings and what it reads of the game stay in your browser. So does the count of how much you used it, by which it reminds you now and then that you can leave a tip, until you tell it not to.
- It ships no file made by Rockstar Games, whole or in part, and fetches none: no font, no sprite and no model. Five pictures of the game that others took come with it as backgrounds. They are in [a folder of their own](apps/editor/public/backgrounds), which says whose they are. The pictures of its templates have letters and icons of the game on them, and are in [a folder of their own](apps/editor/public/templates) too.
- It changes nothing in the folder of your game, and needs no plugin on your server.

## Packages

The editor is a [pnpm](https://pnpm.io) workspace. Each package tests itself and is used only through what it exports, and the app brings them together.

| Package                               | Description                                                                                                                                                               |
| ------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [`@satd/model`](packages/model)       | What a TextDraw is: its properties, in the game's own units                                                                                                               |
| [`@satd/piece`](packages/piece)       | What comes ready-made, such as a button with round corners or a progress bar: which TextDraws make it at any place, in any size and with any settings                     |
| [`@satd/prefab`](packages/prefab)     | Groups that are saved to be put again and again, and what comes ready-made: how a copy of one follows it, and what of a group stays its own                               |
| [`@satd/template`](packages/template) | Whole screens to begin a project with, such as a login and a shop, each with a palette of its own                                                                         |
| [`@satd/fonts`](packages/fonts)       | The game's two font sheets as data: the glyph a byte draws in each font, how wide it is, and where it is on the sheet                                                     |
| [`@satd/layout`](packages/layout)     | Where the game puts a TextDraw on a screen, and in what order it paints a screen of them: lines, glyphs, boxes, click areas and the display list, by the game's own rules |
| [`@satd/raster`](packages/raster)     | What the game puts on the screen, pixel for pixel: a display list painted into an image by the rules of its Direct3D 9 pass, and which color is on top at a pixel         |
| [`@satd/hud`](packages/hud)           | What the game and SA-MP show over a screen besides the TextDraws: the bars, the map, the money, the chat and the rest, where each is and painted                          |
| [`@satd/renderer`](packages/renderer) | What the editor draws with: a display list painted on the graphics card to the pixels the game shows, again where it changed, and shown on the canvas through a camera    |
| [`@satd/pawn`](packages/pawn)         | From a TextDraw to the Pawn code that makes it, for SA-MP and open.mp, and back                                                                                           |
| [`@satd/assets`](packages/assets)     | The game's own files, read from their bytes: the texture dictionaries that hold its fonts and sprites                                                                     |
| [`@satd/game`](packages/game)         | A player's game folder, from its files to what the editor draws with: the widths of the glyphs, the font sheets, the sprites and the pictures of the model previews       |
| [`@satd/models`](packages/models)     | The game's models, read from their bytes: the archives they are packed in, the model files, and the tables that say which files a model number means                      |
| [`@satd/preview`](packages/preview)   | The picture of a model preview: a model of the game drawn the way the client's preview camera sees it                                                                     |
| [`@satd/catalog`](packages/catalog)   | What SA-MP and open.mp add and what they call things, as data: the vehicle colors, the models by number and by name, the sprites and the text colors                      |
| [`@satd/dsl`](packages/dsl)           | A screen of TextDraws as a text: read, printed, and changed where a person wrote it                                                                                       |
| [`@satd/link`](packages/link)         | A screen as a link, and back: its text made short, packed, and locked with a password where one is wanted                                                                 |
| [`@satd/picture`](packages/picture)   | Pictures as files: a PNG written and read pixel for pixel, and a JPEG read                                                                                                |
| [`@satd/plain`](packages/plain)       | What is meant by a text from elsewhere: out of the answer of a chat, with the quotes and spaces a page made of it, and in any encoding                                    |
| [`@satd/viewport`](packages/viewport) | The camera of the infinite canvas: what it shows of the world, and how it pans and zooms                                                                                  |
| [`@satd/history`](packages/history)   | Undo and redo: a timeline of states, each kept as it was                                                                                                                  |
| [`@satd/snap`](packages/snap)         | What a rectangle catches on as it is moved or resized, how a handle resizes one, how several are aligned and spread, and how far one is from another, as pure geometry    |
| [`@satd/keymap`](packages/keymap)     | Keyboard shortcuts the user can change: what one is, how a key press makes one, and which command it runs                                                                 |
| [`@satd/language`](packages/language) | What the editor says, in every language it speaks: one file of texts for each, and what puts names and numbers into them                                                  |
| [`@satd/editor`](apps/editor)         | The editor itself, where the packages come together                                                                                                                       |
| [`@eoussama/satd-mcp`](apps/mcp)      | The MCP server: the packages as tools for an AI app, published on npm                                                                                                     |

## Documentation

The packages are built from five references. Four are checked against the game's own files and code, and the fifth is the editor's own text format. The code is held to them. The guide for AI chats is made for whoever wants one to write a screen, and stands by itself.

| Reference                                             | What it covers                                                                         |
| ----------------------------------------------------- | -------------------------------------------------------------------------------------- |
| [How the game draws a TextDraw](docs/rendering.md)    | The rules the layout and the renderer follow, from the canvas to draw order            |
| [TextDraws from the script's side](docs/scripting.md) | The natives of SA-MP and open.mp, their defaults and limits, and Pawn code             |
| [The game files the editor reads](docs/assets.md)     | The font files and texture dictionaries, and how they are read in a browser            |
| [The models a preview draws](docs/models.md)          | The archives and model files, and how the client builds and draws a model              |
| [TextDraws written as text](docs/dsl.md)              | The TextDraw sheet: its grammar, its properties, and how a canvas edit is written back |
| [The guide for AI chats](docs/ai.md)                  | What an AI chat has to know to write a TextDraw screen as text, in one paste           |

## Development

Requires Node.js 24 or later and pnpm 12.

```bash
pnpm install
pnpm dev
```

The editor builds to a static site in `apps/editor/dist/`, which works from any path of any host. Each published release deploys it to [satd.ouss.es](https://satd.ouss.es).

| Script           | Description                                                                       |
| ---------------- | --------------------------------------------------------------------------------- |
| `pnpm dev`       | Start the development server                                                      |
| `pnpm build`     | Build the editor into `apps/editor/dist/`, and the server into `apps/mcp/dist/`   |
| `pnpm preview`   | Serve the built editor locally                                                    |
| `pnpm typecheck` | Type check every package                                                          |
| `pnpm lint`      | Lint the workspace                                                                |
| `pnpm fix`       | Lint the workspace and apply automatic fixes                                      |
| `pnpm test`      | Run every package's unit tests                                                    |
| `pnpm test:e2e`  | Run the end-to-end tests against a build they make for themselves                 |
| `pnpm check`     | Run the audit, type check, lint, unit tests, build and end-to-end tests, in order |

For contributing guidelines, see [CONTRIBUTING.md](CONTRIBUTING.md).

## Support

SATD is free and open source. If you find it useful, you can [support its development](https://to.ouss.es/tip) or [sponsor it on GitHub](https://github.com/sponsors/eoussama).

## License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details. The five backgrounds in [`apps/editor/public/backgrounds`](apps/editor/public/backgrounds) and the pictures of the templates in [`apps/editor/public/templates`](apps/editor/public/templates) are not under it: they show GTA San Andreas, or letters and icons of it, which belongs to Rockstar Games and Take-Two Interactive, and are there for non-commercial use. SATD has nothing to do with either company. The work of others that is in the editor, and the licenses it is under, are listed in the editor itself, in the about section of the settings.
