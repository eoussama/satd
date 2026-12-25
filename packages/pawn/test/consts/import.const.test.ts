import { describe, expect, it } from "vitest";

import { DEFAULT_IMPORT_OPTIONS } from "../../src/consts/import.const.ts";



describe("the default import options", () => {
  it("should number the TextDraws behind a prefix", () => {
    expect(DEFAULT_IMPORT_OPTIONS).toEqual({ idPrefix: "textdraw-" });
  });
});
