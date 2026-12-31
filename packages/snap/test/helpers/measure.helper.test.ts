import type { IRect } from "../../src/types/rect.type.ts";

import { describe, expect, it } from "vitest";

import { EAxis } from "../../src/enums/axis.enum.ts";
import { measureRects } from "../../src/helpers/measure.helper.ts";



const FROM: IRect = { x: 100, y: 100, width: 40, height: 20 };

/**
 * @description
 * Measure from the one rectangle of these tests to another, and read each distance on its own
 *
 * @param to - The other
 * @returns How long each is, in order
 */
function readDistances(to: IRect): Array<number> {
  return measureRects(FROM, to).gaps.map(({ start, end }) => end - start);
}

describe("measureRects", () => {
  it("should be the gap between two that are side by side, in the middle of what they share of their height", () => {
    const right = { x: 160, y: 110, width: 30, height: 40 };

    expect(measureRects(FROM, right)).toEqual({ gaps: [{ axis: EAxis.X, start: 140, end: 160, position: 115 }], leads: [] });
    expect(measureRects(right, FROM)).toEqual(measureRects(FROM, right));
  });

  it("should be the gap between two that are one over the other, in the middle of what they share of their width", () => {
    const above = { x: 90, y: 40, width: 20, height: 30 };

    expect(measureRects(FROM, above)).toEqual({ gaps: [{ axis: EAxis.Y, start: 70, end: 100, position: 105 }], leads: [] });
  });

  it("should be a distance across and one down for two that are apart both ways, each from the middle of a side, with a line from its end to the corner", () => {
    expect(measureRects(FROM, { x: 200, y: 150, width: 10, height: 10 })).toEqual({
      gaps: [{ axis: EAxis.X, start: 140, end: 200, position: 110 }, { axis: EAxis.Y, start: 120, end: 150, position: 120 }],
      leads: [{ axis: EAxis.Y, start: 110, end: 150, position: 200 }, { axis: EAxis.X, start: 120, end: 200, position: 150 }],
    });
    expect(measureRects(FROM, { x: 50, y: 60, width: 10, height: 10 })).toEqual({
      gaps: [{ axis: EAxis.X, start: 60, end: 100, position: 110 }, { axis: EAxis.Y, start: 70, end: 100, position: 120 }],
      leads: [{ axis: EAxis.Y, start: 70, end: 110, position: 60 }, { axis: EAxis.X, start: 60, end: 120, position: 70 }],
    });
  });

  it("should be from side to side for one that lies in the other, whichever is measured from, in the middle of the inner one", () => {
    const around = { x: 80, y: 95, width: 100, height: 60 };
    const measured = {
      gaps: [
        { axis: EAxis.X, start: 80, end: 100, position: 110 },
        { axis: EAxis.X, start: 140, end: 180, position: 110 },
        { axis: EAxis.Y, start: 95, end: 100, position: 120 },
        { axis: EAxis.Y, start: 120, end: 155, position: 120 },
      ],
      leads: [],
    };

    expect(measureRects(FROM, around)).toEqual(measured);
    expect(measureRects(around, FROM)).toEqual(measured);
  });

  it("should be from side to side for two that lie over each other in part, in the middle of what they share", () => {
    expect(measureRects(FROM, { x: 120, y: 110, width: 60, height: 30 })).toEqual({
      gaps: [
        { axis: EAxis.X, start: 100, end: 120, position: 115 },
        { axis: EAxis.X, start: 140, end: 180, position: 115 },
        { axis: EAxis.Y, start: 100, end: 110, position: 130 },
        { axis: EAxis.Y, start: 120, end: 140, position: 130 },
      ],
      leads: [],
    });
  });

  it("should be nothing between two that touch, and on every side of two that are the same", () => {
    expect(measureRects(FROM, { x: 140, y: 100, width: 10, height: 20 })).toEqual({ gaps: [{ axis: EAxis.X, start: 140, end: 140, position: 110 }], leads: [] });
    expect(readDistances({ x: 140, y: 120, width: 10, height: 10 })).toEqual([0, 0]);
    expect(readDistances(FROM)).toEqual([0, 0, 0, 0]);
  });

  it("should measure to one that has no size as to any other", () => {
    expect(readDistances({ x: 110, y: 105, width: 0, height: 0 })).toEqual([10, 30, 5, 15]);
    expect(readDistances({ x: 150, y: 105, width: 0, height: 0 })).toEqual([10]);
    expect(measureRects({ x: 5, y: 5, width: 0, height: 0 }, { x: 5, y: 9, width: 0, height: 0 }).gaps.map(({ start, end }) => end - start)).toEqual([0, 4]);
  });
});
