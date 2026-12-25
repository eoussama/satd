import { describe, expect, it } from "vitest";

import { EPawnTokenKind } from "../../src/enums/token-kind.enum.ts";



describe("the token kinds", () => {
  it("should be the five kinds of pieces code is made of", () => {
    expect(Object.values(EPawnTokenKind)).toEqual(["identifier", "number", "string", "character", "punctuator"]);
  });
});
