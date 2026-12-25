import { describe, expect, it } from "vitest";

import { toClipPoint, toPicturePoint } from "../../src/helpers/camera.helper.ts";



describe("toClipPoint", () => {
  it("should take a point to be as far in front of the camera as its y lies below 0", () => {
    expect(toClipPoint({ x: 0, y: -4, z: 50 }).w).toBe(4);
    expect(toClipPoint({ x: 0, y: 2, z: 50 }).w).toBe(-2);
  });

  it("should put the east on the left and the sky at the top", () => {
    const point = toClipPoint({ x: 1, y: -4, z: 51 });

    expect(point.x).toBe(-2);
    expect(point.y).toBe(2);
  });

  it("should give a depth of 0 on the near plane and of the whole distance on the far one", () => {
    expect(toClipPoint({ x: 0, y: -0.01, z: 50 }).z).toBe(0);
    expect(toClipPoint({ x: 0, y: -300, z: 50 }).z).toBeCloseTo(300, 9);
  });
});

describe("toPicturePoint", () => {
  it("should put a point straight ahead in the middle of the picture", () => {
    expect(toPicturePoint(toClipPoint({ x: 0, y: -7, z: 50 }))).toMatchObject({ column: 128, row: 128 });
  });

  it("should make the picture as wide and as high as the point is far", () => {
    expect(toPicturePoint(toClipPoint({ x: 2, y: -4, z: 52 }))).toMatchObject({ column: 0, row: 0 });
    expect(toPicturePoint(toClipPoint({ x: -2, y: -4, z: 48 }))).toMatchObject({ column: 256, row: 256 });
  });

  it("should hold what the depth buffer holds: nothing on the near plane, everything on the far one", () => {
    expect(toPicturePoint(toClipPoint({ x: 0, y: -0.01, z: 50 })).depth).toBe(0);
    expect(toPicturePoint(toClipPoint({ x: 0, y: -300, z: 50 })).depth).toBeCloseTo(1, 12);
    expect(toPicturePoint(toClipPoint({ x: 0, y: -7.3978, z: 50 })).depth).toBeCloseTo((300 / 299.99) * (1 - 0.01 / 7.3978), 12);
  });

  it("should put the sides and the roof of model 411 where the reference works them out", () => {
    // "Where a vehicle stands" in docs/models.md: the origin is at (0, -7.3978, 50).
    expect(toPicturePoint(toClipPoint({ x: 1.187, y: -7.3978, z: 50 })).column).toBeCloseTo(86.9, 1);
    expect(toPicturePoint(toClipPoint({ x: -1.1953, y: -7.3978, z: 50 })).column).toBeCloseTo(169.4, 1);
    expect(toPicturePoint(toClipPoint({ x: 0, y: -7.3978, z: 50.6859 })).row).toBeCloseTo(104.3, 1);
  });

  it("should put the origin, the head and the soles of a skin where the reference works them out", () => {
    // "Where a skin stands" in docs/models.md: the origin is at (0, -2.25, 50.05).
    expect(toPicturePoint(toClipPoint({ x: 0, y: -2.25, z: 50.05 })).row).toBeCloseTo(122.3, 1);
    expect(toPicturePoint(toClipPoint({ x: 0, y: -2.25, z: 50.96 })).row).toBeCloseTo(18.8, 1);
    expect(toPicturePoint(toClipPoint({ x: 0, y: -2.25, z: 49.07 })).row).toBeCloseTo(233.8, 1);
  });
});
