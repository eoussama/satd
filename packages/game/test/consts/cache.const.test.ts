import { describe, expect, it } from "vitest";

import { EMPTY_GAME_CACHE } from "../../src/consts/cache.const.ts";



describe("the empty cache", () => {
  it("should hold nothing", () => {
    expect(EMPTY_GAME_CACHE).toEqual({ files: new Map(), dictionaries: new Map(), sheets: new Map(), pictures: new Map() });
  });
});
