import { describe, expect, it } from "vitest";

import { HANDLE_SIDES } from "../../src/consts/handle.const.ts";
import { EAxis } from "../../src/enums/axis.enum.ts";
import { EHandle } from "../../src/enums/handle.enum.ts";
import { createSnapTargets, toGuideCandidates } from "../../src/helpers/candidate.helper.ts";
import { snapResize } from "../../src/helpers/snap.helper.ts";



describe("the edges the handles drag", () => {
  it("should tell the edges of each of the eight handles", () => {
    expect(HANDLE_SIDES).toEqual({
      [EHandle.TOP_LEFT]: { x: -1, y: -1 },
      [EHandle.TOP]: { x: 0, y: -1 },
      [EHandle.TOP_RIGHT]: { x: 1, y: -1 },
      [EHandle.RIGHT]: { x: 1, y: 0 },
      [EHandle.BOTTOM_RIGHT]: { x: 1, y: 1 },
      [EHandle.BOTTOM]: { x: 0, y: 1 },
      [EHandle.BOTTOM_LEFT]: { x: -1, y: 1 },
      [EHandle.LEFT]: { x: -1, y: 0 },
    });
  });

  it("should have a handle for every edge and every pair of edges that meet, and none that drags nothing", () => {
    const sides = Object.values(HANDLE_SIDES).map(({ x, y }) => `${x},${y}`);

    expect(new Set(sides).size).toBe(8);
    expect(sides).not.toContain("0,0");
    expect(Object.values(HANDLE_SIDES).every(({ x, y }) => [-1, 0, 1].includes(x) && [-1, 0, 1].includes(y))).toBe(true);
  });

  it("should give a handle on a corner an edge on both axes, and a handle on a side an edge on one", () => {
    const corners: ReadonlyArray<number> = [EHandle.TOP_LEFT, EHandle.TOP_RIGHT, EHandle.BOTTOM_RIGHT, EHandle.BOTTOM_LEFT];

    for (const handle of Object.values(EHandle)) {
      const { x, y } = HANDLE_SIDES[handle];

      expect(Math.abs(x) + Math.abs(y)).toBe(corners.includes(handle) ? 2 : 1);
    }
  });

  it("should give the handle across from a handle the edges across from its own", () => {
    for (const handle of Object.values(EHandle)) {
      const across = Object.values(EHandle)[(handle + 4) % 8]!;

      expect(HANDLE_SIDES[across]).toEqual({ x: -HANDLE_SIDES[handle].x + 0, y: -HANDLE_SIDES[handle].y + 0 });
    }
  });

  it("should tell the edges snapResize moves for each handle, and no other", () => {
    const rect = { x: 200, y: 200, width: 50, height: 30 };
    const targets = createSnapTargets(toGuideCandidates([
      { id: "left", axis: EAxis.X, position: 197 },
      { id: "right", axis: EAxis.X, position: 252 },
      { id: "top", axis: EAxis.Y, position: 198 },
      { id: "bottom", axis: EAxis.Y, position: 233 },
    ]));

    for (const handle of Object.values(EHandle)) {
      const { rect: snapped } = snapResize(rect, handle, targets, { threshold: 5 });
      const moved = {
        x: (snapped.x !== rect.x ? -1 : 0) + (snapped.x + snapped.width !== rect.x + rect.width ? 1 : 0),
        y: (snapped.y !== rect.y ? -1 : 0) + (snapped.y + snapped.height !== rect.y + rect.height ? 1 : 0),
      };

      expect(moved).toEqual(HANDLE_SIDES[handle]);
    }
  });
});
