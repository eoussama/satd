import { describe, expect, it } from "vitest";

import { EPawnIssueCode } from "../../src/enums/issue-code.enum.ts";



describe("the issue codes", () => {
  it("should each have a code of their own, in lower case with dashes", () => {
    const codes = Object.values(EPawnIssueCode);

    expect(new Set(codes).size).toBe(codes.length);

    for (const code of codes) {
      expect(code).toMatch(/^[a-z]+(?:-[a-z]+)*$/);
    }
  });

  it("should be named after their code", () => {
    for (const [name, code] of Object.entries(EPawnIssueCode)) {
      expect(name.toLowerCase().replaceAll("_", "-")).toBe(code);
    }
  });
});
