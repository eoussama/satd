import { describe, expect, it } from "vitest";

import {
  LIGHTER_SCALE,
  LIGHTER_TOKEN,
  NEW_LINE_TOKEN,
  SMALL_ONLY_TOKEN,
  TOKEN_BUTTONS,
  TOKEN_COLORS,
} from "../../src/consts/token.const.ts";
import { EButton } from "../../src/enums/button.enum.ts";



describe("the tokens", () => {
  it("should give the seven colors of the reference, white under two letters", () => {
    expect(TOKEN_COLORS).toEqual({
      r: 0xB4191DFF,
      g: 0x36682CFF,
      b: 0x323C7FFF,
      y: 0xE2C063FF,
      p: 0xA86EFCFF,
      w: 0xE1E1E1FF,
      s: 0xE1E1E1FF,
      l: 0x000000FF,
    });
  });

  it("should draw each of the fourteen buttons under its own letter or sign", () => {
    expect(Object.keys(TOKEN_BUTTONS)).toHaveLength(14);
    expect(Object.values(TOKEN_BUTTONS).sort((a, b) => a - b)).toEqual(Object.values(EButton));
    expect(TOKEN_BUTTONS).toMatchObject({ "u": EButton.UP, "d": EButton.DOWN, "<": EButton.LEFT, ">": EButton.RIGHT });
    expect(TOKEN_BUTTONS).toMatchObject({ x: EButton.CROSS, o: EButton.CIRCLE, q: EButton.SQUARE, t: EButton.TRIANGLE });
    expect(TOKEN_BUTTONS).toMatchObject({ k: EButton.L1, m: EButton.L2, a: EButton.L3, j: EButton.R1, v: EButton.R2, c: EButton.R3 });
  });

  it("should keep a letter for one thing only", () => {
    const letters = [...Object.keys(TOKEN_COLORS), ...Object.keys(TOKEN_BUTTONS), LIGHTER_TOKEN, NEW_LINE_TOKEN];

    expect(new Set(letters).size).toBe(letters.length);
  });

  it("should make a color lighter by half, with h, end a line with n, and read black small only", () => {
    expect(LIGHTER_TOKEN).toBe("h");
    expect(LIGHTER_SCALE).toBe(1.5);
    expect(NEW_LINE_TOKEN).toBe("n");
    expect(SMALL_ONLY_TOKEN).toBe("l");
  });
});
