import { describe, expect, it } from "vitest";

import { WHOLE_TOLERANCE } from "../../src/consts/view.const.ts";



describe("the view constants", () => {
  it("should take a size within a millionth of a whole number of pixels for whole", () => {
    expect(WHOLE_TOLERANCE).toBe(1e-6);
  });
});
