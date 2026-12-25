import type { TNullable } from "@eoussama/core";

import type { TPawnResult } from "../../src/types/value.type.ts";

import { describe, expect, it } from "vitest";

import { cellToFloat } from "../../src/helpers/cell.helper.ts";
import { readConstants } from "../../src/helpers/constant.helper.ts";
import { evaluateExpression } from "../../src/helpers/expression.helper.ts";
import { tokenize } from "../../src/helpers/token.helper.ts";



/**
 * @description
 * Gather the names a piece of code gives values to, each with what it comes to
 *
 * @param source - The code
 * @returns The value of each name, or null for one the code does not tell
 */
function read(source: string): Record<string, TNullable<number | string>> {
  const constants = readConstants(tokenize(source).tokens, source);
  const value = (result: TNullable<TPawnResult>): TNullable<number | string> => {
    if (result === null) {
      return null;
    }

    return result.kind === "string" ? String.fromCharCode(...result.bytes) : result.value;
  };

  return Object.fromEntries([...constants].map(([name, constant]) => [name, value(evaluateExpression(constant.tokens, source, constants))]));
}

describe("readConstants", () => {
  describe("#define", () => {
    it("should read a #define that stands for a value", () => {
      expect(read("#define HUD_X 320.0\n#define HUD_FONT 1\n#define HUD_COLOR 0xFF0000FF")).toEqual({ HUD_X: 320, HUD_FONT: 1, HUD_COLOR: -16776961 });
    });

    it("should read a #define that stands for an expression or a string", () => {
      expect(read("#define HUD_Y (HUD_X + 12.0)\n#define HUD_X 320.0\n#define TITLE \"Bank\"")).toEqual({ HUD_Y: 332, HUD_X: 320, TITLE: "Bank" });
    });

    it("should take the lines a backslash joins for one #define", () => {
      expect(read("#define TOTAL \\\n    1 + \\\n    2\nnew x;")).toEqual({ TOTAL: 3 });
    });

    it("should tell a #define from the names of other kinds", () => {
      const source = "#define A 1\nconst B = 2;\nenum { C }";
      const constants = readConstants(tokenize(source).tokens, source);

      expect([...constants].map(([name, constant]) => [name, constant.isMacro])).toEqual([["A", true], ["B", false], ["C", false]]);
    });

    it("should leave a #define that takes parameters alone", () => {
      expect(read("#define COLOR_WITH_ALPHA(%0,%1) ((%0) << 8 | (%1))\n#define ADD(%0) (%0 + 1)")).toEqual({});
    });

    it("should read a #define whose value starts with a parenthesis after a blank", () => {
      expect(read("#define TOTAL (1 + 2)")).toEqual({ TOTAL: 3 });
    });

    it("should leave a #define that stands for nothing alone", () => {
      expect(read("#define FILTERSCRIPT\n#define X")).toEqual({});
    });

    it("should pass over the other orders to the compiler", () => {
      expect(read("#include <a_samp>\n#pragma tabsize 4\n#if defined X\n#endif\n#undef X\n# define Y 5")).toEqual({ Y: 5 });
    });

    it("should give a #define of something computed no value", () => {
      expect(read("#define HUD_X baseX\n#define HUD_Y GetY()")).toEqual({ HUD_X: null, HUD_Y: null });
    });

    it("should give a name that is given two meanings none of them", () => {
      expect(read("#define A 1\n#define A 2\nconst A = 1;")).toEqual({});
      expect(read("#if defined WIDE\n#define HUD_X 500.0\n#else\n#define HUD_X 400.0\n#endif")).toEqual({});
      expect(read("#define HUD_X 500.0\n#undef HUD_X\n#define HUD_X 400.0")).toEqual({});
      expect(read("One() { const SIZE = 1; }\nTwo() { const SIZE = 3; }")).toEqual({});
    });

    it("should keep a name that is given the same meaning again, however it is spaced", () => {
      expect(read("#define A 1\n#define A  1\n#define B (2)\n#define B ( 2 )")).toEqual({ A: 1, B: 2 });
    });

    it("should read a #define on the last line of the code", () => {
      expect(read("#define LAST 9")).toEqual({ LAST: 9 });
    });
  });

  describe("const", () => {
    it("should read a constant, with or without its semicolon", () => {
      expect(read("const HUD_FONT = 1;\nconst HUD_SIZE = 2\nnew x;")).toEqual({ HUD_FONT: 1, HUD_SIZE: 2 });
    });

    it("should read a constant behind new, static and stock", () => {
      expect(read("new const A = 1;\nstatic const B = 2;\nstock const C = 3;\nstatic stock const D = 4;")).toEqual({ A: 1, B: 2, C: 3, D: 4 });
    });

    it("should read a constant with a tag", () => {
      expect(read("const Float:HUD_X = 320.0;\nstatic const bool:HUD_ON = true;\nconst Float: GAP = 1.5;")).toEqual({ HUD_X: 320, HUD_ON: 1, GAP: 1.5 });
    });

    it("should read a whole number under the Float tag as the float its bits make", () => {
      expect(read("const Float:HUD_X = 320;")).toEqual({ HUD_X: cellToFloat(320) });
      expect(read("const Float:HUD_X = 300 + 20;")).toEqual({ HUD_X: cellToFloat(320) });
    });

    it("should end the expression of a constant at a comma, at a semicolon or with its line", () => {
      expect(read("new const A = 1, B = 2;")).toEqual({ A: 1 });
      expect(read("const A = (1 +\n 2) * 2;")).toEqual({ A: 6 });
      expect(read("const A = 1\nconst B = 2")).toEqual({ A: 1, B: 2 });
      expect(read("f() {\n const A = 1\n}")).toEqual({ A: 1 });
      expect(read("const A = 1\n#define B 2")).toEqual({ A: 1, B: 2 });
    });

    it("should leave a constant alone when the next line may go on with its expression", () => {
      expect(read("const A = 1\n+ 2;")).toEqual({});
      expect(read("const A = 1 +\n2;")).toEqual({});
      expect(read("const A = 1\n(2);")).toEqual({});
      expect(read("const A = 1 +\nB;\nconst B = 2;")).toEqual({ A: null, B: 2 });
    });

    it("should leave an array of constants alone", () => {
      expect(read("new const Float:pos[] = {1.0, 2.0};\nstatic const names[][] = {\"a\"};")).toEqual({});
    });

    it("should leave a parameter declared const alone, even one with a value", () => {
      expect(read("stock Show(playerid, const text[], const size = 5) {}")).toEqual({});
      expect(read("forward Show(const Float:x = 1.0);")).toEqual({});
    });

    it("should leave a const that declares nothing alone", () => {
      expect(read("const;")).toEqual({});
      expect(read("const A;")).toEqual({});
      expect(read("const A =;")).toEqual({});
      expect(read("const")).toEqual({});
      expect(read("const 5 = 5;")).toEqual({});
    });

    it("should not take the word in a #define for a declaration", () => {
      expect(read("#define CONSTANT const X = 5")).toEqual({ CONSTANT: null });
    });
  });

  describe("enum", () => {
    it("should number the members of an enum from 0", () => {
      expect(read("enum { E_BOX, E_CLOCK, E_NAME }")).toEqual({ E_BOX: 0, E_CLOCK: 1, E_NAME: 2 });
    });

    it("should give the name of an enum the number after its last member", () => {
      expect(read("enum E_HUD { E_BOX, E_CLOCK }")).toEqual({ E_BOX: 0, E_CLOCK: 1, E_HUD: 2 });
      expect(read("enum E_HUD\n{\n\tE_BOX,\n\tE_CLOCK,\n};")).toEqual({ E_BOX: 0, E_CLOCK: 1, E_HUD: 2 });
    });

    it("should go on counting from a member that is given a value", () => {
      expect(read("enum { A, B = 5, C, D = -3, E }")).toEqual({ A: 0, B: 5, C: 6, D: -3, E: -2 });
      expect(read("#define BASE 10\nenum { A = BASE + 1, B }")).toEqual({ BASE: 10, A: 11, B: 12 });
    });

    it("should count on by the size of a member that has one", () => {
      expect(read("enum E_DATA { E_ID, E_NAME[32], Float:E_X, E_FLAGS[2] }")).toEqual({ E_ID: 0, E_NAME: 1, E_X: 33, E_FLAGS: 34, E_DATA: 36 });
    });

    it("should read a member and an enum with a tag", () => {
      expect(read("enum Text:E_TD { Text:E_A, PlayerText:E_B }")).toEqual({ E_A: 0, E_B: 1, E_TD: 2 });
      expect(read("enum Tag: { A, B }")).toEqual({ A: 0, B: 1 });
    });

    it("should count by the step an enum gives", () => {
      expect(read("enum (+= 10) { A, B, C }")).toEqual({ A: 0, B: 10, C: 20 });
      expect(read("enum E (+= 2) { A = 1, B }")).toEqual({ A: 1, B: 3, E: 5 });
      expect(read("enum (+= 2) { A, B[5], C }")).toEqual({ A: 0, B: 2, C: 7 });
    });

    it("should name nothing of an enum that counts by no operator, whatever stands in the place of one", () => {
      for (const counting of ["2", "-= 1", "STEP", "constructor", "toString 5", "__proto__ 1"]) {
        expect(read(`enum E (${counting}) { A, B }`)).toEqual({});
      }
    });

    it("should multiply for an enum that says so", () => {
      expect(read("enum (<<= 1) { A = 1, B, C, D }")).toEqual({ A: 1, B: 2, C: 4, D: 8 });
      expect(read("enum E_FLAGS (*= 3) { A = 1, B, C }")).toEqual({ A: 1, B: 3, C: 9, E_FLAGS: 27 });
      expect(read("enum (<<= 2) { A = 1, B }")).toEqual({ A: 1, B: 4 });
    });

    it("should stop at a member whose value the code does not tell", () => {
      expect(read("enum E { A, B = GetBase(), C }")).toEqual({ A: 0 });
      expect(read("enum E { A, B[SIZE], C }")).toEqual({ A: 0 });
      expect(read("enum { A, 5, C }")).toEqual({ A: 0 });
    });

    it("should leave an enum whose counting the code does not tell alone", () => {
      expect(read("enum (+= STEP) { A, B }")).toEqual({});
      expect(read("enum (-= 1) { A, B }")).toEqual({});
    });

    it("should leave an enum that is cut short alone", () => {
      expect(read("enum E_HUD { A, B")).toEqual({});
      expect(read("enum E_HUD;")).toEqual({});
      expect(read("enum")).toEqual({});
    });

    it("should read an empty enum as its name alone", () => {
      expect(read("enum E_NONE { }")).toEqual({ E_NONE: 0 });
      expect(read("enum { }")).toEqual({});
    });

    it("should read a member that is the lowest number a cell holds", () => {
      expect(read("enum { A = -2147483648, B }")).toEqual({ A: -2147483648, B: -2147483647 });
    });
  });

  it("should give no name for code that gives none", () => {
    expect(read("")).toEqual({});
    expect(read("new Text:td;\ntd = TextDrawCreate(1.0, 2.0, \"enum const\"); // const X = 5")).toEqual({});
  });
});
