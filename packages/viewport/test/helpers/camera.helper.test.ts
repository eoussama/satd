import type { ICamera } from "../../src/types/camera.type.ts";
import type { IPoint } from "../../src/types/point.type.ts";

import { describe, expect, it } from "vitest";

import { DEFAULT_CAMERA } from "../../src/consts/camera.const.ts";
import { ZOOM_MAX, ZOOM_MIN, ZOOM_STOPS } from "../../src/consts/zoom.const.ts";
import { createCamera, panBy, snapCamera, zoomBy, zoomIn, zoomOut, zoomTo } from "../../src/helpers/camera.helper.ts";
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
 * Places on and around a viewport that a zoom is anchored to, the viewport's top left corner among them
 */
const ANCHORS: ReadonlyArray<IPoint> = [
  { x: 0, y: 0 },
  { x: 960, y: 540 },
  { x: 1919.5, y: 0.25 },
  { x: -40, y: 2000 },
];

/**
 * @description
 * Zoom a camera three times by a factor and three times back, which can leave its zoom a hair off where it began
 *
 * @param camera - The camera to zoom
 * @param factor - What the zoom is multiplied by on the way there
 * @returns The camera, back at what should be its zoom
 */
function zoomThereAndBack(camera: ICamera, factor: number): ICamera {
  const there = [factor, factor, factor];
  const back = there.map(step => 1 / step);

  return [...there, ...back].reduce((zoomed, step) => zoomBy(zoomed, step, { x: 0, y: 0 }), camera);
}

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

  it("should move nothing along an axis whose distance is not a number", () => {
    expect(panBy({ x: 10, y: 20, zoom: 2 }, { x: Number.NaN, y: -50 })).toEqual({ x: 10, y: 45, zoom: 2 });
    expect(panBy({ x: 10, y: 20, zoom: 2 }, { x: 100, y: Number.NaN })).toEqual({ x: -40, y: 20, zoom: 2 });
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

describe("zoomTo", () => {
  it("should set the zoom and move the camera toward the anchor when zooming in", () => {
    expect(zoomTo({ x: 0, y: 0, zoom: 1 }, 2, { x: 100, y: 50 })).toEqual({ x: 50, y: 25, zoom: 2 });
  });

  it("should move the camera away from the anchor when zooming out", () => {
    expect(zoomTo({ x: 50, y: 25, zoom: 2 }, 1, { x: 100, y: 50 })).toEqual({ x: 0, y: 0, zoom: 1 });
  });

  it("should keep the world point under the anchor under it", () => {
    for (const camera of CAMERAS) {
      for (const anchor of ANCHORS) {
        for (const zoom of [ZOOM_MIN, 0.3, 1, 2.5, 17, ZOOM_MAX]) {
          const before = screenToWorld(camera, anchor);
          const after = screenToWorld(zoomTo(camera, zoom, anchor), anchor);

          expect(after.x).toBeCloseTo(before.x, 8);
          expect(after.y).toBeCloseTo(before.y, 8);
        }
      }
    }
  });

  it("should leave the camera in place when the anchor is the viewport's top left corner", () => {
    expect(zoomTo({ x: 12.3, y: -45.6, zoom: 1 }, 7, { x: 0, y: 0 })).toEqual({ x: 12.3, y: -45.6, zoom: 7 });
  });

  it("should not move a camera that is already at the zoom", () => {
    for (const camera of CAMERAS) {
      for (const anchor of ANCHORS) {
        expect(zoomTo(camera, camera.zoom, anchor)).toEqual(camera);
      }
    }
  });

  it("should not move a camera that is already at the zoom, however far off the anchor is", () => {
    for (const camera of CAMERAS) {
      for (const far of [Number.MAX_VALUE, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY, Number.NaN]) {
        expect(zoomTo(camera, camera.zoom, { x: far, y: far })).toEqual(camera);
      }
    }
  });

  it("should take an anchor that is not a number for the viewport's top left corner", () => {
    expect(zoomTo({ x: 0, y: 0, zoom: 1 }, 2, { x: Number.NaN, y: 50 })).toEqual({ x: 0, y: 25, zoom: 2 });
    expect(zoomTo({ x: 12.3, y: -45.6, zoom: 1 }, 7, { x: Number.NaN, y: Number.NaN })).toEqual({ x: 12.3, y: -45.6, zoom: 7 });
  });

  it("should stop the zoom at its limits", () => {
    expect(zoomTo({ x: 0, y: 0, zoom: 1 }, 0, { x: 0, y: 0 }).zoom).toBe(ZOOM_MIN);
    expect(zoomTo({ x: 0, y: 0, zoom: 1 }, -2, { x: 0, y: 0 }).zoom).toBe(ZOOM_MIN);
    expect(zoomTo({ x: 0, y: 0, zoom: 1 }, 1000, { x: 0, y: 0 }).zoom).toBe(ZOOM_MAX);
  });

  it("should not move a camera at a limit that is asked to go beyond it", () => {
    const smallest: ICamera = { x: 7.7, y: -3.3, zoom: ZOOM_MIN };
    const largest: ICamera = { x: 7.7, y: -3.3, zoom: ZOOM_MAX };

    for (const anchor of ANCHORS) {
      expect(zoomTo(smallest, 0.001, anchor)).toEqual(smallest);
      expect(zoomTo(largest, 500, anchor)).toEqual(largest);
    }
  });

  it("should take a zoom that is not a number for 100%", () => {
    expect(zoomTo({ x: 0, y: 0, zoom: 4 }, Number.NaN, { x: 0, y: 0 })).toEqual({ x: 0, y: 0, zoom: 1 });
  });

  it("should read the camera's own zoom as the nearer limit when it is outside them", () => {
    expect(zoomTo({ x: 0, y: 0, zoom: 1000 }, ZOOM_MAX, { x: 100, y: 50 })).toEqual({ x: 0, y: 0, zoom: ZOOM_MAX });
    expect(zoomTo({ x: 0, y: 0, zoom: 0 }, 1, { x: 100, y: 50 })).toEqual({ x: 1900, y: 950, zoom: 1 });
  });

  it("should return a new camera and leave the one it is given alone", () => {
    const camera: ICamera = Object.freeze({ x: 1, y: 2, zoom: 1 });
    const zoomed = zoomTo(camera, 1, Object.freeze({ x: 5, y: 5 }));

    expect(zoomed).not.toBe(camera);
    expect(camera).toEqual({ x: 1, y: 2, zoom: 1 });
  });
});

describe("zoomBy", () => {
  it("should multiply the zoom by the factor", () => {
    expect(zoomBy({ x: 0, y: 0, zoom: 1 }, 2, { x: 100, y: 50 })).toEqual({ x: 50, y: 25, zoom: 2 });
    expect(zoomBy({ x: 50, y: 25, zoom: 2 }, 0.5, { x: 100, y: 50 })).toEqual({ x: 0, y: 0, zoom: 1 });
    expect(zoomBy({ x: 0, y: 0, zoom: 3 }, 1.5, { x: 0, y: 0 }).zoom).toBe(4.5);
  });

  it("should keep the world point under the anchor under it", () => {
    for (const camera of CAMERAS) {
      for (const anchor of ANCHORS) {
        for (const factor of [0.01, 0.5, 0.9, 1.1, 2, 300]) {
          const before = screenToWorld(camera, anchor);
          const after = screenToWorld(zoomBy(camera, factor, anchor), anchor);

          expect(after.x).toBeCloseTo(before.x, 8);
          expect(after.y).toBeCloseTo(before.y, 8);
        }
      }
    }
  });

  it("should leave the camera as it is for a factor of 1", () => {
    for (const camera of CAMERAS) {
      for (const anchor of ANCHORS) {
        expect(zoomBy(camera, 1, anchor)).toEqual(camera);
      }
    }
  });

  it("should stop the zoom at its limits", () => {
    expect(zoomBy({ x: 0, y: 0, zoom: 32 }, 4, { x: 0, y: 0 }).zoom).toBe(ZOOM_MAX);
    expect(zoomBy({ x: 0, y: 0, zoom: 0.1 }, 0.25, { x: 0, y: 0 }).zoom).toBe(ZOOM_MIN);
    expect(zoomBy({ x: 0, y: 0, zoom: 1 }, Number.MAX_VALUE, { x: 0, y: 0 }).zoom).toBe(ZOOM_MAX);
  });

  it("should zoom all the way out for a factor of zero or less", () => {
    expect(zoomBy({ x: 0, y: 0, zoom: 8 }, 0, { x: 0, y: 0 }).zoom).toBe(ZOOM_MIN);
    expect(zoomBy({ x: 0, y: 0, zoom: 8 }, -3, { x: 0, y: 0 }).zoom).toBe(ZOOM_MIN);
  });

  it("should not zoom for a factor that is not a number", () => {
    for (const camera of CAMERAS) {
      for (const anchor of ANCHORS) {
        expect(zoomBy(camera, Number.NaN, anchor)).toEqual(camera);
      }
    }
  });

  it("should not move a camera at a limit that is asked to go beyond it", () => {
    const smallest: ICamera = { x: 7.7, y: -3.3, zoom: ZOOM_MIN };
    const largest: ICamera = { x: 7.7, y: -3.3, zoom: ZOOM_MAX };

    for (const anchor of ANCHORS) {
      expect(zoomBy(smallest, 0.8, anchor)).toEqual(smallest);
      expect(zoomBy(largest, 1.25, anchor)).toEqual(largest);
    }
  });

  it("should multiply the nearer limit when the camera's own zoom is outside them", () => {
    expect(zoomBy({ x: 0, y: 0, zoom: 1000 }, 0.5, { x: 0, y: 0 }).zoom).toBe(32);
    expect(zoomBy({ x: 0, y: 0, zoom: 0 }, 2, { x: 0, y: 0 }).zoom).toBe(0.1);
  });

  it("should end where it began after ten thousand zooms in and out, each around another place", () => {
    for (const start of CAMERAS.filter(camera => camera.zoom > ZOOM_MIN && camera.zoom < ZOOM_MAX)) {
      let camera = start;

      for (let step = 1; step <= 10_000; step++) {
        const anchor: IPoint = { x: (step * 37) % 1920, y: (step * 91) % 1080 };
        const factor = 1 + (step % 7) / 20;

        camera = zoomBy(camera, factor, anchor);
        camera = zoomBy(camera, 1 / factor, anchor);
      }

      expect(camera.x).toBeCloseTo(start.x, 6);
      expect(camera.y).toBeCloseTo(start.y, 6);
      expect(camera.zoom).toBeCloseTo(start.zoom, 9);
    }
  });
});

describe("zoomIn", () => {
  it("should step to the stop above the zoom", () => {
    expect(zoomIn({ x: 0, y: 0, zoom: 1 }, { x: 0, y: 0 }).zoom).toBe(1.5);
    expect(zoomIn({ x: 0, y: 0, zoom: 1.2 }, { x: 0, y: 0 }).zoom).toBe(1.5);
    expect(zoomIn({ x: 0, y: 0, zoom: 0.07 }, { x: 0, y: 0 }).zoom).toBe(0.1);
  });

  it("should climb every stop from the smallest zoom to the largest", () => {
    const zooms = [ZOOM_MIN];
    let camera: ICamera = { x: 0, y: 0, zoom: ZOOM_MIN };

    for (let step = 1; step < ZOOM_STOPS.length; step++) {
      camera = zoomIn(camera, { x: 960, y: 540 });
      zooms.push(camera.zoom);
    }

    expect(zooms).toEqual(ZOOM_STOPS);
  });

  it("should keep the world point under the anchor under it", () => {
    for (const camera of CAMERAS) {
      for (const anchor of ANCHORS) {
        const before = screenToWorld(camera, anchor);
        const after = screenToWorld(zoomIn(camera, anchor), anchor);

        expect(after.x).toBeCloseTo(before.x, 8);
        expect(after.y).toBeCloseTo(before.y, 8);
      }
    }
  });

  it("should leave a camera at the largest zoom as it is", () => {
    const camera: ICamera = { x: 7.7, y: -3.3, zoom: ZOOM_MAX };

    expect(zoomIn(camera, { x: 960, y: 540 })).toEqual(camera);
  });

  it("should go from a zoom that drifted off a stop to the stop above, not back onto it", () => {
    const drifted = zoomThereAndBack({ x: 0, y: 0, zoom: 1 }, 1.4);

    expect(drifted.zoom).toBeLessThan(1);
    expect(drifted.zoom).toBeCloseTo(1, 12);
    expect(zoomIn(drifted, { x: 0, y: 0 }).zoom).toBe(1.5);
  });
});

describe("zoomOut", () => {
  it("should step to the stop below the zoom", () => {
    expect(zoomOut({ x: 0, y: 0, zoom: 1 }, { x: 0, y: 0 }).zoom).toBe(0.75);
    expect(zoomOut({ x: 0, y: 0, zoom: 1.2 }, { x: 0, y: 0 }).zoom).toBe(1);
    expect(zoomOut({ x: 0, y: 0, zoom: 50 }, { x: 0, y: 0 }).zoom).toBe(48);
  });

  it("should descend every stop from the largest zoom to the smallest", () => {
    const zooms = [ZOOM_MAX];
    let camera: ICamera = { x: 0, y: 0, zoom: ZOOM_MAX };

    for (let step = 1; step < ZOOM_STOPS.length; step++) {
      camera = zoomOut(camera, { x: 960, y: 540 });
      zooms.push(camera.zoom);
    }

    expect(zooms).toEqual(ZOOM_STOPS.toReversed());
  });

  it("should keep the world point under the anchor under it", () => {
    for (const camera of CAMERAS) {
      for (const anchor of ANCHORS) {
        const before = screenToWorld(camera, anchor);
        const after = screenToWorld(zoomOut(camera, anchor), anchor);

        expect(after.x).toBeCloseTo(before.x, 8);
        expect(after.y).toBeCloseTo(before.y, 8);
      }
    }
  });

  it("should leave a camera at the smallest zoom as it is", () => {
    const camera: ICamera = { x: 7.7, y: -3.3, zoom: ZOOM_MIN };

    expect(zoomOut(camera, { x: 960, y: 540 })).toEqual(camera);
  });

  it("should go from a zoom that drifted off a stop to the stop below, not back onto it", () => {
    const drifted = zoomThereAndBack({ x: 0, y: 0, zoom: 1 }, 1.1);

    expect(drifted.zoom).toBeGreaterThan(1);
    expect(drifted.zoom).toBeCloseTo(1, 12);
    expect(zoomOut(drifted, { x: 0, y: 0 }).zoom).toBe(0.75);
  });

  it("should undo a step in from a stop", () => {
    for (const camera of CAMERAS.filter(camera => ZOOM_STOPS.includes(camera.zoom) && camera.zoom < ZOOM_MAX)) {
      const back = zoomOut(zoomIn(camera, { x: 960, y: 540 }), { x: 960, y: 540 });

      expect(back.x).toBeCloseTo(camera.x, 9);
      expect(back.y).toBeCloseTo(camera.y, 9);
      expect(back.zoom).toBe(camera.zoom);
    }
  });
});

describe("snapCamera", () => {
  it("should round the camera to whole world units when one takes one device pixel", () => {
    expect(snapCamera({ x: 10.4, y: -3.6, zoom: 1 }, 1)).toEqual({ x: 10, y: -4, zoom: 1 });
  });

  it("should round the camera to the parts of a world unit that device pixels cut it into", () => {
    expect(snapCamera({ x: 10.3, y: -3.6, zoom: 2 }, 1)).toEqual({ x: 10.5, y: -3.5, zoom: 2 });
    expect(snapCamera({ x: 10.3, y: -3.6, zoom: 1 }, 2)).toEqual({ x: 10.5, y: -3.5, zoom: 1 });
    expect(snapCamera({ x: 10.3, y: -3.6, zoom: 2 }, 2)).toEqual({ x: 10.25, y: -3.5, zoom: 2 });
    expect(snapCamera({ x: 10.3, y: -3.6, zoom: 4 }, 1.25)).toEqual({ x: 10.4, y: -3.6, zoom: 4 });
  });

  it("should round the camera to whole world units or more when a device pixel takes several of them", () => {
    expect(snapCamera({ x: 10.3, y: -3.6, zoom: 0.5 }, 1)).toEqual({ x: 10, y: -4, zoom: 0.5 });
    expect(snapCamera({ x: 13, y: -3.6, zoom: 0.25 }, 2)).toEqual({ x: 14, y: -4, zoom: 0.25 });
  });

  it("should land every whole world unit on a device pixel when a world unit takes a whole number of them", () => {
    for (const [zoom, pixelRatio] of [[1, 1], [3, 1], [1, 2], [2, 1.5], [4, 1.25], [0.5, 2], [ZOOM_MAX, 3]] as const) {
      for (const start of CAMERAS) {
        const camera = snapCamera({ ...start, zoom }, pixelRatio);

        for (const unit of [-7, 0, 1, 640]) {
          const place = worldToScreen(camera, { x: Math.round(camera.x) + unit, y: Math.round(camera.y) + unit });

          expect(place.x * pixelRatio).toBeCloseTo(Math.round(place.x * pixelRatio), 6);
          expect(place.y * pixelRatio).toBeCloseTo(Math.round(place.y * pixelRatio), 6);
        }
      }
    }
  });

  it("should move what is shown by half a device pixel at most", () => {
    for (const pixelRatio of [1, 1.25, 1.5, 2, 3]) {
      for (const camera of CAMERAS) {
        const before = worldToScreen(camera, { x: 0, y: 0 });
        const after = worldToScreen(snapCamera(camera, pixelRatio), { x: 0, y: 0 });

        expect(Math.abs(after.x - before.x) * pixelRatio).toBeLessThanOrEqual(0.5 + 1e-6);
        expect(Math.abs(after.y - before.y) * pixelRatio).toBeLessThanOrEqual(0.5 + 1e-6);
      }
    }
  });

  it("should leave a camera that is already snapped as it is", () => {
    for (const pixelRatio of [1, 1.25, 1.5, 2, 3]) {
      for (const camera of CAMERAS) {
        const snapped = snapCamera(camera, pixelRatio);

        expect(snapCamera(snapped, pixelRatio)).toEqual(snapped);
      }
    }
  });

  it("should keep the zoom, and bring one outside the limits into them", () => {
    expect(snapCamera({ x: 0, y: 0, zoom: 1.37 }, 2).zoom).toBe(1.37);
    expect(snapCamera({ x: 0.3, y: 0.3, zoom: 0 }, 1)).toEqual({ x: 0, y: 0, zoom: ZOOM_MIN });
    expect(snapCamera({ x: 0.3, y: 0.3, zoom: 1000 }, 1)).toEqual({ x: 0.296875, y: 0.296875, zoom: ZOOM_MAX });
  });

  it("should snap a camera just left of or above the origin to the plain zero, not the negative one", () => {
    const snapped = snapCamera({ x: -0.2, y: -0.4, zoom: 1 }, 1);

    expect(snapped.x).toBe(0);
    expect(snapped.y).toBe(0);
  });

  it("should leave a camera where it is when its device pixels are too many to count", () => {
    const far: ICamera = { x: 1e308, y: -1e308, zoom: ZOOM_MAX };
    const near: ICamera = { x: 10.3, y: -3.6, zoom: 2 };

    expect(snapCamera(far, 2)).toEqual(far);
    expect(snapCamera(near, Number.POSITIVE_INFINITY)).toEqual(near);
    expect(snapCamera({ x: 0, y: 0, zoom: 2 }, Number.POSITIVE_INFINITY)).toEqual({ x: 0, y: 0, zoom: 2 });
  });

  it("should count a pixel ratio that is not above zero as 1", () => {
    const camera: ICamera = { x: 10.3, y: -3.6, zoom: 2 };

    for (const pixelRatio of [0, -2, Number.NaN]) {
      expect(snapCamera(camera, pixelRatio)).toEqual(snapCamera(camera, 1));
    }
  });

  it("should return a new camera and leave the one it is given alone", () => {
    const camera: ICamera = Object.freeze({ x: 1, y: 2, zoom: 1 });
    const snapped = snapCamera(camera, 1);

    expect(snapped).toEqual(camera);
    expect(snapped).not.toBe(camera);
  });
});
