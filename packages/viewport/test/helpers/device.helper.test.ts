import type { ICamera } from "../../src/types/camera.type.ts";
import type { IPoint } from "../../src/types/point.type.ts";
import type { IRect } from "../../src/types/rect.type.ts";

import { describe, expect, it } from "vitest";

import { ZOOM_MAX, ZOOM_MIN } from "../../src/consts/zoom.const.ts";
import { snapCamera } from "../../src/helpers/camera.helper.ts";
import { deviceToWorld, toDeviceScale, worldToDevice, worldToDevicePixel, worldToDevicePixelRect } from "../../src/helpers/device.helper.ts";
import { screenToWorld, worldToScreen } from "../../src/helpers/projection.helper.ts";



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
 * The pixel ratios of displays: one device pixel to a screen pixel, the fractions a scaled desktop has, and the dense ones
 */
const RATIOS: ReadonlyArray<number> = [1, 1.25, 1.5, 2, 2.625, 3];

/**
 * @description
 * World points, whole and not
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
 * Rectangles of the world: the game's screen, one with sides that are not whole, one with no size,
 * and one told from its bottom right corner
 */
const RECTS: ReadonlyArray<IRect> = [
  { x: 0, y: 0, width: 1920, height: 1080 },
  { x: 12.5, y: -40, width: 0.5, height: 300.25 },
  { x: 100, y: 100, width: 0, height: 0 },
  { x: 300, y: 200, width: -120, height: -60 },
];

describe("toDeviceScale", () => {
  it("should be the zoom where a screen pixel takes one device pixel", () => {
    expect(toDeviceScale({ x: 0, y: 0, zoom: 2 }, 1)).toBe(2);
  });

  it("should be the zoom times the pixel ratio", () => {
    expect(toDeviceScale({ x: 0, y: 0, zoom: 2 }, 1.5)).toBe(3);
    expect(toDeviceScale({ x: 7, y: -3, zoom: 0.5 }, 3)).toBe(1.5);
  });

  it("should go past the largest zoom on a dense display", () => {
    expect(toDeviceScale({ x: 0, y: 0, zoom: ZOOM_MAX }, 3)).toBe(ZOOM_MAX * 3);
    expect(toDeviceScale({ x: 0, y: 0, zoom: ZOOM_MAX }, 3)).toBe(192);
  });

  it("should stop the zoom at its limits before it is multiplied", () => {
    expect(toDeviceScale({ x: 0, y: 0, zoom: 1000 }, 2)).toBe(ZOOM_MAX * 2);
    expect(toDeviceScale({ x: 0, y: 0, zoom: 0 }, 2)).toBe(ZOOM_MIN * 2);
    expect(toDeviceScale({ x: 0, y: 0, zoom: Number.NaN }, 2)).toBe(2);
  });

  it("should take a pixel ratio that is not above zero for 1", () => {
    for (const pixelRatio of [0, -2, Number.NaN, Number.NEGATIVE_INFINITY]) {
      expect(toDeviceScale({ x: 0, y: 0, zoom: 4 }, pixelRatio)).toBe(4);
    }
  });
});

describe("worldToDevice", () => {
  it("should find the camera's own position at the viewport's top left corner", () => {
    for (const camera of CAMERAS) {
      for (const pixelRatio of RATIOS) {
        expect(worldToDevice(camera, pixelRatio, { x: camera.x, y: camera.y })).toEqual({ x: 0, y: 0 });
      }
    }
  });

  it("should count a world unit as the zoom times the pixel ratio in device pixels", () => {
    expect(worldToDevice({ x: 10, y: 20, zoom: 2 }, 1.5, { x: 110, y: 70 })).toEqual({ x: 300, y: 150 });
    expect(worldToDevice({ x: 10, y: 20, zoom: 0.5 }, 2, { x: 0, y: 0 })).toEqual({ x: -10, y: -20 });
  });

  it("should not stop at the largest zoom, where the helpers that count screen pixels do", () => {
    const camera: ICamera = { x: 0, y: 0, zoom: ZOOM_MAX };

    expect(worldToDevice(camera, 3, { x: 1, y: 2 })).toEqual({ x: 192, y: 384 });
    expect(worldToScreen({ ...camera, zoom: ZOOM_MAX * 3 }, { x: 1, y: 2 })).toEqual({ x: 64, y: 128 });
  });

  it("should be the place on the screen times the pixel ratio", () => {
    for (const camera of CAMERAS) {
      for (const pixelRatio of RATIOS) {
        for (const point of POINTS) {
          const screen = worldToScreen(camera, point);
          const device = worldToDevice(camera, pixelRatio, point);

          expect(device.x).toBeCloseTo(screen.x * pixelRatio, 4);
          expect(device.y).toBeCloseTo(screen.y * pixelRatio, 4);
        }
      }
    }
  });

  it("should be the place on the screen where a screen pixel takes one device pixel", () => {
    for (const camera of CAMERAS) {
      for (const point of POINTS) {
        expect(worldToDevice(camera, 1, point)).toEqual(worldToScreen(camera, point));
      }
    }
  });

  it("should take a pixel ratio that is not above zero for 1", () => {
    for (const pixelRatio of [0, -1, Number.NaN]) {
      expect(worldToDevice({ x: 10, y: 20, zoom: 2 }, pixelRatio, { x: 110, y: 70 })).toEqual({ x: 200, y: 100 });
    }
  });

  it("should land whole world units on whole device pixels through a snapped camera, when a world unit takes a whole number of them", () => {
    for (const [zoom, pixelRatio] of [[1, 1], [3, 1], [1, 2], [2, 1.5], [4, 1.25], [0.5, 2], [ZOOM_MAX, 3]] as const) {
      for (const start of CAMERAS) {
        const camera = snapCamera({ ...start, zoom }, pixelRatio);

        for (const unit of [-7, 0, 1, 640]) {
          const place = worldToDevice(camera, pixelRatio, { x: Math.round(camera.x) + unit, y: Math.round(camera.y) + unit });

          expect(place.x).toBeCloseTo(Math.round(place.x), 6);
          expect(place.y).toBeCloseTo(Math.round(place.y), 6);
        }
      }
    }
  });

  it("should stay finite for a point too far away to count its device pixels", () => {
    expect(worldToDevice({ x: 0, y: 0, zoom: ZOOM_MAX }, 3, { x: Number.MAX_VALUE, y: -Number.MAX_VALUE })).toEqual({ x: Number.MAX_VALUE, y: -Number.MAX_VALUE });
    expect(worldToDevice({ x: 0, y: 0, zoom: 1 }, 1, { x: Number.NaN, y: 5 })).toEqual({ x: 0, y: 5 });
  });
});

describe("deviceToWorld", () => {
  it("should find the camera's own position under the viewport's top left corner", () => {
    for (const camera of CAMERAS) {
      for (const pixelRatio of RATIOS) {
        expect(deviceToWorld(camera, pixelRatio, { x: 0, y: 0 })).toEqual({ x: camera.x, y: camera.y });
      }
    }
  });

  it("should count a device pixel as one world unit over the zoom times the pixel ratio", () => {
    expect(deviceToWorld({ x: 10, y: 20, zoom: 2 }, 1.5, { x: 300, y: 150 })).toEqual({ x: 110, y: 70 });
    expect(deviceToWorld({ x: 0, y: 0, zoom: ZOOM_MAX }, 3, { x: 192, y: 384 })).toEqual({ x: 1, y: 2 });
  });

  it("should undo worldToDevice", () => {
    for (const camera of CAMERAS) {
      for (const pixelRatio of RATIOS) {
        for (const point of POINTS) {
          const back = deviceToWorld(camera, pixelRatio, worldToDevice(camera, pixelRatio, point));

          expect(back.x).toBeCloseTo(point.x, 6);
          expect(back.y).toBeCloseTo(point.y, 6);
        }
      }
    }
  });

  it("should be the world point under the same place counted in screen pixels", () => {
    for (const camera of CAMERAS) {
      for (const pixelRatio of RATIOS) {
        for (const point of POINTS) {
          const world = deviceToWorld(camera, pixelRatio, { x: point.x * pixelRatio, y: point.y * pixelRatio });
          const same = screenToWorld(camera, point);

          expect(world.x).toBeCloseTo(same.x, 6);
          expect(world.y).toBeCloseTo(same.y, 6);
        }
      }
    }
  });

  it("should take a pixel ratio that is not above zero for 1", () => {
    for (const pixelRatio of [0, -1, Number.NaN]) {
      expect(deviceToWorld({ x: 10, y: 20, zoom: 2 }, pixelRatio, { x: 200, y: 100 })).toEqual({ x: 110, y: 70 });
    }
  });

  it("should stay finite for a place that is not a number", () => {
    expect(deviceToWorld({ x: 3, y: 4, zoom: 1 }, 1, { x: Number.NaN, y: Number.POSITIVE_INFINITY })).toEqual({ x: 0, y: Number.MAX_VALUE });
  });
});

describe("worldToDevicePixel", () => {
  it("should leave a point that shows on the corner of a device pixel there", () => {
    expect(worldToDevicePixel({ x: 10, y: 20, zoom: 2 }, 1.5, { x: 110, y: 70 })).toEqual({ x: 300, y: 150 });
  });

  it("should take a point to the nearest corner of a device pixel", () => {
    expect(worldToDevicePixel({ x: 0, y: 0, zoom: 1 }, 1, { x: 10.4, y: 10.6 })).toEqual({ x: 10, y: 11 });
    expect(worldToDevicePixel({ x: 0, y: 0, zoom: 1 }, 2, { x: 10.2, y: 10.3 })).toEqual({ x: 20, y: 21 });
    expect(worldToDevicePixel({ x: 0.3, y: 0.3, zoom: 0.75 }, 1.25, { x: -7, y: 400 })).toEqual({ x: -7, y: 375 });
  });

  it("should take a point halfway between two corners to the one further right and further down", () => {
    expect(worldToDevicePixel({ x: 0, y: 0, zoom: 1 }, 1, { x: 2.5, y: 3.5 })).toEqual({ x: 3, y: 4 });
    expect(worldToDevicePixel({ x: 0, y: 0, zoom: 1 }, 1, { x: -2.5, y: -3.5 })).toEqual({ x: -2, y: -3 });
  });

  it("should give the plain zero for a point just before the viewport's top left corner", () => {
    const place = worldToDevicePixel({ x: 0, y: 0, zoom: 1 }, 1, { x: -0.2, y: -0.4 });

    expect(Object.is(place.x, 0)).toBe(true);
    expect(Object.is(place.y, 0)).toBe(true);
  });

  it("should be within half a device pixel of where the point shows", () => {
    for (const camera of CAMERAS) {
      for (const pixelRatio of RATIOS) {
        for (const point of POINTS) {
          const exact = worldToDevice(camera, pixelRatio, point);
          const whole = worldToDevicePixel(camera, pixelRatio, point);

          expect(Number.isInteger(whole.x)).toBe(true);
          expect(Number.isInteger(whole.y)).toBe(true);
          expect(Math.abs(whole.x - exact.x)).toBeLessThanOrEqual(0.5);
          expect(Math.abs(whole.y - exact.y)).toBeLessThanOrEqual(0.5);
        }
      }
    }
  });

  it("should be the world point less the snapped camera, times its zoom and the pixel ratio, rounded", () => {
    for (const start of CAMERAS) {
      for (const pixelRatio of RATIOS) {
        const camera = snapCamera(start, pixelRatio);

        for (const point of POINTS) {
          expect(worldToDevicePixel(camera, pixelRatio, point)).toEqual({
            x: Math.round((point.x - camera.x) * (camera.zoom * pixelRatio)) + 0,
            y: Math.round((point.y - camera.y) * (camera.zoom * pixelRatio)) + 0,
          });
        }
      }
    }
  });

  it("should not stop at the largest zoom on a dense display", () => {
    expect(worldToDevicePixel({ x: 0, y: 0, zoom: ZOOM_MAX }, 3, { x: 1.001, y: 2.004 })).toEqual({ x: 192, y: 385 });
  });
});

describe("worldToDevicePixelRect", () => {
  it("should leave a rectangle whose edges show on the edges of device pixels as it shows", () => {
    expect(worldToDevicePixelRect({ x: -16, y: -16, zoom: 2 }, 1.5, { x: 0, y: 0, width: 640, height: 448 })).toEqual({ x: 48, y: 48, width: 1920, height: 1344 });
  });

  it("should put each edge on the nearest edge of a device pixel", () => {
    expect(worldToDevicePixelRect({ x: 0, y: 0, zoom: 1 }, 1, { x: 10.4, y: 10.6, width: 5.3, height: 5.3 })).toEqual({ x: 10, y: 11, width: 6, height: 5 });
  });

  it("should take the width and the height from the edges, not round them on their own", () => {
    const rect = worldToDevicePixelRect({ x: 0, y: 0, zoom: 1 }, 1, { x: 0.4, y: 0.6, width: 1.2, height: 0.8 });

    expect(rect).toEqual({ x: 0, y: 1, width: 2, height: 0 });
  });

  it("should keep two rectangles that share an edge in the world sharing it in device pixels", () => {
    for (const camera of CAMERAS) {
      for (const pixelRatio of RATIOS) {
        const first = worldToDevicePixelRect(camera, pixelRatio, { x: 3.3, y: -7.1, width: 10.37, height: 20.91 });
        const beside = worldToDevicePixelRect(camera, pixelRatio, { x: 13.67, y: -7.1, width: 4.4, height: 20.91 });
        const below = worldToDevicePixelRect(camera, pixelRatio, { x: 3.3, y: 13.81, width: 10.37, height: 2.2 });

        expect(beside.x).toBe(first.x + first.width);
        expect(below.y).toBe(first.y + first.height);
        expect(beside.y).toBe(first.y);
        expect(below.x).toBe(first.x);
      }
    }
  });

  it("should tell a rectangle given from its far side from its near one", () => {
    const camera: ICamera = { x: 0.3, y: -0.2, zoom: 1.5 };

    expect(worldToDevicePixelRect(camera, 2, { x: 300, y: 200, width: -120, height: -60 })).toEqual(worldToDevicePixelRect(camera, 2, { x: 180, y: 140, width: 120, height: 60 }));
    expect(worldToDevicePixelRect(camera, 2, { x: 300, y: 200, width: -120, height: -60 })).toEqual({ x: 539, y: 421, width: 360, height: 180 });
  });

  it("should give a rectangle with no size none, at the corner its place goes to", () => {
    expect(worldToDevicePixelRect({ x: 0, y: 0, zoom: 2 }, 1, { x: 100.3, y: 100.2, width: 0, height: 0 })).toEqual({ x: 201, y: 200, width: 0, height: 0 });
  });

  it("should be made of whole numbers, with its corners where worldToDevicePixel puts them", () => {
    for (const camera of CAMERAS) {
      for (const pixelRatio of RATIOS) {
        for (const rect of RECTS) {
          const pixels = worldToDevicePixelRect(camera, pixelRatio, rect);
          const near = worldToDevicePixel(camera, pixelRatio, { x: Math.min(rect.x, rect.x + rect.width), y: Math.min(rect.y, rect.y + rect.height) });
          const far = worldToDevicePixel(camera, pixelRatio, { x: Math.max(rect.x, rect.x + rect.width), y: Math.max(rect.y, rect.y + rect.height) });

          expect(Object.values(pixels).every(Number.isInteger)).toBe(true);
          expect(pixels).toEqual({ x: near.x, y: near.y, width: far.x - near.x, height: far.y - near.y });
          expect(pixels.width).toBeGreaterThanOrEqual(0);
          expect(pixels.height).toBeGreaterThanOrEqual(0);
        }
      }
    }
  });

  it("should stay finite for a rectangle too large to count its device pixels", () => {
    const rect = worldToDevicePixelRect({ x: 0, y: 0, zoom: ZOOM_MAX }, 3, { x: -Number.MAX_VALUE, y: 0, width: Number.POSITIVE_INFINITY, height: Number.NaN });

    expect(rect).toEqual({ x: -Number.MAX_VALUE, y: 0, width: Number.MAX_VALUE, height: 0 });
  });
});
