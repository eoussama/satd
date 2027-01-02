import { describe, expect, it } from "vitest";
import * as plain from "../src/index.ts";



describe("the package", () => {
  it("should export what tells the meaning of a text that comes from elsewhere, and the characters it goes by", () => {
    expect(Object.keys(plain).toSorted()).toEqual([
      "DASHES",
      "DOUBLE_QUOTES",
      "JOINERS",
      "NEAREST_CHARACTERS",
      "ODD_SPACES",
      "PLAIN_CHARACTERS",
      "SILENT_CHARACTERS",
      "SINGLE_QUOTES",
      "decodeFile",
      "isByte",
      "readText",
      "toMeantScript",
      "toMeantSheet",
      "toMinus",
      "toPlainCharacter",
      "toPlainName",
      "toPlainNumber",
      "toPlainScript",
      "toPlainSheet",
      "toPlainText",
      "toUnfenced",
    ]);
  });
});
