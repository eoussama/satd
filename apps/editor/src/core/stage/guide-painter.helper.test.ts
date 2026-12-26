import type { IContextCall } from "../../test/context.ts";
import type { IFrame } from "../types/frame.type.ts";

import { EAxis, ESnapSource } from "@satd/snap";
import { describe, expect, it } from "vitest";

import { createRecordingContext } from "../../test/context.ts";
import { fills, frame } from "../../test/frame.ts";
import { TEST_THEME } from "../../test/theme.ts";
import { GUIDE_BAND_ALPHA, GUIDE_LOST } from "../consts/guide.const.ts";
import { DEFAULT_VIEW_OPTIONS, RULER_SIZE } from "../consts/view.const.ts";
import { EDragKind } from "../enums/drag-kind.enum.ts";
import { EViewMode } from "../enums/view-mode.enum.ts";
import { createOutlinePainter } from "./outline-painter.helper.ts";
import { paintOverlay } from "./overlay-painter.helper.ts";



const UPRIGHT = { id: "upright", axis: EAxis.X, position: 50 };
const LEVEL = { id: "level", axis: EAxis.Y, position: 80 };
const GUIDES = [UPRIGHT, LEVEL];
const NONE = { hovered: null, moved: null, selected: null };

/**
 * @description
 * Paint the overlay with two guides on a recording context, on a screen where a unit is a pixel, at twice its size, 100 pixels in and 60 down
 *
 * @param change - What differs from a frame with the two guides and nothing else
 * @returns Every call the painting made, in order
 */
function paint(change: Partial<IFrame> = {}): Array<IContextCall> {
  const { context, calls } = createRecordingContext();

  paintOverlay(context, frame({ guides: GUIDES, ...change }), TEST_THEME, createOutlinePainter(TEST_THEME), null);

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

describe("the guides on the canvas", () => {
  it("should be a line of one device pixel each, from one end of the canvas to the other, in a color of their own", () => {
    expect(fills(paint(), "guideline").map(call => call.args)).toEqual([[200, 0, 1, 700], [0, 220, 1000, 1]]);
  });

  it("should be as thin at every zoom, and on a display that gives a pixel several", () => {
    for (const [zoom, ratio] of [[0.1, 1], [16, 1], [2, 2], [2, 3]] as const) {
      const [upright, level] = fills(paint({ camera: { x: 0, y: 0, zoom }, ratio }), "guideline").map(call => call.args);

      expect(upright?.[2]).toBe(1);
      expect(level?.[3]).toBe(1);
    }
  });

  it("should lie where the frames do in the game view, at the pixels the game fills", () => {
    const [line] = fills(paint({ guides: [{ ...UPRIGHT, position: 50.3 }], mode: EViewMode.GAME }), "guideline");

    expect(line?.args[0]).toBe(202);
  });

  it("should have a band along the one the pointer is over, which stays as thin", () => {
    const lines = fills(paint({ guiding: { ...NONE, hovered: "level" } }), "guideline");

    expect(lines.map(call => [call.args, call.state.globalAlpha])).toEqual([
      [[200, 0, 1, 700], 1],
      [[0, 219, 1000, 3], GUIDE_BAND_ALPHA],
      [[0, 220, 1000, 1], 1],
    ]);
  });

  it("should have the one that is selected in the color of the frames with a dark line on each side, and its number by the ruler", () => {
    const calls = paint({ guiding: { ...NONE, selected: "upright" }, options: DEFAULT_VIEW_OPTIONS });

    expect(fills(calls, "casing").map(call => call.args)).toEqual([[199, 0, 3, 700]]);
    expect(fills(calls, "select").map(call => call.args)).toEqual([[200, 0, 1, 700]]);
    expect(fills(calls, "guideline").map(call => call.args)).toEqual([[0, 220, 1000, 1]]);
    expect(words(calls)[0]).toBe("X 50");
    expect(calls.find(call => call.method === "roundRect")?.args[1]).toBe(RULER_SIZE + 4);
  });

  it("should say no number of one that is out of view", () => {
    expect(words(paint({ guiding: { ...NONE, selected: "upright" }, camera: { x: 60, y: 0, zoom: 2 } }))).toEqual([]);
    expect(words(paint({ guiding: { ...NONE, selected: "upright" }, camera: { x: -600, y: 0, zoom: 2 } }))).toEqual([]);
  });

  it("should show the one that is moved where it goes, with its number beside the pointer, and not where it was", () => {
    const calls = paint({ guiding: { ...NONE, selected: "upright", moved: { id: "upright", axis: EAxis.X, position: 60, isLost: false, pointer: { x: 220, y: 300 } } } });
    const label = calls.find(call => call.method === "roundRect")?.args.map(Number) ?? [];

    expect(fills(calls, "select").map(call => call.args)).toEqual([[220, 0, 1, 700]]);
    expect(fills(calls, "guideline").map(call => call.args)).toEqual([[0, 220, 1000, 1]]);
    expect(words(calls)).toEqual(["X 60"]);
    expect(label[0]).toBeGreaterThan(220);
    expect(label[1]).toBeGreaterThan(300);
  });

  it("should not show one that is gone where the pointer is, and say so", () => {
    const calls = paint({ guiding: { ...NONE, selected: "upright", moved: { id: "upright", axis: EAxis.X, position: -30, isLost: true, pointer: { x: 5, y: 300 } } } });

    expect(fills(calls, "select")).toEqual([]);
    expect(words(calls)).toEqual([GUIDE_LOST]);
  });

  it("should say nothing of a new one that is still over its ruler", () => {
    const calls = paint({ guides: [], guiding: { ...NONE, moved: { id: null, axis: EAxis.X, position: -30, isLost: true, pointer: { x: 5, y: 300 } } } });

    expect(calls.map(call => call.method)).toEqual(["clearRect"]);
  });

  it("should show the one whose place is being typed, also while the guides are hidden", () => {
    const calls = paint({ guides: [], guiding: { ...NONE, moved: { id: null, axis: EAxis.Y, position: 100, isLost: false, pointer: null } } });

    expect(fills(calls, "select").map(call => call.args)).toEqual([[0, 260, 1000, 1]]);
    expect(words(calls)).toEqual(["Y 100"]);
  });

  it("should mark the one a drag caught on along all of it, in the color of what is caught on and with a dark line on each side", () => {
    const line = { axis: EAxis.X, position: 50, start: 10, end: 40, source: ESnapSource.GUIDE, id: "upright" };
    const calls = paint({ drag: { kind: EDragKind.MOVE, marquee: null, guides: { lines: [line, { ...line, source: ESnapSource.RECT, id: "a" }], gaps: [] }, readout: "" } });

    expect(fills(calls, "guide").map(call => call.args)).toEqual([[200, 0, 1, 700], [200, 80, 1, 60]]);
    expect(fills(calls, "casing")[0]?.args).toEqual([199, 0, 3, 700]);
  });
});
