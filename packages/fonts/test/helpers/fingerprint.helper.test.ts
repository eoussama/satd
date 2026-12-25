import type { IFontData, IFontTable } from "../../src/types/font-data.type.ts";

import { describe, expect, it } from "vitest";

import { STOCK_FONT_FINGERPRINTS } from "../../src/consts/stock.const.ts";
import { getFontFingerprint, hasFontFingerprints, isStockFontData } from "../../src/helpers/fingerprint.helper.ts";



/**
 * @description
 * A table of made-up widths
 */
const TABLE: IFontTable = {
  widths: Array.from({ length: 208 }, (_, slot) => (slot * 7) % 31 + 1),
  unproportional: 30,
  replacementSpace: 11,
};

/**
 * @description
 * Make a table whose widths add up to a given sum and are otherwise made up: all alike, but for the first few
 *
 * @param sum - What the 208 widths add up to
 * @returns The table
 */
function createTableOf(sum: number): IFontTable {
  const width = Math.floor(sum / 208);

  return {
    widths: Array.from({ length: 208 }, (_, slot) => (slot < sum % 208 ? width + 1 : width)),
    unproportional: 30,
    replacementSpace: 11,
  };
}

describe("getFontFingerprint", () => {
  it("should add the widths up", () => {
    expect(getFontFingerprint(TABLE).sum).toBe(TABLE.widths.reduce((sum, width) => sum + width, 0));
    expect(getFontFingerprint(createTableOf(1234)).sum).toBe(1234);
  });

  it("should not count the unproportional width or the replacement space value in the sum", () => {
    expect(getFontFingerprint({ ...TABLE, unproportional: 0, replacementSpace: 0 }).sum).toBe(getFontFingerprint(TABLE).sum);
  });

  it("should give an unsigned 32-bit hash", () => {
    const { hash } = getFontFingerprint(TABLE);

    expect(Number.isInteger(hash)).toBe(true);
    expect(hash).toBeGreaterThanOrEqual(0);
    expect(hash).toBeLessThanOrEqual(0xFFFFFFFF);
  });

  it("should hash by FNV-1a, which for a table of nothing but zeros gives a known number", () => {
    const zeros: IFontTable = { widths: Array.from<number>({ length: 208 }).fill(0), unproportional: 0, replacementSpace: 0 };
    const expected = Array.from({ length: 210 }).reduce<bigint>(hash => (hash * 0x01000193n) & 0xFFFFFFFFn, 0x811C9DC5n);

    expect(getFontFingerprint(zeros).hash).toBe(Number(expected));
  });

  it("should give a table whose bytes spell foobar the hash FNV-1a is published to give that word", () => {
    const table: IFontTable = { widths: [0x66, 0x6F, 0x6F, 0x62], replacementSpace: 0x61, unproportional: 0x72 };

    expect(getFontFingerprint(table).hash).toBe(0xBF9CF968);
  });

  it("should give two tables with the same values the same fingerprint", () => {
    expect(getFontFingerprint({ ...TABLE, widths: [...TABLE.widths] })).toEqual(getFontFingerprint(TABLE));
  });

  it("should give a table another hash when one width changes", () => {
    for (const slot of [0, 100, 207]) {
      const widths = TABLE.widths.map((width, index) => (index === slot ? width + 1 : width));

      expect(getFontFingerprint({ ...TABLE, widths }).hash).not.toBe(getFontFingerprint(TABLE).hash);
    }
  });

  it("should give a table another hash, and the same sum, when two widths trade places", () => {
    const widths = [TABLE.widths[1]!, TABLE.widths[0]!, ...TABLE.widths.slice(2)];
    const swapped = getFontFingerprint({ ...TABLE, widths });

    expect(swapped.sum).toBe(getFontFingerprint(TABLE).sum);
    expect(swapped.hash).not.toBe(getFontFingerprint(TABLE).hash);
  });

  it("should give a table another hash when its unproportional width or its replacement space value changes", () => {
    expect(getFontFingerprint({ ...TABLE, unproportional: 31 }).hash).not.toBe(getFontFingerprint(TABLE).hash);
    expect(getFontFingerprint({ ...TABLE, replacementSpace: 12 }).hash).not.toBe(getFontFingerprint(TABLE).hash);
  });

  it("should tell the unproportional width from the replacement space value", () => {
    const traded = { ...TABLE, unproportional: TABLE.replacementSpace, replacementSpace: TABLE.unproportional };

    expect(getFontFingerprint(traded).hash).not.toBe(getFontFingerprint(TABLE).hash);
  });
});

describe("hasFontFingerprints", () => {
  const other: IFontTable = { ...TABLE, unproportional: 29 };
  const data: IFontData = { tables: [TABLE, other] };

  it("should return true for font data whose two tables have the fingerprints given", () => {
    expect(hasFontFingerprints(data, [getFontFingerprint(TABLE), getFontFingerprint(other)])).toBe(true);
  });

  it("should return false when only one of the two tables has its fingerprint", () => {
    expect(hasFontFingerprints(data, [getFontFingerprint(TABLE), getFontFingerprint(TABLE)])).toBe(false);
    expect(hasFontFingerprints(data, [getFontFingerprint(other), getFontFingerprint(other)])).toBe(false);
  });

  it("should return false when the two tables have each other's fingerprint", () => {
    expect(hasFontFingerprints(data, [getFontFingerprint(other), getFontFingerprint(TABLE)])).toBe(false);
  });

  it("should return false when a table has the sum given and another hash, or the hash and another sum", () => {
    const { sum, hash } = getFontFingerprint(TABLE);
    const same: IFontData = { tables: [TABLE, TABLE] };

    expect(hasFontFingerprints(same, [{ sum, hash }, { sum, hash: hash + 1 }])).toBe(false);
    expect(hasFontFingerprints(same, [{ sum, hash }, { sum: sum + 1, hash }])).toBe(false);
    expect(hasFontFingerprints(same, [{ sum, hash }, { sum, hash }])).toBe(true);
  });
});

describe("isStockFontData", () => {
  it("should return false for made-up font data", () => {
    expect(isStockFontData({ tables: [TABLE, TABLE] })).toBe(false);
  });

  it("should return false for tables whose widths only add up to what the stock ones do", () => {
    const data: IFontData = { tables: [createTableOf(STOCK_FONT_FINGERPRINTS[0].sum), createTableOf(STOCK_FONT_FINGERPRINTS[1].sum)] };

    expect(getFontFingerprint(data.tables[0]).sum).toBe(STOCK_FONT_FINGERPRINTS[0].sum);
    expect(getFontFingerprint(data.tables[1]).sum).toBe(STOCK_FONT_FINGERPRINTS[1].sum);
    expect(isStockFontData(data)).toBe(false);
  });

  it("should return false for font data with no widths at all", () => {
    const empty: IFontTable = { widths: [], unproportional: 0, replacementSpace: 0 };

    expect(isStockFontData({ tables: [empty, empty] })).toBe(false);
  });
});
