import type { TNullable } from "@eoussama/core";
import type { IPawnToken, IPawnTokens } from "@satd/pawn";

import type { TCodeTone } from "../enums/code-tone.enum.ts";
import type { ICodeSpan } from "../types/code.type.ts";

import { EPawnTokenKind, PAWN_CONSTANTS, RESERVED_WORDS } from "@satd/pawn";

import { ECodeTone } from "../enums/code-tone.enum.ts";



/**
 * @description
 * A name written the way constants are, in capitals
 */
const CAPITALS = /^[A-Z][A-Z\d_]+$/;

/**
 * @description
 * What the names that are the same in all code are: the words the compiler keeps for itself, and the constants of both servers.
 * true and false are among both, and are read as the numbers they stand for.
 */
const KNOWN_NAMES: ReadonlyMap<string, TCodeTone> = new Map([
  ...RESERVED_WORDS.map(word => [word, ECodeTone.KEYWORD] as const),
  ...Object.keys(PAWN_CONSTANTS).map(name => [name, ECodeTone.CONSTANT] as const),
]);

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
  const token = tokens[index];
  const next = tokens[index + 1];
  const before = tokens[index - 1];
  const name = token?.text ?? "";
  const known = KNOWN_NAMES.get(name);

  if (known !== undefined) {
    return known;
  }

  if (before?.text === "#" && before.line === token?.line) {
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
 * apart into, so what is a string and what is a comment is what the compiler takes for one.
 * It looks at no more than a piece and its neighbors: it is for reading code, not for checking it.
 *
 * @param code - The code, taken apart by the pawn package
 * @param code.tokens - The pieces of the code
 * @param code.comments - Where its comments are
 * @returns The stretches that have a color, in the order they stand in the code
 */
export function highlightPawn({ tokens, comments }: Pick<IPawnTokens, "comments" | "tokens">): Array<ICodeSpan> {
  const spans: Array<ICodeSpan> = comments.map(({ start, end }) => ({ start, end, tone: ECodeTone.COMMENT }));

  tokens.forEach(({ start, end }, index) => {
    const tone = toTone(tokens, index);

    if (tone !== null) {
      spans.push({ start, end, tone });
    }
  });

  return spans.sort((left, right) => left.start - right.start);
}
