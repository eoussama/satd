import type { TNullable } from "@eoussama/core";
import type { IPawnToken } from "../types/index.ts";

import { DECLARATORS } from "../consts/index.ts";
import { EPawnTokenKind } from "../enums/index.ts";
import { toCp1252Byte } from "./encoding.helper.ts";
import { splitHandle } from "./home.helper.ts";
import { toEscape } from "./string.helper.ts";
import { findPartners, partnerAt, splitAtCommas } from "./syntax.helper.ts";
import { tokenize } from "./token.helper.ts";



/*
 * What is remembered of a script is written back as the script had it, and a project can have come from anybody. So what a file says a script had is not taken
 * as it stands: it is read, held to the little that an argument or a declaration is made of, and written anew from the pieces that were read.
 * Nobody has to know then where the compiler reads something otherwise than the editor does, as it does where a comment starts after a string that ends in a backslash:
 * there is no comment in what comes out, no backslash behind another and no end of a line but those between the pieces of a declaration. What is anything else is not taken at all.
 *
 * An argument can do something all the same, as GetLanguageString(playerid, "TITLE") calls a function. What one does is told here, and whoever opens a project from elsewhere holds that back.
 */

/**
 * @description
 * What gives a variable another value
 */
const SETTING: ReadonlySet<string> = new Set(["=", "+=", "-=", "*=", "/=", "%=", "&=", "|=", "^=", "<<=", ">>=", ">>>=", "++", "--"]);

/**
 * @description
 * The signs an argument can have, which are none that end a statement or give the compiler an order
 */
const SIGNS: ReadonlySet<string> = new Set([...SETTING, "+", "-", "*", "/", "%", "&", "|", "^", "~", "!", "<", ">", "<<", ">>", ">>>", "<=", ">=", "==", "!=", "&&", "||", "?", ":", ",", ".", "(", ")", "[", "]", "{", "}"]);

/**
 * @description
 * The signs a value can start with, and those behind which it still is one
 */
const [BEGINNING, ENDING]: readonly [ReadonlySet<string>, ReadonlySet<string>] = [new Set(["-", "!", "~", "(", "++", "--"]), new Set([")", "]", "}", "++", "--"])];

/**
 * @description
 * The words that are no name of anything: those of statements, and those that put something right into what the compiler writes. The names that start with two underscores are the compiler's own too.
 */
const WORDS: ReadonlySet<string> = new Set([
  ...DECLARATORS,
  ...["assert", "break", "case", "char", "continue", "default", "do", "else", "emit", "enum", "exit", "for", "forward", "goto", "if", "native", "operator", "return", "sleep", "state", "switch", "while"],
]);

/**
 * @description
 * What only computes something, or is told by the compiler, whatever it is given
 */
const HARMLESS: ReadonlySet<string> = new Set(["sizeof", "tagof", "defined", "float", "floatabs", "floatadd", "floatcos", "floatdiv", "floatfract", "floatmul", "floatround", "floatsin", "floatsqroot", "floatsub", "max", "min", "random"]);

/**
 * @description
 * What a string and a constant of one character look like in which no reader sees the start of a comment, or its end somewhere else.
 * They are of ASCII alone, as they are once their other letters are escaped: which bytes any other letter becomes is up to the program the code is pasted into,
 * and some make a quote of one or a backslash of half of it.
 */
const [STRING, CHARACTER] = [/^"(?:(?!["*/\\])[\u0020-\u007E]|\\["A-Z0-9]|\/(?!\*)|\*(?!\/))*"$/i, /^'(?:(?!["'*/\\])[\u0020-\u007E]|\\[A-Z0-9])'$/i];

/**
 * @description
 * What stands before a name without parentheses
 */
const TELLING: ReadonlySet<string> = new Set(["sizeof", "tagof"]);

/**
 * @description
 * Check if a piece of code is one an argument can have
 *
 * @param token - The piece
 * @param token.kind - What kind of piece it is
 * @param token.text - The piece as it is written
 * @returns True if it is, false otherwise
 */
function isPlain({ kind, text }: IPawnToken): boolean {
  switch (kind) {
    case EPawnTokenKind.STRING:
      return STRING.test(text);

    case EPawnTokenKind.CHARACTER:
      return CHARACTER.test(text);

    case EPawnTokenKind.IDENTIFIER:
      return !text.startsWith("__") && !WORDS.has(text);

    case EPawnTokenKind.PUNCTUATOR:
      return SIGNS.has(text);

    default:
      return true;
  }
}

/**
 * @description
 * Check if pieces of code are values with the signs between them that go there: two values have one between them, parentheses behind a name are those of a call,
 * and brackets and braces behind one are those of an index. A point stands within a name, as in text.color, which a script can define.
 *
 * @param tokens - The pieces
 * @param isDeclared - Whether they are what a declaration has behind its words, where an array can have no size and is given its values between braces, the last of which can go on for the rest of it
 * @returns True if they are, and end in a value, false otherwise
 */
function isExpression(tokens: ReadonlyArray<IPawnToken>, isDeclared: boolean): boolean {
  const given = isDeclared ? tokens.findIndex(({ text }) => text === "=") : -1;
  let isValue = false;

  for (const [index, token] of tokens.entries()) {
    const { kind, text } = token;
    const before = tokens[index - 1];
    const isName = before?.kind === EPawnTokenKind.IDENTIFIER;

    if (isDeclared && (text === "{" || text === "...")) {
      if (given === -1 || index < given || !["{", ",", text === "{" ? "=" : ","].includes(before?.text ?? "")) {
        return false;
      }

      isValue = text === "...";
    }
    else if (!isPlain(token)) {
      return false;
    }
    else if (kind !== EPawnTokenKind.PUNCTUATOR) {
      // A text can be made of several, and of names that stand for one.
      const isText = (kind === EPawnTokenKind.STRING && before?.kind !== EPawnTokenKind.PUNCTUATOR) || (kind === EPawnTokenKind.IDENTIFIER && before?.kind === EPawnTokenKind.STRING);

      if (isValue && !isText && !(kind === EPawnTokenKind.IDENTIFIER && TELLING.has(before?.text ?? ""))) {
        return false;
      }

      isValue = true;
    }
    else if (isValue) {
      if ((text === "(" && !isName) || ((text === "[" || text === "{") && !isName && before?.text !== "]" && before?.text !== "}") || (text === "." && (!isName || before.end !== token.start)) || text === "!" || text === "~") {
        return false;
      }

      isValue = ENDING.has(text);
    }
    else if (!BEGINNING.has(text) && !(text === ")" && before?.text === "(") && !(isDeclared && text === "]" && before?.text === "[")) {
      return false;
    }
    else {
      isValue = text === ")" || text === "]";
    }
  }

  return isValue;
}

/**
 * @description
 * Write pieces of code anew, with a space or the end of a line where there was anything between two of them, and without what that was
 *
 * @param tokens - The pieces
 * @param hasLines - Whether they stay on the lines they are on
 * @returns The code
 */
function write(tokens: ReadonlyArray<IPawnToken>, hasLines: boolean): string {
  return tokens.map((token, index) => {
    const before = tokens[index - 1];

    return before === undefined || before.end === token.start ? token.text : `${hasLines && before.line !== token.line ? "\n\t" : " "}${token.text}`;
  }).join("");
}

/**
 * @description
 * Write the letters of a string that are not of ASCII as the bytes they are in a script, which each is read as wherever the code goes
 *
 * @param text - The string, with its quotes
 * @returns The string with those escaped that are one byte there. Any other stays, which no script has.
 */
function toEscaped(text: string): string {
  return text.replaceAll(/\P{ASCII}/gu, (letter) => {
    const byte = toCp1252Byte(letter);

    return byte === null ? letter : toEscape(byte);
  });
}

/**
 * @description
 * Read a piece of code from anywhere as what an argument is made of
 *
 * @param source - The code
 * @returns Its pieces, or none where it is cut off, has a bracket without its partner, or has anything in it an argument does not have
 */
function readPlain(source: string): ReadonlyArray<IPawnToken> {
  const { issues, tokens: read } = tokenize(source);
  const tokens = read.map((token): IPawnToken => token.kind === EPawnTokenKind.STRING ? { ...token, text: toEscaped(token.text) } : token);
  const partners = findPartners(tokens);
  const isPaired = tokens.every(({ kind, text }, index) => kind !== EPawnTokenKind.PUNCTUATOR || !/^[()[\]{}]$/.test(text) || partnerAt(partners, index) !== -1);

  return issues.length === 0 && isPaired ? tokens : [];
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
  // What a variable is declared with is its first value, and gives it no other one.
  const given = DECLARATORS.includes(tokens[0]?.text ?? "") ? tokens.findIndex(({ text }) => text === "=") : -1;

  return [...new Set(tokens.flatMap(({ kind, text }, index) => {
    const next = tokens[index + 1]?.text ?? "";
    const isCalled = next === "(" && (kind === EPawnTokenKind.IDENTIFIER || text === ")" || text === "]");

    if (kind === EPawnTokenKind.PUNCTUATOR && SETTING.has(text) && index !== given) {
      return [tokens.slice(0, index).findLast(token => token.kind === EPawnTokenKind.IDENTIFIER)?.text ?? (next === "" ? text : next)];
    }

    return isCalled && !HARMLESS.has(text) ? [text] : [];
  }))];
}

/**
 * @description
 * Take a text from anywhere for one argument of a call
 *
 * @param source - The text
 * @param isText - Whether it is what a TextDraw says, which a script can have arguments of its own behind
 * @returns The argument, written anew, or null for anything that is not one and nothing besides
 */
export function toLoneArgument(source: string, isText: boolean = false): TNullable<string> {
  const tokens = readPlain(source);
  const isArgument = isExpression(tokens, false)
    && (isText || splitAtCommas(tokens, findPartners(tokens), 0, tokens.length).length === 1);

  return isArgument ? write(tokens, false) : null;
}

/**
 * @description
 * Take a text from anywhere for what a TextDraw is kept in
 *
 * @param source - The text
 * @returns The variable with its indexes, written anew, or null for anything else, as one that only a function finds
 */
export function toLoneHandle(source: string): TNullable<string> {
  const handle = toLoneArgument(source);

  return handle === null || splitHandle(handle) === null || listActs(handle).length > 0 ? null : handle;
}

/**
 * @description
 * Take a text from anywhere for the declaration of a variable
 *
 * @param source - The text, without what ends the statement
 * @param variable - The variable it is to declare, and no other one with it
 * @returns The declaration, written anew on as many lines, or null for anything that is not one and nothing besides
 */
export function toLoneDeclaration(source: string, variable: string): TNullable<string> {
  const tokens = readPlain(source);
  const words = tokens.findIndex(({ text }) => !DECLARATORS.includes(text));
  const declared = tokens.slice(words);
  const given = declared.findIndex(({ text }) => text === "=");
  const tagged = given === -1 ? declared : declared.slice(0, given);
  const named = write(tagged.slice(tagged[1]?.text === ":" ? 2 : 0), false);
  const isDeclaration = words > 0
    && isExpression(declared, true)
    && splitHandle(named)?.variable === variable
    && splitAtCommas(declared, findPartners(declared), 0, declared.length).length === 1
    && listActs(source).length === 0;

  return isDeclaration ? write(tokens, true) : null;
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
