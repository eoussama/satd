import type { IContextCall } from "../../test/context.ts";
import type { IFrame } from "../types/frame.type.ts";

import { createDocument, createTextDraw, EFont, groupMembers } from "@satd/model";
import { describe, expect, it } from "vitest";

import { createRecordingContext } from "../../test/context.ts";
import { fills, frame } from "../../test/frame.ts";
import { TEST_THEME } from "../../test/theme.ts";
import { GROUP_ALPHA } from "../consts/stage.const.ts";
import { EDragKind } from "../enums/drag-kind.enum.ts";
import { paintFrames } from "./frame-painter.helper.ts";



// Where the frames of the tests show: two sprites, and a text whose lines wrap at 200, on a screen where a unit is a pixel, at twice its size.
const DOCUMENT = createDocument({
  name: "Untitled",
  textdraws: [
    createTextDraw({ id: "a", name: "A", font: EFont.SPRITE, position: { x: 10, y: 20 }, textSize: { x: 100, y: 50 } }),
    createTextDraw({ id: "b", name: "B", font: EFont.SPRITE, position: { x: 200, y: 100 }, textSize: { x: 40, y: 40 } }),
    createTextDraw({ id: "text", name: "Text", text: "Hello", position: { x: 100, y: 200 }, textSize: { x: 200, y: 0 }, shadow: 0 }),
  ],
});

/**
 * @description
 * Paint the frames of a frame on a recording context
 *
 * @param change - What differs from a frame with nothing selected
 * @returns Every call the painting made, in order
 */
function paint(change: Partial<IFrame>): Array<IContextCall> {
  const { context, calls } = createRecordingContext();
  const painted = frame({ document: DOCUMENT, ...change });

  paintFrames(context, painted, painted.camera, TEST_THEME);

  return calls;
}

describe("the frame painter", () => {
  describe("the handles", () => {
    it("should lie on the line of the frame of the one selected TextDraw, a light square with an edge", () => {
      const calls = paint({ selection: ["a"] });

      // The frame is 200 by 100 pixels from (120, 100), and a handle is 7 by 7 around the middle of its line.
      expect(fills(calls, "on-select").map(call => call.args)).toEqual([
        [118, 98, 5, 5],
        [218, 98, 5, 5],
        [317, 98, 5, 5],
        [317, 148, 5, 5],
        [317, 197, 5, 5],
        [218, 197, 5, 5],
        [118, 197, 5, 5],
        [118, 148, 5, 5],
      ]);
      expect(fills(calls, "select").filter(call => call.args[2] === 7 && call.args[3] === 7)).toHaveLength(8);
    });

    it("should lie on the frame around several selected TextDraws", () => {
      const calls = paint({ selection: ["a", "b"] });

      // The frame around both is 460 by 240 pixels from (120, 100).
      expect(fills(calls, "on-select").map(call => call.args.slice(0, 2))).toEqual([[118, 98], [348, 98], [577, 98], [577, 218], [577, 337], [348, 337], [118, 337], [118, 218]]);
    });

    it("should lie on the one that can be resized where the others that are selected are locked", () => {
      const calls = paint({ selection: ["a", "b"], locked: new Set(["b"]) });

      expect(fills(calls, "on-select").map(call => call.args.slice(0, 2))[4]).toEqual([317, 197]);
      expect(fills(calls, "select").some(call => call.state.globalAlpha === GROUP_ALPHA)).toBe(false);
    });

    it("should not be there for a locked TextDraw, for a hidden one, or for one that is only pointed at", () => {
      expect(fills(paint({ selection: ["a"], locked: new Set(["a"]) }), "on-select")).toEqual([]);
      expect(fills(paint({ selection: ["a"], hidden: new Set(["a"]) }), "on-select")).toEqual([]);
      expect(fills(paint({ hovered: "a" }), "on-select")).toEqual([]);
    });

    it("should be there whatever else is hidden", () => {
      expect(fills(paint({ selection: ["a"], hidden: new Set(["b"]) }), "on-select")).toHaveLength(8);
    });

    it("should be out of the way while a drag goes on", () => {
      const calls = paint({ selection: ["a"], drag: { kind: EDragKind.MOVE, marquee: null, guides: null, readout: "" } });

      expect(fills(calls, "on-select")).toEqual([]);
      expect(fills(calls, "select")).toHaveLength(4);
    });

    it("should be out of the way while a tool is taken up that leaves what is selected alone, whose frame stays", () => {
      const calls = paint({ selection: ["a"], hasHandles: false });

      expect(fills(calls, "on-select")).toEqual([]);
      expect(fills(calls, "select")).toHaveLength(4);
    });

    it("should not be drawn on a side too short for one between its corners", () => {
      // At this zoom the sprite is 100 by 25 pixels.
      const calls = paint({ selection: ["a"], camera: { x: 0, y: 0, zoom: 0.5 }, document: createDocument({ name: "Untitled", textdraws: [{ ...DOCUMENT.textdraws[0]!, textSize: { x: 200, y: 50 } }] }) });

      expect(fills(calls, "on-select").map(call => call.args.slice(0, 2))).toEqual([[3, 8], [53, 8], [102, 8], [102, 32], [53, 32], [3, 32]]);
    });

    it("should be as large on a display with more pixels", () => {
      const calls = paint({ selection: ["a"], ratio: 2, pixels: { width: 2000, height: 1400 } });

      expect(fills(calls, "on-select")[0]?.args.slice(2)).toEqual([10, 10]);
    });
  });

  it("should have a dark line around every frame, under the frames of its neighbors, and around every handle", () => {
    const calls = paint({ selection: ["a", "b"] });
    const casings = fills(calls, "casing");

    // The frame of the first is 200 by 100 pixels from (120, 100), and the handle of its corner 7 by 7 from (117, 97).
    // Those of both come first, then the one around them all.
    expect(casings.slice(0, 4).map(call => call.args)).toEqual([[119, 99, 202, 1], [119, 200, 202, 1], [119, 99, 1, 102], [320, 99, 1, 102]]);
    expect(casings[12]?.args).toEqual([116, 96, 9, 9]);
    expect(calls.indexOf(casings[7]!)).toBeLessThan(calls.indexOf(fills(calls, "select")[0]!));
  });

  it("should frame the one selected text by the room its lines have, up to where they wrap", () => {
    const [top] = fills(paint({ selection: ["text"] }), "select");

    // From 100 to 200 units, at two pixels to the unit, 100 pixels in.
    expect(top?.args[0]).toBe(300);
    expect(top?.args[2]).toBe(200);
  });

  it("should have a quieter frame around all of several selected TextDraws", () => {
    const quiet = fills(paint({ selection: ["a", "b"] }), "select").filter(call => call.state.globalAlpha === GROUP_ALPHA);

    expect(quiet.map(call => call.args)).toEqual([
      [120, 100, 460, 1],
      [120, 339, 460, 1],
      [120, 100, 1, 240],
      [579, 100, 1, 240],
    ]);
  });

  it("should have a dark line around the quieter frame, as every frame has, so that it is seen on a light screen", () => {
    const dark = fills(paint({ selection: ["a", "b"] }), "casing").filter(call => call.state.globalAlpha === GROUP_ALPHA);

    expect(dark.map(call => call.args)).toEqual([
      [119, 99, 462, 1],
      [119, 340, 462, 1],
      [119, 99, 1, 242],
      [580, 99, 1, 242],
    ]);
  });

  it("should frame what a marquee would select in place of what is selected, with nothing around it all", () => {
    const calls = paint({ selection: ["text"], drag: { kind: EDragKind.MARQUEE, marquee: { rect: { x: 0, y: 0, width: 300, height: 200 }, ids: ["a", "b"], groups: [] }, guides: null, readout: "" } });

    expect(fills(calls, "select").map(call => call.args[0])).toEqual([120, 120, 120, 319, 500, 500, 500, 579]);
  });

  it("should leave the frames of what is selected as they are while the frame of a zoom is drawn, which selects nothing", () => {
    for (const selection of [["text"], ["a", "b"]]) {
      const drag = { kind: EDragKind.ZOOM, marquee: { rect: { x: 0, y: 0, width: 30, height: 20 }, ids: selection, groups: [] }, guides: null, readout: "381%" };

      expect(paint({ selection, drag, hasHandles: false })).toEqual(paint({ selection, hasHandles: false }));
    }
  });

  it("should frame what distances are measured from by all the game draws of it, with nothing to hold, and leave what is pointed at to them", () => {
    const to = { x: 0, y: 0, width: 1, height: 1 };
    const one = paint({ selection: ["text"], hovered: "a", distances: { from: { x: 100, y: 200, width: 20, height: 10 }, to, isToScreen: false } });

    // The letters end before the room the lines of the text have does.
    expect(fills(one, "select")).toHaveLength(4);
    expect(Number(fills(one, "select")[0]?.args[2])).toBeLessThan(200);
    expect(fills(one, "on-select")).toEqual([]);

    const several = paint({ selection: ["a", "b"], distances: { from: { x: 10, y: 20, width: 230, height: 120 }, to, isToScreen: false } });

    expect(fills(several, "select").filter(call => call.state.globalAlpha === GROUP_ALPHA)[0]?.args).toEqual([120, 100, 460, 1]);
    expect(fills(several, "on-select")).toEqual([]);
  });

  it("should not frame what the pointer is over while a drag goes on", () => {
    expect(paint({ hovered: "b", drag: { kind: EDragKind.MARQUEE, marquee: { rect: { x: 0, y: 0, width: 3, height: 3 }, ids: [], groups: [] }, guides: null, readout: "" } })).toEqual([]);
  });

  describe("of a group", () => {
    const document = groupMembers(DOCUMENT, { groups: [], textdraws: ["a", "b"] }, { id: "Card", name: "Card" });
    // The frame around both sprites, as it is where several are selected.
    const around = [[120, 100, 460, 1], [120, 339, 460, 1], [120, 100, 1, 240], [579, 100, 1, 240]];

    it("should be one around all of it where it is selected as one, and none around what is in it", () => {
      const frames = fills(paint({ document, selection: ["a", "b"], selectedGroups: ["Card"] }), "select").slice(0, 4);

      expect(frames.map(call => call.args)).toEqual(around);
      expect(frames.every(call => call.state.globalAlpha !== GROUP_ALPHA)).toBe(true);
    });

    it("should be around what shows of it alone", () => {
      const [top] = fills(paint({ document, selection: ["a", "b"], selectedGroups: ["Card"], hidden: new Set(["b"]) }), "select");

      expect(top?.args).toEqual([120, 100, 200, 1]);
    });

    it("should be one around all of it where the pointer is over it, which grows outward", () => {
      expect(fills(paint({ document, hoveredGroup: "Card" }), "select").map(call => call.args)).toEqual([[119, 99, 462, 2], [119, 339, 462, 2], [119, 99, 2, 242], [579, 99, 2, 242]]);
    });

    it("should be one around all of it where a marquee would select it", () => {
      const calls = paint({ document, drag: { kind: EDragKind.MARQUEE, marquee: { rect: { x: 0, y: 0, width: 300, height: 200 }, ids: ["a", "b"], groups: ["Card"] }, guides: null, readout: "" } });

      expect(fills(calls, "select").map(call => call.args)).toEqual(around);
    });
  });
});
