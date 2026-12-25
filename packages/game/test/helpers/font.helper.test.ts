import { describe, expect, it } from "vitest";

import { EGameProblemCode } from "../../src/enums/game-problem-code.enum.ts";
import { findGameFolder } from "../../src/helpers/folder.helper.ts";
import { loadFontData } from "../../src/helpers/font.helper.ts";
import { hashBytes } from "../../src/helpers/hash.helper.ts";
import { buildFile } from "../builders/file.builder.ts";
import { buildFontData, TEST_FONT_DATA } from "../builders/font-data.builder.ts";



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
