import { describe, expect, it } from "vitest";

import { DEFAULT_TEXTDRAW } from "../../src/consts/textdraw.const.ts";
import { EOwnField } from "../../src/enums/own-field.enum.ts";



describe("what of a copy can be its own", () => {
  it("should be every field the game is given of a TextDraw, with those of a model preview by themselves", () => {
    const { group: _group, preview, ...fields } = DEFAULT_TEXTDRAW;

    expect(Object.values(EOwnField).sort()).toEqual([...Object.keys(fields), ...Object.keys(preview)].sort());
  });
});
