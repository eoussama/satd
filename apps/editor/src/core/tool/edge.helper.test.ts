import type { ISnapping } from "../types/move.type.ts";

import { EAxis, EHandle, ESnapSource } from "@satd/snap";
import { describe, expect, it } from "vitest";

import { dragRect, showLines } from "./edge.helper.ts";



const RECT = { x: 100, y: 100, width: 80, height: 40 };

// Something whose edge is at 200 across the screen, to catch on from 6 away.
const SNAPPING: ISnapping = {
  targets: { candidates: { x: [{ axis: EAxis.X, position: 200, start: 0, end: 50, source: ESnapSource.GUIDE, id: null }], y: [] }, neighbors: { x: [], y: [] } },
  options: { threshold: 6 },
};

describe("the edges a handle drags", () => {
  it("should go as far as the pointer, and leave the ones across", () => {
    expect(dragRect(RECT, EHandle.BOTTOM_RIGHT, { x: 10, y: 5 }, false, false, null)).toEqual({ rect: { x: 100, y: 100, width: 90, height: 45 }, lines: [] });
    expect(dragRect(RECT, EHandle.LEFT, { x: 10, y: 5 }, false, false, null).rect).toEqual({ x: 110, y: 100, width: 70, height: 40 });
  });

  it("should all go as far with the middle held, whichever handle it is", () => {
    const around = { x: 90, y: 95, width: 100, height: 50 };

    expect(dragRect(RECT, EHandle.BOTTOM_RIGHT, { x: 10, y: 5 }, false, true, null).rect).toEqual(around);
    expect(dragRect(RECT, EHandle.TOP_LEFT, { x: -10, y: -5 }, false, true, null).rect).toEqual(around);
    expect(dragRect(RECT, EHandle.RIGHT, { x: 10, y: 5 }, false, true, null).rect).toEqual({ ...around, y: 100, height: 40 });
  });

  it("should keep the ratio of the sides", () => {
    expect(dragRect(RECT, EHandle.BOTTOM_RIGHT, { x: 40, y: 0 }, true, false, null).rect).toEqual({ x: 100, y: 100, width: 120, height: 60 });
  });

  it("should catch on what is near, and have the edge across match it with the middle held", () => {
    const { rect, lines } = dragRect(RECT, EHandle.RIGHT, { x: 17, y: 0 }, false, true, SNAPPING);

    expect(rect).toEqual({ x: 80, y: 100, width: 120, height: 40 });
    expect(lines).toMatchObject([{ axis: EAxis.X, position: 200 }]);
    expect(dragRect(RECT, EHandle.RIGHT, { x: 9, y: 0 }, false, true, SNAPPING).lines).toEqual([]);
  });

  it("should show what they caught on where they are seen, along all of what is resized", () => {
    const [line] = dragRect(RECT, EHandle.RIGHT, { x: 17, y: 0 }, false, false, SNAPPING).lines;

    expect(showLines([line!], { x: 4, y: 0 }, { x: 100, y: 90, width: 104, height: 120 })).toMatchObject([{ axis: EAxis.X, position: 204, start: 0, end: 210 }]);
  });
});
