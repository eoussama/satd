import type { IPawnToken } from "../types/index.ts";

import { DECLARATORS } from "../consts/index.ts";
import { EPawnTokenKind } from "../enums/index.ts";
import { findPartners, splitAtCommas } from "./syntax.helper.ts";
import { tokenize } from "./token.helper.ts";



/*
 * What is remembered of a script is written back as the script had it, and a project can have come from anybody. What a file says a script had
 * is only taken for that where it can be nothing else: an argument that ends where the argument does, and a declaration that declares something and no more.
 * An argument can do something all the same, as GetLanguageString(playerid, "TITLE") calls a function. What one does is told here, and whoever opens a project from elsewhere holds that back.
 */

/**
 * @description
 * What ends a statement, opens a block of them or gives the compiler an order, none of which stands in an argument
 */
const ENDING: ReadonlySet<string> = new Set([";", "{", "}", "#", "\\"]);

/**
 * @description
 * What gives a variable another value
 */
const SETTING: ReadonlySet<string> = new Set(["=", "+=", "-=", "*=", "/=", "%=", "&=", "|=", "^=", "<<=", ">>=", ">>>=", "++", "--"]);

/**
 * @description
 * What only computes something, or is told by the compiler, whatever it is given
 */
const HARMLESS: ReadonlySet<string> = new Set(["sizeof", "tagof", "defined", "float", "floatabs", "floatadd", "floatcos", "floatdiv", "floatfract", "floatmul", "floatround", "floatsin", "floatsqroot", "floatsub", "max", "min", "random"]);

/**
 * @description
 * Read a piece of code, as far as it is whole by itself: nothing in it is cut off, and what is written behind it is read as it stands
 *
 * @param source - The code
 * @returns Its pieces, or none where it is not whole
 */
function readWhole(source: string): ReadonlyArray<IPawnToken> {
  const { comments, issues, tokens } = tokenize(source);
  const partners = findPartners(tokens);
  const end = tokens.at(-1)?.end ?? 0;
  // A comment to the end of the line takes along whatever comes to stand behind it.
  const isOpen = comments.some(comment => comment.start >= end && source.startsWith("//", comment.start));
  const isPaired = tokens.every(({ kind, text }, index) => kind !== EPawnTokenKind.PUNCTUATOR || !/^[()[\]{}]$/.test(text) || (partners[index] ?? -1) !== -1);

  return issues.length > 0 || isOpen || !isPaired ? [] : tokens;
}

/**
 * @description
 * List what some code does besides being a value: the functions it calls, but for those that only compute something, and the variables it gives another value
 *
 * @param source - The code, which is an argument or a declaration
 * @returns The names of them, each once. What has none is listed as what stands there.
 */
export function listActs(source: string): ReadonlyArray<string> {
  const { tokens } = tokenize(source);
  // What a variable is declared with is its first value, and no other one.
  const isDeclared = DECLARATORS.includes(tokens[0]?.text ?? "");

  return [...new Set(tokens.flatMap(({ kind, text }, index) => {
    const next = tokens[index + 1]?.text ?? "";
    const isCalled = next === "(" && (kind === EPawnTokenKind.IDENTIFIER || text === ")" || text === "]");

    if (kind === EPawnTokenKind.PUNCTUATOR && SETTING.has(text) && !(isDeclared && text === "=")) {
      return [tokens.slice(0, index).findLast(token => token.kind === EPawnTokenKind.IDENTIFIER)?.text ?? (next === "" ? text : next)];
    }

    return isCalled && !HARMLESS.has(text) ? [text] : [];
  }))];
}

/**
 * @description
 * Check if a text is one argument of a call and nothing besides
 *
 * @param source - The text
 * @param isText - Whether it is what a TextDraw says, which a script can have arguments of its own behind
 * @returns True if it is, false for what would go on behind the argument
 */
export function isLoneArgument(source: string, isText: boolean = false): boolean {
  const tokens = readWhole(source);

  return tokens.length > 0
    && tokens.every(({ kind, text }) => kind !== EPawnTokenKind.PUNCTUATOR || !ENDING.has(text))
    && (isText || splitAtCommas(tokens, findPartners(tokens), 0, tokens.length).length === 1);
}

/**
 * @description
 * Check if a text declares a variable and is nothing besides
 *
 * @param source - The text, without what ends the statement
 * @returns True if it is, false for anything else
 */
export function isLoneDeclaration(source: string): boolean {
  const tokens = readWhole(source);
  const given = tokens.findIndex(({ text }) => text === "=");

  return DECLARATORS.includes(tokens[0]?.text ?? "")
    && tokens.every(({ kind, text }, index) => kind !== EPawnTokenKind.PUNCTUATOR || !ENDING.has(text) || ((text === "{" || text === "}") && given !== -1 && index > given));
}

/**
 * @description
 * Check if a text is a name as the compiler reads one, however long it is
 *
 * @param text - The text
 * @returns True if it is, false otherwise
 */
export function isSymbol(text: string): boolean {
  return /^[A-Z_@][\w@]*$/i.test(text);
}
