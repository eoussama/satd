import { describe, expect, it } from "vitest";

import { DEFAULT_TEXTDRAW } from "../../src/consts/textdraw.const.ts";
import { EColorField } from "../../src/enums/color-field.enum.ts";



describe("the colors of a TextDraw that can follow a palette", () => {
  it("should be every field of one that holds a color", () => {
    expect(Object.values(EColorField).sort()).toEqual(Object.keys(DEFAULT_TEXTDRAW).filter(field => field.toLowerCase().endsWith("color")).sort());
  });
});
