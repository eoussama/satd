import type { ICamera, ISize } from "@satd/viewport";

import type { IPlacement } from "../../src/types/view.type.ts";

import { invariant, isDefined } from "@eoussama/core";
import { snapCamera, toClipMatrix, worldToScreen } from "@satd/viewport";
import { describe, expect, it } from "vitest";

import { placeLayer, toWholeScale } from "../../src/helpers/placement.helper.ts";



/**
 * @description
 * A viewport of 480 by 270 screen pixels
 */
const VIEWPORT: ISize = { width: 480, height: 270 };

/**
 * @description
 * Place a screen of 96 by 64 pixels that covers as many world units from the origin of the world,
 * on a canvas of the size of the viewport times a ratio
 *
 * @param camera - The camera
 * @param ratio - How many device pixels a screen pixel takes, which is 1 if not given
 * @returns Where the screen lands
 */
function place(camera: ICamera, ratio: number = 1): IPlacement {
  const placement = placeLayer(toClipMatrix(camera, VIEWPORT), { x: 0, y: 0, width: 96, height: 64 }, 96, 64, VIEWPORT.width * ratio, VIEWPORT.height * ratio);

  invariant(isDefined(placement), "the screen shows on the canvas");

  return placement;
}

describe("toWholeScale", () => {
  it("should keep a whole number of device pixels for each pixel of a screen", () => {
    for (const scale of [1, 2, 3, 4, 16, 64, 192]) {
      expect(toWholeScale(scale)).toBe(scale);
    }
  });

  it("should bring a scale that lies within a hair of a whole number onto it", () => {
    expect(toWholeScale(4.000_000_000_000_001)).toBe(4);
    expect(toWholeScale(3.999_999_5)).toBe(4);
    expect(toWholeScale(1.000_000_9)).toBe(1);
  });

  it("should keep a whole number of pixels of a screen for each device pixel", () => {
    expect(toWholeScale(0.5)).toBe(0.5);
    expect(toWholeScale(0.25)).toBe(0.25);
    expect(toWholeScale(0.05)).toBe(1 / 20);
    expect(toWholeScale(1 / 3)).toBe(1 / 3);
    expect(toWholeScale(0.250_000_01)).toBe(0.25);
  });

  it("should give nothing for a scale that lies near no whole number either way", () => {
    for (const scale of [1.5, 0.75, 2.37, 0.3, 3.99, 4.01, 0.49, 0.51, 1.000_01]) {
      expect(toWholeScale(scale)).toBeNull();
    }
  });

  it("should give nothing for a scale so large that its pixels cannot be counted", () => {
    expect(toWholeScale(1_000_000.5)).toBeNull();
  });
});

describe("placeLayer", () => {
  it("should put a screen where the camera shows its rectangle, a device pixel for each of its pixels at 100%", () => {
    expect(place({ x: -20, y: -10, zoom: 1 })).toEqual({ origin: { x: 20, y: 10 }, scale: { x: 1, y: 1 }, bounds: { left: 20, top: 10, right: 116, bottom: 74 } });
  });

  it("should put it where worldToScreen of the camera puts its corner", () => {
    const camera = { x: -37.25, y: 12.5, zoom: 1.6 };
    const corner = worldToScreen(camera, { x: 0, y: 0 });
    const { origin } = place(camera);

    expect(origin.x).toBeCloseTo(corner.x, 9);
    expect(origin.y).toBeCloseTo(corner.y, 9);
  });

  it("should give each pixel of the screen as many device pixels as the zoom and the display say", () => {
    expect(place({ x: 0, y: 0, zoom: 4 }).scale).toEqual({ x: 4, y: 4 });
    expect(place({ x: 0, y: 0, zoom: 4 }, 2).scale).toEqual({ x: 8, y: 8 });
    expect(place({ x: 0, y: 0, zoom: 0.5 }).scale).toEqual({ x: 0.5, y: 0.5 });
  });

  it("should move the screen onto the nearest device pixel at a whole zoom, by half a device pixel at most", () => {
    // The camera puts the screen 40.4 device pixels left of the canvas and 21.2 above it.
    expect(place({ x: 10.1, y: 5.3, zoom: 4 }).origin).toEqual({ x: -40, y: -21 });
    expect(place({ x: 10.13, y: 5.38, zoom: 4 }).origin).toEqual({ x: -41, y: -22 });
  });

  it("should move it onto the nearest device pixel where a device pixel takes a whole number of its pixels", () => {
    expect(place({ x: -11.3, y: -7.7, zoom: 0.5 }).origin).toEqual({ x: 6, y: 4 });
    expect(place({ x: -11.3, y: -7.7, zoom: 0.25 }).origin).toEqual({ x: 3, y: 2 });
  });

  it("should leave it where the camera puts it at a zoom that is not whole", () => {
    const { origin, scale } = place({ x: -3.3, y: -2.7, zoom: 1.5 });

    expect(origin.x).toBeCloseTo(4.95, 9);
    expect(origin.y).toBeCloseTo(4.05, 9);
    expect(scale.x).toBeCloseTo(1.5, 12);
  });

  it("should snap by the device pixels of the display, not by screen pixels", () => {
    // At 150% on a display of two device pixels a screen pixel, a pixel of the screen takes 3 device pixels.
    const { origin, scale } = place({ x: -3.3, y: -2.7, zoom: 1.5 }, 2);

    expect(scale).toEqual({ x: 3, y: 3 });
    expect(origin).toEqual({ x: 10, y: 8 });
  });

  it("should agree with a camera that is snapped beforehand, which it leaves where it is", () => {
    const camera = snapCamera({ x: 10.1, y: 5.3, zoom: 4 }, 1);

    expect(place(camera).origin).toEqual(place({ x: 10.1, y: 5.3, zoom: 4 }).origin);
  });

  it("should move a screen that lands exactly halfway between two device pixels onto the one before it, on both axes alike", () => {
    // The camera puts the screen at 2.5 across and 1.5 down, and its corner comes back from clip space as 2.4999999999999 across.
    expect(place({ x: -2.5, y: -1.5, zoom: 1 }).origin).toEqual({ x: 2, y: 1 });
    expect(place({ x: 2.5, y: 1.5, zoom: 1 }).origin).toEqual({ x: -3, y: -2 });
    expect(place({ x: -0.625, y: -0.375, zoom: 4 }).origin).toEqual({ x: 2, y: 1 });
    expect(place({ x: -5, y: -3, zoom: 0.5 }).origin).toEqual({ x: 2, y: 1 });
    expect(place({ x: -0.625, y: -0.375, zoom: 2 }, 2).origin).toEqual({ x: 2, y: 1 });
  });

  it("should move it the same way from every camera that puts it halfway, whatever comes back from clip space", () => {
    const splits: Array<string> = [];

    for (const viewport of [{ width: 480, height: 270 }, { width: 1366, height: 768 }, { width: 333, height: 777 }, { width: 1001, height: 499 }]) {
      for (const [zoom, ratio] of [[1, 1], [4, 1], [1, 2], [8, 3], [0.5, 1], [0.25, 2]] as const) {
        for (let pixel = -300; pixel <= 300; pixel += 7) {
          // Halfway between a device pixel and the next one, on both axes, as a camera can hold it exactly.
          const camera = { x: -(pixel + 0.5) / (zoom * ratio), y: -(pixel + 0.5) / (zoom * ratio), zoom };
          const placement = placeLayer(toClipMatrix(camera, viewport), { x: 0, y: 0, width: 96, height: 64 }, 96, 64, viewport.width * ratio, viewport.height * ratio);

          if (isDefined(placement) && (placement.origin.x !== pixel || placement.origin.y !== pixel)) {
            splits.push(`${viewport.width} by ${viewport.height} at ${zoom} times ${ratio}: ${pixel + 0.5} lands on ${placement.origin.x} and ${placement.origin.y}`);
          }
        }
      }
    }

    expect(splits).toEqual([]);
  });

  it("should put a screen that lands halfway where a camera that is snapped beforehand puts it", () => {
    for (const camera of [{ x: -2.5, y: -1.5, zoom: 1 }, { x: 2.5, y: 1.5, zoom: 1 }, { x: 10.125, y: -5.375, zoom: 4 }, { x: -7, y: 9, zoom: 0.5 }]) {
      expect(place(camera).origin).toEqual(place(snapCamera(camera, 1)).origin);
      expect(place(camera, 2).origin).toEqual(place(snapCamera(camera, 2), 2).origin);
    }
  });

  it("should move a screen that lies between the device pixels of the world by its own corner, which a camera that is snapped beforehand can leave a device pixel further", () => {
    // At 25% a world unit is a quarter of a device pixel. A camera at 1 puts the corner of a screen at 3 halfway,
    // and the camera at 0 that snapping makes of it puts that corner three quarters of a device pixel in.
    const camera = { x: 1, y: 1, zoom: 0.25 };
    const rect = { x: 3, y: 3, width: 96, height: 64 };

    expect(snapCamera(camera, 1)).toEqual({ x: 0, y: 0, zoom: 0.25 });
    expect(placeLayer(toClipMatrix(camera, VIEWPORT), rect, 96, 64, 480, 270)?.origin).toEqual({ x: 0, y: 0 });
    expect(placeLayer(toClipMatrix(snapCamera(camera, 1), VIEWPORT), rect, 96, 64, 480, 270)?.origin).toEqual({ x: 1, y: 1 });
  });

  it("should take a corner within a hair of halfway for halfway, and one further from it for what it is", () => {
    // At 100% the corner of the screen is where the camera is not: 2.5 and a billionth, then 2.5 and a thousandth.
    expect(place({ x: -2.500_000_001, y: -2.499_999_999, zoom: 1 }).origin).toEqual({ x: 2, y: 2 });
    expect(place({ x: -2.501, y: -2.499, zoom: 1 }).origin).toEqual({ x: 3, y: 2 });
  });

  it("should give a whole device pixel that is zero as zero, from either side of it", () => {
    expect(Object.is(place({ x: -0.2, y: 0.2, zoom: 1 }).origin.x, 0)).toBe(true);
    expect(Object.is(place({ x: -0.2, y: 0.2, zoom: 1 }).origin.y, 0)).toBe(true);
  });

  it("should take each axis on its own when a rectangle of another shape stretches the screen", () => {
    const placement = placeLayer(toClipMatrix({ x: 0, y: 0, zoom: 1 }, VIEWPORT), { x: 10.4, y: 20.4, width: 192, height: 16 }, 96, 64, 480, 270);

    // Two device pixels a pixel across, snapped. A quarter of one down, snapped too.
    expect(placement?.scale).toEqual({ x: 2, y: 0.25 });
    expect(placement?.origin).toEqual({ x: 10, y: 20 });
  });

  it("should take a rectangle that is told from its opposite corner as the same area, not mirrored", () => {
    const matrix = toClipMatrix({ x: -20, y: -10, zoom: 2 }, VIEWPORT);

    expect(placeLayer(matrix, { x: 96, y: 64, width: -96, height: -64 }, 96, 64, 480, 270)).toEqual(placeLayer(matrix, { x: 0, y: 0, width: 96, height: 64 }, 96, 64, 480, 270));
  });

  it("should cut the device pixels it draws off at the edges of the canvas", () => {
    expect(place({ x: 10.1, y: 5.3, zoom: 4 }).bounds).toEqual({ left: 0, top: 0, right: 344, bottom: 235 });
    expect(place({ x: 0, y: 0, zoom: 16 }).bounds).toEqual({ left: 0, top: 0, right: 480, bottom: 270 });
  });

  it("should draw the device pixels a screen covers only a part of, when it is not snapped", () => {
    const { bounds } = place({ x: -3.3, y: -2.7, zoom: 1.5 });

    // The screen runs from 4.95 to 148.95 across and from 4.05 to 100.05 down.
    expect(bounds).toEqual({ left: 4, top: 4, right: 149, bottom: 101 });
  });

  it("should give nothing for a screen that lies wholly off the canvas", () => {
    const matrix = toClipMatrix({ x: 0, y: 0, zoom: 1 }, VIEWPORT);

    for (const rect of [{ x: 480, y: 0, width: 96, height: 64 }, { x: -96, y: 0, width: 96, height: 64 }, { x: 0, y: 270, width: 96, height: 64 }, { x: 0, y: -64, width: 96, height: 64 }, { x: 5000, y: 5000, width: 96, height: 64 }]) {
      expect(placeLayer(matrix, rect, 96, 64, 480, 270)).toBeNull();
    }
  });

  it("should give nothing for a rectangle with no width or no height, or one that is not made of finite numbers", () => {
    const matrix = toClipMatrix({ x: 0, y: 0, zoom: 1 }, VIEWPORT);

    for (const rect of [{ x: 0, y: 0, width: 0, height: 64 }, { x: 0, y: 0, width: 96, height: 0 }, { x: Number.NaN, y: 0, width: 96, height: 64 }, { x: 0, y: 0, width: 96, height: Number.POSITIVE_INFINITY }]) {
      expect(placeLayer(matrix, rect, 96, 64, 480, 270)).toBeNull();
    }
  });

  it("should give nothing on a viewport or a canvas with no size", () => {
    const rect = { x: 0, y: 0, width: 96, height: 64 };

    expect(placeLayer(toClipMatrix({ x: 0, y: 0, zoom: 1 }, { width: 0, height: 0 }), rect, 96, 64, 480, 270)).toBeNull();
    expect(placeLayer(toClipMatrix({ x: 0, y: 0, zoom: 1 }, VIEWPORT), rect, 96, 64, 0, 0)).toBeNull();
  });

  it("should place the far corner of a screen that is much larger than the canvas, at the largest zoom", () => {
    const placement = placeLayer(toClipMatrix({ x: 1915.3, y: 1077.1, zoom: 64 }, VIEWPORT), { x: 0, y: 0, width: 1920, height: 1080 }, 1920, 1080, 480, 270);

    expect(placement).toEqual({ origin: { x: -122_579, y: -68_934 }, scale: { x: 64, y: 64 }, bounds: { left: 0, top: 0, right: 301, bottom: 186 } });
  });
});
