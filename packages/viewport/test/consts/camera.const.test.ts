import { describe, expect, it } from "vitest";

import { DEFAULT_CAMERA } from "../../src/consts/camera.const.ts";
import { ZOOM_MAX, ZOOM_MIN } from "../../src/consts/zoom.const.ts";



describe("the default camera", () => {
  it("should put the world's origin at the viewport's top left corner, at 100%", () => {
    expect(DEFAULT_CAMERA).toEqual({ x: 0, y: 0, zoom: 1 });
  });

  it("should have a zoom within the limits", () => {
    expect(DEFAULT_CAMERA.zoom).toBeGreaterThanOrEqual(ZOOM_MIN);
    expect(DEFAULT_CAMERA.zoom).toBeLessThanOrEqual(ZOOM_MAX);
  });
});
