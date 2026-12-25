import { describe, expect, it } from "vitest";

import { FontDataError } from "../../src/errors/font-data.error.ts";



describe("the font data error", () => {
  it("should be an error named after itself", () => {
    const error = new FontDataError([{ line: null, message: "expected a [PROP] section for table 0" }]);

    expect(error).toBeInstanceOf(Error);
    expect(error.name).toBe("FontDataError");
  });

  it("should keep every problem, in order", () => {
    const problems = [
      { line: 3, message: "expected 8 whole numbers after [PROP], found 5" },
      { line: null, message: "expected a [UNPROP] section for table 1" },
    ] as const;

    expect(new FontDataError(problems).problems).toEqual(problems);
  });

  it("should tell a problem with the file as a whole without a line", () => {
    const error = new FontDataError([{ line: null, message: "expected a [PROP] section for table 0" }]);

    expect(error.message).toBe("The font data cannot be read. expected a [PROP] section for table 0");
  });

  it("should tell which line a problem is on", () => {
    const error = new FontDataError([{ line: 12, message: "expected 8 whole numbers after [PROP], found 5" }]);

    expect(error.message).toBe("The font data cannot be read. Line 12: expected 8 whole numbers after [PROP], found 5");
  });

  it("should count a single other problem", () => {
    const error = new FontDataError([
      { line: 12, message: "expected 8 whole numbers after [PROP], found 5" },
      { line: null, message: "expected a [PROP] section for table 1" },
    ]);

    expect(error.message).toBe("The font data cannot be read. Line 12: expected 8 whole numbers after [PROP], found 5, and 1 more");
  });

  it("should tell the first problem and count the others", () => {
    const error = new FontDataError([
      { line: 12, message: "expected 8 whole numbers after [PROP], found 5" },
      { line: 40, message: "expected a whole number from 0 to 255 after [UNPROP], found 300" },
      { line: null, message: "expected a [PROP] section for table 1" },
    ]);

    expect(error.message).toBe("The font data cannot be read. Line 12: expected 8 whole numbers after [PROP], found 5, and 2 more");
  });
});
