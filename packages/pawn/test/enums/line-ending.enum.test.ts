import { describe, expect, it } from "vitest";

import { ELineEnding } from "../../src/enums/line-ending.enum.ts";



describe("the line endings", () => {
  it("should be a line feed, alone or after a carriage return", () => {
    expect(Object.values(ELineEnding)).toEqual(["\n", "\r\n"]);
  });
});
