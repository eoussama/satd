import type { ITextDraw } from "@satd/model";
import type { TAccentStyle } from "@satd/pawn";

import type { IExportSettings } from "../types/export.type.ts";
import type { IScript } from "../types/script.type.ts";

import { EAccentStyle, encodeCp1252, EVariableShape, exportPawn } from "@satd/pawn";
import { toOwnName, withOwnNames } from "./include-name.helper.ts";
import { toExportOptions } from "./options.helper.ts";



/**
 * @description
 * Write TextDraws as Pawn code, the way a project is exported. A variable whose name the includes of a script have is written under another, which is told.
 *
 * @param textdraws - The TextDraws, in the order of the document
 * @param settings - How the project is exported
 * @returns The code, what could not be written as the TextDraws have it, and where each TextDraw is in the code
 */
export function writeScript(textdraws: ReadonlyArray<ITextDraw>, settings: IExportSettings): IScript {
  const { globalArray, playerArray, variables } = settings.pawn;
  const named = variables === EVariableShape.NAMED ? withOwnNames(textdraws) : { textdraws, issues: [] };
  const { code, places, issues } = exportPawn(named.textdraws, {
    ...toExportOptions(settings, textdraws),
    globalArray: toOwnName(globalArray),
    playerArray: toOwnName(playerArray),
  });

  return { code, issues: [...named.issues, ...issues], places: new Map(places.map(({ textdrawId, lines }) => [textdrawId, lines])) };
}

/**
 * @description
 * Make what a file of code holds. Code whose accented letters are written as they are needs a file saved as Windows-1252,
 * where each is the one byte the game is to receive, and is given as those bytes. Any other code is the same in every encoding,
 * and is given as a text. So is code that holds a character Windows-1252 does not have, which only comes from imported code.
 *
 * @param source - The code
 * @param accents - How the code writes accented letters
 * @returns What the file holds
 */
export function toScriptContent(source: string, accents: TAccentStyle): BlobPart {
  const [, bytes] = accents === EAccentStyle.RAW ? encodeCp1252(source) : [null, null];

  return bytes === null ? source : new Uint8Array(bytes);
}
