import { describe, expect, it } from "vitest";

import { EModelFileErrorCode } from "../../src/enums/model-file-error-code.enum.ts";



describe("the codes of what can be wrong with a file of models", () => {
  it("should name each problem after what the file lacks", () => {
    expect(EModelFileErrorCode).toEqual({
      TRUNCATED: "truncated",
      OVERRUN: "overrun",
      NOT_AN_ARCHIVE: "not-an-archive",
      READ_FAILED: "read-failed",
    });
  });

  it("should give no two problems the same code", () => {
    const codes = Object.values(EModelFileErrorCode);

    expect(new Set(codes).size).toBe(codes.length);
  });
});
