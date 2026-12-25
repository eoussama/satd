import { describe, expect, it } from "vitest";

import { CAMERA_POSITION, FAR_PLANE, NEAR_PLANE, PREVIEW_SIZE, VIEW_WINDOW } from "../../src/consts/camera.const.ts";



describe("the camera of a model preview", () => {
  it("should render into a picture of 256 by 256", () => {
    expect(PREVIEW_SIZE).toBe(256);
  });

  it("should stand 50 units above the origin of the world", () => {
    expect(CAMERA_POSITION).toEqual({ x: 0, y: 0, z: 50 });
  });

  it("should see a picture as wide and as high as a thing is far", () => {
    expect(VIEW_WINDOW).toBe(0.5);
  });

  it("should draw from 0.01 to 300 units in front of it", () => {
    expect(NEAR_PLANE).toBe(0.01);
    expect(FAR_PLANE).toBe(300);
  });
});
