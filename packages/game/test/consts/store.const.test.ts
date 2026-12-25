import { describe, expect, it } from "vitest";

import { GAME_STORE_VERSION } from "../../src/consts/store.const.ts";



describe("the version of the store", () => {
  it("should be the first", () => {
    expect(GAME_STORE_VERSION).toBe(1);
  });
});
