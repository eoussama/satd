import { EFont, EScope } from "@satd/model";
import { describe, expect, it } from "vitest";

import { FONT_OPTIONS, SCOPE_OPTIONS } from "./options.const.ts";



describe("the options of the selects", () => {
  it("should offer the two scopes, the global one first", () => {
    expect(SCOPE_OPTIONS).toEqual([
      { value: EScope.GLOBAL, label: "Global" },
      { value: EScope.PLAYER, label: "Per-player" },
    ]);
  });

  it("should offer every font by its number and its name, the four that draw text by the names open.mp gives them", () => {
    expect(FONT_OPTIONS.map(option => option.label)).toEqual([
      "0 · Beckett Regular",
      "1 · Aharoni Bold",
      "2 · Bank Gothic",
      "3 · Pricedown",
      "4 · Sprite",
      "5 · Model preview",
    ]);
    expect(FONT_OPTIONS.map(option => option.value)).toEqual(Object.values(EFont));
  });

  it("should list the fonts that draw text apart from the two that draw a picture", () => {
    expect(FONT_OPTIONS.map(option => option.group)).toEqual(["Text", "Text", "Text", "Text", "Picture", "Picture"]);
  });
});
