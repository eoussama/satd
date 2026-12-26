import { createTextDraw, EIssueCode, isVariableName, validateTextDraw } from "@satd/model";
import { describe, expect, it } from "vitest";

import { isPawnName, shortenPawnNames, toFreePawnName, toPawnName, toPawnNames, withPawnNames } from "../../src/helpers/name.helper.ts";



/**
 * @description
 * A name of exactly as many characters as the compiler keeps
 */
const LONGEST = "a".repeat(31);

describe("isPawnName", () => {
  it("should take letters, digits, underscores and at signs", () => {
    expect(isPawnName("gLogo")).toBe(true);
    expect(isPawnName("Textdraw0")).toBe(true);
    expect(isPawnName("_hud_2")).toBe(true);
    expect(isPawnName("_@timer")).toBe(true);
    expect(isPawnName("td@")).toBe(true);
  });

  it("should refuse an at sign in front, which makes a variable public and an array one the compiler refuses", () => {
    expect(isPawnName("@timer")).toBe(false);
    expect(isPawnName("@@")).toBe(false);
  });

  it("should refuse an empty name, a space and a character no symbol holds", () => {
    expect(isPawnName("")).toBe(false);
    expect(isPawnName("my hud")).toBe(false);
    expect(isPawnName(" hud")).toBe(false);
    expect(isPawnName("hud-box")).toBe(false);
    expect(isPawnName("hud[0]")).toBe(false);
    expect(isPawnName("año")).toBe(false);
    expect(isPawnName("hud\n")).toBe(false);
  });

  it("should refuse a digit in front", () => {
    expect(isPawnName("0box")).toBe(false);
    expect(isPawnName("9")).toBe(false);
  });

  it("should refuse an underscore alone and an at sign alone", () => {
    expect(isPawnName("_")).toBe(false);
    expect(isPawnName("@")).toBe(false);
    expect(isPawnName("__")).toBe(true);
  });

  it("should refuse more than 31 characters", () => {
    expect(isPawnName(LONGEST)).toBe(true);
    expect(isPawnName(`${LONGEST}a`)).toBe(false);
  });

  it("should refuse a reserved word, in the case the compiler keeps it in", () => {
    expect(isPawnName("new")).toBe(false);
    expect(isPawnName("static")).toBe(false);
    expect(isPawnName("sizeof")).toBe(false);
    expect(isPawnName("__nameof")).toBe(false);
    expect(isPawnName("New")).toBe(true);
    expect(isPawnName("news")).toBe(true);
  });

  it("should refuse a constant the compiler declares itself, in the case it declares it in", () => {
    for (const name of ["true", "false", "EOS", "cellbits", "cellmax", "cellmin", "charbits", "charmax", "charmin", "ucharmax", "debug", "__Pawn", "__PawnBuild", "__line", "__file", "__date", "__time", "__compat", "__timestamp", "__optimization"]) {
      expect(isPawnName(name)).toBe(false);
    }

    expect(isPawnName("True")).toBe(true);
    expect(isPawnName("eos")).toBe(true);
    expect(isPawnName("Debug")).toBe(true);
  });

  it("should take and refuse what the model takes and refuses as the name of a TextDraw", () => {
    for (const name of ["gLogo", "", "my hud", "9", "_", "__", "@", "@a", "a@", "new", "true", "a".repeat(31), "a".repeat(32), "TextDrawCreate"]) {
      expect(isPawnName(name)).toBe(isVariableName(name));
      expect(validateTextDraw(createTextDraw({ id: "a", name })).some(issue => issue.code === EIssueCode.INVALID_NAME)).toBe(!isPawnName(name));
    }
  });
});

describe("toPawnName", () => {
  it("should give a valid name back as it is", () => {
    expect(toPawnName("gLogo")).toBe("gLogo");
    expect(toPawnName(LONGEST)).toBe(LONGEST);
  });

  it("should put an underscore in the place of what a symbol cannot hold", () => {
    expect(toPawnName("my hud")).toBe("my_hud");
    expect(toPawnName("hud-box.left")).toBe("hud_box_left");
    expect(toPawnName("año")).toBe("a_o");
  });

  it("should drop the blanks around a name before it fills the rest", () => {
    expect(toPawnName("  hud  ")).toBe("hud");
    expect(toPawnName(" my hud ")).toBe("my_hud");
  });

  it("should put an underscore in front of a digit", () => {
    expect(toPawnName("0box")).toBe("_0box");
    expect(toPawnName("9")).toBe("_9");
  });

  it("should put an underscore in front of an at sign, and keep the at sign", () => {
    expect(toPawnName("@hud")).toBe("_@hud");
    expect(toPawnName("@@hud")).toBe("_@@hud");
    expect(toPawnName(`@${LONGEST}`)).toBe(`_@${"a".repeat(29)}`);
  });

  it("should cut a name down to 31 characters", () => {
    expect(toPawnName(`${LONGEST}bc`)).toBe(LONGEST);
    expect(toPawnName(`1${LONGEST}`)).toBe(`_1${"a".repeat(29)}`);
  });

  it("should put an underscore behind a reserved word", () => {
    expect(toPawnName("new")).toBe("new_");
    expect(toPawnName("static")).toBe("static_");
  });

  it("should put an underscore behind a constant the compiler declares itself", () => {
    expect(toPawnName("true")).toBe("true_");
    expect(toPawnName("debug")).toBe("debug_");
    expect(toPawnName("__line")).toBe("__line_");
    expect(toPawnName(" EOS ")).toBe("EOS_");
  });

  it("should fall back on a name of its own when nothing is left to make one of", () => {
    expect(toPawnName("")).toBe("TextDraw");
    expect(toPawnName("   ")).toBe("TextDraw");
    expect(toPawnName("_")).toBe("TextDraw");
    expect(toPawnName("@")).toBe("TextDraw");
    expect(toPawnName("--")).toBe("TextDraw");
  });

  it("should always give a valid name", () => {
    for (const name of ["", "_", "@", "@@", "@a", "@9", "9", "new", "true", "debug", "a b", "ñ", "a".repeat(80), "1".repeat(80), `@${"a".repeat(80)}`, " static ", "\t", "{}"]) {
      expect(isPawnName(toPawnName(name))).toBe(true);
    }
  });
});

describe("shortenPawnNames", () => {
  it("should cut names that belong together where they are the same, and keep what tells them apart", () => {
    const names = ["CARDS_TXT_1_i", "CARDS_TXT_2_i", "COMMUNITY_CARDS_TXT_i", "CHOICES_TXT_CALL", "CHOICES_TXT_RAISE", "CHOICES_TXT_FOLD"].map(name => `PlayerPokerData_E_PLAYER_${name}`);

    expect(shortenPawnNames(names)).toEqual(["PlayerPok_CARDS_TXT_1_i", "PlayerPok_CARDS_TXT_2_i", "PlayerPok_COMMUNITY_CARDS_TXT_i", "PlayerPok_CHOICES_TXT_CALL", "PlayerPok_CHOICES_TXT_RAISE", "PlayerPok_CHOICES_TXT_FOLD"]);
  });

  it("should leave the ones that fit as they are", () => {
    expect(shortenPawnNames(["hud_0", "hud_1"])).toEqual(["hud_0", "hud_1"]);
    expect(shortenPawnNames(["aVeryLongVariableNameThatGoes_9", "aVeryLongVariableNameThatGoes_10"])).toEqual(["aVeryLongVariableNameThatGoes_9", "aVeryLongVariableNameThatGoe_10"]);
  });

  it("should leave the words in front out where what tells the names apart is too long by itself", () => {
    const names = ["Info_E_PLAYER_INVENTORY_BACKGROUND_LEFT", "Info_E_PLAYER_INVENTORY_BACKGROUND_RIGHT", "Info_E_VEHICLE_SPEEDOMETER_NEEDLE_COLOR"];

    expect(shortenPawnNames(names)).toEqual(["PLAYER_INVENTORY_BACKGROU_LEFT", "PLAYER_INVENTORY_BACKGROU_RIGHT", "VEHICLE_SPEEDOMETER_NEEDLE_COLOR"]);
  });

  it("should give back what nothing can be cut of: one name, the same name twice, and names that start apart", () => {
    const [long, other] = ["a".repeat(40), "b".repeat(40)] as [string, string];

    expect(shortenPawnNames([`${long}_1`])).toEqual([`${long}_1`]);
    expect(shortenPawnNames([`${long}_1`, `${long}_1`])).toEqual([`${long}_1`, `${long}_1`]);
    expect(shortenPawnNames([long, other])).toEqual([long, other]);
    expect(shortenPawnNames([long, `${long}_1`])).toEqual([long, `${long}_1`]);
    expect(shortenPawnNames([])).toEqual([]);
  });

  it("should count what a symbol cannot hold as the underscore it becomes", () => {
    expect(shortenPawnNames(["Buttons_E_BUTTON_OF_THE_SHOP_i + 1", "Buttons_E_BUTTON_OF_THE_SHOP_i + 2"])).toEqual(["Buttons_E_BUTTON_OF_THE_SHOP_1", "Buttons_E_BUTTON_OF_THE_SHOP_2"]);
  });
});

describe("toPawnNames", () => {
  it("should keep names that are valid and one of a kind", () => {
    expect(toPawnNames(["gLogo", "gBox", "Textdraw0"])).toEqual(["gLogo", "gBox", "Textdraw0"]);
  });

  it("should number a name that one before it has", () => {
    expect(toPawnNames(["hud", "hud", "hud"])).toEqual(["hud", "hud_2", "hud_3"]);
  });

  it("should skip a number that is taken", () => {
    expect(toPawnNames(["hud", "hud_2", "hud"])).toEqual(["hud", "hud_2", "hud_3"]);
  });

  it("should leave a valid name alone when a name before it is made into the same one", () => {
    expect(toPawnNames(["my hud", "my_hud"])).toEqual(["my_hud_2", "my_hud"]);
  });

  it("should tell names apart by their case, as the compiler does", () => {
    expect(toPawnNames(["Hud", "hud"])).toEqual(["Hud", "hud"]);
  });

  it("should cut a name to make room for its number", () => {
    const [first, second] = toPawnNames([LONGEST, LONGEST]);

    expect(first).toBe(LONGEST);
    expect(second).toBe(`${"a".repeat(29)}_2`);
    expect(second).toHaveLength(31);
  });

  it("should keep clear of the names that are reserved", () => {
    expect(toPawnNames(["playerid", "hud"], ["playerid"])).toEqual(["playerid_2", "hud"]);
    expect(toPawnNames(["a b"], ["a_b", "a_b_2"])).toEqual(["a_b_3"]);
  });

  it("should name what has no name after the fallback, each one apart", () => {
    expect(toPawnNames(["", " ", ""])).toEqual(["TextDraw", "TextDraw_2", "TextDraw_3"]);
  });

  it("should give as many names as it is given, all valid and all different", () => {
    const names = toPawnNames(["a", "a", "new", "new", "1", "_1", "", "TextDraw", "x y", "x_y", "x-y"]);

    expect(names).toHaveLength(11);
    expect(new Set(names).size).toBe(11);
    expect(names.every(isPawnName)).toBe(true);
  });

  it("should give nothing for nothing", () => {
    expect(toPawnNames([])).toEqual([]);
  });
});

describe("toFreePawnName", () => {
  it("should give a name nothing has back as it is", () => {
    expect(toFreePawnName("hud", new Set())).toBe("hud");
    expect(toFreePawnName("hud", new Set(["Hud", "hud_2"]))).toBe("hud");
  });

  it("should number a name that is taken, with the first number that is free", () => {
    expect(toFreePawnName("hud", new Set(["hud"]))).toBe("hud_2");
    expect(toFreePawnName("hud", new Set(["hud", "hud_2", "hud_3"]))).toBe("hud_4");
  });

  it("should cut a name to make room for its number", () => {
    expect(toFreePawnName(LONGEST, new Set([LONGEST]))).toBe(`${"a".repeat(29)}_2`);
  });
});

describe("withPawnNames", () => {
  it("should give each thing a valid name of its own, made from the name it has", () => {
    const items = [{ label: "my hud" }, { label: "my_hud" }, { label: "my_hud" }];

    expect(withPawnNames(items, item => item.label)).toEqual([[items[0], "my_hud_2"], [items[1], "my_hud"], [items[2], "my_hud_3"]]);
  });

  it("should keep clear of the names that are reserved", () => {
    expect(withPawnNames(["playerid"], name => name, ["playerid"])).toEqual([["playerid", "playerid_2"]]);
  });

  it("should give nothing for nothing", () => {
    expect(withPawnNames([], () => "a")).toEqual([]);
  });
});
