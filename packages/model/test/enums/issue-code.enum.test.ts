import { describe, expect, it } from "vitest";

import { EIssueCode } from "../../src/enums/issue-code.enum.ts";



describe("the issue codes", () => {
  it("should give every issue a code of its own", () => {
    const codes = Object.values(EIssueCode);

    expect(new Set(codes).size).toBe(codes.length);
  });

  it("should write every code as its name in lower case, with dashes", () => {
    for (const [name, code] of Object.entries(EIssueCode)) {
      expect(code).toBe(name.toLowerCase().replaceAll("_", "-"));
    }
  });
});
