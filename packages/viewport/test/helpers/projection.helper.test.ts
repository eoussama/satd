import type { ICamera } from "../../src/types/camera.type.ts";
import type { IPoint } from "../../src/types/point.type.ts";
import type { IRect } from "../../src/types/rect.type.ts";

import { describe, expect, it } from "vitest";

import { ZOOM_MAX, ZOOM_MIN, ZOOM_STOPS } from "../../src/consts/zoom.const.ts";
import {
  screenToWorld,
  screenToWorldDistance,
  screenToWorldRect,
  worldToScreen,
  worldToScreenDistance,
  worldToScreenRect,
} from "../../src/helpers/projection.helper.ts";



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
 * Places on and around a viewport, whole and not
 */
const POINTS: ReadonlyArray<IPoint> = [
  { x: 0, y: 0 },
  { x: 100, y: 50 },
  { x: 1919.5, y: 1079.25 },
  { x: -300, y: 4000 },
  { x: 0.1, y: 0.7 },
];

/**
 * @description
 * Rectangles on and around a viewport: one with no size, and one told from its bottom right corner
 */
const RECTS: ReadonlyArray<IRect> = [
  { x: 0, y: 0, width: 640, height: 448 },
  { x: 12.5, y: -40, width: 0.5, height: 300.25 },
  { x: 100, y: 100, width: 0, height: 0 },
  { x: 300, y: 200, width: -120, height: -60 },
];

describe("screenToWorld", () => {
  it("should find the camera's own position under the viewport's top left corner", () => {
    for (const camera of CAMERAS) {
      expect(screenToWorld(camera, { x: 0, y: 0 })).toEqual({ x: camera.x, y: camera.y });
    }
  });

  it("should count a screen pixel for less of the world the further the zoom is in", () => {
    expect(screenToWorld({ x: 10, y: 20, zoom: 2 }, { x: 100, y: 50 })).toEqual({ x: 60, y: 45 });
    expect(screenToWorld({ x: 10, y: 20, zoom: 0.5 }, { x: 100, y: 50 })).toEqual({ x: 210, y: 120 });
  });

  it("should find what is left of and above the viewport", () => {
    expect(screenToWorld({ x: 0, y: 0, zoom: 4 }, { x: -8, y: -2 })).toEqual({ x: -2, y: -0.5 });
  });

  it("should read a zoom outside the limits as the nearer limit", () => {
    expect(screenToWorld({ x: 0, y: 0, zoom: 0 }, { x: 1, y: 2 })).toEqual(screenToWorld({ x: 0, y: 0, zoom: ZOOM_MIN }, { x: 1, y: 2 }));
    expect(screenToWorld({ x: 0, y: 0, zoom: 1000 }, { x: 64, y: 128 })).toEqual({ x: 1, y: 2 });
  });

  it("should undo worldToScreen", () => {
    for (const camera of CAMERAS) {
      for (const point of POINTS) {
        const world = screenToWorld(camera, worldToScreen(camera, point));

        expect(world.x).toBeCloseTo(point.x, 9);
        expect(world.y).toBeCloseTo(point.y, 9);
      }
    }
  });

  it("should give back the very point worldToScreen was given, when the point, the camera and the zoom are whole", () => {
    for (const zoom of ZOOM_STOPS.filter(Number.isInteger)) {
      for (const position of [-100_000, -1, 0, 37, 99_999]) {
        for (const point of [{ x: 0, y: 0 }, { x: 640, y: 448 }, { x: -12_345, y: 67_890 }]) {
          const camera: ICamera = { x: position, y: -position, zoom };

          expect(screenToWorld(camera, worldToScreen(camera, point))).toEqual(point);
        }
      }
    }
  });
});

describe("worldToScreen", () => {
  it("should show the camera's own position at the viewport's top left corner", () => {
    for (const camera of CAMERAS) {
      expect(worldToScreen(camera, { x: camera.x, y: camera.y })).toEqual({ x: 0, y: 0 });
    }
  });

  it("should count a world unit for more of the screen the further the zoom is in", () => {
    expect(worldToScreen({ x: 10, y: 20, zoom: 2 }, { x: 60, y: 45 })).toEqual({ x: 100, y: 50 });
    expect(worldToScreen({ x: 10, y: 20, zoom: 0.5 }, { x: 210, y: 120 })).toEqual({ x: 100, y: 50 });
  });

  it("should place what is out of view outside the viewport", () => {
    expect(worldToScreen({ x: 100, y: 100, zoom: 2 }, { x: 90, y: 0 })).toEqual({ x: -20, y: -200 });
  });

  it("should read a zoom outside the limits as the nearer limit", () => {
    expect(worldToScreen({ x: 0, y: 0, zoom: -5 }, { x: 20, y: 40 })).toEqual({ x: 1, y: 2 });
    expect(worldToScreen({ x: 0, y: 0, zoom: 1000 }, { x: 1, y: 2 })).toEqual({ x: 64, y: 128 });
  });

  it("should undo screenToWorld", () => {
    for (const camera of CAMERAS) {
      for (const point of POINTS) {
        const screen = worldToScreen(camera, screenToWorld(camera, point));

        expect(screen.x).toBeCloseTo(point.x, 6);
        expect(screen.y).toBeCloseTo(point.y, 6);
      }
    }
  });

  it("should give back the very place screenToWorld was given, when the zoom is a power of two", () => {
    for (const zoom of [0.25, 0.5, 1, 2, 4, 8, 16, 32, 64]) {
      for (const position of [-100_000, -1.5, 0, 37.25, 99_999]) {
        for (const place of [{ x: 0, y: 0 }, { x: 1919, y: 1079 }, { x: -300.5, y: 4000.25 }]) {
          const camera: ICamera = { x: position, y: -position, zoom };

          expect(worldToScreen(camera, screenToWorld(camera, place))).toEqual(place);
        }
      }
    }
  });

  it("should stay exact far from the world's origin, where the point and the camera are close to each other", () => {
    const camera: ICamera = { x: 1e12, y: -1e12, zoom: 8 };

    expect(worldToScreen(camera, { x: 1e12 + 0.125, y: -1e12 + 100 })).toEqual({ x: 1, y: 800 });
  });
});

describe("screenToWorldDistance", () => {
  it("should divide a screen distance by the zoom", () => {
    expect(screenToWorldDistance({ x: 0, y: 0, zoom: 2 }, 8)).toBe(4);
    expect(screenToWorldDistance({ x: 0, y: 0, zoom: 0.25 }, 8)).toBe(32);
  });

  it("should not depend on where the camera is", () => {
    expect(screenToWorldDistance({ x: -500, y: 9000, zoom: 2 }, 8)).toBe(4);
  });

  it("should keep the sign of a distance, and keep nothing as nothing", () => {
    expect(screenToWorldDistance({ x: 0, y: 0, zoom: 2 }, -8)).toBe(-4);
    expect(screenToWorldDistance({ x: 0, y: 0, zoom: 2 }, 0)).toBe(0);
    expect(screenToWorldDistance({ x: 0, y: 0, zoom: 2 }, -0)).toBe(0);
  });

  it("should read a zoom outside the limits as the nearer limit", () => {
    expect(screenToWorldDistance({ x: 0, y: 0, zoom: 0 }, 1)).toBe(1 / ZOOM_MIN);
    expect(screenToWorldDistance({ x: 0, y: 0, zoom: 1e9 }, 64)).toBe(1);
  });

  it("should undo worldToScreenDistance", () => {
    for (const camera of CAMERAS) {
      for (const distance of [0, 1, 8, -4.5, 0.1, 12345.678]) {
        expect(screenToWorldDistance(camera, worldToScreenDistance(camera, distance))).toBeCloseTo(distance, 9);
      }
    }
  });
});

describe("worldToScreenDistance", () => {
  it("should multiply a world distance by the zoom", () => {
    expect(worldToScreenDistance({ x: 0, y: 0, zoom: 2 }, 4)).toBe(8);
    expect(worldToScreenDistance({ x: 0, y: 0, zoom: 0.25 }, 32)).toBe(8);
  });

  it("should not depend on where the camera is", () => {
    expect(worldToScreenDistance({ x: -500, y: 9000, zoom: 2 }, 4)).toBe(8);
  });

  it("should keep the sign of a distance, and keep nothing as nothing", () => {
    expect(worldToScreenDistance({ x: 0, y: 0, zoom: 2 }, -4)).toBe(-8);
    expect(worldToScreenDistance({ x: 0, y: 0, zoom: 2 }, 0)).toBe(0);
    expect(worldToScreenDistance({ x: 0, y: 0, zoom: 2 }, -0)).toBe(0);
  });

  it("should read a zoom outside the limits as the nearer limit", () => {
    expect(worldToScreenDistance({ x: 0, y: 0, zoom: 0 }, 20)).toBe(1);
    expect(worldToScreenDistance({ x: 0, y: 0, zoom: 1e9 }, 1)).toBe(ZOOM_MAX);
  });

  it("should agree with the distance between two points on the screen", () => {
    for (const camera of CAMERAS) {
      const from = worldToScreen(camera, { x: 3, y: 7 });
      const to = worldToScreen(camera, { x: 43, y: -13 });

      expect(to.x - from.x).toBeCloseTo(worldToScreenDistance(camera, 40), 6);
      expect(to.y - from.y).toBeCloseTo(worldToScreenDistance(camera, -20), 6);
    }
  });
});

describe("screenToWorldRect", () => {
  it("should move the corner as a place and scale the size as a distance", () => {
    expect(screenToWorldRect({ x: 10, y: 20, zoom: 2 }, { x: 100, y: 50, width: 64, height: 32 })).toEqual({ x: 60, y: 45, width: 32, height: 16 });
  });

  it("should keep a rectangle with no size as one", () => {
    expect(screenToWorldRect({ x: 10, y: 20, zoom: 2 }, { x: 100, y: 50, width: 0, height: 0 })).toEqual({ x: 60, y: 45, width: 0, height: 0 });
  });

  it("should keep a rectangle told from its opposite corner the same area", () => {
    const camera: ICamera = { x: 10, y: 20, zoom: 2 };
    const rect = screenToWorldRect(camera, { x: 164, y: 82, width: -64, height: -32 });

    expect(rect).toEqual({ x: 92, y: 61, width: -32, height: -16 });
    expect({ x: rect.x + rect.width, y: rect.y + rect.height }).toEqual(screenToWorld(camera, { x: 100, y: 50 }));
  });

  it("should put the far corner where screenToWorld puts it", () => {
    for (const camera of CAMERAS) {
      for (const rect of RECTS) {
        const world = screenToWorldRect(camera, rect);
        const corner = screenToWorld(camera, { x: rect.x + rect.width, y: rect.y + rect.height });

        expect(world.x + world.width).toBeCloseTo(corner.x, 9);
        expect(world.y + world.height).toBeCloseTo(corner.y, 9);
      }
    }
  });

  it("should undo worldToScreenRect", () => {
    for (const camera of CAMERAS) {
      for (const rect of RECTS) {
        const world = screenToWorldRect(camera, worldToScreenRect(camera, rect));

        expect(world.x).toBeCloseTo(rect.x, 9);
        expect(world.y).toBeCloseTo(rect.y, 9);
        expect(world.width).toBeCloseTo(rect.width, 9);
        expect(world.height).toBeCloseTo(rect.height, 9);
      }
    }
  });
});

describe("worldToScreenRect", () => {
  it("should move the corner as a place and scale the size as a distance", () => {
    expect(worldToScreenRect({ x: 10, y: 20, zoom: 2 }, { x: 60, y: 45, width: 32, height: 16 })).toEqual({ x: 100, y: 50, width: 64, height: 32 });
  });

  it("should keep a rectangle with no size as one", () => {
    expect(worldToScreenRect({ x: 10, y: 20, zoom: 2 }, { x: 60, y: 45, width: 0, height: 0 })).toEqual({ x: 100, y: 50, width: 0, height: 0 });
  });

  it("should keep a rectangle told from its opposite corner the same area", () => {
    const camera: ICamera = { x: 10, y: 20, zoom: 2 };
    const rect = worldToScreenRect(camera, { x: 92, y: 61, width: -32, height: -16 });

    expect(rect).toEqual({ x: 164, y: 82, width: -64, height: -32 });
    expect({ x: rect.x + rect.width, y: rect.y + rect.height }).toEqual(worldToScreen(camera, { x: 60, y: 45 }));
  });

  it("should put the far corner where worldToScreen puts it", () => {
    for (const camera of CAMERAS) {
      for (const rect of RECTS) {
        const screen = worldToScreenRect(camera, rect);
        const corner = worldToScreen(camera, { x: rect.x + rect.width, y: rect.y + rect.height });

        expect(screen.x + screen.width).toBeCloseTo(corner.x, 6);
        expect(screen.y + screen.height).toBeCloseTo(corner.y, 6);
      }
    }
  });

  it("should undo screenToWorldRect", () => {
    for (const camera of CAMERAS) {
      for (const rect of RECTS) {
        const screen = worldToScreenRect(camera, screenToWorldRect(camera, rect));

        expect(screen.x).toBeCloseTo(rect.x, 6);
        expect(screen.y).toBeCloseTo(rect.y, 6);
        expect(screen.width).toBeCloseTo(rect.width, 6);
        expect(screen.height).toBeCloseTo(rect.height, 6);
      }
    }
  });
});
