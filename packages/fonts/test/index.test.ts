import type { TNullable } from "@eoussama/core";
import type { TTextFont } from "@satd/model";

import type {
  IEncodedText,
  IFontData,
  IFontDataProblem,
  IFontFingerprint,
  IFontSource,
  IFontTable,
  IGlyph,
  IGlyphQuad,
  IParsedFontData,
  IRemapRange,
  IUnencodable,
  TFontSection,
  TFontSheet,
  TFontTable,
} from "../src/index.ts";

import { isObject } from "@eoussama/core";
import { EFont } from "@satd/model";
import { describe, expect, it } from "vitest";

import * as fonts from "../src/index.ts";



/**
 * @description
 * Two tables of made-up widths, which are nothing like the game's
 */
const TABLES: readonly [IFontTable, IFontTable] = [
  { widths: Array.from({ length: 208 }, (_, slot) => (slot * 7) % 31 + 1), unproportional: 30, replacementSpace: 11 },
  { widths: Array.from({ length: 208 }, (_, slot) => (slot * 5) % 29 + 2), unproportional: 25, replacementSpace: 12 },
];

/**
 * @description
 * Compile-time check that a type is exported, which fails type checking when it is not
 *
 * @param _value - A value of the type, which is never given
 */
function expectType<T>(_value?: T): void { }

/**
 * @description
 * Freeze a value and everything it holds, so that changing any of it throws
 *
 * @param value - The value to freeze
 * @returns The same value, frozen
 */
function freeze<T>(value: T): T {
  if (isObject(value) || Array.isArray(value)) {
    Object.values(value).forEach(freeze);
  }

  return Object.freeze(value);
}

/**
 * @description
 * Write a fonts.dat that holds two tables, in the shape of the game's own
 *
 * @param tables - The tables to write
 * @returns The bytes of the file
 */
function writeFile(tables: readonly [IFontTable, IFontTable]): Uint8Array {
  const lines = tables.flatMap((table, id) => [
    "[FONT_ID]",
    `${id}`,
    "[PROP]",
    ...Array.from({ length: 26 }, (_, row) => `${table.widths.slice(row * 8, row * 8 + 8).join("  ")}\t# row ${row}`),
    "[UNPROP]",
    `${table.unproportional}`,
    "[REPLACEMENT_SPACE_CHAR]",
    `${table.replacementSpace}`,
    "",
  ]);

  return Uint8Array.from(["# made up for the tests", "[TOTAL_FONTS]", "2", "", ...lines].join("\r\n"), character => character.charCodeAt(0));
}

/**
 * @description
 * Measure a text in a font: the width of each of its bytes, with proportional on
 *
 * @param data - The font data to measure with
 * @param source - Where the font takes its glyphs from
 * @param text - The text to measure
 * @returns The width of each byte of the text, null where the game reads past the tables
 */
function measure(data: IFontData, source: IFontSource, text: string): Array<TNullable<number>> {
  return fonts.encodeText(text).bytes.map(byte => fonts.getGlyphWidth(data, source, fonts.getGlyph(source, byte), true));
}

describe("the fonts", () => {
  it("should export their constants, enums, errors and helpers, and nothing else", () => {
    expect(Object.keys(fonts).sort()).toEqual([
      "ACCENTED_CHARACTERS",
      "APPROXIMATE_FONT_DATA",
      "APPROXIMATE_WIDTH",
      "BLANK_SLOT",
      "BYTE_STAND_IN_BASE",
      "CELL_HEIGHT",
      "CELL_INSET_BOTTOM",
      "CELL_INSET_RIGHT",
      "CELL_INSET_TOP",
      "CELL_WIDTH",
      "EFontSection",
      "EFontSheet",
      "EFontTable",
      "FIRST_ACCENTED_BYTE",
      "FIRST_GLYPH_BYTE",
      "FIRST_SHORT_CELL",
      "FONT_RECORD_SIZE",
      "FONT_SOURCES",
      "FontDataError",
      "INVERTED_EXCLAMATION",
      "INVERTED_EXCLAMATION_BYTE",
      "LAST_MAIN_FONT_GLYPH_ID",
      "LETTER_ROWS",
      "MAIN_FONT_REMAP",
      "PRICEDOWN_REMAP",
      "REPLACEMENT_SPACE_SLOT",
      "SHEET_COLUMNS",
      "SHEET_ROWS",
      "SHEET_SIZE",
      "SHORT_CELL_HEIGHT",
      "SHORT_CELL_INSET_BOTTOM_LEFT",
      "SHORT_CELL_INSET_BOTTOM_RIGHT",
      "SLOT_COUNT",
      "STOCK_FONT_FINGERPRINTS",
      "SUBFONT_REMAP",
      "TILDE_BYTE",
      "UNDERSCORE_SLOT",
      "UNPROPORTIONAL_SLOT",
      "countSentBytes",
      "decodeText",
      "encodeText",
      "findSentEnd",
      "getByteLength",
      "getCellHeight",
      "getFontFingerprint",
      "getFontSource",
      "getGlyph",
      "getGlyphQuad",
      "getGlyphWidth",
      "hasFontFingerprints",
      "hasGlyph",
      "isStockFontData",
      "parseFontData",
      "toFontRecord",
      "toGlyphId",
      "toSentText",
      "toSentTextDraw",
      "toTexels",
    ]);
  });

  it("should export their types", () => {
    expectType<IEncodedText>();
    expectType<IFontData>();
    expectType<IFontDataProblem>();
    expectType<IFontFingerprint>();
    expectType<IFontSource>();
    expectType<IFontTable>();
    expectType<IGlyph>();
    expectType<IGlyphQuad>();
    expectType<IParsedFontData>();
    expectType<IRemapRange>();
    expectType<IUnencodable>();
    expectType<TFontSection>();
    expectType<TFontSheet>();
    expectType<TFontTable>();
  });

  it("should hold none of the game's widths: its stand-in is one plain width, and is not the stock data", () => {
    const widths = fonts.APPROXIMATE_FONT_DATA.tables.flatMap(table => fonts.toFontRecord(table));

    expect(new Set(widths)).toEqual(new Set([fonts.APPROXIMATE_WIDTH]));
    expect(fonts.isStockFontData(fonts.APPROXIMATE_FONT_DATA)).toBe(false);
  });

  it("should follow the reference's example of the letter A in font 1, whose slot is 22 wide", () => {
    const source = fonts.getFontSource(EFont.SUBTITLES)!;
    const data: IFontData = { tables: [TABLES[0], { ...TABLES[1], widths: TABLES[1].widths.map((width, slot) => (slot === 33 ? 22 : width)) }] };
    const glyph = fonts.getGlyph(source, fonts.encodeText("A").bytes[0]!);
    const texels = fonts.toTexels(fonts.getGlyphQuad(glyph.cell!));

    expect(source.sheet).toBe(fonts.EFontSheet.FONT1);
    expect(glyph).toEqual({ slot: 33, cell: 33 });
    expect(fonts.getCellHeight(glyph.cell!)).toBe(40);
    expect(fonts.getGlyphWidth(data, source, glyph, true)).toBe(22);
    expect(texels.left).toBe(32);
    expect(texels.right).toBeCloseTo(63.488, 4);
    expect(texels.top).toBeCloseTo(81.0752, 4);
    expect(texels.bottomLeft).toBeCloseTo(118.9248, 4);
  });

  it("should measure a text with the font data it reads from a file", () => {
    const [error, parsed] = fonts.parseFontData(writeFile(TABLES));
    const data = parsed!.data;

    expect(error).toBeNull();
    expect(parsed?.warnings).toEqual([]);
    expect(data).toEqual({ tables: TABLES });
    expect(fonts.isStockFontData(data)).toBe(false);
    expect(measure(data, fonts.getFontSource(EFont.GOTHIC)!, "¿Qué?_")).toEqual([143, 49, 85, 126, 31, 0].map(slot => TABLES[0].widths[slot]));
    expect(measure(data, fonts.getFontSource(EFont.SUBTITLES)!, "¿Qué?_")).toEqual([143, 49, 85, 126, 31, 0].map(slot => TABLES[1].widths[slot]));
    expect(measure(data, fonts.getFontSource(EFont.MENU)!, "¿Qué?_")).toEqual([205, 171, 175, 188, 91, 0].map(slot => TABLES[0].widths[slot]));
    expect(measure(data, fonts.getFontSource(EFont.PRICEDOWN)!, "¡Olé!")).toEqual([
      TABLES[1].widths[32],
      TABLES[1].widths[169],
      TABLES[1].widths[166],
      TABLES[1].widths[188],
      TABLES[1].replacementSpace,
    ]);
  });

  it("should give a text the same width in every font before any file is given, proportional or not", () => {
    for (const font of [EFont.GOTHIC, EFont.SUBTITLES, EFont.MENU, EFont.PRICEDOWN]) {
      const source = fonts.getFontSource(font)!;

      for (const byte of fonts.encodeText("~r~Hello, ¿señor? 100%_").bytes) {
        const glyph = fonts.getGlyph(source, byte);

        expect(fonts.getGlyphWidth(fonts.APPROXIMATE_FONT_DATA, source, glyph, true)).toBe(fonts.APPROXIMATE_WIDTH);
        expect(fonts.getGlyphWidth(fonts.APPROXIMATE_FONT_DATA, source, glyph, false)).toBe(fonts.APPROXIMATE_WIDTH);
      }
    }
  });

  it("should give the inverted exclamation mark a byte every font draws from a cell of its own, which the byte the game's own table gives it is not", () => {
    const cells = (byte: number): Array<TNullable<number>> => Object.values(fonts.FONT_SOURCES).map(source => fonts.getGlyph(source, byte).cell);
    const [byte = 0] = fonts.encodeText("\u00A1").bytes;

    expect(cells(byte)).toEqual([62, 62, 32, 32]);
    expect(cells(176)).toEqual([144, 144, 144, 144]);
    expect(cells(176).slice(2)).toEqual(cells(fonts.encodeText("0").bytes[0]!).slice(2));
    expect(cells(177)).toEqual([64, 64, 145, 145]);
    expect(cells(95)).toEqual([null, null, null, null]);
  });

  it("should tell what of a text a font draws from its sheet, and what the game's set has no byte for", () => {
    const { bytes, unencodable } = fonts.encodeText("Añ€ _\uE0C8");
    const drawn = (font: TTextFont): Array<boolean> => bytes.map(byte => fonts.hasGlyph(fonts.FONT_SOURCES[font], byte));

    expect(unencodable).toEqual([{ index: 2, character: "€" }]);
    expect(fonts.getByteLength("Añ€ _\uE0C8")).toBe(5);
    expect(drawn(EFont.GOTHIC)).toEqual([true, true, false, false, false]);
    expect(drawn(EFont.PRICEDOWN)).toEqual([true, true, false, false, true]);
  });

  it("should sample every glyph a font draws inside the cell it is drawn from, on a sheet of 512 by 512 texels", () => {
    for (const source of Object.values(fonts.FONT_SOURCES)) {
      for (let byte = 0; byte < 256; byte++) {
        const { cell } = fonts.getGlyph(source, byte);

        if (fonts.hasGlyph(source, byte)) {
          const texels = fonts.toTexels(fonts.getGlyphQuad(cell!));
          const left = (cell! % fonts.SHEET_COLUMNS) * fonts.CELL_WIDTH;
          const top = Math.floor(cell! / fonts.SHEET_COLUMNS) * fonts.CELL_HEIGHT;

          expect(texels.left).toBe(left);
          expect(texels.right).toBeLessThan(left + fonts.CELL_WIDTH);
          expect(texels.top).toBeGreaterThan(top);
          expect(texels.bottomLeft).toBeLessThan(top + fonts.getCellHeight(cell!));
        }
      }
    }
  });

  it("should sample the right corner of a short glyph a third of a texel past the bottom of the sheet, as the game does", () => {
    for (let cell = fonts.FIRST_SHORT_CELL; cell < fonts.SLOT_COUNT; cell++) {
      expect(fonts.toTexels(fonts.getGlyphQuad(cell)).bottomRight).toBeCloseTo(fonts.SHEET_SIZE + 0.32, 4);
    }
  });

  it("should change nothing of what it is given", () => {
    const data = freeze<IFontData>({ tables: [{ ...TABLES[0], widths: [...TABLES[0].widths] }, { ...TABLES[1], widths: [...TABLES[1].widths] }] });
    const source = freeze({ ...fonts.FONT_SOURCES[EFont.MENU] });
    const glyph = freeze(fonts.getGlyph(source, 65));
    const quad = freeze(fonts.getGlyphQuad(glyph.cell!));
    const bytes = freeze([...fonts.encodeText("¿Qué?").bytes]);

    expect(fonts.getGlyphWidth(data, source, glyph, true)).toBe(TABLES[0].widths[155]);
    expect(fonts.hasGlyph(source, 65)).toBe(true);
    expect(fonts.toFontRecord(data.tables[0])).toHaveLength(fonts.FONT_RECORD_SIZE);
    expect(fonts.getFontFingerprint(data.tables[1])).toEqual(fonts.getFontFingerprint(TABLES[1]));
    expect(fonts.isStockFontData(data)).toBe(false);
    expect(fonts.toTexels(quad).left).toBe(quad.left * fonts.SHEET_SIZE);
    expect(fonts.decodeText(bytes)).toBe("¿Qué?");
  });
});
