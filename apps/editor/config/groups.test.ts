import type { Rolldown } from "vite";

import { resolve } from "node:path";
import { normalizePath } from "vite";
import { describe, expect, it, vi } from "vitest";
import { listPage } from "./groups.ts";



const PAGE = normalizePath(resolve(import.meta.dirname, "../src/main.tsx"));

/**
 * @description
 * Make what a build tells of its modules
 *
 * @param modules - What each module imports, by its address
 * @returns The context of the build
 */
function tell(modules: Readonly<Record<string, ReadonlyArray<string>>>): Rolldown.ChunkingContext {
  const infos = new Map(Object.entries(modules).map(([id, importedIds]) => [id, { id, importedIds }]));

  return { getModuleInfo: vi.fn((id: string) => infos.get(id) ?? null) } as unknown as Rolldown.ChunkingContext;
}

describe("what the page starts with", () => {
  it("should be everything it imports, and what that imports, each once", () => {
    expect([...listPage(tell({ [PAGE]: ["a", "b"], a: ["c"], b: ["c", "a"], c: [], editor: ["a"] }))].sort()).toEqual([PAGE, "a", "b", "c"].sort());
  });

  it("should be looked up once for each build", () => {
    const build = tell({ [PAGE]: ["a"], a: [] });

    expect(listPage(build)).toBe(listPage(build));
  });

  it("should be nothing in a build with no page", () => {
    expect(listPage(tell({})).size).toBe(0);
  });
});
