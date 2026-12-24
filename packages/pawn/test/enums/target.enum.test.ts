import { describe, expect, it } from "vitest";

import { EPawnTarget } from "../../src/enums/target.enum.ts";



describe("the targets", () => {
  it("should be the two servers code is written for", () => {
    expect(Object.values(EPawnTarget)).toEqual(["samp", "open.mp"]);
  });
});
