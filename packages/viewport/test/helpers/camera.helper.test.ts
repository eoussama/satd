import type { ICamera } from "../../src/types/camera.type.ts";

import { describe, expect, it } from "vitest";

import { DEFAULT_CAMERA } from "../../src/consts/camera.const.ts";
import { ZOOM_MAX, ZOOM_MIN } from "../../src/consts/zoom.const.ts";
import { createCamera, panBy } from "../../src/helpers/camera.helper.ts";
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

describe("createCamera", () => {
  it("should be the default camera when given nothing", () => {
    expect(createCamera()).toEqual(DEFAULT_CAMERA);
    expect(createCamera({})).toEqual(DEFAULT_CAMERA);
  });

  it("should keep every field it is given", () => {
    expect(createCamera({ x: -12.5, y: 700, zoom: 2 })).toEqual({ x: -12.5, y: 700, zoom: 2 });
  });

  it("should fill the fields it is not given", () => {
    expect(createCamera({ x: 5 })).toEqual({ x: 5, y: 0, zoom: 1 });
    expect(createCamera({ zoom: 4 })).toEqual({ x: 0, y: 0, zoom: 4 });
  });

  it("should take a field given as undefined for one it is not given", () => {
    expect(createCamera({ x: undefined, y: undefined, zoom: undefined })).toEqual(DEFAULT_CAMERA);
  });

  it("should bring the zoom into its limits", () => {
    expect(createCamera({ zoom: 0 }).zoom).toBe(ZOOM_MIN);
    expect(createCamera({ zoom: -3 }).zoom).toBe(ZOOM_MIN);
    expect(createCamera({ zoom: 1000 }).zoom).toBe(ZOOM_MAX);
    expect(createCamera({ zoom: Number.NaN }).zoom).toBe(1);
  });

  it("should make the position finite", () => {
    expect(createCamera({ x: Number.POSITIVE_INFINITY, y: Number.NaN })).toEqual({ x: Number.MAX_VALUE, y: 0, zoom: 1 });
  });

  it("should share nothing with the default camera", () => {
    expect(createCamera()).not.toBe(DEFAULT_CAMERA);
  });
});

describe("panBy", () => {
  it("should move the camera the other way, by less of the world the further the zoom is in", () => {
    expect(panBy({ x: 10, y: 20, zoom: 2 }, { x: 100, y: -50 })).toEqual({ x: -40, y: 45, zoom: 2 });
    expect(panBy({ x: 10, y: 20, zoom: 0.5 }, { x: 100, y: -50 })).toEqual({ x: -190, y: 120, zoom: 0.5 });
  });

  it("should move what is shown by the distance it is given", () => {
    for (const camera of CAMERAS) {
      const before = worldToScreen(camera, { x: 37, y: -12 });
      const after = worldToScreen(panBy(camera, { x: 150.5, y: -80.25 }), { x: 37, y: -12 });

      expect(after.x - before.x).toBeCloseTo(150.5, 6);
      expect(after.y - before.y).toBeCloseTo(-80.25, 6);
    }
  });

  it("should keep what was under the pointer under it through a drag", () => {
    for (const camera of CAMERAS) {
      const grabbed = screenToWorld(camera, { x: 400, y: 300 });
      const dragged = screenToWorld(panBy(camera, { x: -250, y: 125 }), { x: 150, y: 425 });

      expect(dragged.x).toBeCloseTo(grabbed.x, 9);
      expect(dragged.y).toBeCloseTo(grabbed.y, 9);
    }
  });

  it("should leave the camera where it is for no distance", () => {
    for (const camera of CAMERAS) {
      expect(panBy(camera, { x: 0, y: 0 })).toEqual(camera);
    }
  });

  it("should return a new camera and leave the one it is given alone", () => {
    const camera: ICamera = Object.freeze({ x: 1, y: 2, zoom: 1 });
    const panned = panBy(camera, { x: 0, y: 0 });

    expect(panned).not.toBe(camera);
    expect(camera).toEqual({ x: 1, y: 2, zoom: 1 });
  });

  it("should bring a zoom outside the limits into them", () => {
    expect(panBy({ x: 0, y: 0, zoom: 0 }, { x: 1, y: 2 })).toEqual({ x: -20, y: -40, zoom: ZOOM_MIN });
    expect(panBy({ x: 0, y: 0, zoom: 1000 }, { x: 64, y: 128 })).toEqual({ x: -1, y: -2, zoom: ZOOM_MAX });
  });

  it("should end where it began after ten thousand pans there and back", () => {
    for (const start of CAMERAS) {
      let camera = start;

      for (let step = 1; step <= 10_000; step++) {
        camera = panBy(camera, { x: step * 0.37, y: -step * 1.13 });
        camera = panBy(camera, { x: -step * 0.37, y: step * 1.13 });
      }

      expect(camera.x).toBeCloseTo(start.x, 6);
      expect(camera.y).toBeCloseTo(start.y, 6);
      expect(camera.zoom).toBe(start.zoom);
    }
  });
});
