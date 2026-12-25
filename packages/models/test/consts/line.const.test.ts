import { describe, expect, it } from "vitest";

import { MAX_LINE_LENGTH } from "../../src/consts/line.const.ts";



describe("the line constants", () => {
  it("should read 511 bytes of a line at once, one less than the 512 the game's buffer holds", () => {
    expect(MAX_LINE_LENGTH).toBe(511);
  });
});
