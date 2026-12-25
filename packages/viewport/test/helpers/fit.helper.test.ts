import type { TInsetsInit } from "../../src/types/insets.type.ts";
import type { IPoint } from "../../src/types/point.type.ts";
import type { IRect } from "../../src/types/rect.type.ts";
import type { ISize } from "../../src/types/size.type.ts";

import { describe, expect, it } from "vitest";

import { ZOOM_MAX, ZOOM_MIN } from "../../src/consts/zoom.const.ts";
import { panBy } from "../../src/helpers/camera.helper.ts";
import { centerCamera, fitCamera } from "../../src/helpers/fit.helper.ts";
import { worldToScreen, worldToScreenRect } from "../../src/helpers/projection.helper.ts";



/**
 * @description
 * Viewports of the shapes a window takes: wide, tall, square and with sizes that are not whole
 */
const VIEWPORTS: ReadonlyArray<ISize> = [
  { width: 1920, height: 1080 },
  { width: 800, height: 1400 },
  { width: 1000, height: 1000 },
  { width: 1365.5, height: 767.25 },
];

/**
 * @description
 * Rectangles of the world that fit within the zoom limits in every viewport above: wide, tall and far from the origin
 */
const RECTS: ReadonlyArray<IRect> = [
  { x: 0, y: 0, width: 640, height: 448 },
  { x: -300, y: 120.5, width: 50, height: 400 },
  { x: 5000, y: -7000, width: 2400.75, height: 30 },
  { x: 12, y: 34, width: 100, height: 100 },
];

/**
 * @description
 * What can cover a viewport from its edges: rulers along the top and the left, one edge alone,
 * all four edges by different amounts, and amounts that are not whole
 */
const INSETS: ReadonlyArray<TInsetsInit> = [
  { top: 20, left: 20 },
  { right: 240 },
  { top: 10, right: 30, bottom: 50, left: 70 },
  { top: 0.5, bottom: 33.25, left: 12.75 },
];

/**
 * @description
 * Make a source of numbers that gives the same ones on every run
 *
 * @param seed - Where the sequence starts
 * @returns A function that gives the next number of the sequence, from 0 up to 1
 */
function createSource(seed: number): () => number {
  let state = seed;

  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;

    return state / 2 ** 32;
  };
}

describe("centerCamera", () => {
  it("should put the camera half a viewport before the point, in world units", () => {
    expect(centerCamera({ x: 320, y: 224 }, 2, { width: 1280, height: 896 })).toEqual({ x: 0, y: 0, zoom: 2 });
    expect(centerCamera({ x: 0, y: 0 }, 0.5, { width: 800, height: 600 })).toEqual({ x: -800, y: -600, zoom: 0.5 });
  });

  it("should show the point at the center of the viewport", () => {
    const points: ReadonlyArray<IPoint> = [{ x: 0, y: 0 }, { x: 320, y: 224 }, { x: -1234.5, y: 98765.4321 }];

    for (const viewport of VIEWPORTS) {
      for (const point of points) {
        for (const zoom of [ZOOM_MIN, 0.3, 1, 2.5, ZOOM_MAX]) {
          const screen = worldToScreen(centerCamera(point, zoom, viewport), point);

          expect(screen.x).toBeCloseTo(viewport.width / 2, 6);
          expect(screen.y).toBeCloseTo(viewport.height / 2, 6);
        }
      }
    }
  });

  it("should stop the zoom at its limits", () => {
    expect(centerCamera({ x: 0, y: 0 }, 0, { width: 100, height: 50 })).toEqual({ x: -1000, y: -500, zoom: ZOOM_MIN });
    expect(centerCamera({ x: 0, y: 0 }, 1000, { width: 128, height: 64 })).toEqual({ x: -1, y: -0.5, zoom: ZOOM_MAX });
  });

  it("should take a zoom that is not a number for 100%", () => {
    expect(centerCamera({ x: 0, y: 0 }, Number.NaN, { width: 100, height: 50 })).toEqual({ x: -50, y: -25, zoom: 1 });
  });

  it("should put the camera on the point itself in a viewport with no size", () => {
    expect(centerCamera({ x: 12.5, y: -7 }, 3, { width: 0, height: 0 })).toEqual({ x: 12.5, y: -7, zoom: 3 });
  });
});

describe("fitCamera", () => {
  it("should fill a viewport of the rectangle's own shape", () => {
    expect(fitCamera({ x: 0, y: 0, width: 640, height: 448 }, { width: 1280, height: 896 })).toEqual({ x: 0, y: 0, zoom: 2 });
  });

  it("should fit the height in a viewport that is wider, and center the width", () => {
    expect(fitCamera({ x: 0, y: 0, width: 640, height: 448 }, { width: 1920, height: 896 })).toEqual({ x: -160, y: 0, zoom: 2 });
  });

  it("should fit the width in a viewport that is taller, and center the height", () => {
    expect(fitCamera({ x: 0, y: 0, width: 640, height: 448 }, { width: 1280, height: 1296 })).toEqual({ x: 0, y: -100, zoom: 2 });
  });

  it("should keep the padding free on every side", () => {
    const camera = fitCamera({ x: 0, y: 0, width: 640, height: 448 }, { width: 1344, height: 960 }, 32);

    expect(camera).toEqual({ x: -16, y: -16, zoom: 2 });
    expect(worldToScreenRect(camera, { x: 0, y: 0, width: 640, height: 448 })).toEqual({ x: 32, y: 32, width: 1280, height: 896 });
  });

  it("should show the rectangle whole, as large as it goes, at the center of the viewport", () => {
    for (const viewport of VIEWPORTS) {
      for (const rect of RECTS) {
        for (const padding of [0, 16, 100.5]) {
          const screen = worldToScreenRect(fitCamera(rect, viewport, padding), rect);
          const free = Math.min(screen.x - padding, screen.y - padding);

          expect(screen.x).toBeGreaterThanOrEqual(padding - 1e-6);
          expect(screen.y).toBeGreaterThanOrEqual(padding - 1e-6);
          expect(screen.x + screen.width).toBeLessThanOrEqual(viewport.width - padding + 1e-6);
          expect(screen.y + screen.height).toBeLessThanOrEqual(viewport.height - padding + 1e-6);
          expect(free).toBeCloseTo(0, 6);
          expect(screen.x + screen.width / 2).toBeCloseTo(viewport.width / 2, 6);
          expect(screen.y + screen.height / 2).toBeCloseTo(viewport.height / 2, 6);
        }
      }
    }
  });

  it("should leave no padding when given none", () => {
    for (const viewport of VIEWPORTS) {
      for (const rect of RECTS) {
        expect(fitCamera(rect, viewport)).toEqual(fitCamera(rect, viewport, 0));
      }
    }
  });

  it("should fit a rectangle told from its opposite corner as the same area", () => {
    for (const viewport of VIEWPORTS) {
      for (const rect of RECTS) {
        const opposite: IRect = { x: rect.x + rect.width, y: rect.y + rect.height, width: -rect.width, height: -rect.height };
        const camera = fitCamera(rect, viewport, 16);
        const flipped = fitCamera(opposite, viewport, 16);

        expect(flipped.x).toBeCloseTo(camera.x, 9);
        expect(flipped.y).toBeCloseTo(camera.y, 9);
        expect(flipped.zoom).toBeCloseTo(camera.zoom, 12);
      }
    }
  });

  it("should center a rectangle too large to show whole at the smallest zoom", () => {
    const camera = fitCamera({ x: 0, y: 0, width: 1e6, height: 1e6 }, { width: 1000, height: 500 });

    expect(camera).toEqual({ x: 490_000, y: 495_000, zoom: ZOOM_MIN });
  });

  it("should center a rectangle too small to fill the viewport at the largest zoom", () => {
    const camera = fitCamera({ x: 10, y: 10, width: 0.5, height: 0.25 }, { width: 1280, height: 640 });

    expect(camera).toEqual({ x: 0.25, y: 5.125, zoom: ZOOM_MAX });
  });

  it("should fit a rectangle with no width by its height, and one with no height by its width", () => {
    expect(fitCamera({ x: 100, y: 0, width: 0, height: 448 }, { width: 1280, height: 896 })).toEqual({ x: -220, y: 0, zoom: 2 });
    expect(fitCamera({ x: 0, y: 100, width: 640, height: 0 }, { width: 1280, height: 896 })).toEqual({ x: 0, y: -124, zoom: 2 });
  });

  it("should center a rectangle with no size at the largest zoom", () => {
    expect(fitCamera({ x: 10, y: 20, width: 0, height: 0 }, { width: 1280, height: 640 })).toEqual({ x: 0, y: 15, zoom: ZOOM_MAX });
  });

  it("should center the rectangle at the smallest zoom when the padding leaves it no room", () => {
    const rect: IRect = { x: 0, y: 0, width: 640, height: 448 };

    expect(fitCamera(rect, { width: 1000, height: 500 }, 250)).toEqual({ x: -9680, y: -4776, zoom: ZOOM_MIN });
    expect(fitCamera(rect, { width: 1000, height: 500 }, 9999)).toEqual({ x: -9680, y: -4776, zoom: ZOOM_MIN });
  });

  it("should put the camera on the center of the rectangle in a viewport with no size", () => {
    expect(fitCamera({ x: 0, y: 0, width: 640, height: 448 }, { width: 0, height: 0 })).toEqual({ x: 320, y: 224, zoom: ZOOM_MIN });
    expect(fitCamera({ x: 0, y: 0, width: 0, height: 0 }, { width: 0, height: 0 })).toEqual({ x: 0, y: 0, zoom: ZOOM_MAX });
  });

  it("should let the rectangle run past the edges for a padding below zero", () => {
    const camera = fitCamera({ x: 0, y: 0, width: 640, height: 448 }, { width: 1216, height: 832 }, -32);

    expect(camera).toEqual({ x: 16, y: 16, zoom: 2 });
  });

  describe("in a viewport that is covered from some of its edges", () => {
    it("should fit the rectangle to what rulers along the top and the left leave, and keep it clear of them", () => {
      const camera = fitCamera({ x: 0, y: 0, width: 640, height: 448 }, { width: 1364, height: 980 }, 32, { top: 20, left: 20 });

      expect(camera).toEqual({ x: -26, y: -26, zoom: 2 });
      expect(worldToScreenRect(camera, { x: 0, y: 0, width: 640, height: 448 })).toEqual({ x: 52, y: 52, width: 1280, height: 896 });
    });

    it("should take what covers each of the four edges off its own side", () => {
      const camera = fitCamera({ x: 0, y: 0, width: 640, height: 448 }, { width: 1444, height: 1020 }, 32, { top: 10, right: 30, bottom: 50, left: 70 });

      expect(camera).toEqual({ x: -51, y: -21, zoom: 2 });
      expect(worldToScreenRect(camera, { x: 0, y: 0, width: 640, height: 448 })).toEqual({ x: 102, y: 42, width: 1280, height: 896 });
    });

    it("should show the rectangle whole, as large as it goes, at the center of what is left", () => {
      for (const viewport of VIEWPORTS) {
        for (const rect of RECTS) {
          for (const insets of INSETS) {
            for (const padding of [0, 16, 100.5]) {
              const { top = 0, right = 0, bottom = 0, left = 0 } = insets;
              const screen = worldToScreenRect(fitCamera(rect, viewport, padding, insets), rect);
              const free = Math.min(screen.x - left - padding, screen.y - top - padding);

              expect(screen.x).toBeGreaterThanOrEqual(left + padding - 1e-6);
              expect(screen.y).toBeGreaterThanOrEqual(top + padding - 1e-6);
              expect(screen.x + screen.width).toBeLessThanOrEqual(viewport.width - right - padding + 1e-6);
              expect(screen.y + screen.height).toBeLessThanOrEqual(viewport.height - bottom - padding + 1e-6);
              expect(free).toBeCloseTo(0, 6);
              expect(screen.x + screen.width / 2).toBeCloseTo((left + viewport.width - right) / 2, 6);
              expect(screen.y + screen.height / 2).toBeCloseTo((top + viewport.height - bottom) / 2, 6);
            }
          }
        }
      }
    });

    it("should be the camera that fits what is left of the viewport, moved out from under what covers the left and the top", () => {
      for (const viewport of VIEWPORTS) {
        for (const rect of RECTS) {
          for (const insets of INSETS) {
            const { top = 0, right = 0, bottom = 0, left = 0 } = insets;
            const room: ISize = { width: viewport.width - left - right, height: viewport.height - top - bottom };

            expect(fitCamera(rect, viewport, 16, insets)).toEqual(panBy(fitCamera(rect, room, 16), { x: left, y: top }));
          }
        }
      }
    });

    it("should fit the whole viewport when nothing covers it", () => {
      for (const viewport of VIEWPORTS) {
        for (const rect of RECTS) {
          expect(fitCamera(rect, viewport, 16, {})).toEqual(fitCamera(rect, viewport, 16));
          expect(fitCamera(rect, viewport, 16, { top: 0, right: 0, bottom: 0, left: 0 })).toEqual(fitCamera(rect, viewport, 16));
        }
      }
    });

    it("should take an edge that is left out, or is not a number, as not covered", () => {
      const rect: IRect = { x: 0, y: 0, width: 640, height: 448 };
      const viewport: ISize = { width: 1364, height: 980 };

      expect(fitCamera(rect, viewport, 32, { left: 20 })).toEqual(fitCamera(rect, viewport, 32, { top: 0, right: 0, bottom: 0, left: 20 }));
      expect(fitCamera(rect, viewport, 32, { top: Number.NaN, right: Number.NaN, bottom: Number.NaN, left: Number.NaN })).toEqual(fitCamera(rect, viewport, 32));
    });

    it("should uncover the viewport past an edge for an inset below zero", () => {
      const camera = fitCamera({ x: 0, y: 0, width: 640, height: 448 }, { width: 1260, height: 876 }, 0, { top: -20, left: -20 });

      expect(camera).toEqual({ x: 10, y: 10, zoom: 2 });
    });

    it("should center the rectangle at the smallest zoom, where the insets of the left and the top end, when they cover the viewport whole", () => {
      const rect: IRect = { x: 0, y: 0, width: 640, height: 448 };
      const camera = fitCamera(rect, { width: 100, height: 100 }, 0, { left: 80, right: 80, top: 100 });
      const screen = worldToScreenRect(camera, rect);

      expect(camera.zoom).toBe(ZOOM_MIN);
      expect(screen.x + screen.width / 2).toBeCloseTo(80, 9);
      expect(screen.y + screen.height / 2).toBeCloseTo(100, 9);
    });

    it("should fit a viewport smaller than what covers it as one that is covered whole: nothing is left of it, and not less than nothing", () => {
      const rect: IRect = { x: 0, y: 0, width: 640, height: 448 };

      for (const viewport of [{ width: 12, height: 7.5 }, { width: 0, height: 0 }, { width: 20, height: 300 }, { width: 300, height: 19 }]) {
        const camera = fitCamera(rect, viewport, 32, { top: 20, left: 20 });

        expect(camera).toEqual(fitCamera(rect, { width: Math.max(viewport.width, 20), height: Math.max(viewport.height, 20) }, 32, { top: 20, left: 20 }));
      }

      expect(fitCamera(rect, { width: 12, height: 7.5 }, 32, { top: 20, left: 20 })).toEqual(panBy(fitCamera(rect, { width: 0, height: 0 }, 32), { x: 20, y: 20 }));
    });

    it("should be what an editor does that takes its rulers off the viewport and no more than there is, then moves the camera out from under them", () => {
      const next = createSource(0xC0FFEE);

      for (let round = 0; round < 4000; round += 1) {
        const rect: IRect = { x: next() * 4000 - 2000, y: next() * 4000 - 2000, width: next() * 3000 - 900, height: next() * 3000 - 900 };
        const viewport: ISize = { width: next() < 0.2 ? next() * 60 : next() * 3000, height: next() < 0.2 ? next() * 60 : next() * 2000 };
        const ruler = next() < 0.7 ? 20 : 0;
        const room: ISize = { width: Math.max(0, viewport.width - ruler), height: Math.max(0, viewport.height - ruler) };

        expect(fitCamera(rect, viewport, 32, { left: ruler, top: ruler })).toEqual(panBy(fitCamera(rect, room, 32), { x: ruler, y: ruler }));
      }
    });

    it("should take a viewport with a size below zero as it is given, as it does when nothing covers it", () => {
      const rect: IRect = { x: 0, y: 0, width: 640, height: 448 };

      expect(fitCamera(rect, { width: -100, height: -50 }, 0, {})).toEqual(fitCamera(rect, { width: -100, height: -50 }, 0));
      expect(fitCamera(rect, { width: -100, height: -50 }, 0, { left: 20, top: 20 })).toEqual(panBy(fitCamera(rect, { width: -120, height: -70 }, 0), { x: 20, y: 20 }));
    });
  });
});
