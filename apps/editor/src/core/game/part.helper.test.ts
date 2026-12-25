import type { IGamePart } from "@satd/game";

import { EFontDictionaryKind } from "@satd/assets";
import { EGamePart, EGameProblemCode } from "@satd/game";
import { describe, expect, it } from "vitest";

import { TEST_REPORT } from "../../test/report.ts";
import { EArchiveReach } from "../enums/archive-reach.enum.ts";
import { EGamePartState } from "../enums/game-part-state.enum.ts";
import { describeGamePart, findGamePart, findPartProblems, getGamePartState } from "./part.helper.ts";



/**
 * @description
 * Pick what the folder of the tests has of one thing the editor reads
 *
 * @param part - The thing
 * @returns What the report of the tests says of it
 */
function pick(part: IGamePart["part"]): IGamePart {
  return TEST_REPORT.parts.find(found => found.part === part)!;
}

describe("the things the editor reads of a game folder", () => {
  describe("the thing a file is a part of", () => {
    it("should be the one the game package lists the place of the file under, in any letter case", () => {
      expect(findGamePart("data/fonts.dat")).toBe(EGamePart.FONT_DATA);
      expect(findGamePart("MODELS/FONTS.TXD")).toBe(EGamePart.FONT_SHEETS);
      expect(findGamePart("models/pcbtns.txd")).toBe(EGamePart.BUTTONS);
      expect(findGamePart("models/hud.txd")).toBe(EGamePart.SPRITES);
      expect(findGamePart("SAMP/samaps.txd")).toBe(EGamePart.SAMP_SPRITES);
      expect(findGamePart("models/gta3.img")).toBe(EGamePart.MODELS);
    });

    it("should be the sprite libraries for a file of the folder of libraries, and for a dictionary the game makes itself", () => {
      expect(findGamePart("models/txd/LD_SPAC.txd")).toBe(EGamePart.SPRITES);
      expect(findGamePart("models/generic/vehicle.txd")).toBe(EGamePart.SPRITES);
    });

    it("should be the models for a file previews are made from, the definition files a player's lists name among them", () => {
      expect(findGamePart("data/handling.cfg")).toBe(EGamePart.MODELS);
      expect(findGamePart("DATA/maps/LA/LAe.IDE")).toBe(EGamePart.MODELS);
    });

    it("should be none for a file the editor does not read", () => {
      expect(findGamePart("data/plants.dat")).toBeNull();
      expect(findGamePart("models/txd/deeper/file.txd")).toBeNull();
    });
  });

  describe("the problems of a thing", () => {
    const problems = [
      { code: EGameProblemCode.ODD_FONT_DATA, path: "data/fonts.dat", message: "Odd." },
      { code: EGameProblemCode.INVALID_DICTIONARY, path: "models/txd/ld_test.txd", message: "Wrong." },
      { code: EGameProblemCode.DAMAGED_STORE, path: null, message: "Damaged." },
    ];

    it("should be the ones with a file of that thing", () => {
      expect(findPartProblems(EGamePart.FONT_DATA, problems)).toEqual([problems[0]]);
      expect(findPartProblems(EGamePart.SPRITES, problems)).toEqual([problems[1]]);
      expect(findPartProblems(EGamePart.BUTTONS, problems)).toEqual([]);
    });
  });

  describe("how much there is of a thing", () => {
    it("should be all of it when every file was found, a part when some are missing, and none when none was found", () => {
      expect(getGamePartState(pick(EGamePart.FONT_DATA), TEST_REPORT)).toBe(EGamePartState.FOUND);
      expect(getGamePartState(pick(EGamePart.SPRITES), TEST_REPORT)).toBe(EGamePartState.PARTIAL);
      expect(getGamePartState(pick(EGamePart.BUTTONS), TEST_REPORT)).toBe(EGamePartState.MISSING);
    });

    it("should be missing for the models without the archive most of them are in, whatever else was found of them", () => {
      const models = { ...pick(EGamePart.MODELS), found: ["data/peds.ide"], missing: ["models/gta3.img", "SAMP/SAMP.img"] };

      expect(getGamePartState(models, TEST_REPORT)).toBe(EGamePartState.MISSING);
      expect(getGamePartState({ ...models, found: ["models/GTA3.IMG"], missing: ["SAMP/SAMP.img"] }, TEST_REPORT)).toBe(EGamePartState.PARTIAL);
    });

    it("should be of no use when a font file was found that the game could not use", () => {
      expect(getGamePartState(pick(EGamePart.FONT_DATA), { ...TEST_REPORT, data: null })).toBe(EGamePartState.BROKEN);
      expect(getGamePartState(pick(EGamePart.FONT_SHEETS), { ...TEST_REPORT, sheets: null })).toBe(EGamePartState.BROKEN);
      expect(getGamePartState(pick(EGamePart.FONT_SHEETS), { ...TEST_REPORT, sheets: EFontDictionaryKind.NOT_FONTS })).toBe(EGamePartState.BROKEN);
    });
  });

  describe("what is said of a thing", () => {
    it("should say whether the font files are the stock ones or modified ones", () => {
      expect(describeGamePart(pick(EGamePart.FONT_DATA), TEST_REPORT)).toBe("Modified");
      expect(describeGamePart(pick(EGamePart.FONT_DATA), { ...TEST_REPORT, isStock: true })).toBe("Stock");
      expect(describeGamePart(pick(EGamePart.FONT_SHEETS), TEST_REPORT)).toBe("Modified");
      expect(describeGamePart(pick(EGamePart.FONT_SHEETS), { ...TEST_REPORT, sheets: EFontDictionaryKind.STOCK })).toBe("Stock");
    });

    it("should count the files of the sprite libraries", () => {
      expect(describeGamePart(pick(EGamePart.SPRITES), TEST_REPORT)).toBe("2 files");
      expect(describeGamePart({ ...pick(EGamePart.SPRITES), found: ["models/hud.txd"] }, TEST_REPORT)).toBe("1 file");
      expect(describeGamePart({ ...pick(EGamePart.SAMP_SPRITES), found: ["SAMP/samaps.txd"], missing: ["SAMP/vehicles128.txd"] }, TEST_REPORT)).toBe("1 of 2");
    });

    it("should say of the models that they were found, found in part, or not looked for yet", () => {
      const models = { ...pick(EGamePart.MODELS), found: ["models/gta3.img"], missing: [] };

      expect(describeGamePart(models, TEST_REPORT)).toBe("Found");
      expect(describeGamePart({ ...models, missing: ["SAMP/SAMP.img"] }, TEST_REPORT)).toBe("In part");
      expect(describeGamePart({ ...models, found: [] }, { ...TEST_REPORT, archives: EArchiveReach.UNREAD })).toBe("Not read yet");
    });

    it("should say that a thing was found, is missing, or cannot be used", () => {
      expect(describeGamePart({ ...pick(EGamePart.BUTTONS), found: ["models/pcbtns.txd"], missing: [] }, TEST_REPORT)).toBe("Found");
      expect(describeGamePart(pick(EGamePart.BUTTONS), TEST_REPORT)).toBe("Missing");
      expect(describeGamePart(pick(EGamePart.FONT_DATA), { ...TEST_REPORT, data: null })).toBe("Not usable");
    });
  });
});
