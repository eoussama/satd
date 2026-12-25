import type { TNullable } from "@eoussama/core";
import type { IGameProblem } from "@satd/game";
import type { IPreviewIssue, TPreviewKind } from "@satd/preview";
import type { IPicture } from "@satd/raster";

import type { IPreviewReading } from "./answer.helper.ts";

import { EGameProblemCode } from "@satd/game";
import { EPreviewKind, EPreviewProblem } from "@satd/preview";
import { describe, expect, it } from "vitest";

import { MODELS_UNREAD } from "../consts/game-message.const.ts";
import { EArchiveReach } from "../enums/archive-reach.enum.ts";
import { EPreviewLack } from "../enums/preview-lack.enum.ts";
import { describePreview } from "./answer.helper.ts";



const PICTURE: IPicture = { width: 1, height: 1, pixels: new Uint8Array(4) };
const ABSENT: IGameProblem = { code: EGameProblemCode.MISSING_FILE, path: "models/gta3.img", message: "x.dff is in none of the archives of the game folder." };

/**
 * @description
 * Make what was read for a preview, where a test only says what matters to it
 *
 * @param number - The model number that is asked for
 * @param parts - What was read: the kind and the number that is drawn, the picture, what is wrong and what is at hand
 * @returns The reading
 */
function read(number: number, parts: { kind?: TPreviewKind; drawn?: number; picture?: TNullable<IPicture>; problems?: Array<IGameProblem>; issues?: Array<IPreviewIssue> } & Partial<Pick<IPreviewReading, "isDefined" | "isLost" | "reach">> = {}): IPreviewReading {
  const { kind = EPreviewKind.VEHICLE, drawn = number, picture = PICTURE, problems = [], issues = [], isDefined = true, isLost = false, reach = EArchiveReach.AT_HAND } = parts;

  return {
    number,
    model: { subject: { kind, model: drawn, definition: null }, source: null, problems, paintProblems: [] },
    rendered: { picture, issues, problems, cache: null as never },
    isDefined,
    isLost,
    reach,
  };
}

describe("what is told of a model preview", () => {
  describe("with a picture", () => {
    it("should be nothing but the picture when the model is as the game shows it", () => {
      expect(describePreview(read(411))).toEqual({ picture: PICTURE, lack: null, reasons: [] });
    });

    it("should say why another model stands in for the one that was asked for", () => {
      const stand = (number: number, drawn: number): ReadonlyArray<string> => describePreview(read(number, { drawn, kind: EPreviewKind.OBJECT })).reasons;

      expect(stand(569, 537)).toEqual(["The game shows Freight (537) in the place of Freight Trailer (569)."]);
      expect(stand(1373, 18631)).toEqual(["The game never previews model 1373. It shows a placeholder in its place."]);
      expect(stand(12345, 18631)).toEqual(["No model has the number 12345. The game shows a placeholder in its place."]);
      expect(stand(-2000, 18631)).toEqual(["The project has no custom model -2000. The game shows a placeholder for a model it does not have."]);
      expect(stand(31000, 18631)).toEqual(["No model has the number 31000. The original client can crash on a number of 20000 or more."]);
    });

    it("should say what could not be read of the model, each thing once", () => {
      const problem = { ...ABSENT, message: "infernus.txd is in none of the archives of the game folder." };

      expect(describePreview(read(411, { problems: [problem, problem] })).reasons).toEqual([problem.message]);
    });

    it("should say that a part has no place", () => {
      expect(describePreview(read(411, { issues: [{ problem: EPreviewProblem.MISSING_PART, subject: "infernus" }] })).reasons).toEqual(["A part of Infernus (411) has no place in it, and is left out."]);
    });

    it("should say that a texture is missing for a custom model alone, whose files are the user's own", () => {
      const issues = [{ problem: EPreviewProblem.MISSING_TEXTURE, subject: "logo" }];

      expect(describePreview(read(411, { issues })).reasons).toEqual([]);
      expect(describePreview(read(-2000, { issues })).reasons).toEqual(["The texture dictionary has no texture logo. What is painted with it has its plain color."]);
    });

    it("should say of all the textures a custom model lacks at once, and name the first of them", () => {
      const issues = ["seat", "wheel", "frame", "spokes", "logo"].map(subject => ({ problem: EPreviewProblem.MISSING_TEXTURE, subject }));

      expect(describePreview(read(-2000, { issues })).reasons).toEqual(["The texture dictionary lacks 5 textures the model names: seat, wheel, frame and 2 more. What is painted with them has its plain color."]);
      expect(describePreview(read(-2000, { issues: issues.slice(0, 2) })).reasons).toEqual(["The texture dictionary lacks 2 textures the model names: seat, wheel. What is painted with them has its plain color."]);
    });

    it("should say nothing of the textures of a placeholder, which is no model of the project", () => {
      const issues = [{ problem: EPreviewProblem.MISSING_TEXTURE, subject: "nothing" }];

      expect(describePreview(read(-2000, { drawn: 18631, kind: EPreviewKind.OBJECT, issues })).reasons).toEqual(["The project has no custom model -2000. The game shows a placeholder for a model it does not have."]);
    });
  });

  describe("without one", () => {
    it("should be that the game shows no model for the number, with the numbers it shows one for", () => {
      const answer = describePreview(read(613, { kind: EPreviewKind.NONE, picture: null }));

      expect(answer.lack).toBe(EPreviewLack.NOT_SHOWN);
      expect(answer.reasons).toEqual(["The game shows no model for the number 613. It shows skins, vehicles from 400 to 611, and objects from 321 to 373 and from 615 on."]);
    });

    it("should be that the folder has to be brought back when the model is not kept and the archives are out of reach", () => {
      const answer = describePreview(read(411, { picture: null, problems: [ABSENT], reach: EArchiveReach.AWAY }));

      expect(answer.lack).toBe(EPreviewLack.AWAY);
      expect(answer.reasons).toEqual(["Infernus (411) is not kept in this browser, and your game folder is out of reach. Bring the folder back to show it."]);
    });

    it("should be that the folder has to be read again when it was read before the editor looked for models", () => {
      const answer = describePreview(read(7, { kind: EPreviewKind.NONE, picture: null, isDefined: false, reach: EArchiveReach.UNREAD }));

      expect(answer).toEqual({ picture: null, lack: EPreviewLack.AWAY, reasons: [MODELS_UNREAD] });
    });

    it("should be that the folder has no archive, or has none with the model in it", () => {
      const none = describePreview(read(411, { picture: null, problems: [ABSENT], reach: EArchiveReach.NONE }));
      const absent = describePreview(read(411, { picture: null, problems: [ABSENT] }));

      expect(none).toMatchObject({ lack: EPreviewLack.MISSING, reasons: ["Infernus (411) cannot be shown: your game folder has no models/gta3.img, which the models are in."] });
      expect(absent).toMatchObject({ lack: EPreviewLack.MISSING, reasons: [ABSENT.message] });
    });

    it("should be that the player has no model of its own, wherever the archives are", () => {
      const problem = { code: EGameProblemCode.MISSING_FILE, path: null, message: "Model 0 has no model file." };

      expect(describePreview(read(0, { picture: null, problems: [problem], reach: EArchiveReach.AWAY }))).toMatchObject({ lack: EPreviewLack.MISSING, reasons: [problem.message] });
    });

    it("should be that the files of a custom model are to be given again, with a placeholder at hand or without", () => {
      const reasons = ["The files of custom model -2000 are not in this browser. Give them to the project again to see it."];

      expect(describePreview(read(-2000, { drawn: 18631, kind: EPreviewKind.OBJECT, isLost: true }))).toEqual({ picture: PICTURE, lack: null, reasons });
      expect(describePreview(read(-2000, { drawn: 18631, kind: EPreviewKind.OBJECT, isLost: true, picture: null, reach: EArchiveReach.AWAY }))).toEqual({ picture: null, lack: EPreviewLack.MISSING, reasons });
    });

    it("should be that nothing says what the number is when a file that says so is missing, in place of a placeholder that may be wrong", () => {
      const answer = describePreview(read(1500, { drawn: 18631, kind: EPreviewKind.OBJECT, isDefined: false }));

      expect(answer).toEqual({ picture: null, lack: EPreviewLack.MISSING, reasons: ["Nothing in your game folder says what model 1500 is."] });
      expect(describePreview(read(7, { kind: EPreviewKind.NONE, picture: null })).reasons).toEqual(["Nothing in your game folder says what model 7 is."]);
    });
  });
});
