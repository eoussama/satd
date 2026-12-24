import { describe, expect, it } from "vitest";

import { findDirectives, findPartners } from "../../src/helpers/syntax.helper.ts";
import { tokenize } from "../../src/helpers/token.helper.ts";



describe("findPartners", () => {
  it("should pair each bracket with the one that closes it", () => {
    expect(findPartners(tokenize("f(a[1], {2})").tokens)).toEqual([-1, 10, -1, 5, -1, 3, -1, 9, -1, 7, 1]);
  });

  it("should pair brackets inside brackets of the same kind", () => {
    expect(findPartners(tokenize("((a))").tokens)).toEqual([4, 3, -1, 1, 0]);
  });

  it("should leave a bracket nothing closes without a partner", () => {
    expect(findPartners(tokenize("f(a").tokens)).toEqual([-1, -1, -1]);
    expect(findPartners(tokenize("f(a[1)").tokens)).toEqual([-1, 5, -1, -1, -1, 1]);
  });

  it("should leave a bracket that closes nothing without a partner", () => {
    expect(findPartners(tokenize("a) ] }").tokens)).toEqual([-1, -1, -1, -1]);
    expect(findPartners(tokenize("(a]) b").tokens)).toEqual([3, -1, -1, 0, -1]);
  });

  it("should give nothing for no code", () => {
    expect(findPartners([])).toEqual([]);
  });
});

describe("findDirectives", () => {
  it("should tell the pieces of a line that starts with a number sign from the others", () => {
    expect(findDirectives(tokenize("#define HUD_X 320.0\nnew x = 5;").tokens)).toEqual([true, true, true, true, false, false, false, false, false]);
  });

  it("should take the lines a backslash joins to such a line with it", () => {
    expect(findDirectives(tokenize("#define HUD \\\n 1 + \\\n 2\nx").tokens)).toEqual([true, true, true, true, true, true, false]);
  });

  it("should not take a number sign inside a line for the start of one", () => {
    expect(findDirectives(tokenize("f(\"a\" #B);\n  #pragma tabsize 4").tokens)).toEqual([false, false, false, false, false, false, false, true, true, true, true]);
  });

  it("should give nothing for no code", () => {
    expect(findDirectives([])).toEqual([]);
  });
});
