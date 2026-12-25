import { describe, expect, it } from "vitest";

import { EMPTY_TEXTURES } from "../../src/consts/texture.const.ts";



describe("the empty textures", () => {
  it("should hold no sheet, no sprite, no preview and no button", () => {
    expect(EMPTY_TEXTURES.sheets.size).toBe(0);
    expect(EMPTY_TEXTURES.sprites.size).toBe(0);
    expect(EMPTY_TEXTURES.previews.size).toBe(0);
    expect(EMPTY_TEXTURES.buttons.size).toBe(0);
  });
});
