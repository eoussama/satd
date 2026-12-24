import { describe, expect, it } from "vitest";

import { EAxis } from "../../src/enums/axis.enum.ts";
import { ESnapSource } from "../../src/enums/snap-source.enum.ts";
import { toFrameCandidates, toGuideCandidates, toRectCandidates } from "../../src/helpers/candidate.helper.ts";



describe("toRectCandidates", () => {
  it("should give the left, center and right of a rectangle, then its top, middle and bottom", () => {
    const candidates = toRectCandidates({ x: 10, y: 20, width: 30, height: 40 }, "a");

    expect(candidates.map(candidate => [candidate.axis, candidate.position])).toEqual([
      [EAxis.X, 10],
      [EAxis.X, 25],
      [EAxis.X, 40],
      [EAxis.Y, 20],
      [EAxis.Y, 40],
      [EAxis.Y, 60],
    ]);
  });

  it("should span the rectangle on the other axis", () => {
    const candidates = toRectCandidates({ x: 10, y: 20, width: 30, height: 40 }, "a");

    for (const candidate of candidates) {
      expect([candidate.start, candidate.end]).toEqual(candidate.axis === EAxis.X ? [20, 60] : [10, 40]);
    }
  });

  it("should remember the rectangle each candidate came from", () => {
    const candidates = toRectCandidates({ x: 10, y: 20, width: 30, height: 40 }, "a");

    for (const candidate of candidates) {
      expect(candidate.source).toBe(ESnapSource.RECT);
      expect(candidate.id).toBe("a");
    }
  });

  it("should give one candidate on an axis the rectangle has no size on", () => {
    const flat = toRectCandidates({ x: 10, y: 20, width: 30, height: 0 }, "a");
    const thin = toRectCandidates({ x: 10, y: 20, width: 0, height: 40 }, "b");

    expect(flat.map(candidate => [candidate.axis, candidate.position])).toEqual([[EAxis.X, 10], [EAxis.X, 25], [EAxis.X, 40], [EAxis.Y, 20]]);
    expect(thin.map(candidate => [candidate.axis, candidate.position])).toEqual([[EAxis.X, 10], [EAxis.Y, 20], [EAxis.Y, 40], [EAxis.Y, 60]]);
  });

  it("should give candidates for a rectangle at negative places", () => {
    const candidates = toRectCandidates({ x: -30, y: -8, width: 20, height: 4 }, "a");

    expect(candidates.map(candidate => candidate.position)).toEqual([-30, -20, -10, -8, -6, -4]);
  });
});

describe("toFrameCandidates", () => {
  it("should give the edges and the centers of the frame", () => {
    expect(toFrameCandidates({ x: 0, y: 0, width: 640, height: 448 })).toEqual([
      { axis: EAxis.X, position: 0, start: 0, end: 448, source: ESnapSource.FRAME, id: null },
      { axis: EAxis.X, position: 320, start: 0, end: 448, source: ESnapSource.FRAME, id: null },
      { axis: EAxis.X, position: 640, start: 0, end: 448, source: ESnapSource.FRAME, id: null },
      { axis: EAxis.Y, position: 0, start: 0, end: 640, source: ESnapSource.FRAME, id: null },
      { axis: EAxis.Y, position: 224, start: 0, end: 640, source: ESnapSource.FRAME, id: null },
      { axis: EAxis.Y, position: 448, start: 0, end: 640, source: ESnapSource.FRAME, id: null },
    ]);
  });

  it("should give the edges and the centers of a frame that starts away from the origin", () => {
    const candidates = toFrameCandidates({ x: 100, y: 50, width: 200, height: 100 });

    expect(candidates.map(candidate => candidate.position)).toEqual([100, 200, 300, 50, 100, 150]);
  });
});

describe("toGuideCandidates", () => {
  it("should give one candidate for each guide, in the order given", () => {
    const candidates = toGuideCandidates([
      { id: "g1", axis: EAxis.Y, position: 224 },
      { id: "g2", axis: EAxis.X, position: -12.5 },
    ]);

    expect(candidates).toEqual([
      { axis: EAxis.Y, position: 224, start: null, end: null, source: ESnapSource.GUIDE, id: "g1" },
      { axis: EAxis.X, position: -12.5, start: null, end: null, source: ESnapSource.GUIDE, id: "g2" },
    ]);
  });

  it("should give nothing for no guides", () => {
    expect(toGuideCandidates([])).toEqual([]);
  });
});
