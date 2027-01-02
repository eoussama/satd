import type { Plugin } from "vite";

import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { findPackage, readNotice, writeNotices } from "../../editor/config/notices.ts";



/**
 * @description
 * What the package says of itself that is as it is in the repository. All else, such as what it is built with, is of no use to whoever installs it.
 */
const KEPT = ["name", "type", "version", "description", "author", "license", "homepage", "repository", "bugs", "keywords", "engines"] as const;

/**
 * @description
 * The packages whose work is in a build though no file of theirs is: the letters that stand in for the game's are drawn from this font
 */
const HIDDEN_PACKAGES: ReadonlyArray<string> = ["@fontsource-variable/inter"];

/**
 * @description
 * A Vite plugin that makes the folder of a build the package as it is published: the server, what npm has to know of it, its page, its license,
 * and the notices of everything of others that is in it
 *
 * @returns The plugin
 */
export function publishable(): Plugin {
  let root = "";

  return {
    name: "satd:publishable",
    apply: "build",
    configResolved(config) {
      root = config.root;
    },
    async generateBundle(_, bundle) {
      const said = JSON.parse(await readFile(join(root, "package.json"), "utf8")) as Record<string, unknown>;
      const files = Object.values(bundle).flatMap(output => output.type === "chunk" ? Object.keys(output.modules) : []);
      const folders = new Set([...files.flatMap(file => findPackage(file) ?? []), ...HIDDEN_PACKAGES.map(name => join(root, "node_modules", name))]);
      const emit = (fileName: string, source: string): void => void this.emitFile({ type: "asset", fileName, source });

      emit("package.json", `${JSON.stringify({ ...Object.fromEntries(KEPT.map(key => [key, said[key]])), bin: { "satd-mcp": "index.js" } }, null, 2)}\n`);
      emit("README.md", await readFile(join(root, "README.md"), "utf8"));
      emit("LICENSE", await readFile(join(root, "../../LICENSE"), "utf8"));
      emit("NOTICES.txt", writeNotices(await Promise.all(Array.from(folders, readNotice)), "this server"));
    },
  };
}
