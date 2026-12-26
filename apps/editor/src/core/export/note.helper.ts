import type { ITextDraw } from "@satd/model";

import type { IScript, IScriptNote } from "../types/script.type.ts";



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
