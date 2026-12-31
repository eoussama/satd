import type { IAxisRect, IGrid, IGuide, IMeasure, IPoint, IRect, IResizeOptions, ISnapCandidate, ISnapGap, ISnapLine, ISnapOptions, ISnapResizeOptions, ISnapResult, ISnapTargets, TAxis, TDirection, TDistribution, THandle, TRectAlignment, TSnapSource } from "../src/index.ts";

import { isObject } from "@eoussama/core";
import { describe, expect, it } from "vitest";

import * as snap from "../src/index.ts";



/**
 * @description
 * Compile-time check that a type is exported, which fails type checking when it is not
 *
 * @param _value - A value of the type, which is never given
 */
function expectType<T>(_value?: T): void { }

/**
 * @description
 * Freeze a value and everything it holds, so that changing any of it throws
 *
 * @param value - The value to freeze
 * @returns The same value, frozen
 */
function freeze<T>(value: T): T {
  if (isObject(value) || Array.isArray(value)) {
    Object.values(value).forEach(freeze);
  }

  return Object.freeze(value);
}

describe("the snap package", () => {
  it("should export its constants, enums and helpers, and nothing else", () => {
    expect(Object.keys(snap).sort()).toEqual([
      "EAxis",
      "EDirection",
      "EDistribution",
      "EHandle",
      "ERectAlignment",
      "ESnapSource",
      "HANDLE_SIDES",
      "SNAP_TOLERANCE",
      "alignRects",
      "createSnapTargets",
      "distributeRects",
      "getBounds",
      "getCrossAxis",
      "getEnd",
      "getSize",
      "getStart",
      "measureRects",
      "nudge",
      "resizeRect",
      "roundPointToStep",
      "roundToStep",
      "snapMove",
      "snapPointToGrid",
      "snapResize",
      "snapToGrid",
      "tidy",
      "toAxisRect",
      "toFrameCandidates",
      "toGuideCandidates",
      "toRectCandidates",
    ]);
  });

  it("should export its types", () => {
    expectType<IAxisRect>();
    expectType<IGrid>();
    expectType<IGuide>();
    expectType<IMeasure>();
    expectType<IPoint>();
    expectType<IRect>();
    expectType<IResizeOptions>();
    expectType<ISnapCandidate>();
    expectType<ISnapGap>();
    expectType<ISnapLine>();
    expectType<ISnapOptions>();
    expectType<ISnapResizeOptions>();
    expectType<ISnapResult>();
    expectType<ISnapTargets>();
    expectType<TAxis>();
    expectType<TDirection>();
    expectType<TDistribution>();
    expectType<THandle>();
    expectType<TRectAlignment>();
    expectType<TSnapSource>();
  });

  it("should take a rectangle through a move, a resize, an alignment and a nudge that agree with one another", () => {
    const screen = { x: 0, y: 0, width: 640, height: 448 };
    const others = [{ x: 100, y: 100, width: 60, height: 20 }, { x: 180, y: 100, width: 60, height: 20 }];
    const targets = snap.createSnapTargets([
      ...others.flatMap((rect, index) => snap.toRectCandidates(rect, `other-${index}`)),
      ...snap.toFrameCandidates(screen),
      ...snap.toGuideCandidates([{ id: "guide", axis: snap.EAxis.Y, position: 300 }]),
    ], others);
    const options = { threshold: 4, grid: { size: { x: 0.5, y: 0.5 }, origin: { x: 0, y: 0 } } };
    const moved = snap.snapMove({ x: 262, y: 102, width: 60, height: 20 }, targets, options);
    const resized = snap.snapResize(moved.rect, snap.EHandle.BOTTOM, targets, options);
    const selection = [...others, moved.rect];

    expect(moved.rect).toEqual({ x: 260, y: 100, width: 60, height: 20 });
    expect(moved.lines.map(line => [line.axis, line.position, line.id])).toEqual([
      [snap.EAxis.X, 320, null],
      [snap.EAxis.Y, 100, "other-0"],
      [snap.EAxis.Y, 100, "other-1"],
      [snap.EAxis.Y, 110, "other-0"],
      [snap.EAxis.Y, 110, "other-1"],
      [snap.EAxis.Y, 120, "other-0"],
      [snap.EAxis.Y, 120, "other-1"],
    ]);
    expect(moved.gaps).toEqual([
      { axis: snap.EAxis.X, start: 240, end: 260, position: 110 },
      { axis: snap.EAxis.X, start: 160, end: 180, position: 110 },
    ]);
    expect(resized.rect).toEqual(moved.rect);
    expect(snap.getBounds(selection)).toEqual({ x: 100, y: 100, width: 220, height: 20 });
    expect(snap.distributeRects(selection, snap.EAxis.X, snap.EDistribution.GAPS)).toEqual(selection.map(({ x, y }) => ({ x, y })));
    expect(snap.alignRects(selection, snap.ERectAlignment.BOTTOM, screen)).toEqual([{ x: 100, y: 428 }, { x: 180, y: 428 }, { x: 260, y: 428 }]);
    expect(snap.roundPointToStep(snap.nudge(moved.rect, snap.EDirection.DOWN, 0.26), 0.5)).toEqual({ x: 260, y: 100.5 });
  });

  it("should change nothing of what it is given", () => {
    const rect = freeze({ x: 262, y: 102, width: 60, height: 20 });
    const screen = freeze({ x: 0, y: 0, width: 640, height: 448 });
    const others = freeze([{ x: 100, y: 100, width: 60, height: 20 }, { x: 180, y: 100, width: 60, height: 20 }]);
    const guides = freeze([{ id: "guide", axis: snap.EAxis.Y, position: 300 }]);
    const grid = freeze({ size: { x: 8, y: 8 }, origin: { x: 0, y: 0 } });
    const candidates = freeze([...others.flatMap(other => snap.toRectCandidates(other, "other")), ...snap.toFrameCandidates(screen), ...snap.toGuideCandidates(guides)]);
    const targets = freeze(snap.createSnapTargets(candidates, others));
    const options = freeze({ threshold: 4, grid, keepRatio: true });

    expect(freeze(snap.snapMove(rect, targets, options)).rect).toEqual({ x: 260, y: 100, width: 60, height: 20 });
    expect(freeze(snap.snapResize(rect, snap.EHandle.TOP, targets, options)).rect).toEqual({ x: 259, y: 100, width: 66, height: 22 });
    expect(snap.alignRects(others, snap.ERectAlignment.RIGHT, rect)).toEqual([{ x: 262, y: 100 }, { x: 262, y: 100 }]);
    expect(snap.distributeRects([...others, rect], snap.EAxis.X, snap.EDistribution.CENTERS)).toEqual([{ x: 100, y: 100 }, { x: 181, y: 100 }, { x: 262, y: 102 }]);
    expect(snap.getBounds(others)).toEqual({ x: 100, y: 100, width: 140, height: 20 });
    expect(snap.toAxisRect(rect, snap.EAxis.Y)).toEqual({ start: 102, end: 122, crossStart: 262, crossEnd: 322 });
    expect(snap.snapPointToGrid(rect, grid)).toEqual({ x: 264, y: 104 });
    expect(snap.roundPointToStep(rect, 5)).toEqual({ x: 260, y: 100 });
    expect(snap.nudge(rect, snap.EDirection.LEFT, 2)).toEqual({ x: 260, y: 102 });
  });
});
