import type { ICamera, IInsets, IPoint, IRect, ISize, TCameraInit, TInsetsInit, TMatrix3, TPixelRatio, TWheelMode } from "../src/index.ts";

import { isObject } from "@eoussama/core";
import { describe, expect, it } from "vitest";

import * as viewport from "../src/index.ts";



/**
 * @description
 * Numbers that sit on the edges of what a number holds, where arithmetic overflows, divides by zero or stops being a number
 */
const EDGES: ReadonlyArray<number> = [
  0,
  -0,
  1,
  -1,
  0.5,
  Number.MIN_VALUE,
  -1e-320,
  1e308,
  -1e308,
  Number.MAX_VALUE,
  -Number.MAX_VALUE,
  Number.POSITIVE_INFINITY,
  Number.NEGATIVE_INFINITY,
  Number.NaN,
];

/**
 * @description
 * Every unit a wheel tells its delta in
 */
const MODES: ReadonlyArray<TWheelMode> = [viewport.EWheelMode.PIXEL, viewport.EWheelMode.LINE, viewport.EWheelMode.PAGE];

/**
 * @description
 * Compile-time check that a type is exported, which fails type checking when it is not
 *
 * @param _value - A value of the type, which is never given
 */
function expectType<T>(_value?: T): void { }

/**
 * @description
 * Freeze a value and everything it holds, so that changing any of it throws
 *
 * @param value - The value to freeze
 * @returns The same value, frozen
 */
function freeze<T>(value: T): T {
  if (isObject(value) || Array.isArray(value)) {
    Object.values(value).forEach(freeze);
  }

  return Object.freeze(value);
}

/**
 * @description
 * Check that a camera is made of finite numbers and that its zoom is within the limits
 *
 * @param camera - The camera to check
 */
function expectSound(camera: ICamera): void {
  expect(Object.values(camera).every(Number.isFinite)).toBe(true);
  expect(camera.zoom).toBeGreaterThanOrEqual(viewport.ZOOM_MIN);
  expect(camera.zoom).toBeLessThanOrEqual(viewport.ZOOM_MAX);
}

/**
 * @description
 * Check that every number of a point, a rectangle or a matrix is finite
 *
 * @param numbers - What a helper returned
 */
function expectFinite(numbers: IPoint | IRect | TMatrix3): void {
  expect(Object.values(numbers).every(Number.isFinite)).toBe(true);
}

describe("the viewport", () => {
  it("should export its constants, enums and helpers, and nothing else", () => {
    expect(Object.keys(viewport).sort()).toEqual([
      "DEFAULT_CAMERA",
      "EWheelMode",
      "PINCH_ZOOM_RATE",
      "WHEEL_LINE_PIXELS",
      "WHEEL_PAGE_PIXELS",
      "WHEEL_ZOOM_MAX_STEP",
      "WHEEL_ZOOM_RATE",
      "ZOOM_MAX",
      "ZOOM_MIN",
      "ZOOM_STOPS",
      "centerCamera",
      "clampZoom",
      "createCamera",
      "deviceToWorld",
      "fitCamera",
      "isRectVisible",
      "panBy",
      "screenToWorld",
      "screenToWorldDistance",
      "screenToWorldRect",
      "snapCamera",
      "toClipMatrix",
      "toDeviceScale",
      "toFinite",
      "toNextZoomStop",
      "toPreviousZoomStop",
      "toVisibleRect",
      "toWheelPixels",
      "toZoomFactor",
      "worldToDevice",
      "worldToDevicePixel",
      "worldToDevicePixelRect",
      "worldToScreen",
      "worldToScreenDistance",
      "worldToScreenRect",
      "zoomBy",
      "zoomIn",
      "zoomOut",
      "zoomTo",
    ]);
  });

  it("should export its types", () => {
    expectType<ICamera>();
    expectType<IInsets>();
    expectType<IPoint>();
    expectType<IRect>();
    expectType<ISize>();
    expectType<TCameraInit>();
    expectType<TInsetsInit>();
    expectType<TMatrix3>();
    expectType<TPixelRatio>();
    expectType<TWheelMode>();
  });

  it("should fit the game's screen, zoom in on its corner, drag it and draw it, telling the same place every way", () => {
    const screen: IRect = { x: 0, y: 0, width: 640, height: 448 };
    const corner: IPoint = { x: 640, y: 448 };
    const size: ISize = { width: 1344, height: 960 };

    const fitted = viewport.fitCamera(screen, size, 32);
    const cursor = viewport.worldToScreen(fitted, corner);

    expect(fitted).toEqual({ x: -16, y: -16, zoom: 2 });
    expect(cursor).toEqual({ x: 1312, y: 928 });
    expect(viewport.toVisibleRect(fitted, size)).toEqual({ x: -16, y: -16, width: 672, height: 480 });

    const notch = viewport.toZoomFactor(-100, viewport.EWheelMode.PIXEL, false);
    const zoomed = [notch, notch, notch].reduce((camera, factor) => viewport.zoomBy(camera, factor, cursor), fitted);
    const under = viewport.screenToWorld(zoomed, cursor);

    expect(zoomed.zoom).toBeCloseTo(2 * Math.exp(0.6), 12);
    expect(under.x).toBeCloseTo(corner.x, 9);
    expect(under.y).toBeCloseTo(corner.y, 9);

    const dragged = viewport.panBy(zoomed, { x: -200, y: -100 });
    const moved = viewport.worldToScreen(dragged, corner);

    expect(moved.x).toBeCloseTo(cursor.x - 200, 9);
    expect(moved.y).toBeCloseTo(cursor.y - 100, 9);

    const stepped = viewport.zoomIn(dragged, moved);
    const drawn = viewport.snapCamera(stepped, 2);
    const place = viewport.worldToScreen(drawn, corner);
    const matrix = viewport.toClipMatrix(drawn, size);

    expect(stepped.zoom).toBe(4);
    expect(place.x * 2).toBeCloseTo(Math.round(place.x * 2), 9);
    expect(place.y * 2).toBeCloseTo(Math.round(place.y * 2), 9);
    expect(Math.abs(place.x - moved.x)).toBeLessThanOrEqual(0.25 + 1e-9);
    expect(Math.abs(place.y - moved.y)).toBeLessThanOrEqual(0.25 + 1e-9);
    expect(matrix[0] * corner.x + matrix[6]).toBeCloseTo(place.x / size.width * 2 - 1, 12);
    expect(matrix[4] * corner.y + matrix[7]).toBeCloseTo(1 - place.y / size.height * 2, 12);
    expect(viewport.isRectVisible(drawn, size, screen)).toBe(true);
    expect(viewport.isRectVisible(drawn, size, { x: 0, y: 0, width: 64, height: 64 })).toBe(false);

    const pixel = viewport.worldToDevicePixel(drawn, 2, corner);
    const board = viewport.worldToDevicePixelRect(drawn, 2, screen);
    const back = viewport.deviceToWorld(drawn, 2, pixel);

    expect(viewport.toDeviceScale(drawn, 2)).toBe(8);
    expect(pixel.x).toBeCloseTo(place.x * 2, 9);
    expect(pixel.y).toBeCloseTo(place.y * 2, 9);
    expect(viewport.worldToDevice(drawn, 2, corner)).toEqual(pixel);
    expect(board).toEqual({ x: pixel.x - 640 * 8, y: pixel.y - 448 * 8, width: 640 * 8, height: 448 * 8 });
    expect(back.x).toBeCloseTo(corner.x, 9);
    expect(back.y).toBeCloseTo(corner.y, 9);
  });

  it("should change nothing of what it is given", () => {
    const camera = freeze(viewport.createCamera(freeze({ x: 10.3, y: -3.6, zoom: 2 })));
    const point: IPoint = freeze({ x: 100, y: 50 });
    const rect: IRect = freeze({ x: 0, y: 0, width: 640, height: 448 });
    const size: ISize = freeze({ width: 1344, height: 960 });

    expect(viewport.screenToWorld(camera, point)).toEqual({ x: 60.3, y: 21.4 });
    expect(viewport.worldToScreen(camera, point)).toEqual({ x: 179.4, y: 107.2 });
    expect(viewport.screenToWorldRect(camera, rect)).toEqual({ x: 10.3, y: -3.6, width: 320, height: 224 });
    expect(viewport.worldToScreenRect(camera, rect)).toEqual({ x: -20.6, y: 7.2, width: 1280, height: 896 });
    expect(viewport.panBy(camera, point)).toEqual({ x: -39.7, y: -28.6, zoom: 2 });
    expect(viewport.zoomTo(camera, 4, point)).toEqual({ x: 35.3, y: 8.9, zoom: 4 });
    expect(viewport.zoomBy(camera, 0.5, point)).toEqual({ x: -39.7, y: -28.6, zoom: 1 });
    expect(viewport.zoomIn(camera, point).zoom).toBe(3);
    expect(viewport.zoomOut(camera, point).zoom).toBe(1.5);
    expect(viewport.snapCamera(camera, 1)).toEqual({ x: 10.5, y: -3.5, zoom: 2 });
    expect(viewport.toDeviceScale(camera, 1.5)).toBe(3);
    expect(viewport.worldToDevice(camera, 1.5, point).x).toBeCloseTo(269.1, 9);
    expect(viewport.deviceToWorld(camera, 1.5, point).y).toBeCloseTo(13.066666666666666, 9);
    expect(viewport.worldToDevicePixel(camera, 1.5, point)).toEqual({ x: 269, y: 161 });
    expect(viewport.worldToDevicePixelRect(camera, 1.5, rect)).toEqual({ x: -31, y: 11, width: 1920, height: 1344 });
    expect(viewport.centerCamera(point, 2, size)).toEqual({ x: -236, y: -190, zoom: 2 });
    expect(viewport.fitCamera(rect, size, 32)).toEqual({ x: -16, y: -16, zoom: 2 });
    expect(viewport.fitCamera(rect, size, 22, freeze({ top: 20, left: 20 }))).toEqual({ x: -21, y: -21, zoom: 2 });
    expect(viewport.toVisibleRect(camera, size)).toEqual({ x: 10.3, y: -3.6, width: 672, height: 480 });
    expect(viewport.isRectVisible(camera, size, rect)).toBe(true);
    expect(viewport.toClipMatrix(camera, size)).toHaveLength(9);
    expect(camera).toEqual({ x: 10.3, y: -3.6, zoom: 2 });
  });

  it("should return nothing but finite numbers and zooms within the limits, whatever numbers it is given", () => {
    for (const a of EDGES) {
      expect(Number.isFinite(viewport.toFinite(a))).toBe(true);
      expect(Number.isFinite(viewport.toNextZoomStop(a))).toBe(true);
      expect(Number.isFinite(viewport.toPreviousZoomStop(a))).toBe(true);
      expectSound(viewport.createCamera({ zoom: a }));

      for (const mode of MODES) {
        expect(Number.isFinite(viewport.toWheelPixels(a, mode))).toBe(true);
        expect(viewport.toZoomFactor(a, mode, false)).toBeGreaterThan(0.8);
        expect(viewport.toZoomFactor(a, mode, true)).toBeLessThan(1.25);
      }

      for (const b of EDGES) {
        for (const c of EDGES) {
          const camera: ICamera = { x: a, y: b, zoom: c };
          const point: IPoint = { x: c, y: a };
          const rect: IRect = { x: b, y: c, width: a, height: b };
          const size: ISize = { width: b, height: c };

          expectSound(viewport.createCamera(camera));
          expectSound(viewport.panBy(camera, point));
          expectSound(viewport.zoomTo(camera, b, point));
          expectSound(viewport.zoomBy(camera, b, point));
          expectSound(viewport.zoomIn(camera, point));
          expectSound(viewport.zoomOut(camera, point));
          expectSound(viewport.snapCamera(camera, b));
          expectSound(viewport.centerCamera(point, b, size));
          expectSound(viewport.fitCamera(rect, size, a));
          expectSound(viewport.fitCamera(rect, size, a, { top: a, right: b, bottom: c, left: a }));
          expectFinite(viewport.screenToWorld(camera, point));
          expectFinite(viewport.worldToScreen(camera, point));
          expectFinite(viewport.screenToWorldRect(camera, rect));
          expectFinite(viewport.worldToScreenRect(camera, rect));
          expectFinite(viewport.toVisibleRect(camera, size));
          expectFinite(viewport.worldToDevice(camera, b, point));
          expectFinite(viewport.deviceToWorld(camera, b, point));
          expectFinite(viewport.worldToDevicePixel(camera, b, point));
          expectFinite(viewport.worldToDevicePixelRect(camera, b, rect));
          expectFinite(viewport.toClipMatrix(camera, size));
          expect(Number.isFinite(viewport.screenToWorldDistance(camera, b))).toBe(true);
          expect(Number.isFinite(viewport.worldToScreenDistance(camera, b))).toBe(true);
          expect(typeof viewport.isRectVisible(camera, size, rect)).toBe("boolean");
        }
      }
    }
  });

  it("should end where the same ten thousand pans and zooms end when they are worked out another way", () => {
    const zooms: Array<number> = [];
    let camera: ICamera = { x: -16, y: -16, zoom: 2 };
    let zoom = camera.zoom;
    let offset: IPoint = { x: camera.x * zoom, y: camera.y * zoom };

    for (let step = 1; step <= 10_000; step++) {
      const anchor: IPoint = { x: (step * 37) % 1920, y: (step * 91) % 1080 };

      if (step % 2 === 0) {
        const distance: IPoint = { x: (step * 53) % 201 - 100, y: (step * 29) % 151 - 75 };

        camera = viewport.panBy(camera, distance);
        offset = { x: offset.x - distance.x, y: offset.y - distance.y };
      }
      else {
        // The wheel leans in for three thousand steps and out for the next three thousand, which takes the zoom to both limits.
        const lean = step % 6000 < 3000 ? -4 : 4;
        const factor = viewport.toZoomFactor((step * 53) % 241 - 120 + lean, viewport.EWheelMode.PIXEL, step % 3 === 0);
        const zoomed = viewport.clampZoom(zoom * factor);

        camera = viewport.zoomBy(camera, factor, anchor);
        offset = { x: (offset.x + anchor.x) * zoomed / zoom - anchor.x, y: (offset.y + anchor.y) * zoomed / zoom - anchor.y };
        zoom = zoomed;
      }

      expectSound(camera);
      zooms.push(camera.zoom);
    }

    const origin = viewport.worldToScreen(camera, { x: 0, y: 0 });

    expect(Math.min(...zooms)).toBe(viewport.ZOOM_MIN);
    expect(Math.max(...zooms)).toBe(viewport.ZOOM_MAX);
    expect(camera.zoom).toBeCloseTo(zoom, 9);
    expect(origin.x).toBeCloseTo(-offset.x, 6);
    expect(origin.y).toBeCloseTo(-offset.y, 6);
  });
});
