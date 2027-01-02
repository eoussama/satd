import { describe, expect, it } from "vitest";

import { ESheetProblemCode } from "../../src/enums/problem-code.enum.ts";



describe("the problem codes", () => {
  it("should be the 33 codes of the reference", () => {
    expect(Object.values(ESheetProblemCode)).toEqual([
      "unexpected-character",
      "unterminated-text",
      "unterminated-comment",
      "invalid-escape",
      "invalid-number",
      "invalid-color",
      "invalid-text",
      "invalid-statement",
      "invalid-name",
      "expected-colon",
      "expected-value",
      "expected-block",
      "unclosed-block",
      "unexpected-close",
      "missing-semicolon",
      "unknown-at-rule",
      "misplaced-statement",
      "too-deep",
      "too-many",
      "unknown-property",
      "misplaced-property",
      "duplicate-property",
      "unknown-variable",
      "ambiguous-variable",
      "duplicate-definition",
      "duplicate-id",
      "unknown-function",
      "wrong-value-count",
      "invalid-value",
      "non-finite-number",
      "arithmetic-outside-parentheses",
      "invalid-expression",
      "missing-separator",
      "incomplete-piece",
      "partless-piece",
    ]);
  });

  it("should name each code after its key, in lower case with hyphens", () => {
    for (const [key, code] of Object.entries(ESheetProblemCode)) {
      expect(code).toBe(key.toLowerCase().replaceAll("_", "-"));
    }
  });
});
