import { describe, expect, it } from "vitest";

import { EAxis } from "../../src/enums/axis.enum.ts";
import { EDistribution } from "../../src/enums/distribution.enum.ts";
import { distributeRects } from "../../src/helpers/distribute.helper.ts";



describe("distributeRects", () => {
  it("should make the gaps between rectangles of different widths equal", () => {
    const positions = distributeRects([
      { x: 0, y: 1, width: 10, height: 5 },
      { x: 12, y: 2, width: 10, height: 5 },
      { x: 20, y: 3, width: 40, height: 5 },
      { x: 120, y: 4, width: 20, height: 5 },
    ], EAxis.X, EDistribution.GAPS);

    expect(positions).toEqual([{ x: 0, y: 1 }, { x: 30, y: 2 }, { x: 60, y: 3 }, { x: 120, y: 4 }]);
  });

  it("should make the centers of rectangles of different widths equally far apart", () => {
    const positions = distributeRects([
      { x: 0, y: 1, width: 10, height: 5 },
      { x: 12, y: 2, width: 10, height: 5 },
      { x: 20, y: 3, width: 40, height: 5 },
      { x: 115, y: 4, width: 20, height: 5 },
    ], EAxis.X, EDistribution.CENTERS);

    expect(positions).toEqual([{ x: 0, y: 1 }, { x: 40, y: 2 }, { x: 65, y: 3 }, { x: 115, y: 4 }]);
  });

  it("should spread from top to bottom along the y axis", () => {
    const rects = [
      { x: 1, y: 0, width: 5, height: 10 },
      { x: 2, y: 12, width: 5, height: 10 },
      { x: 3, y: 20, width: 5, height: 40 },
    ];

    expect(distributeRects([...rects, { x: 4, y: 120, width: 5, height: 20 }], EAxis.Y, EDistribution.GAPS)).toEqual([{ x: 1, y: 0 }, { x: 2, y: 30 }, { x: 3, y: 60 }, { x: 4, y: 120 }]);
    expect(distributeRects([...rects, { x: 4, y: 115, width: 5, height: 20 }], EAxis.Y, EDistribution.CENTERS)).toEqual([{ x: 1, y: 0 }, { x: 2, y: 40 }, { x: 3, y: 65 }, { x: 4, y: 115 }]);
  });

  it("should answer in the order given, whatever order the rectangles are in on the axis", () => {
    const positions = distributeRects([
      { x: 120, y: 4, width: 20, height: 5 },
      { x: 20, y: 3, width: 40, height: 5 },
      { x: 0, y: 1, width: 10, height: 5 },
      { x: 12, y: 2, width: 10, height: 5 },
    ], EAxis.X, EDistribution.GAPS);

    expect(positions).toEqual([{ x: 120, y: 4 }, { x: 60, y: 3 }, { x: 0, y: 1 }, { x: 30, y: 2 }]);
  });

  it("should order rectangles by their centers, not by where they start", () => {
    const positions = distributeRects([
      { x: 0, y: 0, width: 10, height: 5 },
      { x: 20, y: 0, width: 60, height: 5 },
      { x: 30, y: 0, width: 10, height: 5 },
      { x: 140, y: 0, width: 10, height: 5 },
    ], EAxis.X, EDistribution.GAPS);

    expect(positions).toEqual([{ x: 0, y: 0 }, { x: 60, y: 0 }, { x: 30, y: 0 }, { x: 140, y: 0 }]);
  });

  it("should keep rectangles with one center in the order given", () => {
    const first = { x: 0, y: 0, width: 10, height: 5 };
    const wide = { x: 40, y: 0, width: 20, height: 5 };
    const narrow = { x: 45, y: 0, width: 10, height: 5 };
    const last = { x: 100, y: 0, width: 10, height: 5 };

    expect(distributeRects([first, wide, narrow, last], EAxis.X, EDistribution.GAPS)).toEqual([{ x: 0, y: 0 }, { x: 30, y: 0 }, { x: 70, y: 0 }, { x: 100, y: 0 }]);
    expect(distributeRects([first, narrow, wide, last], EAxis.X, EDistribution.GAPS)).toEqual([{ x: 0, y: 0 }, { x: 30, y: 0 }, { x: 60, y: 0 }, { x: 100, y: 0 }]);
  });

  it("should make rectangles overlap by equal amounts when there is too little room for gaps", () => {
    const positions = distributeRects([
      { x: 0, y: 0, width: 10, height: 5 },
      { x: 5, y: 0, width: 20, height: 5 },
      { x: 12, y: 0, width: 20, height: 5 },
      { x: 20, y: 0, width: 10, height: 5 },
    ], EAxis.X, EDistribution.GAPS);

    expect(positions).toEqual([{ x: 0, y: 0 }, { x: 0, y: 0 }, { x: 10, y: 0 }, { x: 20, y: 0 }]);
  });

  it("should leave rectangles already spread exactly where they are, whatever noise the sums carry", () => {
    const rects = [
      { x: 0.1, y: 0, width: 0.2, height: 1 },
      { x: 0.6, y: 0, width: 0.2, height: 1 },
      { x: 1.1, y: 0, width: 0.2, height: 1 },
    ];

    expect(distributeRects(rects, EAxis.X, EDistribution.GAPS)).toEqual([{ x: 0.1, y: 0 }, { x: 0.6, y: 0 }, { x: 1.1, y: 0 }]);
    expect(distributeRects(rects, EAxis.X, EDistribution.CENTERS)).toEqual([{ x: 0.1, y: 0 }, { x: 0.6, y: 0 }, { x: 1.1, y: 0 }]);
  });

  it("should leave fewer than three rectangles where they are", () => {
    const one = { x: 3, y: 4, width: 5, height: 6 };
    const other = { x: 30, y: 40, width: 5, height: 6 };

    for (const distribution of Object.values(EDistribution)) {
      expect(distributeRects([], EAxis.X, distribution)).toEqual([]);
      expect(distributeRects([one], EAxis.X, distribution)).toEqual([{ x: 3, y: 4 }]);
      expect(distributeRects([other, one], EAxis.Y, distribution)).toEqual([{ x: 30, y: 40 }, { x: 3, y: 4 }]);
    }
  });
});
