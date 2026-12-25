import { describe, expect, it } from "vitest";

import { describeFileError } from "./problem.helper.ts";



describe("why a file could not be read or written", () => {
  it("should be said in plain words where the browser has a name for it", () => {
    expect(describeFileError(new DOMException("A requested file or directory could not be found at the time an operation was processed.", "NotFoundError"))).toBe("It was moved, renamed or deleted.");
    expect(describeFileError(new DOMException("", "QuotaExceededError"))).toBe("There is no room left on the disk.");
  });

  it("should be said as the error says it otherwise", () => {
    expect(describeFileError(new Error("The disk was taken out."))).toBe("The disk was taken out.");
  });
});
