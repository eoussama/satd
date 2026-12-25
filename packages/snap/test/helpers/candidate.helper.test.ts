import type { ISnapCandidate } from "../../src/types/candidate.type.ts";

import { describe, expect, it } from "vitest";

import { EAxis } from "../../src/enums/axis.enum.ts";
import { ESnapSource } from "../../src/enums/snap-source.enum.ts";
import { createSnapTargets, toFrameCandidates, toGuideCandidates, toRectCandidates } from "../../src/helpers/candidate.helper.ts";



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

describe("createSnapTargets", () => {
  /**
   * @description
   * Make a candidate from a guide, which is all a test of sorting needs
   *
   * @param id - The id of the guide
   * @param axis - The axis the guide is on
   * @param position - Where the guide is
   * @returns The candidate
   */
  function toCandidate(id: string, axis: ISnapCandidate["axis"], position: number): ISnapCandidate {
    return { axis, position, start: null, end: null, source: ESnapSource.GUIDE, id };
  }

  it("should sort the candidates of each axis by position", () => {
    const targets = createSnapTargets([
      toCandidate("a", EAxis.X, 300),
      toCandidate("b", EAxis.Y, 40),
      toCandidate("c", EAxis.X, -20),
      toCandidate("d", EAxis.Y, 7.5),
      toCandidate("e", EAxis.X, 100),
    ]);

    expect(targets.candidates.x.map(candidate => candidate.id)).toEqual(["c", "e", "a"]);
    expect(targets.candidates.y.map(candidate => candidate.id)).toEqual(["d", "b"]);
  });

  it("should keep candidates at one position in the order given", () => {
    const targets = createSnapTargets([
      toCandidate("a", EAxis.X, 100),
      toCandidate("b", EAxis.X, 50),
      toCandidate("c", EAxis.X, 100),
      toCandidate("d", EAxis.X, 100),
    ]);

    expect(targets.candidates.x.map(candidate => candidate.id)).toEqual(["b", "a", "c", "d"]);
  });

  it("should keep the candidates themselves, as they were given", () => {
    const candidate = toCandidate("a", EAxis.X, 10);

    expect(createSnapTargets([candidate]).candidates.x[0]).toBe(candidate);
  });

  it("should leave out a candidate whose position is not a finite number", () => {
    const targets = createSnapTargets([
      toCandidate("a", EAxis.X, Number.NaN),
      toCandidate("b", EAxis.X, 5),
      toCandidate("c", EAxis.X, Infinity),
      toCandidate("d", EAxis.Y, -Infinity),
    ]);

    expect(targets.candidates.x.map(candidate => candidate.id)).toEqual(["b"]);
    expect(targets.candidates.y).toEqual([]);
  });

  it("should leave out a candidate with an end that is not a finite number, and keep a guide, which has none", () => {
    const targets = createSnapTargets([
      ...toRectCandidates({ x: 10, y: Number.NaN, width: 30, height: 40 }, "lost"),
      ...toRectCandidates({ x: 10, y: 20, width: Infinity, height: 40 }, "endless"),
      ...toRectCandidates({ x: 10, y: 20, width: 30, height: 40 }, "whole"),
      ...toGuideCandidates([{ id: "guide", axis: EAxis.X, position: 10 }]),
    ]);

    expect(targets.candidates.x.map(candidate => candidate.id)).toEqual(["endless", "whole", "guide", "whole", "whole"]);
    expect(targets.candidates.y.map(candidate => candidate.id)).toEqual(["whole", "whole", "whole"]);
  });

  it("should sort the neighbors by where they start on each axis", () => {
    const left = { x: 0, y: 50, width: 10, height: 10 };
    const middle = { x: 20, y: 0, width: 10, height: 10 };
    const right = { x: 40, y: 25, width: 10, height: 10 };
    const targets = createSnapTargets([], [right, left, middle]);

    expect(targets.neighbors.x.map(neighbor => neighbor.start)).toEqual([0, 20, 40]);
    expect(targets.neighbors.y.map(neighbor => neighbor.start)).toEqual([0, 25, 50]);
  });

  it("should keep neighbors that start in one place in the order given", () => {
    const short = { x: 20, y: 0, width: 10, height: 10 };
    const long = { x: 20, y: 0, width: 30, height: 40 };

    expect(createSnapTargets([], [short, long]).neighbors.x.map(neighbor => neighbor.end)).toEqual([30, 50]);
    expect(createSnapTargets([], [long, short]).neighbors.x.map(neighbor => neighbor.end)).toEqual([50, 30]);
    expect(createSnapTargets([], [long, short]).neighbors.y.map(neighbor => neighbor.end)).toEqual([40, 10]);
  });

  it("should keep each neighbor as the axis sees it: along the axis, then across it", () => {
    const targets = createSnapTargets([], [{ x: 10, y: 20, width: 30, height: 40 }]);

    expect(targets.neighbors.x).toEqual([{ start: 10, end: 40, crossStart: 20, crossEnd: 60 }]);
    expect(targets.neighbors.y).toEqual([{ start: 20, end: 60, crossStart: 10, crossEnd: 40 }]);
  });

  it("should leave out a neighbor with a number that is not finite", () => {
    const neighbor = { x: 0, y: 0, width: 10, height: 10 };
    const targets = createSnapTargets([], [
      { ...neighbor, x: Number.NaN },
      { ...neighbor, y: Infinity },
      neighbor,
      { ...neighbor, width: -Infinity },
      { ...neighbor, height: Number.NaN },
    ]);

    expect(targets.neighbors.x).toEqual([{ start: 0, end: 10, crossStart: 0, crossEnd: 10 }]);
    expect(targets.neighbors.y).toEqual([{ start: 0, end: 10, crossStart: 0, crossEnd: 10 }]);
  });

  it("should have no neighbors when it is given none", () => {
    const targets = createSnapTargets(toFrameCandidates({ x: 0, y: 0, width: 640, height: 448 }));

    expect(targets.candidates.x.map(candidate => candidate.position)).toEqual([0, 320, 640]);
    expect(targets.candidates.y.map(candidate => candidate.position)).toEqual([0, 224, 448]);
    expect(targets.neighbors).toEqual({ x: [], y: [] });
  });

  it("should leave the lists it is given in the order they were in", () => {
    const candidates = [toCandidate("a", EAxis.X, 300), toCandidate("b", EAxis.X, 100)];
    const neighbors = [{ x: 40, y: 40, width: 1, height: 1 }, { x: 0, y: 0, width: 1, height: 1 }];

    createSnapTargets(candidates, neighbors);

    expect(candidates.map(candidate => candidate.id)).toEqual(["a", "b"]);
    expect(neighbors.map(neighbor => neighbor.x)).toEqual([40, 0]);
  });
});
