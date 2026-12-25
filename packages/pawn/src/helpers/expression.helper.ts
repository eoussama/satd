import type { TNullable } from "@eoussama/core";

import type { IPawnNumber, IPawnString, IPawnToken, TPawnConstants, TPawnResult } from "../types/index.ts";

import { isDefined } from "@eoussama/core";

import { PAWN_CONSTANTS } from "../consts/index.ts";
import { EPawnTokenKind, EPawnValue } from "../enums/index.ts";
import { cellToFloat, floatToCell, parseCellLiteral } from "./cell.helper.ts";
import { parseFloatLiteral } from "./float.helper.ts";
import { parseCharacter, parseString } from "./string.helper.ts";
import { tokenAt } from "./syntax.helper.ts";



/**
 * @description
 * The operators that take two values, those that bind the least first, as Pawn ranks them:
 * the bitwise ones below the shifts, the shifts below the sums, the sums below the products
 */
const LEVELS: ReadonlyArray<ReadonlyArray<string>> = [["|"], ["^"], ["&"], ["<<", ">>", ">>>"], ["+", "-"], ["*", "/", "%"]];

/**
 * @description
 * How deep an expression may nest: parentheses in parentheses, operators in front of operators, names that
 * stand for names. No script nests anywhere near as deep, and past it the expression is left as computed
 * so that reading it cannot run out of room.
 */
const MAX_DEPTH = 64;

/**
 * @description
 * How many pieces an expression may come to once every #define in it is replaced by its text.
 * No script writes an argument anywhere near as long, and past it the expression is left as computed
 * so that definitions that double each other cannot make reading it take forever.
 */
const MAX_PIECES = 1024;

/**
 * @description
 * An expression on its way to a value: its pieces, how far the reading has come, and what names stand for
 */
interface IReading {

  /**
   * @description
   * The pieces of the expression
   */
  readonly tokens: ReadonlyArray<IPawnToken>;

  /**
   * @description
   * The code the pieces are from, which the text of a #define is taken from
   */
  readonly source: string;

  /**
   * @description
   * The names the code gives values to
   */
  readonly constants: TPawnConstants;

  /**
   * @description
   * The names being worked out, so that one that stands for itself is not followed forever
   */
  readonly open: ReadonlyArray<string>;

  /**
   * @description
   * Which piece is read next
   */
  position: number;

  /**
   * @description
   * How deep the reading is in parentheses and in operators that stand in front of a value
   */
  depth: number;
}

/**
 * @description
 * Make a whole number
 *
 * @param value - The number, which is brought into the 32 bits of a cell
 * @param isTagged - Whether it has a tag of its own
 * @returns The number as a value
 */
function toCellValue(value: number, isTagged: boolean = false): IPawnNumber {
  return { kind: EPawnValue.CELL, value: value | 0, isTagged };
}

/**
 * @description
 * Make a float, or nothing if the number is not one a script can hold
 *
 * @param value - The number, which is brought to a float32
 * @returns The float as a value, or null if it is not finite
 */
function toFloatValue(value: number): TNullable<IPawnNumber> {
  const float = Math.fround(value);

  return Number.isFinite(float) ? { kind: EPawnValue.FLOAT, value: float, isTagged: true } : null;
}

/**
 * @description
 * Look at the piece that is read next, without reading it
 *
 * @param reading - The expression being read
 * @param offset - How many pieces further to look
 * @returns The text of the piece, or an empty text if there is none
 */
function peek(reading: IReading, offset: number = 0): string {
  return tokenAt(reading.tokens, reading.position + offset).text;
}

/**
 * @description
 * Divide a whole number by another the way Pawn does, rounding toward minus infinity,
 * with a remainder that has the sign of the divisor
 *
 * @param left - The number to divide
 * @param right - The number to divide by, which is not 0
 * @returns The quotient and the remainder
 */
function divide(left: number, right: number): readonly [quotient: number, remainder: number] {
  const quotient = Math.floor(left / right);

  return [quotient, left - quotient * right];
}

/**
 * @description
 * What each operator between two whole numbers comes to, before it is brought into the 32 bits of a cell
 */
const CELL_OPERATORS: Readonly<Record<string, (left: number, right: number) => number>> = {
  "|": (left, right) => left | right,
  "^": (left, right) => left ^ right,
  "&": (left, right) => left & right,
  "<<": (left, right) => left << right,
  ">>": (left, right) => left >> right,
  ">>>": (left, right) => left >>> right,
  "+": (left, right) => left + right,
  "-": (left, right) => left - right,
  "*": (left, right) => Math.imul(left, right),
  "/": (left, right) => divide(left, right)[0],
  "%": (left, right) => divide(left, right)[1],
};

/**
 * @description
 * What each operator between two floats comes to. Only the four operators of arithmetic take floats.
 */
const FLOAT_OPERATORS: Readonly<Record<string, (left: number, right: number) => number>> = {
  "+": (left, right) => left + right,
  "-": (left, right) => left - right,
  "*": (left, right) => left * right,
  "/": (left, right) => left / right,
};

/**
 * @description
 * What each operator in front of a whole number comes to
 */
const UNARY_OPERATORS: Readonly<Record<string, (value: number) => number>> = {
  "-": value => -value,
  "~": value => ~value,
  "!": value => value === 0 ? 1 : 0,
};

/**
 * @description
 * Work out an operator between two whole numbers, in the 32 bits of a cell.
 * What it comes to has the tag of the number before the operator, if that has one.
 *
 * @param operator - The operator
 * @param left - The number before it
 * @param right - The number after it
 * @returns What it comes to, or null for a division by 0
 */
function applyCells(operator: string, left: IPawnNumber, right: IPawnNumber): TNullable<IPawnNumber> {
  const isDivision = operator === "/" || operator === "%";
  const result = isDivision && right.value === 0 ? undefined : CELL_OPERATORS[operator]?.(left.value, right.value);

  return result === undefined ? null : toCellValue(result, left.isTagged);
}

/**
 * @description
 * Work out an operator between two floats, in float32 as the server's float functions do.
 * A whole number is made a float32 first, which is what float() makes of it, and only then worked with.
 *
 * @param operator - The operator
 * @param left - The number before it
 * @param right - The number after it
 * @returns What it comes to, or null for an operator that takes no float or a result that is not finite
 */
function applyFloats(operator: string, left: number, right: number): TNullable<IPawnNumber> {
  const result = FLOAT_OPERATORS[operator]?.(Math.fround(left), Math.fround(right));

  return result === undefined ? null : toFloatValue(result);
}

/**
 * @description
 * Work out an operator between two values.
 * Two whole numbers stay whole. When either is a float the other is made one, as the float operators of
 * the standard includes do, and a string takes no operator.
 * Those includes have no operator for a float and a whole number with a tag of its own. The compiler works with
 * the bits of the two then, which comes to nothing the code says, so it is left alone.
 *
 * @param operator - The operator
 * @param left - The value before it
 * @param right - The value after it
 * @returns What it comes to, or null if it cannot be worked out
 */
function applyOperator(operator: string, left: TPawnResult, right: TPawnResult): TNullable<TPawnResult> {
  if (left.kind === EPawnValue.STRING || right.kind === EPawnValue.STRING) {
    return null;
  }

  if (left.kind === EPawnValue.CELL && right.kind === EPawnValue.CELL) {
    return applyCells(operator, left, right);
  }

  return [left, right].some(({ kind, isTagged }) => kind === EPawnValue.CELL && isTagged) ? null : applyFloats(operator, left.value, right.value);
}

/**
 * @description
 * Put a tag on a value. A tag changes no bit: Float: on a whole number gives the float its bits make,
 * and any other tag on a float gives the whole number its bits make. The tag _: is that of a whole number without one.
 *
 * @param tag - The tag, without its colon
 * @param value - The value to tag
 * @returns The value under the tag, or null if it is a string
 */
function applyTag(tag: string, value: TPawnResult): TNullable<TPawnResult> {
  if (value.kind === EPawnValue.STRING) {
    return null;
  }

  if (tag === "Float") {
    return value.kind === EPawnValue.FLOAT ? value : { kind: EPawnValue.FLOAT, value: cellToFloat(value.value), isTagged: true };
  }

  return toCellValue(value.kind === EPawnValue.CELL ? value.value : floatToCell(value.value), tag !== "_");
}

/**
 * @description
 * Work out an operator in front of a value.
 * A minus sign takes a float too, and the other two take whole numbers only. The tag of the value stays,
 * and what an exclamation mark gives has the tag of true and false.
 *
 * @param operator - The operator: a minus sign, an exclamation mark or a tilde
 * @param value - The value after it
 * @returns What it comes to, or null if the operator does not take the value
 */
function applyUnary(operator: string, value: TPawnResult): TNullable<TPawnResult> {
  if (value.kind === EPawnValue.STRING) {
    return null;
  }

  if (value.kind === EPawnValue.FLOAT) {
    return operator === "-" ? { ...value, value: -value.value } : null;
  }

  const result = UNARY_OPERATORS[operator]?.(value.value);

  return result === undefined ? null : toCellValue(result, value.isTagged || operator === "!");
}

/**
 * @description
 * Replace every #define in an expression by the pieces it stands for, as the compiler does before it reads
 * anything else. A #define is text and not a value: with A defined as 1 + 1, A * 2 is 1 + 1 * 2, which is 3.
 * What follows a number sign is left as written, since the compiler makes a string of it.
 *
 * @param tokens - The pieces of the expression
 * @param constants - The names the code gives values to
 * @param open - The names being replaced, so that one that stands for itself is not followed forever
 * @returns The pieces with no #define left among them, or null if a #define stands for itself, or if the
 * definitions nest too deep or come to too many pieces
 */
function expandMacros(tokens: ReadonlyArray<IPawnToken>, constants: TPawnConstants, open: ReadonlyArray<string> = []): TNullable<Array<IPawnToken>> {
  const expanded: Array<IPawnToken> = [];
  let isStringized = false;

  for (const token of tokens) {
    const macro = token.kind === EPawnTokenKind.IDENTIFIER && !isStringized ? constants.get(token.text) : undefined;
    const isOpen = open.includes(token.text) || open.length >= MAX_DEPTH;
    const pieces = macro?.isMacro === true ? (isOpen ? null : expandMacros(macro.tokens, constants, [...open, token.text])) : [token];

    if (pieces === null || expanded.length + pieces.length > MAX_PIECES) {
      return null;
    }

    expanded.push(...pieces);
    isStringized = token.kind !== EPawnTokenKind.STRING && (isStringized || token.text === "#");
  }

  return expanded;
}

/**
 * @description
 * Work out what a name stands for: what the code gives it, or failing that what the standard libraries do,
 * where every name for a number has a tag: that of switches, of fonts or of alignments
 *
 * @param reading - The expression being read
 * @param name - The name
 * @returns The value of the name, or null if the code does not tell it
 */
function readName(reading: IReading, name: string): TNullable<TPawnResult> {
  const constant = reading.constants.get(name);
  const standard = Object.hasOwn(PAWN_CONSTANTS, name) ? PAWN_CONSTANTS[name] : undefined;
  const isOpen = reading.open.includes(name) || reading.open.length >= MAX_DEPTH;
  const tokens = constant === undefined || isOpen ? null : expandMacros(constant.tokens, reading.constants);

  if (constant !== undefined) {
    return tokens === null ? null : readAll({ ...reading, tokens, open: [...reading.open, name], position: 0, depth: 0 });
  }

  return standard === undefined ? null : toCellValue(standard, true);
}

/**
 * @description
 * Read what follows a number sign between strings: the text up to the next string or number sign, which
 * the compiler puts in the string as it is. A name that is a #define is replaced by its text first.
 * A text that would need more of the compiler than that is left alone: one that holds a quote or a
 * backslash, or a #define that stands for another.
 *
 * @param reading - The expression being read, at the piece after the number sign
 * @returns The bytes of the text, or null if it cannot be told without the compiler
 */
function readStringized(reading: IReading): TNullable<Array<number>> {
  const start = reading.position;
  const isMacro = (token: IPawnToken): boolean => reading.constants.get(token.text)?.isMacro === true;

  while (reading.position < reading.tokens.length && peek(reading) !== "#" && tokenAt(reading.tokens, reading.position).kind !== EPawnTokenKind.STRING) {
    reading.position += 1;
  }

  const written = reading.tokens.slice(start, reading.position);
  const macro = written.length === 1 ? reading.constants.get(tokenAt(written, 0).text) : undefined;
  const pieces = macro?.isMacro === true ? macro.tokens : written;
  const text = reading.source.slice(tokenAt(pieces, 0).start, tokenAt(pieces, pieces.length - 1).end);

  return pieces.some(isMacro) || !/^[\x20\x21\x23-\x5B\x5D-\x7E]*$/.test(text) ? null : Array.from(text, character => character.charCodeAt(0));
}

/**
 * @description
 * Read strings that stand side by side as one, which is how the compiler joins them:
 * strings between quotes and texts behind a number sign.
 * A #define that stands for a string has been replaced by that string already.
 *
 * @param reading - The expression being read
 * @returns The string, or null if no string stands there or a part of it cannot be read
 */
function readStrings(reading: IReading): TNullable<IPawnString> {
  const parts: Array<TNullable<ReadonlyArray<number>>> = [];

  while (reading.position < reading.tokens.length) {
    const token = tokenAt(reading.tokens, reading.position);

    if (token.kind !== EPawnTokenKind.STRING && token.text !== "#") {
      break;
    }

    reading.position += 1;
    parts.push(token.kind === EPawnTokenKind.STRING ? parseString(token.text) : readStringized(reading));
  }

  return parts.length === 0 || parts.includes(null) ? null : { kind: EPawnValue.STRING, bytes: parts.filter(isDefined).flat() };
}

/**
 * @description
 * Read an expression between parentheses, from after the opening one to the closing one
 *
 * @param reading - The expression being read, at the piece after the opening parenthesis
 * @returns The value, or null if it cannot be read or the parenthesis is not closed
 */
function readGroup(reading: IReading): TNullable<TPawnResult> {
  const inner = readBinary(reading, 0);
  const isClosed = peek(reading) === ")";

  reading.position += 1;

  return isClosed ? inner : null;
}

/**
 * @description
 * Read a number as written: a whole number in any base, or a float
 *
 * @param text - The number as written
 * @returns The value, or null if it is not a number to the compiler
 */
function readNumber(text: string): TNullable<TPawnResult> {
  const cell = parseCellLiteral(text);
  const float = parseFloatLiteral(text);

  if (cell !== null) {
    return toCellValue(cell);
  }

  return float === null ? null : toFloatValue(float);
}

/**
 * @description
 * Read a character constant as written
 *
 * @param text - The constant as written
 * @returns The number of the character, or null if it is not one character between single quotes
 */
function readCharacter(text: string): TNullable<TPawnResult> {
  const cell = parseCharacter(text);

  return cell === null ? null : toCellValue(cell);
}

/**
 * @description
 * Read a value that no operator is part of: a number, a character, a string, a name, a call to float,
 * or an expression between parentheses
 *
 * @param reading - The expression being read
 * @returns The value, or null if it cannot be read from the code alone
 */
function readPrimary(reading: IReading): TNullable<TPawnResult> {
  const start = reading.position;
  const { kind, text } = tokenAt(reading.tokens, start);
  const strings = readStrings(reading);

  if (reading.position !== start) {
    return strings;
  }

  reading.position += 1;

  if (text === "float" && peek(reading) === "(") {
    reading.position += 1;

    const inner = readGroup(reading);

    return inner?.kind === EPawnValue.CELL ? toFloatValue(inner.value) : null;
  }

  if (text === "(") {
    return readGroup(reading);
  }

  if (kind === EPawnTokenKind.NUMBER) {
    return readNumber(text);
  }

  if (kind === EPawnTokenKind.CHARACTER) {
    return readCharacter(text);
  }

  return kind === EPawnTokenKind.IDENTIFIER ? readName(reading, text) : null;
}

/**
 * @description
 * Read a value with the operators and the tags that stand in front of it
 *
 * @param reading - The expression being read
 * @returns The value, or null if it cannot be read from the code alone
 */
function readUnary(reading: IReading): TNullable<TPawnResult> {
  const { kind, text } = tokenAt(reading.tokens, reading.position);
  const isTag = kind === EPawnTokenKind.IDENTIFIER && peek(reading, 1) === ":";

  if (reading.depth >= MAX_DEPTH) {
    return null;
  }

  reading.depth += 1;

  if (!isTag && !["-", "!", "~"].includes(text)) {
    const primary = readPrimary(reading);

    reading.depth -= 1;

    return primary;
  }

  reading.position += isTag ? 2 : 1;

  const value = readUnary(reading);

  reading.depth -= 1;

  if (value === null) {
    return null;
  }

  return isTag ? applyTag(text, value) : applyUnary(text, value);
}

/**
 * @description
 * Read values joined by the operators of one rank, each of them read with the operators that bind more
 *
 * @param reading - The expression being read
 * @param level - The rank of the operators, 0 for the ones that bind the least
 * @returns The value, or null if it cannot be read from the code alone
 */
function readBinary(reading: IReading, level: number): TNullable<TPawnResult> {
  const operators = LEVELS[level];

  if (operators === undefined) {
    return readUnary(reading);
  }

  let left = readBinary(reading, level + 1);

  while (left !== null && operators.includes(peek(reading))) {
    const operator = peek(reading);

    reading.position += 1;

    const right = readBinary(reading, level + 1);

    left = right === null ? null : applyOperator(operator, left, right);
  }

  return left;
}

/**
 * @description
 * Read a whole expression: every piece has to be part of it
 *
 * @param reading - The expression to read, from its first piece
 * @returns The value, or null if it cannot be read from the code alone
 */
function readAll(reading: IReading): TNullable<TPawnResult> {
  const value = readBinary(reading, 0);

  return reading.position === reading.tokens.length ? value : null;
}

/**
 * @description
 * Work out what an expression of Pawn code comes to, when the code alone tells it.
 * It reads numbers in every form, characters, true and false, the named fonts and alignments of open.mp,
 * the names the code itself gives values to, tags, arithmetic and bitwise operators on all of those,
 * float() of a whole number, and strings standing side by side.
 * A #define is replaced by its text before anything is worked out, and a const or a member of an enum by
 * its value, which is how the compiler takes each.
 * Anything else makes the expression computed: a variable, a call, a condition. It is never guessed.
 *
 * @param tokens - The pieces of the expression
 * @param source - The code the pieces are from
 * @param constants - The names the code gives values to
 * @returns The value, or null if the expression is computed
 */
export function evaluateExpression(tokens: ReadonlyArray<IPawnToken>, source: string, constants: TPawnConstants): TNullable<TPawnResult> {
  const expanded = expandMacros(tokens, constants);

  return expanded === null || expanded.length === 0 ? null : readAll({ tokens: expanded, source, constants, open: [], position: 0, depth: 0 });
}
