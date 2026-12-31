import type { IContextCall } from "../../test/context.ts";
import type { IFrame } from "../types/frame.type.ts";
import type { IDragView } from "../types/tool.type.ts";

import { createDocument, createTextDraw, EFont } from "@satd/model";
import { EAxis, ESnapSource } from "@satd/snap";
import { describe, expect, it } from "vitest";

import { createRecordingContext } from "../../test/context.ts";
import { fills, frame } from "../../test/frame.ts";
import { TEST_THEME } from "../../test/theme.ts";
import { MARQUEE_ALPHA } from "../consts/stage.const.ts";
import { RULER_SIZE } from "../consts/view.const.ts";
import { EDragKind } from "../enums/drag-kind.enum.ts";
import { EViewMode } from "../enums/view-mode.enum.ts";
import { paintDrag } from "./tool-painter.helper.ts";



const DOCUMENT = createDocument({
  name: "Untitled",
  textdraws: [createTextDraw({ id: "a", name: "A", font: EFont.SPRITE, position: { x: 10, y: 20 }, textSize: { x: 100, y: 50 } })],
});

/**
 * @description
 * Paint what a drag shows on a recording context, on a screen where a unit is a pixel, at twice its size, 100 pixels in and 60 down
 *
 * @param drag - What differs from a drag that shows nothing, or null for no drag
 * @param change - What else differs from a frame with nothing selected
 * @returns Every call the painting made, in order
 */
function paint(drag: Partial<IDragView> | null, change: Partial<IFrame> = {}): Array<IContextCall> {
  const { context, calls } = createRecordingContext();
  const painted = frame({ document: DOCUMENT, drag: drag === null ? null : { kind: EDragKind.MOVE, marquee: null, guides: null, readout: "", ...drag }, ...change });

  paintDrag(context, painted, painted.camera, TEST_THEME);

  return calls;
}

/**
 * @description
 * Read the words a painting drew
 *
 * @param calls - The calls of the painting
 * @returns The words, in order
 */
function words(calls: ReadonlyArray<IContextCall>): Array<unknown> {
  return calls.filter(call => call.method === "fillText").map(call => call.args[0]);
}

describe("the tool painter", () => {
  it("should draw nothing while no drag goes on", () => {
    expect(paint(null)).toEqual([]);
  });

  it("should draw the rectangle of a marquee, lightly filled and with an edge", () => {
    const calls = fills(paint({ kind: EDragKind.MARQUEE, marquee: { rect: { x: 10, y: 20, width: 30, height: 40 }, ids: [], groups: [] } }), "select");

    expect(calls[0]).toMatchObject({ args: [120, 100, 60, 80], state: { globalAlpha: MARQUEE_ALPHA } });
    expect(calls.slice(1)).toHaveLength(4);
    expect(calls.slice(1).every(call => call.state.globalAlpha === 1)).toBe(true);
  });

  describe("the guides", () => {
    const line = { axis: EAxis.X, position: 50, start: 10, end: 100, source: ESnapSource.RECT, id: "b" };

    it("should be a line from what something caught on to the thing itself", () => {
      const calls = fills(paint({ guides: { lines: [line, { ...line, axis: EAxis.Y, position: 80, start: 0, end: 30 }], gaps: [] } }), "guide");

      expect(calls.map(call => call.args)).toEqual([[200, 80, 1, 180], [100, 220, 60, 1]]);
    });

    it("should be one line for all that have an edge at one place", () => {
      const calls = fills(paint({ guides: { lines: [line, { ...line, id: "c", start: 60, end: 200 }, { ...line, id: "d", position: 50.0001 }], gaps: [] } }), "guide");

      expect(calls.map(call => call.args)).toEqual([[200, 80, 1, 380]]);
    });

    it("should lie where the game fills the pixels of the edge in the game view", () => {
      const calls = fills(paint({ guides: { lines: [{ ...line, position: 50.3 }], gaps: [] } }, { mode: EViewMode.GAME }), "guide");

      expect(calls[0]?.args[0]).toBe(202);
    });

    it("should show each gap from one side to the other, and how wide it is in canvas units", () => {
      const calls = paint({ guides: { lines: [], gaps: [{ axis: EAxis.X, start: 10, end: 34.5, position: 40 }, { axis: EAxis.Y, start: 10, end: 20, position: 40 }] } });

      expect(fills(calls, "guide").map(call => call.args)).toEqual([
        [120, 140, 49, 1],
        [120, 137, 1, 7],
        [168, 137, 1, 7],
        [180, 80, 1, 20],
        [177, 80, 7, 1],
        [177, 99, 7, 1],
      ]);
      expect(words(calls)).toEqual(["24.5", "10"]);
    });

    it("should tell gaps that only the rounding of the places made differ as the one they are", () => {
      const gaps = [{ axis: EAxis.X, start: 10, end: 19.993, position: 40 }, { axis: EAxis.X, start: 30, end: 40.003, position: 40 }];

      expect(words(paint({ guides: { lines: [], gaps } }))).toEqual(["10", "10"]);
    });
  });

  describe("the numbers", () => {
    it("should be told under what is dragged", () => {
      const calls = paint({ readout: "X 10  Y 20" }, { selection: ["a"] });
      const label = calls.find(call => call.method === "roundRect");

      // The sprite ends at 200 down, and its middle is at 220 across.
      expect(words(calls)).toEqual(["X 10  Y 20"]);
      expect(label?.args[1]).toBe(208);
      expect(Number(label?.args[0]) + Number(label?.args[2]) / 2).toBeCloseTo(220, 0);
    });

    it("should be told under the rectangle of a marquee", () => {
      const calls = paint({ kind: EDragKind.MARQUEE, marquee: { rect: { x: 10, y: 20, width: 30, height: 40 }, ids: ["a"], groups: [] }, readout: "1 touched" });

      expect(calls.find(call => call.method === "roundRect")?.args[1]).toBe(188);
    });

    it("should stay on the canvas when what is dragged ends below it", () => {
      const calls = paint({ readout: "X 10  Y 20" }, { selection: ["a"], camera: { x: -500, y: -345, zoom: 2 }, pixels: { width: 1000, height: 700 } });
      const label = calls.find(call => call.method === "roundRect")?.args.map(Number) ?? [];

      expect((label[0] ?? 0) + (label[2] ?? 0)).toBeLessThanOrEqual(1000);
      expect((label[1] ?? 0) + (label[3] ?? 0)).toBeLessThanOrEqual(700);
    });

    it("should not be under a ruler when what is dragged leaves the canvas at the left or the top", () => {
      const place = (rulers: boolean): Array<unknown> | undefined => {
        const calls = paint({ readout: "X 10  Y 20" }, { selection: ["a"], camera: { x: 500, y: 300, zoom: 2 }, ratio: 2, options: { grid: false, rulers, guides: true, snapping: true, outline: false, gridSize: 10 } });

        return calls.find(call => call.method === "roundRect")?.args.slice(0, 2);
      };

      expect(place(true)).toEqual([RULER_SIZE * 2, RULER_SIZE * 2]);
      expect(place(false)).toEqual([0, 0]);
    });

    it("should not be told of a drag that has nothing to say, or of what is hidden", () => {
      expect(words(paint({}, { selection: ["a"] }))).toEqual([]);
      expect(words(paint({ readout: "X 10" }, { selection: ["a"], hidden: new Set(["a"]) }))).toEqual([]);
    });
  });
});
