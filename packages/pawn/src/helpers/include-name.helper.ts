import type { IIssue, ITextDraw, TScope } from "@satd/model";

import type { IPawnExportOptions, IPawnIssue } from "../types/index.ts";

import { t } from "@satd/language";
import { EIssueCode, EScope, ESeverity } from "@satd/model";
import { FUNCTION_PREFIXES, GAMEMODE_PREFIXES, INCLUDE_NAMES, MAX_NAME_LENGTH } from "../consts/index.ts";
import { EPawnIssueCode, EVariableShape } from "../enums/index.ts";
import { createPawnIssue } from "./issue.helper.ts";
import { toFreePawnName, toFunctionBase, toPawnName } from "./name.helper.ts";



/*
 * What @satd/model leaves out of the names a TextDraw cannot be exported as: it reserves the words and the constants of the compiler (RESERVED_NAMES),
 * and none of the names the includes of a script have, such as main, printf, min and random. A TextDraw called one of them would be exported
 * as code that does not compile. An export leaves the same names out of those it keeps the arrays and the functions clear of, for it writes what it is asked for.
 * This is the one place that makes up for it. Whoever exports asks here first, and has it tell what became of the names.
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
function toOwnName(name: string, taken: ReadonlySet<string> = new Set()): string {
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
 * The options of an export that say which names there are in the code besides those of the TextDraws
 */
export type TNamingOptions = Pick<IPawnExportOptions, "functionName" | "functions" | "gamemode" | "globalArray" | "playerArray" | "variables">;

/**
 * @description
 * The names of an export that are of no TextDraw, as its code compiles with them
 */
export interface IOwnOptions {

  /**
   * @description
   * What the arrays are called, and what the functions are named after
   */
  readonly names: Pick<IPawnExportOptions, "functionName" | "globalArray" | "playerArray">;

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
 * @param options - How the code is written
 * @param textdraws - The TextDraws to export
 * @returns The names, and what is to be told of them
 */
export function withOwnOptions(options: TNamingOptions, textdraws: ReadonlyArray<ITextDraw>): IOwnOptions {
  const scopes = Object.values(EScope).filter(scope => textdraws.some(textdraw => textdraw.scope === scope));
  const base = toFunctionBase(options.functionName);
  const taken = options.functions ? [...scopes.flatMap(scope => FUNCTION_PREFIXES[scope]), ...options.gamemode ? Object.values(GAMEMODE_PREFIXES) : []].map(start => `${start}${base}`).find(isIncludeName) : undefined;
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
    if (options.variables !== EVariableShape.ARRAY || !scopes.includes(scope) || !isIncludeName(name)) {
      return name;
    }

    const own = toOwnName(name);

    tell(name, t("export.theArrayIsExportedAsOwn", { own }));

    return own;
  };

  const [globalArray, playerArray] = [nameArray(options.globalArray, EScope.GLOBAL), nameArray(options.playerArray, EScope.PLAYER)];

  if (taken === undefined) {
    return { names: { functionName: options.functionName, globalArray, playerArray }, issues };
  }

  // The underscore has to be in what is left of a name that is cut.
  const own = toFunctionBase(`${base}_`) === base ? base.slice(0, -1) : base;

  tell(taken, t("export.theFunctionsAreNamedAfterBase", { base: own }));

  return { names: { functionName: `${own}_`, globalArray, playerArray }, issues };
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
