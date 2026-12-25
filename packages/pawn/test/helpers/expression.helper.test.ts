import type { TNullable } from "@eoussama/core";

import type { TPawnResult } from "../../src/types/value.type.ts";

import { describe, expect, it } from "vitest";

import { cellToFloat, floatToCell } from "../../src/helpers/cell.helper.ts";
import { readConstants } from "../../src/helpers/constant.helper.ts";
import { evaluateExpression } from "../../src/helpers/expression.helper.ts";
import { tokenize } from "../../src/helpers/token.helper.ts";



/**
 * @description
 * Work out an expression, with the names the code before it gives values to
 *
 * @param expression - The expression
 * @param definitions - Code that stands before it, which only gives names their values
 * @returns What the expression comes to, or null if it is computed
 */
function evaluate(expression: string, definitions: string = ""): TNullable<TPawnResult> {
  const source = `${definitions}\n${expression}`;
  const { tokens } = tokenize(source);
  const constants = readConstants(tokens, source);

  return evaluateExpression(tokens.filter(token => token.start > definitions.length), source, constants);
}

/**
 * @description
 * Work out an expression that comes to a whole number
 *
 * @param expression - The expression
 * @param definitions - Code that stands before it
 * @returns The whole number, or what the expression came to if it is not one
 */
function cell(expression: string, definitions: string = ""): unknown {
  const value = evaluate(expression, definitions);

  return value?.kind === "cell" ? value.value : value;
}

/**
 * @description
 * Work out an expression that comes to a float
 *
 * @param expression - The expression
 * @param definitions - Code that stands before it
 * @returns The float, or what the expression came to if it is not one
 */
function float(expression: string, definitions: string = ""): unknown {
  const value = evaluate(expression, definitions);

  return value?.kind === "float" ? value.value : value;
}

/**
 * @description
 * Work out an expression that comes to a string
 *
 * @param expression - The expression
 * @param definitions - Code that stands before it
 * @returns The string as text, or what the expression came to if it is not one
 */
function text(expression: string, definitions: string = ""): unknown {
  const value = evaluate(expression, definitions);

  return value?.kind === "string" ? String.fromCharCode(...value.bytes) : value;
}

describe("evaluateExpression", () => {
  describe("numbers", () => {
    it("should read a whole number in every base", () => {
      expect(cell("42")).toBe(42);
      expect(cell("0xFF0000FF")).toBe(-16776961);
      expect(cell("0b101")).toBe(5);
      expect(cell("1_000")).toBe(1000);
    });

    it("should read a float as the float32 it is", () => {
      expect(float("320.0")).toBe(320);
      expect(float("0.48")).toBe(Math.fround(0.48));
      expect(float("1.0e2")).toBe(100);
    });

    it("should read a character as its number", () => {
      expect(cell("'A'")).toBe(65);
      expect(cell("'\\n'")).toBe(10);
      expect(evaluate("'ab'")).toBeNull();
    });

    it("should not take two minus signs with nothing between them for two operators", () => {
      expect(evaluate("--3")).toBeNull();
    });

    it("should read a minus sign in front of a number as an operator on it", () => {
      expect(cell("-1")).toBe(-1);
      expect(float("-5.5")).toBe(-5.5);
      expect(cell("- - 3")).toBe(3);
      expect(float("-0.0")).toBe(-0);
    });

    it("should not take a plus sign in front of a number", () => {
      expect(evaluate("+1")).toBeNull();
    });

    it("should refuse a number the compiler does not take", () => {
      expect(evaluate("0XFF")).toBeNull();
      expect(evaluate("1.0E5")).toBeNull();
      expect(evaluate("12abc")).toBeNull();
    });
  });

  describe("names", () => {
    it("should read true and false", () => {
      expect(cell("true")).toBe(1);
      expect(cell("false")).toBe(0);
    });

    it("should read the named fonts and alignments of open.mp", () => {
      expect(cell("TEXT_DRAW_FONT_1")).toBe(1);
      expect(cell("TEXT_DRAW_FONT_BANK")).toBe(0);
      expect(cell("TEXT_DRAW_FONT_BANK_GOTHIC")).toBe(2);
      expect(cell("TEXT_DRAW_FONT_MODEL_PREVIEW")).toBe(5);
      expect(cell("TEXT_DRAW_ALIGN_CENTRE")).toBe(2);
      expect(cell("TEXT_DRAW_ALIGN_CENTER")).toBe(2);
    });

    it("should read a name the code gives a value to", () => {
      expect(float("HUD_X", "#define HUD_X 320.0")).toBe(320);
      expect(cell("HUD_FONT", "const HUD_FONT = 1;")).toBe(1);
      expect(cell("E_HUD_CLOCK", "enum { E_HUD_BOX, E_HUD_CLOCK }")).toBe(1);
    });

    it("should prefer the meaning the code gives a name over the standard one", () => {
      expect(cell("TEXT_DRAW_FONT_1", "#define TEXT_DRAW_FONT_1 3")).toBe(3);
    });

    it("should follow a name that stands for another", () => {
      expect(float("HUD_Y", "#define HUD_X 320.0\n#define HUD_Y (HUD_X + 10.0)")).toBe(330);
      expect(float("HUD_Y", "#define HUD_Y (HUD_X + 10.0)\n#define HUD_X 320.0")).toBe(330);
    });

    it("should put the text of a #define in the place of its name, as the compiler does", () => {
      expect(cell("A * 2", "#define A 1 + 1")).toBe(3);
      expect(cell("10 - A", "#define A 1 + 1")).toBe(10);
      expect(cell("A * 2", "#define A (1 + 1)")).toBe(4);
      expect(float("W / 2.0", "#define W 100.0 + 20.0")).toBe(110);
      expect(cell("A * 2", "#define A B + 1\n#define B 1")).toBe(3);
    });

    it("should put the value of a const or of a member of an enum in the place of its name", () => {
      expect(cell("A * 2", "const A = 1 + 1;")).toBe(4);
      expect(cell("10 - A", "const A = 1 + 1;")).toBe(8);
      expect(cell("S", "#define BASE 2 + 3\nconst S = BASE * 2;")).toBe(8);
      expect(cell("E_NEXT", "#define BASE 2 + 3\nenum { E_FIRST = BASE * 2, E_NEXT }")).toBe(9);
    });

    it("should not follow a name that stands for itself", () => {
      expect(evaluate("A", "#define A B\n#define B A")).toBeNull();
      expect(evaluate("A", "#define A (A + 1)")).toBeNull();
      expect(evaluate("A", "const A = A + 1;")).toBeNull();
      expect(evaluate("A", "const A = B;\n#define B B")).toBeNull();
    });

    it("should take a name the code does not tell for computed", () => {
      expect(evaluate("baseX")).toBeNull();
      expect(evaluate("MAX_PLAYERS")).toBeNull();
      expect(evaluate("constructor")).toBeNull();
      expect(evaluate("toString")).toBeNull();
    });
  });

  describe("tags", () => {
    it("should keep a whole number under any tag but Float", () => {
      expect(cell("bool:1")).toBe(1);
      expect(cell("TEXT_DRAW_FONT:2")).toBe(2);
      expect(cell("_:TEXT_DRAW_FONT_1")).toBe(1);
      expect(cell("Text:0xFFFF")).toBe(65535);
    });

    it("should read a whole number tagged Float as the float its bits make, not as the same number", () => {
      expect(float("Float:320")).toBe(cellToFloat(320));
      expect(float("Float:320")).not.toBe(320);
      expect(float("Float:0")).toBe(0);
    });

    it("should keep a float tagged Float", () => {
      expect(float("Float:1.5")).toBe(1.5);
    });

    it("should read a float under another tag as the whole number its bits make", () => {
      expect(cell("_:1.0")).toBe(floatToCell(1));
      expect(cell("bool:0.5")).toBe(floatToCell(0.5));
    });

    it("should tell a whole number that has a tag of its own, by what the compiler gives one to", () => {
      const definitions = "enum { ANONYMOUS = 7 }\nenum E_HUD { NAMED = 8 }\nenum Tag: { TAGGED = 9 }\nenum _:E_BARE { BARE = 10 }\nconst WHOLE = 11;\nconst bool:SWITCH = true;\n#define MACRO true\n";
      const isTagged = (expression: string): unknown => {
        const value = evaluate(expression, definitions);

        return value?.kind === "cell" ? value.isTagged : value;
      };

      for (const expression of ["320", "-6", "(320)", "'a'", "_:true", "_:1.5", "1 + bool:2", "5 % 3", "~5", "ANONYMOUS", "BARE", "E_BARE", "WHOLE"]) {
        expect(isTagged(expression), expression).toBe(false);
      }

      for (const expression of ["true", "TEXT_DRAW_FONT_1", "bool:1", "bool:1.5", "bool:1 + 2", "(bool:1) * 3", "-(bool:1)", "~(bool:1)", "!5", "NAMED", "E_HUD", "TAGGED", "SWITCH", "MACRO"]) {
        expect(isTagged(expression), expression).toBe(true);
      }

      expect(evaluate("1.5")).toMatchObject({ kind: "float", isTagged: true });
      expect(evaluate("Float:320")).toMatchObject({ kind: "float", isTagged: true });
    });

    it("should tag what stands right after the tag, and no more", () => {
      expect(float("Float:1 + 1.5")).toBe(Math.fround(cellToFloat(1) + 1.5));
      expect(cell("_:(1 + 2)")).toBe(3);
      expect(cell("bool:-1")).toBe(-1);
    });

    it("should take a blank after the colon of a tag", () => {
      expect(cell("bool: 1")).toBe(1);
    });

    it("should refuse a tag on a string", () => {
      expect(evaluate("Float:\"a\"")).toBeNull();
    });
  });

  describe("arithmetic", () => {
    it("should work out whole numbers in the 32 bits of a cell", () => {
      expect(cell("1 + 2 * 3")).toBe(7);
      expect(cell("(1 + 2) * 3")).toBe(9);
      expect(cell("10 - 4 - 3")).toBe(3);
      expect(cell("2147483647 + 1")).toBe(-2147483648);
      expect(cell("65536 * 65536")).toBe(0);
    });

    it("should divide whole numbers toward minus infinity, with a remainder of the sign of the divisor", () => {
      expect(cell("7 / 2")).toBe(3);
      expect(cell("-7 / 2")).toBe(-4);
      expect(cell("7 / -2")).toBe(-4);
      expect(cell("-7 / -2")).toBe(3);
      expect(cell("7 % 3")).toBe(1);
      expect(cell("-7 % 3")).toBe(2);
      expect(cell("7 % -3")).toBe(-2);
    });

    it("should refuse to divide a whole number by 0", () => {
      expect(evaluate("1 / 0")).toBeNull();
      expect(evaluate("1 % 0")).toBeNull();
    });

    it("should work out the bitwise operators and the shifts", () => {
      expect(cell("0xFF00 | 0x00FF")).toBe(0xFFFF);
      expect(cell("0xFF00 & 0x0FF0")).toBe(0x0F00);
      expect(cell("0xFF ^ 0x0F")).toBe(0xF0);
      expect(cell("~0")).toBe(-1);
      expect(cell("1 << 4")).toBe(16);
      expect(cell("-16 >> 2")).toBe(-4);
      expect(cell("-16 >>> 28")).toBe(15);
      expect(cell("0xFF0000FF & 0xFFFFFF00 | 0x80")).toBe(0xFF000080 | 0);
    });

    it("should rank the operators as Pawn does, the bitwise ones below the shifts and the sums", () => {
      expect(cell("1 | 2 & 3")).toBe(3);
      expect(cell("1 << 1 + 1")).toBe(4);
      expect(cell("6 & 3 + 1")).toBe(4);
      expect(cell("1 | 2 ^ 3")).toBe(1);
      expect(cell("-2 * -3")).toBe(6);
    });

    it("should work out the logical not of a whole number", () => {
      expect(cell("!0")).toBe(1);
      expect(cell("!5")).toBe(0);
    });

    it("should work out floats in float32, as the server's float functions do", () => {
      expect(float("320.0 + 12.0")).toBe(332);
      expect(float("0.1 + 0.2")).toBe(Math.fround(Math.fround(0.1) + Math.fround(0.2)));
      expect(float("640.0 / 2.0")).toBe(320);
      expect(float("1.5 * 2.0 - 0.5")).toBe(2.5);
    });

    it("should make a whole number a float when the other value is one", () => {
      expect(float("320.0 + 12")).toBe(332);
      expect(float("2 * 1.5")).toBe(3);
      expect(float("640.0 / 2")).toBe(320);
    });

    it("should leave a float and a whole number with a tag of its own alone, which the includes have no operator for", () => {
      for (const expression of ["1.5 + bool:2", "true * 1.5", "640.0 / E_HUD_WIDTH", "Float:1 - TEXT_DRAW_FONT_1"]) {
        expect(evaluate(expression, "enum E_HUD { E_HUD_X, E_HUD_WIDTH }"), expression).toBeNull();
      }

      expect(float("1.5 + _:true")).toBe(2.5);
    });

    it("should make a whole number the float32 that float() makes of it before it works with it", () => {
      expect(float("16777217 + 1.0")).toBe(16777216);
      expect(float("1.0 + 16777217")).toBe(16777216);
      expect(float("16777217 * 1.0")).toBe(16777216);
    });

    it("should refuse the operators that take no float", () => {
      expect(evaluate("1.5 % 2.0")).toBeNull();
      expect(evaluate("1.5 | 1")).toBeNull();
      expect(evaluate("1 << 1.0")).toBeNull();
      expect(evaluate("~1.5")).toBeNull();
      expect(evaluate("!1.5")).toBeNull();
    });

    it("should refuse a float that is not finite", () => {
      expect(evaluate("1.0 / 0.0")).toBeNull();
      expect(evaluate("0.0 / 0.0")).toBeNull();
      expect(evaluate("340282350000000000000000000000000000000.0 * 10.0")).toBeNull();
      expect(evaluate("3402823500000000000000000000000000000000.0")).toBeNull();
    });

    it("should make a whole number a float with float(), and nothing else", () => {
      expect(float("float(3)")).toBe(3);
      expect(float("float(1 + 2) / 2.0")).toBe(1.5);
      expect(evaluate("float(1.5)")).toBeNull();
      expect(evaluate("float(\"a\")")).toBeNull();
      expect(evaluate("float(3")).toBeNull();
      expect(evaluate("float")).toBeNull();
    });

    it("should work out arithmetic on names the code gives values to", () => {
      expect(float("HUD_X + 12.0", "#define HUD_X 320.0")).toBe(332);
      expect(float("(HUD_W / 2.0)", "#define HUD_W 100.0")).toBe(50);
      expect(float("HUD_X + GAP * 2", "#define HUD_X 320.0\nconst Float:GAP = 1.5;")).toBe(323);
    });
  });

  describe("strings", () => {
    it("should read a string as its bytes", () => {
      expect(text("\"Score\"")).toBe("Score");
      expect(text("!\"packed\"")).toBe("packed");
      expect(text("\\\"raw\\n\"")).toBe("raw\\n");
      expect(text("\"\"")).toBe("");
    });

    it("should join strings that stand side by side", () => {
      expect(text("\"Hello \" \"world\"")).toBe("Hello world");
      expect(text("\"a\"\"b\" \"c\"")).toBe("abc");
    });

    it("should put the text of a #define in the place of its name behind a number sign", () => {
      expect(text("\"v\" #VERSION", "#define VERSION 1.2")).toBe("v1.2");
      expect(text("\"Slot 1/\" #MAX_SLOTS \" used\"", "#define MAX_SLOTS 10")).toBe("Slot 1/10 used");
      expect(text("#MAX_SLOTS", "#define MAX_SLOTS (5 + 5)")).toBe("(5 + 5)");
    });

    it("should put what stands behind a number sign in the string as it is, when it is no #define", () => {
      expect(text("\"a\" #hello")).toBe("ahello");
      expect(text("\"a\" #E_ONE", "enum { E_ONE }")).toBe("aE_ONE");
      expect(text("\"a\" #b c \"d\"")).toBe("ab cd");
      expect(text("\"a\" # #b")).toBe("ab");
    });

    it("should not guess what the compiler makes of a text behind a number sign that it would change further", () => {
      expect(evaluate("\"a\" #A", "#define A B\n#define B 5")).toBeNull();
      expect(evaluate("\"a\" #x A", "#define A 5")).toBeNull();
      expect(evaluate("\"a\" #V", "#define V \"1.0\"")).toBeNull();
      expect(evaluate("\"a\" #ñ")).toBeNull();
    });

    it("should join a name that stands for a string with the strings around it", () => {
      expect(text("TITLE", "#define TITLE \"Bank\"")).toBe("Bank");
      expect(text("\"The \" TITLE \"!\"", "#define TITLE \"Bank\"")).toBe("The Bank!");
      expect(text("TITLE \" of LS\"", "#define TITLE \"Bank\"")).toBe("Bank of LS");
    });

    it("should refuse a string that cannot be read", () => {
      expect(evaluate("\"a\\q\"")).toBeNull();
      expect(evaluate("\"a\" \"b\\q\"")).toBeNull();
      expect(evaluate("\"open")).toBeNull();
    });

    it("should refuse an operator on a string", () => {
      expect(evaluate("\"a\" + 1")).toBeNull();
      expect(evaluate("1 + \"a\"")).toBeNull();
      expect(evaluate("-\"a\"")).toBeNull();
    });
  });

  describe("what is computed", () => {
    it("should refuse a variable, an array element and a call", () => {
      expect(evaluate("baseX")).toBeNull();
      expect(evaluate("pos[0]")).toBeNull();
      expect(evaluate("floatadd(1.0, 2.0)")).toBeNull();
      expect(evaluate("GetLanguageString(playerid, \"TITLE\")")).toBeNull();
    });

    it("should refuse arithmetic that holds either", () => {
      expect(evaluate("100.0 + i * 20.0")).toBeNull();
      expect(evaluate("uiX[playerid] - (uiWidth[playerid] * 0.666666667)")).toBeNull();
      expect(evaluate("(1 + x)")).toBeNull();
    });

    it("should refuse a condition and a comparison", () => {
      expect(evaluate("a ? 1 : 2")).toBeNull();
      expect(evaluate("1 == 1")).toBeNull();
      expect(evaluate("1 && 1")).toBeNull();
    });

    it("should refuse an expression that is cut short or goes on too long", () => {
      expect(evaluate("1 +")).toBeNull();
      expect(evaluate("(1")).toBeNull();
      expect(evaluate("1)")).toBeNull();
      expect(evaluate("1 2")).toBeNull();
      expect(evaluate("()")).toBeNull();
      expect(evaluate("-")).toBeNull();
      expect(evaluate("bool:")).toBeNull();
      expect(evaluate(",")).toBeNull();
    });

    it("should refuse an expression that nests deeper than any script does, without failing", () => {
      expect(cell(`${"(".repeat(20)}7${")".repeat(20)}`)).toBe(7);
      expect(cell(`${"~".repeat(20)}7`)).toBe(7);
      expect(cell(`${"- ".repeat(21)}7`)).toBe(-7);
      expect(evaluate(`${"(".repeat(200)}7${")".repeat(200)}`)).toBeNull();
      expect(evaluate(`${"~".repeat(200)}7`)).toBeNull();
      expect(evaluate(`${"_:".repeat(200)}7`)).toBeNull();
      expect(evaluate(`${"float(".repeat(200)}7${")".repeat(200)}`)).toBeNull();
    });

    it("should refuse an expression of more pieces than any script writes, without failing", () => {
      expect(cell(`${"1 + ".repeat(400)}1`)).toBe(401);
      expect(evaluate(`${"1 + ".repeat(5000)}1`)).toBeNull();
      expect(evaluate(`${"(".repeat(5000)}7${")".repeat(5000)}`)).toBeNull();
      expect(evaluate(`${"~".repeat(5000)}7`)).toBeNull();
      expect(evaluate(`${"_:".repeat(5000)}7`)).toBeNull();
      expect(evaluate(`${"float(".repeat(5000)}7${")".repeat(5000)}`)).toBeNull();
    });

    it("should refuse a name that stands for a name through more names than any script has", () => {
      const chain = (length: number): string => Array.from({ length }, (_, index) => `#define N${index} N${index + 1}`).join("\n");
      const values = (length: number): string => Array.from({ length }, (_, index) => `const C${index} = C${index + 1};`).join("\n");

      expect(cell("N0", `${chain(20)}\n#define N20 7`)).toBe(7);
      expect(evaluate("N0", `${chain(5000)}\n#define N5000 7`)).toBeNull();
      expect(cell("C0", `${values(20)}\nconst C20 = 7;`)).toBe(7);
      expect(evaluate("C0", `${values(5000)}\nconst C5000 = 7;`)).toBeNull();
    });

    it("should refuse definitions that come to more pieces than any script writes, without failing", () => {
      const doubling = (length: number): string => Array.from({ length }, (_, index) => `#define D${index} D${index + 1} + D${index + 1}`).join("\n");

      expect(cell("D0", `${doubling(3)}\n#define D3 1`)).toBe(8);
      expect(evaluate("D0", `${doubling(60)}\n#define D60 1`)).toBeNull();
    });

    it("should refuse no expression at all", () => {
      expect(evaluateExpression([], "", new Map())).toBeNull();
    });
  });
});
