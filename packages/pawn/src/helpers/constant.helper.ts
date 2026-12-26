import type { TNullable } from "@eoussama/core";

import type { IPawnConstant, IPawnToken, TPawnConstants } from "../types/index.ts";

import { EPawnTokenKind, EPawnValue } from "../enums/index.ts";
import { evaluateExpression } from "./expression.helper.ts";
import { findDirectives, findPartners, partnerAt, splitAtCommas, tokenAt } from "./syntax.helper.ts";



/**
 * @description
 * A piece of code as it is being read for the names it gives values to
 */
interface ICode {

  /**
   * @description
   * The pieces of the code
   */
  readonly tokens: ReadonlyArray<IPawnToken>;

  /**
   * @description
   * The code itself
   */
  readonly source: string;

  /**
   * @description
   * Where the partner of each bracket is
   */
  readonly partners: ReadonlyArray<number>;

  /**
   * @description
   * The names found so far, which new ones are added to
   */
  readonly constants: Map<string, IPawnConstant>;

  /**
   * @description
   * The names the code gives more than one meaning, which stand for none of them
   */
  readonly ambiguous: Set<string>;
}

/**
 * @description
 * Make a piece that was not written, to stand where another one is
 *
 * @param text - The text of the piece
 * @param at - The piece it stands at
 * @param kind - The kind of the piece
 * @returns The piece
 */
function toToken(text: string, at: IPawnToken, kind: IPawnToken["kind"] = EPawnTokenKind.PUNCTUATOR): IPawnToken {
  return { kind, text, start: at.start, end: at.end, line: at.line };
}

/**
 * @description
 * Write pieces with one blank between them, which is how two ways of spacing one expression are told to be one
 *
 * @param tokens - The pieces
 * @returns The pieces, joined
 */
function toText(tokens: ReadonlyArray<IPawnToken>): string {
  return tokens.map(token => token.text).join(" ");
}

/**
 * @description
 * Keep a name with what it stands for.
 * A name the code gives two meanings stands for neither: which one holds depends on what the compiler is
 * told and on where the name is used, so the name is dropped and whatever uses it is left as computed.
 * A meaning that is given again in the same words changes nothing.
 *
 * @param code - The code being read
 * @param name - The name
 * @param tokens - The expression the name stands for
 * @param isMacro - Whether the name is a #define
 */
function keep(code: ICode, name: string, tokens: ReadonlyArray<IPawnToken>, isMacro: boolean): void {
  const known = code.constants.get(name);

  if (known === undefined && !code.ambiguous.has(name)) {
    code.constants.set(name, { tokens, isMacro });
  }
  else if (known !== undefined && toText(known.tokens) !== toText(tokens)) {
    code.constants.delete(name);
    code.ambiguous.add(name);
  }
}

/**
 * @description
 * Write a whole number as the pieces that stand for it: its digits, and a minus sign in front if it is negative
 *
 * @param value - The whole number
 * @param at - The piece the number stands at
 * @returns The pieces
 */
function toNumberTokens(value: number, at: IPawnToken): Array<IPawnToken> {
  const digits = toToken(String(Math.abs(value)), at, EPawnTokenKind.NUMBER);

  return value < 0 ? [toToken("-", at), digits] : [digits];
}

/**
 * @description
 * Put a tag in front of the pieces of an expression, all of which it is the tag of
 *
 * @param tokens - The pieces of the expression, at least one
 * @param tag - The name of the tag, or null for an expression that is given none
 * @returns The pieces, with the tag if there is one
 */
function withTag(tokens: ReadonlyArray<IPawnToken>, tag: TNullable<string>): ReadonlyArray<IPawnToken> {
  const at = tokenAt(tokens, 0);

  return tag === null ? tokens : [toToken(tag, at, EPawnTokenKind.IDENTIFIER), toToken(":", at), toToken("(", at), ...tokens, toToken(")", at)];
}

/**
 * @description
 * Find where the expression of a constant ends: at a semicolon, at a comma that is not inside brackets,
 * or with its line, when the next line starts something new.
 * Whether a line that starts with an operator goes on with the expression depends on how the compiler is
 * run, so an expression followed by such a line has no end that can be told.
 *
 * @param code - The code being read
 * @param start - Where the expression starts
 * @returns Where the piece after the expression is, or -1 if the end cannot be told
 */
function findExpressionEnd(code: ICode, start: number): number {
  let index = start;
  let line = tokenAt(code.tokens, start).line;

  while (index < code.tokens.length && tokenAt(code.tokens, index).line === line && tokenAt(code.tokens, index).text !== ";" && tokenAt(code.tokens, index).text !== ",") {
    index = Math.max(partnerAt(code.partners, index), index) + 1;
    line = tokenAt(code.tokens, index - 1).line;
  }

  const next = code.tokens[index];
  const isNew = next === undefined || next.kind === EPawnTokenKind.IDENTIFIER || ["#", "}", ";", ","].includes(next.text);

  return isNew ? index : -1;
}

/**
 * @description
 * Find the first piece after a place that passes a test
 *
 * @param code - The code being read
 * @param index - The place to look after
 * @param test - The test the piece has to pass
 * @returns Where the piece is, or where the code ends if no piece passes
 */
function findNext(code: ICode, index: number, test: (token: IPawnToken) => boolean): number {
  let next = index + 1;

  while (next < code.tokens.length && !code.tokens.slice(next, next + 1).some(test)) {
    next += 1;
  }

  return next;
}

/**
 * @description
 * Read a #define that takes no parameters and stands for something: the rest of its line is its meaning.
 * One whose name goes on without a space is a pattern, and is left alone: a macro that takes parameters, whose value depends on
 * what it is given, or a tag such as TEXT_DRAW_FONT:, which scripts for both servers define away for the one that has no such tag.
 *
 * @param code - The code being read
 * @param index - Where the number sign of the line is
 */
function readDefine(code: ICode, index: number): void {
  const [keyword, name, ...meaning] = code.tokens.slice(index + 1, findNext(code, index, token => token.line !== tokenAt(code.tokens, index).line));
  const [first] = meaning;
  const isPattern = first?.start === name?.end;

  if (keyword?.text === "define" && name?.kind === EPawnTokenKind.IDENTIFIER && first !== undefined && !isPattern) {
    keep(code, name.text, meaning, true);
  }
}

/**
 * @description
 * Read a constant declared with const, with or without a tag: a name, an equals sign and an expression
 * that ends at a semicolon, at a comma or with its line. A tag is kept in front of the expression,
 * since it decides what the bits of the value are read as.
 *
 * @param code - The code being read
 * @param index - Where the const keyword is
 */
function readConst(code: ICode, index: number): void {
  const hasTag = tokenAt(code.tokens, index + 2).text === ":";
  const start = index + (hasTag ? 3 : 1);
  const name = code.tokens[start];
  const end = findExpressionEnd(code, start + 2);
  const expression = code.tokens.slice(start + 2, Math.max(end, start + 2));

  if (name?.kind === EPawnTokenKind.IDENTIFIER && tokenAt(code.tokens, start + 1).text === "=" && expression.length > 0) {
    keep(code, name.text, withTag(expression, hasTag ? tokenAt(code.tokens, index + 1).text : null), false);
  }
}

/**
 * @description
 * Work out an expression of an enum, which has to come to a whole number
 *
 * @param code - The code being read
 * @param tokens - The pieces of the expression
 * @returns The whole number, or NaN if the code does not tell it
 */
function readCell(code: ICode, tokens: ReadonlyArray<IPawnToken>): number {
  const value = evaluateExpression(tokens, code.source, code.constants);

  return value?.kind === EPawnValue.CELL ? value.value : Number.NaN;
}

/**
 * @description
 * Read how an enum counts, from what stands between its keyword and its opening brace.
 * It counts up by 1 unless it says otherwise between parentheses: by a step after +=, or by multiplying
 * after *= or after <<=, which doubles as many times as it says.
 *
 * @param code - The code being read
 * @param header - The pieces between the keyword and the brace
 * @returns The step and the multiplier, which are NaN when the code does not tell them
 */
function readCounting(code: ICode, header: ReadonlyArray<IPawnToken>): readonly [step: number, multiplier: number] {
  const group = header.findIndex(token => token.text === "(");
  const [operator, ...amount] = group === -1 ? [] : header.slice(group + 1, -1);
  const count = operator === undefined ? 1 : readCell(code, amount);

  switch (operator?.text ?? "+=") {
    case "+=":
      return [count, 1];

    case "*=":
      return [1, count];

    case "<<=":
      return [1, 2 ** count];

    default:
      return [Number.NaN, Number.NaN];
  }
}

/**
 * @description
 * Read an enum: each member is a name for a whole number, and the name of the enum for the number after the last.
 * The numbering is the compiler's: a member takes the value it is given or the one that was counted to, and
 * the count then goes on by the step of the enum, or by the size of a member that has one between square
 * brackets. An enum that multiplies has its count multiplied by both.
 * Each name has the tag in front of the enum, or failing that the name of the enum as its tag.
 * A member whose value the code does not tell ends the reading, since every name after it depends on it.
 *
 * @param code - The code being read
 * @param index - Where the enum keyword is
 */
function readEnum(code: ICode, index: number): void {
  const open = findNext(code, index, token => token.text === "{" || token.text === ";");
  const header = code.tokens.slice(index + 1, open);
  const [step, multiplier] = readCounting(code, header);
  const owner = header.findLast((token, at) => token.kind === EPawnTokenKind.IDENTIFIER && header[at + 1]?.text !== ":" && header.slice(0, at).every(before => before.text !== "("));
  const tag = (tokenAt(header, 1).text === ":" ? header[0] : owner)?.text ?? null;
  let value = 0;

  if (tokenAt(code.tokens, open).text !== "{" || code.partners[open] === -1 || Number.isNaN(step) || Number.isNaN(multiplier)) {
    return;
  }

  for (const member of splitAtCommas(code.tokens, code.partners, open + 1, partnerAt(code.partners, open)).filter(pieces => pieces.length > 0)) {
    const [name, ...rest] = member[1]?.text === ":" ? member.slice(2) : member;
    const assign = rest.findIndex(token => token.text === "=");
    const close = rest.findIndex(token => token.text === "]");
    const size = rest[0]?.text === "[" ? readCell(code, rest.slice(1, close)) : step;

    value = assign === -1 ? value : readCell(code, rest.slice(assign + 1));

    if (name?.kind !== EPawnTokenKind.IDENTIFIER || Number.isNaN(value) || Number.isNaN(size)) {
      return;
    }

    keep(code, name.text, withTag(toNumberTokens(value, name), tag), false);
    value = multiplier === 1 ? (value + size) | 0 : Math.imul(value, Math.imul(size, multiplier));
  }

  if (owner !== undefined) {
    keep(code, owner.text, withTag(toNumberTokens(value, owner), tag), false);
  }
}

/**
 * @description
 * Gather the names a piece of code gives values to: every #define that takes no parameters, every const,
 * and every member of an enum. Nothing is worked out here but the numbering of enums: a name keeps the
 * expression it stands for, which is worked out where the name is used.
 * A name that is given two meanings, under two conditions or in two functions, is left out.
 *
 * @param tokens - The pieces of the code
 * @param source - The code itself
 * @returns The names, each with what it stands for
 */
export function readConstants(tokens: ReadonlyArray<IPawnToken>, source: string): TPawnConstants {
  const code: ICode = { tokens, source, partners: findPartners(tokens), constants: new Map(), ambiguous: new Set() };
  const directives = findDirectives(tokens);
  let depth = 0;

  tokens.forEach((token, index) => {
    const isDirective = directives[index] === true;
    const isKeyword = !isDirective && depth === 0 && token.kind === EPawnTokenKind.IDENTIFIER;

    depth += token.text === "(" ? 1 : 0;
    depth -= token.text === ")" ? 1 : 0;

    if (isDirective && tokens[index - 1]?.line !== token.line) {
      readDefine(code, index);
    }
    else if (isKeyword && token.text === "const") {
      readConst(code, index);
    }
    else if (isKeyword && token.text === "enum") {
      readEnum(code, index);
    }
  });

  return code.constants;
}
