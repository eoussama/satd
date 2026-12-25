import { describe, expect, it } from "vitest";

import { EAxis } from "../../src/enums/axis.enum.ts";



describe("the axes", () => {
  it("should number x, y and z as the engine does", () => {
    expect(EAxis).toEqual({ X: 0, Y: 1, Z: 2 });
  });
});
