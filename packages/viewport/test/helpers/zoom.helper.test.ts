import { describe, expect, it } from "vitest";

import { ZOOM_MAX, ZOOM_MIN } from "../../src/consts/zoom.const.ts";
import { clampZoom } from "../../src/helpers/zoom.helper.ts";



describe("clampZoom", () => {
  it("should leave a zoom within the limits as it is", () => {
    for (const zoom of [ZOOM_MIN, 0.3, 1, 1.5, 17.25, ZOOM_MAX]) {
      expect(clampZoom(zoom)).toBe(zoom);
    }
  });

  it("should stop a zoom at the smallest", () => {
    for (const zoom of [0.049, 0, -0, -1, -Number.MAX_VALUE, Number.NEGATIVE_INFINITY]) {
      expect(clampZoom(zoom)).toBe(ZOOM_MIN);
    }
  });

  it("should stop a zoom at the largest", () => {
    for (const zoom of [64.001, 1000, Number.MAX_VALUE, Number.POSITIVE_INFINITY]) {
      expect(clampZoom(zoom)).toBe(ZOOM_MAX);
    }
  });

  it("should take what is not a number for 100%", () => {
    expect(clampZoom(Number.NaN)).toBe(1);
  });
});
