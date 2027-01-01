import { describe, expect, it } from "vitest";

import { EIssueCode } from "../../src/enums/issue-code.enum.ts";
import { ESeverity } from "../../src/enums/severity.enum.ts";
import { toIssue, validateVariableName } from "../../src/helpers/issue.helper.ts";



describe("toIssue", () => {
  it("should make an issue that matters as much as its rule does", () => {
    expect(toIssue("a", EIssueCode.EMPTY_TEXT, "Nothing shows.")).toEqual({ code: EIssueCode.EMPTY_TEXT, severity: ESeverity.ERROR, textdrawId: "a", message: "Nothing shows." });
    expect(toIssue(null, EIssueCode.TOO_MANY_TEXTURES, "Too many.")).toEqual({ code: EIssueCode.TOO_MANY_TEXTURES, severity: ESeverity.WARNING, textdrawId: null, message: "Too many." });
  });
});

describe("validateVariableName", () => {
  it("should tell of a name no Pawn variable can have, and of no other", () => {
    expect(validateVariableName("a", "gSpeed")).toEqual([]);
    expect(validateVariableName("a", "new").map(({ code, severity, textdrawId }) => ({ code, severity, textdrawId }))).toEqual([{ code: EIssueCode.INVALID_NAME, severity: ESeverity.ERROR, textdrawId: "a" }]);
  });
});
