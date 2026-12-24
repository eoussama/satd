import type { IIssue } from "../../src/types/issue.type.ts";
import type { ITextDraw, TTextDrawInit } from "../../src/types/textdraw.type.ts";

import { describe, expect, it } from "vitest";

import { EAlignment } from "../../src/enums/alignment.enum.ts";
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
  describe("a sprite", () => {
    it("should take a library and a texture with a colon between them", () => {
      for (const text of ["hud:radar_impound", "LD_SPAC:white", "samaps:map", "mdl-2000:texture", "a:b:c"]) {
        expect(validateTextDraw(make({ font: EFont.SPRITE, text }))).toEqual([]);
      }
    });

    it("should refuse a text with no colon", () => {
      for (const text of ["", "_", "hud", "hud radar_impound"]) {
        const issues = validateTextDraw(make({ font: EFont.SPRITE, text }));

        expect(codesOf(issues)).toEqual([EIssueCode.SPRITE_WITHOUT_COLON]);
        expect(issues[0]?.severity).toBe(ESeverity.ERROR);
      }
    });

    it("should take a text of 63 characters", () => {
      expect(validateTextDraw(make({ font: EFont.SPRITE, text: `hud:${"a".repeat(59)}` }))).toEqual([]);
    });

    it("should refuse a text of 64 characters", () => {
      const issues = validateTextDraw(make({ font: EFont.SPRITE, text: `hud:${"a".repeat(60)}` }));

      expect(codesOf(issues)).toEqual([EIssueCode.SPRITE_TEXT_TOO_LONG]);
      expect(issues[0]?.severity).toBe(ESeverity.ERROR);
      expect(issues[0]?.message).toContain("63 characters long at most, and this one is 64");
    });

    it("should refuse a slash or a backslash", () => {
      for (const text of ["hud/extra:radar", "hud:radar\\impound", "../hud:radar", "hud:/"]) {
        const issues = validateTextDraw(make({ font: EFont.SPRITE, text }));

        expect(codesOf(issues)).toEqual([EIssueCode.SPRITE_WITH_SLASH]);
        expect(issues[0]?.severity).toBe(ESeverity.ERROR);
      }
    });

    it("should take a library whose name is 10 characters long", () => {
      expect(validateTextDraw(make({ font: EFont.SPRITE, text: "abcdefghij:texture" }))).toEqual([]);
    });

    it("should warn about a library whose name is 11 characters long", () => {
      const issues = validateTextDraw(make({ font: EFont.SPRITE, text: "abcdefghijk:texture" }));

      expect(codesOf(issues)).toEqual([EIssueCode.SPRITE_LIBRARY_TOO_LONG]);
      expect(issues[0]?.severity).toBe(ESeverity.WARNING);
    });

    it("should take the vehicle previews, the one long library the game knows by its whole name", () => {
      expect(validateTextDraw(make({ font: EFont.SPRITE, text: "vehicleprev:400" }))).toEqual([]);
      expect(codesOf(validateTextDraw(make({ font: EFont.SPRITE, text: "VehiclePrev:400" })))).toEqual([EIssueCode.SPRITE_LIBRARY_TOO_LONG]);
    });

    it("should measure the library up to the first colon", () => {
      expect(validateTextDraw(make({ font: EFont.SPRITE, text: "hud:a_long_texture_name:x" }))).toEqual([]);
    });

    it("should tell everything wrong with a text at once", () => {
      const issues = validateTextDraw(make({ font: EFont.SPRITE, text: `models/txd/${"a".repeat(60)}` }));

      expect(codesOf(issues)).toEqual([EIssueCode.SPRITE_WITHOUT_COLON, EIssueCode.SPRITE_TEXT_TOO_LONG, EIssueCode.SPRITE_WITH_SLASH]);
    });

    it("should not hold a sprite to what only matters for text", () => {
      expect(validateTextDraw(make({ font: EFont.SPRITE, text: "*:{FF0000}" }))).toEqual([]);
    });

    it("should not hold text or a model preview to what only matters for a sprite", () => {
      const text = `a/b\\c ${"a".repeat(70)}`;

      for (const font of [...TEXT_FONTS, EFont.PREVIEW]) {
        expect(validateTextDraw(make({ font, text }))).toEqual([]);
      }
    });
  });
  describe("a selectable TextDraw", () => {
    it("should be clickable at its defaults, where the text size covers the canvas", () => {
      expect(validateTextDraw(make({ selectable: true }))).toEqual([]);
    });

    it("should warn when a sprite or a model preview has no width or no height", () => {
      for (const font of [EFont.SPRITE, EFont.PREVIEW]) {
        for (const textSize of [{ x: 0, y: 16 }, { x: 16, y: 0 }, { x: -16, y: 16 }, { x: 16, y: -16 }]) {
          const issues = validateTextDraw(make({ font, text: "hud:radar_impound", selectable: true, textSize }));

          expect(codesOf(issues)).toEqual([EIssueCode.NOT_CLICKABLE]);
          expect(issues[0]?.severity).toBe(ESeverity.WARNING);
        }
      }
    });

    it("should take a sprite or a model preview with a size, wherever it is", () => {
      for (const font of [EFont.SPRITE, EFont.PREVIEW]) {
        const textdraw = make({ font, text: "hud:radar_impound", selectable: true, position: { x: 600, y: 400 }, textSize: { x: 16, y: 16 } });

        expect(validateTextDraw(textdraw)).toEqual([]);
      }
    });

    it("should warn when centered text has a text size of zero or less", () => {
      for (const textSize of [{ x: 0, y: 100 }, { x: 10, y: 0 }, { x: -10, y: 100 }, { x: 10, y: -100 }]) {
        const issues = validateTextDraw(make({ alignment: EAlignment.CENTER, selectable: true, textSize }));

        expect(codesOf(issues)).toEqual([EIssueCode.NOT_CLICKABLE]);
      }
    });

    it("should take centered text with a text size, wherever it is", () => {
      const textdraw = make({ alignment: EAlignment.CENTER, selectable: true, position: { x: 320, y: 200 }, textSize: { x: 10, y: 100 } });

      expect(validateTextDraw(textdraw)).toEqual([]);
    });

    it("should warn when the text size of text aligned to a side ends at its x or before it", () => {
      for (const alignment of [EAlignment.LEFT, EAlignment.RIGHT]) {
        for (const x of [300, 299.5, 10]) {
          const issues = validateTextDraw(make({ alignment, selectable: true, position: { x: 300, y: 200 }, textSize: { x, y: 10 } }));

          expect(codesOf(issues)).toEqual([EIssueCode.NOT_CLICKABLE]);
        }
      }
    });

    it("should take text aligned to a side whose text size ends past its x", () => {
      for (const alignment of [EAlignment.LEFT, EAlignment.RIGHT]) {
        const textdraw = make({ alignment, selectable: true, position: { x: 300, y: 200 }, textSize: { x: 300.5, y: 10 } });

        expect(validateTextDraw(textdraw)).toEqual([]);
      }
    });

    it("should warn when text aligned to a side has no height to click", () => {
      for (const y of [0, -10]) {
        const issues = validateTextDraw(make({ selectable: true, position: { x: 300, y: 200 }, textSize: { x: 400, y } }));

        expect(codesOf(issues)).toEqual([EIssueCode.NOT_CLICKABLE]);
      }
    });

    it("should warn when a text size of zero or less ends before the screen starts", () => {
      for (const x of [0, -10]) {
        const issues = validateTextDraw(make({ selectable: true, position: { x: -50, y: 200 }, textSize: { x, y: 10 } }));

        expect(codesOf(issues)).toEqual([EIssueCode.NOT_CLICKABLE]);
      }
    });

    it("should take text that starts before the screen and ends on it", () => {
      expect(validateTextDraw(make({ selectable: true, position: { x: -50, y: 200 }, textSize: { x: 10, y: 10 } }))).toEqual([]);
    });

    it("should not mind the text size of a TextDraw that is not selectable", () => {
      expect(validateTextDraw(make({ textSize: { x: 0, y: 0 } }))).toEqual([]);
    });
  });
});
