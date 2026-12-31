import type { IPawnDefine } from "../../src/types/define.type.ts";

import { describe, expect, it } from "vitest";

import { EPawnIssueCode } from "../../src/enums/issue-code.enum.ts";
import { readConstants } from "../../src/helpers/constant.helper.ts";
import { nameDefines, readDefined, toColorNames, toDefineName, writeDefined } from "../../src/helpers/define.helper.ts";
import { tokenize } from "../../src/helpers/token.helper.ts";



/**
 * @description
 * Make colors that are written, each under a key of its own
 *
 * @param colors - What each is called, behind what it belongs to and a point
 * @returns The colors
 */
function make(...colors: ReadonlyArray<string>): Array<IPawnDefine> {
  return colors.map((color, index) => {
    const [heading = "", name = ""] = color.split(".");

    return { key: String(index), name, heading, value: index };
  });
}

/**
 * @description
 * Name some colors
 *
 * @param colors - The colors
 * @param taken - The names the code has
 * @returns The names, in the order of the colors
 */
function name(colors: ReadonlyArray<IPawnDefine>, ...taken: ReadonlyArray<string>): Array<string> {
  return [...nameDefines(colors, taken).names.values()];
}

describe("toDefineName", () => {
  it("should be COLOR_ and the name in capitals", () => {
    expect(["gold", "Gold", "dark_blue", "title2", "_x", "lightBlue"].map(color => toDefineName(color))).toEqual(["COLOR_GOLD", "COLOR_GOLD", "COLOR_DARK_BLUE", "COLOR_TITLE2", "COLOR__X", "COLOR_LIGHTBLUE"]);
  });

  it("should leave a name in capitals as it is, which is a script's own", () => {
    expect(["GOLD", "C_GOLD", "COLOR_GOLD", "COLOUR_GOLD", "X1", "_GOLD"].map(color => toDefineName(color))).toEqual(["GOLD", "C_GOLD", "COLOR_GOLD", "COLOUR_GOLD", "X1", "_GOLD"]);
  });

  it("should not say color twice", () => {
    expect(["color_1", "Color_gold", "colour_gold", "colorful"].map(color => toDefineName(color))).toEqual(["COLOR_1", "COLOR_GOLD", "COLOUR_GOLD", "COLOR_COLORFUL"]);
  });

  it("should give a name no letter of which is a capital letter the start as well", () => {
    expect(["_", "_1"].map(color => toDefineName(color))).toEqual(["COLOR__", "COLOR__1"]);
  });

  it("should have what the color belongs to in front of its name", () => {
    expect(toDefineName("gold", "Shop")).toBe("COLOR_SHOP_GOLD");
    expect(toDefineName("gold", "Los Santos")).toBe("COLOR_LOS_SANTOS_GOLD");
    expect(toDefineName("color_1", "Shop")).toBe("COLOR_SHOP_1");
    expect(toDefineName("C_GOLD", "Shop")).toBe("SHOP_C_GOLD");
    expect(toDefineName("C_GOLD", "24/7")).toBe("_24_7_C_GOLD");
    expect(toDefineName("gold", " Café (new)! ")).toBe("COLOR_CAFE_NEW_GOLD");
    expect(toDefineName("gold", "Город")).toBe("COLOR_PALETTE_GOLD");
    expect(toDefineName("gold", "")).toBe("COLOR_PALETTE_GOLD");
  });

  it("should cut nothing: a #define has no 31 characters to fit in", () => {
    expect(toDefineName("a_name_with_thirty_one_letters_", "A palette with a rather long name")).toBe("COLOR_A_PALETTE_WITH_A_RATHER_LONG_NAME_A_NAME_WITH_THIRTY_ONE_LETTERS_");
  });
});

describe("nameDefines", () => {
  it("should name each after itself alone while no two are called the same", () => {
    expect(name(make("Shop.gold", "Shop.ink", "Bank.vault"))).toEqual(["COLOR_GOLD", "COLOR_INK", "COLOR_VAULT"]);
  });

  it("should have what they belong to in the names of all that would be called the same, and in no other", () => {
    expect(name(make("Shop.gold", "Shop.ink", "Bank.Gold", "Club.color_gold"))).toEqual(["COLOR_SHOP_GOLD", "COLOR_INK", "COLOR_BANK_GOLD", "COLOR_CLUB_GOLD"]);
    expect(name(make("Shop.C_GOLD", "Bank.C_GOLD"))).toEqual(["SHOP_C_GOLD", "BANK_C_GOLD"]);
    expect(name(make("Shop.GOLD", "Bank.gold"))).toEqual(["GOLD", "COLOR_GOLD"]);
  });

  it("should number one whose name the code has already, and tell of it", () => {
    const { issues, names } = nameDefines(make("Los Santos.gold", "Los Santos.ink", ".MAX_PLAYERS"), ["COLOR_GOLD", "COLOR_GOLD_2", "MAX_PLAYERS", "color_ink"]);

    expect([...names.values()]).toEqual(["COLOR_GOLD_3", "COLOR_INK", "MAX_PLAYERS_2"]);
    expect(issues.map(({ code, message, textdrawId }) => [code, textdrawId, message])).toEqual([
      [EPawnIssueCode.NAME_CHANGED, null, "gold of Los Santos is written as COLOR_GOLD_3, since the code has the name COLOR_GOLD already."],
      [EPawnIssueCode.NAME_CHANGED, null, "MAX_PLAYERS is written as MAX_PLAYERS_2, since the code has the name MAX_PLAYERS already."],
    ]);
  });

  it("should have a color of a script go by the name it has there, though what is written as the script has it goes by it as well", () => {
    const [gold, ink] = make("Script.gold", "Script.ink").map(define => ({ ...define, origin: define.name === "gold" ? "COLOR_GOLD" : "INK" }));
    const read = (defines: ReadonlyArray<IPawnDefine>, taken: ReadonlyArray<string> = []): Array<string> => [...nameDefines(defines, taken, ["Fade", "COLOR_GOLD", "COLOR_INK"]).names.values()];

    expect(read([gold!, ink!])).toEqual(["COLOR_GOLD", "COLOR_INK_2"]);
    expect(read([gold!], ["COLOR_GOLD"])).toEqual(["COLOR_GOLD_2"]);
    // One that is of no script, or is called otherwise by now, is another color than the one the script goes by.
    expect(read(make("Shop.gold"))).toEqual(["COLOR_GOLD_2"]);
    expect(read([{ ...gold!, name: "amber" }])).toEqual(["COLOR_AMBER"]);
    expect(read([...make("Shop.color_gold"), { ...gold!, key: "1", heading: "Shop" }])).toEqual(["COLOR_GOLD_2", "COLOR_GOLD"]);
  });

  it("should number those that come to the same with what they belong to as well", () => {
    expect(name(make("Shop.gold", "Shop.color_gold"))).toEqual(["COLOR_GOLD", "COLOR_GOLD_2"]);
    expect(name(make("Shop!.gold", "Shop?.gold"))).toEqual(["COLOR_SHOP_GOLD", "COLOR_SHOP_GOLD_2"]);
    expect(name(make("Shop.gold", "Bank.gold", "Shop.shop_gold"))).toEqual(["COLOR_SHOP_GOLD", "COLOR_BANK_GOLD", "COLOR_SHOP_GOLD_2"]);
  });

  it("should define no word of the language", () => {
    expect(name(make("Shop.new", "Shop.cellmax"))).toEqual(["COLOR_NEW", "COLOR_CELLMAX"]);
  });
});

describe("writeDefined", () => {
  it("should be the name alone, or the name with the alpha put into it where the code runs", () => {
    expect(writeDefined("COLOR_GOLD", { define: "a" })).toBe("COLOR_GOLD");
    expect(writeDefined("COLOR_GOLD", { define: "a", alpha: 0xE0 })).toBe("(COLOR_GOLD & 0xFFFFFF00) | 0xE0");
    expect(writeDefined("COLOR_GOLD", { define: "a", alpha: 0 })).toBe("(COLOR_GOLD & 0xFFFFFF00) | 0x00");
    expect(writeDefined("COLOR_GOLD", { define: "a", alpha: 5 })).toBe("(COLOR_GOLD & 0xFFFFFF00) | 0x05");
  });
});

describe("readDefined", () => {
  const CODE = "#define COLOR_GOLD 0xF2C14EFF\n#define MASKED COLOR_GOLD & 0xFFFFFF00\n#define HALF 128\n#define SCALE 1.5\nconst INK = 0x10141FFF;\n#define TWICE 1\n#define TWICE 2\n";

  /**
   * @description
   * Read by which name an argument is given a color
   *
   * @param argument - The argument, in code that defines a few names
   * @returns The name and the alpha, or null
   */
  function read(argument: string): unknown {
    const constants = readConstants(tokenize(CODE).tokens, CODE);

    return readDefined(tokenize(argument).tokens, argument, constants);
  }

  it("should be the name alone, whether it is a #define or a const, in parentheses or not", () => {
    expect(["COLOR_GOLD", "INK", "(COLOR_GOLD)", "( ( INK ) )"].map(read)).toEqual([{ define: "COLOR_GOLD" }, { define: "INK" }, { define: "COLOR_GOLD" }, { define: "INK" }]);
  });

  it("should be the name with the alpha that is put into it, however that is written", () => {
    for (const argument of ["(COLOR_GOLD & 0xFFFFFF00) | 0x80", "(COLOR_GOLD&0xffffff00)|128", "COLOR_GOLD & 0xFFFFFF00 | 0x80", "0x80 | (0xFFFFFF00 & COLOR_GOLD)", "((COLOR_GOLD & ~0xFF) | HALF)", "((COLOR_GOLD) & -256) | (0x80)"]) {
      expect([argument, read(argument)]).toEqual([argument, { define: "COLOR_GOLD", alpha: 0x80 }]);
    }

    expect(read("(COLOR_GOLD & 0xFFFFFF00) | 0")).toEqual({ define: "COLOR_GOLD", alpha: 0 });
  });

  it("should be none for anything else", () => {
    for (const argument of ["0xF2C14EFF", "UNKNOWN", "TWICE", "SCALE", "COLOR_GOLD + 1", "COLOR_GOLD & 0xFFFFFF00", "(COLOR_GOLD & 0xFFFF0000) | 0x80", "(COLOR_GOLD & 0xFFFFFF00) | 0x180", "(COLOR_GOLD & 0xFFFFFF00) | alpha", "(COLOR_GOLD & 0xFFFFFF00) | 1 | 2", "(UNKNOWN & 0xFFFFFF00) | 0x80", "GetColor(COLOR_GOLD)", "Colors[INK]", "-INK", "_:INK", ""]) {
      expect([argument, read(argument)]).toEqual([argument, null]);
    }
  });

  it("should read back what writeDefined writes", () => {
    for (const named of [{ define: "COLOR_GOLD" }, { define: "INK", alpha: 0 }, { define: "INK", alpha: 7 }, { define: "COLOR_GOLD", alpha: 255 }]) {
      expect(read(writeDefined(named.define, named))).toEqual(named);
    }
  });
});

describe("toColorNames", () => {
  it("should take COLOR_ off, and leave any other name as it is", () => {
    expect(toColorNames(["COLOR_GOLD", "COLOR_DARK_BLUE", "C_INK", "gRed", "COLOUR_GREY", "PANEL"])).toEqual(["gold", "dark_blue", "C_INK", "gRed", "COLOUR_GREY", "PANEL"]);
  });

  it("should leave it on where the name would not go out as it came in, or another is called the same", () => {
    expect(toColorNames(["COLOR_1", "COLOR_LightBlue", "COLOR_COLOR_X", "COLOR_"])).toEqual(["COLOR_1", "COLOR_LightBlue", "COLOR_COLOR_X", "COLOR_"]);
    expect(toColorNames(["COLOR_GOLD", "GOLD", "COLOR_INK"])).toEqual(["COLOR_GOLD", "GOLD", "ink"]);
  });

  it("should have all of them be names a color can have, no two the same", () => {
    expect(toColorNames(["@gold", "Red", "RED", "COLOR_OF_THE_VERY_LARGE_PANEL_BEHIND_ALL", "COLOR_OF_THE_VERY_LARGE_PANEL_BEHIND_IT"])).toEqual(["_gold", "Red", "RED_2", "COLOR_OF_THE_VERY_LARGE_PANEL_B", "COLOR_OF_THE_VERY_LARGE_PANEL_2"]);
  });

  it("should give names in capitals that go out as they came in", () => {
    const names = ["COLOR_GOLD", "GOLD", "COLOR_1", "C_INK", "COLOUR_GREY", "COLOR_COLOR_X", "COLOR_NEW", "COLOR__X", "X1"];

    expect(toColorNames(names).map(color => toDefineName(color))).toEqual(names);
  });
});
