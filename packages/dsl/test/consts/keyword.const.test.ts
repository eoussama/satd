import { EAlignment, EScope } from "@satd/model";
import { describe, expect, it } from "vitest";

import { SHEET_KEYWORDS } from "../../src/consts/keyword.const.ts";
import { ESheetPropertyKind } from "../../src/enums/property-kind.enum.ts";



describe("the keywords", () => {
  it("should have a list for every kind of value", () => {
    expect(Object.keys(SHEET_KEYWORDS)).toEqual(Object.values(ESheetPropertyKind));
  });

  it("should write a switch as true or false", () => {
    expect(SHEET_KEYWORDS.switch).toEqual({ true: true, false: false });
  });

  it("should write a scope as global or player", () => {
    expect(SHEET_KEYWORDS.scope).toEqual({ global: EScope.GLOBAL, player: EScope.PLAYER });
  });

  it("should write an alignment as left, center or right, in the order the game numbers them", () => {
    expect(SHEET_KEYWORDS.alignment).toEqual({ left: EAlignment.LEFT, center: EAlignment.CENTER, right: EAlignment.RIGHT });
    expect(Object.keys(SHEET_KEYWORDS.alignment)).toEqual(["left", "center", "right"]);
  });

  it("should have no word for what is written in numbers, in colors or in texts", () => {
    expect(SHEET_KEYWORDS.float).toEqual({});
    expect(SHEET_KEYWORDS.number).toEqual({});
    expect(SHEET_KEYWORDS.color).toEqual({});
    expect(SHEET_KEYWORDS.text).toEqual({});
    expect(SHEET_KEYWORDS.font).toEqual({});
  });
});
