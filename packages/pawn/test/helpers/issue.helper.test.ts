import { ESeverity } from "@satd/model";
import { describe, expect, it } from "vitest";

import { EPawnIssueCode } from "../../src/enums/issue-code.enum.ts";
import { createLocatedIssue, createPawnIssue } from "../../src/helpers/issue.helper.ts";



describe("createPawnIssue", () => {
  it("should make an issue with no place in any code, and with no TextDraw unless one is given", () => {
    expect(createPawnIssue(EPawnIssueCode.UNTERMINATED_COMMENT, "A comment is never closed.")).toEqual({
      code: EPawnIssueCode.UNTERMINATED_COMMENT,
      severity: ESeverity.WARNING,
      textdrawId: null,
      range: null,
      message: "A comment is never closed.",
    });
  });

  it("should keep the TextDraw it is given", () => {
    expect(createPawnIssue(EPawnIssueCode.INVALID_NUMBER, "Not a number.", "a")).toEqual({
      code: EPawnIssueCode.INVALID_NUMBER,
      severity: ESeverity.ERROR,
      textdrawId: "a",
      range: null,
      message: "Not a number.",
    });
  });

  it("should take for an error what leaves the code or the TextDraw other than what was meant", () => {
    const errors = Object.values(EPawnIssueCode).filter(code => createPawnIssue(code, "").severity === ESeverity.ERROR);

    expect(errors).toEqual([
      EPawnIssueCode.UNENCODABLE_CHARACTER,
      EPawnIssueCode.INVALID_NUMBER,
      EPawnIssueCode.LINE_TOO_LONG,
      EPawnIssueCode.FORMAT_ARGUMENTS,
      EPawnIssueCode.ESCAPE_CHARACTER_CHANGED,
      EPawnIssueCode.UNSUPPORTED_ALIGNMENT,
      EPawnIssueCode.UNSUPPORTED_FONT,
      EPawnIssueCode.NOT_FINITE,
      EPawnIssueCode.MISSING_ARGUMENT,
    ]);
  });

  it("should give every code a severity", () => {
    for (const code of Object.values(EPawnIssueCode)) {
      expect([ESeverity.WARNING, ESeverity.ERROR]).toContain(createPawnIssue(code, "").severity);
    }
  });
});

describe("createLocatedIssue", () => {
  it("should make an issue at a place in the code, with no TextDraw unless one is given", () => {
    expect(createLocatedIssue(EPawnIssueCode.UNTERMINATED_STRING, "A string is not closed.", { start: 3, end: 9 })).toEqual({
      code: EPawnIssueCode.UNTERMINATED_STRING,
      severity: ESeverity.WARNING,
      textdrawId: null,
      range: { start: 3, end: 9 },
      isGuess: false,
      message: "A string is not closed.",
    });
  });

  it("should keep the TextDraw it is given", () => {
    expect(createLocatedIssue(EPawnIssueCode.UNSUPPORTED_FONT, "Font 7.", { start: 3, end: 9 }, "a")).toEqual({
      code: EPawnIssueCode.UNSUPPORTED_FONT,
      severity: ESeverity.ERROR,
      textdrawId: "a",
      range: { start: 3, end: 9 },
      isGuess: false,
      message: "Font 7.",
    });
  });

  it("should say of every issue with code whether it is with something that was guessed or that was not read", () => {
    const guesses = Object.values(EPawnIssueCode).filter(code => createLocatedIssue(code, "", { start: 0, end: 1 }).isGuess);

    expect(guesses).toEqual([
      EPawnIssueCode.UNKNOWN_BYTE,
      EPawnIssueCode.ALIGNMENT_NOT_SET,
      EPawnIssueCode.TAG_MISMATCH,
      EPawnIssueCode.UNRELIABLE_EXPONENT,
      EPawnIssueCode.PLAYER_MISMATCH,
      EPawnIssueCode.CREATE_IN_LOOP,
      EPawnIssueCode.CONDITIONAL_CREATE,
    ]);
  });
});
