import { describe, expect, it } from "vitest";

import { EGameProblemCode } from "../../src/enums/game-problem-code.enum.ts";



describe("the codes of the problems", () => {
  it("should name what can be wrong with what a game folder holds", () => {
    expect(EGameProblemCode).toEqual({
      MISSING_FILE: "missing-file",
      UNREADABLE_FILE: "unreadable-file",
      INVALID_FONT_DATA: "invalid-font-data",
      ODD_FONT_DATA: "odd-font-data",
      INVALID_DICTIONARY: "invalid-dictionary",
      MISSING_TEXTURE: "missing-texture",
      INVALID_TEXTURE: "invalid-texture",
      INVALID_ARCHIVE: "invalid-archive",
      INVALID_MODEL: "invalid-model",
      INVALID_COLLISION: "invalid-collision",
      INVALID_ANIMATIONS: "invalid-animations",
      INVALID_LINE: "invalid-line",
      INVALID_CUSTOM_MODEL: "invalid-custom-model",
      UNSUPPORTED_VERSION: "unsupported-version",
      DAMAGED_STORE: "damaged-store",
    });
  });
});
