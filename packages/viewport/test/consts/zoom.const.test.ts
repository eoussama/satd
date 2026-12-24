import { describe, expect, it } from "vitest";

import { ZOOM_MAX, ZOOM_MIN } from "../../src/consts/zoom.const.ts";



describe("the zoom limits", () => {
  it("should run from 5% to 6400%", () => {
    expect(ZOOM_MIN).toBe(0.05);
    expect(ZOOM_MAX).toBe(64);
  });
});
