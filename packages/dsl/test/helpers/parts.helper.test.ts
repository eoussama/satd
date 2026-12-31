import { describe, expect, it } from "vitest";

import { formatSheetParts, parseSheetParts } from "../../src/helpers/parts.helper.ts";



describe("the ids of parts in one text", () => {
  it("should be given back, whatever is in them", () => {
    const parts = ["icon", "my row", "a,b", "c\\", "row#2", "", "0", "\\0"];

    expect(parseSheetParts(formatSheetParts(parts))).toEqual(parts);
  });

  it("should each be there once, and none in an empty text", () => {
    expect(parseSheetParts("")).toEqual([]);
    expect(parseSheetParts("a, ,a")).toEqual(["a"]);
  });
});
