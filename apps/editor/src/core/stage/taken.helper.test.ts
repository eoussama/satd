import { describe, expect, it } from "vitest";

import { createTaken } from "./taken.helper.ts";



describe("what of a canvas has words on it", () => {
  it("should be nothing until something is taken, and nothing again once it is cleared", () => {
    const taken = createTaken();
    const rect = { x: 20, y: 20, width: 40, height: 12 };

    expect(taken.isTaken(rect)).toBe(false);

    taken.clear({ width: 200, height: 100 }, 4);
    taken.take(rect);

    expect(taken.isTaken(rect)).toBe(true);

    taken.clear({ width: 200, height: 100 }, 4);

    expect(taken.isTaken(rect)).toBe(false);

    taken.clear({ width: 300, height: 100 }, 4);

    expect(taken.isTaken(rect)).toBe(false);
  });

  it("should be a place that any part of is taken, and not one beside it", () => {
    const taken = createTaken();

    taken.clear({ width: 200, height: 100 }, 4);
    taken.take({ x: 20, y: 20, width: 40, height: 12 });

    expect(taken.isTaken({ x: 50, y: 28, width: 40, height: 12 })).toBe(true);
    expect(taken.isTaken({ x: 60, y: 20, width: 40, height: 12 })).toBe(false);
    expect(taken.isTaken({ x: 20, y: 32, width: 40, height: 12 })).toBe(false);
    expect(taken.isTaken({ x: 20, y: 31, width: 40, height: 12 })).toBe(false);
  });

  it("should leave out what lies off the canvas", () => {
    const taken = createTaken();

    taken.clear({ width: 200, height: 100 }, 4);
    taken.take({ x: -50, y: -50, width: 60, height: 60 });
    taken.take({ x: 500, y: 500, width: 60, height: 60 });

    expect(taken.isTaken({ x: 0, y: 0, width: 4, height: 4 })).toBe(true);
    expect(taken.isTaken({ x: 40, y: 0, width: 160, height: 100 })).toBe(false);
    expect(taken.isTaken({ x: 500, y: 500, width: 60, height: 60 })).toBe(false);
  });
});
