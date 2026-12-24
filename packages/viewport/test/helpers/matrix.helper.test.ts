import type { ICamera } from "../../src/types/camera.type.ts";
import type { TMatrix3 } from "../../src/types/matrix.type.ts";
import type { IPoint } from "../../src/types/point.type.ts";
import type { ISize } from "../../src/types/size.type.ts";

import { describe, expect, it } from "vitest";

import { ZOOM_MAX, ZOOM_MIN } from "../../src/consts/zoom.const.ts";
import { toClipMatrix } from "../../src/helpers/matrix.helper.ts";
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
 * Multiply a matrix by a point as the column (x, y, 1), the way a shader does with a matrix told column after column
 *
 * @param matrix - The matrix, nine numbers column after column
 * @param point - The point to multiply it by
 * @returns The three numbers of the product, of which the last is 1 for a matrix that only scales and moves
 */
function transform(matrix: TMatrix3, point: IPoint): readonly [number, number, number] {
  return [
    matrix[0] * point.x + matrix[3] * point.y + matrix[6],
    matrix[1] * point.x + matrix[4] * point.y + matrix[7],
    matrix[2] * point.x + matrix[5] * point.y + matrix[8],
  ];
}

describe("toClipMatrix", () => {
  it("should hold the scale on its diagonal and what a point is moved by in its third column", () => {
    expect(toClipMatrix({ x: 0, y: 0, zoom: 1 }, { width: 200, height: 100 })).toEqual([0.01, 0, 0, 0, -0.02, 0, -1, 1, 1]);
    expect(toClipMatrix({ x: 50, y: 25, zoom: 2 }, { width: 400, height: 200 })).toEqual([0.01, 0, 0, 0, -0.02, 0, -1.5, 1.5, 1]);
  });

  it("should end each column with what leaves a point a point: 0, 0 and 1", () => {
    for (const camera of CAMERAS) {
      for (const viewport of VIEWPORTS) {
        const matrix = toClipMatrix(camera, viewport);

        expect([matrix[2], matrix[5], matrix[8]]).toEqual([0, 0, 1]);
        expect([matrix[1], matrix[3]]).toEqual([0, 0]);
      }
    }
  });

  it("should take the corners of the view to the corners of clip space, with y flipped", () => {
    for (const camera of CAMERAS) {
      for (const viewport of VIEWPORTS) {
        const matrix = toClipMatrix(camera, viewport);
        const topLeft = transform(matrix, screenToWorld(camera, { x: 0, y: 0 }));
        const bottomRight = transform(matrix, screenToWorld(camera, { x: viewport.width, y: viewport.height }));
        const center = transform(matrix, screenToWorld(camera, { x: viewport.width / 2, y: viewport.height / 2 }));

        expect(topLeft[0]).toBeCloseTo(-1, 8);
        expect(topLeft[1]).toBeCloseTo(1, 8);
        expect(bottomRight[0]).toBeCloseTo(1, 8);
        expect(bottomRight[1]).toBeCloseTo(-1, 8);
        expect(center[0]).toBeCloseTo(0, 8);
        expect(center[1]).toBeCloseTo(0, 8);
      }
    }
  });

  it("should put a world point where worldToScreen puts it", () => {
    for (const camera of CAMERAS) {
      for (const viewport of VIEWPORTS) {
        for (const place of [{ x: 0, y: 0 }, { x: 123.4, y: 567.8 }, { x: -250, y: 3000 }, { x: 1919.5, y: 0.25 }]) {
          const point = screenToWorld(camera, place);
          const screen = worldToScreen(camera, point);
          const [x, y, w] = transform(toClipMatrix(camera, viewport), point);

          expect(x).toBeCloseTo(screen.x / viewport.width * 2 - 1, 8);
          expect(y).toBeCloseTo(1 - screen.y / viewport.height * 2, 8);
          expect(w).toBe(1);
        }
      }
    }
  });

  it("should put what is further down in the world further down in clip space", () => {
    const matrix = toClipMatrix({ x: 0, y: 0, zoom: 1 }, { width: 200, height: 100 });

    expect(transform(matrix, { x: 0, y: 75 })[1]).toBeLessThan(transform(matrix, { x: 0, y: 25 })[1]);
    expect(transform(matrix, { x: 150, y: 0 })[0]).toBeGreaterThan(transform(matrix, { x: 50, y: 0 })[0]);
  });

  it("should read a zoom outside the limits as the nearer limit", () => {
    const viewport: ISize = { width: 200, height: 100 };

    expect(toClipMatrix({ x: 5, y: 5, zoom: 0 }, viewport)).toEqual(toClipMatrix({ x: 5, y: 5, zoom: ZOOM_MIN }, viewport));
    expect(toClipMatrix({ x: 5, y: 5, zoom: 1000 }, viewport)).toEqual(toClipMatrix({ x: 5, y: 5, zoom: ZOOM_MAX }, viewport));
  });

  it("should take everything to the top left corner of clip space for a viewport with no size", () => {
    expect(toClipMatrix({ x: 50, y: 25, zoom: 2 }, { width: 0, height: 0 })).toEqual([0, 0, 0, 0, 0, 0, -1, 1, 1]);
  });

  it("should scale the one axis a viewport has when it has no size along the other", () => {
    expect(toClipMatrix({ x: 0, y: 0, zoom: 1 }, { width: 200, height: 0 })).toEqual([0.01, 0, 0, 0, 0, 0, -1, 1, 1]);
    expect(toClipMatrix({ x: 0, y: 0, zoom: 1 }, { width: 0, height: 100 })).toEqual([0, 0, 0, 0, -0.02, 0, -1, 1, 1]);
  });

  it("should fill the nine 32-bit floats a renderer uploads", () => {
    const floats = Float32Array.from(toClipMatrix({ x: 50, y: 25, zoom: 2 }, { width: 400, height: 200 }));

    expect(floats).toHaveLength(9);
    expect(floats[6]).toBe(-1.5);
    expect(floats[7]).toBe(1.5);
    expect(floats[8]).toBe(1);
  });
});
