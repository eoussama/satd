import type { TNullable } from "@eoussama/core";
import type { IPawnToken } from "@satd/pawn";

import type { TCodeTone } from "../enums/code-tone.enum.ts";
import type { ICodeSpan } from "../types/code.type.ts";

import { EPawnTokenKind, PAWN_CONSTANTS, RESERVED_WORDS } from "@satd/pawn";

import { ECodeTone } from "../enums/code-tone.enum.ts";



/**
 * @description
 * A comment of either kind. One that is never closed goes on to the end of the code.
 */
const COMMENT = /\/\/[^\r\n]*|\/\*[\s\S]*?(?:\*\/|$)/g;

/**
 * @description
 * A name written the way constants are, in capitals
 */
const CAPITALS = /^[A-Z][A-Z\d_]+$/;

/**
 * @description
 * The words the compiler keeps for itself
 */
const KEYWORDS: ReadonlySet<string> = new Set(RESERVED_WORDS);

/**
 * @description
 * What stands before a name with a colon after it that is no tag: the label of a case, and the first way of a condition
 */
const BEFORE_LABEL: ReadonlyArray<string | undefined> = ["case", "?"];

/**
 * @description
 * Tell what a name is by what stands around it
 *
 * @param tokens - The pieces of the code
 * @param index - Which piece the name is
 * @returns What the name is, or null for a variable, which has no color of its own
 */
function toNameTone(tokens: ReadonlyArray<IPawnToken>, index: number): TNullable<TCodeTone> {
  const [token, next, before] = [tokens[index], tokens[index + 1], tokens[index - 1]];
  const name = token?.text ?? "";

  // true and false are words the compiler keeps for itself, and are read as the numbers they stand for.
  if (Object.hasOwn(PAWN_CONSTANTS, name)) {
    return ECodeTone.CONSTANT;
  }

  if (KEYWORDS.has(name) || (before?.text === "#" && before.line === token?.line)) {
    return ECodeTone.KEYWORD;
  }

  if (next?.text === ":" && next.start === token?.end && !BEFORE_LABEL.includes(before?.text)) {
    return ECodeTone.TAG;
  }

  if (next?.text === "(") {
    return ECodeTone.FUNCTION;
  }

  return CAPITALS.test(name) ? ECodeTone.CONSTANT : null;
}

/**
 * @description
 * Tell what a piece of code is as far as its color goes
 *
 * @param tokens - The pieces of the code
 * @param index - Which piece
 * @returns What it is, or null for one that has no color of its own
 */
function toTone(tokens: ReadonlyArray<IPawnToken>, index: number): TNullable<TCodeTone> {
  const token = tokens[index];

  switch (token?.kind) {
    case EPawnTokenKind.IDENTIFIER:
      return toNameTone(tokens, index);

    case EPawnTokenKind.NUMBER:
      return ECodeTone.NUMBER;

    case EPawnTokenKind.STRING:

    case EPawnTokenKind.CHARACTER:
      return ECodeTone.STRING;

    default:
      return token?.text === "#" ? ECodeTone.KEYWORD : null;
  }
}

/**
 * @description
 * Tell which stretches of Pawn code have a color, and what each is. It goes by the pieces the pawn package takes the code
 * apart into, so what is a string and what is a comment is what the compiler takes for one. The package passes over comments,
 * so they are looked for in what lies between its pieces.
 * It looks at no more than a piece and its neighbors: it is for reading code, not for checking it.
 *
 * @param source - The code
 * @param tokens - The pieces of the code, as the package gives them
 * @returns The stretches that have a color, in the order they stand in the code
 */
export function highlightPawn(source: string, tokens: ReadonlyArray<IPawnToken>): Array<ICodeSpan> {
  const spans: Array<ICodeSpan> = [];

  /**
   * @description
   * Look for comments between two pieces
   *
   * @param start - Where the first piece ends
   * @param end - Where the second one starts
   */
  const addComments = (start: number, end: number): void => {
    // Most of what lies between two pieces is a blank or nothing at all.
    if (end - start < 2) {
      return;
    }

    for (const match of source.slice(start, end).matchAll(COMMENT)) {
      spans.push({ start: start + match.index, end: start + match.index + match[0].length, tone: ECodeTone.COMMENT });
    }
  };

  let end = 0;

  for (const [index, token] of tokens.entries()) {
    const tone = toTone(tokens, index);

    addComments(end, token.start);

    if (tone !== null) {
      spans.push({ start: token.start, end: token.end, tone });
    }

    end = token.end;
  }

  addComments(end, source.length);

  return spans;
}
