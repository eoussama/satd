import { describe, expect, it } from "vitest";

import { findFreeOffset } from "./place.helper.ts";



describe("a place for something new", () => {
  it("should be where it would go when nothing is there", () => {
    expect(findFreeOffset([], [{ x: 10, y: 10 }], 0)).toEqual({ x: 0, y: 0 });
    expect(findFreeOffset([{ x: 13, y: 10 }], [{ x: 10, y: 10 }], 0)).toEqual({ x: 0, y: 0 });
  });

  it("should be a step away for what has to move, and for what would lie right on another", () => {
    expect(findFreeOffset([], [{ x: 10, y: 10 }], 1)).toEqual({ x: 8, y: 8 });
    expect(findFreeOffset([{ x: 10.4, y: 9.8 }], [{ x: 10, y: 10 }], 0)).toEqual({ x: 8, y: 8 });
    expect(findFreeOffset([{ x: 10, y: 10 }, { x: 18, y: 18 }], [{ x: 10, y: 10 }], 0)).toEqual({ x: 16, y: 16 });
  });

  it("should be free for each of several, which move together", () => {
    expect(findFreeOffset([{ x: 58, y: 8 }], [{ x: 0, y: 0 }, { x: 50, y: 0 }], 1)).toEqual({ x: 16, y: 16 });
  });

  it("should start another line beside the first once that is full, and never give up", () => {
    const taken = Array.from({ length: 12 }, (_, step) => ({ x: step * 8, y: step * 8 }));

    expect(findFreeOffset(taken, [{ x: 0, y: 0 }], 0)).toEqual({ x: 16, y: 0 });

    for (let count = 0; count < 200; count++) {
      const offset = findFreeOffset(taken, [{ x: 0, y: 0 }], 0);

      expect(taken).not.toContainEqual(offset);
      taken.push(offset);
    }
  });
});
