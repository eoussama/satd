import type { IFontTable } from "../../src/types/font-data.type.ts";

import { describe, expect, it } from "vitest";

import { FONT_RECORD_SIZE, REPLACEMENT_SPACE_SLOT, UNPROPORTIONAL_SLOT } from "../../src/consts/font-data.const.ts";
import { toFontRecord } from "../../src/helpers/font-data.helper.ts";



/**
 * @description
 * A table of made-up widths, each slot's width being its number
 */
const TABLE: IFontTable = {
  widths: Array.from({ length: 208 }, (_, slot) => slot),
  unproportional: 251,
  replacementSpace: 252,
};

describe("toFontRecord", () => {
  it("should be as long as the game's record", () => {
    expect(toFontRecord(TABLE)).toHaveLength(FONT_RECORD_SIZE);
  });

  it("should start with the widths, in order", () => {
    expect(toFontRecord(TABLE).slice(0, 208)).toEqual(TABLE.widths);
  });

  it("should end with the replacement space value and then the unproportional width", () => {
    const record = toFontRecord(TABLE);

    expect(record[REPLACEMENT_SPACE_SLOT]).toBe(252);
    expect(record[UNPROPORTIONAL_SLOT]).toBe(251);
  });

  it("should leave the table as it was", () => {
    const record = toFontRecord(TABLE);

    record[0] = 99;

    expect(TABLE.widths[0]).toBe(0);
  });
});
