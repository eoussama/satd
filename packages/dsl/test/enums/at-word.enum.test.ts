import { describe, expect, it } from "vitest";

import { ESheetAtWord } from "../../src/enums/at-word.enum.ts";



describe("the at-words", () => {
  it("should be the one that opens a group, the one that names the document, the one that opens a palette and the one that opens the settings of a prefab", () => {
    expect(ESheetAtWord).toEqual({ GROUP: "@group", NAME: "@name", PALETTE: "@palette", SETTINGS: "@settings" });
  });
});
