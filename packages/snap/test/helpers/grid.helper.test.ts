import type { IGrid } from "../../src/types/grid.type.ts";

import { describe, expect, it } from "vitest";

import { snapPointToGrid, snapToGrid } from "../../src/helpers/grid.helper.ts";



describe("snapToGrid", () => {
  it("should go to the nearest line", () => {
    expect(snapToGrid(13, 8)).toBe(16);
    expect(snapToGrid(11, 8)).toBe(8);
    expect(snapToGrid(-3, 8)).toBe(0);
    expect(snapToGrid(-5, 8)).toBe(-8);
    expect(snapToGrid(320.2, 0.5)).toBe(320);
  });

  it("should count the lines from the origin", () => {
    expect(snapToGrid(13, 8, 3)).toBe(11);
    expect(snapToGrid(16, 8, 3)).toBe(19);
    expect(snapToGrid(0, 8, 3)).toBe(3);
    expect(snapToGrid(2, 10, -4)).toBe(6);
  });

  it("should send a value halfway between two lines to the greater one", () => {
    expect(snapToGrid(12, 8)).toBe(16);
    expect(snapToGrid(-12, 8)).toBe(-8);
    expect(snapToGrid(7, 8, 3)).toBe(11);
  });

  it("should leave a value on a line exactly where it is", () => {
    const noisy = 0.1 + 10;

    expect(snapToGrid(64, 8)).toBe(64);
    expect(snapToGrid(-24, 8)).toBe(-24);
    expect(snapToGrid(noisy, 1, 0.1)).toBe(noisy);
  });

  it("should give tidy numbers for a size or an origin floats cannot hold exactly", () => {
    expect(snapToGrid(0.29, 0.1)).toBe(0.3);
    expect(snapToGrid(0.1 + 0.2, 0.1)).toBe(0.3);
    expect(snapToGrid(0.27, 0.1, 0.1)).toBe(0.3);
    expect(snapToGrid(10.2, 1, 0.3)).toBe(10.3);
  });

  it("should give tidy numbers for an origin far from the value", () => {
    expect(320.1 + -319.5).not.toBe(0.6);
    expect(snapToGrid(0.4, 0.5, 320.1)).toBe(0.6);
    expect(snapToGrid(-27.85, 100, 100.3)).toBe(0.3);
    expect(snapToGrid(-0.48, 0.05, -30.22)).toBe(-0.47);
  });

  it("should never give a negative zero", () => {
    expect(snapToGrid(-0.2, 1)).toBe(0);
    expect(snapToGrid(2.9, 1, 3)).toBe(3);
    expect(snapToGrid(-3.1, 1, -3)).toBe(-3);
  });

  it("should snap nothing with a size that is not a positive finite number", () => {
    for (const size of [0, -8, Number.NaN, Infinity, -Infinity]) {
      expect(snapToGrid(13.37, size)).toBe(13.37);
      expect(snapToGrid(13.37, size, 0.1)).toBe(13.37);
    }
  });

  it("should snap nothing with an origin that is not a finite number", () => {
    for (const origin of [Number.NaN, Infinity, -Infinity]) {
      expect(snapToGrid(13.37, 8, origin)).toBe(13.37);
    }
  });
});

describe("snapPointToGrid", () => {
  /**
   * @description
   * A grid whose lines are closer together on the y axis, and that starts off the origin of the plane
   */
  const GRID: IGrid = { size: { x: 10, y: 4 }, origin: { x: 5, y: 1 } };

  it("should go to the nearest crossing, each axis by its own size and origin", () => {
    expect(snapPointToGrid({ x: 22, y: 22 }, GRID)).toEqual({ x: 25, y: 21 });
    expect(snapPointToGrid({ x: -1, y: -1 }, GRID)).toEqual({ x: -5, y: 1 });
  });

  it("should leave a point on a crossing where it is", () => {
    expect(snapPointToGrid({ x: 35, y: 9 }, GRID)).toEqual({ x: 35, y: 9 });
  });

  it("should leave a point where it is on an axis without lines", () => {
    const grid: IGrid = { size: { x: 0, y: 4 }, origin: { x: 0, y: 0 } };

    expect(snapPointToGrid({ x: 13.37, y: 13.37 }, grid)).toEqual({ x: 13.37, y: 12 });
    expect(snapPointToGrid({ x: 13.37, y: 13.37 }, { size: { x: 4, y: 4 }, origin: { x: 0, y: Number.NaN } })).toEqual({ x: 12, y: 13.37 });
  });

  it("should give a point of its own", () => {
    const point = { x: 35, y: 9 };

    expect(snapPointToGrid(point, GRID)).not.toBe(point);
  });
});
