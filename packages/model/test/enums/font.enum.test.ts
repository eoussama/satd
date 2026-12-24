import { describe, expect, it } from "vitest";

import { EFont } from "../../src/enums/font.enum.ts";



describe("the fonts", () => {
  it("should number the fonts as the game does", () => {
    expect(Object.values(EFont)).toEqual([0, 1, 2, 3, 4, 5]);
  });
});
