import type { IIssue } from "../../src/types/issue.type.ts";
import type { ITextDraw, TTextDrawInit } from "../../src/types/textdraw.type.ts";

import { describe, expect, it } from "vitest";

import { EFont } from "../../src/enums/font.enum.ts";
import { EIssueCode } from "../../src/enums/issue-code.enum.ts";
import { ESeverity } from "../../src/enums/severity.enum.ts";
import { createTextDraw } from "../../src/helpers/textdraw.helper.ts";
import { validateTextDraw } from "../../src/helpers/validation.helper.ts";



/**
 * @description
 * The four fonts that draw text
 */
const TEXT_FONTS = [EFont.GOTHIC, EFont.SUBTITLES, EFont.MENU, EFont.PRICEDOWN];

/**
 * @description
 * A key token, which a text can hold only if it is short enough
 */
const KEY_TOKEN = "~k~~PED_SPRINT~";

/**
 * @description
 * Create a TextDraw to check, which is the default one but for what it is given
 *
 * @param init - Whatever differs from the defaults
 * @returns The TextDraw
 */
function make(init: Partial<TTextDrawInit> = {}): ITextDraw {
  return createTextDraw({ id: "a", name: "gTest", ...init });
}

/**
 * @description
 * Keep the codes of a list of issues, which is what most tests compare
 *
 * @param issues - The issues
 * @returns Their codes, in the same order
 */
function codesOf(issues: Array<IIssue>): Array<string> {
  return issues.map(issue => issue.code);
}

describe("validateTextDraw", () => {
  it("should find nothing wrong with a TextDraw left at its defaults", () => {
    expect(validateTextDraw(make())).toEqual([]);
  });

  it("should find nothing wrong with text that uses tokens the way the game reads them", () => {
    expect(validateTextDraw(make({ text: "~r~Red ~h~lighter~n~~w~white ~k~~PED_SPRINT~ ~~" }))).toEqual([]);
  });

  it("should tell which TextDraw an issue is with, how much it matters and why", () => {
    const [issue] = validateTextDraw(make({ id: "speed", text: "" }));

    expect(issue).toEqual({
      code: EIssueCode.EMPTY_TEXT,
      severity: ESeverity.ERROR,
      textdrawId: "speed",
      message: "The text is empty, or is only spaces, which open.mp strips. The game draws nothing of an empty text, the box included. An underscore draws a blank.",
    });
  });

  describe("a text that is too long", () => {
    it("should take 799 bytes", () => {
      expect(validateTextDraw(make({ text: "a".repeat(799) }))).toEqual([]);
    });

    it("should refuse 800 bytes, whatever the font", () => {
      for (const font of Object.values(EFont)) {
        const issues = validateTextDraw(make({ font, text: `hud:${"a".repeat(796)}` }));

        expect(codesOf(issues)).toContain(EIssueCode.TEXT_TOO_LONG);
      }
    });

    it("should be an error that tells how long the text is", () => {
      const [issue] = validateTextDraw(make({ text: "a".repeat(800) }));

      expect(issue?.severity).toBe(ESeverity.ERROR);
      expect(issue?.message).toContain("800 bytes long, and 799 is the most");
    });
  });

  describe("tildes", () => {
    it("should refuse an odd number of them", () => {
      for (const text of ["~", "100~", "~r~Red~", "~rRed", "a~b~c~d"]) {
        expect(codesOf(validateTextDraw(make({ text })))).toEqual([EIssueCode.UNMATCHED_TILDE]);
      }
    });

    it("should take an even number of them", () => {
      for (const text of ["~r~Red", "~~", "~r~~h~~h~Red~n~", "a~b~c"]) {
        expect(validateTextDraw(make({ text }))).toEqual([]);
      }
    });

    it("should take 23 characters between a pair", () => {
      expect(validateTextDraw(make({ text: `~${"a".repeat(23)}~` }))).toEqual([]);
    });

    it("should refuse 24 characters between a pair", () => {
      const issues = validateTextDraw(make({ text: `Speed ~${"a".repeat(24)}~` }));

      expect(codesOf(issues)).toEqual([EIssueCode.TILDE_CODE_TOO_LONG]);
      expect(issues[0]?.severity).toBe(ESeverity.ERROR);
    });

    it("should count only what is between a pair, not what is between two pairs", () => {
      expect(validateTextDraw(make({ text: `~r~${"a".repeat(100)}~w~` }))).toEqual([]);
    });

    it("should call a pair that nothing closes unmatched, however long it runs", () => {
      expect(codesOf(validateTextDraw(make({ text: `~${"a".repeat(100)}` })))).toEqual([EIssueCode.UNMATCHED_TILDE]);
    });

    it("should tell both when a pair is too long and a tilde is left over", () => {
      const issues = validateTextDraw(make({ text: `~${"a".repeat(24)}~ 100~` }));

      expect(codesOf(issues)).toEqual([EIssueCode.UNMATCHED_TILDE, EIssueCode.TILDE_CODE_TOO_LONG]);
    });

    it("should check a sprite's text too, which the game reads the same way", () => {
      expect(codesOf(validateTextDraw(make({ font: EFont.SPRITE, text: "hud:radar~" })))).toContain(EIssueCode.UNMATCHED_TILDE);
    });

    it("should leave a model preview's text alone, which the game does not draw", () => {
      expect(validateTextDraw(make({ font: EFont.PREVIEW, text: `~${"a".repeat(24)}~ 100~` }))).toEqual([]);
    });
  });

  describe("a key token", () => {
    it("should fit in a text of 255 bytes", () => {
      expect(validateTextDraw(make({ text: KEY_TOKEN.padEnd(255, "a") }))).toEqual([]);
    });

    it("should not fit in a text of 256 bytes", () => {
      const issues = validateTextDraw(make({ text: KEY_TOKEN.padEnd(256, "a") }));

      expect(codesOf(issues)).toEqual([EIssueCode.KEY_TOKEN_IN_LONG_TEXT]);
      expect(issues[0]?.severity).toBe(ESeverity.ERROR);
    });

    it("should be told by a k in either case after the tilde that opens a pair", () => {
      for (const token of ["~K~~PED_SPRINT~", "~r~~k~~PED_SPRINT~", "~kite~"]) {
        expect(codesOf(validateTextDraw(make({ text: token.padEnd(256, "a") })))).toEqual([EIssueCode.KEY_TOKEN_IN_LONG_TEXT]);
      }
    });

    it("should not be seen in a k after the tilde that closes a pair, or outside any pair", () => {
      for (const text of ["~r~kite", "k~r~", "kkk"]) {
        expect(validateTextDraw(make({ text: text.padEnd(256, "a") }))).toEqual([]);
      }
    });
  });

  describe("a text that draws nothing", () => {
    it("should refuse an empty text and one of only spaces, for every font that draws text", () => {
      for (const font of TEXT_FONTS) {
        for (const text of ["", " ", "     "]) {
          expect(codesOf(validateTextDraw(make({ font, text })))).toEqual([EIssueCode.EMPTY_TEXT]);
        }
      }
    });

    it("should take an underscore, and text with spaces around it", () => {
      for (const text of ["_", " a", "a ", "_ "]) {
        expect(validateTextDraw(make({ text }))).toEqual([]);
      }
    });

    it("should refuse a text that starts with an asterisk", () => {
      const issues = validateTextDraw(make({ text: "*New*" }));

      expect(codesOf(issues)).toEqual([EIssueCode.LEADING_ASTERISK]);
      expect(issues[0]?.severity).toBe(ESeverity.ERROR);
    });

    it("should take an asterisk anywhere but at the start", () => {
      expect(validateTextDraw(make({ text: "New*" }))).toEqual([]);
    });

    it("should leave the empty text of a model preview alone", () => {
      expect(validateTextDraw(make({ font: EFont.PREVIEW, text: "" }))).toEqual([]);
      expect(validateTextDraw(make({ font: EFont.PREVIEW, text: "*" }))).toEqual([]);
    });
  });

  describe("a color written as {RRGGBB}", () => {
    it("should be warned about, in either case", () => {
      for (const text of ["{FF0000}Red", "Now {00ff7f}green", "{A1b2C3}"]) {
        const issues = validateTextDraw(make({ text }));

        expect(codesOf(issues)).toEqual([EIssueCode.EMBEDDED_COLOR]);
        expect(issues[0]?.severity).toBe(ESeverity.WARNING);
      }
    });

    it("should not be seen in braces that hold anything else", () => {
      for (const text of ["{FF00}", "{GGGGGG}", "{FF0000FF}", "FF0000", "{ FF0000 }", "{}"]) {
        expect(validateTextDraw(make({ text }))).toEqual([]);
      }
    });

    it("should be left alone in a model preview, which draws no text", () => {
      expect(validateTextDraw(make({ font: EFont.PREVIEW, text: "{FF0000}" }))).toEqual([]);
    });
  });
});
