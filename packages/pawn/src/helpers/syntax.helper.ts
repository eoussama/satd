import type { IPawnToken } from "../types/index.ts";

import { EPawnTokenKind } from "../enums/index.ts";



/**
 * @description
 * What stands where the code has no piece: before its first one and after its last one
 */
const NOTHING: IPawnToken = { kind: EPawnTokenKind.PUNCTUATOR, text: "", start: 0, end: 0, line: -1 };

/**
 * @description
 * The bracket that closes each bracket that opens
 */
const CLOSERS: Readonly<Record<string, string>> = { "(": ")", "[": "]", "{": "}" };

/**
 * @description
 * Take the piece that stands at a place
 *
 * @param tokens - The pieces of the code
 * @param index - The place, which may be before the first piece or after the last
 * @returns The piece, or an empty one on line -1 when no piece stands there
 */
export function tokenAt(tokens: ReadonlyArray<IPawnToken>, index: number): IPawnToken {
  return tokens[index] ?? NOTHING;
}

/**
 * @description
 * Tell where the partner of the bracket at a place is
 *
 * @param partners - Where the partner of each bracket is
 * @param index - The place, which may be before the first piece or after the last
 * @returns The place of the partner, or -1 when the piece there has none
 */
export function partnerAt(partners: ReadonlyArray<number>, index: number): number {
  return partners[index] ?? -1;
}

/**
 * @description
 * Pair up the brackets of a piece of code: parentheses, square brackets and braces.
 * A bracket that closes pairs with the nearest one before it that is still open and of its kind,
 * and the ones it steps over are left without a partner.
 *
 * @param tokens - The pieces of the code
 * @returns For each piece, where its partner is among the pieces, or -1 if it has none or is not a bracket
 */
export function findPartners(tokens: ReadonlyArray<IPawnToken>): Array<number> {
  const partners = tokens.map(() => -1);
  const open = new Map<string, Array<number>>(Object.values(CLOSERS).map(closer => [closer, []]));

  tokens.forEach((token, index) => {
    open.get(CLOSERS[token.text] ?? "")?.push(index);

    const opener = open.get(token.text)?.pop();

    if (opener !== undefined) {
      partners[opener] = index;
      partners[index] = opener;

      for (const waiting of open.values()) {
        while ((waiting.at(-1) ?? -1) > opener) {
          waiting.pop();
        }
      }
    }
  });

  return partners;
}

/**
 * @description
 * Tell which pieces of a piece of code belong to a line that gives the compiler an order, such as #define
 * or #include: the lines that start with a number sign, with the lines a backslash joins to them
 *
 * @param tokens - The pieces of the code
 * @returns For each piece, true if it is on such a line and false otherwise
 */
export function findDirectives(tokens: ReadonlyArray<IPawnToken>): Array<boolean> {
  let line = -1;
  let isDirective = false;

  return tokens.map((token) => {
    if (token.line !== line) {
      line = token.line;
      isDirective = token.text === "#";
    }

    return isDirective;
  });
}

/**
 * @description
 * Find where the statement a piece belongs to starts, going back to a semicolon, a brace, a line that gives
 * the compiler an order, or a bracket that the piece is inside of. Brackets that are closed on the way are
 * stepped over whole, and so are the braces around the values a variable is given.
 *
 * @param tokens - The pieces of the code
 * @param partners - Where the partner of each bracket is
 * @param directives - Which pieces are on a line that gives the compiler an order
 * @param index - The place of the piece
 * @returns The place of the first piece of the statement
 */
export function findStatementStart(tokens: ReadonlyArray<IPawnToken>, partners: ReadonlyArray<number>, directives: ReadonlyArray<boolean>, index: number): number {
  let start = index;

  while (start > 0) {
    const before = tokenAt(tokens, start - 1).text;
    const partner = partnerAt(partners, start - 1);
    const isValue = before === "}" && partner !== -1 && tokenAt(tokens, partner - 1).text === "=";

    if (([";", "{", "}", "(", "["].includes(before) && !isValue) || directives[start - 1] === true) {
      break;
    }

    start = ([")", "]"].includes(before) || isValue) && partner !== -1 ? partner : start - 1;
  }

  return start;
}

/**
 * @description
 * Split a run of pieces at the commas that are not inside brackets of their own, which is what separates the
 * arguments of a call and the members of an enum
 *
 * @param tokens - The pieces of the code
 * @param partners - Where the partner of each bracket is
 * @param start - The place of the first piece of the run
 * @param end - The place after its last piece
 * @returns The pieces of each part, one part more than there are commas, any of which may be empty
 */
export function splitAtCommas(tokens: ReadonlyArray<IPawnToken>, partners: ReadonlyArray<number>, start: number, end: number): Array<Array<IPawnToken>> {
  const parts: Array<Array<IPawnToken>> = [];
  let first = start;

  for (let index = start; index <= end; index = Math.max(partnerAt(partners, index), index) + 1) {
    if (index === end || tokenAt(tokens, index).text === ",") {
      parts.push(tokens.slice(first, index));
      first = index + 1;
    }
  }

  return parts;
}
