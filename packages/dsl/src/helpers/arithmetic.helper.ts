import type { TNullable } from "@eoussama/core";

import type { ISheetProblem, ISheetToken } from "../types/index.ts";

import { isNil } from "@eoussama/core";

import { ESheetProblemCode, ESheetTokenKind } from "../enums/index.ts";
import { createSheetProblem } from "./problem.helper.ts";



/**
 * @description
 * What arithmetic comes to
 */
interface IComputed {

  /**
   * @description
   * The number it gives, or null when it gives none
   */
  readonly value: TNullable<number>;

  /**
   * @description
   * What is wrong with the way it is written
   */
  readonly problems: ReadonlyArray<ISheetProblem>;
}

/**
 * @description
 * The working out of arithmetic as it goes
 */
interface ICursor {

  /**
   * @description
   * The text of the sheet
   */
  readonly source: string;

  /**
   * @description
   * The pieces of the arithmetic
   */
  readonly tokens: ReadonlyArray<ISheetToken>;

  /**
   * @description
   * Gives the number a variable holds, or null when it holds none
   */
  readonly resolve: (variable: ISheetToken) => TNullable<number>;

  /**
   * @description
   * What is wrong so far
   */
  readonly problems: Array<ISheetProblem>;

  /**
   * @description
   * The place among the pieces the working out has got to
   */
  index: number;
}

/**
 * @description
 * Take the mark at the place the working out has got to, if it is one of some marks
 *
 * @param cursor - The working out, which is moved past the mark when it is one of them
 * @param marks - The marks, as one text
 * @returns The mark, or an empty text when what stands there is none of them
 */
function takeMark(cursor: ICursor, marks: string): string {
  const token = cursor.tokens[cursor.index];
  const mark = token?.kind === ESheetTokenKind.PUNCTUATION ? cursor.source.charAt(token.start) : "";

  if (mark === "" || !marks.includes(mark)) {
    return "";
  }

  cursor.index++;

  return mark;
}

/**
 * @description
 * Note that something is no arithmetic
 *
 * @param cursor - The working out
 * @param message - What stands there, and what should
 * @returns Null, which is what arithmetic that cannot be worked out gives
 */
function reject(cursor: ICursor, message: string): null {
  const token = cursor.tokens[cursor.index] ?? cursor.tokens.at(-1);

  // Something that is missing is told on the last piece, so that it lies on something.
  if (cursor.problems.length === 0 && !isNil(token)) {
    cursor.problems.push(createSheetProblem(ESheetProblemCode.INVALID_EXPRESSION, message, token));
  }

  return null;
}

/**
 * @description
 * Work out a number with its signs: a number, a variable or parentheses, behind any count of signs.
 * The signs are counted and not followed one into the next, so that no count of them is too many.
 *
 * @param cursor - The working out, which is moved past it
 * @returns The number, or null when it gives none
 */
function readUnary(cursor: ICursor): TNullable<number> {
  let sign = 1;
  let mark = takeMark(cursor, "+-");

  while (mark !== "") {
    sign = mark === "-" ? -sign : sign;
    mark = takeMark(cursor, "+-");
  }

  const token = cursor.tokens[cursor.index];
  let value: TNullable<number> = null;

  if (token?.kind === ESheetTokenKind.NUMBER) {
    cursor.index++;
    value = Number(token.value);
  }
  else if (token?.kind === ESheetTokenKind.VARIABLE) {
    cursor.index++;
    value = cursor.resolve(token);
  }
  else if (takeMark(cursor, "(") !== "") {
    value = readSum(cursor);

    if (value !== null && takeMark(cursor, ")") === "") {
      return reject(cursor, "An operator or a closing parenthesis should stand here.");
    }
  }
  else {
    return reject(cursor, "A number, a variable that holds one or parentheses should stand here.");
  }

  return value === null ? null : sign * value;
}

/**
 * @description
 * Work out a run of numbers that one kind of operator stands between, from left to right
 *
 * @param cursor - The working out, which is moved past the run
 * @param marks - The two operators of the kind, as one text: the one that goes up, then the one that goes down
 * @param readOperand - Works out each of the numbers
 * @returns The number, or null when it gives none
 */
function readRun(cursor: ICursor, marks: string, readOperand: (cursor: ICursor) => TNullable<number>): TNullable<number> {
  let value = readOperand(cursor);
  let mark = takeMark(cursor, marks);

  while (value !== null && mark !== "") {
    const operand = readOperand(cursor);

    if (operand === null) {
      return null;
    }

    if (marks === "+-") {
      value = mark === "+" ? value + operand : value - operand;
    }
    else {
      value = mark === "*" ? value * operand : value / operand;
    }

    mark = takeMark(cursor, marks);
  }

  return value;
}

/**
 * @description
 * Work out a sum: products that plus and minus signs stand between.
 * A product is numbers that multiplication and division signs stand between, so those come first.
 *
 * @param cursor - The working out, which is moved past the sum
 * @returns The number, or null when it gives none
 */
function readSum(cursor: ICursor): TNullable<number> {
  return readRun(cursor, "+-", product => readRun(product, "*/", readUnary));
}

/**
 * @description
 * Work out the arithmetic a value is written as: parentheses, or a variable or parentheses with a sign in front.
 * It is computed in double precision as JavaScript computes it, multiplication and division before addition and
 * subtraction, each from left to right. The result is not brought to a float32 here, and may not be finite:
 * a division by zero gives a number that is not.
 * Parentheses are expected no deeper than a sheet allows, which readSheetStatements sees to.
 * See "Arithmetic" in docs/dsl.md.
 *
 * @param source - The text of the sheet
 * @param tokens - The pieces of the value
 * @param resolve - Gives the number a variable holds, or null when it holds none, which it tells of itself
 * @returns The number, or null when the pieces are no arithmetic or a variable holds no number, and what is wrong
 */
export function evaluateSheetArithmetic(source: string, tokens: ReadonlyArray<ISheetToken>, resolve: (variable: ISheetToken) => TNullable<number>): IComputed {
  const cursor: ICursor = { source, tokens, resolve, problems: [], index: 0 };
  const value = readUnary(cursor);

  if (value !== null && cursor.index < tokens.length) {
    return { value: reject(cursor, "An operator should stand between this and what is before it."), problems: cursor.problems };
  }

  return { value, problems: cursor.problems };
}
