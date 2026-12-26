import type { TNullable } from "@eoussama/core";

import type { IGrid } from "../../src/types/grid.type.ts";
import type { IRect } from "../../src/types/rect.type.ts";
import type { ISnapOptions } from "../../src/types/snap.type.ts";

import { describe, expect, it } from "vitest";

import { EAxis } from "../../src/enums/axis.enum.ts";
import { EHandle } from "../../src/enums/handle.enum.ts";
import { ESnapSource } from "../../src/enums/snap-source.enum.ts";
import { createSnapTargets, toFrameCandidates, toGuideCandidates, toRectCandidates } from "../../src/helpers/candidate.helper.ts";
import { snapMove, snapResize } from "../../src/helpers/snap.helper.ts";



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

    expect(result).toEqual({ rect, delta: { x: 0, y: 0 }, lines: [], gaps: [] });
    expect(result.rect).not.toBe(rect);
  });

  it("should leave a rectangle where it is when there is nothing to snap to", () => {
    const rect = { x: 12.5, y: -7, width: 30, height: 10 };

    expect(snapMove(rect, createSnapTargets([]), OPTIONS)).toEqual({ rect, delta: { x: 0, y: 0 }, lines: [], gaps: [] });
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

  it("should prefer the left of two candidates that only the noise of floats tells apart", () => {
    const around = createSnapTargets(toGuideCandidates([
      { id: "left", axis: EAxis.X, position: 0.3 },
      { id: "right", axis: EAxis.X, position: 0.5 },
    ]));
    const outside = createSnapTargets(toGuideCandidates([
      { id: "left", axis: EAxis.X, position: 0 },
      { id: "right", axis: EAxis.X, position: 1.2 },
    ]));

    expect(0.5 - 0.4).toBeLessThan(0.4 - 0.3);
    expect(snapMove({ x: 0.4, y: 0, width: 7, height: 1 }, around, { threshold: 0.2 }).rect.x).toBe(0.3);
    expect((1.2 - 1) - 0.1).toBeLessThan(0.1 - 0);
    expect(snapMove({ x: 0.1, y: 0, width: 1, height: 1 }, outside, { threshold: 0.2 }).rect.x).toBe(0);
  });

  describe("a guide beside something else", () => {
    /**
     * @description
     * Lay an upright guide down beside a rectangle that stands still, which has no width and so one candidate across
     *
     * @param guide - Where the guide is on the x axis
     * @param other - Where the rectangle is
     * @returns The two, as what a rectangle can snap to
     */
    function beside(guide: number, other: number) {
      return createSnapTargets([...toRectCandidates({ x: other, y: 300, width: 0, height: 20 }, "other"), ...toGuideCandidates([{ id: "guide", axis: EAxis.X, position: guide }])]);
    }

    it("should be what a rectangle snaps to where the two are as near, on whichever side it is", () => {
      const rect = { x: 100, y: 0, width: 30, height: 10 };

      expect(snapMove(rect, beside(103, 97), OPTIONS).rect.x).toBe(103);
      expect(snapMove(rect, beside(97, 103), OPTIONS).rect.x).toBe(97);
    });

    it("should be so for its end and its center as well", () => {
      const rect = { x: 100, y: 0, width: 30, height: 10 };

      expect(snapMove(rect, beside(133, 97), OPTIONS).rect.x).toBe(103);
      expect(snapMove(rect, beside(118, 97), OPTIONS).rect.x).toBe(103);
      expect(snapMove(rect, beside(118, 127), OPTIONS).rect.x).toBe(103);
    });

    it("should be so where only the noise of floats tells which is nearer", () => {
      expect(0.5 - 0.4).toBeLessThan(0.4 - 0.3);
      expect(snapMove({ x: 0.4, y: 0, width: 7, height: 1 }, beside(0.3, 0.5), { threshold: 0.2 }).rect.x).toBe(0.3);
      expect(snapMove({ x: 0.4, y: 0, width: 7, height: 1 }, beside(0.5, 0.3), { threshold: 0.2 }).rect.x).toBe(0.5);
    });

    it("should be so where the guide lies on a candidate of something else, whichever of them was given first", () => {
      const edge = toRectCandidates({ x: 103, y: 300, width: 0, height: 20 }, "edge");
      const other = toRectCandidates({ x: 97, y: 300, width: 0, height: 20 }, "other");
      const guide = toGuideCandidates([{ id: "guide", axis: EAxis.X, position: 103 }]);
      const rect = { x: 100, y: 0, width: 30, height: 10 };

      expect(snapMove(rect, createSnapTargets([...edge, ...guide, ...other]), OPTIONS).rect.x).toBe(103);
      expect(snapMove(rect, createSnapTargets([...guide, ...edge, ...other]), OPTIONS).rect.x).toBe(103);
    });

    it("should not be where something else is nearer, or the guide is beyond the threshold", () => {
      const rect = { x: 100, y: 0, width: 30, height: 10 };

      expect(snapMove(rect, beside(103, 98), OPTIONS).rect.x).toBe(98);
      expect(snapMove(rect, beside(106, 95), OPTIONS).rect.x).toBe(95);
    });

    it("should be told apart in the lines by where they came from", () => {
      const result = snapMove({ x: 100, y: 0, width: 30, height: 10 }, beside(103, 103), OPTIONS);

      expect(result.lines.map(({ source, id }) => [source, id])).toEqual([[ESnapSource.RECT, "other"], [ESnapSource.GUIDE, "guide"]]);
    });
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

      expect(result).toEqual({ rect: { x: 16, y: 24, width: 25, height: 7 }, delta: { x: 3, y: -3 }, lines: [], gaps: [] });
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
      const lost = { size: { x: 8, y: 8 }, origin: { x: 0, y: Number.NaN } };
      const result = snapMove({ x: 13.37, y: 27, width: 25, height: 7 }, createSnapTargets([]), { threshold: 5, grid });

      expect(result.rect).toEqual({ x: 13.37, y: 24, width: 25, height: 7 });
      expect(snapMove({ x: 13.37, y: 27, width: 25, height: 7 }, createSnapTargets([]), { threshold: 5, grid: lost }).rect).toEqual({ x: 16, y: 27, width: 25, height: 7 });
    });

    it("should come out of a grid of tenths without the noise of floats", () => {
      const grid = { size: { x: 0.1, y: 0.1 }, origin: { x: 0, y: 0 } };
      const result = snapMove({ x: 0.29, y: 0.1 + 0.2, width: 1, height: 1 }, createSnapTargets([]), { threshold: 0.01, grid });

      expect(result.rect).toEqual({ x: 0.3, y: 0.3, width: 1, height: 1 });
    });
  });

  describe("equal spacing", () => {
    /**
     * @description
     * A neighbor from 0 to 20 across, and from 0 to 20 down as the other two are
     */
    const FIRST: IRect = { x: 0, y: 0, width: 20, height: 20 };

    /**
     * @description
     * A neighbor from 30 to 50 across, which leaves a gap of 10 after the first
     */
    const SECOND: IRect = { x: 30, y: 0, width: 20, height: 20 };

    /**
     * @description
     * A neighbor from 100 to 120 across, which leaves a gap of 50 after the second
     */
    const THIRD: IRect = { x: 100, y: 0, width: 20, height: 20 };

    /**
     * @description
     * The first two neighbors, with nothing to snap to but their spacing
     */
    const PAIR = createSnapTargets([], [FIRST, SECOND]);

    /**
     * @description
     * The three neighbors, with nothing to snap to but their spacing
     */
    const TRIO = createSnapTargets([], [FIRST, SECOND, THIRD]);

    it("should snap after the last neighbor, where its gap is as wide as the gap before", () => {
      const result = snapMove({ x: 62, y: 5, width: 15, height: 10 }, PAIR, OPTIONS);

      expect(result).toEqual({
        rect: { x: 60, y: 5, width: 15, height: 10 },
        delta: { x: -2, y: 0 },
        lines: [],
        gaps: [
          { axis: EAxis.X, start: 50, end: 60, position: 10 },
          { axis: EAxis.X, start: 20, end: 30, position: 10 },
        ],
      });
    });

    it("should snap before the first neighbor, where its gap is as wide as the gap after", () => {
      const result = snapMove({ x: -27, y: 5, width: 15, height: 10 }, PAIR, OPTIONS);

      expect(result.rect.x).toBe(-25);
      expect(result.gaps).toEqual([
        { axis: EAxis.X, start: -10, end: 0, position: 10 },
        { axis: EAxis.X, start: 20, end: 30, position: 10 },
      ]);
    });

    it("should snap between two neighbors, where its gaps with them are as wide as each other", () => {
      const result = snapMove({ x: 66, y: 5, width: 15, height: 10 }, createSnapTargets([], [SECOND, THIRD]), OPTIONS);

      expect(result.rect.x).toBe(67.5);
      expect(result.gaps).toEqual([
        { axis: EAxis.X, start: 50, end: 67.5, position: 10 },
        { axis: EAxis.X, start: 82.5, end: 100, position: 10 },
      ]);
    });

    it("should snap between two neighbors, where its gap with one of them is as wide as a gap of the row", () => {
      const afterSecond = snapMove({ x: 62, y: 5, width: 15, height: 10 }, TRIO, OPTIONS);
      const beforeThird = snapMove({ x: 73, y: 5, width: 15, height: 10 }, TRIO, OPTIONS);

      expect(afterSecond.rect.x).toBe(60);
      expect(afterSecond.gaps).toEqual([
        { axis: EAxis.X, start: 50, end: 60, position: 10 },
        { axis: EAxis.X, start: 20, end: 30, position: 10 },
      ]);
      expect(beforeThird.rect.x).toBe(75);
      expect(beforeThird.gaps).toEqual([
        { axis: EAxis.X, start: 90, end: 100, position: 10 },
        { axis: EAxis.X, start: 20, end: 30, position: 10 },
      ]);
    });

    it("should give its two gaps and the gap of the row when all three are as wide", () => {
      const fourth = { x: 85, y: 0, width: 20, height: 20 };
      const result = snapMove({ x: 61, y: 5, width: 15, height: 10 }, createSnapTargets([], [FIRST, SECOND, fourth]), OPTIONS);

      expect(result.rect.x).toBe(60);
      expect(result.gaps).toEqual([
        { axis: EAxis.X, start: 50, end: 60, position: 10 },
        { axis: EAxis.X, start: 75, end: 85, position: 10 },
        { axis: EAxis.X, start: 20, end: 30, position: 10 },
      ]);
    });

    it("should snap to the nearest of the gaps of a row, and to the left one of two as near", () => {
      const wide = { x: 80, y: 0, width: 20, height: 20 };
      const targets = createSnapTargets([], [FIRST, SECOND, wide]);

      expect(snapMove({ x: 112, y: 5, width: 15, height: 10 }, targets, OPTIONS).rect.x).toBe(110);
      expect(snapMove({ x: 127, y: 5, width: 15, height: 10 }, targets, OPTIONS).rect.x).toBe(130);
      expect(snapMove({ x: 120, y: 5, width: 15, height: 10 }, targets, { threshold: 10 }).rect.x).toBe(110);
    });

    it("should give every gap of the row that is as wide, from left to right, and none that is not", () => {
      const third = { x: 60, y: 0, width: 20, height: 20 };
      const fourth = { x: 95, y: 0, width: 20, height: 20 };
      const result = snapMove({ x: 126, y: 5, width: 15, height: 10 }, createSnapTargets([], [fourth, third, SECOND, FIRST]), OPTIONS);

      expect(result.rect.x).toBe(125);
      expect(result.gaps).toEqual([
        { axis: EAxis.X, start: 115, end: 125, position: 10 },
        { axis: EAxis.X, start: 20, end: 30, position: 10 },
        { axis: EAxis.X, start: 50, end: 60, position: 10 },
      ]);
    });

    it("should snap after a neighbor only where it still fits before the next", () => {
      const next = { x: 170, y: 0, width: 20, height: 20 };
      const tight = createSnapTargets([], [FIRST, { x: 36, y: 0, width: 104, height: 20 }, next]);
      const exact = createSnapTargets([], [FIRST, { x: 35, y: 0, width: 105, height: 20 }, next]);

      expect(snapMove({ x: 155, y: 5, width: 15, height: 10 }, tight, OPTIONS)).toEqual({
        rect: { x: 155, y: 5, width: 15, height: 10 },
        delta: { x: 0, y: 0 },
        lines: [],
        gaps: [],
      });
      expect(snapMove({ x: 139.5, y: 5, width: 15, height: 10 }, tight, OPTIONS).rect.x).toBe(139.5);
      expect(snapMove({ x: 154, y: 5, width: 15, height: 10 }, exact, OPTIONS).rect.x).toBe(155);
      expect(snapMove({ x: 141, y: 5, width: 15, height: 10 }, exact, OPTIONS).rect.x).toBe(140);
    });

    it("should give no gap where the rectangle touches a neighbor", () => {
      const next = { x: 170, y: 0, width: 20, height: 20 };
      const targets = createSnapTargets([], [FIRST, { x: 35, y: 0, width: 105, height: 20 }, next]);
      const result = snapMove({ x: 154, y: 5, width: 15, height: 10 }, targets, OPTIONS);

      expect(result.gaps).toEqual([
        { axis: EAxis.X, start: 140, end: 155, position: 10 },
        { axis: EAxis.X, start: 20, end: 35, position: 10 },
      ]);
    });

    it("should space a rectangle with the neighbors that share a stretch of the other axis with it, and with no other", () => {
      expect(snapMove({ x: 62, y: 200, width: 15, height: 10 }, PAIR, OPTIONS).rect.x).toBe(62);
      expect(snapMove({ x: 62, y: 20, width: 15, height: 10 }, PAIR, OPTIONS).rect.x).toBe(62);
      expect(snapMove({ x: 62, y: -10, width: 15, height: 10 }, PAIR, OPTIONS).rect.x).toBe(62);
      expect(snapMove({ x: 62, y: 19.5, width: 15, height: 10 }, PAIR, OPTIONS).rect.x).toBe(60);
      expect(snapMove({ x: 62, y: -9.5, width: 15, height: 10 }, PAIR, OPTIONS).rect.x).toBe(60);
    });

    it("should leave out of a row a neighbor on another row, and the gaps it has", () => {
      const below = { x: 54, y: 300, width: 20, height: 20 };
      const result = snapMove({ x: 62, y: 5, width: 15, height: 10 }, createSnapTargets([], [FIRST, SECOND, below]), OPTIONS);

      expect(result.rect.x).toBe(60);
      expect(result.gaps).toHaveLength(2);
    });

    it("should space a rectangle from top to bottom on the y axis", () => {
      const targets = createSnapTargets([], [{ x: 0, y: 0, width: 20, height: 20 }, { x: 0, y: 30, width: 20, height: 20 }]);
      const result = snapMove({ x: 5, y: 62, width: 10, height: 15 }, targets, OPTIONS);

      expect(result.rect).toEqual({ x: 5, y: 60, width: 10, height: 15 });
      expect(result.gaps).toEqual([
        { axis: EAxis.Y, start: 50, end: 60, position: 10 },
        { axis: EAxis.Y, start: 20, end: 30, position: 10 },
      ]);
    });

    it("should take neighbors that touch or overlap for one block, with no gap inside", () => {
      const over = { x: 10, y: 0, width: 30, height: 20 };
      const touching = { x: 40, y: 0, width: 5, height: 20 };
      const last = { x: 55, y: 0, width: 20, height: 20 };
      const result = snapMove({ x: 87, y: 5, width: 15, height: 10 }, createSnapTargets([], [FIRST, over, touching, last]), OPTIONS);

      expect(result.rect.x).toBe(85);
      expect(result.gaps).toEqual([
        { axis: EAxis.X, start: 75, end: 85, position: 10 },
        { axis: EAxis.X, start: 45, end: 55, position: 10 },
      ]);
    });

    it("should end a block where its longest neighbor ends, not its last", () => {
      const long = { x: 0, y: 0, width: 100, height: 20 };
      const inside = { x: 20, y: 5, width: 10, height: 5 };
      const next = { x: 120, y: 0, width: 20, height: 20 };
      const result = snapMove({ x: 158, y: 5, width: 15, height: 10 }, createSnapTargets([], [long, inside, next]), OPTIONS);

      expect(result.rect.x).toBe(160);
      expect(result.gaps).toEqual([
        { axis: EAxis.X, start: 140, end: 160, position: 10 },
        { axis: EAxis.X, start: 100, end: 120, position: 10 },
      ]);
    });

    it("should not space a rectangle whose center is over a neighbor", () => {
      const result = snapMove({ x: 37, y: 5, width: 10, height: 10 }, TRIO, OPTIONS);

      expect(result.rect.x).toBe(37);
      expect(result.gaps).toEqual([]);
    });

    it("should draw a gap in the middle of what its two rectangles share of the other axis, or of what lies between them", () => {
      const upper = { x: 0, y: 0, width: 20, height: 10 };
      const lower = { x: 30, y: 20, width: 20, height: 10 };
      const result = snapMove({ x: 62, y: 5, width: 15, height: 20 }, createSnapTargets([], [upper, lower]), OPTIONS);

      expect(result.gaps).toEqual([
        { axis: EAxis.X, start: 50, end: 60, position: 22.5 },
        { axis: EAxis.X, start: 20, end: 30, position: 15 },
      ]);
    });

    it("should draw a gap up to the first given of the neighbors that start in one place", () => {
      const upper = { x: 30, y: 0, width: 20, height: 8 };
      const lower = { x: 30, y: 12, width: 20, height: 8 };
      const rect = { x: 0, y: 0, width: 20, height: 20 };

      expect(snapMove(rect, createSnapTargets([], [upper, lower, THIRD, { ...THIRD, x: 130 }]), OPTIONS).gaps[0]).toEqual({ axis: EAxis.X, start: 20, end: 30, position: 4 });
      expect(snapMove(rect, createSnapTargets([], [lower, upper, THIRD, { ...THIRD, x: 130 }]), OPTIONS).gaps[0]).toEqual({ axis: EAxis.X, start: 20, end: 30, position: 16 });
    });

    it("should draw its own gaps where the rectangle ends up on the other axis", () => {
      const targets = createSnapTargets(toGuideCandidates([{ id: "level", axis: EAxis.Y, position: 6 }]), [FIRST, SECOND]);
      const result = snapMove({ x: 62, y: 5, width: 15, height: 10 }, targets, OPTIONS);

      expect(result.rect).toEqual({ x: 60, y: 6, width: 15, height: 10 });
      expect(result.gaps).toEqual([
        { axis: EAxis.X, start: 50, end: 60, position: 11 },
        { axis: EAxis.X, start: 20, end: 30, position: 10 },
      ]);
    });

    it("should snap to whichever is nearer of a candidate and an even gap, to a guide where they are as near, and to the left one otherwise", () => {
      /**
       * @description
       * Lay an upright guide beside the two neighbors
       *
       * @param position - Where the guide is on the x axis
       * @returns The neighbors and the guide, as what a rectangle can snap to
       */
      function withGuide(position: number) {
        return createSnapTargets(toGuideCandidates([{ id: "guide", axis: EAxis.X, position }]), [FIRST, SECOND]);
      }

      const rect = { x: 62, y: 5, width: 15, height: 10 };
      const toGuide = snapMove(rect, withGuide(63), OPTIONS);
      const toGap = snapMove(rect, withGuide(65.5), OPTIONS);
      const toBoth = snapMove(rect, withGuide(60), OPTIONS);
      const post = toRectCandidates({ x: 64, y: 300, width: 0, height: 0 }, "post");

      expect(toGuide.rect.x).toBe(63);
      expect(toGuide.lines).toHaveLength(1);
      expect(toGuide.gaps).toEqual([]);
      expect(toGap.rect.x).toBe(60);
      expect(toGap.lines).toEqual([]);
      expect(toGap.gaps).toHaveLength(2);
      expect(snapMove(rect, withGuide(64), OPTIONS).rect.x).toBe(64);
      expect(snapMove(rect, createSnapTargets(post, [FIRST, SECOND]), OPTIONS).rect.x).toBe(60);
      expect(toBoth.rect.x).toBe(60);
      expect(toBoth.lines).toHaveLength(1);
      expect(toBoth.gaps).toHaveLength(2);
    });

    it("should snap to an even gap within the threshold rather than to the grid, and to the grid beyond it", () => {
      const options = { threshold: 5, grid: GRID };

      expect(snapMove({ x: 62, y: 5, width: 15, height: 10 }, PAIR, options).rect.x).toBe(60);
      expect(snapMove({ x: 70, y: 5, width: 15, height: 10 }, PAIR, options).rect.x).toBe(72);
    });

    it("should give the gaps of a rectangle that is evenly spaced without having snapped", () => {
      const result = snapMove({ x: 60, y: 5, width: 15, height: 10 }, PAIR, { threshold: 0 });

      expect(result.delta).toEqual({ x: 0, y: 0 });
      expect(result.gaps).toHaveLength(2);
    });

    it("should leave an evenly spaced rectangle exactly where it is, whatever noise the sums carry", () => {
      const targets = createSnapTargets([], [{ x: 0.1, y: 0, width: 0.1, height: 1 }, { x: 0.5, y: 0, width: 0.1, height: 1 }]);
      const result = snapMove({ x: 0.9, y: 0, width: 0.1, height: 1 }, targets, { threshold: 0.05 });

      expect(0.5 + 0.1 + (0.5 - (0.1 + 0.1))).not.toBe(0.9);
      expect(result.rect.x).toBe(0.9);
      expect(result.delta).toEqual({ x: 0, y: 0 });
      expect(result.gaps).toHaveLength(2);
    });

    it("should space a rectangle without a height that lies across its neighbors", () => {
      const result = snapMove({ x: 62, y: 10, width: 15, height: 0 }, PAIR, OPTIONS);

      expect(result.rect.x).toBe(60);
      expect(result.gaps).toEqual([
        { axis: EAxis.X, start: 50, end: 60, position: 10 },
        { axis: EAxis.X, start: 20, end: 30, position: 10 },
      ]);
    });
  });
});

describe("snapResize", () => {
  /**
   * @description
   * A rectangle being resized, from 200 to 250 across and from 200 to 230 down
   */
  const RECT: IRect = { x: 200, y: 200, width: 50, height: 30 };

  /**
   * @description
   * A guide a little outside each side of the rectangle: 3 to its left, 2 to its right, 2 above it and 3 below it
   */
  const AROUND = createSnapTargets(toGuideCandidates([
    { id: "left", axis: EAxis.X, position: 197 },
    { id: "right", axis: EAxis.X, position: 252 },
    { id: "top", axis: EAxis.Y, position: 198 },
    { id: "bottom", axis: EAxis.Y, position: 233 },
  ]));

  /**
   * @description
   * Lay upright guides down, as all a rectangle can snap to
   *
   * @param positions - Where the guides are on the x axis
   * @returns The guides, as what a rectangle can snap to
   */
  function upright(...positions: Array<number>) {
    return createSnapTargets(toGuideCandidates(positions.map(position => ({ id: `x${position}`, axis: EAxis.X, position }))));
  }

  it("should snap the edges its handle drags, and leave the others where they are", () => {
    const cases = [
      [EHandle.TOP_LEFT, { x: 197, y: 198, width: 53, height: 32 }, { x: -3, y: -2 }],
      [EHandle.TOP, { x: 200, y: 198, width: 50, height: 32 }, { x: 0, y: -2 }],
      [EHandle.TOP_RIGHT, { x: 200, y: 198, width: 52, height: 32 }, { x: 2, y: -2 }],
      [EHandle.RIGHT, { x: 200, y: 200, width: 52, height: 30 }, { x: 2, y: 0 }],
      [EHandle.BOTTOM_RIGHT, { x: 200, y: 200, width: 52, height: 33 }, { x: 2, y: 3 }],
      [EHandle.BOTTOM, { x: 200, y: 200, width: 50, height: 33 }, { x: 0, y: 3 }],
      [EHandle.BOTTOM_LEFT, { x: 197, y: 200, width: 53, height: 33 }, { x: -3, y: 3 }],
      [EHandle.LEFT, { x: 197, y: 200, width: 53, height: 30 }, { x: -3, y: 0 }],
    ] as const;

    for (const [handle, rect, delta] of cases) {
      const result = snapResize(RECT, handle, AROUND, OPTIONS);

      expect(result.rect).toEqual(rect);
      expect(result.delta).toEqual(delta);
    }
  });

  it("should leave a rectangle as it is when no candidate is near the edges its handle drags", () => {
    const result = snapResize(RECT, EHandle.BOTTOM_RIGHT, TARGETS, OPTIONS);

    expect(result).toEqual({ rect: RECT, delta: { x: 0, y: 0 }, lines: [], gaps: [] });
    expect(result.rect).not.toBe(RECT);
  });

  it("should snap an edge to a guide before anything else that is as near, on whichever side it is", () => {
    const edge = toRectCandidates({ x: 253, y: 400, width: 0, height: 20 }, "edge");
    const inner = toRectCandidates({ x: 247, y: 400, width: 0, height: 20 }, "inner");
    const guide = (position: number) => toGuideCandidates([{ id: "guide", axis: EAxis.X, position }]);

    expect(snapResize(RECT, EHandle.RIGHT, createSnapTargets([...guide(253), ...inner]), OPTIONS).rect.width).toBe(53);
    expect(snapResize(RECT, EHandle.RIGHT, createSnapTargets([...guide(247), ...edge]), OPTIONS).rect.width).toBe(47);
    expect(snapResize(RECT, EHandle.RIGHT, createSnapTargets([...inner, ...edge]), OPTIONS).rect.width).toBe(47);
    expect(snapResize(RECT, EHandle.RIGHT, createSnapTargets([...guide(254), ...inner]), OPTIONS).rect.width).toBe(47);
  });

  it("should give the lines of the candidates its dragged edges snapped to, x axis first", () => {
    const result = snapResize(RECT, EHandle.BOTTOM_RIGHT, AROUND, OPTIONS);

    expect(result.lines).toEqual([
      { axis: EAxis.X, position: 252, start: 200, end: 233, source: ESnapSource.GUIDE, id: "right" },
      { axis: EAxis.Y, position: 233, start: 200, end: 252, source: ESnapSource.GUIDE, id: "bottom" },
    ]);
  });

  it("should stretch a line from the resized rectangle to what its candidate came from", () => {
    const result = snapResize({ x: 30, y: 300, width: 68, height: 40 }, EHandle.RIGHT, TARGETS, OPTIONS);

    expect(result.rect).toEqual({ x: 30, y: 300, width: 70, height: 40 });
    expect(result.lines).toEqual([{ axis: EAxis.X, position: 100, start: 100, end: 340, source: ESnapSource.RECT, id: "box" }]);
  });

  it("should snap neither the center nor an edge that stays still, and give them no line", () => {
    const targets = upright(200, 222, 225);
    const result = snapResize(RECT, EHandle.RIGHT, targets, OPTIONS);

    expect(result.rect).toEqual(RECT);
    expect(result.lines).toEqual([]);
    expect(snapMove(RECT, targets, OPTIONS).lines).toHaveLength(2);
  });

  it("should give a line for a candidate a dragged edge lies on without having snapped to it", () => {
    const result = snapResize(RECT, EHandle.LEFT, upright(200), { threshold: 0 });

    expect(result.delta).toEqual({ x: 0, y: 0 });
    expect(result.lines).toEqual([{ axis: EAxis.X, position: 200, start: 200, end: 230, source: ESnapSource.GUIDE, id: "x200" }]);
  });

  it("should snap an edge to a candidate as far as the threshold, and to none further", () => {
    expect(snapResize(RECT, EHandle.RIGHT, upright(255), OPTIONS).rect.width).toBe(55);
    expect(snapResize(RECT, EHandle.RIGHT, upright(255.1), OPTIONS).rect.width).toBe(50);
    expect(snapResize(RECT, EHandle.LEFT, upright(195), OPTIONS).rect).toEqual({ x: 195, y: 200, width: 55, height: 30 });
    expect(snapResize(RECT, EHandle.LEFT, upright(194.9), OPTIONS).rect).toEqual(RECT);
  });

  it("should snap an edge to the nearest candidate, and to the left or the upper one of two as near", () => {
    const level = createSnapTargets(toGuideCandidates([
      { id: "lower", axis: EAxis.Y, position: 232 },
      { id: "upper", axis: EAxis.Y, position: 228 },
    ]));

    expect(snapResize(RECT, EHandle.RIGHT, upright(247, 251, 254), OPTIONS).rect.width).toBe(51);
    expect(snapResize(RECT, EHandle.RIGHT, upright(248, 252), OPTIONS).rect.width).toBe(48);
    expect(snapResize(RECT, EHandle.LEFT, upright(198, 202), OPTIONS).rect.x).toBe(198);
    expect(snapResize(RECT, EHandle.BOTTOM, level, OPTIONS).rect.height).toBe(28);
  });

  it("should snap an edge to the left of two candidates that only the noise of floats tells apart", () => {
    const result = snapResize({ x: 0.4, y: 0, width: 7, height: 1 }, EHandle.LEFT, upright(0.3, 0.5), { threshold: 0.2 });

    expect(0.5 - 0.4).toBeLessThan(0.4 - 0.3);
    expect(result.rect.x).toBe(0.3);
  });

  it("should keep the edge across from a dragged one where it is", () => {
    const left = snapResize(RECT, EHandle.LEFT, upright(203), OPTIONS).rect;
    const top = snapResize(RECT, EHandle.TOP, AROUND, OPTIONS).rect;

    expect(left).toEqual({ x: 203, y: 200, width: 47, height: 30 });
    expect(left.x + left.width).toBe(250);
    expect(top.y + top.height).toBe(230);
  });

  it("should never snap an edge onto the edge across from it, or past it", () => {
    const thin = { x: 200, y: 200, width: 3, height: 30 };

    expect(snapResize(thin, EHandle.RIGHT, upright(199, 200), OPTIONS).rect).toEqual(thin);
    expect(snapResize(thin, EHandle.RIGHT, upright(199, 200, 207), OPTIONS).rect.width).toBe(7);
    expect(snapResize(thin, EHandle.RIGHT, upright(201), OPTIONS).rect.width).toBe(1);
    expect(snapResize(thin, EHandle.LEFT, upright(203, 204), OPTIONS).rect).toEqual(thin);
    expect(snapResize(thin, EHandle.LEFT, upright(196, 203, 204), OPTIONS).rect).toEqual({ x: 196, y: 200, width: 7, height: 30 });
    expect(snapResize(thin, EHandle.LEFT, upright(202), OPTIONS).rect).toEqual({ x: 202, y: 200, width: 1, height: 30 });
  });

  it("should let an edge of a rectangle without a width snap outward only", () => {
    const flat = { x: 200, y: 200, width: 0, height: 30 };

    expect(snapResize(flat, EHandle.RIGHT, upright(197), OPTIONS).rect).toEqual(flat);
    expect(snapResize(flat, EHandle.RIGHT, upright(204), OPTIONS).rect).toEqual({ x: 200, y: 200, width: 4, height: 30 });
    expect(snapResize(flat, EHandle.LEFT, upright(204), OPTIONS).rect).toEqual(flat);
    expect(snapResize(flat, EHandle.LEFT, upright(197), OPTIONS).rect).toEqual({ x: 197, y: 200, width: 3, height: 30 });
  });

  it("should keep an edge of a rectangle without a width on a candidate it lies on, whichever edge it is", () => {
    const flat = { x: 200, y: 200, width: 0, height: 30 };

    expect(snapResize(flat, EHandle.RIGHT, upright(197, 200, 204), OPTIONS).rect).toEqual(flat);
    expect(snapResize(flat, EHandle.LEFT, upright(197, 200, 204), OPTIONS).rect).toEqual(flat);
    expect(snapResize(flat, EHandle.LEFT, upright(200), OPTIONS).lines).toHaveLength(1);
  });

  it("should snap the dragged edge of a rectangle dragged through itself, and leave the edge across from it where it is", () => {
    const byRight = { x: 200, y: 200, width: -50, height: 30 };
    const byLeft = { x: 260, y: 200, width: -50, height: 30 };
    const byBottom = { x: 200, y: 230, width: 50, height: -30 };

    expect(snapResize(byRight, EHandle.RIGHT, upright(147), OPTIONS)).toMatchObject({ rect: { x: 200, y: 200, width: -53, height: 30 }, delta: { x: -3, y: 0 } });
    expect(snapResize(byRight, EHandle.RIGHT, upright(152), OPTIONS)).toMatchObject({ rect: { x: 200, y: 200, width: -48, height: 30 }, delta: { x: 2, y: 0 } });
    expect(snapResize(byRight, EHandle.RIGHT, upright(148, 152), OPTIONS).rect.width).toBe(-52);
    expect(snapResize(byLeft, EHandle.LEFT, upright(263), OPTIONS)).toMatchObject({ rect: { x: 263, y: 200, width: -53, height: 30 }, delta: { x: 3, y: 0 } });
    expect(snapResize(byBottom, EHandle.BOTTOM, AROUND, OPTIONS)).toMatchObject({ rect: { x: 200, y: 230, width: 50, height: -32 }, delta: { x: 0, y: -2 } });
    expect(snapResize(byBottom, EHandle.TOP, AROUND, OPTIONS)).toMatchObject({ rect: { x: 200, y: 233, width: 50, height: -33 }, delta: { x: 0, y: 3 } });
  });

  it("should never snap the edge of a rectangle dragged through itself back onto the edge across from it, or past it", () => {
    const thin = { x: 200, y: 200, width: -3, height: 30 };

    expect(snapResize(thin, EHandle.RIGHT, upright(200, 201), OPTIONS).rect).toEqual(thin);
    expect(snapResize(thin, EHandle.RIGHT, upright(193, 200, 201), OPTIONS).rect.width).toBe(-7);
    expect(snapResize(thin, EHandle.RIGHT, upright(199), OPTIONS).rect.width).toBe(-1);
    expect(snapResize(thin, EHandle.LEFT, upright(196, 197), OPTIONS).rect).toEqual(thin);
    expect(snapResize(thin, EHandle.LEFT, upright(196, 197, 204), OPTIONS).rect).toEqual({ x: 204, y: 200, width: -7, height: 30 });
    expect(snapResize(thin, EHandle.LEFT, upright(198), OPTIONS).rect).toEqual({ x: 198, y: 200, width: -1, height: 30 });
  });

  it("should stretch a line across a rectangle dragged through itself, from where it ends to where it starts", () => {
    const result = snapResize({ x: 200, y: 230, width: 50, height: -30 }, EHandle.RIGHT, upright(252), OPTIONS);

    expect(result.lines).toEqual([{ axis: EAxis.X, position: 252, start: 200, end: 230, source: ESnapSource.GUIDE, id: "x252" }]);
    expect(snapResize({ x: 30, y: 340, width: 68, height: -40 }, EHandle.RIGHT, TARGETS, OPTIONS).lines).toEqual([
      { axis: EAxis.X, position: 100, start: 100, end: 340, source: ESnapSource.RECT, id: "box" },
    ]);
  });

  it("should put a dragged left side exactly on the candidate, without the noise of a sum", () => {
    const result = snapResize({ x: 0.1 + 0.1, y: 0, width: 7, height: 1 }, EHandle.LEFT, upright(0.3), OPTIONS);

    expect(result.rect.x).toBe(0.3);
  });

  it("should leave a dragged edge that lies on a candidate exactly where it is, whatever noise the sums carry", () => {
    const rect = { x: 0.1, y: 0, width: 0.2, height: 1 };
    const result = snapResize(rect, EHandle.RIGHT, upright(0.3), { threshold: 0.05 });

    expect(0.1 + 0.2).not.toBe(0.3);
    expect(result.rect).toEqual(rect);
    expect(result.delta).toEqual({ x: 0, y: 0 });
    expect(result.lines).toHaveLength(1);
  });

  it("should snap to nothing with a threshold that is negative or not a number", () => {
    expect(snapResize(RECT, EHandle.RIGHT, upright(251), { threshold: -1 }).rect).toEqual(RECT);
    expect(snapResize(RECT, EHandle.RIGHT, upright(251), { threshold: Number.NaN }).rect).toEqual(RECT);
  });

  it("should take no notice of the neighbors, which only a moved rectangle is spaced with", () => {
    const targets = createSnapTargets([], [{ x: 100, y: 200, width: 30, height: 30 }, { x: 150, y: 200, width: 30, height: 30 }]);
    const result = snapResize({ x: 198, y: 200, width: 50, height: 30 }, EHandle.LEFT, targets, OPTIONS);

    expect(result.rect.x).toBe(198);
    expect(result.gaps).toEqual([]);
  });

  describe("the grid", () => {
    it("should send the edges its handle drags to the grid, and leave the others where they are", () => {
      const rect = { x: 203, y: 203, width: 50, height: 30 };
      const options = { threshold: 5, grid: GRID };

      expect(snapResize(rect, EHandle.BOTTOM_RIGHT, createSnapTargets([]), options)).toEqual({
        rect: { x: 203, y: 203, width: 53, height: 29 },
        delta: { x: 3, y: -1 },
        lines: [],
        gaps: [],
      });
      expect(snapResize(rect, EHandle.TOP_LEFT, createSnapTargets([]), options).rect).toEqual({ x: 200, y: 200, width: 53, height: 33 });
      expect(snapResize(rect, EHandle.TOP, createSnapTargets([]), options).rect).toEqual({ x: 203, y: 200, width: 50, height: 33 });
    });

    it("should snap an edge to a candidate within the threshold rather than to the grid", () => {
      const result = snapResize({ x: 203, y: 203, width: 50, height: 30 }, EHandle.BOTTOM_RIGHT, upright(251), { threshold: 5, grid: GRID });

      expect(result.rect).toEqual({ x: 203, y: 203, width: 48, height: 29 });
    });

    it("should keep an edge on a candidate it lies on rather than send it to the grid", () => {
      const result = snapResize({ x: 203, y: 203, width: 50, height: 30 }, EHandle.RIGHT, upright(253), { threshold: 5, grid: GRID });

      expect(result.rect.width).toBe(50);
    });

    it("should not send an edge to a line of the grid on the edge across from it, or past it", () => {
      const thin = { x: 201, y: 201, width: 2, height: 2 };
      const options = { threshold: 5, grid: GRID };

      expect(snapResize(thin, EHandle.BOTTOM_RIGHT, createSnapTargets([]), options).rect).toEqual(thin);
      expect(snapResize(thin, EHandle.TOP_LEFT, createSnapTargets([]), options).rect).toEqual({ x: 200, y: 200, width: 3, height: 3 });
      expect(snapResize({ x: 205, y: 205, width: 2, height: 2 }, EHandle.TOP_LEFT, createSnapTargets([]), options).rect).toEqual({ x: 205, y: 205, width: 2, height: 2 });
      expect(snapResize({ x: 200, y: 200, width: 4, height: 4 }, EHandle.BOTTOM_RIGHT, createSnapTargets([]), options).rect).toEqual({ x: 200, y: 200, width: 8, height: 8 });
    });

    it("should send the edge of a rectangle dragged through itself to the grid on the side of the other it was dragged to", () => {
      const options = { threshold: 5, grid: GRID };

      expect(snapResize({ x: 205, y: 205, width: -4, height: -4 }, EHandle.BOTTOM_RIGHT, createSnapTargets([]), options).rect).toEqual({ x: 205, y: 205, width: -5, height: -5 });
      expect(snapResize({ x: 200, y: 200, width: -3, height: -3 }, EHandle.BOTTOM_RIGHT, createSnapTargets([]), options).rect).toEqual({ x: 200, y: 200, width: -3, height: -3 });
      expect(snapResize({ x: 195, y: 195, width: -4, height: -4 }, EHandle.TOP_LEFT, createSnapTargets([]), options).rect).toEqual({ x: 192, y: 192, width: -1, height: -1 });
    });

    it("should leave an edge where it is on an axis the grid has no lines on", () => {
      const grid = { size: { x: 0, y: 8 }, origin: { x: 0, y: 0 } };
      const lost = { size: { x: 8, y: 8 }, origin: { x: Number.NaN, y: 0 } };
      const result = snapResize({ x: 203, y: 203, width: 50, height: 30 }, EHandle.BOTTOM_RIGHT, createSnapTargets([]), { threshold: 5, grid });

      expect(result.rect).toEqual({ x: 203, y: 203, width: 50, height: 29 });
      expect(snapResize({ x: 203, y: 203, width: 50, height: 30 }, EHandle.BOTTOM_RIGHT, createSnapTargets([]), { threshold: 5, grid: lost }).rect).toEqual({ x: 203, y: 203, width: 50, height: 29 });
    });
  });

  describe("keeping the ratio", () => {
    /**
     * @description
     * A rectangle twice as wide as it is tall, from 200 to 260 across and from 200 to 230 down
     */
    const WIDE: IRect = { x: 200, y: 200, width: 60, height: 30 };

    /**
     * @description
     * A threshold of 5 units, with the ratio kept
     */
    const LOCKED = { threshold: 5, keepRatio: true };

    /**
     * @description
     * Lay one upright guide and one level guide down, as all a rectangle can snap to
     *
     * @param x - Where the upright guide is on the x axis, or null to leave it out
     * @param y - Where the level guide is on the y axis, or null to leave it out
     * @returns The guides, as what a rectangle can snap to
     */
    function guides(x: TNullable<number>, y: TNullable<number>) {
      return createSnapTargets(toGuideCandidates([
        ...(x === null ? [] : [{ id: "upright", axis: EAxis.X, position: x }]),
        ...(y === null ? [] : [{ id: "level", axis: EAxis.Y, position: y }]),
      ]));
    }

    it("should let the edge that snaps lead, and the other edge of a corner follow by the ratio", () => {
      const byWidth = snapResize(WIDE, EHandle.BOTTOM_RIGHT, guides(264, null), LOCKED);
      const byHeight = snapResize(WIDE, EHandle.BOTTOM_RIGHT, guides(null, 232), LOCKED);

      expect(byWidth.rect).toEqual({ x: 200, y: 200, width: 64, height: 32 });
      expect(byWidth.delta).toEqual({ x: 4, y: 2 });
      expect(byWidth.lines.map(line => line.id)).toEqual(["upright"]);
      expect(byHeight.rect).toEqual({ x: 200, y: 200, width: 64, height: 32 });
      expect(byHeight.delta).toEqual({ x: 4, y: 2 });
      expect(byHeight.lines.map(line => line.id)).toEqual(["level"]);
    });

    it("should shrink the rectangle by the ratio when the edge that leads moves inward", () => {
      expect(snapResize(WIDE, EHandle.BOTTOM_RIGHT, guides(256, null), LOCKED).rect).toEqual({ x: 200, y: 200, width: 56, height: 28 });
    });

    it("should move the edges the corner drags, and leave the corner across from it where it is", () => {
      expect(snapResize(WIDE, EHandle.TOP_LEFT, guides(196, null), LOCKED)).toMatchObject({ rect: { x: 196, y: 198, width: 64, height: 32 }, delta: { x: -4, y: -2 } });
      expect(snapResize(WIDE, EHandle.TOP_RIGHT, guides(null, 198), LOCKED)).toMatchObject({ rect: { x: 200, y: 198, width: 64, height: 32 }, delta: { x: 4, y: -2 } });
      expect(snapResize(WIDE, EHandle.BOTTOM_LEFT, guides(197, null), LOCKED)).toMatchObject({ rect: { x: 197, y: 200, width: 63, height: 31.5 }, delta: { x: -3, y: 1.5 } });
      expect(snapResize(WIDE, EHandle.BOTTOM_RIGHT, guides(null, 228), LOCKED)).toMatchObject({ rect: { x: 200, y: 200, width: 56, height: 28 }, delta: { x: -4, y: -2 } });
    });

    it("should let, of the two edges a corner drags, the one that takes the corner the less far lead", () => {
      const byHeight = snapResize(WIDE, EHandle.BOTTOM_RIGHT, guides(264, 231), LOCKED);
      const byWidth = snapResize(WIDE, EHandle.BOTTOM_RIGHT, guides(263, 232), LOCKED);

      expect(byHeight.rect).toEqual({ x: 200, y: 200, width: 62, height: 31 });
      expect(byHeight.lines.map(line => line.id)).toEqual(["level"]);
      expect(byWidth.rect).toEqual({ x: 200, y: 200, width: 63, height: 31.5 });
      expect(byWidth.lines.map(line => line.id)).toEqual(["upright"]);
    });

    it("should let the edge of the x axis lead when the two take the corner as far", () => {
      const result = snapResize(WIDE, EHandle.BOTTOM_RIGHT, guides(262, 229), LOCKED);

      expect(result.rect).toEqual({ x: 200, y: 200, width: 62, height: 31 });
      expect(result.lines.map(line => line.id)).toEqual(["upright"]);
    });

    it("should let the edge that goes to a guide lead where the two take the corner as far", () => {
      const square = { x: 200, y: 200, width: 30, height: 30 };
      const post = toRectCandidates({ x: 233, y: 400, width: 0, height: 0 }, "post");
      const shelf = toRectCandidates({ x: 400, y: 227, width: 0, height: 0 }, "shelf");
      const level = toGuideCandidates([{ id: "level", axis: EAxis.Y, position: 227 }]);

      expect(snapResize(square, EHandle.BOTTOM_RIGHT, createSnapTargets([...post, ...shelf]), LOCKED).rect.width).toBe(33);
      expect(snapResize(square, EHandle.BOTTOM_RIGHT, createSnapTargets([...post, ...level]), LOCKED).rect).toEqual({ x: 200, y: 200, width: 27, height: 27 });
      expect(snapResize(square, EHandle.BOTTOM_RIGHT, guides(233, 227), LOCKED).rect.width).toBe(33);
    });

    it("should not snap a corner where the edge that follows would go further than the threshold", () => {
      const long = { x: 0, y: 0, width: 300, height: 20 };

      expect(snapResize(WIDE, EHandle.BOTTOM_RIGHT, guides(null, 233), LOCKED)).toEqual({ rect: WIDE, delta: { x: 0, y: 0 }, lines: [], gaps: [] });
      expect(snapResize(WIDE, EHandle.BOTTOM_RIGHT, guides(null, 233), { threshold: 6, keepRatio: true }).rect).toEqual({ x: 200, y: 200, width: 66, height: 33 });
      expect(snapResize(long, EHandle.BOTTOM_RIGHT, guides(null, 24), LOCKED).rect).toEqual(long);
      expect(snapResize(long, EHandle.BOTTOM_RIGHT, guides(null, 20.2), LOCKED).rect).toEqual({ x: 0, y: 0, width: 303, height: 20.2 });
      expect(snapResize(long, EHandle.BOTTOM_RIGHT, guides(304, 24), LOCKED).rect.width).toBe(304);
    });

    it("should let a side lead as far as the threshold, however far the other axis follows", () => {
      const tall = { x: 200, y: 200, width: 20, height: 300 };

      expect(snapResize(tall, EHandle.RIGHT, guides(224, null), LOCKED).rect).toEqual({ x: 200, y: 170, width: 24, height: 360 });
    });

    it("should not snap the edge that follows, however near a candidate is", () => {
      const result = snapResize(WIDE, EHandle.BOTTOM_RIGHT, guides(262, 233), LOCKED);

      expect(result.rect).toEqual({ x: 200, y: 200, width: 62, height: 31 });
      expect(result.lines.map(line => line.id)).toEqual(["upright"]);
    });

    it("should give the line of a candidate the ratio happens to bring the edge that follows onto", () => {
      const result = snapResize(WIDE, EHandle.BOTTOM_RIGHT, guides(264, 232), LOCKED);

      expect(result.rect).toEqual({ x: 200, y: 200, width: 64, height: 32 });
      expect(result.lines.map(line => line.id)).toEqual(["upright", "level"]);
    });

    it("should keep the rectangle centered on the other axis when it is resized by a side", () => {
      const right = snapResize(WIDE, EHandle.RIGHT, guides(264, null), LOCKED);

      expect(right.rect).toEqual({ x: 200, y: 199, width: 64, height: 32 });
      expect(right.delta).toEqual({ x: 4, y: 0 });
      expect(right.lines).toEqual([{ axis: EAxis.X, position: 264, start: 199, end: 231, source: ESnapSource.GUIDE, id: "upright" }]);
      expect(snapResize(WIDE, EHandle.LEFT, guides(196, null), LOCKED)).toMatchObject({ rect: { x: 196, y: 199, width: 64, height: 32 }, delta: { x: -4, y: 0 } });
      expect(snapResize(WIDE, EHandle.TOP, guides(null, 197), LOCKED)).toMatchObject({ rect: { x: 197, y: 197, width: 66, height: 33 }, delta: { x: 0, y: -3 } });
      expect(snapResize(WIDE, EHandle.BOTTOM, guides(null, 233), LOCKED)).toMatchObject({ rect: { x: 197, y: 200, width: 66, height: 33 }, delta: { x: 0, y: 3 } });
    });

    it("should not snap or give a line on an axis a side handle drags no edge of", () => {
      const result = snapResize(WIDE, EHandle.RIGHT, guides(264, 199), LOCKED);

      expect(result.rect).toEqual({ x: 200, y: 199, width: 64, height: 32 });
      expect(result.lines.map(line => line.id)).toEqual(["upright"]);
      expect(snapResize(WIDE, EHandle.RIGHT, guides(null, 201), LOCKED).rect).toEqual(WIDE);
    });

    it("should leave a rectangle exactly as it is when nothing is near, whatever its ratio", () => {
      const rect = { x: 0.1, y: 0.7, width: 0.3, height: 0.1 };

      for (const handle of Object.values(EHandle)) {
        expect(snapResize(rect, handle, guides(50, 50), LOCKED)).toEqual({ rect, delta: { x: 0, y: 0 }, lines: [], gaps: [] });
      }
    });

    it("should leave a rectangle whose leading edge lies on a candidate exactly as it is", () => {
      const rect = { x: 0.1, y: 0.7, width: 0.2, height: 0.7 };
      const result = snapResize(rect, EHandle.BOTTOM_RIGHT, guides(0.3, null), { threshold: 0.05, keepRatio: true });

      expect(result.rect).toEqual(rect);
      expect(result.delta).toEqual({ x: 0, y: 0 });
      expect(result.lines).toHaveLength(1);
    });

    it("should let an edge lead to the grid only when neither edge has a candidate near", () => {
      const rect = { x: 0, y: 0, width: 30, height: 20 };
      const none = createSnapTargets([]);

      expect(snapResize(rect, EHandle.BOTTOM_RIGHT, none, { threshold: 10, keepRatio: true, grid: { size: { x: 9, y: 21 }, origin: { x: 0, y: 0 } } }).rect).toEqual({ x: 0, y: 0, width: 31.5, height: 21 });
      expect(snapResize(rect, EHandle.BOTTOM_RIGHT, none, { threshold: 10, keepRatio: true, grid: { size: { x: 9, y: 100 }, origin: { x: 0, y: 0 } } }).rect).toEqual({ x: 0, y: 0, width: 27, height: 18 });
      expect(snapResize(rect, EHandle.BOTTOM_RIGHT, guides(36, null), { threshold: 10, keepRatio: true, grid: { size: { x: 9, y: 22 }, origin: { x: 0, y: 0 } } }).rect).toEqual({ x: 0, y: 0, width: 36, height: 24 });
    });

    it("should keep the ratio of a rectangle dragged through itself, which stays inside out", () => {
      const across = snapResize({ x: 200, y: 200, width: -60, height: 30 }, EHandle.BOTTOM_RIGHT, guides(136, null), LOCKED);
      const both = snapResize({ x: 200, y: 200, width: -60, height: -30 }, EHandle.BOTTOM_RIGHT, guides(null, 168), LOCKED);
      const bySide = snapResize({ x: 200, y: 200, width: -60, height: 30 }, EHandle.RIGHT, guides(144, null), LOCKED);

      expect(across).toMatchObject({ rect: { x: 200, y: 200, width: -64, height: 32 }, delta: { x: -4, y: 2 } });
      expect(both).toMatchObject({ rect: { x: 200, y: 200, width: -64, height: -32 }, delta: { x: -4, y: -2 } });
      expect(bySide).toMatchObject({ rect: { x: 200, y: 201, width: -56, height: 28 }, delta: { x: 4, y: 0 } });
    });

    it("should let each edge snap on its own when the rectangle has no width or no height, and so no ratio", () => {
      const flat = snapResize({ x: 200, y: 200, width: 0, height: 30 }, EHandle.BOTTOM_RIGHT, guides(204, 232), LOCKED);
      const thin = snapResize({ x: 200, y: 200, width: 60, height: 0 }, EHandle.BOTTOM_RIGHT, guides(264, 202), LOCKED);

      expect(flat.rect).toEqual({ x: 200, y: 200, width: 4, height: 32 });
      expect(thin.rect).toEqual({ x: 200, y: 200, width: 64, height: 2 });
    });

    it("should let each edge snap on its own when the ratio is not kept", () => {
      const targets = guides(264, 231);

      expect(snapResize(WIDE, EHandle.BOTTOM_RIGHT, targets, { threshold: 5, keepRatio: false }).rect).toEqual({ x: 200, y: 200, width: 64, height: 31 });
      expect(snapResize(WIDE, EHandle.BOTTOM_RIGHT, targets, { threshold: 5 }).rect).toEqual({ x: 200, y: 200, width: 64, height: 31 });
    });
  });
});

describe("snapping among as many rectangles as a server holds for one player", () => {
  /**
   * @description
   * How many rectangles there are: 2,048 for the global TextDraws and 256 for the player's own
   */
  const COUNT = 2304;

  /**
   * @description
   * How many calls are timed
   */
  const CALLS = 2000;

  /**
   * @description
   * How long a call may take on average, in milliseconds.
   * A quarter of one leaves a slow machine room, and is still well under the millisecond a move of the pointer can spare.
   */
  const BUDGET = 0.25;

  /**
   * @description
   * How many runs the calls are timed in. The fastest run counts, so that a machine busy with something else
   * for a part of the test does not count against the code.
   */
  const RUNS = 10;

  /**
   * @description
   * Time a call at its fastest: the calls are made in runs, and the run that took the least is the one that tells
   *
   * @param call - What is timed
   * @returns How long one call took on average in the fastest run, in milliseconds
   */
  function timeCall(call: () => void): number {
    const perRun = CALLS / RUNS;
    let fastest = Infinity;

    for (let run = 0; run < RUNS; run++) {
      const started = Date.now();

      for (let made = 0; made < perRun; made++) {
        call();
      }

      fastest = Math.min(fastest, (Date.now() - started) / perRun);
    }

    return fastest;
  }

  /**
   * @description
   * Make a source of numbers from 0 to 1 that look random and are the same on every run
   *
   * @param seed - The number the source starts from
   * @returns A function that gives the next number each time it is called
   */
  function createRandom(seed: number): () => number {
    let state = seed;

    return () => {
      state = (Math.imul(state, 1664525) + 1013904223) >>> 0;

      return state / 0x100000000;
    };
  }

  /**
   * @description
   * Scatter the rectangles over the screen, in many sizes, and lay them out as what a rectangle can snap to,
   * with the screen and two guides
   *
   * @returns The rectangles, the screen and the guides, as candidates and as neighbors
   */
  function scatter() {
    const random = createRandom(1);
    const rects = Array.from({ length: COUNT }, () => ({ x: random() * 600, y: random() * 420, width: 5 + random() * 55, height: 5 + random() * 25 }));

    return createSnapTargets([
      ...rects.flatMap((rect, index) => toRectCandidates(rect, `rect-${index}`)),
      ...toFrameCandidates(SCREEN),
      ...toGuideCandidates([{ id: "upright", axis: EAxis.X, position: 160 }, { id: "level", axis: EAxis.Y, position: 112 }]),
    ], rects);
  }

  it("should have six candidates for each rectangle to search, and each rectangle as a neighbor", () => {
    const targets = scatter();

    expect(targets.candidates.x).toHaveLength(COUNT * 3 + 4);
    expect(targets.candidates.y).toHaveLength(COUNT * 3 + 4);
    expect(targets.neighbors.x).toHaveLength(COUNT);
    expect(targets.neighbors.y).toHaveLength(COUNT);
  });

  it("should take well under a millisecond to snap a move, on average at its fastest", () => {
    const targets = scatter();
    const random = createRandom(2);
    const options = { threshold: 4, grid: GRID };
    let snapped = 0;

    const taken = timeCall(() => {
      const result = snapMove({ x: random() * 600, y: random() * 420, width: 40, height: 14 }, targets, options);

      snapped += result.lines.length > 0 ? 1 : 0;
    });

    expect(taken).toBeLessThan(BUDGET);
    expect(snapped).toBeGreaterThan(CALLS / 2);
  });

  it("should take well under a millisecond to snap a resize, on average at its fastest", () => {
    const targets = scatter();
    const random = createRandom(3);
    const options = { threshold: 4, grid: GRID, keepRatio: true };
    let snapped = 0;

    const taken = timeCall(() => {
      const result = snapResize({ x: random() * 600, y: random() * 420, width: 40, height: 14 }, EHandle.BOTTOM_RIGHT, targets, options);

      snapped += result.lines.length > 0 ? 1 : 0;
    });

    expect(taken).toBeLessThan(BUDGET);
    expect(snapped).toBeGreaterThan(CALLS / 2);
  });
});
