import { describe, expect, it } from "vitest";

import { describeUnknown, findNearest, showCharacter, showHidden } from "./describe.helper.ts";



describe("a character that is shown to be read", () => {
  it("should be itself, and its number where it does not show", () => {
    expect(["\u{1F642}", "\u00E9", "\u200B", "\u00A0"].map(showCharacter)).toEqual(["\u{1F642}", "\u00E9", "U+200B", "U+00A0"]);
  });
});

describe("what comes nearest to a character the game does not have", () => {
  it("should be the letter without its accent, the letters it is made of, or the plain sign", () => {
    const nearest = { "\u0161": "s", "\u0141": "L", "\u00E3": "a", "\u00D8": "O", "\u0153": "oe", "\u2019": "'", "\u201C": "\"", "\u2014": "--", "\u2026": "...", "\uFB01": "fi", "\u00D7": "x", "\u2122": "TM", "\u01A1": "o" };

    for (const [character, plain] of Object.entries(nearest)) {
      expect(findNearest(character), character).toBe(plain);
    }
  });

  it("should be the button that shows an arrow, for an arrow", () => {
    expect(["\u2190", "\u2192", "\u2191", "\u2193"].map(findNearest)).toEqual(["~<~", "~>~", "~u~", "~d~"]);
  });

  it("should be nothing for a letter of another alphabet and for a picture", () => {
    expect(["\u041F", "\u0645", "\u4F60", "\u{1F600}", "\u20AC", "\u200B", "\u00A0"].map(findNearest)).toEqual([null, null, null, null, null, null, null]);
  });
});

describe("what is said of the characters the game does not have", () => {
  it("should be nothing for a text the game has all of", () => {
    expect(describeUnknown("~r~\u00C9t\u00E9 \u00F1 \u00A1Hola! \u{E0B0}")).toBeNull();
  });

  it("should name each that shows once, with what comes nearest", () => {
    expect(describeUnknown("Da\u0161 da\u0161")).toBe("The game has no \u0161, which is left out. The nearest it has is s.");
    expect(describeUnknown("\u0161\u010D\u017E")).toBe("The game has no \u0161, \u010D and \u017E, which are left out. The nearest it has are s, c and z.");
    expect(describeUnknown("Go \u2192")).toBe("The game has no \u2192, which is left out. The nearest it has is ~>~.");
  });

  it("should say so where there is nothing like it, and count what there is too much of to name", () => {
    expect(describeUnknown("5 \u20AC")).toBe("The game has no \u20AC, which is left out. There is nothing like that in its fonts.");
    expect(describeUnknown("\u041F\u0440\u0438\u0432\u0435\u0442")).toBe("The game has no \u041F, \u0440, \u0438, \u0432 and 2 more, which are left out. There is nothing like that in its fonts.");
    expect(describeUnknown("\u20AC\u0161")).toBe("The game has no \u20AC and \u0161, which are left out.");
  });

  it("should tell of what does not show by its number, and what to do about it", () => {
    expect(describeUnknown("a\u00A0b")).toBe("There is a space in it that is no plain one (U+00A0), which is left out. Type a space in its place.");
    expect(describeUnknown("a\u200Bb")).toBe("There is a character in it that does not show (U+200B), which is left out. Delete it, or type the text anew.");
    expect(describeUnknown("\u0161\u200B")).toContain("The nearest it has is s. There is a character");
  });
});

describe("a message that quotes something", () => {
  it("should be itself where all of it shows", () => {
    expect(showHidden("There is no property \"\u00E9t\u00E9\".")).toBe("There is no property \"\u00E9t\u00E9\".");
    expect(showHidden("It is given as GetX(\r\n\tplayerid).")).toBe("It is given as GetX(\r\n\tplayerid).");
  });

  it("should show the number of what does not show, with what to do about it", () => {
    expect(showHidden("\"h\u200Bud\" is no name.")).toBe("\"h[U+200B]ud\" is no name. U+200B does not show: delete it.");
    expect(showHidden("\"my\u00A0hud\u00A0\" is no name.")).toBe("\"my[U+00A0]hud[U+00A0]\" is no name. U+00A0 looks like a space and is none: type a space in its place.");
  });
});
