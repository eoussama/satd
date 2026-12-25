import { EHandle } from "@satd/snap";
import { describe, expect, it } from "vitest";

import { EViewMode } from "../enums/view-mode.enum.ts";
import { findHandleAt, getShownRect, HANDLE_CURSORS, placeHandles, toStageRect } from "./handle.helper.ts";



const EVERY = Object.values(EHandle);
const RECT = { x: 100, y: 50, width: 80, height: 40 };

describe("the handles on the stage", () => {
  it("should be at the corners and in the middle of the sides", () => {
    expect(placeHandles(RECT, EVERY)).toEqual([
      { handle: EHandle.TOP_LEFT, x: 100, y: 50, crowded: false },
      { handle: EHandle.TOP, x: 140, y: 50, crowded: false },
      { handle: EHandle.TOP_RIGHT, x: 180, y: 50, crowded: false },
      { handle: EHandle.RIGHT, x: 180, y: 70, crowded: false },
      { handle: EHandle.BOTTOM_RIGHT, x: 180, y: 90, crowded: false },
      { handle: EHandle.BOTTOM, x: 140, y: 90, crowded: false },
      { handle: EHandle.BOTTOM_LEFT, x: 100, y: 90, crowded: false },
      { handle: EHandle.LEFT, x: 100, y: 70, crowded: false },
    ]);
  });

  it("should be crowded on a side too short for one between its corners", () => {
    const crowded = placeHandles({ ...RECT, height: 12 }, EVERY).filter(placed => placed.crowded).map(placed => placed.handle);

    expect(crowded).toEqual([EHandle.RIGHT, EHandle.LEFT]);
  });

  it("should not be crowded on a short side whose corners have none", () => {
    expect(placeHandles({ ...RECT, height: 12 }, [EHandle.LEFT, EHandle.RIGHT]).some(placed => placed.crowded)).toBe(false);
  });

  it("should be found by the edge where it is crowded, between the corners, so that a line of text can be given another width", () => {
    const line = { ...RECT, height: 16 };

    expect(findHandleAt(line, EVERY, { x: 183, y: 58 }, 7)).toBe(EHandle.RIGHT);
    expect(findHandleAt(line, EVERY, { x: 98, y: 58 }, 7)).toBe(EHandle.LEFT);
    expect(findHandleAt(line, EVERY, { x: 183, y: 52 }, 7)).toBe(EHandle.TOP_RIGHT);
    expect(findHandleAt(line, EVERY, { x: 183, y: 65 }, 7)).toBe(EHandle.BOTTOM_RIGHT);

    // What is inside is there to be moved by, but for the line itself.
    expect(findHandleAt(line, EVERY, { x: 179, y: 58 }, 7)).toBe(EHandle.RIGHT);
    expect(findHandleAt(line, EVERY, { x: 176, y: 58 }, 7)).toBeNull();
  });

  it("should be found a little around them, and only where they are", () => {
    expect(findHandleAt(RECT, EVERY, { x: 104, y: 46 }, 7)).toBe(EHandle.TOP_LEFT);
    expect(findHandleAt(RECT, EVERY, { x: 185, y: 72 }, 7)).toBe(EHandle.RIGHT);
    expect(findHandleAt(RECT, EVERY, { x: 188, y: 72 }, 7)).toBeNull();
    expect(findHandleAt(RECT, EVERY, { x: 140, y: 70 }, 7)).toBeNull();
    expect(findHandleAt(RECT, [EHandle.TOP], { x: 180, y: 90 }, 7)).toBeNull();
  });

  it("should stand outside something so small that they would lie on one another, about its middle", () => {
    const tiny = { x: 100, y: 50, width: 4, height: 60 };

    expect(placeHandles(tiny, EVERY).filter(placed => !placed.crowded).map(({ handle, x, y }) => [handle, x, y])).toEqual([
      [EHandle.TOP_LEFT, 94, 50],
      [EHandle.TOP_RIGHT, 110, 50],
      [EHandle.RIGHT, 110, 80],
      [EHandle.BOTTOM_RIGHT, 110, 110],
      [EHandle.BOTTOM_LEFT, 94, 110],
      [EHandle.LEFT, 94, 80],
    ]);
    expect(findHandleAt(tiny, EVERY, { x: 102, y: 70 }, 7)).toBeNull();
    expect(findHandleAt(tiny, EVERY, { x: 109, y: 82 }, 7)).toBe(EHandle.RIGHT);
  });

  it("should leave the middle of a small TextDraw to be moved by", () => {
    const small = { x: 100, y: 50, width: 12, height: 12 };

    expect(findHandleAt(small, EVERY, { x: 106, y: 56 }, 7)).toBeNull();
    expect(findHandleAt(small, EVERY, { x: 98, y: 48 }, 7)).toBe(EHandle.TOP_LEFT);
    expect(findHandleAt(small, EVERY, { x: 114, y: 63 }, 7)).toBe(EHandle.BOTTOM_RIGHT);
  });

  it("should say which way each is dragged", () => {
    expect(HANDLE_CURSORS[EHandle.TOP_LEFT]).toBe(HANDLE_CURSORS[EHandle.BOTTOM_RIGHT]);
    expect(HANDLE_CURSORS[EHandle.TOP_RIGHT]).toBe("nesw-resize");
    expect(HANDLE_CURSORS[EHandle.TOP]).toBe("ns-resize");
    expect(HANDLE_CURSORS[EHandle.LEFT]).toBe("ew-resize");
  });
});

describe("the rectangle of a frame on the stage", () => {
  const rect = { x: 9.2, y: 20.7, width: 31, height: 40 };

  it("should be the one the game draws in the outline view, and the pixels it fills in the game view", () => {
    expect(getShownRect(rect, EViewMode.OUTLINE)).toEqual(rect);
    expect(getShownRect(rect, EViewMode.GAME)).toEqual({ x: 10, y: 21, width: 31, height: 40 });
  });

  it("should go with the camera", () => {
    expect(toStageRect(rect, EViewMode.GAME, { x: 5, y: 1, zoom: 2 })).toEqual({ x: 10, y: 40, width: 62, height: 80 });
  });
});
