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
  it("should be TD_COLOR_ and the name in capitals, where scripts have a COLOR_RED and a COLOR_WHITE of their own", () => {
    expect(["gold", "Gold", "dark_blue", "title2", "_x", "lightBlue"].map(color => toDefineName(color))).toEqual(["TD_COLOR_GOLD", "TD_COLOR_GOLD", "TD_COLOR_DARK_BLUE", "TD_COLOR_TITLE2", "TD_COLOR__X", "TD_COLOR_LIGHTBLUE"]);
  });

  it("should leave a name in capitals as it is, which is a script's own", () => {
    expect(["GOLD", "C_GOLD", "COLOR_GOLD", "COLOUR_GOLD", "TD_COLOR_GOLD", "X1", "_GOLD"].map(color => toDefineName(color))).toEqual(["GOLD", "C_GOLD", "COLOR_GOLD", "COLOUR_GOLD", "TD_COLOR_GOLD", "X1", "_GOLD"]);
  });

  it("should not say color twice", () => {
    expect(["color_1", "Color_gold", "colour_gold", "colorful"].map(color => toDefineName(color))).toEqual(["TD_COLOR_1", "TD_COLOR_GOLD", "TD_COLOUR_GOLD", "TD_COLOR_COLORFUL"]);
    expect(["td_color_1", "Td_Colour_gold", "td_gold"].map(color => toDefineName(color))).toEqual(["TD_COLOR_1", "TD_COLOUR_GOLD", "TD_COLOR_TD_GOLD"]);
  });

  it("should give a name no letter of which is a capital letter the start as well", () => {
    expect(["_", "_1", "1", "24/7", "Золото", "Café"].map(color => toDefineName(color))).toEqual(["TD_COLOR__", "TD_COLOR__1", "TD_COLOR_1", "TD_COLOR_24_7", "TD_COLOR__", "TD_COLOR_CAFE"]);
  });

  it("should have what the color belongs to in front of its name", () => {
    expect(toDefineName("gold", "Shop")).toBe("TD_COLOR_SHOP_GOLD");
    expect(toDefineName("gold", "Los Santos")).toBe("TD_COLOR_LOS_SANTOS_GOLD");
    expect(toDefineName("color_1", "Shop")).toBe("TD_COLOR_SHOP_1");
    expect(toDefineName("C_GOLD", "Shop")).toBe("SHOP_C_GOLD");
    expect(toDefineName("C_GOLD", "24/7")).toBe("_24_7_C_GOLD");
    expect(toDefineName("gold", " Café (new)! ")).toBe("TD_COLOR_CAFE_NEW_GOLD");
    expect(toDefineName("gold", "Город")).toBe("TD_COLOR_PALETTE_GOLD");
    expect(toDefineName("gold", "")).toBe("TD_COLOR_PALETTE_GOLD");
  });

  it("should cut nothing: a #define has no 31 characters to fit in", () => {
    expect(toDefineName("a_name_with_thirty_one_letters_", "A palette with a rather long name")).toBe("TD_COLOR_A_PALETTE_WITH_A_RATHER_LONG_NAME_A_NAME_WITH_THIRTY_ONE_LETTERS_");
  });
});

describe("nameDefines", () => {
  it("should name each after itself alone while no two are called the same", () => {
    expect(name(make("Shop.gold", "Shop.ink", "Bank.vault"))).toEqual(["TD_COLOR_GOLD", "TD_COLOR_INK", "TD_COLOR_VAULT"]);
  });

  it("should have what they belong to in the names of all that would be called the same, and in no other", () => {
    expect(name(make("Shop.gold", "Shop.ink", "Bank.Gold", "Club.color_gold"))).toEqual(["TD_COLOR_SHOP_GOLD", "TD_COLOR_INK", "TD_COLOR_BANK_GOLD", "TD_COLOR_CLUB_GOLD"]);
    expect(name(make("Shop.C_GOLD", "Bank.C_GOLD"))).toEqual(["SHOP_C_GOLD", "BANK_C_GOLD"]);
    expect(name(make("Shop.GOLD", "Bank.gold"))).toEqual(["GOLD", "TD_COLOR_GOLD"]);
  });

  it("should number one whose name the code has already, and tell of it", () => {
    const { issues, names } = nameDefines(make("Los Santos.gold", "Los Santos.ink", ".MAX_PLAYERS"), ["TD_COLOR_GOLD", "TD_COLOR_GOLD_2", "MAX_PLAYERS", "td_color_ink", "COLOR_INK"]);

    expect([...names.values()]).toEqual(["TD_COLOR_GOLD_3", "TD_COLOR_INK", "MAX_PLAYERS_2"]);
    expect(issues.map(({ code, message, textdrawId }) => [code, textdrawId, message])).toEqual([
      [EPawnIssueCode.NAME_CHANGED, null, "gold of Los Santos is written as TD_COLOR_GOLD_3, since the code has the name TD_COLOR_GOLD already."],
      [EPawnIssueCode.NAME_CHANGED, null, "MAX_PLAYERS is written as MAX_PLAYERS_2, since the code has the name MAX_PLAYERS already."],
    ]);
  });

  it("should have a color of a script go by the name it has there, though what is written as the script has it goes by it as well", () => {
    const [gold, ink] = make("Script.COLOR_GOLD", "Script.ink").map(define => ({ ...define, origin: define.name === "ink" ? "INK" : "COLOR_GOLD" }));
    const read = (defines: ReadonlyArray<IPawnDefine>, taken: ReadonlyArray<string> = []): Array<string> => [...nameDefines(defines, taken, ["Fade", "COLOR_GOLD", "TD_COLOR_GOLD", "TD_COLOR_INK"]).names.values()];

    expect(read([gold!, ink!])).toEqual(["COLOR_GOLD", "TD_COLOR_INK_2"]);
    expect(read([{ ...gold!, name: "gold", origin: "TD_COLOR_GOLD" }])).toEqual(["TD_COLOR_GOLD"]);
    expect(read([gold!], ["COLOR_GOLD"])).toEqual(["COLOR_GOLD_2"]);
    // One that is of no script, or is called otherwise by now, is another color than the one the script goes by.
    expect(read(make("Shop.gold"))).toEqual(["TD_COLOR_GOLD_2"]);
    expect(read([{ ...gold!, name: "amber" }])).toEqual(["TD_COLOR_AMBER"]);
    expect(read([...make("Shop.COLOR_GOLD"), { ...gold!, key: "1", heading: "Shop" }])).toEqual(["COLOR_GOLD_2", "COLOR_GOLD"]);
  });

  it("should have a color that was called gold after COLOR_GOLD, as those of a script once were, go back into the script as COLOR_GOLD", () => {
    const [gold] = make("Script.gold").map(define => ({ ...define, origin: "COLOR_GOLD" }));
    const read = (...defines: ReadonlyArray<IPawnDefine>): Array<string> => [...nameDefines(defines, [], ["Fade", "COLOR_GOLD"]).names.values()];
    const other = (color: string): IPawnDefine => ({ ...make(color)[0]!, key: "other" });

    expect(read(gold!)).toEqual(["COLOR_GOLD"]);
    expect(nameDefines([gold!], [], ["COLOR_GOLD"]).issues).toEqual([]);
    // A gold that is of no script is another one, in the same palette or in another, and takes nothing from it.
    expect(read(gold!, other("Shop.gold"))).toEqual(["COLOR_GOLD", "TD_COLOR_GOLD"]);
    expect(read(other("Script.color_gold"), gold!)).toEqual(["TD_COLOR_GOLD", "COLOR_GOLD"]);
    // What it is called by now counts, in capitals as anywhere.
    expect(read({ ...gold!, name: "amber" })).toEqual(["TD_COLOR_AMBER"]);
    expect(read({ ...gold!, name: "TD_COLOR_GOLD" })).toEqual(["TD_COLOR_GOLD"]);
  });

  it("should have a color whose name was cut go back into its script under the whole of it, until it is called otherwise", () => {
    const origins = ["COLOR_OF_THE_VERY_LARGE_PANEL_BEHIND_ALL", "COLOR_OF_THE_VERY_LARGE_PANEL_BEHIND_IT"];
    const colors = toColorNames(origins).map((color, index) => ({ ...make(`Script.${color}`)[0]!, key: String(index), origin: origins[index]! }));

    expect(name(colors)).toEqual(origins);
    expect(name(colors.map(color => ({ ...color, name: "COLOR_OF_THE_VERY_LARGE_PANEL" })))).toEqual(["COLOR_OF_THE_VERY_LARGE_PANEL", "COLOR_OF_THE_VERY_LARGE_PANEL_2"]);
    expect(name(colors.map(color => ({ ...color, name: "COLOR_OF_ALL_THAT_IS_IN_A_PANEL" })))).toEqual(["COLOR_OF_ALL_THAT_IS_IN_A_PANEL", "COLOR_OF_ALL_THAT_IS_IN_A_PANEL_2"]);
    expect(name(colors.map(color => ({ ...color, origin: `${color.origin} 1\npublic OnEvil()` })))).toEqual(colors.map(color => color.name));
  });

  it("should number those that come to the same with what they belong to as well", () => {
    expect(name(make("Shop.gold", "Shop.color_gold"))).toEqual(["TD_COLOR_GOLD", "TD_COLOR_GOLD_2"]);
    expect(name(make("Shop!.gold", "Shop?.gold"))).toEqual(["TD_COLOR_SHOP_GOLD", "TD_COLOR_SHOP_GOLD_2"]);
    expect(name(make("Shop.gold", "Bank.gold", "Shop.shop_gold"))).toEqual(["TD_COLOR_SHOP_GOLD", "TD_COLOR_BANK_GOLD", "TD_COLOR_SHOP_GOLD_2"]);
  });

  it("should define no word of the language", () => {
    expect(name(make("Shop.new", "Shop.cellmax"))).toEqual(["TD_COLOR_NEW", "TD_COLOR_CELLMAX"]);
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
  it("should take TD_COLOR_ off, and leave any other name as it is", () => {
    expect(toColorNames(["TD_COLOR_GOLD", "TD_COLOR_DARK_BLUE", "COLOR_GREY", "C_INK", "gRed", "COLOUR_GREY", "PANEL"])).toEqual(["gold", "dark_blue", "COLOR_GREY", "C_INK", "gRed", "COLOUR_GREY", "PANEL"]);
  });

  it("should leave it on where the name would not go out as it came in, or another is called the same", () => {
    expect(toColorNames(["TD_COLOR_1", "TD_COLOR_LightBlue", "TD_COLOR_COLOR_X", "TD_COLOR_TD_COLOR_X", "TD_COLOR_"])).toEqual(["TD_COLOR_1", "TD_COLOR_LightBlue", "TD_COLOR_COLOR_X", "TD_COLOR_TD_COLOR_X", "TD_COLOR_"]);
    expect(toColorNames(["TD_COLOR_GOLD", "GOLD", "TD_COLOR_INK"])).toEqual(["TD_COLOR_GOLD", "GOLD", "ink"]);
    // A script that has both has two colors.
    expect(toColorNames(["COLOR_GOLD", "TD_COLOR_GOLD"])).toEqual(["COLOR_GOLD", "gold"]);
  });

  it("should have all of them be names a color can have, no two the same", () => {
    expect(toColorNames(["@gold", "Red", "RED", "COLOR_OF_THE_VERY_LARGE_PANEL_BEHIND_ALL", "COLOR_OF_THE_VERY_LARGE_PANEL_BEHIND_IT"])).toEqual(["_gold", "Red_2", "RED", "COLOR_OF_THE_VERY_LARGE_PANEL_B", "COLOR_OF_THE_VERY_LARGE_PANEL_2"]);
  });

  it("should have a name that goes out as it came in be that of its color, whichever comes first, and the other give way", () => {
    expect(toColorNames(["COLOR_LightBlue", "COLOR_LIGHTBLUE"])).toEqual(["COLOR_LightBlue_2", "COLOR_LIGHTBLUE"]);
    expect(toColorNames(["gold", "GOLD", "TD_COLOR_GOLD_2"])).toEqual(["gold_3", "GOLD", "gold_2"]);
    expect(toColorNames(["COLOR_BACKGROUND_OF_THE_MAIN_PANEL", "COLOR_BACKGROUND_OF_THE_MAIN_PA"])).toEqual(["COLOR_BACKGROUND_OF_THE_MAIN__2", "COLOR_BACKGROUND_OF_THE_MAIN_PA"]);
  });

  it("should give names in capitals that go out as they came in", () => {
    const names = ["COLOR_GOLD", "TD_COLOR_GOLD", "TD_COLOR_INK", "GOLD", "COLOR_1", "TD_COLOR_1", "C_INK", "COLOUR_GREY", "TD_COLOUR_GREY", "COLOR_COLOR_X", "TD_COLOR_COLOR_X", "COLOR_NEW", "TD_COLOR_NEW", "COLOR__X", "TD_COLOR__X", "X1"];

    expect(toColorNames(names).map(color => toDefineName(color))).toEqual(names);
  });
});
