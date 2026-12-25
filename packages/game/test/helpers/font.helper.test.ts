import type { TFontSheet } from "@satd/fonts";

import { EFontDictionaryKind } from "@satd/assets";
import { EFontSheet } from "@satd/fonts";
import { describe, expect, it } from "vitest";

import { EMPTY_GAME_CACHE } from "../../src/consts/cache.const.ts";
import { EGameProblemCode } from "../../src/enums/game-problem-code.enum.ts";
import { findGameFolder } from "../../src/helpers/folder.helper.ts";
import { loadFontData, loadFontSheets } from "../../src/helpers/font.helper.ts";
import { hashBytes } from "../../src/helpers/hash.helper.ts";
import { buildDictionary, buildDxt3Block, buildTexture } from "../builders/dictionary.builder.ts";
import { buildFile } from "../builders/file.builder.ts";
import { buildFontData, TEST_FONT_DATA } from "../builders/font-data.builder.ts";



/**
 * @description
 * The two sheets, in the order the tests ask for them
 */
const SHEETS: ReadonlyArray<TFontSheet> = [EFontSheet.FONT1, EFontSheet.FONT2];

/**
 * @description
 * A small fonts.txd: the two sheets, 4 by 4 each and white throughout, font2 first and solid, font1 fainter
 */
const FONTS = buildDictionary([
  buildTexture({ name: "font2", level: buildDxt3Block(15) }),
  buildTexture({ name: "font1", level: buildDxt3Block(13) }),
]);



describe("loadFontData", () => {
  it("should read the widths of the glyphs from the data/fonts.dat of the game's folder", async () => {
    const loaded = await loadFontData(findGameFolder([buildFile("GTA/data/FONTS.DAT", buildFontData())]));

    expect(loaded.data).toEqual(TEST_FONT_DATA);
    expect(loaded.problems).toEqual([]);
  });

  it("should tell widths that are not the stock ones as such, and use them all the same", async () => {
    const loaded = await loadFontData(findGameFolder([buildFile("data/fonts.dat", buildFontData())]));

    expect(loaded.isStock).toBe(false);
    expect(loaded.data).not.toBeNull();
  });

  it("should keep the file it read, as the user's file holds it", async () => {
    const bytes = buildFontData();
    const loaded = await loadFontData(findGameFolder([buildFile("data/fonts.dat", bytes)]));

    expect(Array.from(loaded.cache.files.values())).toEqual([{ path: "data/fonts.dat", size: bytes.length, hash: hashBytes(bytes), bytes }]);
  });

  it("should read the widths from what was read before, with no folder and without reading the file again", async () => {
    const reads: Array<string> = [];
    const folder = findGameFolder([buildFile("data/fonts.dat", buildFontData(), reads)]);
    const first = await loadFontData(folder);
    const second = await loadFontData(folder, first.cache);
    const third = await loadFontData(null, first.cache);

    expect(reads).toEqual(["data/fonts.dat"]);
    expect(second.data).toEqual(TEST_FONT_DATA);
    expect(third.data).toEqual(TEST_FONT_DATA);
    expect(third.cache).toBe(first.cache);
  });

  it("should give no widths and a problem when the folder has no data/fonts.dat", async () => {
    const loaded = await loadFontData(findGameFolder([buildFile("models/fonts.txd")]));

    expect(loaded.data).toBeNull();
    expect(loaded.isStock).toBe(false);
    expect(loaded.problems).toEqual([{ code: EGameProblemCode.MISSING_FILE, path: "data/fonts.dat", message: "data/fonts.dat is not in the game folder." }]);
  });

  it("should give no widths and everything wrong with a file the game could not use", async () => {
    const [table] = TEST_FONT_DATA.tables;
    const broken = buildFontData(2, [{ ...table, widths: table.widths.with(9, 256) }]);
    const loaded = await loadFontData(findGameFolder([buildFile("data/fonts.dat", broken)]));

    expect(loaded.data).toBeNull();
    expect(loaded.isStock).toBe(false);
    expect(loaded.problems).toEqual([
      { code: EGameProblemCode.INVALID_FONT_DATA, path: "data/fonts.dat", message: "data/fonts.dat, line 11: expected a whole number from 0 to 255 after [PROP], found 256." },
      { code: EGameProblemCode.INVALID_FONT_DATA, path: "data/fonts.dat", message: "data/fonts.dat: expected a [PROP] section for table 1." },
      { code: EGameProblemCode.INVALID_FONT_DATA, path: "data/fonts.dat", message: "data/fonts.dat: expected a [UNPROP] section for table 1." },
      { code: EGameProblemCode.INVALID_FONT_DATA, path: "data/fonts.dat", message: "data/fonts.dat: expected a [REPLACEMENT_SPACE_CHAR] section for table 1." },
    ]);
  });

  it("should give no widths for a file that is no fonts.dat at all", async () => {
    const loaded = await loadFontData(findGameFolder([buildFile("data/fonts.dat", [0x16, 0, 0, 0, 0xFF, 0xFE])]));

    expect(loaded.data).toBeNull();
    expect(loaded.problems.length).toBe(6);
    expect(loaded.problems.every(problem => problem.code === EGameProblemCode.INVALID_FONT_DATA)).toBe(true);
  });

  it("should keep a file the game could not use, so that it is not read again", async () => {
    const reads: Array<string> = [];
    const folder = findGameFolder([buildFile("data/fonts.dat", [1, 2, 3], reads)]);
    const first = await loadFontData(folder);
    const second = await loadFontData(folder, first.cache);

    expect(reads).toEqual(["data/fonts.dat"]);
    expect(second.data).toBeNull();
    expect(second.problems).toEqual(first.problems);
  });

  it("should give the widths with what is only odd about the file", async () => {
    const loaded = await loadFontData(findGameFolder([buildFile("data/fonts.dat", buildFontData(3))]));

    expect(loaded.data).toEqual(TEST_FONT_DATA);
    expect(loaded.problems).toEqual([{ code: EGameProblemCode.ODD_FONT_DATA, path: "data/fonts.dat", message: "data/fonts.dat, line 4: expected 2 after [TOTAL_FONTS], found 3." }]);
  });

  it("should give a problem and no widths when the file cannot be read", async () => {
    const folder = findGameFolder([{ path: "data/fonts.dat", size: 1, read: async () => Promise.reject(new Error("Gone.")) }]);
    const loaded = await loadFontData(folder);

    expect(loaded.data).toBeNull();
    expect(loaded.problems).toEqual([{ code: EGameProblemCode.UNREADABLE_FILE, path: "data/fonts.dat", message: "data/fonts.dat could not be read. Gone." }]);
  });
});

describe("loadFontSheets", () => {
  it("should read the two sheets from the models/fonts.txd of the game's folder, each under its name", async () => {
    const loaded = await loadFontSheets(findGameFolder([buildFile("Game/MODELS/FONTS.TXD", FONTS)]), SHEETS);

    expect(Array.from(loaded.sheets)).toEqual([
      [EFontSheet.FONT1, { width: 4, height: 4, alpha: new Uint8Array(16).fill(221), pixels: null }],
      [EFontSheet.FONT2, { width: 4, height: 4, alpha: new Uint8Array(16).fill(255), pixels: null }],
    ]);
    expect(loaded.problems).toEqual([]);
  });

  it("should tell the sheets by their names, in any case and any order", async () => {
    const bytes = buildDictionary([buildTexture({ name: "FONT1", level: buildDxt3Block(1) }), buildTexture({ name: "other" }), buildTexture({ name: "Font2", level: buildDxt3Block(2) })]);
    const loaded = await loadFontSheets(findGameFolder([buildFile("models/fonts.txd", bytes)]), SHEETS);

    expect(loaded.sheets.get(EFontSheet.FONT1)?.alpha).toEqual(new Uint8Array(16).fill(17));
    expect(loaded.sheets.get(EFontSheet.FONT2)?.alpha).toEqual(new Uint8Array(16).fill(34));
  });

  it("should keep the colors of a sheet that is not white throughout", async () => {
    const bytes = buildDictionary([buildTexture({ name: "font1", level: buildDxt3Block(10, 0xF800) }), buildTexture({ name: "font2" })]);
    const loaded = await loadFontSheets(findGameFolder([buildFile("models/fonts.txd", bytes)]), SHEETS);

    expect(loaded.sheets.get(EFontSheet.FONT1)?.alpha).toEqual(new Uint8Array(16).fill(170));
    expect(loaded.sheets.get(EFontSheet.FONT1)?.pixels?.subarray(0, 8)).toEqual(Uint8Array.from([255, 0, 0, 170, 255, 0, 0, 170]));
    expect(loaded.sheets.get(EFontSheet.FONT2)?.pixels).toBeNull();
  });

  it("should take a sheet of any size", async () => {
    const bytes = buildDictionary([buildTexture({ name: "font1", width: 8, height: 4, level: [...buildDxt3Block(1), ...buildDxt3Block(2)] }), buildTexture({ name: "font2" })]);
    const sheet = (await loadFontSheets(findGameFolder([buildFile("models/fonts.txd", bytes)]), SHEETS)).sheets.get(EFontSheet.FONT1);

    expect([sheet?.width, sheet?.height]).toEqual([8, 4]);
    expect(sheet?.alpha.subarray(0, 8)).toEqual(Uint8Array.from([17, 17, 17, 17, 34, 34, 34, 34]));
  });

  it("should read the sheets that are asked for, and no other", async () => {
    const folder = findGameFolder([buildFile("models/fonts.txd", FONTS)]);
    const one = await loadFontSheets(folder, [EFontSheet.FONT2]);
    const none = await loadFontSheets(folder, []);

    expect(Array.from(one.sheets.keys())).toEqual([EFontSheet.FONT2]);
    expect(Array.from(one.cache.sheets.keys())).toEqual([EFontSheet.FONT2]);
    expect(none.sheets.size).toBe(0);
    expect(none.cache.sheets.size).toBe(0);
    expect(none.kind).toBe(EFontDictionaryKind.MODIFIED);
  });

  it("should say what the dictionary is next to the stock one", async () => {
    const modified = await loadFontSheets(findGameFolder([buildFile("models/fonts.txd", FONTS)]), SHEETS);
    const other = await loadFontSheets(findGameFolder([buildFile("models/fonts.txd", buildDictionary([buildTexture({ name: "radardisc" })]))]), []);

    expect(modified.kind).toBe(EFontDictionaryKind.MODIFIED);
    expect(other.kind).toBe(EFontDictionaryKind.NOT_FONTS);
  });

  it("should not decode again a sheet that was decoded before, nor read the file again", async () => {
    const reads: Array<string> = [];
    const folder = findGameFolder([buildFile("models/fonts.txd", FONTS, reads)]);
    const first = await loadFontSheets(folder, [EFontSheet.FONT1]);
    const second = await loadFontSheets(folder, SHEETS, first.cache);
    const third = await loadFontSheets(null, SHEETS, second.cache);

    expect(reads).toEqual(["models/fonts.txd"]);
    expect(second.sheets.get(EFontSheet.FONT1)).toBe(first.sheets.get(EFontSheet.FONT1));
    expect(third.sheets.get(EFontSheet.FONT1)).toBe(first.sheets.get(EFontSheet.FONT1));
    expect(third.sheets.get(EFontSheet.FONT2)).toBe(second.sheets.get(EFontSheet.FONT2));
    expect(third.cache).toBe(second.cache);
    expect(first.cache.sheets.size).toBe(1);
    expect(EMPTY_GAME_CACHE.sheets.size).toBe(0);
  });

  it("should give the sheet a dictionary has when it lacks the other, with a problem for the one it lacks", async () => {
    const bytes = buildDictionary([buildTexture({ name: "font2" }), buildTexture({ name: "font3" })]);
    const loaded = await loadFontSheets(findGameFolder([buildFile("models/fonts.txd", bytes)]), SHEETS);

    expect(Array.from(loaded.sheets.keys())).toEqual([EFontSheet.FONT2]);
    expect(loaded.kind).toBe(EFontDictionaryKind.NOT_FONTS);
    expect(loaded.problems).toEqual([{ code: EGameProblemCode.MISSING_TEXTURE, path: "models/fonts.txd", message: "models/fonts.txd has no texture named font1." }]);
  });

  it("should give the sheet that can be decoded when the other cannot, with a problem for that one", async () => {
    const bytes = buildDictionary([buildTexture({ name: "font2", d3dFormat: 0x32495441 }), buildTexture({ name: "font1" })]);
    const loaded = await loadFontSheets(findGameFolder([buildFile("models/fonts.txd", bytes)]), SHEETS);

    expect(Array.from(loaded.sheets.keys())).toEqual([EFontSheet.FONT1]);
    expect(Array.from(loaded.cache.sheets.keys())).toEqual([EFontSheet.FONT1]);
    expect(loaded.problems).toEqual([{
      code: EGameProblemCode.INVALID_TEXTURE,
      path: "models/fonts.txd",
      message: "models/fonts.txd: Level 0 of texture \"font2\" cannot be decoded. Its header names no layout that is decoded here: raster format 0x300, Direct3D format 0x32495441, flagged as compressed.",
    }]);
  });

  it("should give a sheet whose file holds less than its layout takes as the game shows it, with no problem", async () => {
    const bytes = buildDictionary([buildTexture({ name: "font2", level: [1, 2, 3, 4] }), buildTexture({ name: "font1", levelCount: 0 })]);
    const loaded = await loadFontSheets(findGameFolder([buildFile("models/fonts.txd", bytes)]), SHEETS);

    expect(Array.from(loaded.sheets.keys()).sort()).toEqual([EFontSheet.FONT1, EFontSheet.FONT2].sort());
    expect(loaded.problems).toEqual([]);
    expect(loaded.sheets.get(EFontSheet.FONT1)?.alpha).toEqual(new Uint8Array(16));
  });

  it("should give no sheet and a problem when the folder has no models/fonts.txd", async () => {
    const loaded = await loadFontSheets(findGameFolder([buildFile("data/fonts.dat")]), SHEETS);

    expect(loaded.sheets.size).toBe(0);
    expect(loaded.kind).toBeNull();
    expect(loaded.problems).toEqual([{ code: EGameProblemCode.MISSING_FILE, path: "models/fonts.txd", message: "models/fonts.txd is not in the game folder." }]);
  });

  it("should give no sheet and a problem for a file that is no texture dictionary", async () => {
    const loaded = await loadFontSheets(findGameFolder([buildFile("models/fonts.txd", buildFontData())]), SHEETS);

    expect(loaded.sheets.size).toBe(0);
    expect(loaded.kind).toBeNull();
    expect(loaded.problems.map(problem => problem.code)).toEqual([EGameProblemCode.INVALID_DICTIONARY]);
  });
});
