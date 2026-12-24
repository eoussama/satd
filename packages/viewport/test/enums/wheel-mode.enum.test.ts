import { describe, expect, it } from "vitest";

import { EWheelMode } from "../../src/enums/wheel-mode.enum.ts";



describe("the wheel modes", () => {
  it("should be numbered as a browser numbers the deltaMode of a wheel event", () => {
    expect(EWheelMode).toEqual({ PIXEL: 0, LINE: 1, PAGE: 2 });
  });
});
