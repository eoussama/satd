import type { TNullable } from "@eoussama/core";

import type { IPawnInvocation, IPawnInvocations, IPawnNative, IPawnToken } from "../types/index.ts";

import { PAWN_NATIVES } from "../consts/index.ts";
import { EPawnCall, EPawnTokenKind } from "../enums/index.ts";
import { findDirectives, findPartners, findStatementStart, partnerAt, tokenAt } from "./syntax.helper.ts";



/**
 * @description
 * What a name of one of the TextDraw functions looks like, alone or wrapped: a known name, with something
 * in front that ends in an underscore, or something behind that starts with Ex or with an underscore.
 * The longer names come first, so that a name is not taken for a shorter one it starts with.
 */
const NATIVE_NAME = new RegExp(`^(?:\\w*_)?(${Object.keys(PAWN_NATIVES).sort((left, right) => right.length - left.length).join("|")})(?:(?:Ex|_)\\w*)?$`);

/**
 * @description
 * The words that declare a function, after which a name and a parenthesis are not a call
 */
const DECLARATORS: ReadonlyArray<string> = ["native", "forward", "stock", "public", "static"];

/**
 * @description
 * The words that start a loop
 */
const LOOPS: ReadonlyArray<string> = ["for", "while", "do"];

/**
 * @description
 * The words that put what follows them under a condition
 */
const CONDITIONS: ReadonlyArray<string> = ["if", "else", "switch", "case", "default"];

/**
 * @description
 * A piece of code as it is being read for its calls
 */
interface ICode {

  /**
   * @description
   * The pieces of the code
   */
  readonly tokens: ReadonlyArray<IPawnToken>;

  /**
   * @description
   * Where the partner of each bracket is
   */
  readonly partners: ReadonlyArray<number>;

  /**
   * @description
   * Which pieces are on a line that gives the compiler an order
   */
  readonly directives: ReadonlyArray<boolean>;
}

/**
 * @description
 * What surrounds a place in the code: the function it is in, and the loops and conditions it is under
 */
interface ISurroundings {

  /**
   * @description
   * The place of the brace that opens the function, or -1 outside any
   */
  readonly block: number;

  /**
   * @description
   * Whether a loop is around the place
   */
  readonly isLooped: boolean;

  /**
   * @description
   * Whether a condition is around the place
   */
  readonly isConditional: boolean;
}

/**
 * @description
 * Find the function a name calls, if it is one of the TextDraw functions or a wrapper around one
 *
 * @param name - The name
 * @returns The function, or null if the name is of no TextDraw function
 */
export function findNative(name: string): TNullable<IPawnNative> {
  return PAWN_NATIVES[NATIVE_NAME.exec(name)?.[1] ?? ""] ?? null;
}

/**
 * @description
 * Tell what kind of block a brace opens, from what stands before it: a loop, a condition, or anything else
 *
 * @param code - The code being read
 * @param index - The place of the opening brace
 * @returns The word that makes the block a loop or a condition, or an empty text for any other block
 */
function findBlockKeyword(code: ICode, index: number): string {
  const before = tokenAt(code.tokens, index - 1).text;
  const header = partnerAt(code.partners, index - 1);
  const keyword = before === ")" ? tokenAt(code.tokens, header - 1).text : before;

  return LOOPS.includes(keyword) || CONDITIONS.includes(keyword) ? keyword : "";
}

/**
 * @description
 * Tell, for every piece of the code, which function it is in and whether a loop or a condition written
 * with braces is around it
 *
 * @param code - The code being read
 * @returns The surroundings of each piece
 */
function findSurroundings(code: ICode): Array<ISurroundings> {
  const open: Array<string> = [];
  const counts = { loops: 0, conditions: 0 };
  let block = -1;

  return code.tokens.map((token, index) => {
    const isCode = code.directives[index] !== true;
    const closed = isCode && token.text === "}" ? open.pop() ?? "" : "";

    counts.loops -= LOOPS.includes(closed) ? 1 : 0;
    counts.conditions -= CONDITIONS.includes(closed) ? 1 : 0;
    block = open.length === 0 ? -1 : block;

    const surroundings = { block, isLooped: counts.loops > 0, isConditional: counts.conditions > 0 };

    if (isCode && token.text === "{") {
      const keyword = findBlockKeyword(code, index);

      block = open.length === 0 ? index : block;
      counts.loops += LOOPS.includes(keyword) ? 1 : 0;
      counts.conditions += CONDITIONS.includes(keyword) ? 1 : 0;
      open.push(keyword);
    }

    return surroundings;
  });
}

/**
 * @description
 * Split the pieces between the parentheses of a call at the commas that are not inside brackets of their own
 *
 * @param code - The code being read
 * @param open - The place of the opening parenthesis
 * @returns The pieces of each argument, none for a call that passes nothing
 */
function splitArguments(code: ICode, open: number): Array<Array<IPawnToken>> {
  const close = partnerAt(code.partners, open);
  const parts: Array<Array<IPawnToken>> = [];
  let start = open + 1;

  for (let index = start; index <= close; index = Math.max(partnerAt(code.partners, index), index) + 1) {
    if (index === close || tokenAt(code.tokens, index).text === ",") {
      parts.push(code.tokens.slice(start, index));
      start = index + 1;
    }
  }

  return parts.length === 1 && parts[0]?.length === 0 ? [] : parts;
}

/**
 * @description
 * Find what the result of a call is kept in: a variable, with any indexes behind it, that stands before an
 * equals sign right in front of the call. A tag in front of the call is stepped over.
 *
 * @param code - The code being read
 * @param index - The place of the name of the call
 * @returns The places of the first and of the last piece of the variable, or null if the result is not kept in one
 */
function findTarget(code: ICode, index: number): TNullable<readonly [first: number, last: number]> {
  const isTagged = tokenAt(code.tokens, index - 1).text === ":" && tokenAt(code.tokens, index - 2).kind === EPawnTokenKind.IDENTIFIER;
  const assign = index - (isTagged ? 3 : 1);
  let first = assign - 1;

  while (tokenAt(code.tokens, first).text === "]" && partnerAt(code.partners, first) > 0) {
    first = partnerAt(code.partners, first) - 1;
  }

  return tokenAt(code.tokens, assign).text === "=" && tokenAt(code.tokens, first).kind === EPawnTokenKind.IDENTIFIER ? [first, assign - 1] : null;
}

/**
 * @description
 * Check if a name with a parenthesis behind it declares or defines a function, and so is not a call:
 * it stands behind native, forward, stock, public or static, with or without a tag, or a brace opens
 * behind its closing parenthesis
 *
 * @param code - The code being read
 * @param index - The place of the name
 * @returns True if the name declares or defines a function, false if it calls one
 */
function isDeclaration(code: ICode, index: number): boolean {
  const isTagged = tokenAt(code.tokens, index - 1).text === ":" && tokenAt(code.tokens, index - 2).kind === EPawnTokenKind.IDENTIFIER;
  const before = tokenAt(code.tokens, index - (isTagged ? 3 : 1)).text;
  const close = partnerAt(code.partners, index + 1);

  return DECLARATORS.includes(before) || tokenAt(code.tokens, close + 1).text === "{";
}

/**
 * @description
 * Read the call a name makes
 *
 * @param code - The code being read
 * @param index - The place of the name
 * @param native - The function the name calls
 * @param surroundings - What is around the name
 * @returns The call
 */
function readInvocation(code: ICode, index: number, native: IPawnNative, surroundings: ISurroundings): IPawnInvocation {
  const name = tokenAt(code.tokens, index);
  const close = tokenAt(code.tokens, partnerAt(code.partners, index + 1));
  const target = native.call === EPawnCall.CREATE ? findTarget(code, index) : null;
  const start = findStatementStart(code.tokens, code.partners, code.directives, target === null ? index : target[0]);
  const prefix = code.tokens.slice(start, index).map(token => token.text);

  return {
    name: name.text,
    native,
    range: { start: name.start, end: close.end },
    arguments: splitArguments(code, index + 1),
    target: target === null ? [] : code.tokens.slice(target[0], target[1] + 1),
    block: surroundings.block,
    isLooped: surroundings.isLooped || prefix.some(text => LOOPS.includes(text)),
    isConditional: surroundings.isConditional || prefix.some(text => CONDITIONS.includes(text)),
  };
}

/**
 * @description
 * Find every call to one of the TextDraw functions in a piece of code, wherever it stands: over several
 * lines, beside other calls on one line, inside any function.
 * A name is told from a call when it only declares or defines a function, or stands on a line that gives the
 * compiler an order, such as a #define.
 *
 * @param tokens - The pieces of the code
 * @returns The calls, and the names of TextDraw functions whose parenthesis nothing closes
 */
export function findCalls(tokens: ReadonlyArray<IPawnToken>): IPawnInvocations {
  const code: ICode = { tokens, partners: findPartners(tokens), directives: findDirectives(tokens) };
  const surroundings = findSurroundings(code);
  const invocations: Array<IPawnInvocation> = [];
  const unbalanced: Array<IPawnToken> = [];

  tokens.forEach((token, index) => {
    const native = token.kind === EPawnTokenKind.IDENTIFIER && tokens[index + 1]?.text === "(" && code.directives[index] !== true ? findNative(token.text) : null;
    const around = surroundings[index];

    if (native === null || around === undefined || isDeclaration(code, index)) {
      return;
    }

    if (code.partners[index + 1] === -1) {
      unbalanced.push(token);
    }
    else {
      invocations.push(readInvocation(code, index, native, around));
    }
  });

  return { invocations, unbalanced };
}
