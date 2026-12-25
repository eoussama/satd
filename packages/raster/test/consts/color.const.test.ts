import { describe, expect, it } from "vitest";

import { CHANNEL_MAX } from "../../src/consts/color.const.ts";



describe("the color constants", () => {
  it("should count a channel up to 255", () => {
    expect(CHANNEL_MAX).toBe(255);
  });
});
