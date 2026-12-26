import type { ITextDraw } from "@satd/model";
import type { TAccentStyle } from "@satd/pawn";

import type { IExportSettings } from "../types/export.type.ts";
import type { IScript, IScriptNote } from "../types/script.type.ts";

import { EAccentStyle, encodeCp1252, exportPawn } from "@satd/pawn";
import { toExportOptions } from "./options.helper.ts";



/**
 * @description
 * Write TextDraws as Pawn code, the way a project is exported
 *
 * @param textdraws - The TextDraws, in the order of the document
 * @param settings - How the project is exported
 * @returns The code, what could not be written as the TextDraws have it, and where each TextDraw is in the code
 */
export function writeScript(textdraws: ReadonlyArray<ITextDraw>, settings: IExportSettings): IScript {
  const { code, places, issues } = exportPawn(textdraws, toExportOptions(settings, textdraws));

  return { code, issues, places: new Map(places.map(({ textdrawId, lines }) => [textdrawId, lines])) };
}

/**
 * @description
 * List what could not be written as the TextDraws of a script have it, each under what the TextDraw is called
 *
 * @param issues - What the pawn package says of it
 * @param textdraws - The TextDraws that were written
 * @param name - What the document is called, for what is about none of them in particular
 * @returns The notes, in the order the package tells of them
 */
export function toNotes(issues: IScript["issues"], textdraws: ReadonlyArray<ITextDraw>, name: string): Array<IScriptNote> {
  if (issues.length === 0) {
    return [];
  }

  const names = new Map(textdraws.map(textdraw => [textdraw.id, textdraw.name]));

  return issues.map(({ message, severity, textdrawId }) => ({ id: textdrawId, name: names.get(textdrawId ?? "") ?? name, severity, message }));
}

/**
 * @description
 * Check if two lists of what could not be written say the same
 *
 * @param first - A list
 * @param second - Another list
 * @returns True if nothing tells the two apart, false otherwise
 */
export function isSameNotes(first: ReadonlyArray<IScriptNote>, second: ReadonlyArray<IScriptNote>): boolean {
  return first.length === second.length && first.every((note, index) => {
    const other = second[index];

    return note.id === other?.id && note.name === other.name && note.message === other.message && note.severity === other.severity;
  });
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
