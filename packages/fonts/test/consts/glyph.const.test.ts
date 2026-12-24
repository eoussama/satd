import type { IRemapRange } from "../../src/types/remap.type.ts";

import { describe, expect, it } from "vitest";

import {
  BLANK_SLOT,
  FIRST_GLYPH_BYTE,
  LAST_MAIN_FONT_GLYPH_ID,
  MAIN_FONT_REMAP,
  PRICEDOWN_REMAP,
  SUBFONT_REMAP,
  TILDE_BYTE,
  UNDERSCORE_SLOT,
} from "../../src/consts/glyph.const.ts";



/**
 * @description
 * List the glyph ids a remap sends elsewhere
 *
 * @param remap - The remap to list
 * @returns Every id of every run of the remap, in order
 */
function idsOf(remap: ReadonlyArray<IRemapRange>): Array<number> {
  return remap.flatMap(({ first, last }) => Array.from({ length: last - first + 1 }, (_, index) => first + index));
}

describe("the glyph constants", () => {
  it("should count glyph ids from the space", () => {
    expect(FIRST_GLYPH_BYTE).toBe(" ".charCodeAt(0));
  });

  it("should know the tilde by its byte", () => {
    expect(TILDE_BYTE).toBe("~".charCodeAt(0));
  });

  it("should have the blank at the slot of the space, and the underscore 63 slots after it", () => {
    expect(BLANK_SLOT).toBe(0);
    expect(UNDERSCORE_SLOT).toBe("_".charCodeAt(0) - FIRST_GLYPH_BYTE);
  });

  it("should stop fonts 0 and 1 at glyph id 155", () => {
    expect(LAST_MAIN_FONT_GLYPH_ID).toBe(155);
  });
});

describe("the remap of fonts 0 and 1", () => {
  it("should send glyph id 145 to slot 64, and nothing else", () => {
    expect(MAIN_FONT_REMAP).toEqual([{ first: 145, last: 145, slot: 64 }]);
  });
});

describe("the remap of fonts 2 and 3", () => {
  it("should hold the game's eleven runs", () => {
    expect(SUBFONT_REMAP).toEqual([
      { first: 6, last: 6, slot: 10 },
      { first: 16, last: 25, slot: 144 },
      { first: 31, last: 31, slot: 91 },
      { first: 33, last: 58, slot: 155 },
      { first: 62, last: 62, slot: 32 },
      { first: 65, last: 90, slot: 155 },
      { first: 96, last: 118, slot: 181 },
      { first: 119, last: 140, slot: 181 },
      { first: 141, last: 141, slot: 204 },
      { first: 142, last: 142, slot: 204 },
      { first: 143, last: 143, slot: 205 },
    ]);
  });

  it("should send no glyph id to two places", () => {
    const ids = idsOf(SUBFONT_REMAP);

    expect(new Set(ids).size).toBe(ids.length);
  });

  it("should keep every run it sends to the lower rows inside the sheet", () => {
    for (const { first, last, slot } of SUBFONT_REMAP) {
      expect(first).toBeLessThanOrEqual(last);
      expect(slot + last - first).toBeLessThan(208);
    }
  });
});

describe("the remap of font 3 alone", () => {
  it("should hold the game's six runs", () => {
    expect(PRICEDOWN_REMAP).toEqual([
      { first: 1, last: 1, slot: 208 },
      { first: 4, last: 4, slot: 93 },
      { first: 7, last: 7, slot: 206 },
      { first: 8, last: 9, slot: 94 },
      { first: 14, last: 14, slot: 207 },
      { first: 26, last: 26, slot: 154 },
    ]);
  });

  it("should send no glyph id that the shared remap sends too", () => {
    const shared = new Set(idsOf(SUBFONT_REMAP));

    expect(idsOf(PRICEDOWN_REMAP).filter(id => shared.has(id))).toEqual([]);
  });
});
