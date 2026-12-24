import type { IPawnToken } from "../types/index.ts";



/**
 * @description
 * The bracket that closes each bracket that opens
 */
const CLOSERS: Readonly<Record<string, string>> = { "(": ")", "[": "]", "{": "}" };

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
  const open: Array<number> = [];

  tokens.forEach((token, index) => {
    const opener = open.findLast(candidate => CLOSERS[tokens[candidate]?.text ?? ""] === token.text);

    if (Object.hasOwn(CLOSERS, token.text)) {
      open.push(index);
    }
    else if (opener !== undefined && Object.values(CLOSERS).includes(token.text)) {
      partners[opener] = index;
      partners[index] = opener;
      open.length = open.indexOf(opener);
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
