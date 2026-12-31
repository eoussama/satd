import type { IRect } from "@satd/viewport";
import type { IContextCall } from "../../test/context.ts";
import type { IFrame } from "../types/frame.type.ts";

import { describe, expect, it } from "vitest";

import { createRecordingContext } from "../../test/context.ts";
import { fills, frame } from "../../test/frame.ts";
import { TEST_THEME } from "../../test/theme.ts";
import { EViewMode } from "../enums/view-mode.enum.ts";
import { paintDistances } from "./distance-painter.helper.ts";



const FROM: IRect = { x: 100, y: 100, width: 40, height: 20 };

/**
 * @description
 * Paint distances on a recording context, on a screen where a unit is a pixel, at twice its size, 100 pixels in and 60 down
 *
 * @param to - What is measured to, or null to measure nothing
 * @param change - What else differs from a frame with nothing selected
 * @param isToScreen - Whether that is the game's screen
 * @returns Every call the painting made, in order
 */
function paint(to: IRect | null, change: Partial<IFrame> = {}, isToScreen: boolean = false): Array<IContextCall> {
  const { context, calls } = createRecordingContext();
  const painted = frame({ distances: to === null ? null : { from: FROM, to, isToScreen }, ...change });

  paintDistances(context, painted, painted.camera, TEST_THEME);

  return calls;
}

/**
 * @description
 * Read each number a painting drew, with where its label is
 *
 * @param calls - The calls of the painting
 * @returns The number, the middle across and the top, for each. A label is 17 pixels high.
 */
function numbers(calls: ReadonlyArray<IContextCall>): Array<[text: unknown, middle: number, top: number]> {
  const labels = calls.filter(call => call.method === "roundRect");

  return calls.filter(call => call.method === "fillText").map((call, index) => {
    const [x, y, width] = labels[index]!.args.map(Number) as [number, number, number];

    return [call.args[0], Math.round(x + width / 2), y];
  });
}

describe("the painter of the distances", () => {
  it("should draw nothing while nothing is measured", () => {
    expect(paint(null)).toEqual([]);
  });

  it("should draw the gap to what is beside it with its ends and its number, and a frame of one line around that", () => {
    const calls = paint({ x: 160, y: 100, width: 40, height: 20 });

    expect(fills(calls, "guide").map(call => call.args)).toEqual([
      // The frame, 80 by 40 pixels from (420, 260), then the gap from 380 to 420 with its ends.
      [420, 260, 80, 1],
      [420, 299, 80, 1],
      [420, 260, 1, 40],
      [499, 260, 1, 40],
      [380, 280, 40, 1],
      [380, 277, 1, 7],
      [419, 277, 1, 7],
    ]);
    expect(numbers(calls)).toEqual([["20", 400, 287]]);
  });

  it("should draw no frame around the game's screen, and four numbers to its sides", () => {
    const calls = paint({ x: 0, y: 0, width: 640, height: 448 }, {}, true);

    expect(fills(calls, "guide").map(call => call.args)[0]).toEqual([100, 280, 200, 1]);
    // The line to the right ends at 1380, beyond the canvas of 1000, and the one down at 956, beyond its 700.
    // The numbers of those that go down are at the right of them, 8 pixels from them, and over none of the line.
    expect(numbers(calls)).toEqual([["100", 200, 287], ["500", 690, 287], ["100", 340 + 8 + 15, 160 - 8], ["328", 340 + 8 + 15, 500 - 8]]);
  });

  it("should lead to the corner with dashes where it is apart both ways, and draw only those in view", () => {
    const calls = paint({ x: 200, y: 150, width: 40, height: 20 });
    const dashes = fills(calls, "guide").map(call => call.args).slice(4, -6);

    // Down from the end of the one, 80 pixels, and across from the end of the other, 160 pixels.
    expect(dashes).toHaveLength(30);
    expect(dashes[0]).toEqual([500, 280, 1, 4]);
    expect(dashes[1]).toEqual([500, 288, 1, 4]);
    expect(dashes[10]).toEqual([340, 360, 4, 1]);
    expect(numbers(calls)).toEqual([["60", 440, 287], ["30", 340 + 8 + 12, 330 - 8]]);

    // Far zoomed in the same line is thousands of dashes long.
    expect(paint({ x: 200, y: 150, width: 40, height: 20 }, { camera: { x: 150, y: 145, zoom: 60 } }).length).toBeLessThan(1000);
  });

  it("should write 0 with no line where there is nothing between", () => {
    const calls = paint({ x: 140, y: 100, width: 40, height: 20 });

    expect(fills(calls, "guide")).toHaveLength(4);
    expect(numbers(calls)).toEqual([["0", 381, 287]]);
  });

  it("should leave out the number of a line nothing of is in view", () => {
    // What is looked at starts right of and under the lines to the left and the top.
    const calls = paint({ x: 0, y: 0, width: 640, height: 448 }, { camera: { x: 110, y: 105, zoom: 10 } }, true);

    expect(numbers(calls).map(([text]) => text)).toEqual(["500", "328"]);
  });

  it("should end at the frames in the game view, which lie around whole pixels, and tell the exact number", () => {
    const calls = paint({ x: 160.4, y: 100, width: 40, height: 20 }, { mode: EViewMode.GAME });

    // The game fills the pixels from 161 on, where the frame and the end of the line are.
    expect(fills(calls, "guide")[0]?.args).toEqual([422, 260, 80, 1]);
    expect(fills(calls, "guide")[4]?.args).toEqual([380, 280, 42, 1]);
    expect(numbers(calls)[0]?.[0]).toBe("20.4");
  });
});
