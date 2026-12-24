import { ESeverity } from "@satd/model";
import { describe, expect, it } from "vitest";

import { EPawnIssueCode } from "../../src/enums/issue-code.enum.ts";
import { createPawnIssue } from "../../src/helpers/issue.helper.ts";



describe("createPawnIssue", () => {
  it("should make an issue with no TextDraw and no place unless they are given", () => {
    expect(createPawnIssue(EPawnIssueCode.UNTERMINATED_COMMENT, "A comment is never closed.")).toEqual({
      code: EPawnIssueCode.UNTERMINATED_COMMENT,
      severity: ESeverity.WARNING,
      textdrawId: null,
      range: null,
      message: "A comment is never closed.",
    });
  });

  it("should keep the TextDraw and the place it is given", () => {
    expect(createPawnIssue(EPawnIssueCode.UNSUPPORTED_FONT, "Font 7.", "a", { start: 3, end: 9 })).toEqual({
      code: EPawnIssueCode.UNSUPPORTED_FONT,
      severity: ESeverity.ERROR,
      textdrawId: "a",
      range: { start: 3, end: 9 },
      message: "Font 7.",
    });
  });

  it("should take for an error what leaves the code or the TextDraw other than what was meant", () => {
    const errors = Object.values(EPawnIssueCode).filter(code => createPawnIssue(code, "").severity === ESeverity.ERROR);

    expect(errors).toEqual([
      EPawnIssueCode.UNENCODABLE_CHARACTER,
      EPawnIssueCode.INVALID_NUMBER,
      EPawnIssueCode.LINE_TOO_LONG,
      EPawnIssueCode.ESCAPE_CHARACTER_CHANGED,
      EPawnIssueCode.UNSUPPORTED_ALIGNMENT,
      EPawnIssueCode.UNSUPPORTED_FONT,
      EPawnIssueCode.MISSING_ARGUMENT,
    ]);
  });

  it("should give every code a severity", () => {
    for (const code of Object.values(EPawnIssueCode)) {
      expect([ESeverity.WARNING, ESeverity.ERROR]).toContain(createPawnIssue(code, "").severity);
    }
  });
});
