import { describe, expect, it } from "vitest";

import { DEFAULT_HISTORY_LIMIT } from "../../src/consts/history.const.ts";



describe("the default history limit", () => {
  it("should keep a hundred steps", () => {
    expect(DEFAULT_HISTORY_LIMIT).toBe(100);
  });
});
