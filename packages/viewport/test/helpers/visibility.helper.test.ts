import type { ICamera } from "../../src/types/camera.type.ts";
import type { IRect } from "../../src/types/rect.type.ts";
import type { ISize } from "../../src/types/size.type.ts";

import { describe, expect, it } from "vitest";

import { ZOOM_MAX, ZOOM_MIN } from "../../src/consts/zoom.const.ts";
import { panBy, zoomTo } from "../../src/helpers/camera.helper.ts";
import { screenToWorld, screenToWorldRect } from "../../src/helpers/projection.helper.ts";
import { isRectVisible, toVisibleRect } from "../../src/helpers/visibility.helper.ts";



/**
 * @description
 * Cameras near and far from the world's origin, at zooms that floats hold exactly and zooms they do not
 */
const CAMERAS: ReadonlyArray<ICamera> = [
  { x: 0, y: 0, zoom: 1 },
  { x: 10, y: 20, zoom: 2 },
  { x: -320.5, y: 224.25, zoom: 0.75 },
  { x: 1234.5678, y: -8765.4321, zoom: 1 / 3 },
  { x: -1e6, y: 1e6, zoom: 6.1 },
  { x: 0.1, y: -0.3, zoom: ZOOM_MIN },
  { x: 99999.9, y: -0.001, zoom: ZOOM_MAX },
];

/**
 * @description
 * A camera whose view is the world from (100, 200) to (500, 400)
 */
const CAMERA: ICamera = { x: 100, y: 200, zoom: 2 };

/**
 * @description
 * The viewport that camera shows through
 */
const VIEWPORT: ISize = { width: 800, height: 400 };

describe("toVisibleRect", () => {
  it("should start at the camera and run for the viewport's size in world units", () => {
    expect(toVisibleRect(CAMERA, VIEWPORT)).toEqual({ x: 100, y: 200, width: 400, height: 200 });
    expect(toVisibleRect({ x: 0, y: 0, zoom: 0.5 }, VIEWPORT)).toEqual({ x: 0, y: 0, width: 1600, height: 800 });
  });

  it("should end at the world point under the viewport's bottom right corner", () => {
    for (const camera of CAMERAS) {
      const visible = toVisibleRect(camera, { width: 1365.5, height: 767.25 });
      const corner = screenToWorld(camera, { x: 1365.5, y: 767.25 });

      expect(visible.x + visible.width).toBeCloseTo(corner.x, 9);
      expect(visible.y + visible.height).toBeCloseTo(corner.y, 9);
    }
  });

  it("should show nothing but the camera's own position through a viewport with no size", () => {
    expect(toVisibleRect(CAMERA, { width: 0, height: 0 })).toEqual({ x: 100, y: 200, width: 0, height: 0 });
  });

  it("should read a zoom outside the limits as the nearer limit", () => {
    expect(toVisibleRect({ x: 0, y: 0, zoom: 0 }, { width: 100, height: 50 })).toEqual({ x: 0, y: 0, width: 2000, height: 1000 });
    expect(toVisibleRect({ x: 0, y: 0, zoom: 1000 }, { width: 128, height: 64 })).toEqual({ x: 0, y: 0, width: 2, height: 1 });
  });
});

describe("isRectVisible", () => {
  it("should return true for a rectangle inside the view", () => {
    expect(isRectVisible(CAMERA, VIEWPORT, { x: 200, y: 250, width: 50, height: 50 })).toBe(true);
  });

  it("should return true for a rectangle that covers the whole view", () => {
    expect(isRectVisible(CAMERA, VIEWPORT, { x: -1000, y: -1000, width: 5000, height: 5000 })).toBe(true);
    expect(isRectVisible(CAMERA, VIEWPORT, { x: 100, y: 200, width: 400, height: 200 })).toBe(true);
  });

  it("should return true for a rectangle that crosses an edge of the view", () => {
    expect(isRectVisible(CAMERA, VIEWPORT, { x: 50, y: 250, width: 51, height: 10 })).toBe(true);
    expect(isRectVisible(CAMERA, VIEWPORT, { x: 499, y: 250, width: 51, height: 10 })).toBe(true);
    expect(isRectVisible(CAMERA, VIEWPORT, { x: 200, y: 150, width: 10, height: 51 })).toBe(true);
    expect(isRectVisible(CAMERA, VIEWPORT, { x: 200, y: 399, width: 10, height: 51 })).toBe(true);
  });

  it("should return false for a rectangle wholly to one side of the view", () => {
    expect(isRectVisible(CAMERA, VIEWPORT, { x: 0, y: 250, width: 50, height: 50 })).toBe(false);
    expect(isRectVisible(CAMERA, VIEWPORT, { x: 600, y: 250, width: 50, height: 50 })).toBe(false);
    expect(isRectVisible(CAMERA, VIEWPORT, { x: 200, y: 0, width: 50, height: 50 })).toBe(false);
    expect(isRectVisible(CAMERA, VIEWPORT, { x: 200, y: 500, width: 50, height: 50 })).toBe(false);
  });

  it("should return false for a rectangle that is in view along one axis only", () => {
    expect(isRectVisible(CAMERA, VIEWPORT, { x: 200, y: 1000, width: 50, height: 50 })).toBe(false);
    expect(isRectVisible(CAMERA, VIEWPORT, { x: 1000, y: 250, width: 50, height: 50 })).toBe(false);
  });

  it("should return false for a rectangle that only touches an edge of the view", () => {
    expect(isRectVisible(CAMERA, VIEWPORT, { x: 50, y: 250, width: 50, height: 50 })).toBe(false);
    expect(isRectVisible(CAMERA, VIEWPORT, { x: 500, y: 250, width: 50, height: 50 })).toBe(false);
    expect(isRectVisible(CAMERA, VIEWPORT, { x: 200, y: 150, width: 50, height: 50 })).toBe(false);
    expect(isRectVisible(CAMERA, VIEWPORT, { x: 200, y: 400, width: 50, height: 50 })).toBe(false);
    expect(isRectVisible(CAMERA, VIEWPORT, { x: 50, y: 150, width: 50, height: 50 })).toBe(false);
  });

  it("should return true for a rectangle with no width or no height that lies inside the view", () => {
    expect(isRectVisible(CAMERA, VIEWPORT, { x: 300, y: 300, width: 0, height: 0 })).toBe(true);
    expect(isRectVisible(CAMERA, VIEWPORT, { x: 300, y: 0, width: 0, height: 1000 })).toBe(true);
    expect(isRectVisible(CAMERA, VIEWPORT, { x: 0, y: 300, width: 1000, height: 0 })).toBe(true);
  });

  it("should return false for a rectangle with no width or no height on an edge of the view or beyond it", () => {
    expect(isRectVisible(CAMERA, VIEWPORT, { x: 100, y: 300, width: 0, height: 0 })).toBe(false);
    expect(isRectVisible(CAMERA, VIEWPORT, { x: 500, y: 0, width: 0, height: 1000 })).toBe(false);
    expect(isRectVisible(CAMERA, VIEWPORT, { x: 0, y: 200, width: 1000, height: 0 })).toBe(false);
    expect(isRectVisible(CAMERA, VIEWPORT, { x: 700, y: 300, width: 0, height: 0 })).toBe(false);
  });

  it("should take a rectangle told from its opposite corner for the same area", () => {
    expect(isRectVisible(CAMERA, VIEWPORT, { x: 250, y: 300, width: -50, height: -50 })).toBe(true);
    expect(isRectVisible(CAMERA, VIEWPORT, { x: 101, y: 201, width: -51, height: -51 })).toBe(true);
    expect(isRectVisible(CAMERA, VIEWPORT, { x: 550, y: 450, width: -51, height: -51 })).toBe(true);
    expect(isRectVisible(CAMERA, VIEWPORT, { x: 100, y: 300, width: -50, height: -50 })).toBe(false);
    expect(isRectVisible(CAMERA, VIEWPORT, { x: 650, y: 300, width: -50, height: -50 })).toBe(false);
    expect(isRectVisible(CAMERA, VIEWPORT, { x: 250, y: 200, width: -50, height: -50 })).toBe(false);
  });

  it("should follow the camera as it pans and zooms", () => {
    const rect: IRect = { x: 0, y: 250, width: 50, height: 50 };

    expect(isRectVisible(CAMERA, VIEWPORT, rect)).toBe(false);
    expect(isRectVisible(panBy(CAMERA, { x: 150, y: 0 }), VIEWPORT, rect)).toBe(true);
    expect(isRectVisible(zoomTo(CAMERA, 1, { x: 400, y: 200 }), VIEWPORT, rect)).toBe(true);
    expect(isRectVisible(zoomTo(CAMERA, 8, { x: 400, y: 200 }), VIEWPORT, { x: 200, y: 250, width: 50, height: 50 })).toBe(false);
  });

  it("should follow the same rule through a viewport with no size, which lies inside a rectangle or does not", () => {
    expect(isRectVisible(CAMERA, { width: 0, height: 0 }, { x: 50, y: 150, width: 100, height: 100 })).toBe(true);
    expect(isRectVisible(CAMERA, { width: 0, height: 0 }, { x: 100, y: 200, width: 100, height: 100 })).toBe(false);
    expect(isRectVisible(CAMERA, { width: 0, height: 0 }, { x: 300, y: 300, width: 100, height: 100 })).toBe(false);
  });

  it("should agree with where the rectangle is on the screen", () => {
    const viewport: ISize = { width: 1000, height: 600 };

    for (const camera of CAMERAS) {
      for (const x of [-400, -150, 50, 450, 900, 1100]) {
        for (const y of [-400, -150, 50, 250, 500, 700]) {
          for (const size of [100, 300]) {
            const onScreen = x < viewport.width && x + size > 0 && y < viewport.height && y + size > 0;
            const rect = screenToWorldRect(camera, { x, y, width: size, height: size });

            expect(isRectVisible(camera, viewport, rect)).toBe(onScreen);
          }
        }
      }
    }
  });
});
