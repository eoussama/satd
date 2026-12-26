import { describe, expect, it } from "vitest";

import { findDirectives, findPartners, findStatementStart, partnerAt, splitAtCommas, tokenAt } from "../../src/helpers/syntax.helper.ts";
import { tokenize } from "../../src/helpers/token.helper.ts";



describe("tokenAt", () => {
  it("should give the piece that stands at a place", () => {
    const { tokens } = tokenize("a = 1");

    expect(tokenAt(tokens, 0)).toBe(tokens[0]);
    expect(tokenAt(tokens, 2).text).toBe("1");
  });

  it("should give an empty piece on no line where the code has none", () => {
    const { tokens } = tokenize("a = 1");
    const nothing = { kind: "punctuator", text: "", start: 0, end: 0, line: -1 };

    expect(tokenAt(tokens, -1)).toEqual(nothing);
    expect(tokenAt(tokens, 3)).toEqual(nothing);
    expect(tokenAt([], 0)).toEqual(nothing);
  });
});

describe("partnerAt", () => {
  it("should give the place of the partner of a bracket", () => {
    const partners = findPartners(tokenize("f(a)").tokens);

    expect(partnerAt(partners, 1)).toBe(3);
    expect(partnerAt(partners, 3)).toBe(1);
  });

  it("should give -1 for a piece that has no partner, and where the code has no piece", () => {
    const partners = findPartners(tokenize("f(a)").tokens);

    expect(partnerAt(partners, 0)).toBe(-1);
    expect(partnerAt(partners, -1)).toBe(-1);
    expect(partnerAt(partners, 4)).toBe(-1);
  });
});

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

describe("findStatementStart", () => {
  /**
   * @description
   * Find where the statement of the last piece of a piece of code starts
   *
   * @param source - The code
   * @returns The text of the first piece of the statement
   */
  function start(source: string): string | undefined {
    const { tokens } = tokenize(source);

    return tokens[findStatementStart(tokens, findPartners(tokens), findDirectives(tokens), tokens.length - 1)]?.text;
  }

  it("should go back to the piece after a semicolon or a brace", () => {
    expect(start("a = 1; b = c")).toBe("b");
    expect(start("f() { b = c")).toBe("b");
    expect(start("if (x) {} else b = c")).toBe("else");
  });

  it("should step over the braces around the values of a variable, and stop at those of a block", () => {
    expect(start("f() {} new a[2] = {1, 2}, b[2][1] = {{1}, {2}}, c")).toBe("new");
    expect(start("enum { A, B } c")).toBe("c");
  });

  it("should step over the brackets that are closed on the way", () => {
    expect(start("for (new i; i < 5; i++) td[i] = c")).toBe("for");
    expect(start("a = 1; hud[f(x; y)][3] = c")).toBe("hud");
  });

  it("should stop at a bracket the piece is inside of", () => {
    expect(start("f(a, b = c")).toBe("a");
    expect(start("x[a + c")).toBe("a");
  });

  it("should stop at a line that gives the compiler an order", () => {
    expect(start("#if defined X\nb = c")).toBe("b");
  });

  it("should go back to the start of the code when nothing stops it", () => {
    expect(start("b = c")).toBe("b");
    expect(start("c")).toBe("c");
  });

  it("should step back over a bracket that closes nothing", () => {
    expect(start("a ) b")).toBe("a");
  });
});

describe("splitAtCommas", () => {
  /**
   * @description
   * Split a whole piece of code at its commas
   *
   * @param source - The code
   * @returns The text of each part
   */
  function split(source: string): Array<string> {
    const { tokens } = tokenize(source);

    return splitAtCommas(tokens, findPartners(tokens), 0, tokens.length).map(part => part.map(token => token.text).join(""));
  }

  it("should split at the commas that are not inside brackets", () => {
    expect(split("a, b + 1, c")).toEqual(["a", "b+1", "c"]);
    expect(split("f(a, b), c[d, e], {g, h}, \"i, j\"")).toEqual(["f(a,b)", "c[d,e]", "{g,h}", "\"i, j\""]);
  });

  it("should give one part more than there are commas, empty ones included", () => {
    expect(split("")).toEqual([""]);
    expect(split("a")).toEqual(["a"]);
    expect(split(",a,,")).toEqual(["", "a", "", ""]);
  });

  it("should split the pieces between two places only", () => {
    const { tokens } = tokenize("f(a, b), c");

    expect(splitAtCommas(tokens, findPartners(tokens), 2, 5).map(part => part.map(token => token.text))).toEqual([["a"], ["b"]]);
  });

  it("should step over a bracket that nothing closes as over any other piece", () => {
    expect(split("f(a, b")).toEqual(["f(a", "b"]);
  });
});
