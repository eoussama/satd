import type { IGamePart } from "@satd/game";

import type { IGameReport } from "../types/game.type.ts";

import { EFontDictionaryKind } from "@satd/assets";
import { EGamePart } from "@satd/game";
import { describe, expect, it } from "vitest";

import { TEST_REPORT } from "../../test/report.ts";
import { describeReading, hasFonts } from "./summary.helper.ts";



/**
 * @description
 * Tell of a game that lacks one of the things the editor reads
 *
 * @param part - The thing
 * @returns What is known of the game
 */
function without(part: IGamePart["part"]): IGameReport {
  return { ...TEST_REPORT, parts: TEST_REPORT.parts.map(other => other.part === part ? { ...other, found: [], missing: other.found } : other) };
}

describe("what is known of the game, in short", () => {
  it("should have the fonts once both of their files are there and can be used, whatever else is missing", () => {
    expect(hasFonts(null)).toBe(false);
    expect(hasFonts(TEST_REPORT)).toBe(true);
    expect(hasFonts({ ...TEST_REPORT, sheets: EFontDictionaryKind.STOCK, isStock: true })).toBe(true);
  });

  it("should not have them with one of the two, as of a folder inside the game's, or with one that is of no use", () => {
    expect(hasFonts(without(EGamePart.FONT_DATA))).toBe(false);
    expect(hasFonts(without(EGamePart.FONT_SHEETS))).toBe(false);
    expect(hasFonts({ ...TEST_REPORT, data: null })).toBe(false);
    expect(hasFonts({ ...TEST_REPORT, sheets: EFontDictionaryKind.NOT_FONTS })).toBe(false);
  });

  it("should say where it was read from, how long ago, how much it is and that the browser keeps it", () => {
    expect(describeReading(TEST_REPORT, 1000)).toBe("Read from GTA San Andreas just now. 4 files, 9 KB, kept in this browser.");
    expect(describeReading(TEST_REPORT, 1000 + 3 * 60 * 60 * 1000)).toBe("Read from GTA San Andreas 3 hours ago. 4 files, 9 KB, kept in this browser.");
  });

  it("should name no folder for files that were given on their own, and say that the browser does not keep them", () => {
    expect(describeReading({ ...TEST_REPORT, root: null }, 1000)).toBe("Read just now. 4 files, 9 KB, kept in this browser.");
    expect(describeReading({ ...TEST_REPORT, root: "", unkept: "It is full." }, 1000)).toBe("Read just now. 4 files, 9 KB, known until this window is closed.");
  });
});
