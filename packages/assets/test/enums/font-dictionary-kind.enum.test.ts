import { describe, expect, it } from "vitest";

import { EFontDictionaryKind } from "../../src/enums/font-dictionary-kind.enum.ts";



describe("the kinds of font dictionary", () => {
  it("should tell a dictionary that is not a fonts.txd from a modified one and from one like the stock file", () => {
    expect(EFontDictionaryKind).toEqual({ NOT_FONTS: "not-fonts", MODIFIED: "modified", STOCK: "stock" });
  });
});
