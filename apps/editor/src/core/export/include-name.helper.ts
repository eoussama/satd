import type { IIssue, ITextDraw } from "@satd/model";
import type { IPawnIssue } from "@satd/pawn";

import { EIssueCode, ESeverity } from "@satd/model";
import { createPawnIssue, EPawnIssueCode, MAX_NAME_LENGTH, toFreePawnName, toPawnName } from "@satd/pawn";
import { INCLUDE_NAMES } from "../consts/include-name.const.ts";



/*
 * What @satd/model leaves out of the names a TextDraw cannot be exported as: it reserves the words and the constants of the compiler (RESERVED_NAMES),
 * and none of the names the includes of a script have, such as main, printf, min and random. A TextDraw called one of them would be exported
 * as code that does not compile. This is the one place that makes up for it: once the package has the names, it goes, with what asks it.
 */

/**
 * @description
 * TextDraws under names their code compiles with
 */
export interface IOwnNames {

  /**
   * @description
   * The TextDraws, each the very one that was given unless its name had to give way
   */
  readonly textdraws: ReadonlyArray<ITextDraw>;

  /**
   * @description
   * What is to be told of the ones whose name did
   */
  readonly issues: ReadonlyArray<IPawnIssue>;
}

/**
 * @description
 * Check if a name is exported as one the includes of a script have
 *
 * @param name - The name of a TextDraw or of an array
 * @returns True if it is, false otherwise
 */
export function isIncludeName(name: string): boolean {
  return INCLUDE_NAMES.has(toPawnName(name));
}

/**
 * @description
 * Give a variable a name of its own in place of one the includes have, the way the pawn package does for a word of the language:
 * with an underscore behind it, and a number after that when another variable has that one
 *
 * @param name - The name, which the includes may have
 * @param taken - The names other variables have
 * @returns The name as it is, or another when the includes have it
 */
export function toOwnName(name: string, taken: ReadonlySet<string> = new Set()): string {
  return isIncludeName(name) ? toFreePawnName(`${toPawnName(name).slice(0, MAX_NAME_LENGTH - 1)}_`, taken) : name;
}

/**
 * @description
 * Give every TextDraw a name its code compiles with, whichever of the names includes have it goes by in the document
 *
 * @param textdraws - The TextDraws to export
 * @returns The TextDraws, and what is to be told of them
 */
export function withOwnNames(textdraws: ReadonlyArray<ITextDraw>): IOwnNames {
  if (!textdraws.some(textdraw => isIncludeName(textdraw.name))) {
    return { textdraws, issues: [] };
  }

  const taken = new Set(textdraws.map(textdraw => textdraw.name));
  const issues: Array<IPawnIssue> = [];

  const named = textdraws.map((textdraw) => {
    const name = toOwnName(textdraw.name, taken);

    if (name === textdraw.name) {
      return textdraw;
    }

    taken.add(name);
    issues.push(createPawnIssue(EPawnIssueCode.NAME_CHANGED, `${JSON.stringify(textdraw.name)} is a name the includes of a script have already. It is exported as ${name}.`, textdraw.id));

    return { ...textdraw, name };
  });

  return { textdraws: named, issues };
}

/**
 * @description
 * List the TextDraws of a document that are called something the includes of a script have, as the model lists the ones called a word of the language
 *
 * @param textdraws - The TextDraws of the document
 * @returns The issues, one for each of them
 */
export function findNameIssues(textdraws: ReadonlyArray<ITextDraw>): Array<IIssue> {
  return textdraws.filter(textdraw => isIncludeName(textdraw.name)).map(({ id, name }) => ({
    code: EIssueCode.INVALID_NAME,
    severity: ESeverity.ERROR,
    textdrawId: id,
    message: `${JSON.stringify(name)} is not a name a Pawn variable can have: the includes of a script have it already, for a function or a constant.`,
  }));
}
