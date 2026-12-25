import type { TSheetProblemCode } from "../enums/index.ts";
import type { ISheetProblem, ISheetToken } from "../types/index.ts";

import { ESeverity } from "@satd/model";

import { ESheetProblemCode } from "../enums/index.ts";



/**
 * @description
 * The problems that leave nothing out: everything that was written was read
 */
const WARNINGS: ReadonlyArray<TSheetProblemCode> = [
  ESheetProblemCode.MISSING_SEMICOLON,
  ESheetProblemCode.DUPLICATE_PROPERTY,
  ESheetProblemCode.DUPLICATE_DEFINITION,
  ESheetProblemCode.MISSING_SEPARATOR,
];

/**
 * @description
 * Create a problem with the text of a sheet.
 * Its place is told from a piece of the sheet: the piece it lies on, or one on the same line.
 * A problem is at least one character long, so that it always lies on something.
 *
 * @param code - What is wrong
 * @param message - What is wrong and what was done about it, in plain words
 * @param token - A piece on the line the problem starts on, whose line and column are known
 * @param start - Where the problem starts, which is where the piece starts if not given
 * @param end - Where the problem ends, which is where the piece ends if not given
 * @returns The problem
 */
export function createSheetProblem(code: TSheetProblemCode, message: string, token: Pick<ISheetToken, "start" | "end" | "line" | "column">, start: number = token.start, end: number = token.end): ISheetProblem {
  return {
    code,
    severity: WARNINGS.includes(code) ? ESeverity.WARNING : ESeverity.ERROR,
    message,
    offset: start,
    line: token.line,
    column: token.column + (start - token.start),
    length: Math.max(end - start, 1),
  };
}

/**
 * @description
 * Put problems in the order they stand in the text.
 * Two that start at the same place stay in the order they were found.
 *
 * @param problems - The problems
 * @returns The problems, by where each starts
 */
export function sortSheetProblems(problems: ReadonlyArray<ISheetProblem>): Array<ISheetProblem> {
  return problems.toSorted((first, second) => first.offset - second.offset);
}
