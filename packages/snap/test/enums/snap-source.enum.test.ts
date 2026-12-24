import { describe, expect, it } from "vitest";

import { ESnapSource } from "../../src/enums/snap-source.enum.ts";



describe("the sources of a candidate", () => {
  it("should tell a rectangle, the frame and a guide apart", () => {
    expect(ESnapSource).toEqual({ RECT: 0, FRAME: 1, GUIDE: 2 });
  });
});
