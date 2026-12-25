import { ESeverity } from "@satd/model";
import { describe, expect, it } from "vitest";

import { ESheetProblemCode } from "../../src/enums/problem-code.enum.ts";
import { createSheetProblem, sortSheetProblems } from "../../src/helpers/problem.helper.ts";



/**
 * @description
 * A piece of a sheet that starts at offset 10, on line 2, column 3, and is 5 characters long
 */
const TOKEN = { start: 10, end: 15, line: 2, column: 3 };

describe("createSheetProblem", () => {
  it("should lie on the piece it is given, when no place is given", () => {
    expect(createSheetProblem(ESheetProblemCode.UNKNOWN_PROPERTY, "There is no property \"colour\".", TOKEN)).toEqual({
      code: "unknown-property",
      severity: ESeverity.ERROR,
      message: "There is no property \"colour\".",
      offset: 10,
      line: 2,
      column: 3,
      length: 5,
    });
  });

  it("should count its column from the piece when it starts further on the line", () => {
    const problem = createSheetProblem(ESheetProblemCode.INVALID_ESCAPE, "A backslash.", TOKEN, 13, 15);

    expect(problem.offset).toBe(13);
    expect(problem.line).toBe(2);
    expect(problem.column).toBe(6);
    expect(problem.length).toBe(2);
  });

  it("should run past the piece when its end is given further", () => {
    expect(createSheetProblem(ESheetProblemCode.INVALID_STATEMENT, "A line.", TOKEN, 10, 40).length).toBe(30);
  });

  it("should be one character long at least, so that it lies on something", () => {
    expect(createSheetProblem(ESheetProblemCode.INVALID_NAME, "A name.", TOKEN, 10, 10).length).toBe(1);
  });

  it("should be a warning when everything was read", () => {
    const warnings = Object.values(ESheetProblemCode).filter(code => createSheetProblem(code, "", TOKEN).severity === ESeverity.WARNING);

    expect(warnings).toEqual(["missing-semicolon", "duplicate-property", "duplicate-definition", "missing-separator"]);
  });
});

describe("sortSheetProblems", () => {
  it("should put problems in the order they stand in the text", () => {
    const problems = [20, 5, 12].map(start => createSheetProblem(ESheetProblemCode.INVALID_VALUE, "", TOKEN, start, start + 1));

    expect(sortSheetProblems(problems).map(problem => problem.offset)).toEqual([5, 12, 20]);
  });

  it("should keep two that start at the same place in the order they were found", () => {
    const first = createSheetProblem(ESheetProblemCode.MISSING_SEMICOLON, "first", TOKEN);
    const second = createSheetProblem(ESheetProblemCode.INVALID_VALUE, "second", TOKEN);

    expect(sortSheetProblems([first, second]).map(problem => problem.message)).toEqual(["first", "second"]);
    expect(sortSheetProblems([second, first]).map(problem => problem.message)).toEqual(["second", "first"]);
  });

  it("should leave the list it is given alone", () => {
    const problems = [20, 5].map(start => createSheetProblem(ESheetProblemCode.INVALID_VALUE, "", TOKEN, start, start + 1));

    sortSheetProblems(problems);

    expect(problems.map(problem => problem.offset)).toEqual([20, 5]);
  });
});
