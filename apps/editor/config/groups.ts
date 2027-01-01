import type { Rolldown } from "vite";

import { resolve } from "node:path";

import { normalizePath } from "vite";



/**
 * @description
 * What the page starts with, which loads a language and then the editor
 */
const PAGE = normalizePath(resolve(import.meta.dirname, "../src/main.tsx"));

/**
 * @description
 * What was listed for each build, by what it tells of the page. That is one object for as long as the build is cut into files.
 */
const LISTED = new WeakMap<object, ReadonlySet<string>>();

/**
 * @description
 * List what the page starts with: what loads a language, and then the editor. It has a file of its own, for the editor to be loaded behind it.
 *
 * @param context - Tells of the modules of the build
 * @returns The modules, none where the build has no page
 */
export function listPage(context: Rolldown.ChunkingContext): ReadonlySet<string> {
  const info = context.getModuleInfo(PAGE);
  const listed = info === null ? undefined : LISTED.get(info);

  if (info === null || listed !== undefined) {
    return listed ?? new Set();
  }

  const known = new Set<string>();
  const left = [PAGE];

  for (let next = left.pop(); next !== undefined; next = left.pop()) {
    if (!known.has(next)) {
      known.add(next);
      left.push(...context.getModuleInfo(next)?.importedIds ?? []);
    }
  }

  LISTED.set(info, known);

  return known;
}
