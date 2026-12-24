import { describe, expect, it } from "vitest";

import { DEFAULT_CAMERA } from "../../src/consts/camera.const.ts";
import { ZOOM_MAX, ZOOM_MIN } from "../../src/consts/zoom.const.ts";
import { createCamera } from "../../src/helpers/camera.helper.ts";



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
