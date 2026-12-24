# Contributing to EO TextDraw Editor

Thank you for your interest in contributing to **EO TextDraw Editor**! We appreciate your help in making the project better.

Before you start contributing, please take a moment to review this guide, which outlines the process for contributing and the community guidelines we follow.

## Code of Conduct

We have a [Code of Conduct](CODE_OF_CONDUCT.md) that we expect all contributors to adhere to. Please read it and make sure you understand and follow it in all your interactions within our project.

## Getting Started

- If you are new to our project, please review our [README](README.md) for an overview of the project and how to get started.

- Check our [Issues](https://github.com/eoussama/eo-textdraw-editor/issues) to find tasks that need assistance or to report any bugs or feature requests.

- For security vulnerabilities, do **not** open an issue. Follow the [Security Policy](SECURITY.md) instead.

## Development Setup

The project uses [pnpm](https://pnpm.io) only. With Node.js and pnpm installed:

```bash
pnpm install
pnpm dev
```

Before opening a pull request, make sure everything passes:

```bash
pnpm check
```

It runs the dependency audit, type check, lint, unit tests, build and end-to-end tests, in that order. The end-to-end tests run in Chromium, which `pnpm --filter @textdraw/editor exec playwright install chromium` installs.

## Conventions

- The project is a pnpm workspace. A package under `packages/` stands alone: it declares what it depends on, tests itself, and is used only through the barrel at its `src/index.ts`. The app under `apps/` brings the packages together.
- A folder holds one kind of thing, and its `index.ts` exports all of it: `consts/`, `enums/`, `types/`, `helpers/`, `errors/`.
- A file's name says what it holds: `*.const.ts`, `*.enum.ts`, `*.type.ts`, `*.helper.ts`, `*.error.ts`, and in the app `*.hook.ts`, `*.state.ts`, and `PascalCase.tsx` for a component.
- Type aliases start with `T` and interfaces with `I`. An enum is an `as const` object that starts with `E`, beside the `T` type of its values.
- Whatever is exported is documented with a `@description` block, and with `@param` and `@returns` where they apply.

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
