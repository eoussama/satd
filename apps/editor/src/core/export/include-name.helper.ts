import type { IIssue, ITextDraw, TScope } from "@satd/model";
import type { IPawnIssue } from "@satd/pawn";

import type { IPawnSettings } from "../types/export.type.ts";

import { t } from "@satd/language";
import { EIssueCode, EScope, ESeverity } from "@satd/model";
import { createPawnIssue, EPawnIssueCode, EVariableShape, MAX_NAME_LENGTH, toFreePawnName, toPawnName } from "@satd/pawn";
import { INCLUDE_NAMES } from "../consts/include-name.const.ts";



/*
 * What @satd/model leaves out of the names a TextDraw cannot be exported as: it reserves the words and the constants of the compiler (RESERVED_NAMES),
 * and none of the names the includes of a script have, such as main, printf, min and random. A TextDraw called one of them would be exported
 * as code that does not compile. @satd/pawn leaves the same names out of those it keeps the arrays and the functions of an export clear of.
 * This is the one place that makes up for it: once the packages have the names, it goes, with what asks it.
 */

/**
 * @description
 * What the names of the functions of an export start with in each scope, before what the user has them named after
 */
const FUNCTION_STARTS: Readonly<Record<TScope, ReadonlyArray<string>>> = {
  [EScope.GLOBAL]: ["CreateGlobal", "ShowGlobal", "HideGlobal"],
  [EScope.PLAYER]: ["CreatePlayer", "ShowPlayer", "HidePlayer"],
};

/**
 * @description
 * What the names of the functions a gamemode calls start with
 */
const GAMEMODE_STARTS: ReadonlyArray<string> = ["Show", "Hide", "Click", "ClickPlayer"];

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
    issues.push(createPawnIssue(EPawnIssueCode.NAME_CHANGED, t("export.nameIsANameTheIncludesOf", { name: JSON.stringify(textdraw.name), name2: name }), textdraw.id));

    return { ...textdraw, name };
  });

  return { textdraws: named, issues };
}

/**
 * @description
 * The names of an export that are of no TextDraw, as its code compiles with them
 */
export interface IOwnOptions {

  /**
   * @description
   * What the arrays are called, and what the functions are named after
   */
  readonly names: Pick<IPawnSettings, "functionName" | "globalArray" | "playerArray">;

  /**
   * @description
   * What is to be told of the ones that had to give way, of those the code has
   */
  readonly issues: ReadonlyArray<IPawnIssue>;
}

/**
 * @description
 * Name the arrays and the functions of an export so that its code compiles, those of the scopes it has a TextDraw in.
 * The functions keep one name between them: where the includes have one of them, as they have ShowPlayerDialog
 * for functions named after Dialog, all of them are named after Dialog_.
 *
 * @param pawn - How the project is written as Pawn code
 * @param textdraws - The TextDraws to export
 * @returns The names, and what is to be told of them
 */
export function withOwnOptions(pawn: IPawnSettings, textdraws: ReadonlyArray<ITextDraw>): IOwnOptions {
  const scopes = Object.values(EScope).filter(scope => textdraws.some(textdraw => textdraw.scope === scope));
  const base = toPawnName(pawn.functionName);
  const taken = pawn.functions ? [...scopes.flatMap(scope => FUNCTION_STARTS[scope]), ...pawn.gamemode ? GAMEMODE_STARTS : []].map(start => `${start}${base}`).find(isIncludeName) : undefined;
  const issues: Array<IPawnIssue> = [];

  /**
   * @description
   * Take note of a name the includes have
   *
   * @param name - The name
   * @param instead - What becomes of it
   */
  const tell = (name: string, instead: string): void => {
    issues.push(createPawnIssue(EPawnIssueCode.NAME_CHANGED, t("export.nameIsANameTheIncludesOf2", { name: JSON.stringify(name), instead })));
  };

  /**
   * @description
   * Name the array of a scope
   *
   * @param name - What the user calls it
   * @param scope - The scope
   * @returns The name it is exported under
   */
  const nameArray = (name: string, scope: TScope): string => {
    if (pawn.variables !== EVariableShape.ARRAY || !scopes.includes(scope) || !isIncludeName(name)) {
      return name;
    }

    const own = toOwnName(name);

    tell(name, t("export.theArrayIsExportedAsOwn", { own }));

    return own;
  };

  const [globalArray, playerArray] = [nameArray(pawn.globalArray, EScope.GLOBAL), nameArray(pawn.playerArray, EScope.PLAYER)];

  if (taken !== undefined) {
    tell(taken, t("export.theFunctionsAreNamedAfterBase", { base }));
  }

  return { names: { functionName: taken === undefined ? pawn.functionName : `${base}_`, globalArray, playerArray }, issues };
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
    message: t("export.nameIsNotANameAPawn", { name: JSON.stringify(name) }),
  }));
}
