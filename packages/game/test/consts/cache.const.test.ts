import { describe, expect, it } from "vitest";

import { EMPTY_GAME_CACHE, EMPTY_GAME_MODELS } from "../../src/consts/cache.const.ts";



describe("the empty cache", () => {
  it("should hold nothing", () => {
    expect(EMPTY_GAME_CACHE).toEqual({ files: new Map(), dictionaries: new Map(), sheets: new Map(), pictures: new Map(), models: EMPTY_GAME_MODELS });
  });
});

describe("what is made of a game for its previews before anything was", () => {
  it("should be nothing, of no folder", () => {
    expect(EMPTY_GAME_MODELS).toEqual({
      folder: null,
      archives: new Map(),
      definitions: null,
      bounds: new Map(),
      animations: new Map(),
      vehicleTextures: null,
      models: new Map(),
      previews: new Map(),
    });
  });
});
