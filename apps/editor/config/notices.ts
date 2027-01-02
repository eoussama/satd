import type { Plugin } from "vite";

import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";

import { NOTICES_FILE } from "../src/core/consts/about.const.ts";



/**
 * @description
 * A work of somebody else that is in the editor as it is built
 */
export interface INotice {

  /**
   * @description
   * What it is called, with its version where it has one
   */
  readonly name: string;

  /**
   * @description
   * The license it is under, as it is known
   */
  readonly license: string;

  /**
   * @description
   * The text of the license, with whom it names
   */
  readonly text: string;
}

/**
 * @description
 * The packages whose work is in a build though no file of theirs is: the base of the style sheet is Tailwind's
 */
const HIDDEN_PACKAGES: ReadonlyArray<string> = ["tailwindcss"];

/**
 * @description
 * What was copied into the repository, and comes with no package that would tell of it: the components under src/components/ui
 */
const COPIED: ReadonlyArray<INotice> = [{
  name: "shadcn/ui",
  license: "MIT",
  text: `MIT License

Copyright (c) 2023 shadcn

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.`,
}];

/**
 * @description
 * Where the licenses lie of what is in the repository and comes with a text of its own: the letters the chat is written with,
 * and the pictures of San Andreas, which are gone from the notices once their folder is
 */
const LICENSE_PLACES = { letters: "node_modules/@satd/hud/LICENSE-letters.txt", pictures: "public/backgrounds/licenses" } as const;

/**
 * @description
 * Read the licenses of what is in the repository under a license of its own
 *
 * @param root - The folder of the app
 * @returns A promise that settles with a notice for each. The first line of a text says what it is of.
 */
export async function readOwnNotices(root: string): Promise<ReadonlyArray<INotice>> {
  const pictures = await readdir(join(root, LICENSE_PLACES.pictures)).catch(() => []);
  const texts = await Promise.all(pictures.toSorted().map(async file => readFile(join(root, LICENSE_PLACES.pictures, file), "utf8")));
  const letters = await readFile(join(root, LICENSE_PLACES.letters), "utf8");

  return [
    { name: "The letters of the chat", license: "OFL-1.1", text: letters.trim() },
    ...texts.map((text) => {
      const [name = "", ...rest] = text.split("\n");

      return { name, license: "", text: rest.join("\n").trim() };
    }),
  ];
}

/**
 * @description
 * Find the folder of the package a file belongs to, the innermost one: pnpm keeps a package in a folder of packages of its own
 *
 * @param file - The path of the file, with whatever a bundler puts before or after it
 * @returns The folder, or null for a file of this repository
 */
export function findPackage(file: string): string | null {
  return /^\0?(.*\/node_modules\/(?:@[^/]+\/)?[^/]+)\//.exec(file.replaceAll("\\", "/"))?.[1] ?? null;
}

/**
 * @description
 * Read what a package says of the license it is under
 *
 * @param folder - The folder of the package
 * @returns A promise that settles with the notice. It rejects for a package that comes with no text of its license: that one cannot be shipped as it is.
 */
export async function readNotice(folder: string): Promise<INotice> {
  const { license, name, version } = JSON.parse(await readFile(join(folder, "package.json"), "utf8")) as { license?: string; name: string; version: string };
  const file = (await readdir(folder)).find(entry => /^(?:licen[cs]e|copying)(?:\.\w+)?$/i.test(entry));

  if (file === undefined) {
    throw new Error(`${name} comes with no text of its license, which what is built with it has to show`);
  }

  return { name: `${name} ${version}`, license: license ?? "", text: (await readFile(join(folder, file), "utf8")).replaceAll("\r\n", "\n").trim() };
}

/**
 * @description
 * Write the notices as one text, for a person to read: each license once, under the name of everything that is under it with those very words
 *
 * @param notices - The notices
 * @param place - What they are in
 * @returns The text
 */
export function writeNotices(notices: ReadonlyArray<INotice>, place: string = "the editor"): string {
  const groups = new Map<string, Array<INotice>>();
  const line = "-".repeat(80);

  for (const notice of notices.toSorted((first, second) => first.name.localeCompare(second.name, "en"))) {
    groups.set(notice.text, [...groups.get(notice.text) ?? [], notice]);
  }

  return `SATD is made with the work of others. This is what of it is in ${place}, and the licenses it is under.\n${Array.from(groups, ([text, group]) =>
    `\n${line}\n\n${group.map(({ license, name }) => `${name}${license === "" ? "" : ` (${license})`}`).join("\n")}\n\n${text}\n`).join("")}`;
}

/**
 * @description
 * A Vite plugin that writes the notices of everything of others that is in a build into it, as a text the about section of the settings links to.
 * They are taken from the packages whose files the build holds, so what is added to the editor is told of without a list to keep.
 *
 * @returns The plugin
 */
export function notices(): Plugin {
  let root = "";

  return {
    name: "satd:notices",
    apply: "build",
    configResolved(config) {
      root = config.root;
    },
    async generateBundle(_, bundle) {
      const files = Object.values(bundle).flatMap(output => output.type === "chunk" ? Object.keys(output.modules) : output.originalFileNames.map(file => join(root, file)));
      const folders = new Set([...files.flatMap(file => findPackage(file) ?? []), ...HIDDEN_PACKAGES.map(name => join(root, "node_modules", name))]);

      this.emitFile({ type: "asset", fileName: NOTICES_FILE, source: writeNotices([...await Promise.all(Array.from(folders, readNotice)), ...await readOwnNotices(root), ...COPIED]) });
    },
  };
}
