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

SATD, the San Andreas Textdraw Editor, is a browser editor for the TextDraws of [SA-MP](https://www.sa-mp.mp) and [open.mp](https://open.mp) servers. Lay a screen out on a canvas, see it the way the game draws it, and export the Pawn code, with nothing to install in the game or outside it. It can be installed as an app from the browser, and once opened it works with no network. It builds to a static site, which each published release deploys to [satd.ouss.es](https://satd.ouss.es).

Version 0.1.0 is a rewrite, and it is in progress. The concept it replaces, from when the project was called EO TextDraw Editor, is kept under the [`v0.0.0`](https://github.com/eoussama/satd/tree/v0.0.0) tag.

## Packages

The editor is a [pnpm](https://pnpm.io) workspace. Each package tests itself and is used only through what it exports, and the app brings them together.

| Package                               | Description                                                                                                                                                               |
| ------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [`@satd/model`](packages/model)       | What a TextDraw is: its properties, in the game's own units                                                                                                               |
| [`@satd/fonts`](packages/fonts)       | The game's two font sheets as data: the glyph a byte draws in each font, how wide it is, and where it is on the sheet                                                     |
| [`@satd/layout`](packages/layout)     | Where the game puts a TextDraw on a screen, and in what order it paints a screen of them: lines, glyphs, boxes, click areas and the display list, by the game's own rules |
| [`@satd/raster`](packages/raster)     | What the game puts on the screen, pixel for pixel: a display list painted into an image by the rules of its Direct3D 9 pass                                               |
| [`@satd/renderer`](packages/renderer) | What the editor draws with: a display list painted on the graphics card to the pixels the game shows, and shown on the infinite canvas through a camera                   |
| [`@satd/pawn`](packages/pawn)         | From a TextDraw to the Pawn code that makes it, for SA-MP and open.mp, and back                                                                                           |
| [`@satd/assets`](packages/assets)     | The game's own files, read from their bytes: the texture dictionaries that hold its fonts and sprites                                                                     |
| [`@satd/game`](packages/game)         | A player's game folder, from its files to what the editor draws with: the widths of the glyphs, the font sheets, the sprites and the pictures of the model previews       |
| [`@satd/models`](packages/models)     | The game's models, read from their bytes: the archives they are packed in, the model files, and the tables that say which files a model number means                      |
| [`@satd/preview`](packages/preview)   | The picture of a model preview: a model of the game drawn the way the client's preview camera sees it                                                                     |
| [`@satd/catalog`](packages/catalog)   | What SA-MP and open.mp add and what they call things, as data: the vehicle colors, the models by number and by name, the sprites and the text colors                      |
| [`@satd/dsl`](packages/dsl)           | A screen of TextDraws as a text: read, printed, and changed where a person wrote it                                                                                       |
| [`@satd/viewport`](packages/viewport) | The camera of the infinite canvas: what it shows of the world, and how it pans and zooms                                                                                  |
| [`@satd/history`](packages/history)   | Undo and redo: a timeline of states, each kept as it was                                                                                                                  |
| [`@satd/snap`](packages/snap)         | What a rectangle catches on as it is moved or resized, how a handle resizes one, and how several are aligned and spread, as pure geometry                                 |
| [`@satd/keymap`](packages/keymap)     | Keyboard shortcuts the user can change: what one is, how a key press makes one, and which command it runs                                                                 |
| [`@satd/editor`](apps/editor)         | The editor itself, where the packages come together                                                                                                                       |

## Documentation

The packages are built from five references. Four are checked against the game's own files and code, and the fifth is the editor's own text format. The code is held to them.

| Reference                                             | What it covers                                                                         |
| ----------------------------------------------------- | -------------------------------------------------------------------------------------- |
| [How the game draws a TextDraw](docs/rendering.md)    | The rules the layout and the renderer follow, from the canvas to draw order            |
| [TextDraws from the script's side](docs/scripting.md) | The natives of SA-MP and open.mp, their defaults and limits, and Pawn code             |
| [The game files the editor reads](docs/assets.md)     | The font files and texture dictionaries, and how they are read in a browser            |
| [The models a preview draws](docs/models.md)          | The archives and model files, and how the client builds and draws a model              |
| [TextDraws written as text](docs/dsl.md)              | The TextDraw sheet: its grammar, its properties, and how a canvas edit is written back |

## Development

Requires Node.js 24 or later and pnpm 12.

```bash
pnpm install
pnpm dev
```

| Script           | Description                                                                       |
| ---------------- | --------------------------------------------------------------------------------- |
| `pnpm dev`       | Start the development server                                                      |
| `pnpm build`     | Build the editor into `apps/editor/dist/`                                         |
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

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.
