import type { IGrid } from "../../src/types/grid.type.ts";
import type { IRect } from "../../src/types/rect.type.ts";
import type { ISnapOptions } from "../../src/types/snap.type.ts";

import { describe, expect, it } from "vitest";

import { EAxis } from "../../src/enums/axis.enum.ts";
import { ESnapSource } from "../../src/enums/snap-source.enum.ts";
import { createSnapTargets, toFrameCandidates, toGuideCandidates, toRectCandidates } from "../../src/helpers/candidate.helper.ts";
import { snapMove } from "../../src/helpers/snap.helper.ts";



/**
 * @description
 * A rectangle that stands still, from 100 to 150 across and from 100 to 120 down.
 * Its candidates are at 100, 125 and 150 on the x axis, and at 100, 110 and 120 on the y axis.
 */
const BOX: IRect = { x: 100, y: 100, width: 50, height: 20 };

/**
 * @description
 * The game's screen
 */
const SCREEN: IRect = { x: 0, y: 0, width: 640, height: 448 };

/**
 * @description
 * What a rectangle can snap to when the box is all there is
 */
const TARGETS = createSnapTargets(toRectCandidates(BOX, "box"));

/**
 * @description
 * What a rectangle can snap to when two guides that cross at 100, 100 are all there is
 */
const CROSS = createSnapTargets(toGuideCandidates([
  { id: "upright", axis: EAxis.X, position: 100 },
  { id: "level", axis: EAxis.Y, position: 100 },
]));

/**
 * @description
 * A threshold of 5 units
 */
const OPTIONS: ISnapOptions = { threshold: 5 };

/**
 * @description
 * A grid with a line every 8 units on both axes, counted from the origin of the plane
 */
const GRID: IGrid = { size: { x: 8, y: 8 }, origin: { x: 0, y: 0 } };

describe("snapMove", () => {
  it("should leave a rectangle where it is when no candidate is near", () => {
    const rect = { x: 300, y: 300, width: 30, height: 10 };
    const result = snapMove(rect, TARGETS, OPTIONS);

    expect(result).toEqual({ rect, delta: { x: 0, y: 0 }, lines: [] });
    expect(result.rect).not.toBe(rect);
  });

  it("should leave a rectangle where it is when there is nothing to snap to", () => {
    const rect = { x: 12.5, y: -7, width: 30, height: 10 };

    expect(snapMove(rect, createSnapTargets([]), OPTIONS)).toEqual({ rect, delta: { x: 0, y: 0 }, lines: [] });
  });

  it("should bring the left side of a rectangle to a candidate", () => {
    const result = snapMove({ x: 97, y: 200, width: 20, height: 10 }, TARGETS, OPTIONS);

    expect(result.rect).toEqual({ x: 100, y: 200, width: 20, height: 10 });
    expect(result.delta).toEqual({ x: 3, y: 0 });
  });

  it("should bring the center of a rectangle to a candidate", () => {
    const result = snapMove({ x: 113, y: 200, width: 20, height: 10 }, TARGETS, OPTIONS);

    expect(result.rect).toEqual({ x: 115, y: 200, width: 20, height: 10 });
    expect(result.delta).toEqual({ x: 2, y: 0 });
  });

  it("should bring the right side of a rectangle to a candidate", () => {
    const result = snapMove({ x: 82, y: 200, width: 20, height: 10 }, TARGETS, OPTIONS);

    expect(result.rect).toEqual({ x: 80, y: 200, width: 20, height: 10 });
    expect(result.delta).toEqual({ x: -2, y: 0 });
  });

  it("should bring the top, the middle or the bottom of a rectangle to a candidate", () => {
    expect(snapMove({ x: 300, y: 98, width: 20, height: 50 }, TARGETS, OPTIONS).rect.y).toBe(100);
    expect(snapMove({ x: 300, y: 84, width: 20, height: 50 }, TARGETS, OPTIONS).rect.y).toBe(85);
    expect(snapMove({ x: 300, y: 72, width: 20, height: 50 }, TARGETS, OPTIONS).rect.y).toBe(70);
  });

  it("should snap each axis on its own", () => {
    expect(snapMove({ x: 97, y: 98, width: 20, height: 50 }, TARGETS, OPTIONS).delta).toEqual({ x: 3, y: 2 });
    expect(snapMove({ x: 97, y: 300, width: 20, height: 50 }, TARGETS, OPTIONS).delta).toEqual({ x: 3, y: 0 });
    expect(snapMove({ x: 300, y: 98, width: 20, height: 50 }, TARGETS, OPTIONS).delta).toEqual({ x: 0, y: 2 });
  });

  it("should snap to a candidate as far as the threshold, and to none further", () => {
    expect(snapMove({ x: 95, y: 200, width: 40, height: 10 }, TARGETS, OPTIONS).rect.x).toBe(100);
    expect(snapMove({ x: 94.9, y: 200, width: 40, height: 10 }, TARGETS, OPTIONS).rect.x).toBe(94.9);
    expect(snapMove({ x: 155, y: 200, width: 40, height: 10 }, TARGETS, OPTIONS).rect.x).toBe(150);
    expect(snapMove({ x: 155.1, y: 200, width: 40, height: 10 }, TARGETS, OPTIONS).rect.x).toBe(155.1);
  });

  it("should take the threshold in the units of the rectangles, whatever its size", () => {
    const rect = { x: 97, y: 200, width: 20, height: 10 };

    expect(snapMove(rect, TARGETS, { threshold: 3 }).rect.x).toBe(100);
    expect(snapMove(rect, TARGETS, { threshold: 2.5 }).rect.x).toBe(97);
    expect(snapMove(rect, TARGETS, { threshold: 0.01 }).rect.x).toBe(97);
  });

  it("should snap to the nearest of several candidates", () => {
    const targets = createSnapTargets(toGuideCandidates([
      { id: "far", axis: EAxis.X, position: 100 },
      { id: "near", axis: EAxis.X, position: 103 },
      { id: "further", axis: EAxis.X, position: 106 },
    ]));

    expect(snapMove({ x: 102, y: 0, width: 30, height: 10 }, targets, OPTIONS).rect.x).toBe(103);
    expect(snapMove({ x: 101, y: 0, width: 30, height: 10 }, targets, OPTIONS).rect.x).toBe(100);
    expect(snapMove({ x: 105, y: 0, width: 30, height: 10 }, targets, OPTIONS).rect.x).toBe(106);
  });

  it("should snap by whichever of its start, its center and its end is nearest to a candidate", () => {
    const targets = createSnapTargets(toGuideCandidates([
      { id: "left", axis: EAxis.X, position: 96 },
      { id: "center", axis: EAxis.X, position: 113 },
      { id: "right", axis: EAxis.X, position: 121 },
    ]));

    expect(snapMove({ x: 98, y: 0, width: 20, height: 10 }, targets, OPTIONS).rect.x).toBe(96);
    expect(snapMove({ x: 102.5, y: 0, width: 20, height: 10 }, targets, OPTIONS).rect.x).toBe(103);
    expect(snapMove({ x: 100, y: 0, width: 20, height: 10 }, targets, OPTIONS).rect.x).toBe(101);
  });

  it("should prefer, of two candidates as near as each other, the one on the left", () => {
    const targets = createSnapTargets(toGuideCandidates([
      { id: "right", axis: EAxis.X, position: 102 },
      { id: "left", axis: EAxis.X, position: 98 },
    ]));

    expect(snapMove({ x: 100, y: 0, width: 30, height: 10 }, targets, OPTIONS).rect.x).toBe(98);
  });

  it("should prefer, of two candidates as near as each other, the upper one", () => {
    const targets = createSnapTargets(toGuideCandidates([
      { id: "lower", axis: EAxis.Y, position: 102 },
      { id: "upper", axis: EAxis.Y, position: 98 },
    ]));

    expect(snapMove({ x: 0, y: 100, width: 10, height: 30 }, targets, OPTIONS).rect.y).toBe(98);
  });

  it("should prefer the left when its start and its end are as near to a candidate as each other", () => {
    const pulledLeft = createSnapTargets(toGuideCandidates([
      { id: "before", axis: EAxis.X, position: 98 },
      { id: "after", axis: EAxis.X, position: 122 },
    ]));
    const pulledRight = createSnapTargets(toGuideCandidates([
      { id: "before", axis: EAxis.X, position: 118 },
      { id: "after", axis: EAxis.X, position: 102 },
    ]));

    expect(snapMove({ x: 100, y: 0, width: 20, height: 10 }, pulledLeft, OPTIONS).rect.x).toBe(98);
    expect(snapMove({ x: 100, y: 0, width: 20, height: 10 }, pulledRight, OPTIONS).rect.x).toBe(98);
  });

  it("should give the line of the candidate it snapped to, from the rectangle to what the candidate came from", () => {
    const below = snapMove({ x: 97, y: 200, width: 20, height: 10 }, TARGETS, OPTIONS);
    const above = snapMove({ x: 97, y: 20, width: 20, height: 10 }, TARGETS, OPTIONS);
    const across = snapMove({ x: 97, y: 50, width: 20, height: 300 }, TARGETS, OPTIONS);

    expect(below.lines).toEqual([{ axis: EAxis.X, position: 100, start: 100, end: 210, source: ESnapSource.RECT, id: "box" }]);
    expect(above.lines).toEqual([{ axis: EAxis.X, position: 100, start: 20, end: 120, source: ESnapSource.RECT, id: "box" }]);
    expect(across.lines).toEqual([{ axis: EAxis.X, position: 100, start: 50, end: 350, source: ESnapSource.RECT, id: "box" }]);
  });

  it("should give a line that runs across for a candidate of the y axis", () => {
    const result = snapMove({ x: 300, y: 98, width: 20, height: 50 }, TARGETS, OPTIONS);

    expect(result.lines).toEqual([{ axis: EAxis.Y, position: 100, start: 100, end: 320, source: ESnapSource.RECT, id: "box" }]);
  });

  it("should give a line for every candidate the rectangle lies on, the x axis first and each axis by position", () => {
    const twin = { x: 100, y: 300, width: 10, height: 10 };
    const targets = createSnapTargets([...toRectCandidates(BOX, "box"), ...toRectCandidates(twin, "twin")]);
    const result = snapMove({ x: 98, y: 118, width: 50, height: 20 }, targets, OPTIONS);

    expect(result.rect).toEqual({ x: 100, y: 120, width: 50, height: 20 });
    expect(result.lines.map(line => [line.axis, line.position, line.id])).toEqual([
      [EAxis.X, 100, "box"],
      [EAxis.X, 100, "twin"],
      [EAxis.X, 125, "box"],
      [EAxis.X, 150, "box"],
      [EAxis.Y, 120, "box"],
    ]);
  });

  it("should give a line for a candidate the rectangle lies on without having snapped to it", () => {
    const result = snapMove({ x: 150, y: 300, width: 20, height: 10 }, TARGETS, { threshold: 0 });

    expect(result.delta).toEqual({ x: 0, y: 0 });
    expect(result.lines).toEqual([{ axis: EAxis.X, position: 150, start: 100, end: 310, source: ESnapSource.RECT, id: "box" }]);
  });

  it("should give a guide a line as long as the rectangle, since a guide has no ends", () => {
    const targets = createSnapTargets(toGuideCandidates([
      { id: "upright", axis: EAxis.X, position: 200 },
      { id: "level", axis: EAxis.Y, position: 60 },
    ]));
    const result = snapMove({ x: 198, y: 49, width: 20, height: 10 }, targets, OPTIONS);

    expect(result.rect).toEqual({ x: 200, y: 50, width: 20, height: 10 });
    expect(result.lines).toEqual([
      { axis: EAxis.X, position: 200, start: 50, end: 60, source: ESnapSource.GUIDE, id: "upright" },
      { axis: EAxis.Y, position: 60, start: 200, end: 220, source: ESnapSource.GUIDE, id: "level" },
    ]);
  });

  it("should snap to the edges of the frame", () => {
    const targets = createSnapTargets(toFrameCandidates(SCREEN));
    const corner = snapMove({ x: 2, y: 3, width: 100, height: 50 }, targets, OPTIONS);
    const opposite = snapMove({ x: 543, y: 396, width: 100, height: 50 }, targets, OPTIONS);

    expect(corner.rect).toEqual({ x: 0, y: 0, width: 100, height: 50 });
    expect(corner.lines).toEqual([
      { axis: EAxis.X, position: 0, start: 0, end: 448, source: ESnapSource.FRAME, id: null },
      { axis: EAxis.Y, position: 0, start: 0, end: 640, source: ESnapSource.FRAME, id: null },
    ]);
    expect(opposite.rect).toEqual({ x: 540, y: 398, width: 100, height: 50 });
  });

  it("should snap to the center of the frame", () => {
    const targets = createSnapTargets(toFrameCandidates(SCREEN));
    const result = snapMove({ x: 271, y: 200, width: 100, height: 50 }, targets, OPTIONS);

    expect(result.rect).toEqual({ x: 270, y: 199, width: 100, height: 50 });
    expect(result.lines.map(line => [line.axis, line.position])).toEqual([[EAxis.X, 320], [EAxis.Y, 224]]);
  });

  it("should stretch the line of the frame to a rectangle that sticks out of it", () => {
    const targets = createSnapTargets(toFrameCandidates(SCREEN));
    const result = snapMove({ x: 2, y: -30, width: 100, height: 520 }, targets, OPTIONS);

    expect(result.lines).toEqual([{ axis: EAxis.X, position: 0, start: -30, end: 490, source: ESnapSource.FRAME, id: null }]);
  });

  it("should put the left side exactly on the candidate, without the noise of a sum", () => {
    const targets = createSnapTargets(toGuideCandidates([{ id: "guide", axis: EAxis.X, position: 0.3 }]));

    expect(snapMove({ x: 0.1 + 0.1, y: 0, width: 7, height: 1 }, targets, OPTIONS).rect.x).toBe(0.3);
    expect(snapMove({ x: 1.1 + 2.2, y: 0, width: 7, height: 1 }, targets, OPTIONS).rect.x).toBe(0.3);
  });

  it("should leave a rectangle that lies on a candidate exactly where it is, whatever noise the sums carry", () => {
    const targets = createSnapTargets(toGuideCandidates([{ id: "guide", axis: EAxis.X, position: 0.1 + 0.2 }]));
    const result = snapMove({ x: 0.1, y: 0, width: 0.2, height: 1 }, targets, { threshold: 0.05 });

    expect(result.rect.x).toBe(0.1);
    expect(result.delta).toEqual({ x: 0, y: 0 });
    expect(result.lines).toHaveLength(1);
  });

  it("should take a candidate within the tolerance for one the rectangle lies on", () => {
    const targets = createSnapTargets(toGuideCandidates([{ id: "guide", axis: EAxis.X, position: 100.0000005 }]));
    const result = snapMove({ x: 100, y: 0, width: 20, height: 10 }, targets, OPTIONS);

    expect(result.rect.x).toBe(100);
    expect(result.lines).toEqual([{ axis: EAxis.X, position: 100.0000005, start: 0, end: 10, source: ESnapSource.GUIDE, id: "guide" }]);
  });

  it("should give one line for each candidate to a rectangle without a size, whose start, center and end are one", () => {
    const result = snapMove({ x: 99, y: 98, width: 0, height: 0 }, TARGETS, OPTIONS);

    expect(result.rect).toEqual({ x: 100, y: 100, width: 0, height: 0 });
    expect(result.lines.map(line => [line.axis, line.position])).toEqual([[EAxis.X, 100], [EAxis.Y, 100]]);
  });

  it("should snap to nothing with a threshold that is negative or not a number", () => {
    const rect = { x: 99, y: 200, width: 20, height: 10 };

    expect(snapMove(rect, TARGETS, { threshold: -1 }).rect).toEqual(rect);
    expect(snapMove(rect, TARGETS, { threshold: Number.NaN }).rect).toEqual(rect);
    expect(snapMove({ ...rect, x: 100 }, TARGETS, { threshold: -1 }).lines).toHaveLength(1);
  });

  it("should snap to a candidate however far with a threshold without end", () => {
    expect(snapMove({ x: -5000, y: 9000, width: 20, height: 10 }, TARGETS, { threshold: Infinity }).rect).toEqual({ x: 80, y: 120, width: 20, height: 10 });
  });

  describe("the grid", () => {
    it("should go to the grid by its left side and its top when there is nothing else to snap to", () => {
      const result = snapMove({ x: 13, y: 27, width: 25, height: 7 }, createSnapTargets([]), { threshold: 5, grid: GRID });

      expect(result).toEqual({ rect: { x: 16, y: 24, width: 25, height: 7 }, delta: { x: 3, y: -3 }, lines: [] });
    });

    it("should go to the grid however far its nearest line is", () => {
      const grid = { size: { x: 100, y: 100 }, origin: { x: 0, y: 0 } };
      const result = snapMove({ x: 149, y: 151, width: 25, height: 7 }, createSnapTargets([]), { threshold: 5, grid });

      expect(result.rect).toEqual({ x: 100, y: 200, width: 25, height: 7 });
    });

    it("should count the lines of the grid from its origin, with a size for each axis", () => {
      const grid = { size: { x: 10, y: 4 }, origin: { x: 5, y: 1 } };
      const result = snapMove({ x: 22, y: 22, width: 25, height: 7 }, createSnapTargets([]), { threshold: 5, grid });

      expect(result.rect).toEqual({ x: 25, y: 21, width: 25, height: 7 });
    });

    it("should snap to a candidate within the threshold rather than to the grid", () => {
      const result = snapMove({ x: 103, y: 99, width: 20, height: 50 }, CROSS, { threshold: 5, grid: GRID });

      expect(result.rect).toEqual({ x: 100, y: 100, width: 20, height: 50 });
    });

    it("should go to the grid when the nearest candidate is beyond the threshold", () => {
      const result = snapMove({ x: 107, y: 93, width: 80, height: 50 }, CROSS, { threshold: 5, grid: GRID });

      expect(result.rect).toEqual({ x: 104, y: 96, width: 80, height: 50 });
    });

    it("should choose between a candidate and the grid on each axis on its own", () => {
      const options = { threshold: 5, grid: GRID };

      expect(snapMove({ x: 98, y: 203, width: 20, height: 10 }, TARGETS, options).rect).toEqual({ x: 100, y: 200, width: 20, height: 10 });
      expect(snapMove({ x: 203, y: 98, width: 20, height: 50 }, TARGETS, options).rect).toEqual({ x: 200, y: 100, width: 20, height: 50 });
    });

    it("should stay on a candidate it lies on rather than leave it for the grid", () => {
      const result = snapMove({ x: 100, y: 300, width: 20, height: 10 }, TARGETS, { threshold: 5, grid: GRID });

      expect(result.rect.x).toBe(100);
      expect(result.delta.x).toBe(0);
    });

    it("should give the line of a candidate the grid happens to bring it onto", () => {
      const grid = { size: { x: 50, y: 50 }, origin: { x: 0, y: 0 } };
      const result = snapMove({ x: 97, y: 300, width: 20, height: 10 }, TARGETS, { threshold: 2, grid });

      expect(result.rect.x).toBe(100);
      expect(result.lines).toEqual([{ axis: EAxis.X, position: 100, start: 100, end: 310, source: ESnapSource.RECT, id: "box" }]);
    });

    it("should stay where it is on an axis the grid has no lines on", () => {
      const grid = { size: { x: 0, y: 8 }, origin: { x: 0, y: 0 } };
      const result = snapMove({ x: 13.37, y: 27, width: 25, height: 7 }, createSnapTargets([]), { threshold: 5, grid });

      expect(result.rect).toEqual({ x: 13.37, y: 24, width: 25, height: 7 });
    });

    it("should come out of a grid of tenths without the noise of floats", () => {
      const grid = { size: { x: 0.1, y: 0.1 }, origin: { x: 0, y: 0 } };
      const result = snapMove({ x: 0.29, y: 0.1 + 0.2, width: 1, height: 1 }, createSnapTargets([]), { threshold: 0.01, grid });

      expect(result.rect).toEqual({ x: 0.3, y: 0.3, width: 1, height: 1 });
    });
  });
});
