import { describe, expect, it } from "vitest";

import { EFlushCause } from "../../src/enums/flush-cause.enum.ts";



describe("the causes of a flush", () => {
  it("should be the three things that make the game empty its font buffer", () => {
    expect(EFlushCause).toEqual({ SHEET: 0, FULL: 1, END: 2 });
  });
});
