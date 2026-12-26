import type { ITextDraw } from "@satd/model";
import type { IPawnIssue, TAccentStyle } from "@satd/pawn";

import type { IExportSettings } from "../types/export.type.ts";
import type { IScript } from "../types/script.type.ts";

import { EAccentStyle, encodeCp1252, EPawnIssueCode, EVariableShape, exportPawn } from "@satd/pawn";
import { describeUnknown, showHidden } from "../character/describe.helper.ts";
import { toSentTextDraw } from "../textdraw/sent.helper.ts";
import { toOwnName, withOwnNames } from "./include-name.helper.ts";
import { toExportOptions } from "./options.helper.ts";



/**
 * @description
 * Say of the code that was written what the pawn package says, in words that name a character that does not show.
 * Of a character the game does not have it also says what comes nearest to it.
 *
 * @param issues - What the package says
 * @param textdraws - The TextDraws that were written
 * @returns The same, in those words
 */
function toSaid(issues: ReadonlyArray<IPawnIssue>, textdraws: ReadonlyArray<ITextDraw>): Array<IPawnIssue> {
  const texts = new Map(issues.length === 0 ? [] : textdraws.map(({ id, text }) => [id, text]));

  return issues.map((issue) => {
    const unknown = issue.code === EPawnIssueCode.UNENCODABLE_CHARACTER ? describeUnknown(texts.get(issue.textdrawId ?? "") ?? "") : null;

    return { ...issue, message: unknown ?? showHidden(issue.message) };
  });
}

/**
 * @description
 * Write TextDraws as Pawn code, the way a project is exported. A text is written as what a player is to see of it,
 * for SA-MP and for open.mp alike: with no spaces at its end, and never empty.
 * A variable whose name the includes of a script have is written under another, which is told.
 *
 * @param textdraws - The TextDraws, in the order of the document
 * @param settings - How the project is exported
 * @returns The code, what could not be written as the TextDraws have it, and where each TextDraw is in the code
 */
export function writeScript(textdraws: ReadonlyArray<ITextDraw>, settings: IExportSettings): IScript {
  const { globalArray, playerArray, variables } = settings.pawn;
  const sent = textdraws.map(toSentTextDraw);
  const named = variables === EVariableShape.NAMED ? withOwnNames(sent) : { textdraws: sent, issues: [] };
  const { code, places, issues } = exportPawn(named.textdraws, {
    ...toExportOptions(settings, textdraws),
    globalArray: toOwnName(globalArray),
    playerArray: toOwnName(playerArray),
  });

  return { code, issues: [...named.issues, ...toSaid(issues, textdraws)], places: new Map(places.map(({ textdrawId, lines }) => [textdrawId, lines])) };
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
