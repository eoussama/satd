import type { TNullable } from "@eoussama/core";
import type { ITextDraw } from "@satd/model";

import type { ILiveScript, IScript, IScriptNote } from "../types/script.type.ts";

import { joinParts, t } from "@satd/language";
import { EPawnIssueCode } from "@satd/pawn";



/**
 * @description
 * List what there is to say of a script, each under what the TextDraw is called: what could not be written as it is, and what is not as in the
 * script it was imported from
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
 * Check if two lists of what there is to say of a script say the same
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
 * Say in a few words what became of the TextDraws in the code: that all of it is written as it is, or how much could not be.
 * Of code under the names of a script, it says how many TextDraws have them, how many were added, and how many of the script have another.
 *
 * @param script - The code, or null while there is none
 * @returns What to say
 */
export function describeScript(script: TNullable<Pick<ILiveScript, "added" | "issues" | "renamed" | "textdraws">>): string {
  const { added = null, issues = [], renamed = 0, textdraws: { length } = [] } = script ?? {};
  // An array that has no place left is told of with what would be kept in it.
  const lost = issues.filter(({ code, severity }) => severity !== null && code !== EPawnIssueCode.ARRAY_FULL).length;

  if (script !== null && length === 0) {
    return t("export.nothingToWrite");
  }

  if (added === null) {
    return lost === 0 ? t("export.everythingIsWrittenAsItIs") : t("export.countCouldNotBeWritten", { count: lost });
  }

  const kept = length - added - renamed;
  const all = length === 1 ? t("export.itIsNamedAsInTheScript") : t("export.allLengthAreNamedAsInThe", { length });

  return joinParts([
    ...kept === 0 ? [] : [kept === length ? all : t("export.keptNamedAsInTheScript", { kept })],
    ...added === 0 ? [] : [added === length ? t("export.addedAddedToTheScript", { added }) : t("export.countAdded", { count: added })],
    ...renamed === 0 ? [] : [t("export.note.renamedNamedOtherwise", { renamed })],
    ...lost === 0 ? [] : [t("common.problems", { count: lost })],
  ]);
}
