import { describe, expect, it } from "vitest";

import { CANVAS_HEIGHT, CANVAS_WIDTH } from "../../src/consts/canvas.const.ts";



describe("the canvas", () => {
  it("should be the game's 640 by 448 canvas", () => {
    expect(CANVAS_WIDTH).toBe(640);
    expect(CANVAS_HEIGHT).toBe(448);
  });
});
