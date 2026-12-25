import { describe, expect, it } from "vitest";

import { BOX_LINE_COUNTS, BOX_PADDING } from "../../src/consts/box.const.ts";



describe("the box", () => {
  it("should reach 4 pixels past the text", () => {
    expect(BOX_PADDING).toBe(4);
  });

  it("should count its lines in one byte", () => {
    expect(BOX_LINE_COUNTS).toBe(256);
  });
});
