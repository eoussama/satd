<p align="center">
  <img width="100" src="./assets/logo.png" alt="EO TextDraw Editor logo">
</p>

<h1 align="center">EO TextDraw Editor</h1>
<p align="center">Your online, on-the-go TextDraw editor for SA-MP and open.mp servers.</p>

<p align="center">
    <img src="https://img.shields.io/github/v/tag/eoussama/eo-textdraw-editor" alt="Latest tag" />
    <img src="https://img.shields.io/github/license/eoussama/eo-textdraw-editor" alt="License" />
    <img src="https://img.shields.io/github/languages/code-size/eoussama/eo-textdraw-editor" alt="Code size" />
    <a href="https://github.com/eoussama/eo-textdraw-editor/actions/workflows/ci.yml"><img src="https://github.com/eoussama/eo-textdraw-editor/actions/workflows/ci.yml/badge.svg" alt="Check workflow status" /></a>
    <a href="https://github.com/eoussama/eo-textdraw-editor/actions/workflows/deploy.yml"><img src="https://github.com/eoussama/eo-textdraw-editor/actions/workflows/deploy.yml/badge.svg" alt="Deploy workflow status" /></a>
</p>

## Description

A browser editor for the TextDraws of [SA-MP](https://www.sa-mp.mp) and [open.mp](https://open.mp) servers. Lay a screen out on a canvas, see it the way the game draws it, and export the Pawn code, with nothing to install in the game or outside it. It builds to a static site, which each published release deploys to GitHub Pages.

Version 0.1.0 is a rewrite, and it is in progress. The concept it replaces is kept under the [`v0.0.0`](https://github.com/eoussama/eo-textdraw-editor/tree/v0.0.0) tag.

## Packages

The editor is a [pnpm](https://pnpm.io) workspace. Each package tests itself and is used only through what it exports, and the app brings them together.

| Package                             | Description                                                 |
| ----------------------------------- | ----------------------------------------------------------- |
| [`@textdraw/model`](packages/model) | What a TextDraw is: its properties, in the game's own units |
| [`@textdraw/editor`](apps/editor)   | The editor itself, where the packages come together         |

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
| `pnpm test:e2e`  | Run the end-to-end tests against the built editor                                 |
| `pnpm check`     | Run the audit, type check, lint, unit tests, build and end-to-end tests, in order |

For contributing guidelines, see [CONTRIBUTING.md](CONTRIBUTING.md).

## License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.
