import type { Plugin } from "vite";

import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { NOTICES_FILE } from "../src/core/consts/about.const.ts";
import { findPackage, notices, readNotice, readOwnNotices, writeNotices } from "./notices.ts";



let root: string;

/**
 * @description
 * Install a package in the folder of the test
 *
 * @param name - What it is called
 * @param license - The text of its license, or null for a package that comes with none
 * @param file - What the file of the license is called
 * @returns A promise that settles with the folder of the package
 */
async function install(name: string, license: string | null, file: string = "LICENSE"): Promise<string> {
  const folder = join(root, "node_modules", name);

  await mkdir(folder, { recursive: true });
  await writeFile(join(folder, "package.json"), JSON.stringify({ name, version: "1.2.3", license: "MIT" }));

  if (license !== null) {
    await writeFile(join(folder, file), license);
  }

  return folder;
}

describe("the notices of the work of others", () => {
  beforeEach(async () => {
    root = await mkdtemp(join(tmpdir(), "satd-notices-"));
  });

  afterEach(async () => {
    await rm(root, { recursive: true });
  });

  it("should be of the package a file belongs to, the innermost one, and of none for a file of the repository", () => {
    expect(findPackage("/satd/node_modules/.pnpm/react@19.0.0/node_modules/react/cjs/react.js")).toBe("/satd/node_modules/.pnpm/react@19.0.0/node_modules/react");
    expect(findPackage("/satd/node_modules/.pnpm/a/node_modules/@base-ui/react/dialog/index.js?raw")).toBe("/satd/node_modules/.pnpm/a/node_modules/@base-ui/react");
    expect(findPackage("C:\\satd\\node_modules\\clsx\\dist\\clsx.mjs")).toBe("C:/satd/node_modules/clsx");
    expect(findPackage("/satd/packages/model/src/index.ts")).toBeNull();
    expect(findPackage("\0rolldown/runtime.js")).toBeNull();
  });

  it("should be read from the package, whatever its file is called", async () => {
    expect(await readNotice(await install("clsx", "MIT License\r\n\r\nCopyright (c) Somebody\r\n", "license"))).toEqual({ name: "clsx 1.2.3", license: "MIT", text: "MIT License\n\nCopyright (c) Somebody" });
    expect((await readNotice(await install("tailwind-merge", "MIT", "LICENSE.md"))).text).toBe("MIT");
  });

  it("should stop a build that holds a package with no text of its license", async () => {
    await expect(readNotice(await install("bare", null))).rejects.toThrow("bare comes with no text of its license");
  });

  it("should say each license once, under the name of everything it is of, in the order of their names", () => {
    const text = writeNotices([{ name: "zustand 5", license: "MIT", text: "Mine" }, { name: "clsx 2", license: "MIT", text: "Ours" }, { name: "crelt 1", license: "", text: "Ours" }]);

    expect(text.match(/Ours/g)).toHaveLength(1);
    expect(text).toContain("clsx 2 (MIT)\ncrelt 1\n\nOurs\n");
    expect(text.indexOf("clsx")).toBeLessThan(text.indexOf("zustand"));
  });

  /**
   * @description
   * Put the licenses of what is in the repository where the plugin looks for them
   *
   * @returns A promise that settles once they are there
   */
  async function installOwn(): Promise<void> {
    await mkdir(join(root, "node_modules/@satd/hud"), { recursive: true });
    await writeFile(join(root, "node_modules/@satd/hud/LICENSE-letters.txt"), "The letters are under this\n");
  }

  it("should be of the letters of the chat, and of the pictures of San Andreas for as long as their folder is there", async () => {
    await installOwn();

    expect(await readOwnNotices(root)).toEqual([{ name: "The letters of the chat", license: "OFL-1.1", text: "The letters are under this" }]);

    await mkdir(join(root, "public/backgrounds/licenses"), { recursive: true });
    await writeFile(join(root, "public/backgrounds/licenses/b.txt"), "The background of the desert (MIT)\n\nMIT License\n");

    expect((await readOwnNotices(root))[1]).toEqual({ name: "The background of the desert (MIT)", license: "", text: "MIT License" });
  });

  it("should be written into a build from what the build holds: its scripts, its other files, and what is in it with no file of its own", async () => {
    const plugin = notices() as Plugin & { configResolved: (config: { root: string }) => void; generateBundle: (this: { emitFile: (file: object) => void }, options: object, bundle: object) => Promise<void> };
    const emitFile = vi.fn();

    await Promise.all([installOwn(), install("react", "React"), install("inter", "Font"), install("tailwindcss", "Style"), install("unused", "Nothing")]);
    plugin.configResolved({ root });
    await plugin.generateBundle.call({ emitFile }, {}, {
      "index.js": { type: "chunk", modules: { [join(root, "node_modules/react/index.js")]: {}, [join(root, "src/main.tsx")]: {} } },
      "inter.woff2": { type: "asset", originalFileNames: ["node_modules/inter/files/inter.woff2"] },
    });

    const [{ fileName, source }] = emitFile.mock.calls[0] as [{ fileName: string; source: string }];

    expect(fileName).toBe(NOTICES_FILE);
    expect([...source.matchAll(/^(.+) \(MIT\)$/gm)].map(([, name]) => name)).toEqual(["inter 1.2.3", "react 1.2.3", "shadcn/ui", "tailwindcss 1.2.3"]);
  });
});
