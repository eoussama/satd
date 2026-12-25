import { describe, expect, it } from "vitest";

import { BUTTON_BOTTOM, BUTTON_TOP, BUTTON_WIDTH, OUTLINE_DIRECTIONS, SHADOW_DIRECTIONS } from "../../src/consts/print.const.ts";



describe("the picture of a button", () => {
  it("should be a square of 17, from 2 below the top of the line", () => {
    expect(BUTTON_TOP).toBe(2);
    expect(BUTTON_BOTTOM).toBe(19);
    expect(BUTTON_WIDTH).toBe(17);
    expect(BUTTON_BOTTOM - BUTTON_TOP).toBe(BUTTON_WIDTH);
  });
});

describe("the directions of the copies", () => {
  it("should shift the one copy of a shadow to the right and down", () => {
    expect(SHADOW_DIRECTIONS).toEqual([[1, 1]]);
  });

  it("should shift the eight copies of an outline in the order of the reference", () => {
    expect(OUTLINE_DIRECTIONS).toEqual([[1, -1], [-1, -1], [1, 1], [-1, 1], [1, 0], [-1, 0], [0, 1], [0, -1]]);
  });

  it("should shift no two copies of an outline the same way, and none onto the line itself", () => {
    const keys = OUTLINE_DIRECTIONS.map(([across, down]) => `${across},${down}`);

    expect(new Set(keys).size).toBe(8);
    expect(keys).not.toContain("0,0");
  });
});
