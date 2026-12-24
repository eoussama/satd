import { describe, expect, it } from "vitest";

import { FONT_RECORD_SIZE, REPLACEMENT_SPACE_SLOT, SLOT_COUNT, UNPROPORTIONAL_SLOT } from "../../src/consts/font-data.const.ts";



describe("the font data constants", () => {
  it("should count the 208 slots of a sheet of 13 rows of 16", () => {
    expect(SLOT_COUNT).toBe(13 * 16);
  });

  it("should keep the replacement space value and the unproportional width right after the last slot", () => {
    expect(REPLACEMENT_SPACE_SLOT).toBe(SLOT_COUNT);
    expect(UNPROPORTIONAL_SLOT).toBe(SLOT_COUNT + 1);
  });

  it("should size a record at the 210 bytes the game keeps a table in", () => {
    expect(FONT_RECORD_SIZE).toBe(210);
  });
});
