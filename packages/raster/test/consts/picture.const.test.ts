import { describe, expect, it } from "vitest";

import { PICTURE_SHIFT } from "../../src/consts/picture.const.ts";



describe("the picture constants", () => {
  it("should shift a picture by 1/1024 of its size", () => {
    expect(PICTURE_SHIFT).toBe(0.0009765625);
  });

  it("should shift a picture by the texels the reference lists for each size", () => {
    expect(PICTURE_SHIFT * 64).toBe(1 / 16);
    expect(PICTURE_SHIFT * 256).toBe(1 / 4);
    expect(PICTURE_SHIFT * 512).toBe(1 / 2);
    expect(PICTURE_SHIFT * 1024).toBe(1);
  });
});
