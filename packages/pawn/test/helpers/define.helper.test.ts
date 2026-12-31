import type { IPawnDefine } from "../../src/types/define.type.ts";

import { describe, expect, it } from "vitest";

import { EPawnIssueCode } from "../../src/enums/issue-code.enum.ts";
import { nameDefines, toDefineName, writeDefined } from "../../src/helpers/define.helper.ts";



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
